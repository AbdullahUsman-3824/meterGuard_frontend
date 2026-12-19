import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";
import type { Prediction } from "../../types";
import { formatMoney, formatMonthLabel, formatNumber } from "../../utils/format";

type Props = {
  data: Prediction | null;
  loading: boolean;
  error: string | null;
  code: string | null;
  offline?: boolean;
  onRetry: () => void;
};

export function PredictionCard({ data, loading, error, code, offline, onRetry }: Props) {
  return (
    <Card title="NEXT MONTH FORECAST" style={styles.card}>
      {loading ? (
        <View style={styles.centerRow}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.muted}>Calculating forecast on the cloud...</Text>
        </View>
      ) : error && !data ? (
        <View>
          <Text style={styles.errorTitle}>
            {code === "insufficient_history"
              ? "Not enough bill history yet"
              : code === "model_unavailable"
                ? "Forecast model unavailable"
                : "Could not load forecast"}
          </Text>
          <Text style={styles.muted}>{error}</Text>
          {code !== "insufficient_history" && (
            <Button
              label="Try again"
              variant="secondary"
              onPress={onRetry}
              style={styles.retryButton}
            />
          )}
        </View>
      ) : data ? (
        <View>
          <Text style={styles.period}>
            {formatMonthLabel(data.target_month)} (estimated)
          </Text>
          <View style={styles.row}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>
                {formatNumber(data.predicted_units)}
                <Text style={styles.statUnit}> units</Text>
              </Text>
              <Text style={styles.statLabel}>Predicted consumption</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>
                {formatMoney(
                  data.estimated_bill.estimated_bill,
                  data.estimated_bill.currency,
                )}
              </Text>
              <Text style={styles.statLabel}>Estimated bill</Text>
            </View>
          </View>

          {data.last_year_same_month ? (
            <Text style={styles.muted}>
              Same month last year: {formatNumber(data.last_year_same_month.units)} units
              {" "}({data.last_year_same_month.change_percent >= 0 ? "+" : ""}
              {data.last_year_same_month.change_percent}% forecast change)
            </Text>
          ) : (
            <Text style={styles.muted}>
              Last month: {formatNumber(data.last_month_units)} units
            </Text>
          )}

          <Text style={styles.note}>
            {data.estimated_bill.note} Tariff: {data.estimated_bill.provider}
            {" "}({data.estimated_bill.currency}).
          </Text>
          <Text style={styles.meta}>
            Model v{data.model_version} - cloud computed from {data.history_months_used} months
            {offline ? " - offline copy" : ""}
          </Text>
          {error ? <Text style={styles.muted}>{error}</Text> : null}
        </View>
      ) : (
        <Text style={styles.muted}>No forecast available.</Text>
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
  period: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  statUnit: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
  },
  statLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  muted: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: Spacing.xs,
  },
  errorTitle: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  retryButton: {
    marginTop: Spacing.md,
    alignSelf: "flex-start",
  },
  note: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    lineHeight: 17,
  },
  meta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});
