// Écran de travail pour la refonte visuelle. Isolé du reste de l'app :
// le moteur de scoring et les écrans existants ne sont pas touchés.
// Metro résout CanvasHost.web.jsx ou CanvasHost.native.jsx selon la cible.
import { View } from "react-native";
import { Stack } from "expo-router";
import CanvasHost from "../scene/CanvasHost";

export default function SceneScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: "#F4F6F8" }}>
      <Stack.Screen options={{ headerShown: false }} />
      <CanvasHost />
    </View>
  );
}
