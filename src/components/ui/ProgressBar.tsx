import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";

type Status = "safe" | "warning" | "danger";

type Props = {
  percent: number;
  status: Status;
  showLabel?: boolean;
  style?: ViewStyle;
};

const statusColors: Record<Status, string> = {
  safe: Colors.success,
  warning: Colors.warning,
  danger: Colors.danger,
};

export function ProgressBar({
  percent,
  status,
  showLabel = true,
  style,
}: Props) {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const barColor = statusColors[status];

  return (
    <View style={[styles.container, style]}>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${clampedPercent}%` as any, backgroundColor: barColor },
          ]}
        />
      </View>
      {showLabel && (
        <Text style={[styles.label, { color: barColor }]}>
          {clampedPercent}% of limit used
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  track: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: Radius.xl,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: Radius.xl,
  },
  label: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.regular,
    marginTop: Spacing.xs,
  },
});
