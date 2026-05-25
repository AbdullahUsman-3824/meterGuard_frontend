import { StyleSheet, View } from "react-native";
import { Spacing } from "../../theme";
import { Card } from "../ui/Card";
import { StatDisplay } from "../ui/StatDisplay";

export default function StatsGrid({ dailyAvg, remaining }: any) {
  return (
    <View style={styles.statsGrid}>
      <Card style={styles.statCard}>
        <StatDisplay
          value={dailyAvg}
          label="Daily Average"
          unit="units/day"
          valueSize={28}
          unitSize={13}
        />
      </Card>
      <Card style={styles.statCard}>
        <StatDisplay
          value={remaining}
          label="Remaining"
          unit="units"
          valueSize={28}
          unitSize={13}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
  },
});
