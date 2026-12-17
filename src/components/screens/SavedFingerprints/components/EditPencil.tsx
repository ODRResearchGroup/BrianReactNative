import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { COLORS } from '../../../../consts';

export default function EditPencil({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={10}
      style={styles.pencil}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <Pencil size={16} color={COLORS.green} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pencil: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
