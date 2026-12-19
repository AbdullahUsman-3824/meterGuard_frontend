import { zodResolver } from "@hookform/resolvers/zod";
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
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { ApiError, api } from "../../src/services/api";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import type { BillEstimate } from "../../src/types";
import { formatMoney, formatNumber } from "../../src/utils/format";

const schema = z.object({
  units: z
    .string()
    .trim()
    .refine(
      (v) =>
        v !== "" &&
        !isNaN(Number(v)) &&
        Number(v) >= 0 &&
        Number(v) <= 100000,
      "Enter units between 0 and 100000",
    ),
});

type FormValues = z.infer<typeof schema>;

export default function BillCalculatorScreen() {
  const token = useAuthStore((s) => s.token);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [result, setResult] = useState<BillEstimate | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { units: "" },
  });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    setResult(null);
    try {
      const estimate = await api.calculateBill(token, Number(values.units));
      setResult(estimate);
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Could not calculate the bill. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card title="BILL CALCULATOR" style={styles.card}>
          <Text style={styles.intro}>
            Estimate a monthly bill for any number of units using the example
            slab tariff. Nothing is saved.
          </Text>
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
                placeholder="e.g. 250"
                keyboardType="decimal-pad"
                autoFocus
              />
            )}
          />

          {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

          <Button
            label="Calculate Bill"
            onPress={handleSubmit(onSubmit)}
            loading={loading}
            fullWidth
          />
        </Card>

        {result ? (
          <Card title="ESTIMATE" style={styles.card}>
            <Text style={styles.resultUnits}>
              {formatNumber(result.units)} units
            </Text>
            <Text style={styles.resultTotal}>
              {formatMoney(result.estimated_bill, result.currency)}
            </Text>
            <Text style={styles.resultLabel}>Estimated monthly bill</Text>

            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.rowLabel}>Energy charge</Text>
                <Text style={styles.rowValue}>
                  {formatMoney(result.energy_charge, result.currency)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.rowLabel}>Fixed monthly charge</Text>
                <Text style={styles.rowValue}>
                  {formatMoney(result.fixed_monthly_charge, result.currency)}
                </Text>
              </View>
            </View>

            {result.breakdown.length > 0 ? (
              <View style={styles.summary}>
                <Text style={styles.breakdownTitle}>SLAB BREAKDOWN</Text>
                {result.breakdown.map((slab, index) => (
                  <View key={index} style={styles.summaryRow}>
                    <Text style={styles.rowLabel}>
                      {formatNumber(slab.units)} units x{" "}
                      {formatNumber(slab.rate_per_unit, 2)}
                    </Text>
                    <Text style={styles.rowValue}>
                      {formatMoney(slab.cost, result.currency)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Text style={styles.note}>{result.note}</Text>
            <Text style={styles.meta}>
              Tariff: {result.provider} ({result.currency})
              {result.effective_date
                ? ` - effective ${result.effective_date}`
                : ""}
            </Text>
          </Card>
        ) : null}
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  intro: {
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
  resultUnits: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  resultTotal: {
    fontSize: FontSize.largeStat,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  resultLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  summary: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    gap: Spacing.md,
  },
  rowLabel: {
    flex: 1,
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  rowValue: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  breakdownTitle: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  note: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginTop: Spacing.sm,
  },
  meta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});
