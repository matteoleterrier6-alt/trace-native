import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#EDEFF2" },
          headerTintColor: "#1C2530",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#EDEFF2" },
        }}
      />
    </SafeAreaProvider>
  );
}
