import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import type { SensorRecord } from '../../../../services/database/db';
import RecordRadar from '../../../common/RecordRadar';
import { capturedLabel } from '../../../common/utils';
import { COLORS } from '../../../../consts';

type Props = {
  record: SensorRecord;
  variant?: 'card' | 'plain';
  selectMode?: boolean;
  selected?: boolean;
  onPress: () => void;
};

export default function FingerprintRow({
  record,
  variant = 'card',
  selectMode = false,
  selected = false,
  onPress,
}: Props) {
  const title = record.title || 'Untitled';
  const plain = variant === 'plain';

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        plain ? styles.plain : styles.card,
        selected && (plain ? styles.plainSelected : styles.cardSelected),
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${capturedLabel(record.recordedAt)}`}
      accessibilityState={{ selected: selectMode && selected }}>
      <View style={styles.row}>
        {selectMode && (
          <View
            style={[styles.check, selected && styles.checkOn]}
            accessible={false}>
            {selected && <Check size={14} color={COLORS.white} />}
          </View>
        )}

        <RecordRadar record={record} size={44} />

        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.sub}>{capturedLabel(record.recordedAt)}</Text>
          {!!record.description && (
            <Text style={styles.note} numberOfLines={1}>
              {record.description}
            </Text>
          )}
        </View>

        {!selectMode && (
          <View accessible={false}>
            <ChevronRight size={18} color={COLORS.muted} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardSelected: {
    borderColor: COLORS.green,
    backgroundColor: COLORS.greenTint,
  },
  plain: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  plainSelected: {
    backgroundColor: COLORS.greenTint,
    borderRadius: 16,
    paddingHorizontal: 12,
    marginHorizontal: -12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.wave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  text: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 16, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 13, color: COLORS.muted },
  note: { fontSize: 14, color: COLORS.muted, marginTop: 2 },
});
