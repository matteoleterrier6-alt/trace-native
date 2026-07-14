// Chaîne d'intégrité — mêmes cœurs de trajets que le web v3c : mêmes hashs
// pour les mêmes données. sha256 est injecté (expo-crypto en natif,
// node:crypto pour les tests, crypto.subtle sur web).
export const tripCore = (t) =>
  JSON.stringify({ id: t.id, date: t.date, score: t.score, pen100: t.pen100, durationSec: t.durationSec,
    distanceKm: t.distanceKm, role: t.role, mode: t.mode, unstableSec: t.unstableSec,
    recovered: !!t.recovered, events: t.events || [], path: t.path || [] });

export async function sealTrip(trip, prevHash, sha256) {
  trip.prevHash = prevHash || "genesis";
  trip.hash = await sha256(trip.prevHash + tripCore(trip));
  return trip;
}

export async function verifyChain(trips, sha256) {
  const asc = [...trips].reverse();
  let prev = "genesis";
  for (const t of asc) {
    if (!t.hash) return false;
    const h = await sha256((t.prevHash || "genesis") + tripCore(t));
    if (h !== t.hash || (t.prevHash || "genesis") !== prev) return false;
    prev = t.hash;
  }
  return true;
}
