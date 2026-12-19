import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { z } from "zod";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { ApiError } from "../../src/services/api";
import { useAppStore } from "../../src/store/useAppStore";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, Spacing } from "../../src/theme";
import type { MeterInput } from "../../src/types";

const READING_FIELD_ERRORS = [
  "reading_decreased",
  "reading_exceeds_later",
  "reading_in_future",
];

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
  openingReading: z
    .string()
    .min(1, "Last bill reading is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100000000,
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
  const token = useAuthStore((s) => s.token);
  const addMeter = useAppStore((s) => s.addMeter);
  const updateMeter = useAppStore((s) => s.updateMeter);
  const addReading = useAppStore((s) => s.addReading);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [readingError, setReadingError] = useState<string | null>(null);
  // Set once the meter is created, so a failed opening reading can be retried
  // without creating the same meter twice.
  const [createdMeterId, setCreatedMeterId] = useState<string | null>(null);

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

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    setReadingError(null);

    const meterInput: MeterInput = {
      name: values.name.trim(),
      meter_number: values.meterNumber.trim() || null,
      safe_limit: Number(values.safeLimit),
      billing_cycle_start_day: Number(values.billingCycleStartDate),
    };

    let meterId = createdMeterId;
    try {
      if (meterId) {
        await updateMeter(token, meterId, meterInput);
      } else {
        const meter = await addMeter(token, meterInput);
        meterId = meter.id;
        setCreatedMeterId(meter.id);
      }
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Could not save the meter. Please try again.",
      );
      setLoading(false);
      return;
    }

    try {
      await addReading(token, meterId, {
        reading: Number(values.openingReading),
        recordedAt: new Date(values.openingReadingDate).toISOString(),
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiError && READING_FIELD_ERRORS.includes(err.code)) {
        setReadingError(err.message);
      } else {
        setServerError(
          err instanceof ApiError
            ? err.message
            : "Could not save the opening reading. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const handleNext = async () => {
    const ok = await trigger(["name", "meterNumber", "safeLimit", "billingCycleStartDate"]);
    if (ok) {
      setServerError(null);
      setReadingError(null);
      setStep(2);
    }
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

          <Button
            label="Next"
            onPress={handleNext}
            fullWidth
            style={{ marginTop: Spacing.sm }}
          />
        </Card>
      ) : (
        <Card title="Latest Bill Reading" style={{ marginBottom: Spacing.lg }}>
          {createdMeterId ? (
            <Text style={styles.retryNote}>
              The meter was saved, but the opening reading was not. Fix the
              reading below and press Save Meter again.
            </Text>
          ) : null}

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
                error={errors.openingReading?.message ?? readingError ?? undefined}
              />
            )}
          />

          {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

          <Button
            label="Back"
            variant="secondary"
            onPress={() => setStep(1)}
            style={{ marginTop: Spacing.sm }}
          />
          <Button
            label={createdMeterId ? "Retry Save Meter" : "Save Meter"}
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
  retryNote: {
    fontSize: FontSize.caption,
    color: Colors.warning,
    marginBottom: Spacing.md,
  },
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.sm,
  },
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
