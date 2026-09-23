// Style de carte TRACE : tout blanc, mais l'eau et le vegetal restent
// distinguables. Valide visuellement avant portage (proto/map.html).
//
// On part d'un style ouvert et minimal puis on le repeint entierement :
// plus sûr et plus court que d'ecrire 120 couches a la main, et on suit
// automatiquement les evolutions du schema de tuiles.
//
// Tuiles : OpenFreeMap, libre, sans cle d'API ni quota.
import { M } from "../theme";

const SOURCE = "https://tiles.openfreemap.org/styles/positron";

const estEau = (id) => /water|ocean|sea|river|lake/i.test(id);
const estVert = (id) => /park|wood|forest|grass|green|landcover|landuse|pitch|garden|cemetery/i.test(id);
const estRoute = (id) => /road|highway|street|motorway|trunk|primary|secondary|tertiary|transport/i.test(id);
const estMajeure = (id) => /motorway|trunk|primary/i.test(id);
const estLisere = (id) => /casing|outline/i.test(id);

export function repeindre(style) {
  (style.layers || []).forEach((l) => {
    const id = l.id || "";
    if (l.type === "background") { l.paint = { "background-color": M.terre }; return; }
    if (l.type === "fill") {
      l.paint = l.paint || {};
      l.paint["fill-color"] = estEau(id) ? M.eau : estVert(id) ? M.vert : M.terre;
      l.paint["fill-opacity"] = 1;
      delete l.paint["fill-outline-color"];
      return;
    }
    if (l.type === "line") {
      l.paint = l.paint || {};
      if (estEau(id)) l.paint["line-color"] = M.eau;
      // Les axes majeurs sont le point le plus clair : ils guident l'oeil.
      // Le lisere est ce qui fait exister une route blanche sur fond blanc.
      else if (estRoute(id)) l.paint["line-color"] = estLisere(id) ? M.liseré : (estMajeure(id) ? M.route : "#F8FAFB");
      else l.paint["line-color"] = M.liseré;
      return;
    }
    if (l.type === "symbol") {
      l.paint = l.paint || {};
      l.paint["text-color"] = M.attenue;
      l.paint["text-halo-color"] = "#FFFFFF";
      l.paint["text-halo-width"] = 1.6;
      return;
    }
    if (l.type === "fill-extrusion") {
      l.paint = { "fill-extrusion-color": M.bati, "fill-extrusion-opacity": 1 };
      return;
    }
  });

  // Batiments extrudes : c'est ce qui donne le relief de maquette.
  const src = (style.layers || []).find((l) => l["source-layer"] === "building");
  if (src && !style.layers.some((l) => l.id === "trace-bati")) {
    style.layers.push({
      id: "trace-bati", type: "fill-extrusion", source: src.source, "source-layer": "building",
      minzoom: 14,
      paint: {
        "fill-extrusion-color": M.bati,
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 8],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 1,
      },
    });
  }
  return style;
}

export async function chargerStyleTrace() {
  const brut = await fetch(SOURCE).then((r) => r.json());
  return repeindre(brut);
}

// Reglages de camera partages entre la carte et la scene 3D.
// Seul le PITCH doit etre commun : il fait que la voiture parait couchee sur
// le meme plan que la carte. L'echelle, elle, est independante — au zoom d'un
// GPS une vraie voiture ferait 11 pixels, donc comme Waze on la dessine
// volontairement surdimensionnee.
export const VUE = {
  pitch: 60,
  zoom: 17.4,
  avance: 0.28,   // la carte se centre en avant de la voiture (fraction de hauteur d'ecran)
};
