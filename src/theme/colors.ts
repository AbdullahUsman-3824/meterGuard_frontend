import { Appearance, ColorSchemeName, useColorScheme } from "react-native";

export type ThemeColors = {
  primary: string;
  primaryMuted: string;
  background: string;
  surface: string;
  surfaceSecondary: string;
  textPrimary: string;
  textSecondary: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
};

const lightColors: ThemeColors = {
  // Primary
  primary: "#2FA74A",
  primaryMuted: "#1E7A32",

  // Backgrounds
  background: "#F6F8FA",
  surface: "#FFFFFF",
  surfaceSecondary: "#EEF2F6",

  // Text
  textPrimary: "#111827",
  textSecondary: "#4B5563",

  // Status
  success: "#2FA74A",
  warning: "#B7791F",
  danger: "#DC2626",

  // Borders
  border: "#D1D9E0",
};

const darkColors: ThemeColors = {
  // Primary
  primary: "#36C852",
  primaryMuted: "#1E7A32",

  // Backgrounds
  background: "#0D1117",
  surface: "#161B22",
  surfaceSecondary: "#21262D",

  // Text
  textPrimary: "#F0F6FC",
  textSecondary: "#8B949E",

  // Status
  success: "#36C852",
  warning: "#D29922",
  danger: "#F85149",

  // Borders
  border: "#30363D",
};

export function getThemeColors(scheme?: ColorSchemeName): ThemeColors {
  return scheme === "light" ? lightColors : darkColors;
}

export function useThemeColors(): ThemeColors {
  const scheme = useColorScheme();
  return getThemeColors(scheme);
}

// Keep legacy named export for existing imports.
export const Colors = getThemeColors(Appearance.getColorScheme());
