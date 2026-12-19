import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, useColorScheme, View } from "react-native";
import { useLocalDataUpload } from "../src/hooks/useLocalDataUpload";
import { api } from "../src/services/api";
import { useAppStore } from "../src/store/useAppStore";
import { useAuthStore } from "../src/store/useAuthStore";
import { Colors, useThemeColors } from "../src/theme";

export const unstable_settings = {
  anchor: "(tabs)",
};

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!token && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (token && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [token, hydrated, segments, router]);

  return null;
}

export default function RootLayout() {
  const hydrate = useAppStore((s) => s.hydrate);
  const refresh = useAppStore((s) => s.refresh);
  const appHydrated = useAppStore((s) => s.hydrated);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.token);
  const colorScheme = useColorScheme();
  const colors = useThemeColors();

  useEffect(() => {
    hydrate();
    hydrateAuth();
  }, [hydrate, hydrateAuth]);

  useEffect(() => {
    if (!token || !appHydrated) return;
    // A 401 here signs the user out via the API layer; network errors are ignored
    // so the app keeps working offline with the last saved data.
    api.me(token).catch(() => {});
    refresh(token);
  }, [token, appHydrated, refresh]);

  useLocalDataUpload();

  if (!authHydrated) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  return (
    <>
      <AuthGate />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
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
        <Stack.Screen
          name="readings/[id]/edit"
          options={{ title: "Edit Reading", presentation: "modal" }}
        />
        <Stack.Screen
          name="bills/add"
          options={{ title: "Add Monthly Bill", presentation: "modal" }}
        />
        <Stack.Screen
          name="bills/calculate"
          options={{ title: "Bill Calculator", presentation: "modal" }}
        />
        <Stack.Screen
          name="bills/[id]/edit"
          options={{ title: "Edit Bill", presentation: "modal" }}
        />
        <Stack.Screen
          name="bills/[id]/actual"
          options={{ title: "Confirm Actual Bill", presentation: "modal" }}
        />
        <Stack.Screen name="account" options={{ title: "Account" }} />
      </Stack>
      <StatusBar style={colorScheme === "light" ? "dark" : "light"} />
    </>
  );
}
