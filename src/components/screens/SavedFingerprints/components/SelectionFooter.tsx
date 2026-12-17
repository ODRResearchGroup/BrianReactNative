import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../../../consts';
import { selectionSummary } from '../utils';

export default function SelectionFooter({
  walkCount,
  fingerprintCount,
  onAnalyse,
  onDelete,
}: {
  walkCount: number;
  fingerprintCount: number;
  onAnalyse: () => void;
  onDelete: () => void;
}) {
  const analyseOff = walkCount > 0 || fingerprintCount < 2;
  const deleteOff = walkCount + fingerprintCount === 0;
  return (
    <View style={styles.footer}>
      <Text style={styles.caption}>
        {selectionSummary(walkCount, fingerprintCount)}
      </Text>
      <View style={styles.buttons}>
        <TouchableOpacity
          style={[styles.primaryButton, analyseOff && styles.buttonOff]}
          onPress={onAnalyse}
          disabled={analyseOff}
          accessibilityRole="button"
          accessibilityState={{ disabled: analyseOff }}>
          <Text
            style={[styles.primaryText, analyseOff && styles.buttonTextOff]}>
            Analyse
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dangerButton, deleteOff && styles.buttonOff]}
          onPress={onDelete}
          disabled={deleteOff}
          accessibilityRole="button"
          accessibilityState={{ disabled: deleteOff }}>
          <Text style={[styles.dangerText, deleteOff && styles.buttonTextOff]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  caption: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 10 },
  primaryButton: {
    flex: 1,
    height: 54,
    borderRadius: 999,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 16, fontWeight: '500', color: COLORS.white },
  dangerButton: {
    flex: 1,
    height: 54,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.red,
    backgroundColor: COLORS.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: { fontSize: 16, fontWeight: '500', color: COLORS.red },
  buttonOff: {
    backgroundColor: COLORS.disabledBg,
    borderColor: COLORS.disabledBg,
  },
  buttonTextOff: { color: COLORS.disabledText },
});
