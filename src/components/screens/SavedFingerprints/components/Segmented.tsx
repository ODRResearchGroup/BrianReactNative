import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../../../consts';

export default function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map(option => {
        const on = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.segment, on && styles.segmentOn]}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}>
            <Text style={[styles.segmentText, on && styles.segmentTextOn]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.dashed,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
  },
  segmentOn: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  segmentText: { fontSize: 14, fontWeight: '500', color: COLORS.ink },
  segmentTextOn: { color: COLORS.white },
});
