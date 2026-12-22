import type { CSSProperties } from "react";
import { StyleSheet, Text, useColorScheme, View } from "react-native";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";
import { toDateInputValue } from "../../utils/readingForm";
import type { DateFieldProps } from "./DateField.types";

/**
 * Web version of DateField. @react-native-community/datetimepicker has no
 * web build, so this uses the browser's own date input, which opens the
 * browser's calendar. The `max` attribute greys out dates after
 * maximumDate (today by default).
 */
export function DateField({
  label,
  value,
  onChange,
  error,
  maximumDate = new Date(),
}: DateFieldProps) {
  const scheme = useColorScheme();
  const inputStyle: CSSProperties = {
    backgroundColor: Colors.surfaceSecondary,
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    // Same system font stack react-native-web gives <Text>; "inherit" picks
    // up the page's serif default instead.
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    borderRadius: Radius.sm,
    border: `1px solid ${error ? Colors.danger : Colors.border}`,
    padding: Spacing.md,
    minHeight: 48,
    boxSizing: "border-box",
    width: "100%",
    // Makes the browser draw its calendar popup and icon in the app's theme.
    colorScheme: scheme === "light" ? "light" : "dark",
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        value={value}
        max={toDateInputValue(maximumDate)}
        onChange={(event) => onChange(event.target.value)}
        style={inputStyle}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// Matches the label and error styles in Input.tsx.
const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  error: {
    fontSize: FontSize.caption,
    color: Colors.danger,
    marginTop: Spacing.xs,
  },
});
