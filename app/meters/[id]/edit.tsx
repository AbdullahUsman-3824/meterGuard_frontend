import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { z } from "zod";
import { Button } from "../../../src/components/ui/Button";
import { Input } from "../../../src/components/ui/Input";
import { useAppStore } from "../../../src/store/useAppStore";
import { Colors, Spacing } from "../../../src/theme";
import { Meter } from "../../../src/types";

const schema = z.object({
  name: z.string().min(1, "Meter name is required"),
  meterNumber: z.string().optional(),
  safeLimit: z
    .string()
    .min(1, "Safe limit is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) > 0,
      "Must be a positive number",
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
  const router = useRouter();
  const { meters, updateMeter } = useAppStore();
  const [loading, setLoading] = useState(false);

  const meter = meters.find((m) => m.id === id);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: meter?.name ?? "",
      meterNumber: meter?.meterNumber ?? "",
      safeLimit: String(meter?.safeLimit ?? 200),
      billingCycleStartDate:
        meter?.billingCycleStartDate ?? String(new Date().getDate()),
    },
  });

  if (!meter) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  function onSubmit(values: FormValues) {
    setLoading(true);
    const updated: Meter = {
      ...meter!,
      name: values.name.trim(),
      meterNumber: values.meterNumber?.trim() || undefined,
      safeLimit: Number(values.safeLimit),
      billingCycleStartDate: values.billingCycleStartDate,
      updatedAt: new Date().toISOString(),
    };
    updateMeter(updated);
    setLoading(false);
    router.back();
  }

  return (
    <ScrollView
      style={styles.screen}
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

      <Button
        label="Save Changes"
        onPress={handleSubmit(onSubmit)}
        loading={loading}
        fullWidth
        style={styles.saveBtn}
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
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
