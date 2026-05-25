import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { Input } from "../../src/components/ui/Input";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import { Reading } from "../../src/types";
import { getReadingsInCycle } from "../../src/utils/calculations";

const schema = z.object({
  reading: z
    .string()
    .min(1, "Reading value is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) >= 0,
      "Must be a valid non-negative number",
    ),
  recordedAt: z
    .string()
    .min(1, "Date is required")
    .refine((v) => !isNaN(Date.parse(v)), "Enter a valid date (YYYY-MM-DD)"),
});

type FormValues = z.infer<typeof schema>;

export default function AddReadingScreen() {
  const router = useRouter();
  const { meters, readings, selectedMeterId, addReading } = useAppStore();
  const [loading, setLoading] = useState(false);

  const meter = meters.find((m) => m.id === selectedMeterId) ?? meters[0];

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      reading: "",
      recordedAt: new Date().toISOString().split("T")[0],
    },
  });

  if (!meter) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="🔌"
          title="No meter selected"
          message="Add a meter first from the Meters tab before logging a reading."
        />
      </View>
    );
  }

  const cycleReadings = getReadingsInCycle(readings, meter);
  const lastReading = cycleReadings[cycleReadings.length - 1];

  function onSubmit(values: FormValues) {
    const newValue = Number(values.reading);

    if (lastReading && newValue < lastReading.reading) {
      setError("reading", {
        type: "manual",
        message: `New reading (${newValue}) cannot be less than your last reading (${lastReading.reading}).`,
      });
      return;
    }

    setLoading(true);
    const now = new Date().toISOString();
    const reading: Reading = {
      id: `reading_${Date.now()}`,
      meterId: meter.id,
      reading: newValue,
      recordedAt: new Date(values.recordedAt).toISOString(),
      createdAt: now,
    };
    addReading(reading);
    setLoading(false);
    router.back();
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Meter context */}
      <Card style={styles.meterCard}>
        <Text style={styles.meterLabel}>Logging for</Text>
        <Text style={styles.meterName}>{meter.name}</Text>
        {lastReading ? (
          <Text style={styles.lastReadingHint}>
            Last reading: {lastReading.reading} units on{" "}
            {new Date(lastReading.recordedAt).toLocaleDateString("en-PK", {
              day: "numeric",
              month: "short",
            })}
          </Text>
        ) : (
          <Text style={styles.lastReadingHint}>
            No previous reading — this will be your baseline.
          </Text>
        )}
      </Card>

      <Controller
        control={control}
        name="reading"
        render={({ field: { onChange, value } }) => (
          <Input
            label="Meter Reading"
            placeholder={lastReading ? `> ${lastReading.reading}` : "e.g. 4523"}
            value={value}
            onChangeText={onChange}
            keyboardType="numeric"
            error={errors.reading?.message}
            autoFocus
          />
        )}
      />

      <Controller
        control={control}
        name="recordedAt"
        render={({ field: { onChange, value } }) => (
          <Input
            label="Date"
            placeholder="YYYY-MM-DD"
            value={value}
            onChangeText={onChange}
            error={errors.recordedAt?.message}
          />
        )}
      />

      <Button
        label="Save Reading"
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
  meterCard: {
    marginBottom: Spacing.xl,
  },
  meterLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  meterName: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  lastReadingHint: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  saveBtn: {
    marginTop: Spacing.sm,
  },
});
