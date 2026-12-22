import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { ProgressBar } from "../../src/components/ui/ProgressBar";
import { ApiError } from "../../src/services/api";
import { useAppStore } from "../../src/store/useAppStore";
import { useAuthStore } from "../../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import { Meter } from "../../src/types";
import {
  getConsumedUnits,
  getLatestReading,
  getProgressPercent,
  getProgressStatus,
} from "../../src/utils/calculations";
import { confirm } from "../../src/utils/confirm";
import { formatNumber } from "../../src/utils/format";
import { useFloatingBars } from "../../src/hooks/useFloatingBars";

export default function MetersScreen() {
  const { headerHeight, tabBarHeight } = useFloatingBars();
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const {
    meters,
    readings,
    syncing,
    syncError,
    refresh,
    deleteMeter,
    selectedMeterId,
    setSelectedMeter,
  } = useAppStore();
  // The dashboard shows the first meter when none has been picked yet.
  const activeMeterId = selectedMeterId ?? meters[0]?.id ?? null;
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (token) refresh(token);
    }, [token, refresh]),
  );

  async function handleDelete(meter: Meter) {
    if (!token) return;
    const ok = await confirm(
      "Delete Meter",
      `Delete "${meter.name}" and all its readings? This cannot be undone.`,
    );
    if (!ok) return;
    setDeletingId(meter.id);
    setActionError(null);
    try {
      await deleteMeter(token, meter.id);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the meter. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  function handleSelectMeter(id: string) {
    setSelectedMeter(id);
    router.push("/");
  }

  const renderMeter = ({ item }: { item: Meter }) => {
    const consumed = getConsumedUnits(readings, item);
    const percent = getProgressPercent(consumed, item.safeLimit);
    const status = getProgressStatus(percent);
    const latest = getLatestReading(readings, item.id);
    const isActive = item.id === activeMeterId;

    return (
      <Card style={styles.meterCard}>
        {/* Tapping the summary shows this meter on the dashboard. The row of
            actions below sits outside it, so buttons are never nested. */}
        <Pressable
          onPress={() => handleSelectMeter(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Show ${item.name} on the dashboard`}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <View style={styles.titleRow}>
            <Text style={styles.meterName} numberOfLines={1}>
              {item.name}
            </Text>
            {isActive ? (
              <View style={styles.activeChip}>
                <Ionicons name="checkmark" size={12} color={Colors.primary} />
                <Text style={styles.activeChipText}>On dashboard</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.meterMeta}>
            {item.meterNumber ? `Meter ${item.meterNumber} · ` : ""}
            Cycle starts on day {item.billingCycleStartDate}
          </Text>

          <View style={styles.usageRow}>
            <Text style={styles.usageValue}>
              {formatNumber(consumed)}
              <Text style={styles.usageLimit}>
                {" "}
                / {formatNumber(item.safeLimit)} units this cycle
              </Text>
            </Text>
          </View>
          <ProgressBar percent={percent} status={status} />

          <Text style={styles.lastReading}>
            {latest
              ? `Last reading ${formatNumber(latest.reading)} on ${new Date(
                  latest.recordedAt,
                ).toLocaleDateString("en-PK", {
                  day: "numeric",
                  month: "short",
                })}`
              : "No readings yet"}
          </Text>
        </Pressable>

        <View style={styles.actionsDivider}>
          <View style={styles.actions}>
            <Button
              label="Readings"
              variant="ghost"
              onPress={() => router.push(`../meters/${item.id}/readings`)}
              style={styles.action}
            />
            <Button
              label="Edit"
              variant="ghostNeutral"
              onPress={() => router.push(`../meters/${item.id}/edit`)}
              disabled={deletingId !== null}
              style={styles.action}
            />
            <Button
              label="Delete"
              variant="ghostDanger"
              onPress={() => handleDelete(item)}
              loading={deletingId === item.id}
              disabled={deletingId !== null && deletingId !== item.id}
              style={styles.deleteAction}
            />
          </View>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={meters}
        keyExtractor={(item) => item.id}
        renderItem={renderMeter}
        contentContainerStyle={[
          styles.list,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: tabBarHeight + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            progressViewOffset={headerHeight}
            refreshing={syncing}
            onRefresh={() => {
              if (token) refresh(token);
            }}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          actionError || syncError ? (
            <View style={styles.notes}>
              {actionError ? (
                <Text style={styles.actionError}>{actionError}</Text>
              ) : null}
              {syncError ? (
                <Text style={styles.syncNote}>{syncError}</Text>
              ) : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            icon={
              <Ionicons
                name="speedometer-outline"
                size={40}
                color={Colors.primary}
              />
            }
            title="No meters yet"
            message="Add an electricity meter to start tracking your consumption."
          />
        }
        ListFooterComponent={<View style={{ height: Spacing.xxl }} />}
      />
      <View style={[styles.fab, { bottom: tabBarHeight + Spacing.lg }]}>
        <Button
          label="+ Add Meter"
          onPress={() => router.push("../meters/add")}
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    padding: Spacing.lg,
    paddingBottom: 80,
  },
  notes: {
    marginBottom: Spacing.md,
  },
  actionError: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.xs,
  },
  syncNote: {
    color: Colors.warning,
    fontSize: FontSize.caption,
  },
  meterCard: {
    marginBottom: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  pressed: {
    opacity: 0.75,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  meterName: {
    flexShrink: 1,
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  activeChipText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.semiBold,
    color: Colors.primary,
  },
  meterMeta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  usageRow: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  usageValue: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  usageLimit: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
  },
  lastReading: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  // Text-only actions; the negative margins line the labels up with the
  // card's text while keeping each button's 48px tap height.
  actionsDivider: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actions: {
    flexDirection: "row",
    marginHorizontal: -Spacing.sm,
  },
  action: {
    paddingHorizontal: Spacing.sm,
  },
  deleteAction: {
    paddingHorizontal: Spacing.sm,
    marginLeft: "auto",
  },
  fab: {
    position: "absolute",
    bottom: Spacing.lg,
    left: Spacing.lg,
    right: Spacing.lg,
  },
});
