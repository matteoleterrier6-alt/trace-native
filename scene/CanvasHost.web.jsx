// Hôte web : canvas DOM. Sert uniquement à itérer vite sur la
// composition et les valeurs — le jugement final reste l'iPhone.
//
// Deux ajustements propres au web :
//  - R3F mesure son conteneur avant que react-native-web ait posé le
//    layout : la mesure initiale revient à 0 et le buffer de rendu reste
//    à 300×150. Un événement resize après montage le force à recalculer.
//  - preserveDrawingBuffer permet de capturer le rendu pour l'itération
//    visuelle. Sans lui, le buffer est vidé après composition.
import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { World, CAMERA, LOOK_AT } from "./World";

const FIT = ".trace-canvas>canvas{width:100%!important;height:100%!important;display:block!important}";

export default function CanvasHost() {
  useEffect(() => {
    const kick = () => window.dispatchEvent(new Event("resize"));
    const t = setTimeout(kick, 60);
    kick();
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <style>{FIT}</style>
      <Canvas
        className="trace-canvas"
        shadows
        camera={CAMERA}
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onCreated={(state) => {
          globalThis.__r3f = state; // sonde de dev : inspection du rendu depuis la console
          state.camera.lookAt(...LOOK_AT);
          // Sous react-native-web, la boucle interne de R3F ne démarre pas
          // (frame reste à 0 alors que le renderer fonctionne : un rendu manuel
          // produit bien ses draw calls). On la pilote donc nous-mêmes.
          // Spécifique au harnais web — le natif passe par expo-gl, à vérifier
          // sur iPhone. À reprendre à l'étape 3 quand useFrame sera nécessaire.
          const tick = () => {
            state.gl.render(state.scene, state.camera);
            state.__raf = requestAnimationFrame(tick);
          };
          tick();
        }}
        style={{ position: "absolute", inset: 0 }}
      >
        <World />
      </Canvas>
    </>
  );
}
