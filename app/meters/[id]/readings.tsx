import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button } from "../../../src/components/ui/Button";
import { Card } from "../../../src/components/ui/Card";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { ApiError } from "../../../src/services/api";
import { useAppStore } from "../../../src/store/useAppStore";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../../src/theme";
import { Reading } from "../../../src/types";
import {
  getReadingsWithUsage,
  ReadingWithUsage,
} from "../../../src/utils/calculations";
import { confirm } from "../../../src/utils/confirm";
import { formatNumber } from "../../../src/utils/format";

export default function ReadingsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = useAuthStore((s) => s.token);
  const { meters, readings, deleteReading, hydrated, syncing } = useAppStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const meter = meters.find((m) => m.id === id);
  const meterReadings = getReadingsWithUsage(readings, id);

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
          icon={<Ionicons name="flash-off-outline" size={40} color={Colors.textSecondary} />}
          title="Meter not found"
          message="Open the Meters tab and try again."
        />
      </View>
    );
  }

  async function handleDelete(reading: Reading) {
    if (!token) return;
    const ok = await confirm(
      "Delete Reading",
      `Delete the reading of ${formatNumber(reading.reading)} from ${formatReadingDate(reading.recordedAt)}? This cannot be undone.`,
    );
    if (!ok) return;
    setBusyId(reading.id);
    setActionError(null);
    try {
      await deleteReading(token, reading.id);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the reading. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const renderReading = ({
    item,
    index,
  }: {
    item: ReadingWithUsage;
    index: number;
  }) => {
    const { reading, previous, unitsSincePrevious } = item;
    return (
      <View
        style={[
          styles.row,
          index < meterReadings.length - 1 && styles.rowBorder,
        ]}
      >
        <View style={styles.rowTop}>
          <Text style={styles.readingValue}>
            {formatNumber(reading.reading)}
          </Text>
          <Text style={styles.usage}>
            {unitsSincePrevious === null
              ? "First reading"
              : `+${formatNumber(unitsSincePrevious)} units`}
          </Text>
        </View>
        <View style={styles.rowBottom}>
          <Text style={styles.readingDate}>
            {formatReadingDate(reading.recordedAt, true)}
          </Text>
          {previous ? (
            <Text style={styles.since}>
              since {formatReadingDate(previous.recordedAt)}
            </Text>
          ) : null}
        </View>
        <View style={styles.rowActions}>
          <Button
            label="Edit"
            variant="ghostNeutral"
            onPress={() =>
              router.push({
                pathname: "/readings/[id]/edit",
                params: { id: reading.id, meterId: meter.id },
              })
            }
            disabled={busyId !== null}
            style={styles.rowAction}
          />
          <Button
            label="Delete"
            variant="ghostDanger"
            onPress={() => handleDelete(reading)}
            loading={busyId === reading.id}
            disabled={busyId !== null && busyId !== reading.id}
            style={styles.deleteAction}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={meterReadings}
        keyExtractor={(item) => item.reading.id}
        renderItem={renderReading}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.meterName}>{meter.name}</Text>
              <Text style={styles.meterMeta}>
                {meter.meterNumber ? `Meter ${meter.meterNumber} · ` : ""}
                {meterReadings.length}{" "}
                {meterReadings.length === 1 ? "reading" : "readings"}
              </Text>
            </View>
            {actionError ? (
              <Text style={styles.actionError}>{actionError}</Text>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon={<Ionicons name="speedometer-outline" size={40} color={Colors.primary} />}
            title="No readings yet"
            message="Log this meter's first reading from the dashboard."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

function formatReadingDate(iso: string, withYear = false): string {
  return new Date(iso).toLocaleDateString("en-PK", {
    weekday: withYear ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
  });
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
  list: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    marginBottom: Spacing.md,
  },
  meterName: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  meterMeta: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actionError: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
  row: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: Spacing.md,
  },
  rowBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  readingValue: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  usage: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  readingDate: {
    flexShrink: 1,
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  since: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
  },
  // Text-only actions; the negative margins line the labels up with the
  // text above while keeping each button's 48px tap height.
  rowActions: {
    flexDirection: "row",
    marginHorizontal: -Spacing.sm,
  },
  rowAction: {
    paddingHorizontal: Spacing.sm,
  },
  deleteAction: {
    paddingHorizontal: Spacing.sm,
    marginLeft: "auto",
  },
});
