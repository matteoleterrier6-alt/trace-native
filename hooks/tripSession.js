// Couche de liaison Expo <-> moteur pur : capteurs, GPS, veille, wake lock,
// drafts anti-crash, scellement des trajets. Singleton partagé par les écrans.
import { Platform } from "react-native";
import { DeviceMotion } from "expo-sensors";
import * as Location from "expo-location";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Crypto from "expo-crypto";
import { createTripEngine } from "../lib/engine.js";
import { fetchSpeedLimit } from "../lib/limits.js";
import { sealTrip, verifyChain } from "../lib/chain.js";
import { loadTrips, saveTrips, saveDraft, clearDraft } from "../lib/storage.js";
import { SNAPSHOT_MS } from "../lib/params.js";

const sha256 = (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);

const listeners = new Set();
const notify = () => listeners.forEach((f) => f());
export const session = {
  pendingTrip: null, // trajet en attente de rôle
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

let draftIv = null;
function startDraftLoop() {
  stopDraftLoop();
  draftIv = setInterval(() => { if (engine.isRunning()) saveDraft(engine.getDraft()); }, SNAPSHOT_MS);
}
function stopDraftLoop() { if (draftIv) clearInterval(draftIv); draftIv = null; }

export const engine = createTripEngine({
  fetchLimit: fetchSpeedLimit,
  onAutoStart: () => { startDraftLoop(); notify(); },
  onAutoEnd: (trip) => {
    stopDraftLoop();
    session.pendingTrip = trip;
    engine.setBlockAutoStart(true);
    notify();
  },
});

let motionSub = null, locSub = null, sensorsOn = false;

// L'implémentation web d'expo-sensors est peu fiable (doc SDK 57) : sur web
// on écoute window.devicemotion directement — même format d'événement.
function subscribeMotion(handler) {
  if (Platform.OS === "web") {
    const fn = (e) => handler({ accelerationIncludingGravity: e.accelerationIncludingGravity, rotationRate: e.rotationRate });
    window.addEventListener("devicemotion", fn);
    return { remove: () => window.removeEventListener("devicemotion", fn) };
  }
  DeviceMotion.setUpdateInterval(50); // ~20 Hz
  return DeviceMotion.addListener(handler);
}

export async function attachSensors() {
  if (sensorsOn) return true;
  const loc = await Location.requestForegroundPermissionsAsync();
  if (!loc.granted) return false;
  if (Platform.OS !== "web") {
    try {
      const m = await DeviceMotion.requestPermissionsAsync();
      if (m && m.granted === false) return false;
    } catch (e) { /* pas de permission requise sur cette plateforme */ }
  }
  motionSub = subscribeMotion((d) => {
    const a = d.accelerationIncludingGravity || d.acceleration;
    if (a) engine.motionSample(a, d.rotationRate || {}, Date.now());
  });
  locSub = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    (pos) => engine.gpsSample(pos.coords, pos.timestamp || Date.now()),
  );
  sensorsOn = true;
  return true;
}

export function detachSensors() {
  if (motionSub) motionSub.remove();
  if (locSub) locSub.remove();
  motionSub = null; locSub = null; sensorsOn = false;
}

export async function armStandby() {
  const ok = await attachSensors();
  if (!ok) return false;
  engine.arm();
  try { await activateKeepAwakeAsync("trace"); } catch (e) {}
  notify();
  return true;
}

export function disarm() {
  engine.disarm();
  if (!engine.isRunning()) { detachSensors(); try { deactivateKeepAwake("trace"); } catch (e) {} }
  notify();
}

export async function startManual() {
  const ok = await attachSensors();
  if (!ok) return false;
  try { await activateKeepAwakeAsync("trace"); } catch (e) {}
  engine.startTrip("live", false);
  startDraftLoop();
  notify();
  return true;
}

export function endTripManual() {
  const trip = engine.endTrip();
  stopDraftLoop();
  if (!engine.isArmed()) { detachSensors(); try { deactivateKeepAwake("trace"); } catch (e) {} }
  if (trip) { session.pendingTrip = trip; engine.setBlockAutoStart(true); }
  notify();
  return trip;
}

export async function confirmPendingRole(role) {
  const trip = { ...session.pendingTrip, role };
  const trips = await loadTrips();
  await sealTrip(trip, trips.length ? trips[0].hash : "genesis", sha256);
  const next = [trip, ...trips];
  await saveTrips(next);
  await clearDraft();
  session.pendingTrip = null;
  engine.setBlockAutoStart(false);
  notify();
  return next;
}

export async function discardPending() {
  await clearDraft();
  session.pendingTrip = null;
  engine.setBlockAutoStart(false);
  notify();
}

export async function checkChain(trips) {
  return verifyChain(trips, sha256);
}

// Point d'accès de dev (tests e2e web / debug) — mêmes fonctions que les boutons.
if (typeof globalThis !== "undefined") {
  globalThis.__trace = { engine, session, armStandby, disarm, startManual, endTripManual, confirmPendingRole, discardPending };
}
