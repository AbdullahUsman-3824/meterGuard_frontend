import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";
import type { Prediction } from "../../types";
import { formatMoney, formatMonthLabel, formatNumber } from "../../utils/format";

type Props = {
  data: Prediction | null;
  loading: boolean;
  error: string | null;
  code: string | null;
  /** Extra fields from the server error; "insufficient_history" sends { required, available }. */
  details?: unknown;
  offline?: boolean;
  onRetry: () => void;
};

export function PredictionCard({
  data,
  loading,
  error,
  code,
  details,
  offline,
  onRetry,
}: Props) {
  return (
    <Card title="Next Month Forecast" style={styles.card}>
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.muted}>Working out next month's forecast…</Text>
        </View>
      ) : error && !data ? (
        code === "insufficient_history" ? (
          <BillProgress details={details} fallbackMessage={error} />
        ) : (
          <View>
            <Text style={styles.heading}>
              {code === "model_unavailable"
                ? "Forecast isn't available right now"
                : "Couldn't load the forecast"}
            </Text>
            <Text style={styles.muted}>
              {code === "model_unavailable"
                ? "The server's forecast model isn't loaded. Your bills are saved, so try again later."
                : error}
            </Text>
            <Button
              label="Try again"
              variant="secondary"
              onPress={onRetry}
              style={styles.retryButton}
            />
          </View>
        )
      ) : data ? (
        <Forecast data={data} offline={offline} staleError={error} />
      ) : (
        <Text style={styles.muted}>No forecast yet.</Text>
      )}
    </Card>
  );
}

/** Shown until the account has enough monthly bills for a forecast. */
function BillProgress({
  details,
  fallbackMessage,
}: {
  details: unknown;
  fallbackMessage: string;
}) {
  const counts = readBillCounts(details);
  if (!counts) {
    return (
      <View>
        <Text style={styles.heading}>Not enough bills yet</Text>
        <Text style={styles.muted}>{fallbackMessage}</Text>
      </View>
    );
  }

  const { required, available } = counts;
  const missing = Math.max(0, required - available);
  return (
    <View>
      <View style={styles.progressHeader}>
        <Text style={styles.heading}>Not enough bills yet</Text>
        <Text style={styles.progressCount}>
          {available} of {required}
        </Text>
      </View>
      <View
        style={styles.segments}
        accessible
        accessibilityLabel={`${available} of ${required} monthly bills added`}
      >
        {Array.from({ length: required }, (_, index) => (
          <View
            key={index}
            style={[styles.segment, index < available && styles.segmentFilled]}
          />
        ))}
      </View>
      <Text style={styles.muted}>
        Add {missing} more monthly {missing === 1 ? "bill" : "bills"} to see
        next month's forecast.
      </Text>
    </View>
  );
}

function Forecast({
  data,
  offline,
  staleError,
}: {
  data: Prediction;
  offline?: boolean;
  staleError: string | null;
}) {
  const lastYear = data.last_year_same_month;
  return (
    <View>
      <Text style={styles.month}>{formatMonthLabel(data.target_month)}</Text>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {formatNumber(data.predicted_units)}
            <Text style={styles.statUnit}> units</Text>
          </Text>
          <Text style={styles.statLabel}>Expected use</Text>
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

      <View style={styles.compareRow}>
        {lastYear ? (
          <>
            <Ionicons
              name={lastYear.change_percent >= 0 ? "arrow-up" : "arrow-down"}
              size={14}
              color={lastYear.change_percent > 0 ? Colors.warning : Colors.success}
            />
            <Text style={styles.compareText}>
              {Math.abs(lastYear.change_percent)}%{" "}
              {lastYear.change_percent >= 0 ? "more" : "less"} than the same
              month last year ({formatNumber(lastYear.units)} units)
            </Text>
          </>
        ) : (
          <Text style={styles.compareText}>
            Last month: {formatNumber(data.last_month_units)} units
          </Text>
        )}
      </View>

      <Text style={styles.footnote}>
        Based on {data.history_months_used} months of bills ·{" "}
        {data.estimated_bill.provider} tariff
        {offline ? " · saved copy, you're offline" : ""}
      </Text>
      {data.estimated_bill.note ? (
        <Text style={styles.footnote}>{data.estimated_bill.note}</Text>
      ) : null}
      {staleError && !offline ? (
        <Text style={styles.footnote}>{staleError}</Text>
      ) : null}
    </View>
  );
}

/** Reads { required, available } from the server's error details, if present. */
function readBillCounts(
  details: unknown,
): { required: number; available: number } | null {
  if (typeof details !== "object" || details === null) return null;
  const { required, available } = details as Record<string, unknown>;
  if (typeof required !== "number" || typeof available !== "number") return null;
  if (required <= 0) return null;
  return { required, available };
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.lg,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  heading: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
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

  // Not enough bills
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: Spacing.md,
  },
  progressCount: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  segments: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSecondary,
  },
  segmentFilled: {
    backgroundColor: Colors.primary,
  },

  // Forecast
  month: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  stats: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginTop: Spacing.xs,
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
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
  compareRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  compareText: {
    flex: 1,
    fontSize: FontSize.body,
    color: Colors.textPrimary,
  },
  footnote: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginTop: Spacing.sm,
  },
});
