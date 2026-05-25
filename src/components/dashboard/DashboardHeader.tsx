import { StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";

export default function DashboardHeader({
  todayLabel,
}: {
  todayLabel: string;
}) {
  return (
    <View style={styles.headerBlock}>
      <Text style={styles.dashboardTitle}>Dashboard</Text>
      <Text style={styles.dashboardSubtitle}>{todayLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    marginBottom: Spacing.md,
  },
  dashboardTitle: {
    fontSize: 28,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    lineHeight: 34,
  },
  dashboardSubtitle: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
