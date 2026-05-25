import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Spacing, FontSize, FontWeight } from '../../theme';

type Props = {
  title: string;
  style?: ViewStyle;
};

export function SectionHeader({ title, style }: Props) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.text}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing.sm,
  },
  text: {
    fontSize: FontSize.sectionHeading,
    fontWeight: FontWeight.semiBold,
    color: Colors.textPrimary,
  },
});
