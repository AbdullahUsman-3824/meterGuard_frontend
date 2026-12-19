import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { z } from "zod";
import { Button } from "../../../src/components/ui/Button";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { Input } from "../../../src/components/ui/Input";
import { useBills } from "../../../src/hooks/useRemoteData";
import { ApiError, api } from "../../../src/services/api";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../../src/theme";
import type { BillActualResult } from "../../../src/types";
import { formatMonthLabel, formatNumber } from "../../../src/utils/format";

const schema = z.object({
  actualUnits: z
    .string()
    .refine(
      (v) => v.trim() !== "" && !isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100000,
      "Enter the actual units from your bill",
    ),
  actualAmount: z
    .string()
    .refine(
      (v) => v.trim() === "" || (!isNaN(Number(v)) && Number(v) >= 0),
      "Amount must be a non-negative number or left blank",
    ),
});

type FormValues = z.infer<typeof schema>;

export default function ConfirmActualBillScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const billId = Number(params.id);
  const token = useAuthStore((s) => s.token);
  const bills = useBills();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [result, setResult] = useState<BillActualResult | null>(null);

  const bill = bills.data?.find((b) => b.id === billId);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      actualUnits: bill ? String(bill.units) : "",
      actualAmount: bill?.amount_paid != null ? String(bill.amount_paid) : "",
    },
  });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    try {
      const response = await api.confirmBillActual(token, billId, {
        actual_units: Number(values.actualUnits),
        actual_amount:
          values.actualAmount.trim() === ""
            ? undefined
            : Number(values.actualAmount),
      });
      setResult(response);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <View style={styles.screen}>
        <View style={styles.content}>
          <Text style={styles.title}>Actual bill confirmed</Text>
          <Text style={styles.body}>
            {formatMonthLabel(result.bill.billing_month)}:{" "}
            {formatNumber(result.bill.units)} units recorded.
          </Text>
          {result.prediction ? (
            <Text style={styles.body}>
              The forecast predicted {formatNumber(result.prediction.predicted_units)} units
              {" "}for this month, a difference of{" "}
              {result.prediction.prediction_error > 0 ? "+" : ""}
              {formatNumber(result.prediction.prediction_error)} units. This feedback is kept
              for the next retraining run.
            </Text>
          ) : (
            <Text style={styles.body}>
              No forecast existed for this month, so only the bill was updated.
            </Text>
          )}
          <Button label="Done" onPress={() => router.back()} style={styles.done} />
        </View>
      </View>
    );
  }

  if (!bill && !bills.loading) {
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

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {bill ? formatMonthLabel(bill.billing_month) : "Confirm actual bill"}
        </Text>
        <Text style={styles.body}>
          Enter the actual units and amount from your issued electricity bill. This keeps
          the forecast model improving over time.
        </Text>

        <Controller
          control={control}
          name="actualUnits"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Actual Units (kWh)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.actualUnits?.message}
              placeholder="e.g. 245"
              keyboardType="decimal-pad"
            />
          )}
        />
        <Controller
          control={control}
          name="actualAmount"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Actual Amount Paid (optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.actualAmount?.message}
              placeholder="e.g. 5200"
              keyboardType="decimal-pad"
            />
          )}
        />

        {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

        <Button
          label="Confirm Actual Bill"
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
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  title: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  body: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
  done: {
    marginTop: Spacing.md,
  },
});
