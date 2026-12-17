import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../../consts';

export default function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500', color: COLORS.muted },
});
