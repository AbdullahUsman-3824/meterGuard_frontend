import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, FontSize, FontWeight, Radius, Spacing } from "../../theme";
import { Card } from "../ui/Card";

export default function ActiveMeterSwitcher({
  meters,
  meter,
  days,
  cycleLength,
  isOpen,
  setIsOpen,
  setSelectedMeter,
}: any) {
  if (meters.length > 1) {
    return (
      <Card style={styles.switcherCard}>
        <TouchableOpacity
          onPress={() => setIsOpen((v: boolean) => !v)}
          activeOpacity={0.8}
          style={styles.switcherHeader}
        >
          <View>
            <Text style={styles.cardLabel}>Active Meter</Text>
            <Text style={styles.switcherValue}>{meter.name}</Text>
            <Text style={styles.switcherMeta}>
              Day {days} of {cycleLength}
              {meter.meterNumber ? ` · #${meter.meterNumber}` : ""}
            </Text>
          </View>
          <Ionicons
            name={isOpen ? "chevron-up" : "chevron-down"}
            size={20}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>

        {isOpen ? (
          <View style={styles.switcherList}>
            {meters.map((item: any) => {
              const isActive = item.id === meter.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => {
                    setSelectedMeter(item.id);
                    setIsOpen(false);
                  }}
                  style={[
                    styles.switcherItem,
                    isActive && styles.switcherItemActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.switcherItemText,
                      isActive && styles.switcherItemTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {isActive ? (
                    <Ionicons
                      name="checkmark"
                      size={16}
                      color={Colors.primary}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </Card>
    );
  }

  return (
    <Card style={styles.switcherCard}>
      <Text style={styles.cardLabel}>Active Meter</Text>
      <Text style={styles.switcherValue}>{meter.name}</Text>
      <Text style={styles.switcherMeta}>
        Day {days} of {cycleLength}
        {meter.meterNumber ? ` · #${meter.meterNumber}` : ""}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  switcherCard: {
    marginBottom: Spacing.md,
  },
  switcherHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardLabel: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  switcherValue: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  switcherMeta: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  switcherList: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  switcherItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switcherItemActive: {
    borderColor: Colors.primary,
  },
  switcherItemText: {
    fontSize: FontSize.body,
    color: Colors.textPrimary,
  },
  switcherItemTextActive: {
    color: Colors.primary,
    fontWeight: FontWeight.semiBold,
  },
});
