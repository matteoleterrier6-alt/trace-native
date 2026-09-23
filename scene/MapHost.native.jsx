// Carte cote natif : MapLibre Native via @maplibre/maplibre-react-native.
// Impose un development build — Expo Go ne peut pas la charger.
//
// La camera est pilotee par la position que le moteur publie deja : on evite
// ainsi une seconde souscription GPS, qui doublerait la consommation.
import { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import { Map, Camera } from "@maplibre/maplibre-react-native";
import { chargerStyleTrace, VUE } from "./mapStyle";
import { M } from "../theme";

export default function MapHost({ lat, lon, cap }) {
  const [style, setStyle] = useState(null);

  useEffect(() => {
    let annule = false;
    chargerStyleTrace()
      .then((s) => { if (!annule) setStyle(s); })
      .catch(() => { if (!annule) setStyle(null); }); // hors ligne : fond uni, l'app continue
    return () => { annule = true; };
  }, []);

  if (!style) return <View style={[StyleSheet.absoluteFill, { backgroundColor: M.terre }]} />;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={style}
        logo={false}
        attribution={false}
        compass={false}
        scaleBar={false}
        dragPan={false}
        touchZoom={false}
        touchRotate={false}
        doubleTapZoom={false}
      >
        <Camera
          center={[lon ?? 2.3364, lat ?? 48.8606]}
          zoom={VUE.zoom}
          pitch={VUE.pitch}
          bearing={cap ?? 0}
          duration={900}
          easing="linear"
        />
      </Map>
    </View>
  );
}
