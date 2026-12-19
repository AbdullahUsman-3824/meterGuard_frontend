import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";
import type { PredictionHistoryItem } from "../../types";
import { formatMoney, formatMonthLabel, formatNumber } from "../../utils/format";

type Props = {
  data: PredictionHistoryItem[] | null;
  loading: boolean;
  error: string | null;
  offline?: boolean;
  onRetry: () => void;
};

function formatDifference(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatNumber(value)} units vs forecast`;
}

export function PredictionHistoryCard({ data, loading, error, offline, onRetry }: Props) {
  const rows = data
    ? [...data].sort((a, b) => (a.month < b.month ? 1 : -1))
    : [];

  return (
    <Card title="FORECAST VS ACTUAL" style={styles.card}>
      {loading ? (
        <View style={styles.centerRow}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.muted}>Loading forecast history from the cloud...</Text>
        </View>
      ) : error && !data ? (
        <View>
          <Text style={styles.errorTitle}>Could not load forecast history</Text>
          <Text style={styles.muted}>{error}</Text>
          <Button
            label="Try again"
            variant="secondary"
            onPress={onRetry}
            style={styles.retryButton}
          />
        </View>
      ) : rows.length === 0 ? (
        <Text style={styles.muted}>
          No forecast history yet. Add monthly bills to compare forecasts with actual usage.
        </Text>
      ) : (
        <View>
          {rows.map((item, index) => (
            <View
              key={item.month}
              style={[styles.row, index < rows.length - 1 && styles.rowBorder]}
            >
              <View style={styles.rowHeader}>
                <Text style={styles.month}>{formatMonthLabel(item.month)}</Text>
                <Text style={styles.tag}>
                  {item.is_backfilled
                    ? "BACKFILLED"
                    : item.predicted_units != null
                      ? "FORECAST"
                      : "ACTUAL ONLY"}
                </Text>
              </View>

              <Text style={styles.units}>
                {item.actual_units != null
                  ? `Actual ${formatNumber(item.actual_units)} units`
                  : "Actual not recorded"}
                {" - "}
                {item.predicted_units != null
                  ? `Forecast ${formatNumber(item.predicted_units)} units`
                  : "No forecast"}
              </Text>

              {item.difference != null ? (
                <Text style={styles.difference}>{formatDifference(item.difference)}</Text>
              ) : null}

              {item.actual_bill != null || item.estimated_bill != null ? (
                <Text style={styles.bills}>
                  {item.actual_bill != null
                    ? `Bill ${formatMoney(item.actual_bill)}`
                    : "Bill not recorded"}
                  {" - "}
                  {item.estimated_bill != null
                    ? `Estimated ${formatMoney(item.estimated_bill)}`
                    : "No estimate"}
                </Text>
              ) : null}

              <Text style={styles.meta}>
                {item.is_backfilled
                  ? "Calculated from earlier bills (no saved forecast for this month)"
                  : item.model_version
                    ? `Model v${item.model_version}`
                    : "No forecast was available for this month"}
                {item.is_confirmed ? " - Actual confirmed" : ""}
              </Text>
            </View>
          ))}
          {offline ? (
            <Text style={styles.meta}>Offline copy - showing the last saved history.</Text>
          ) : null}
          {error ? <Text style={styles.muted}>{error}</Text> : null}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.lg,
  },
  centerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  errorTitle: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  muted: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: Spacing.xs,
  },
  retryButton: {
    marginTop: Spacing.md,
    alignSelf: "flex-start",
  },
  row: {
    paddingVertical: Spacing.sm,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  month: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  tag: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  units: {
    fontSize: FontSize.body,
    color: Colors.textPrimary,
  },
  difference: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  bills: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  meta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
