// Hote natif : contexte GL via expo-gl. La scene rendue est exactement la
// meme que sur web, seul le backend change.
import { Canvas } from "@react-three/fiber/native";

export default function CanvasHost({ camera, lookAt, children }) {
  return (
    <Canvas
      frameloop="demand"
      camera={camera}
      dpr={[1, 1.75]}   // plafonne : un ecran 3x couterait 9 fois plus de pixels
      gl={{ alpha: true, antialias: true }}
      style={{ flex: 1, backgroundColor: "transparent" }}
      onCreated={(state) => {
        state.gl.setClearAlpha(0); // la carte doit rester visible dessous
        if (lookAt) state.camera.lookAt(...lookAt);
      }}
    >
      {children}
    </Canvas>
  );
}
