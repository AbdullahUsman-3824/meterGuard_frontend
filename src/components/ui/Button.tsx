import { useState } from "react";
import {
  ActivityIndicator,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";

// ghost, ghostNeutral and ghostDanger are text-only buttons for small row
// actions (green, plain and red text); they keep the 48px tap height.
type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "ghost"
  | "ghostNeutral"
  | "ghostDanger"
  | "light";

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
};

/**
 * True when focus came from the keyboard, so mouse clicks and taps don't
 * leave a focus ring behind. On web this asks the browser's :focus-visible
 * check. On phones, buttons only take focus from a keyboard or remote, so
 * any focus counts.
 */
function isKeyboardFocus(event: NativeSyntheticEvent<unknown>): boolean {
  if (Platform.OS !== "web") return true;
  const target = (event.nativeEvent as { target?: Element }).target;
  return target?.matches?.(":focus-visible") ?? true;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
}: Props) {
  const isDisabled = disabled || loading;
  // Tracked here so keyboard users can see which button has focus.
  const [keyboardFocused, setKeyboardFocused] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      onFocus={(event) => setKeyboardFocused(isKeyboardFocus(event))}
      onBlur={() => setKeyboardFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        pressed && styles.pressed,
        keyboardFocused && styles.focused,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === "primary"
              ? Colors.background
              : variant === "light"
                ? Colors.textPrimary
                : Colors.primary
          }
        />
      ) : (
        <Text style={[styles.label, styles[`${variant}Label`]]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  fullWidth: {
    width: "100%",
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
  focused: {
    // Offset ring so it stays visible on the solid primary fill.
    outlineStyle: "solid",
    outlineWidth: 2,
    outlineOffset: 2,
    outlineColor: Colors.primary,
  },

  // Variants
  primary: {
    backgroundColor: Colors.primary,
  },
  secondary: {
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  danger: {
    backgroundColor: Colors.danger,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  ghostNeutral: {
    backgroundColor: "transparent",
  },
  ghostDanger: {
    backgroundColor: "transparent",
  },
  light: {
    backgroundColor: "#ffffff",
  },

  // Labels
  label: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
  },
  primaryLabel: {
    color: Colors.background,
  },
  secondaryLabel: {
    color: Colors.textPrimary,
  },
  dangerLabel: {
    color: "#fff",
  },
  ghostLabel: {
    color: Colors.primary,
  },
  ghostNeutralLabel: {
    color: Colors.textPrimary,
  },
  ghostDangerLabel: {
    color: Colors.danger,
  },
  lightLabel: {
    color: Colors.textPrimary,
  },
});
