import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { z } from "zod";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, Spacing } from "../../src/theme";
import { Meter, Reading } from "../../src/types";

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
  openingReading: z
    .string()
    .min(1, "Last bill reading is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) >= 0,
      "Must be a valid non-negative number",
    ),
  openingReadingDate: z
    .string()
    .min(1, "Reading date is required")
    .refine((v) => !isNaN(Date.parse(v)), "Enter a valid date (YYYY-MM-DD)"),
  billingCycleStartDate: z
    .string()
    .min(1, "Billing cycle start day is required")
    .refine((v) => {
      const n = Number(v);
      return !isNaN(n) && Number.isInteger(n) && n >= 1 && n <= 31;
    }, "Enter a valid day (1-31)"),
});

type FormValues = z.infer<typeof schema>;

export default function AddMeterScreen() {
  const router = useRouter();
  const addMeter = useAppStore((s) => s.addMeter);
  const addReading = useAppStore((s) => s.addReading);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      meterNumber: "",
      safeLimit: "200",
      openingReading: "",
      billingCycleStartDate: String(new Date().getDate()),
      openingReadingDate: new Date().toISOString().split("T")[0],
    },
  });

  const [step, setStep] = useState(1);
  const [showReadingDatePicker, setShowReadingDatePicker] = useState(false);

  function onSubmit(values: FormValues) {
    setLoading(true);
    const now = new Date().toISOString();
    const meterId = `meter_${Date.now()}`;
    const meter: Meter = {
      id: meterId,
      name: values.name.trim(),
      meterNumber: values.meterNumber?.trim() || undefined,
      safeLimit: Number(values.safeLimit),
      billingCycleStartDate: values.billingCycleStartDate,
      createdAt: now,
      updatedAt: now,
    };
    addMeter(meter);

    const openingReading: Reading = {
      id: `reading_${Date.now()}`,
      meterId,
      reading: Number(values.openingReading),
      recordedAt: (() => {
        // Prefer explicit reading date if provided, otherwise fallback to billing-cycle day
        if (
          values.openingReadingDate &&
          !isNaN(Date.parse(values.openingReadingDate))
        ) {
          return new Date(values.openingReadingDate).toISOString();
        }
        const nowDate = new Date();
        const year = nowDate.getFullYear();
        const month = nowDate.getMonth();
        const selected = Number(values.billingCycleStartDate) || 1;
        const lastDay = new Date(year, month + 1, 0).getDate();
        const day = Math.max(1, Math.min(selected, lastDay));
        return new Date(year, month, day).toISOString();
      })(),
      createdAt: now,
    };
    addReading(openingReading);

    setLoading(false);
    router.back();
  }

  const handleNext = async () => {
    const ok = await trigger(["name", "safeLimit", "billingCycleStartDate"]);
    if (ok) setStep(2);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {step === 1 ? (
        <Card title="Meter Info" style={{ marginBottom: Spacing.lg }}>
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
                autoFocus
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
            label="Next"
            onPress={handleNext}
            fullWidth
            style={{ marginTop: Spacing.sm }}
          />
        </Card>
      ) : (
        <Card title="Latest Bill Reading" style={{ marginBottom: Spacing.lg }}>
          <Controller
            control={control}
            name="openingReadingDate"
            render={({ field: { onChange, value } }) => {
              const parsed = !isNaN(Date.parse(value))
                ? new Date(value)
                : new Date();
              return (
                <>
                  <TouchableOpacity
                    onPress={() => setShowReadingDatePicker(true)}
                    style={{ marginBottom: Spacing.lg }}
                    activeOpacity={0.8}
                  >
                    <View style={{ position: "relative" }}>
                      <Input
                        label="Reading Date"
                        value={value}
                        editable={false}
                        containerStyle={{ marginBottom: 0 }}
                        error={errors.openingReadingDate?.message}
                      />
                      <View
                        style={{
                          position: "absolute",
                          right: Spacing.md,
                          top: 40,
                        }}
                      >
                        <Ionicons
                          name="calendar"
                          size={20}
                          color={Colors.textSecondary}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                  {showReadingDatePicker ? (
                    <DateTimePicker
                      value={parsed}
                      mode="date"
                      display="default"
                      onChange={(_e: any, d?: Date) => {
                        setShowReadingDatePicker(false);
                        if (d) onChange(d.toISOString().split("T")[0]);
                      }}
                    />
                  ) : null}
                </>
              );
            }}
          />

          <Controller
            control={control}
            name="openingReading"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Units Reading"
                placeholder="e.g. 4523"
                value={value}
                onChangeText={onChange}
                keyboardType="numeric"
                error={errors.openingReading?.message}
              />
            )}
          />

          <Button
            label="Back"
            variant="secondary"
            onPress={() => setStep(1)}
            style={{ marginTop: Spacing.sm }}
          />
          <Button
            label="Save Meter"
            onPress={handleSubmit(onSubmit)}
            loading={loading}
            fullWidth
            style={{ ...styles.saveBtn, marginTop: Spacing.sm }}
          />
        </Card>
      )}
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
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
