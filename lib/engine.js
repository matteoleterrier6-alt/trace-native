// ============================================================
// Moteur TRACÉ — port fidèle du pipeline web v3c en fonctions pures.
// Aucune dépendance React/React Native : alimenté par motionSample()
// (accéléro+gyro) et gpsSample() (position), il produit les mêmes
// événements et les mêmes scores que le web.
//
// Pipeline : réorientation téléphone→véhicule (gravité + axe avant
// appris en ligne droite signé GPS) → filtres « on ne pénalise que le
// contrôlable » (vertical/vibration/durée) → plafond moteur →
// validation cinématique (conséquence GPS) → arrêt justifié →
// pénalité continue bornée → score en taux par 100 km.
// ============================================================
import {
  G, TH, COOLDOWN, ROT_UNSTABLE, ROT_STABLE, STABLE_DELAY, ROT_RESET_MS,
  GRAV_ALPHA, FWD, ROAD, F1_VERT, F2_NOISE, F3_MIN_MS, PHYS, VALID, STOP,
  AUTO, OVERSPEED_TOL, OVERSPEED_SUSTAIN, LIMIT_SANE, MIN_TRIP_SEC,
} from "./params.js";
import { penOfG, penOfExcess, sevOf, sevOfSpeed, computeScore, rate100, countsForScore } from "./scoring.js";
import { haversine, compressPath } from "./util.js";

