import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { useAnomalyHistory, useBills } from "../../src/hooks/useRemoteData";
import { ApiError, api } from "../../src/services/api";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import type { AnomalyHistoryItem } from "../../src/types";
import { formatMonthLabel, formatNumber } from "../../src/utils/format";
import { useFloatingBars } from "../../src/hooks/useFloatingBars";

// Mirrors the backend default for settings.min_anomaly_months.
const MIN_ANOMALY_MONTHS = 8;

export default function AlertsScreen() {
  const { headerHeight, tabBarHeight } = useFloatingBars();
  const token = useAuthStore((s) => s.token);
  const anomalies = useAnomalyHistory();
  const bills = useBills();
  const reloadAnomalies = anomalies.reload;
  const reloadBills = bills.reload;
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reloadAnomalies();
      reloadBills();
    }, [reloadAnomalies, reloadBills]),
  );

  async function toggleStatus(anomaly: AnomalyHistoryItem) {
    if (!token) return;
    setBusyId(anomaly.id);
    setActionError(null);
    try {
      await api.updateAnomalyStatus(
        token,
        anomaly.id,
        anomaly.status === "explained" ? "unexplained" : "explained",
      );
      await anomalies.reload();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Could not update the alert.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const items = anomalies.data ?? [];
  const active = items.filter((a) => a.resolved_at === null);
  const resolved = items.filter((a) => a.resolved_at !== null);
  const billCount = bills.data?.length ?? 0;
  const needsMoreHistory =
    bills.data !== null && items.length === 0 && billCount < MIN_ANOMALY_MONTHS;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xxl,
        },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          progressViewOffset={headerHeight}
          refreshing={anomalies.loading}
          onRefresh={() => {
            anomalies.reload();
            bills.reload();
          }}
          tintColor={Colors.primary}
        />
      }
    >
      {anomalies.loading && !anomalies.data ? (
        <ActivityIndicator color={Colors.primary} style={styles.loader} />
      ) : anomalies.error && !anomalies.data ? (
        <Card title="USAGE ALERTS">
          <Text style={styles.errorText}>{anomalies.error}</Text>
          {anomalies.code !== "insufficient_history" ? (
            <Button
              label="Try again"
              variant="secondary"
              onPress={anomalies.reload}
              style={styles.action}
            />
          ) : null}
        </Card>
      ) : items.length === 0 ? (
        needsMoreHistory ? (
          <EmptyState
            icon={<Ionicons name="receipt-outline" size={48} color={Colors.primary} />}
            title="Add more bills to get alerts"
            message={`Alerts need at least ${MIN_ANOMALY_MONTHS} recorded months. You have ${billCount}.`}
          />
        ) : (
          <EmptyState
            icon={<Ionicons name="shield-checkmark-outline" size={48} color={Colors.success} />}
            title="No unusual usage detected"
            message="Your recorded months follow your household's normal pattern. Alerts appear here when a month deviates significantly."
          />
        )
      ) : (
        <>
          {active.length === 0 ? (
            <Card style={styles.card}>
              <View style={styles.calmRow}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={22}
                  color={Colors.success}
                />
                <Text style={styles.calmText}>No active alerts right now.</Text>
              </View>
            </Card>
          ) : (
            active.map((anomaly) => (
              <Card key={anomaly.id} style={styles.card}>
                <View style={styles.headerRow}>
                  <Text style={styles.month}>
                    {formatMonthLabel(anomaly.billing_month)}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      anomaly.status === "explained"
                        ? styles.badgeExplained
                        : styles.badgeAnomaly,
                    ]}
                  >
                    <Text style={styles.badgeText}>
                      {anomaly.status === "explained" ? "EXPLAINED" : "ANOMALY"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.units}>{formatNumber(anomaly.units)} units</Text>
                <Text style={styles.explanation}>{anomaly.explanation}</Text>
                <Text style={styles.meta}>
                  Anomaly score {anomaly.anomaly_score.toFixed(3)} - model v
                  {anomaly.model_version}
                </Text>
                <Button
                  label={
                    anomaly.status === "explained" ? "Mark unexplained" : "Mark explained"
                  }
                  variant="secondary"
                  onPress={() => toggleStatus(anomaly)}
                  loading={busyId === anomaly.id}
                  style={styles.action}
                />
              </Card>
            ))
          )}

          {resolved.length > 0 ? (
            <Card title={`PAST ALERTS (${resolved.length})`} style={styles.pastCard}>
              {resolved.map((anomaly, index) => (
                <View
                  key={anomaly.id}
                  style={[
                    styles.pastRow,
                    index < resolved.length - 1 && styles.pastRowBorder,
                  ]}
                >
                  <View style={styles.headerRow}>
                    <Text style={styles.pastMonth}>
                      {formatMonthLabel(anomaly.billing_month)}
                    </Text>
                    <Text style={styles.pastTag}>RESOLVED</Text>
                  </View>
                  <Text style={styles.pastUnits}>
                    {formatNumber(anomaly.units)} units
                  </Text>
                  <Text style={styles.explanation}>{anomaly.explanation}</Text>
                  <Text style={styles.meta}>
                    Resolved{" "}
                    {anomaly.resolved_at
                      ? new Date(anomaly.resolved_at).toLocaleDateString("en-PK", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "-"}{" "}
                    - no longer flagged as unusual
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}

      {actionError ? <Text style={styles.errorText}>{actionError}</Text> : null}
      {anomalies.error && anomalies.data ? (
        <Text style={styles.offlineNote}>{anomalies.error}</Text>
      ) : null}
      <Text style={styles.disclaimer}>
        Anomaly alerts flag statistically unusual consumption. They are not proof of a
        fault, meter issue, or tampering.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  loader: {
    marginTop: Spacing.xxl,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  calmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  calmText: {
    fontSize: FontSize.body,
    color: Colors.textPrimary,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  month: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeAnomaly: {
    backgroundColor: Colors.danger,
  },
  badgeExplained: {
    backgroundColor: Colors.surfaceSecondary,
  },
  badgeText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  units: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  explanation: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  meta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  action: {
    marginTop: Spacing.md,
    alignSelf: "flex-start",
  },
  pastCard: {
    marginBottom: Spacing.lg,
  },
  pastRow: {
    paddingVertical: Spacing.sm,
  },
  pastRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  pastMonth: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  pastTag: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  pastUnits: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  errorText: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginTop: Spacing.sm,
  },
  offlineNote: {
    color: Colors.warning,
    fontSize: FontSize.caption,
    marginTop: Spacing.sm,
  },
  disclaimer: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginTop: Spacing.sm,
  },
});
