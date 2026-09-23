// Carte cote web : maplibre-gl. Permet de juger le rendu dans un navigateur
// sans attendre un development build. Le style est local : aucun telechargement
// de style, donc un demarrage immediat et une chose de moins qui peut echouer.
import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { STYLE_TRACE, VUE } from "./mapStyle";
import { M } from "../theme";

export default function MapHost({ lat, lon, cap }) {
  const div = useRef(null);
  const map = useRef(null);

  useEffect(() => {
    if (map.current || !div.current) return;
    map.current = new maplibregl.Map({
      container: div.current,
      style: STYLE_TRACE,
      center: [lon ?? 7.5886, lat ?? 47.5596],
      zoom: VUE.zoom,
      pitch: VUE.pitch,
      bearing: cap ?? 0,
      attributionControl: false,
      interactive: false,   // la carte suit le trajet, on ne la manipule pas
    });
    return () => { map.current?.remove(); map.current = null; };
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
