import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import type { ReactNode } from 'react';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  containerStyle?: ViewStyle;
  trailingElement?: ReactNode;
};

export function Input({
  label,
  error,
  hint,
  containerStyle,
  trailingElement,
  ...inputProps
}: Props) {
  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            trailingElement ? styles.inputWithTrailing : null,
            error ? styles.inputError : null,
          ]}
          placeholderTextColor={Colors.textSecondary}
          selectionColor={Colors.primary}
          {...inputProps}
        />
        {trailingElement ? (
          <View style={styles.trailingElement}>{trailingElement}</View>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputRow: {
    position: 'relative',
  },
  input: {
    backgroundColor: Colors.surfaceSecondary,
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  inputWithTrailing: {
    paddingRight: 48,
  },
  trailingElement: {
    position: 'absolute',
    right: 4,
    top: 4,
    bottom: 4,
    justifyContent: 'center',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  error: {
    fontSize: FontSize.caption,
    color: Colors.danger,
    marginTop: Spacing.xs,
  },
  hint: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    lineHeight: 16,
  },
});
