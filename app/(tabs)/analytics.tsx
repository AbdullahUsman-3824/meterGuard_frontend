import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ConsumptionChart } from "../../src/components/charts/ConsumptionChart";
import { PredictionHistoryCard } from "../../src/components/ml/PredictionHistoryCard";
import { Card } from "../../src/components/ui/Card";
import { SectionHeader } from "../../src/components/ui/SectionHeader";
import { usePredictionHistory } from "../../src/hooks/useRemoteData";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../src/theme";
import { Reading } from "../../src/types";
import { getMonthlyHistory } from "../../src/utils/calculations";
import { formatNumber } from "../../src/utils/format";
import { useFloatingBars } from "../../src/hooks/useFloatingBars";

export default function AnalyticsScreen() {
  const { headerHeight, tabBarHeight } = useFloatingBars();
  const { meters, readings, selectedMeterId, setSelectedMeter } =
    useAppStore();
  const history = usePredictionHistory();
  const reloadHistory = history.reload;

  useFocusEffect(
    useCallback(() => {
      reloadHistory();
    }, [reloadHistory]),
  );

  const meter = meters.find((m) => m.id === selectedMeterId) ?? meters[0];
  const monthlyData = meter ? getMonthlyHistory(readings, meter, 6) : [];
  const meterReadings = meter
    ? readings
        .filter((r) => r.meterId === meter.id)
        .sort(
          (a, b) =>
            new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
        )
    : [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.lg,
        },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          progressViewOffset={headerHeight}
          refreshing={history.loading}
          onRefresh={history.reload}
          tintColor={Colors.primary}
        />
      }
    >
      <PredictionHistoryCard
        data={history.data}
        loading={history.loading && !history.data}
        error={history.error}
        offline={history.offline}
        onRetry={history.reload}
      />

      {meters.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.meterChips}
          contentContainerStyle={styles.meterChipsContent}
        >
          {meters.map((item) => {
            const isActive = item.id === meter?.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => setSelectedMeter(item.id)}
                style={[
                  styles.meterChip,
                  isActive && styles.meterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.meterChipText,
                    isActive && styles.meterChipTextActive,
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {meter ? (
        <>
          <SectionHeader title={meter.name} style={styles.header} />

          {/* Monthly chart */}
          <Card title="Monthly Consumption" style={styles.chartCard}>
            <ConsumptionChart data={monthlyData} />
          </Card>

          {/* Monthly breakdown table */}
          <Card title="Monthly Breakdown" style={styles.tableCard}>
            {monthlyData.map((item, index) => (
              <View
                key={index}
                style={[
                  styles.tableRow,
                  index < monthlyData.length - 1 && styles.tableRowBorder,
                ]}
              >
                <Text style={styles.tableLabel}>{item.label}</Text>
                <Text style={styles.tableValue}>
                  {formatNumber(item.units)} units
                </Text>
              </View>
            ))}
          </Card>

          {/* All readings log */}
          <SectionHeader title="All Readings" style={styles.sectionGap} />
          {meterReadings.length === 0 ? (
            <Card>
              <Text style={styles.noReadingsText}>
                No readings logged for this meter.
              </Text>
            </Card>
          ) : (
            <Card>
              {meterReadings.map((r: Reading, index) => (
                <View
                  key={r.id}
                  style={[
                    styles.tableRow,
                    index < meterReadings.length - 1 && styles.tableRowBorder,
                  ]}
                >
                  <View>
                    <Text style={styles.tableValue}>
                      {formatNumber(r.reading)} units
                    </Text>
                    <Text style={styles.tableLabel}>
                      {new Date(r.recordedAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </Text>
                  </View>
                  {index > 0 &&
                    (() => {
                      const prev = meterReadings[index];
                      const next = meterReadings[index - 1];
                      const diff = next.reading - prev.reading;
                      return diff > 0 ? (
                        <Text style={styles.diffText}>
                          +{formatNumber(diff)}
                        </Text>
                      ) : null;
                    })()}
                </View>
              ))}
            </Card>
          )}
        </>
      ) : (
        <Card style={styles.noMeterCard}>
          <View style={styles.noMeterRow}>
            <Ionicons name="bar-chart-outline" size={32} color={Colors.primary} />
            <View style={styles.noMeterText}>
              <Text style={styles.noMeterTitle}>No meter data yet</Text>
              <Text style={styles.noReadingsText}>
                Add a meter and log readings to see meter analytics here.
              </Text>
            </View>
          </View>
        </Card>
      )}

      <View style={{ height: Spacing.xxl }} />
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
  },
  meterChips: {
    marginBottom: Spacing.md,
  },
  meterChipsContent: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  meterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  meterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSecondary,
  },
  meterChipText: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  meterChipTextActive: {
    color: Colors.primary,
    fontWeight: FontWeight.semiBold,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  chartCard: {
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  tableCard: {
    marginBottom: Spacing.lg,
  },
  sectionGap: {
    marginBottom: Spacing.md,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tableLabel: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  tableValue: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  diffText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.success,
  },
  noReadingsText: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  noMeterCard: {
    marginTop: Spacing.xs,
  },
  noMeterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  noMeterText: {
    flex: 1,
    gap: Spacing.xs,
  },
  noMeterTitle: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
});
