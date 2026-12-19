import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { z } from "zod";
import { Button } from "../../src/components/ui/Button";
import { Input } from "../../src/components/ui/Input";
import { ApiError, api } from "../../src/services/api";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, Spacing } from "../../src/theme";
import { currentMonth, isValidMonth } from "../../src/utils/format";

const schema = z.object({
  billingMonth: z
    .string()
    .trim()
    .refine(
      (v) => isValidMonth(v),
      "Use the format YYYY-MM, for example 2026-11",
    ),
  units: z
    .string()
    .refine(
      (v) => v.trim() !== "" && !isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100000,
      "Enter a valid non-negative number of units",
    ),
  amountPaid: z
    .string()
    .refine(
      (v) => v.trim() === "" || (!isNaN(Number(v)) && Number(v) >= 0),
      "Amount must be a non-negative number or left blank",
    ),
});

type FormValues = z.infer<typeof schema>;

export default function AddBillScreen() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      billingMonth: currentMonth(),
      units: "",
      amountPaid: "",
    },
  });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    try {
      await api.createBill(token, {
        billing_month: values.billingMonth.trim(),
        units: Number(values.units),
        amount_paid:
          values.amountPaid.trim() === "" ? undefined : Number(values.amountPaid),
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(
          err.code === "duplicate_month"
            ? "You already recorded a bill for that month."
            : err.message,
        );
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

        {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

        <Button
          label="Save Bill"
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
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
});
