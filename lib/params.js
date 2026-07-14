// ============================================================
// TRACÉ natif — PARAMÈTRES. Tout le réglage du scoring est ici,
// identique au build web v3c (calibré sur trajets réels).
// ============================================================

export const G = 9.81;

// Seuils d'à-coups (g) — calés sur les données réelles : conduite fluide
// ≤ 0.47, gestes volontairement brusques ≥ 0.76, trou net entre les deux.
export const TH = { light: 0.55, med: 0.65, hard: 0.75 };

// Pénalités CONTINUES, bornées : au plancher de distance, léger ≈ −2 pts
// de score, cap ~−7 atteint dès 0.80 g.
export const PEN = { base: 0.5, slope: 7.0, max: 2.2 };
export const PEN_SPEED = { base: 0.6, perKmh: 0.04, max: 2.2 }; // cap à +40 km/h
export const TH_SPEED = { hard: 20 };  // sévérité excès : < +20 km/h = med, ≥ +20 = hard (paliers légaux FR)

// Score = taux normalisé : 100 − cost × (pénalités / 100 km), plancher minKm.
export const RATE = { cost: 0.25, minKm: 8 };

export const COOLDOWN = 1200;                       // ms entre événements
export const ROT_UNSTABLE = 60, ROT_STABLE = 25;    // °/s gyroscope (hystérésis)
export const STABLE_DELAY = 1500;                   // ms de calme avant reprise
export const ROT_RESET_MS = 2000;                   // instabilité ≥ 2 s = vraie manipulation → axe réappris
export const GRAV_ALPHA = 0.004;                    // EMA gravité (τ ≈ 4 s) — plus rapide = résidus fantômes

// Calibration axe avant : bande d'accels douces, uniquement en LIGNE DROITE.
export const FWD = { min: 0.08, max: 0.28, need: 3.0, adapt: 0.05, straightDegS: 6, minKmh: 15 };

// Fenêtre d'observation des candidats + complément géométrique choc de route.
export const ROAD = { dom: 1.1, maxMs: 320, windowMs: 420 };

// « On ne pénalise QUE le contrôlable » — trois filtres, dans cet ordre.
export const F1_VERT = { ratio: 0.90 };             // |vertical| > 90 % de la force totale → ignoré
export const F2_NOISE = { emaMs: 500, floor: 0.12 };// EMA 500 ms horizontal < 0.12 g → vibration
export const F3_MIN_MS = 150;                       // burst < 150 ms = accidentel

export const PHYS = { accelMax: 0.75 };             // un moteur ne produit pas > 0.75 g (> TH.light obligatoire)

// Validation cinématique : un geste a une conséquence GPS.
export const VALID = { dKmh: 3, dDeg: 10, windowMs: 1500 };
export const STOP = { kmh: 5, checkMs: 2500 };      // freinage menant à l'arrêt = justifié, zéro pénalité

// Détection auto de trajet (veille).
export const AUTO = { startKmh: 18, startMs: 8000, stopKmh: 6, stopMs: 240000 };

// Excès de vitesse.
export const OVERSPEED_TOL = 5;                     // km/h de tolérance
export const OVERSPEED_SUSTAIN = 5000;              // ms au-dessus avant événement
export const LIMIT_SANE = { factor: 1.8, badMs: 15000, distrustMs: 180000, clearFactor: 1.2 }; // limite absurde rejetée

export const SNAPSHOT_MS = 30000;                   // snapshot anti-crash
export const DRAFT_MIN_MS = 60000;                  // draft récupérable si ≥ 1 min
export const MIN_TRIP_SEC = 30;                     // en-dessous, sans évt ni distance : ignoré

export const STORE_KEY = "trace:trips:v3c";
export const DRAFT_KEY = "trace:draft:v3c";
