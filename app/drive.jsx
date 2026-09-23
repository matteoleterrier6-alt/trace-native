// Trajet en cours : la voiture 3D posee sur le monde, la vitesse et la
// limitation en haut, tout le reste en annotations discretes.
//
// Le fond sera la carte MapLibre (development build requis) ; en attendant
// il porte la couleur de terre du style, pour que le cadrage et les valeurs
// soient deja justes.
import { useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { router, Stack } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { engine, endTripManual } from "../hooks/tripSession";
import { fmtT, fmtDur } from "../lib/util.js";
import { gradeOf, TYPE_LABEL } from "../lib/scoring.js";
import { OVERSPEED_TOL } from "../lib/params.js";
import MapHost from "../scene/MapHost";
import CanvasHost from "../scene/CanvasHost";
import { DriveScene, CAMERA, LOOK_AT } from "../scene/DriveScene";
import { M } from "../theme";

export default function Drive() {
  useKeepAwake();
  const inset = useSafeAreaInsets();
  const [live, setLive] = useState(engine.getLive());

  useEffect(() => {
    const iv = setInterval(() => { if (engine.isRunning()) setLive(engine.getLive()); }, 100);
    return () => clearInterval(iv);
  }, []);

  const g = gradeOf(live.score);
  const over = live.limit && live.speed > live.limit + OVERSPEED_TOL;

  return (
    <View style={s.monde}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Le monde : vraies routes, style blanc TRACE, incline comme un GPS. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <MapHost lat={live.lat} lon={live.lon} cap={live.cap} />
      </View>

      {/* La voiture, posee dessus. Fond transparent. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <CanvasHost camera={CAMERA} lookAt={LOOK_AT}>
          <DriveScene live={live} />
        </CanvasHost>
      </View>

      {/* HAUT : vitesse et limitation, comme convenu. */}
      <View style={[s.haut, { paddingTop: inset.top + 8 }]} pointerEvents="box-none">
        <Pressable style={s.terminer} onPress={() => { endTripManual(); router.replace("/"); }}>
          <Text style={s.terminerTxt}>Terminer</Text>
        </Pressable>

        <View style={s.vitesseBloc}>
          <Text style={[s.vitesse, over && { color: M.alerte }]}>{Math.round(live.speed)}</Text>
          <Text style={s.unite}>km/h</Text>
        </View>

        {live.limit != null ? (
          <View style={[s.panneau, over && s.panneauAlerte]}>
            <Text style={s.panneauTxt}>{live.limit}</Text>
          </View>
        ) : (
          <View style={s.panneauVide} />
        )}
      </View>

      {/* BAS : le score et l'etat, en retrait. */}
      <View style={[s.bas, { paddingBottom: inset.bottom + 10 }]} pointerEvents="box-none">
        <View style={s.journal} pointerEvents="none">
          <FlatList
            data={live.visible}
            inverted
            keyExtractor={(e, i) => `${e.t}-${i}`}
            renderItem={({ item: e }) => (
              <View style={s.ligne}>
                <View style={[s.pastille, { backgroundColor: e.sev === "hard" ? M.alerte : "#C9A227" }]} />
                <Text style={s.ligneTxt}>{TYPE_LABEL[e.type] || e.type}</Text>
                <Text style={s.ligneVal}>
                  {e.type === "speed" ? (e.over != null ? `+${e.over} km/h` : "") : `${e.g.toFixed(2)} g`}
                </Text>
                <Text style={s.ligneT}>{fmtT(e.t)}</Text>
              </View>
            )}
          />
        </View>

        <View style={s.socle}>
          <View>
            <Text style={s.score}>{live.score}</Text>
            <Text style={s.grade}>{!live.stable ? "EN PAUSE" : g.label.toUpperCase()}</Text>
          </View>
          <View style={s.metriques}>
            {[[fmtDur(live.elapsed), "durée"], [live.gMag.toFixed(2), "g"],
              [String(live.count), "évts"], [`${live.unstableSec}s`, "instable"]].map(([v, l]) => (
              <View key={l} style={s.metrique}>
                <Text style={s.metriqueVal}>{v}</Text>
                <Text style={s.metriqueLbl}>{l}</Text>
              </View>
            ))}
          </View>
          <Text style={s.calibration}>
            {!live.stable ? "téléphone instable · scoring suspendu" : live.cal ? "axe calibré" : "calibration en cours…"}
          </Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  monde: { flex: 1, backgroundColor: M.terre },
  haut: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row",
    alignItems: "center", gap: 12, paddingHorizontal: 16 },
  terminer: { borderWidth: 1, borderColor: "rgba(28,37,48,.16)", borderRadius: 10,
    paddingVertical: 7, paddingHorizontal: 13, backgroundColor: "rgba(255,255,255,.72)" },
  terminerTxt: { color: M.encre, fontWeight: "600", fontSize: 13 },
  vitesseBloc: { flex: 1, flexDirection: "row", alignItems: "baseline", justifyContent: "flex-end", gap: 5 },
  vitesse: { color: M.encre, fontSize: 46, fontWeight: "700", fontVariant: ["tabular-nums"], letterSpacing: -1 },
  unite: { color: M.attenue, fontSize: 12, fontWeight: "600" },
  panneau: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#fff",
    borderWidth: 5, borderColor: "#D53832", alignItems: "center", justifyContent: "center" },
  panneauAlerte: { borderColor: M.alerte },
  panneauVide: { width: 46, height: 46 },
  panneauTxt: { color: "#111", fontWeight: "700", fontSize: 16 },
  bas: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16, gap: 10 },
  journal: { maxHeight: 108 },
  ligne: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  pastille: { width: 6, height: 6, borderRadius: 3 },
  ligneTxt: { flex: 1, color: M.encre, fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  ligneVal: { color: M.encre, fontSize: 12, fontVariant: ["tabular-nums"] },
  ligneT: { color: M.attenue, fontSize: 11, fontVariant: ["tabular-nums"] },
  socle: { flexDirection: "row", alignItems: "flex-end", gap: 14, flexWrap: "wrap" },
  score: { color: M.encre, fontSize: 34, fontWeight: "700", fontVariant: ["tabular-nums"], lineHeight: 36 },
  grade: { color: M.attenue, fontSize: 10, letterSpacing: 1.1, fontWeight: "600" },
  metriques: { flex: 1, flexDirection: "row", gap: 14, justifyContent: "flex-end" },
  metrique: { alignItems: "flex-end" },
  metriqueVal: { color: M.encre, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] },
  metriqueLbl: { color: M.attenue, fontSize: 9, letterSpacing: 0.6, textTransform: "uppercase" },
  calibration: { width: "100%", color: M.attenue, fontSize: 10.5, letterSpacing: 0.3 },
});
