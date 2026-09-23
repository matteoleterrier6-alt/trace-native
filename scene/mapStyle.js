// Style de carte TRACE — ecrit a la main, volontairement minimal.
//
// Sept couches au lieu des 55 d'un style tout fait : on ne garde que ce qui
// sert a conduire. Pas de source raster, pas de sprite d'icones, donc moins
// de requetes et moins de choses qui peuvent echouer.
//
// Tuiles : OpenFreeMap (schema OpenMapTiles), libres, sans cle ni quota.
import { M } from "../theme";

const TUILES = "https://tiles.openfreemap.org/planet";
const POLICES = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const POLICE = ["Noto Sans Regular"];

// Largeur des routes selon le zoom. Les axes majeurs sont plus larges et
// plus clairs : ce sont eux qui structurent la lecture.
const largeur = (min, max) => [
  "interpolate", ["exponential", 1.4], ["zoom"],
  12, min, 18, max,
];

export const STYLE_TRACE = {
  version: 8,
  glyphs: POLICES,
  sources: { omt: { type: "vector", url: TUILES } },
  layers: [
    { id: "fond", type: "background", paint: { "background-color": M.terre } },

    // Vegetal et eau : les deux seuls reperes autorises a se distinguer.
    { id: "vegetation", type: "fill", source: "omt", "source-layer": "park",
      paint: { "fill-color": M.vert } },
    { id: "vegetation-sol", type: "fill", source: "omt", "source-layer": "landcover",
      filter: ["in", ["get", "class"], ["literal", ["wood", "grass", "scrub"]]],
      paint: { "fill-color": M.vert } },
    { id: "eau", type: "fill", source: "omt", "source-layer": "water",
      paint: { "fill-color": M.eau } },

    // Les batiments AVANT les routes : leur relief ne doit pas manger la chaussee.
    { id: "batiments", type: "fill-extrusion", source: "omt", "source-layer": "building",
      minzoom: 15,
      paint: {
        "fill-extrusion-color": M.bati,
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 8],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 1,
      } },

    // Le lisere est ce qui fait exister une route blanche sur un fond blanc.
    { id: "routes-lisere", type: "line", source: "omt", "source-layer": "transportation",
      filter: ["!", ["in", ["get", "class"], ["literal", ["path", "track"]]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": M.liseré, "line-width": largeur(2.4, 22) } },
    { id: "routes", type: "line", source: "omt", "source-layer": "transportation",
      filter: ["!", ["in", ["get", "class"], ["literal", ["path", "track"]]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": M.route, "line-width": largeur(1.2, 18) } },

    // Les noms de rues, comme sur un GPS.
    { id: "noms-rues", type: "symbol", source: "omt", "source-layer": "transportation_name",
      minzoom: 14,
      layout: {
        "text-field": ["get", "name"], "text-font": POLICE, "text-size": 11,
        "symbol-placement": "line", "text-max-angle": 30,
      },
      paint: { "text-color": M.attenue, "text-halo-color": "#FFFFFF", "text-halo-width": 1.6 } },
  ],
};

// Reglages de camera partages entre la carte et la scene 3D.
//
// LE PITCH EST LA VALEUR CRITIQUE. A 60 degres l'horizon entre dans le cadre
// et on voit des kilometres de ville : c'etait l'erreur. A 40, la profondeur
// est trois fois moindre — on voit sa rue et les suivantes, comme sur un GPS,
// tout en gardant le relief des batiments.
export const VUE = { pitch: 40, zoom: 17 };
