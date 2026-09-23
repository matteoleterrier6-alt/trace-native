// Carte cote web : maplibre-gl. Permet de juger le rendu dans un navigateur
// sans attendre un development build.
import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { chargerStyleTrace, VUE } from "./mapStyle";
import { M } from "../theme";

export default function MapHost({ lat, lon, cap }) {
  const div = useRef(null);
  const map = useRef(null);

  useEffect(() => {
    if (map.current || !div.current) return;
    let annule = false;
    chargerStyleTrace().then((style) => {
      if (annule || !div.current) return;
      map.current = new maplibregl.Map({
        container: div.current,
        style,
        center: [lon ?? 2.3364, lat ?? 48.8606],
        zoom: VUE.zoom,
        pitch: VUE.pitch,
        bearing: cap ?? 0,
        attributionControl: false,
        interactive: false,   // la carte suit le trajet, on ne la manipule pas
      });
      // La carte se centre en avant de la voiture : celle-ci apparait donc
      // dans le tiers bas, comme sur un GPS.
      map.current.on("load", () => {
        const h = div.current?.clientHeight || 800;
        map.current.setPadding({ top: h * VUE.avance * 2, bottom: 0, left: 0, right: 0 });
      });
    });
    return () => { annule = true; map.current?.remove(); map.current = null; };
  }, []);

  // Suivi : la carte glisse vers la position courante et pivote avec le cap.
  useEffect(() => {
    if (!map.current || lat == null || lon == null) return;
    map.current.easeTo({
      center: [lon, lat],
      bearing: cap ?? map.current.getBearing(),
      duration: 900,
      easing: (t) => t,
    });
  }, [lat, lon, cap]);

  return <div ref={div} style={{ position: "absolute", inset: 0, background: M.terre }} />;
}
