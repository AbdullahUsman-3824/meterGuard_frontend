import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";

type Props = {
  icon?: React.ReactNode;
  title: string;
  message: string;
  style?: ViewStyle;
};

export function EmptyState({ icon = "📭", title, message, style }: Props) {
  const renderIcon = () => {
    if (typeof icon === "string") {
      return <Text style={styles.icon}>{icon}</Text>;
    }
    return <View style={styles.iconWrapper}>{icon}</View>;
  };

  return (
    <View style={[styles.container, style]}>
      {renderIcon()}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxl,
  },
  icon: {
    fontSize: 40,
    marginBottom: Spacing.lg,
  },
  iconWrapper: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.cardTitle,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  message: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 21,
  },
});
