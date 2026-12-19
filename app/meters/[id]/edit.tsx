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
import { z } from "zod";
import { Button } from "../../../src/components/ui/Button";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { Input } from "../../../src/components/ui/Input";
import { ApiError } from "../../../src/services/api";
import { useAppStore } from "../../../src/store/useAppStore";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, Spacing } from "../../../src/theme";
import type { Meter } from "../../../src/types";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Meter name is required")
    .max(80, "Meter name must be 80 characters or fewer"),
  meterNumber: z
    .string()
    .trim()
    .max(40, "Meter number must be 40 characters or fewer"),
  safeLimit: z
    .string()
    .min(1, "Safe limit is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) > 0 && Number(v) <= 100000,
      "Must be a number between 1 and 100000",
    ),
  billingCycleStartDate: z
    .string()
    .min(1, "Billing cycle start day is required")
    .refine((v) => {
      const n = Number(v);
      return !isNaN(n) && Number.isInteger(n) && n >= 1 && n <= 31;
    }, "Enter a valid day (1-31)"),
});

type FormValues = z.infer<typeof schema>;

export default function EditMeterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const meters = useAppStore((s) => s.meters);
  const hydrated = useAppStore((s) => s.hydrated);
  const syncing = useAppStore((s) => s.syncing);

  const meter = meters.find((m) => m.id === id);

  if (!meter) {
    if (!hydrated || syncing) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      );
    }
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="🔌"
          title="Meter not found"
          message="Open the Meters tab and try again."
        />
      </View>
    );
  }

  return <EditMeterForm meter={meter} />;
}

function EditMeterForm({ meter }: { meter: Meter }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const updateMeter = useAppStore((s) => s.updateMeter);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: meter.name,
      meterNumber: meter.meterNumber ?? "",
      safeLimit: String(meter.safeLimit),
      billingCycleStartDate: meter.billingCycleStartDate,
    },
  });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    try {
      await updateMeter(token, meter.id, {
        name: values.name.trim(),
        meter_number: values.meterNumber.trim() || null,
        safe_limit: Number(values.safeLimit),
        billing_cycle_start_day: Number(values.billingCycleStartDate),
      });
      router.back();
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Could not save the meter. Please try again.",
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
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Meter Name"
              placeholder="e.g. Main House Meter"
              value={value}
              onChangeText={onChange}
              error={errors.name?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="meterNumber"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Meter Number (optional)"
              placeholder="e.g. 12345678"
              value={value}
              onChangeText={onChange}
              keyboardType="numeric"
              error={errors.meterNumber?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="safeLimit"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Safe Monthly Limit (units)"
              placeholder="200"
              value={value}
              onChangeText={onChange}
              keyboardType="numeric"
              error={errors.safeLimit?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="billingCycleStartDate"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Billing Cycle Start Day"
              placeholder="DD"
              value={value}
              onChangeText={onChange}
              keyboardType="numeric"
              maxLength={2}
              error={errors.billingCycleStartDate?.message}
            />
          )}
        />

        {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

        <Button
          label="Save Changes"
          onPress={handleSubmit(onSubmit)}
          loading={loading}
          fullWidth
          style={styles.saveBtn}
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
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
