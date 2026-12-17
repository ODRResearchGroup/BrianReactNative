import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { SensorRecord } from '../../../../services/database/db';
import RecordRadar from '../../../common/RecordRadar';
import { capturedLabel } from '../../../common/utils';
import { COLORS, LONG_PRESS_MS } from '../../../../consts';
import { useRowPress } from '../../../../hooks/useRowPress';
import { CARD_RADIUS, SELECTED_CARD_STYLE } from '../consts';
import SelectCircle from './SelectCircle';
import SwipeToDelete from './SwipeToDelete';

type Props = {
  record: SensorRecord;
  selectMode?: boolean;
  selected?: boolean;
  onPress: (recordId: string) => void;
  onLongPress?: (recordId: string) => void;
  onDelete?: (recordId: string) => void;
};

export default memo(function FingerprintRow({
  record,
  selectMode = false,
  selected = false,
  onPress,
  onLongPress,
  onDelete,
}: Props) {
  const { id } = record;
  const title = record.title || 'Untitled';
  const canSwipe = !selectMode && !!onDelete;
  const canHold = !selectMode && !!onLongPress;
  const press = useRowPress(
    () => onPress(id),
    () => onLongPress?.(id),
  );

  return (
    <SwipeToDelete onDelete={canSwipe ? () => onDelete?.(id) : undefined}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPressIn={press.onPressIn}
        onPress={press.onPress}
        onLongPress={canHold ? press.onLongPress : undefined}
        delayLongPress={LONG_PRESS_MS}
        style={[styles.card, selected && SELECTED_CARD_STYLE]}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${capturedLabel(record.recordedAt)}`}
        accessibilityState={{ selected: selectMode && selected }}
        accessibilityActions={[
          ...(canSwipe ? [{ name: 'delete', label: `Delete ${title}` }] : []),
          ...(canHold ? [{ name: 'select', label: 'Select' }] : []),
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'delete') {
            onDelete?.(id);
          } else if (nativeEvent.actionName === 'select') {
            onLongPress?.(id);
          }
        }}>
        <View style={styles.row}>
          {selectMode && <SelectCircle selected={selected} />}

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
    </SwipeToDelete>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: CARD_RADIUS,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 16, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 13, color: COLORS.muted },
  note: { fontSize: 14, color: COLORS.muted, marginTop: 2 },
});
