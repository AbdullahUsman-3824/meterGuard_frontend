import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { useAppStore } from "../src/store/useAppStore";
import { useThemeColors } from "../src/theme";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const hydrate = useAppStore((s) => s.hydrate);
  const colorScheme = useColorScheme();
  const colors = useThemeColors();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="meters/add"
          options={{ title: "Add Meter", presentation: "modal" }}
        />
        <Stack.Screen
          name="meters/[id]/edit"
          options={{ title: "Edit Meter", presentation: "modal" }}
        />
        <Stack.Screen
          name="meters/[id]/readings"
          options={{ title: "Reading History" }}
        />
        <Stack.Screen
          name="readings/add"
          options={{ title: "Add Reading", presentation: "modal" }}
        />
      </Stack>
      <StatusBar style={colorScheme === "light" ? "dark" : "light"} />
    </>
  );
}
