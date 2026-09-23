// Carte cote natif : MapLibre Native via @maplibre/maplibre-react-native.
// Impose un development build — Expo Go ne peut pas la charger.
//
// La camera est pilotee par la position que le moteur publie deja : on evite
// ainsi une seconde souscription GPS, qui doublerait la consommation.
import { View, StyleSheet } from "react-native";
import { Map, Camera } from "@maplibre/maplibre-react-native";
import { STYLE_TRACE, VUE } from "./mapStyle";

export default function MapHost({ lat, lon, cap }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={STYLE_TRACE}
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
          center={[lon ?? 7.5886, lat ?? 47.5596]}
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
