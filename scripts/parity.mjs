// Test de parité du moteur natif : mêmes scénarios que les tests navigateur
// du build web v3c, en simulation déterministe (l'horloge est injectée).
// Lancer : node scripts/parity.mjs
import crypto from "node:crypto";
import { createTripEngine } from "../lib/engine.js";
import { sealTrip, verifyChain } from "../lib/chain.js";
import { computeScore } from "../lib/scoring.js";

const sha256 = async (s) => crypto.createHash("sha256").update(s).digest("hex");
let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  [" + detail + "]" : ""}`);
  if (!cond) failures++;
};

// --- horloge et rig simulés ---
let T = 1_700_000_000_000;
let kmh = 20, lat = 49.0, hdg = 90, ramp = 0, rampFloor = 0;
const engine = createTripEngine({ fetchLimit: async () => null });
let nextFix = T;
function step(ms, aFn = null, rot = 0) {
  const end = T + ms;
  while (T < end) {
    if (T >= nextFix) {
      engine.gpsSample({ latitude: lat, longitude: 2.6, speed: kmh / 3.6, heading: hdg }, T);
      lat += 0.00011; nextFix += 400;
      if (ramp) kmh = Math.max(rampFloor, kmh + ramp);
    }
    const a = aFn ? aFn() : [0, 0, 9.81];
    engine.motionSample({ x: a[0], y: a[1], z: a[2] }, { alpha: rot, beta: 0, gamma: 0 }, T);
    T += 16;
  }
}
const allEvents = () => engine.getDraft(T).events;

// --- trajet + calibration (vitesse croissante, ligne droite, impulsions douces) ---
engine.startTrip("live", false, T);
ramp = 2; rampFloor = 0;
step(1200);
for (let p = 0; p < 3; p++) { step(360, () => [1.6, 0, 9.81]); step(650); }
ramp = 0; kmh = 70;
step(1000);
check("calibration axe avant (ligne droite, signée GPS)", engine.getLive(T).cal);

// --- A. geste 0.45 g avec vraie conséquence vitesse → aucun événement ---
ramp = -2; rampFloor = 60;
step(480, () => [-4.4, 0, 9.81]);
step(3200);
ramp = 0; kmh = 70;
check("A. 0.45 g + baisse réelle → aucun événement (seuil)", allEvents().length === 0, `events=${allEvents().length}`);

// --- B. freinage 0.80 g menant à l'arrêt → brake_stop justifié, zéro pénalité ---
step(1500);
ramp = -20; rampFloor = 0;
step(480, () => [-8.0, 0, 9.81]);
step(3600);
ramp = 0;
const evB = allEvents();
check("B. freinage → arrêt : type brake_stop + justified", evB.length === 1 && evB[0].type === "brake_stop" && evB[0].justified === true, evB.map((e) => e.type).join(","));
check("B. zéro pénalité (score 100)", engine.getLive(T).score === 100, `score=${engine.getLive(T).score}`);

// --- C. freinage 0.80 g, la voiture continue à 40 → FREINAGE hard, pénalité max ---
kmh = 70;
step(1500);
ramp = -10; rampFloor = 40;
step(480, () => [-8.0, 0, 9.81]);
step(3600);
ramp = 0;
const evC = allEvents().filter((e) => e.type === "brake");
const scoreC = engine.getLive(T).score;
check("C. freinage sans arrêt : type brake, sev hard", evC.length === 1 && evC[0].sev === "hard", evC.map((e) => `${e.type}/${e.sev}`).join(","));
check("C. pénalité max (score 100 → ~93)", scoreC >= 92 && scoreC <= 94, `score=${scoreC}`);

// --- D. choc vertical dominant (> 90 %) → route dégradée, silencieux, zéro pénalité ---
step(1500);
step(96, () => [5.9, 0, 22.56]);
step(1200);
const evD = allEvents().filter((e) => e.type === "road");
check("D. choc vertical > 90 % → road (filtre F1)", evD.length === 1, allEvents().map((e) => e.type).join(","));
check("D. score inchangé", engine.getLive(T).score === scoreC, `score=${engine.getLive(T).score}`);

// --- E. vibration continue 0.08 g → rien ---
const nBefore = allEvents().length;
let flip = 1;
step(3200, () => { flip = -flip; return [0.78 * flip, 0, 9.81]; });
check("E. vibration 0.08 g → aucun événement", allEvents().length === nBefore);

// --- fin de trajet : structure identique au web ---
const trip = engine.endTrip(T);
const fields = ["id", "date", "score", "pen100", "durationSec", "distanceKm", "events", "path", "unstableSec", "mode"];
check("structure du trajet (champs web v3c)", fields.every((f) => trip[f] !== undefined), fields.filter((f) => trip[f] === undefined).join(","));
check("cohérence score/pen100", Math.abs(trip.score - Math.max(0, Math.min(100, Math.round(100 - 0.25 * trip.pen100)))) <= 1, `score=${trip.score} pen100=${trip.pen100}`);

// --- chaîne d'intégrité : scellement + détection de falsification ---
const sealed = await sealTrip({ ...trip, role: "driver" }, "genesis", sha256);
check("scellement SHA-256", typeof sealed.hash === "string" && sealed.hash.length === 64);
check("chaîne valide", await verifyChain([sealed], sha256));
const tampered = JSON.parse(JSON.stringify(sealed));
tampered.events[0].g = 0.11;
check("falsification détectée", !(await verifyChain([tampered], sha256)));

console.log(failures === 0 ? "\nTOUS LES TESTS PASSENT" : `\n${failures} ÉCHEC(S)`);
process.exit(failures === 0 ? 0 : 1);
