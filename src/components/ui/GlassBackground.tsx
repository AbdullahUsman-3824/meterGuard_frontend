import { BlurView } from "expo-blur";
import { StyleSheet, useColorScheme, View } from "react-native";
import { useThemeColors } from "../../theme";

/**
 * Frosted glass fill for bars that float over scrolling content
 * (the tab bar and tab screen headers). Per DESIGN_SYSTEM.md, glass is
 * only for these floating bars, never for cards or forms.
 *
 * The surface tint (70% opaque) sits in its own layer above the blur:
 * BlurView applies its own background color on web, which would replace
 * a tint set on it and leave the bar too see-through to read.
 *
 * iOS and web get a real blur; Android shows the tint only, because
 * expo-blur's Android blur needs each screen wrapped in a BlurTargetView.
 */
export function GlassBackground() {
  const colors = useThemeColors();
  const scheme = useColorScheme();

  return (
    <>
      <BlurView
        tint={scheme === "light" ? "light" : "dark"}
        intensity={40}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          // "B3" = 70% opacity on the theme's surface color.
          { backgroundColor: `${colors.surface}B3` },
        ]}
      />
    </>
  );
}
