import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ConsumptionChart } from "../../src/components/charts/ConsumptionChart";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { SectionHeader } from "../../src/components/ui/SectionHeader";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import { Reading } from "../../src/types";
import { getMonthlyHistory } from "../../src/utils/calculations";

export default function AnalyticsScreen() {
  const { meters, readings, selectedMeterId } = useAppStore();

  if (meters.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon={
            <Ionicons
              name="bar-chart-outline"
              size={48}
              color={Colors.primary}
            />
          }
          title="No data yet"
          message="Add a meter and log readings to see analytics."
        />
      </View>
    );
  }

  const meter = meters.find((m) => m.id === selectedMeterId) ?? meters[0];
  const monthlyData = getMonthlyHistory(readings, meter, 6);
  const meterReadings = readings
    .filter((r) => r.meterId === meter.id)
    .sort(
      (a, b) =>
        new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
    );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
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
            <Text style={styles.tableValue}>{item.units} units</Text>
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
                <Text style={styles.tableValue}>{r.reading} units</Text>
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
                    <Text style={styles.diffText}>+{diff}</Text>
                  ) : null;
                })()}
            </View>
          ))}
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
});
