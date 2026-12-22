import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../theme';
import { PatchedLineChart } from './PatchedLineChart';

type Props = {
  data: { label: string; units: number }[];
};

const screenWidth = Dimensions.get('window').width;

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

const primaryRgb = hexToRgb(Colors.primary);

export function ConsumptionChart({ data }: Props) {
  if (data.length === 0 || data.every((d) => d.units === 0)) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>Not enough data for chart.</Text>
        <Text style={styles.placeholderSub}>Add readings across multiple days.</Text>
      </View>
    );
  }

  const chartData = {
    labels: data.map((d) => d.label),
    datasets: [{ data: data.map((d) => d.units) }],
  };

  return (
    <View style={styles.container}>
      <PatchedLineChart
        data={chartData}
        width={screenWidth - Spacing.lg * 2 - Spacing.lg * 2}
        height={180}
        chartConfig={{
          backgroundColor: Colors.surface,
          backgroundGradientFrom: Colors.surface,
          backgroundGradientTo: Colors.surface,
          decimalPlaces: 0,
          color: (opacity = 1) =>
            `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, ${opacity})`,
          labelColor: () => Colors.textSecondary,
          propsForDots: {
            r: '4',
            strokeWidth: '2',
            stroke: Colors.primary,
          },
          propsForBackgroundLines: {
            stroke: Colors.border,
            strokeDasharray: '',
          },
        }}
        bezier
        style={styles.chart}
        withInnerLines={true}
        withOuterLines={false}
        withShadow={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: Radius.md,
  },
  chart: {
    borderRadius: Radius.md,
    paddingRight: 0,
  },
  placeholder: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  placeholderSub: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});
