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

export default function BillsScreen() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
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

  async function handleSignOut() {
    await logout();
    router.replace("/(auth)/login");
  }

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
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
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

      <Card title="BILL HISTORY" style={styles.historyCard}>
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
                <View style={styles.rowInfo}>
                  <Text style={styles.rowMonth}>
                    {formatMonthLabel(bill.billing_month)}
                  </Text>
                  <Text style={styles.rowDetail}>
                    {formatNumber(bill.units)} units
                    {bill.amount_paid != null
                      ? ` - ${formatMoney(bill.amount_paid)}`
                      : ""}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {bill.is_confirmed ? "Actual confirmed" : "Recorded"}
                  </Text>
                </View>
                <View style={styles.rowActions}>
                  {!bill.is_confirmed ? (
                    <Button
                      label="Confirm actual"
                      variant="secondary"
                      onPress={() => router.push(`/bills/${bill.id}/actual`)}
                    />
                  ) : null}
                  <Button
                    label="Edit"
                    variant="secondary"
                    onPress={() => router.push(`/bills/${bill.id}/edit`)}
                    disabled={busyId !== null}
                  />
                  <Button
                    label="Delete"
                    variant="danger"
                    onPress={() => handleDelete(bill)}
                    loading={busyId === bill.id}
                    disabled={busyId !== null && busyId !== bill.id}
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

      <Button
        label="Account"
        variant="secondary"
        onPress={() => router.push("/account")}
        fullWidth
        style={styles.accountButton}
      />
      <Button
        label="Sign Out"
        variant="ghost"
        onPress={handleSignOut}
        style={styles.signOut}
      />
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowInfo: {
    flex: 1,
  },
  rowActions: {
    gap: Spacing.xs,
  },
  rowMonth: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  rowDetail: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rowMeta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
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
  accountButton: {
    marginTop: Spacing.md,
  },
  signOut: {
    marginTop: Spacing.sm,
  },
});
