import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";

type Props = {
  value: number | string;
  label: string;
  unit?: string;
  valueColor?: string;
  style?: ViewStyle;
  valueSize?: number;
  unitSize?: number;
};

export function StatDisplay({
  value,
  label,
  unit,
  valueColor,
  style,
  valueSize = FontSize.largeStat,
  unitSize = FontSize.body,
}: Props) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.valueRow}>
        <Text
          style={[
            styles.value,
            { fontSize: valueSize, lineHeight: valueSize + 6 },
            valueColor ? { color: valueColor } : null,
          ]}
        >
          {value}
        </Text>
        {unit ? (
          <Text style={[styles.unit, { fontSize: unitSize }]}>{unit}</Text>
        ) : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "flex-start",
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.xs,
  },
  value: {
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
  unit: {
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  label: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});
