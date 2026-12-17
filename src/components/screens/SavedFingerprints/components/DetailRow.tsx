import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../../consts';

export default function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    minHeight: 52,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  label: { fontSize: 15, color: COLORS.muted },
  value: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.ink,
    textAlign: 'right',
  },
});
