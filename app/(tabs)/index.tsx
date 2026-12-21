import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import ActiveMeterSwitcher from "../../src/components/dashboard/ActiveMeterSwitcher";
import AddReadingCTA from "../../src/components/dashboard/AddReadingCTA";
import DashboardHeader from "../../src/components/dashboard/DashboardHeader";
import ReadingHistory from "../../src/components/dashboard/ReadingHistory";
import StatsGrid from "../../src/components/dashboard/StatsGrid";
import UsageHero from "../../src/components/dashboard/UsageHero";
import { PredictionCard } from "../../src/components/ml/PredictionCard";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { usePrediction } from "../../src/hooks/useRemoteData";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, Spacing } from "../../src/theme";
import {
    getConsumedUnits,
    getCurrentCycleLengthDays,
    getDailyAverage,
    getDaysRemainingInCycle,
    getDaysSinceCycleStart,
    getProgressPercent,
    getProgressStatus,
    getReadingsInCycle,
    getRemainingUnits,
} from "../../src/utils/calculations";

export default function DashboardScreen() {
  const router = useRouter();
  const { meters, readings, selectedMeterId, setSelectedMeter, hydrated } =
    useAppStore();
  const [isMeterSwitcherOpen, setIsMeterSwitcherOpen] = useState(false);
  const prediction = usePrediction();
  const reloadPrediction = prediction.reload;

  useFocusEffect(
    useCallback(() => {
      reloadPrediction();
    }, [reloadPrediction]),
  );

  const todayLabel = new Date().toLocaleDateString("en-PK", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (!hydrated) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (meters.length === 0) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader
          todayLabel={todayLabel}
          onPressAccount={() => router.push("/account")}
        />

        <EmptyState
          icon={<Ionicons name="flash" size={48} color={Colors.primary} />}
          title="No meters yet"
          message="Add your first electricity meter in the Meters tab to start tracking consumption."
        />
      </ScrollView>
    );
  }

  const meter = meters.find((m) => m.id === selectedMeterId) ?? meters[0];
  const cycleReadings = getReadingsInCycle(readings, meter);
  const consumed = getConsumedUnits(readings, meter);
  const remaining = getRemainingUnits(consumed, meter.safeLimit);
  const days = getDaysSinceCycleStart(meter.billingCycleStartDate);
  const cycleLength = getCurrentCycleLengthDays(meter.billingCycleStartDate);
  const dailyAvg = getDailyAverage(consumed, days);
  const percent = getProgressPercent(consumed, meter.safeLimit);
  const status = getProgressStatus(percent);
  const recentReadings = cycleReadings.slice(-3).reverse();

  const daysRemaining = getDaysRemainingInCycle(meter.billingCycleStartDate);
  const projectedUsage = consumed + dailyAvg * daysRemaining;
  const allowedDailyAverage =
    daysRemaining > 0
      ? Math.max(0, (meter.safeLimit - consumed) / daysRemaining)
      : 0;
  const reductionPerDay = Math.max(0, dailyAvg - allowedDailyAverage);
  const onTrackText =
    projectedUsage <= 0
      ? "On track — nothing projected by cycle end"
      : `On track — ${Math.round(projectedUsage)} units projected by cycle end`;
  const onTrackColor =
    status === "safe"
      ? Colors.success
      : status === "warning"
        ? Colors.warning
        : Colors.danger;
  const projectionActionText =
    projectedUsage > meter.safeLimit
      ? `Reduce average by ${reductionPerDay.toFixed(1)} units/day to stay below ${meter.safeLimit}.`
      : onTrackText;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <DashboardHeader
        todayLabel={todayLabel}
        onPressAccount={() => router.push("/account")}
      />

      <ActiveMeterSwitcher
        meters={meters}
        meter={meter}
        days={days}
        cycleLength={cycleLength}
        isOpen={isMeterSwitcherOpen}
        setIsOpen={setIsMeterSwitcherOpen}
        setSelectedMeter={setSelectedMeter}
      />

      <UsageHero
        percent={percent}
        status={status}
        value={consumed}
        onTrackText={projectionActionText}
        onTrackColor={onTrackColor}
      />

      <StatsGrid dailyAvg={dailyAvg} remaining={remaining} />

      <PredictionCard
        data={prediction.data}
        loading={prediction.loading && !prediction.data}
        error={prediction.error}
        code={prediction.code}
        offline={prediction.offline}
        onRetry={prediction.reload}
      />

      <ReadingHistory recentReadings={recentReadings} />

      <AddReadingCTA onPress={() => router.push("/readings/add")} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxl,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
});
