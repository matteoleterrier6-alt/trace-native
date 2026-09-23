// Hote natif : contexte GL via expo-gl. La scene rendue est exactement la
// meme que sur web, seul le backend change.
import { Canvas } from "@react-three/fiber/native";

export default function CanvasHost({ camera, lookAt, children }) {
  return (
    <Canvas
      shadows
      camera={camera}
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
