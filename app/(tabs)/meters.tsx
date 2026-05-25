import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { ProgressBar } from "../../src/components/ui/ProgressBar";
import { useAppStore } from "../../src/store/useAppStore";
import { Colors, FontSize, FontWeight, Spacing } from "../../src/theme";
import { Meter } from "../../src/types";
import {
  getConsumedUnits,
  getProgressPercent,
  getProgressStatus,
} from "../../src/utils/calculations";
import { confirm } from "../../src/utils/confirm";

export default function MetersScreen() {
  const router = useRouter();
  const { meters, readings, deleteMeter, setSelectedMeter } = useAppStore();

  async function handleDelete(meter: Meter) {
    const ok = await confirm(
      "Delete Meter",
      `Delete "${meter.name}" and all its readings? This cannot be undone.`,
    );
    if (ok) deleteMeter(meter.id);
  }

  function handleSelectMeter(id: string) {
    setSelectedMeter(id);
    router.push("/");
  }

  const renderMeter = ({ item }: { item: Meter }) => {
    const consumed = getConsumedUnits(readings, item);
    const percent = getProgressPercent(consumed, item.safeLimit);
    const status = getProgressStatus(percent);

    return (
      <Card style={styles.meterCard}>
        <TouchableOpacity
          onPress={() => handleSelectMeter(item.id)}
          activeOpacity={0.8}
          style={styles.meterMain}
        >
          <View style={styles.meterInfo}>
            <Text style={styles.meterName}>{item.name}</Text>
            {item.meterNumber ? (
              <Text style={styles.meterNum}>#{item.meterNumber}</Text>
            ) : null}
            <Text style={styles.meterMeta}>
              {consumed} / {item.safeLimit} units
            </Text>
          </View>
          <View style={styles.meterActions}>
            <TouchableOpacity
              onPress={() => router.push(`../meters/${item.id}/edit`)}
              style={styles.actionBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="pencil-outline"
                size={18}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDelete(item)}
              style={styles.actionBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
        <View style={styles.progressSection}>
          <ProgressBar percent={percent} status={status} />
        </View>
        <TouchableOpacity
          onPress={() => router.push(`../meters/${item.id}/readings`)}
          style={styles.readingsLink}
        >
          <Text style={styles.readingsLinkText}>View reading history</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </TouchableOpacity>
      </Card>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={meters}
        keyExtractor={(item) => item.id}
        renderItem={renderMeter}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={<Ionicons name="flash" size={48} color={Colors.primary} />}
            title="No meters added"
            message="Add an electricity meter to start tracking your consumption."
          />
        }
        ListFooterComponent={<View style={{ height: Spacing.xxl }} />}
      />
      <View style={styles.fab}>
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
  meterCard: {
    marginBottom: Spacing.md,
  },
  meterMain: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  meterInfo: {
    flex: 1,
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
  meterActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginLeft: Spacing.md,
  },
  actionBtn: {
    padding: Spacing.xs,
  },
  progressSection: {
    marginBottom: Spacing.sm,
  },
  readingsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  readingsLinkText: {
    fontSize: FontSize.caption,
    color: Colors.primary,
  },
  fab: {
    position: "absolute",
    bottom: Spacing.lg,
    left: Spacing.lg,
    right: Spacing.lg,
  },
});
