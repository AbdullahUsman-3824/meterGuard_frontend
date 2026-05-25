import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { Circle, Svg } from "react-native-svg";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";
import { Card } from "../ui/Card";

const statusColors: any = {
  safe: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
};

export default function UsageHero({
  percent,
  status,
  value,
  onTrackText,
  onTrackColor,
}: any) {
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
        <View
          style={[
            styles.safeChip,
            {
              backgroundColor:
                status === "safe"
                  ? "#166534"
                  : status === "warning"
                    ? "#7C4A03"
                    : "#7F1D1D",
            },
          ]}
        >
          <Ionicons
            name={
              status === "safe"
                ? "checkmark-circle"
                : status === "warning"
                  ? "warning"
                  : "alert-circle"
            }
            size={16}
            color={"#fff"}
          />
          <Text style={styles.safeChipText}>
            {status === "safe"
              ? "Safe"
              : status === "warning"
                ? "Approaching"
                : "Danger"}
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
              stroke="#2e2e2e"
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={statusColors[status]}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              rotation="180"
              origin={`${size / 2}, ${size / 2}`}
            />
          </Svg>
          <View style={styles.donutCenter}>
            <Text style={styles.donutValue}>{value}</Text>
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
    paddingVertical: 8,
    borderRadius: Radius.xl,
  },
  safeChipText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold,
    color: "#fff",
  },
  onTrackText: {
    fontSize: FontSize.body,
    lineHeight: 21,
    marginTop: Spacing.md,
    alignSelf: "center",
  },
});
