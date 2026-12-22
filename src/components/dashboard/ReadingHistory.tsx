import { StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";
import type { ReadingWithUsage } from "../../utils/calculations";
import { formatNumber } from "../../utils/format";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

type Props = {
  /** The newest readings first, as getReadingsWithUsage returns them. */
  recentReadings: ReadingWithUsage[];
  /** Total readings for this meter, to say whether "See all" shows more. */
  totalCount: number;
  onSeeAll: () => void;
};

/** The dashboard's short list of the latest meter readings. */
export default function ReadingHistory({
  recentReadings,
  totalCount,
  onSeeAll,
}: Props) {
  return (
    <Card title="Reading History" style={styles.card}>
      {recentReadings.length === 0 ? (
        <Text style={styles.empty}>
          No readings yet. Add one below to start tracking.
        </Text>
      ) : (
        <View>
          {recentReadings.map(({ reading, unitsSincePrevious }, index) => (
            <View
              key={reading.id}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              <View style={styles.rowLeft}>
                <Text style={styles.value}>{formatNumber(reading.reading)}</Text>
                <Text style={styles.date}>{formatReadingDate(reading.recordedAt)}</Text>
              </View>
              <Text style={styles.usage}>
                {unitsSincePrevious === null
                  ? "First reading"
                  : `+${formatNumber(unitsSincePrevious)} units`}
              </Text>
            </View>
          ))}
          <Button
            label={totalCount > recentReadings.length ? `See all ${totalCount}` : "See all"}
            variant="ghost"
            onPress={onSeeAll}
            style={styles.seeAll}
          />
        </View>
      )}
    </Card>
  );
}

function formatReadingDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  rowLeft: {
    flexShrink: 1,
  },
  value: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  date: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  usage: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  // Text button lined up with the card's left edge, keeping its tap height.
  seeAll: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    marginLeft: -Spacing.sm,
    marginTop: Spacing.xs,
  },
  empty: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
