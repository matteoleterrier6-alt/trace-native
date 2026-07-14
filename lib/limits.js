// Limites de vitesse via Overpass/OSM (dégradé si réseau bloqué), avec cache.
const limitCache = new Map();

export async function fetchSpeedLimit(lat, lon) {
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  if (limitCache.has(key)) return limitCache.get(key);
  try {
    const q = `[out:json][timeout:5];way(around:40,${lat},${lon})["maxspeed"];out tags 1;`;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: q, signal: ctrl.signal });
    clearTimeout(to);
    const data = await res.json();
    const ms = data.elements && data.elements[0] && data.elements[0].tags ? data.elements[0].tags.maxspeed : null;
    const v = ms ? parseInt(ms, 10) : null;
    const out = Number.isFinite(v) ? v : null;
    limitCache.set(key, out);
    return out;
  } catch (e) { limitCache.set(key, null); return null; }
}
