import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button } from "../../../src/components/ui/Button";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { Input } from "../../../src/components/ui/Input";
import { useBills } from "../../../src/hooks/useRemoteData";
import { ApiError, api } from "../../../src/services/api";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, Spacing } from "../../../src/theme";
import type { Bill } from "../../../src/types";
import {
  billErrorMessage,
  billFormSchema,
  BillFormValues,
} from "../../../src/utils/billForm";
import { formatMonthLabel } from "../../../src/utils/format";

export default function EditBillScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const billId = Number(params.id);
  const bills = useBills();
  const bill = bills.data?.find((b) => b.id === billId);

  if (!bill) {
    if (bills.loading || !bills.data) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      );
    }
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="🧾"
          title="Bill not found"
          message="Open the Bills tab and try again."
        />
      </View>
    );
  }

  return <EditBillForm bill={bill} />;
}

function EditBillForm({ bill }: { bill: Bill }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BillFormValues>({
    resolver: zodResolver(billFormSchema),
    defaultValues: {
      billingMonth: bill.billing_month,
      units: String(bill.units),
      amountPaid: bill.amount_paid != null ? String(bill.amount_paid) : "",
    },
  });

  async function onSubmit(values: BillFormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    try {
      await api.updateBill(token, bill.id, {
        billing_month: values.billingMonth.trim(),
        units: Number(values.units),
        amount_paid:
          values.amountPaid.trim() === "" ? null : Number(values.amountPaid),
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(billErrorMessage(err));
      } else {
        setServerError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {formatMonthLabel(bill.billing_month)}
        </Text>

        <Controller
          control={control}
          name="billingMonth"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Billing Month"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.billingMonth?.message}
              placeholder="YYYY-MM"
              autoCapitalize="none"
            />
          )}
        />
        <Controller
          control={control}
          name="units"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Units Consumed (kWh)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.units?.message}
              placeholder="e.g. 245"
              keyboardType="decimal-pad"
            />
          )}
        />
        <Controller
          control={control}
          name="amountPaid"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Amount Paid (optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.amountPaid?.message}
              placeholder="e.g. 5200"
              keyboardType="decimal-pad"
            />
          )}
        />
        <Text style={styles.hint}>
          Leave the amount blank to clear the recorded amount.
        </Text>

        {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

        <Button
          label="Save Changes"
          onPress={handleSubmit(onSubmit)}
          loading={loading}
          fullWidth
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  title: {
    fontSize: FontSize.sectionHeading,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  hint: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: -Spacing.sm,
    marginBottom: Spacing.lg,
  },
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
});
