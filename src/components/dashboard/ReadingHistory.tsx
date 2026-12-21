import { StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";
import { formatNumber } from "../../utils/format";
import { Card } from "../ui/Card";

export default function ReadingHistory({ recentReadings }: any) {
  return (
    <Card style={styles.historyCard}>
      <Text style={styles.cardLabel}>Reading History</Text>
      <Text style={styles.historySubtitle}>
        {recentReadings.length === 0
          ? "No readings yet"
          : `Last ${recentReadings.length} reading${recentReadings.length === 1 ? "" : "s"}`}
      </Text>

      {recentReadings.length > 0 ? (
        <View style={styles.historyList}>
          {recentReadings.map((reading: any) => (
            <View key={reading.id} style={styles.historyRow}>
              <Text style={styles.historyDate}>
                {new Date(reading.recordedAt).toLocaleDateString("en-PK", {
                  day: "numeric",
                  month: "short",
                })}
              </Text>
              <Text style={styles.historyValue}>
                {formatNumber(reading.reading)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.historyEmptyText}>
          Add a reading to start building your history.
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  historyCard: {
    marginBottom: Spacing.md,
  },
  cardLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  historySubtitle: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  historyList: {
    gap: Spacing.sm,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  historyDate: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  historyValue: {
    fontSize: FontSize.body,
    color: Colors.textPrimary,
    fontWeight: FontWeight.semiBold,
  },
  historyEmptyText: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
});
