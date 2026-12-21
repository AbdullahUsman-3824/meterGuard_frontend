import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";

export default function DashboardHeader({
  todayLabel,
  onPressAccount,
}: {
  todayLabel: string;
  onPressAccount?: () => void;
}) {
  return (
    <View style={styles.headerBlock}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Image
            source={require("../../../assets/images/icon.png")}
            style={styles.logo}
          />
          <Text style={styles.dashboardTitle}>Dashboard</Text>
        </View>
        {onPressAccount ? (
          <TouchableOpacity
            onPress={onPressAccount}
            accessibilityLabel="Account"
            accessibilityRole="button"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name="person-circle-outline"
              size={28}
              color={Colors.textPrimary}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={styles.dashboardSubtitle}>{todayLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  dashboardTitle: {
    fontSize: 28,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    lineHeight: 34,
  },
  dashboardSubtitle: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
