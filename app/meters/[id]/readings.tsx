import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Card } from "../../../src/components/ui/Card";
import { EmptyState } from "../../../src/components/ui/EmptyState";
import { ApiError } from "../../../src/services/api";
import { useAppStore } from "../../../src/store/useAppStore";
import { useAuthStore } from "../../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../../src/theme";
import { Reading } from "../../../src/types";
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
  const meterReadings = readings
    .filter((r) => r.meterId === id)
    .sort(
      (a, b) =>
        new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
    );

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

  async function handleDelete(reading: Reading) {
    if (!token) return;
    const ok = await confirm(
      "Delete Reading",
      `Delete reading of ${reading.reading} units?`,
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

  const renderReading = ({ item, index }: { item: Reading; index: number }) => {
    const prev = meterReadings[index + 1]; // older reading
    const diff = prev ? item.reading - prev.reading : null;

    return (
      <View
        style={[
          styles.row,
          index < meterReadings.length - 1 && styles.rowBorder,
        ]}
      >
        <View style={styles.rowLeft}>
          <Text style={styles.readingValue}>
            {formatNumber(item.reading)}
          </Text>
          <Text style={styles.readingDate}>
            {new Date(item.recordedAt).toLocaleDateString("en-PK", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
        <View style={styles.rowRight}>
          {diff !== null && diff > 0 && (
            <Text style={styles.diffBadge}>+{formatNumber(diff)} units</Text>
          )}
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/readings/[id]/edit",
                params: { id: item.id, meterId: meter.id },
              })
            }
            disabled={busyId !== null}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.actionBtn}
          >
            <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDelete(item)}
            disabled={busyId !== null}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.actionBtn}
          >
            {busyId === item.id ? (
              <ActivityIndicator size="small" color={Colors.danger} />
            ) : (
              <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={meterReadings}
        keyExtractor={(item) => item.id}
        renderItem={renderReading}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <Card style={styles.headerCard}>
              <Text style={styles.meterName}>{meter.name}</Text>
              {meter.meterNumber ? (
                <Text style={styles.meterNum}>#{meter.meterNumber}</Text>
              ) : null}
              <Text style={styles.meterMeta}>
                {meterReadings.length} readings total
              </Text>
            </Card>
            {actionError ? (
              <Text style={styles.actionError}>{actionError}</Text>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title="No readings yet"
            message="Go to the dashboard and log your first reading."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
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
  list: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerCard: {
    marginBottom: Spacing.lg,
  },
  meterName: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  meterNum: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  meterMeta: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  actionError: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowLeft: {
    flex: 1,
  },
  readingValue: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  readingDate: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  diffBadge: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.success,
  },
  deleteBtn: {
    padding: Spacing.xs,
  },
  actionBtn: {
    padding: Spacing.xs,
  },
});
