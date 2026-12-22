import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { PredictionCard } from "../../src/components/ml/PredictionCard";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { useBills, usePrediction } from "../../src/hooks/useRemoteData";
import { ApiError, api } from "../../src/services/api";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import type { Bill } from "../../src/types";
import { billErrorMessage } from "../../src/utils/billForm";
import { confirm } from "../../src/utils/confirm";
import { formatMoney, formatMonthLabel, formatNumber } from "../../src/utils/format";
import { useFloatingBars } from "../../src/hooks/useFloatingBars";

export default function BillsScreen() {
  const { headerHeight, tabBarHeight } = useFloatingBars();
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const bills = useBills();
  const prediction = usePrediction();
  const reloadBills = bills.reload;
  const reloadPrediction = prediction.reload;
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reloadBills();
      reloadPrediction();
    }, [reloadBills, reloadPrediction]),
  );

  async function handleDelete(bill: Bill) {
    if (!token) return;
    const ok = await confirm(
      "Delete Bill",
      `Delete the bill for ${formatMonthLabel(bill.billing_month)}? This cannot be undone.`,
    );
    if (!ok) return;
    setBusyId(bill.id);
    setActionError(null);
    try {
      await api.deleteBill(token, bill.id);
      await Promise.all([reloadBills(), reloadPrediction()]);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? billErrorMessage(err)
          : "Could not delete the bill. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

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
          refreshing={bills.loading}
          onRefresh={() => {
            bills.reload();
            prediction.reload();
          }}
          tintColor={Colors.primary}
        />
      }
    >
      <Text style={styles.greeting}>
        {user ? `Hello, ${user.name}` : "Hello"}
      </Text>

      <PredictionCard
        data={prediction.data}
        loading={prediction.loading && !prediction.data}
        error={prediction.error}
        code={prediction.code}
        details={prediction.details}
        offline={prediction.offline}
        onRetry={prediction.reload}
      />

      <Button
        label="Add Monthly Bill"
        onPress={() => router.push("/bills/add")}
        fullWidth
        style={styles.addButton}
      />
      <Button
        label="Bill Calculator"
        variant="secondary"
        onPress={() => router.push("/bills/calculate")}
        fullWidth
        style={styles.calculatorButton}
      />

      <Card title="Bill History" style={styles.historyCard}>
        {bills.loading && !bills.data ? (
          <ActivityIndicator color={Colors.primary} />
        ) : bills.data && bills.data.length > 0 ? (
          <View>
            {bills.data.map((bill: Bill, index: number) => (
              <View
                key={bill.id}
                style={[
                  styles.row,
                  index < bills.data!.length - 1 && styles.rowBorder,
                ]}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.rowMonth}>
                    {formatMonthLabel(bill.billing_month)}
                  </Text>
                  <Text style={styles.rowAmount}>
                    {bill.amount_paid != null
                      ? formatMoney(bill.amount_paid)
                      : "No amount"}
                  </Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text style={styles.rowUnits}>
                    {formatNumber(bill.units)} units
                  </Text>
                  {bill.is_confirmed ? (
                    <View style={styles.status}>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={Colors.success}
                      />
                      <Text style={[styles.statusText, styles.confirmed]}>
                        Actual confirmed
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.statusText}>Not confirmed yet</Text>
                  )}
                </View>
                <View style={styles.rowActions}>
                  {!bill.is_confirmed ? (
                    <Button
                      label="Confirm actual"
                      variant="ghost"
                      onPress={() => router.push(`/bills/${bill.id}/actual`)}
                      style={styles.rowAction}
                    />
                  ) : null}
                  <Button
                    label="Edit"
                    variant="ghostNeutral"
                    onPress={() => router.push(`/bills/${bill.id}/edit`)}
                    disabled={busyId !== null}
                    style={styles.rowAction}
                  />
                  <Button
                    label="Delete"
                    variant="ghostDanger"
                    onPress={() => handleDelete(bill)}
                    loading={busyId === bill.id}
                    disabled={busyId !== null && busyId !== bill.id}
                    style={styles.deleteAction}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={
              <Ionicons name="receipt-outline" size={40} color={Colors.primary} />
            }
            title="No bills yet"
            message="Add at least 6 monthly bills to unlock the next-month forecast."
            style={styles.empty}
          />
        )}
        {actionError ? <Text style={styles.actionError}>{actionError}</Text> : null}
        {bills.error ? <Text style={styles.error}>{bills.error}</Text> : null}
      </Card>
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
  greeting: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  addButton: {
    marginBottom: Spacing.sm,
  },
  calculatorButton: {
    marginBottom: Spacing.lg,
  },
  historyCard: {
    marginBottom: Spacing.md,
  },
  row: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: Spacing.md,
  },
  rowBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  rowMonth: {
    flexShrink: 1,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  rowAmount: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  rowUnits: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  statusText: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
  },
  confirmed: {
    color: Colors.success,
  },
  // Text-only actions; the negative margins line the labels up with the
  // text above while keeping each button's 48px tap height.
  rowActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -Spacing.sm,
  },
  rowAction: {
    paddingHorizontal: Spacing.sm,
  },
  deleteAction: {
    paddingHorizontal: Spacing.sm,
    marginLeft: "auto",
  },
  empty: {
    minHeight: 120,
    paddingVertical: Spacing.lg,
  },
  actionError: {
    color: Colors.danger,
    fontSize: FontSize.caption,
    marginTop: Spacing.sm,
  },
  error: {
    color: Colors.warning,
    fontSize: FontSize.caption,
    marginTop: Spacing.sm,
  },
});
