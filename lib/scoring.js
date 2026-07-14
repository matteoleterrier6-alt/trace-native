// Scoring pur — mêmes formules que le web v3c (parité d'export garantie).
import { TH, PEN, PEN_SPEED, TH_SPEED, RATE } from "./params.js";

export const sevOf = (g) => (g >= TH.hard ? "hard" : g >= TH.med ? "med" : "light");

export const penOfG = (g) =>
  Math.min(PEN.base + PEN.slope * Math.max(g - TH.light, 0), PEN.max);

export const penOfExcess = (over) =>
  Math.min(PEN_SPEED.base + PEN_SPEED.perKmh * Math.max(over, 0), PEN_SPEED.max);

export const rate100 = (penalty, distanceKm) =>
  (penalty / Math.max(distanceKm || 0, RATE.minKm)) * 100;

export function computeScore(penalty, distanceKm) {
  return Math.max(0, Math.min(100, Math.round(100 - RATE.cost * rate100(penalty, distanceKm))));
}

export const sevOfSpeed = (over) => (over >= TH_SPEED.hard ? "hard" : "med");

export const gradeOf = (s) =>
  s >= 90 ? { label: "Exemplaire", tone: "good" } :
  s >= 75 ? { label: "Solide", tone: "good" } :
  s >= 60 ? { label: "Perfectible", tone: "warn" } :
  s >= 40 ? { label: "Brusque", tone: "bad" } : { label: "À risque", tone: "bad" };

export const TYPE_LABEL = {
  brake: "freinage", accel: "accélération", turn: "virage", jolt: "à-coup",
  speed: "excès vitesse", road: "route dégradée", brake_stop: "freinage → arrêt",
};

// Seuls ces événements comptent (score, compteurs, tracé) — le reste = log d'arrière-plan.
export const countsForScore = (e) => !e.inv && e.type !== "road" && e.type !== "brake_stop";

export function coachLines(events) {
  const c = { brake: 0, accel: 0, turn: 0, jolt: 0, speed: 0, road: 0, brake_stop: 0 };
  events.forEach((e) => c[e.type || "jolt"]++);
  const out = [];
  if (!events.length) { out.push("Trajet net, zéro événement. Le profil que les assureurs récompensent."); return out; }
  if (c.speed >= 1) out.push(`${c.speed} excès de vitesse : c'est le facteur n°1 pour un assureur. Cale-toi sur la limite.`);
  if (c.brake >= 2) out.push(`${c.brake} freinages brusques : regarde plus loin devant, lève le pied plus tôt.`);
  if (c.accel >= 2) out.push(`${c.accel} accélérations sèches : reprise progressive, ça coûte zéro temps.`);
  if (c.turn >= 2) out.push(`${c.turn} virages appuyés : entre moins vite, ressors plus propre.`);
  if (!out.length) out.push("Conduite globalement souple. Encore un cran de douceur et tu montes de grade.");
  return out;
}
