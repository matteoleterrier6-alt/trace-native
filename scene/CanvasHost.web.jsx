// Hôte web : canvas DOM. Sert à itérer vite sur la composition et les
// valeurs — le jugement final reste l'iPhone.
//
// Le conteneur est dimensionné explicitement au viewport. Sous
// react-native-web la chaîne de flex ne propage pas de hauteur fiable :
// R3F mesurait 1280×656 pour un canvas de 1280×720, donc un aspect de
// caméra faux et une image déformée. `position: fixed` + 100vw/100vh
// rend la mesure indépendante de la chaîne de parents.
//
// preserveDrawingBuffer sert uniquement à capturer le rendu pour
// l'itération visuelle ; il n'est pas repris côté natif (coût inutile).
import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { World, CAMERA, LOOK_AT } from "./World";

const FILL = { position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh" };

export default function CanvasHost() {
  // R3F ne construit son root qu'après une première mesure non nulle de son
  // conteneur, via ResizeObserver. Si l'onglet n'est pas peint au montage,
  // l'observateur ne se déclenche pas et le canvas reste à 300×150 sans la
  // moindre erreur. Un événement resize force la mesure. Sans effet quand
  // tout va bien.
  useEffect(() => {
    const kick = () => window.dispatchEvent(new Event("resize"));
    kick();
    const t = setTimeout(kick, 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <Canvas
      shadows
      camera={CAMERA}
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={FILL}
      onCreated={(state) => {
        globalThis.__r3f = state; // sonde de dev : inspection et capture
        state.camera.lookAt(...LOOK_AT);
      }}
    >
      <World />
    </Canvas>
  );
}
