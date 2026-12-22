import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button } from "../../../src/components/ui/Button";
import { Card } from "../../../src/components/ui/Card";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { DateField } from "../../../src/components/ui/DateField";
import { Input } from "../../../src/components/ui/Input";
import { ApiError } from "../../../src/services/api";
import { useAppStore } from "../../../src/store/useAppStore";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../../src/theme";
import type { Reading } from "../../../src/types";
import {
  READING_DATE_ERRORS,
  READING_FIELD_ERRORS,
  readingFormSchema,
  ReadingFormValues,
  toDateInputValue,
  toRecordedAt,
} from "../../../src/utils/readingForm";

export default function EditReadingScreen() {
  const { id, meterId } = useLocalSearchParams<{ id: string; meterId?: string }>();
  const { meters, readings, hydrated, syncing } = useAppStore();
  const reading = readings.find((r) => r.id === id);
  const meter = meters.find((m) => m.id === (reading?.meterId ?? meterId));

  if (!reading || !meter) {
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
          icon="📋"
          title="Reading not found"
          message="Open the meter's reading history and try again."
        />
      </View>
    );
  }

  return <EditReadingForm reading={reading} meterName={meter.name} />;
}

function EditReadingForm({
  reading,
  meterName,
}: {
  reading: Reading;
  meterName: string;
}) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const updateReading = useAppStore((s) => s.updateReading);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReadingFormValues>({
    resolver: zodResolver(readingFormSchema),
    defaultValues: {
      reading: String(reading.reading),
      recordedAt: toDateInputValue(reading.recordedAt),
    },
  });

  async function onSubmit(values: ReadingFormValues) {
    if (!token) return;
    setLoading(true);
    setServerError(null);
    try {
      await updateReading(token, reading.meterId, reading.id, {
        reading: Number(values.reading),
        recordedAt: toRecordedAt(values.recordedAt),
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiError && READING_FIELD_ERRORS.includes(err.code)) {
        setError("reading", { type: "server", message: err.message });
      } else if (
        err instanceof ApiError &&
        READING_DATE_ERRORS.includes(err.code)
      ) {
        setError("recordedAt", { type: "server", message: err.message });
      } else {
        setServerError(
          err instanceof ApiError
            ? err.message
            : "Could not update the reading. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={styles.meterCard}>
        <Text style={styles.meterLabel}>Editing for</Text>
        <Text style={styles.meterName}>{meterName}</Text>
        <Text style={styles.hint}>
          Readings must continue to increase over time and cannot be in the future.
        </Text>
      </Card>

      <Controller
        control={control}
        name="reading"
        render={({ field: { onChange, value } }) => (
          <Input
            label="Meter Reading"
            placeholder="e.g. 4523"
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
          <DateField
            label="Date"
            value={value}
            onChange={onChange}
            error={errors.recordedAt?.message}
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
  hint: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    lineHeight: 20,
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
