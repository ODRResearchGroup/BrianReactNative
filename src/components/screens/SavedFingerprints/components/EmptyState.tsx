import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../../consts';

export default function EmptyState({
  title,
  text,
  action,
}: {
  title?: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      {title && <Text style={styles.title}>{title}</Text>}
      <Text style={styles.text}>{text}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8, paddingVertical: 48 },
  title: { fontSize: 16, fontWeight: '500', color: COLORS.ink },
  text: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.muted,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
