// Persistance AsyncStorage (remplace window.storage du web).
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORE_KEY, DRAFT_KEY } from "./params.js";

export async function loadTrips() {
  try { const raw = await AsyncStorage.getItem(STORE_KEY); return raw ? JSON.parse(raw) : []; }
  catch (e) { return []; }
}
export async function saveTrips(trips) {
  try { await AsyncStorage.setItem(STORE_KEY, JSON.stringify(trips)); return true; }
  catch (e) { return false; }
}
export async function loadDraft() {
  try { const raw = await AsyncStorage.getItem(DRAFT_KEY); return raw ? JSON.parse(raw) : null; }
  catch (e) { return null; }
}
export async function saveDraft(draft) {
  try { await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {}
}
export async function clearDraft() {
  try { await AsyncStorage.removeItem(DRAFT_KEY); } catch (e) {}
}
