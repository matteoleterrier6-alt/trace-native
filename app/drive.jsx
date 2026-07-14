// Drive : HUD vitesse + panneau limite, score live, journal des événements.
import { useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { router, Stack } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import { engine, endTripManual } from "../hooks/tripSession";
import { fmtT, fmtDur } from "../lib/util.js";
import { gradeOf, TYPE_LABEL } from "../lib/scoring.js";
import { OVERSPEED_TOL } from "../lib/params.js";
import { C, ui } from "../theme";

export default function Drive() {
  useKeepAwake();
  const [live, setLive] = useState(engine.getLive());

  useEffect(() => {
    const iv = setInterval(() => { if (engine.isRunning()) setLive(engine.getLive()); }, 200);
    return () => clearInterval(iv);
  }, []);

  const g = gradeOf(live.score);
  const over = live.limit && live.speed > live.limit + OVERSPEED_TOL;

  return (
    <View style={[ui.screen, { padding: 18, gap: 14 }]}>
      <Stack.Screen options={{ title: "Trajet en cours", headerBackVisible: false }} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Pressable style={ui.btnEnd} onPress={() => { endTripManual(); router.replace("/"); }}>
          <Text style={ui.btnGhostText}>Terminer</Text>
        </Pressable>
        <Text style={ui.tag}>{!live.stable ? "instable · pause" : live.cal ? "calibré" : "calibration…"}</Text>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 18 }}>
        <Text style={[s.speed, over && { color: C.bad }]}>{Math.round(live.speed)}</Text>
        <Text style={ui.muted}>km/h</Text>
        {live.limit != null && (
          <View style={s.sign}><Text style={s.signText}>{live.limit}</Text></View>
        )}
      </View>

      <View style={{ alignItems: "center", gap: 2 }}>
        <Text style={[s.score, { color: C[g.tone] }]}>{live.score}</Text>
        <Text style={[ui.label, { color: C[g.tone] }]}>{!live.stable ? "EN PAUSE" : g.label.toUpperCase()}</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        {[[fmtDur(live.elapsed), "durée"], [live.gMag.toFixed(2), "force g"], [String(live.count), "évts"], [`${live.unstableSec}s`, "instable"]].map(([v, l]) => (
          <View key={l} style={s.metric}>
            <Text style={s.metricVal}>{v}</Text>
            <Text style={ui.label}>{l}</Text>
          </View>
        ))}
      </View>

      <FlatList
        data={live.visible}
        keyExtractor={(e, i) => `${e.t}-${i}`}
        ListEmptyComponent={<Text style={[ui.muted, { textAlign: "center", paddingTop: 10 }]}>Conduis. Chaque geste pénalisé s'affichera ici.</Text>}
        renderItem={({ item: e }) => (
          <View style={[s.logRow, { borderLeftColor: e.sev === "hard" ? C.bad : C.warn }]}>
            <Text style={[s.logType, e.sev === "hard" && { color: C.bad }]}>{TYPE_LABEL[e.type] || e.type}</Text>
            <Text style={ui.mono}>{e.type === "speed" ? (e.over != null ? `+${e.over} km/h` : "") : `${e.g.toFixed(2)} g`}</Text>
            <Text style={[ui.mono, { color: C.muted }]}>{fmtT(e.t)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  speed: { color: C.ink, fontSize: 56, fontWeight: "700", fontVariant: ["tabular-nums"] },
  sign: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#fff", borderWidth: 6, borderColor: "#D53832", alignItems: "center", justifyContent: "center" },
  signText: { color: "#111", fontWeight: "700", fontSize: 18 },
  score: { fontSize: 64, fontWeight: "700", fontVariant: ["tabular-nums"] },
  metric: { flex: 1, backgroundColor: C.surface, borderRadius: 12, padding: 10, alignItems: "center", gap: 2 },
  metricVal: { color: C.ink, fontWeight: "700", fontSize: 16 },
  logRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.surface, borderLeftWidth: 3, borderRadius: 10, padding: 10, marginBottom: 6 },
  logType: { color: C.warn, fontWeight: "700", flex: 1, textTransform: "uppercase", fontSize: 12 },
});
