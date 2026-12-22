import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../theme";
import { Button } from "./Button";

type Props = {
  icon?: React.ReactNode;
  title: string;
  message: string;
  style?: ViewStyle;
  /** Optional call-to-action shown under the message. */
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = "📭",
  title,
  message,
  style,
  actionLabel,
  onAction,
}: Props) {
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
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          fullWidth
          style={styles.action}
        />
      ) : null}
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
  action: {
    marginTop: Spacing.xl,
  },
});