export function createTripEngine({ fetchLimit = async () => null, onAutoStart = () => {}, onAutoEnd = () => {} } = {}) {
  // --- état moteur (miroir des refs du web) ---
  let running = false, armed = false, autoStarted = false, blockAutoStart = false;
  let mode = null, startAt = 0, penalty = 0, events = [], lastEvAt = 0;
  let pending = null, validQueue = [];
  let grav = { x: 0, y: 0, z: 0, set: false };
  let fwd = { x: 0, y: 0, z: 0, acc: 0, locked: false };
  let gNow = { x: 0, y: 0, mag: 0 };
  let rotEma = 0, stable = true, stableSince = 0, unstableMs = 0, unstableStartAt = 0, lastTick = 0;
  let hEma = 0, floorSince = 0, floorLastAbove = 0;
  let speedKmh = 0, speedEma = 0, trend = 0, lastKmhTrend = null;
  let straight = false, lastHdg = null, lastHdgAt = 0, headingSeen = false, hdgNow = null;
  let dist = 0, lastPos = null, path = [];
  let limit = null, overSince = 0, lastLimitFetch = 0, implausibleSince = 0, distrust = null;
  const autoState = { overSince: 0, underSince: 0 };
  let visible = []; // événements affichables (journal live)

  function pushEvent(type, g, pen, extra, silent, atMs) {
    const sev = type === "speed" ? sevOfSpeed(extra && extra.over) : pen === 0 ? "light" : sevOf(g);
    penalty += pen;
    const ev = { t: ((atMs || Date.now()) - startAt) / 1000, g, sev, type: type || "jolt", ...(extra || {}) };
    events = [...events, ev];
    if (!silent) visible = [ev, ...visible].slice(0, 40);
  }

  function registerEvent(g, type, pen, extra, now) {
    if (type !== "speed" && now - lastEvAt < COOLDOWN) return;
    if (type !== "speed") lastEvAt = now;
    pushEvent(type, g, pen != null ? pen : penOfG(g), extra, type === "road", now);
  }

  function resetTripState(which, now) {
    running = true; mode = which; startAt = now;
    penalty = 0; events = []; visible = []; lastEvAt = 0; pending = null; validQueue = [];
    grav = { x: 0, y: 0, z: 0, set: false };
    fwd = { x: 0, y: 0, z: 0, acc: 0, locked: false };
    gNow = { x: 0, y: 0, mag: 0 };
    rotEma = 0; stable = true; stableSince = 0; unstableMs = 0; lastTick = 0;
    hEma = 0; floorSince = 0; floorLastAbove = 0;
    speedKmh = 0; speedEma = 0; trend = 0; lastKmhTrend = null;
    straight = false; lastHdg = null; lastHdgAt = 0; headingSeen = false;
    dist = 0; lastPos = null; path = [];
    limit = null; overSince = 0; lastLimitFetch = 0; implausibleSince = 0; distrust = null;
  }

  // ---------- capteurs mouvement ----------
  function motionSample(a, rot, now) {
    const dt = lastTick ? now - lastTick : 16;
    lastTick = now;
    // stabilité (gyroscope) — un choc bref ne réoriente pas le téléphone :
    // l'axe n'est réappris que si l'épisode dure ≥ ROT_RESET_MS
    if (rot && rot.alpha != null) {
      const r = Math.sqrt(rot.alpha ** 2 + rot.beta ** 2 + rot.gamma ** 2);
      rotEma += 0.15 * (r - rotEma);
      if (stable && rotEma > ROT_UNSTABLE) { stable = false; stableSince = 0; unstableStartAt = now; }
      else if (!stable) {
        unstableMs += dt;
        if (rotEma < ROT_STABLE) {
          stableSince += dt;
          if (stableSince >= STABLE_DELAY) {
            stable = true; grav.set = false;
            if (now - unstableStartAt - STABLE_DELAY >= ROT_RESET_MS)
              fwd = { x: 0, y: 0, z: 0, acc: 0, locked: false };
          }
        } else stableSince = 0;
      }
    }
    if (!a || a.x == null) return;
    if (!grav.set) { grav.x = a.x; grav.y = a.y; grav.z = a.z; grav.set = true; }
    else {
      grav.x += GRAV_ALPHA * (a.x - grav.x);
      grav.y += GRAV_ALPHA * (a.y - grav.y);
      grav.z += GRAV_ALPHA * (a.z - grav.z);
    }
    const dx = a.x - grav.x, dy = a.y - grav.y, dz = a.z - grav.z;
    const gn = Math.sqrt(grav.x ** 2 + grav.y ** 2 + grav.z ** 2) || 1;
    const ux = grav.x / gn, uy = grav.y / gn, uz = grav.z / gn;
    const dot = dx * ux + dy * uy + dz * uz;
    const hx = dx - dot * ux, hy = dy - dot * uy, hz = dz - dot * uz;
    const hMag = Math.sqrt(hx ** 2 + hy ** 2 + hz ** 2) / G;
    // rotation téléphone → véhicule : u vertical, f avant, l = u×f latéral
    let lon = null, lat = null;
    if (fwd.locked) {
      lon = (hx * fwd.x + hy * fwd.y + hz * fwd.z) / G;
      const lx = uy * fwd.z - uz * fwd.y, ly = uz * fwd.x - ux * fwd.z, lz = ux * fwd.y - uy * fwd.x;
      lat = (hx * lx + hy * ly + hz * lz) / G;
    }
    gNow = fwd.locked
      ? { x: lat, y: -lon, mag: stable ? hMag : 0 }
      : { x: hx / G, y: hz / G, mag: stable ? hMag : 0 };
    if (!running || !stable) { pending = null; return; }
    // apprentissage + recalage continu de l'axe avant, en ligne droite seulement
    const straightOk = headingSeen ? straight : true;
    if (trend !== 0 && straightOk && hMag > FWD.min && hMag < FWD.max) {
      if (!fwd.locked) {
        fwd.x += trend * hx / G; fwd.y += trend * hy / G; fwd.z += trend * hz / G; fwd.acc += hMag;
        if (fwd.acc >= FWD.need) {
          const dU = fwd.x * ux + fwd.y * uy + fwd.z * uz;
          fwd.x -= dU * ux; fwd.y -= dU * uy; fwd.z -= dU * uz;
          const n = Math.hypot(fwd.x, fwd.y, fwd.z) || 1; fwd.x /= n; fwd.y /= n; fwd.z /= n;
          fwd.locked = true;
        }
      } else {
        const n0 = Math.sqrt(hx ** 2 + hy ** 2 + hz ** 2) || 1;
        fwd.x += FWD.adapt * (trend * hx / n0 - fwd.x);
        fwd.y += FWD.adapt * (trend * hy / n0 - fwd.y);
        fwd.z += FWD.adapt * (trend * hz / n0 - fwd.z);
        const dU = fwd.x * ux + fwd.y * uy + fwd.z * uz;
        fwd.x -= dU * ux; fwd.y -= dU * uy; fwd.z -= dU * uz;
        const n = Math.hypot(fwd.x, fwd.y, fwd.z) || 1; fwd.x /= n; fwd.y /= n; fwd.z /= n;
      }
    }
    const vMag = Math.abs(dot) / G;
    hEma += Math.min(dt / F2_NOISE.emaMs, 1) * (hMag - hEma);
    if (hMag >= F2_NOISE.floor) { if (!floorSince) floorSince = now; floorLastAbove = now; }
    else floorSince = 0;
    if (pending) {
      const pe = pending;
      if (hMag > pe.peakH) { pe.peakH = hMag; pe.lon = lon; pe.lat = lat; }
      if (vMag > pe.peakV) pe.peakV = vMag;
      if (hEma > pe.hEmaMax) pe.hEmaMax = hEma;
      if (hMag >= TH.light) pe.lastAbove = now;
      if (now - pe.t0 >= ROAD.windowMs) {
        pending = null;
        const durMs = Math.max(floorLastAbove, pe.lastAbove) - pe.burstStart;
        const total = Math.sqrt(pe.peakV ** 2 + pe.peakH ** 2) || 1;
        if (pe.peakV / total > F1_VERT.ratio) registerEvent(pe.peakH, "road", 0, null, now);
        else if (pe.peakV > ROAD.dom * pe.peakH && (pe.lastAbove - pe.t0) <= ROAD.maxMs) registerEvent(pe.peakH, "road", 0, null, now);
        else if (pe.hEmaMax < F2_NOISE.floor) { /* vibration : ni log ni pénalité */ }
        else if (durMs < F3_MIN_MS) registerEvent(pe.peakH, "road", 0, null, now);
        else {
          let type = "jolt";
          if (pe.lon != null)
            type = Math.abs(pe.lon) >= Math.abs(pe.lat) ? (pe.lon < 0 ? "brake" : "accel") : "turn";
          if (type === "accel" && pe.peakH > PHYS.accelMax) registerEvent(pe.peakH, "road", 0, null, now);
          else {
            lastEvAt = now; // validation cinématique : conséquence GPS vérifiée plus tard
            validQueue.push({ at: now, type, g: pe.peakH, kmh0: speedKmh, hdg0: hdgNow });
          }
        }
      }
    } else if (hMag >= TH.light && now - lastEvAt >= COOLDOWN) {
      pending = { t0: now, peakH: hMag, peakV: vMag, lon, lat, lastAbove: now, burstStart: floorSince || now, hEmaMax: hEma };
    }
  }

  // ---------- GPS ----------
  function gpsSample(coords, now) {
    const kmh = coords.speed != null && coords.speed >= 0 ? coords.speed * 3.6 : speedKmh;
    speedKmh = kmh;
    speedEma += 0.15 * (kmh - speedEma);
    if (lastKmhTrend != null) {
      const dv = kmh - lastKmhTrend;
      trend = dv > 1.5 ? 1 : dv < -1.5 ? -1 : 0;
    }
    lastKmhTrend = kmh;
    const hdg = coords.heading;
    if (hdg != null && !isNaN(hdg) && hdg >= 0) hdgNow = hdg;
    if (hdg != null && !isNaN(hdg) && hdg >= 0 && kmh >= FWD.minKmh) {
      headingSeen = true;
      if (lastHdg != null) {
        let dh = Math.abs(hdg - lastHdg); if (dh > 180) dh = 360 - dh;
        const dtH = Math.max((now - lastHdgAt) / 1000, 0.2);
        straight = dh / dtH <= FWD.straightDegS;
      }
      lastHdg = hdg; lastHdgAt = now;
    } else { straight = false; lastHdg = null; }
    const p = { lat: coords.latitude, lon: coords.longitude };
    // détection auto (veille) — jamais pendant qu'un trajet attend son rôle
    if (!running && armed && !blockAutoStart) {
      if (kmh >= AUTO.startKmh) {
        if (!autoState.overSince) autoState.overSince = now;
        if (now - autoState.overSince >= AUTO.startMs) { autoState.overSince = 0; startTrip("live", true, now); onAutoStart(); }
      } else autoState.overSince = 0;
    } else if (running) {
      if (kmh <= AUTO.stopKmh) {
        if (!autoState.underSince) autoState.underSince = now;
        if (autoStarted && now - autoState.underSince >= AUTO.stopMs) { autoState.underSince = 0; const t = endTrip(now); if (t) onAutoEnd(t); }
      } else autoState.underSince = 0;
    }
    if (!running) { lastPos = p; return; }
    // validation cinématique : un geste doit avoir une conséquence GPS
    if (validQueue.length) {
      const keep = [];
      for (const q of validQueue) {
        if (q.confirmed) {
          // 2e étage : un freinage qui mène à l'arrêt est justifié, pas une faute
          if (now - q.at < STOP.checkMs) { keep.push(q); continue; }
          if (kmh <= STOP.kmh) pushEvent("brake_stop", q.g, 0, { justified: true }, true, q.at);
          else pushEvent("brake", q.g, penOfG(q.g), null, false, q.at);
          continue;
        }
        if (now - q.at < VALID.windowMs) { keep.push(q); continue; }
        const dv = kmh - q.kmh0;
        let dh = 0;
        if (q.hdg0 != null && hdgNow != null) { dh = Math.abs(hdgNow - q.hdg0); if (dh > 180) dh = 360 - dh; }
        const ok = q.type === "brake" ? dv <= -VALID.dKmh
          : q.type === "accel" ? dv >= VALID.dKmh
          : q.type === "turn" ? dh >= VALID.dDeg
          : (Math.abs(dv) >= VALID.dKmh || dh >= VALID.dDeg);
        if (!ok) { pushEvent(q.type, q.g, 0, { inv: 1 }, true, q.at); continue; }
        if (q.type === "brake") { q.confirmed = true; keep.push(q); continue; }
        pushEvent(q.type, q.g, penOfG(q.g), null, false, q.at);
      }
      validQueue = keep;
    }
    if (lastPos) { const d = haversine(lastPos, p); if (d > 2 && d < 500) dist += d; }
    lastPos = p;
    path.push({ lat: p.lat, lon: p.lon, t: (now - startAt) / 1000 });
    if (path.length > 900) path = path.filter((_, i) => i % 2 === 0);
    // limites de vitesse (1 requête / 20 s max), valeur écartée refusée au re-fetch
    if (now - lastLimitFetch > 20000) {
      lastLimitFetch = now;
      fetchLimit(p.lat, p.lon).then((l) => {
        if (!l) return;
        if (distrust && l === distrust.value && Date.now() < distrust.until) return;
        limit = l;
      }).catch(() => {});
    }
    // plausibilité : une limite très en-dessous de la vitesse soutenue = erreur de base
    if (limit && speedEma > limit * LIMIT_SANE.factor) {
      if (!implausibleSince) implausibleSince = now;
      if (now - implausibleSince >= LIMIT_SANE.badMs) {
        distrust = { value: limit, until: now + LIMIT_SANE.distrustMs };
        limit = null; implausibleSince = 0; overSince = 0;
      }
    } else implausibleSince = 0;
    if (distrust && (speedEma <= distrust.value * LIMIT_SANE.clearFactor || now >= distrust.until)) distrust = null;
    if (limit && kmh > limit + OVERSPEED_TOL) {
      if (!overSince) overSince = now;
      if (now - overSince >= OVERSPEED_SUSTAIN) {
        if (kmh < limit * LIMIT_SANE.factor) { // jamais de pénalité sur une limite implausible
          overSince = now + 15000;
          const excess = kmh - limit;
          pushEvent("speed", 0, penOfExcess(excess), { over: Math.round(excess) }, false, now);
        }
      }
    } else overSince = 0;
  }

  // ---------- cycle de trajet ----------
  function startTrip(which, auto = false, now = Date.now()) {
    autoStarted = !!auto;
    resetTripState(which, now);
  }

  function endTrip(now = Date.now()) {
    if (!running) return null;
    running = false;
    const durationSec = Math.round((now - startAt) / 1000);
    if (durationSec < MIN_TRIP_SEC && !events.length && dist < 50) return null; // trop court : ignoré
    return {
      id: now, date: new Date(now).toISOString(),
      score: computeScore(penalty, dist / 1000),
      pen100: Math.round(rate100(penalty, dist / 1000) * 10) / 10,
      durationSec,
      distanceKm: Math.round(dist / 100) / 10,
      events,
      path: compressPath(path),
      unstableSec: Math.round(unstableMs / 1000),
      mode,
    };
  }

  function getDraft(now = Date.now()) {
    return {
      startAt, savedAt: now, penalty, events, dist, unstableMs, mode,
      path: compressPath(path),
    };
  }

  function getLive(now = Date.now()) {
    return {
      score: computeScore(penalty, dist / 1000),
      gx: gNow.x, gy: gNow.y, gMag: gNow.mag,
      speed: speedKmh,
      elapsed: running ? (now - startAt) / 1000 : 0,
      count: events.filter(countsForScore).length,
      cal: fwd.locked, stable,
      unstableSec: Math.round(unstableMs / 1000),
      limit, visible,
      // Position et cap, exposes en LECTURE SEULE pour que la carte sache ou
      // se centrer et comment s'orienter. N'entre dans aucun calcul de score.
      lat: lastPos ? lastPos.lat : null,
      lon: lastPos ? lastPos.lon : null,
      cap: hdgNow,
    };
  }

  return {
    motionSample, gpsSample, startTrip, endTrip, getLive, getDraft,
    arm: () => { armed = true; },
    disarm: () => { armed = false; },
    isArmed: () => armed,
    isRunning: () => running,
    setBlockAutoStart: (b) => { blockAutoStart = !!b; },
  };
}
