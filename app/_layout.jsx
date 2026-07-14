import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0A0F14" },
          headerTintColor: "#E8EDF1",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#0A0F14" },
        }}
      />
    </>
  );
}
