// Utilitaires purs (identiques au web).
import { computeScore, rate100 } from "./scoring.js";

// Reconstruit un trajet depuis un snapshot anti-crash (récupération).
export function draftToTrip(d) {
  return {
    id: d.startAt, date: new Date(d.startAt).toISOString(),
    score: computeScore(d.penalty || 0, (d.dist || 0) / 1000),
    pen100: Math.round(rate100(d.penalty || 0, (d.dist || 0) / 1000) * 10) / 10,
    durationSec: Math.round((d.savedAt - d.startAt) / 1000),
    distanceKm: Math.round((d.dist || 0) / 100) / 10,
    events: d.events || [], path: d.path || [],
    unstableSec: Math.round((d.unstableMs || 0) / 1000),
    mode: d.mode || "live", recovered: true,
  };
}
export function haversine(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const compressPath = (pts) => pts.filter((_, i) => i % 3 === 0).map((p) => [
  Math.round(p.lat * 1e5) / 1e5, Math.round(p.lon * 1e5) / 1e5, Math.round(p.t)]);

export const fmtT = (s) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
export const fmtDur = (s) => s >= 3600
  ? `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`
  : fmtT(s);
