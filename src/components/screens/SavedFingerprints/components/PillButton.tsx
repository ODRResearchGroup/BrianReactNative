import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../../../../consts';

export default function PillButton({
  label,
  onPress,
  disabled = false,
  fullWidth = false,
  destructive = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  destructive?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.pill,
        destructive && styles.pillDestructive,
        fullWidth && styles.pillFull,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <Text style={[styles.text, destructive && styles.textDestructive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.green,
    backgroundColor: COLORS.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillDestructive: {
    borderColor: COLORS.red,
    backgroundColor: COLORS.redTint,
  },
  pillFull: { alignSelf: 'stretch' },
  text: { fontSize: 15, fontWeight: '500', color: COLORS.green },
  textDestructive: { color: COLORS.red },
  disabled: { opacity: 0.5 },
});
