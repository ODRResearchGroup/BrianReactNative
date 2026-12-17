import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../../consts';

export default function SectionHeader({
  title,
  count,
  action,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {count !== undefined && <Text style={styles.count}>{count}</Text>}
      <View style={styles.spacer} />
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '600', color: COLORS.ink },
  count: { fontSize: 14, color: COLORS.muted },
  spacer: { flex: 1 },
});
