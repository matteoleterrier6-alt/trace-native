// Hôte natif : contexte GL via expo-gl. La scène rendue est
// exactement la même que sur web (World.jsx), seul le backend change.
import { Canvas } from "@react-three/fiber/native";
import { World, CAMERA, LOOK_AT } from "./World";

export default function CanvasHost() {
  return (
    <Canvas
      shadows
      camera={CAMERA}
      onCreated={({ camera }) => camera.lookAt(...LOOK_AT)}
      style={{ flex: 1 }}
    >
      <World />
    </Canvas>
  );
}
