// Hote web : canvas DOM transparent. Sert a iterer vite sur la composition —
// le jugement final reste l'iPhone.
//
// Conteneur dimensionne explicitement au viewport : sous react-native-web la
// chaine de flex ne propage pas de hauteur fiable, et R3F mesurait 1280x656
// pour un canvas de 1280x720, donc un aspect de camera faux.
import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";

// Unites de viewport volontairement : avec width/height en pourcentage, la
// mesure depend de la chaine de parents react-native-web, qui ne se resout
// pas de maniere fiable. Le canvas doit de toute facon couvrir l'ecran.
const FILL = { position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh" };

export default function CanvasHost({ camera, lookAt, children }) {
  // R3F ne construit son root qu'apres une premiere mesure non nulle de son
  // conteneur, via ResizeObserver. Si l'onglet n'est pas peint au montage,
  // l'observateur ne se declenche jamais : le canvas reste a 300x150, aucune
  // geometrie n'est rendue, et l'ecran reste vide sans la moindre erreur.
  useEffect(() => {
    const kick = () => window.dispatchEvent(new Event("resize"));
    kick();
    const t = setTimeout(kick, 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <Canvas
      frameloop="demand"
      camera={camera}
      dpr={[1, 1.75]}   // plafonne : un ecran 3x couterait 9 fois plus de pixels
      gl={{ alpha: true, antialias: true }}
      style={FILL}
      onCreated={(state) => {
        globalThis.__r3f = state; // sonde de dev
        state.gl.setClearAlpha(0); // la carte doit rester visible dessous
        if (lookAt) state.camera.lookAt(...lookAt);
      }}
    >
      {children}
    </Canvas>
  );
}
