import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { Circle, Svg } from "react-native-svg";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";
import { formatNumber } from "../../utils/format";
import { Card } from "../ui/Card";

export default function UsageHero({
  percent,
  status,
  value,
  onTrackText,
  onTrackColor,
}: any) {
  const statusColor =
    status === "safe"
      ? Colors.success
      : status === "warning"
        ? Colors.warning
        : Colors.danger;
  const statusLabel =
    status === "safe"
      ? "Safe"
      : status === "warning"
        ? "Approaching"
        : "Danger";
  const statusIcon =
    status === "safe"
      ? "checkmark-circle"
      : status === "warning"
        ? "warning"
        : "alert-circle";

  const size = 180;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const dashOffset = circumference * (1 - clampedPercent / 100);

  return (
    <Card style={styles.heroCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardLabel}>Usage Summary</Text>
        <View style={[styles.safeChip, { borderColor: statusColor }]}>
          <Ionicons name={statusIcon} size={16} color={statusColor} />
          <Text style={[styles.safeChipText, { color: statusColor }]}>
            {statusLabel}
          </Text>
        </View>
      </View>
      <View style={styles.heroCenter}>
        <View style={styles.donutWrap}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={Colors.border}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={statusColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              // Rotate around the centre with an SVG transform string; the
              // rotation/origin props emit an invalid `transform-origin` attr on web.
              transform={`rotate(180 ${size / 2} ${size / 2})`}
            />
          </Svg>
          <View style={styles.donutCenter}>
            <Text style={styles.donutValue}>{formatNumber(value)}</Text>
            <Text style={styles.donutLabel}>Units consumed</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.onTrackText, { color: onTrackColor }]}>
        {onTrackText}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  heroCenter: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.sm,
  },
  donutWrap: {
    width: 180,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  donutCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  donutValue: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  donutLabel: {
    marginTop: 2,
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
  },
  safeChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.xl,
    borderWidth: 1,
    backgroundColor: Colors.surfaceSecondary,
  },
  safeChipText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold,
  },
  onTrackText: {
    fontSize: FontSize.body,
    lineHeight: 21,
    marginTop: Spacing.md,
    alignSelf: "center",
  },
});
