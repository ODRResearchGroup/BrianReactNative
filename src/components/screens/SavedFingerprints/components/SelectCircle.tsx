import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { COLORS } from '../../../../consts';

export default function SelectCircle({ selected }: { selected: boolean }) {
  return (
    <View
      style={[styles.circle, selected && styles.circleOn]}
      accessible={false}>
      {selected && <Check size={14} color={COLORS.white} />}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.wave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleOn: { backgroundColor: COLORS.green, borderColor: COLORS.green },
});
