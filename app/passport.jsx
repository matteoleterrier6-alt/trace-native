// Passeport : agrégation des trajets conducteur, moyenne, chaîne d'intégrité,
// historique, export JSON (partage natif).
import { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, Share } from "react-native";
import { Stack } from "expo-router";
import { loadTrips } from "../lib/storage.js";
import { checkChain } from "../hooks/tripSession";
import { gradeOf, countsForScore } from "../lib/scoring.js";
import { fmtDur } from "../lib/util.js";
import { C, ui } from "../theme";

export default function Passport() {
  const [trips, setTrips] = useState([]);
  const [chainOk, setChainOk] = useState(null);

  useEffect(() => {
    (async () => {
      const t = await loadTrips();
      setTrips(t);
      setChainOk(await checkChain(t));
    })();
  }, []);

  const real = trips.filter((t) => t.role !== "passenger");
  const n = real.length;
  const avg = n ? Math.round(real.reduce((s, t) => s + t.score, 0) / n) : 0;
  const g = gradeOf(avg);
  const totalSec = real.reduce((s, t) => s + t.durationSec, 0);
  const totalKm = Math.round(real.reduce((s, t) => s + (t.distanceKm || 0), 0) * 10) / 10;
  const penEv = real.flatMap((t) => (t.events || []).filter(countsForScore));
  const hours = Math.max(totalSec / 3600, 1 / 60);
  const evPerH = Math.round((penEv.length / hours) * 10) / 10;

  const exportJson = () => Share.share({ message: JSON.stringify(trips, null, 2), title: "trace-donnees.json" });

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 20, gap: 14 }}>
      <Stack.Screen options={{ title: "Passeport conducteur" }} />
      {n === 0 ? (
        <Text style={ui.muted}>Ton passeport est vide. Roule un premier trajet en conducteur.</Text>
      ) : (
        <>
          <View style={[ui.card, { alignItems: "center", gap: 4 }]}>
            <Text style={[{ fontSize: 64, fontWeight: "700" }, { color: C[g.tone] }]}>{avg}</Text>
            <Text style={[ui.label, { color: C[g.tone] }]}>{g.label.toUpperCase()}</Text>
            <Text style={ui.muted}>{n} trajet{n > 1 ? "s" : ""} conducteur · {fmtDur(totalSec)}{totalKm ? ` · ${totalKm} km` : ""} · {evPerH} évts/h</Text>
            <Text style={[ui.muted, { color: chainOk === false ? C.bad : C.good }]}>
              {chainOk === false ? "⚠ Chaîne d'intégrité rompue — trajets modifiés ou supprimés." : "Chaîne d'intégrité vérifiée."}
            </Text>
            <Text style={[ui.muted, { fontSize: 11 }]}>Prototype — non certifié (horodatage serveur en P5).</Text>
          </View>
          <Text style={ui.label}>Historique</Text>
          {trips.slice(0, 20).map((t) => (
            <View key={t.id} style={[ui.card, { flexDirection: "row", alignItems: "center", gap: 12, opacity: t.role === "passenger" ? 0.5 : 1 }]}>
              <Text style={[{ fontSize: 20, fontWeight: "700", width: 40 }, { color: t.role === "passenger" ? C.muted : C[gradeOf(t.score).tone] }]}>
                {t.role === "passenger" ? "—" : t.score}
              </Text>
              <Text style={[ui.muted, { flex: 1 }]}>
                {t.role === "passenger" ? "passager · exclu" : `${fmtDur(t.durationSec)}${t.distanceKm ? ` · ${t.distanceKm} km` : ""} · ${t.pen100 != null ? `${t.pen100} pén./100 km` : `${(t.events || []).length} évts`}`}
              </Text>
              <Text style={ui.mono}>{new Date(t.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</Text>
            </View>
          ))}
          <Pressable style={ui.btnGhost} onPress={exportJson}>
            <Text style={ui.btnGhostText}>Exporter mes données (JSON)</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
