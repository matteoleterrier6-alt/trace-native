// Home : veille auto, démarrage manuel, stats de la dernière session,
// attribution du rôle (conducteur/passager) et récupération de trajet interrompu.
import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { router, Stack } from "expo-router";
import { engine, session, armStandby, disarm, startManual, confirmPendingRole, discardPending } from "../hooks/tripSession";
import { loadTrips, loadDraft } from "../lib/storage.js";
import { draftToTrip, fmtDur } from "../lib/util.js";
import { gradeOf } from "../lib/scoring.js";
import { DRAFT_MIN_MS } from "../lib/params.js";
import { C, ui } from "../theme";

export default function Home() {
  const [trips, setTrips] = useState([]);
  const [armed, setArmed] = useState(engine.isArmed());
  const [pending, setPending] = useState(session.pendingTrip);
  const [hint, setHint] = useState("");

  const refresh = useCallback(async () => {
    setArmed(engine.isArmed());
    setPending(session.pendingTrip);
    setTrips(await loadTrips());
    if (engine.isRunning()) router.push("/drive"); // veille : trajet auto-démarré
  }, []);

  useEffect(() => {
    (async () => {
      setTrips(await loadTrips());
      const d = await loadDraft(); // trajet interrompu (crash) → récupéré
      if (d && d.startAt && d.savedAt - d.startAt >= DRAFT_MIN_MS && !session.pendingTrip) {
        session.pendingTrip = draftToTrip(d);
        setPending(session.pendingTrip);
      }
    })();
    return session.subscribe(refresh);
  }, [refresh]);

  const last = trips[0];
  const driver = trips.filter((t) => t.role !== "passenger");
  const avg = driver.length ? Math.round(driver.reduce((s, t) => s + t.score, 0) / driver.length) : null;

  const onRole = async (role) => { await confirmPendingRole(role); setPending(null); setTrips(await loadTrips()); };

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 20, gap: 14 }}>
      <Stack.Screen options={{ title: "TRACÉ · natif" }} />
      <Text style={ui.h1}>Chaque trajet{"\n"}construit ta preuve.</Text>

      {pending && (
        <View style={[ui.card, { borderColor: C.volt }]}>
          <Text style={ui.cardTitle}>{pending.recovered ? "Trajet récupéré — qui conduisait ?" : "Qui conduisait ?"}</Text>
          <Text style={ui.muted}>
            {fmtDur(pending.durationSec)}{pending.distanceKm ? ` · ${pending.distanceKm} km` : ""} · score {pending.score}.
            Seuls tes trajets conducteur comptent dans ton passeport.
          </Text>
          <Pressable style={ui.btnPrimary} onPress={() => onRole("driver")}>
            <Text style={ui.btnPrimaryText}>Je conduisais</Text>
          </Pressable>
          <Pressable style={ui.btnGhost} onPress={() => onRole("passenger")}>
            <Text style={ui.btnGhostText}>J'étais passager — exclure</Text>
          </Pressable>
          {pending.recovered && (
            <Pressable style={ui.btnGhost} onPress={async () => { await discardPending(); setPending(null); }}>
              <Text style={ui.btnGhostText}>Jeter ce trajet (incomplet)</Text>
            </Pressable>
          )}
        </View>
      )}

      {!armed ? (
        <Pressable style={ui.btnPrimary} onPress={async () => { const ok = await armStandby(); setHint(ok ? "Veille active : le trajet démarrera seul dès que tu rouleras." : "Permissions capteurs/GPS refusées."); }}>
          <Text style={ui.btnPrimaryText}>Lancer une veille</Text>
        </Pressable>
      ) : (
        <Pressable style={[ui.btnGhost, { borderColor: C.volt }]} onPress={() => { disarm(); setHint(""); }}>
          <Text style={[ui.btnGhostText, { color: C.volt }]}>● Veille active — toucher pour couper</Text>
        </Pressable>
      )}
      <Pressable style={ui.btnGhost} onPress={async () => { const ok = await startManual(); if (ok) router.push("/drive"); else setHint("Permissions capteurs/GPS refusées."); }}>
        <Text style={ui.btnGhostText}>Démarrer manuellement</Text>
      </Pressable>
      <Pressable style={ui.btnGhost} onPress={() => router.push("/passport")}>
        <Text style={[ui.btnGhostText, { color: C.volt }]}>Ouvrir mon passeport{avg != null ? ` · ${avg}` : ""}</Text>
      </Pressable>
      {!!hint && <Text style={[ui.muted, { color: C.warn }]}>{hint}</Text>}

      <View style={ui.card}>
        <Text style={ui.label}>Dernière session</Text>
        {last ? (
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}>
            <Text style={[ui.big, { color: C[gradeOf(last.score).tone] }]}>{last.role === "passenger" ? "—" : last.score}</Text>
            <Text style={ui.muted}>
              {last.role === "passenger" ? "passager · exclu" : gradeOf(last.score).label} · {fmtDur(last.durationSec)}
              {last.distanceKm ? ` · ${last.distanceKm} km` : ""} · {last.events.length} évts
            </Text>
          </View>
        ) : (
          <Text style={ui.muted}>Aucun trajet. Lance la veille, pose le téléphone, roule.</Text>
        )}
      </View>
    </ScrollView>
  );
}
