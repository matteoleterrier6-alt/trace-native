// Design system TRACÉ (cockpit télémétrie nocturne) — couleurs et styles partagés.
import { StyleSheet } from "react-native";

export const C = {
  bg: "#0A0F14", surface: "#131C24", surface2: "#1D2A34",
  ink: "#E8EDF1", muted: "#6B7C8A",
  good: "#2FD08A", warn: "#F4B740", bad: "#F2604C", volt: "#4CC2FF",
};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  h1: { color: C.ink, fontSize: 32, fontWeight: "700", lineHeight: 36 },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: "rgba(232,237,241,.07)", padding: 16, gap: 8 },
  cardTitle: { color: C.ink, fontSize: 18, fontWeight: "700" },
  label: { color: C.muted, fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase" },
  muted: { color: C.muted, fontSize: 13, lineHeight: 19 },
  mono: { color: C.ink, fontVariant: ["tabular-nums"], fontSize: 12 },
  big: { fontSize: 40, fontWeight: "700" },
  btnPrimary: { backgroundColor: C.volt, borderRadius: 13, padding: 15, alignItems: "center" },
  btnPrimaryText: { color: "#04141f", fontWeight: "700", fontSize: 16 },
  btnGhost: { borderWidth: 1, borderColor: "rgba(232,237,241,.15)", borderRadius: 13, padding: 15, alignItems: "center" },
  btnGhostText: { color: "#E8EDF1", fontWeight: "600", fontSize: 15 },
  btnEnd: { borderWidth: 1, borderColor: "rgba(232,237,241,.15)", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16 },
  tag: { color: "#6B7C8A", fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
});
