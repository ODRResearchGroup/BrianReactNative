import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, Footprints } from 'lucide-react-native';
import type { WalkSummary } from '../../../../services/database/db';
import { COLORS, LONG_PRESS_MS } from '../../../../consts';
import { useRowPress } from '../../../../hooks/useRowPress';
import { CARD_RADIUS, SELECTED_CARD_STYLE } from '../consts';
import SelectCircle from './SelectCircle';
import SwipeToDelete from './SwipeToDelete';
import {
  plural,
  walkDisplayName,
  walkDurationLabel,
  walkStatusLabel,
  walkTimeLabel,
} from '../utils';

export default memo(function WalkCard({
  walk,
  fingerprintLabel,
  selectMode = false,
  selected = false,
  onPress,
  onLongPress,
  onDelete,
}: {
  walk: WalkSummary;
  fingerprintLabel: string;
  selectMode?: boolean;
  selected?: boolean;
  onPress: (walkId: string) => void;
  onLongPress?: (walkId: string) => void;
  onDelete?: (walkId: string) => void;
}) {
  const { id } = walk;
  const name = walkDisplayName(walk);
  const status = walkStatusLabel(walk);
  const duration = walkDurationLabel(walk);
  const meta = [walkTimeLabel(walk), duration].filter(Boolean).join(' · ');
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
        accessibilityLabel={selectMode ? `Walk ${name}` : `Open walk ${name}`}
        accessibilityState={{ selected: selectMode && selected }}
        accessibilityActions={[
          ...(canSwipe ? [{ name: 'delete', label: `Delete ${name}` }] : []),
          ...(canHold ? [{ name: 'select', label: 'Select' }] : []),
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'delete') {
            onDelete?.(id);
          } else if (nativeEvent.actionName === 'select') {
            onLongPress?.(id);
          }
        }}>
        <View style={styles.header}>
          {selectMode && <SelectCircle selected={selected} />}
          <View style={styles.iconBox}>
            <Footprints size={20} color={COLORS.green} />
          </View>
          <View style={styles.titleBox}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {meta}
            </Text>
          </View>
          {status && (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
          )}
          {!selectMode && <ChevronRight size={18} color={COLORS.muted} />}
        </View>

        <Text style={styles.stats}>
          {fingerprintLabel} · {plural(walk.sampleCount, 'sample')}
          {walk.deviceName ? ` · ${walk.deviceName}` : ''}
        </Text>
      </TouchableOpacity>
    </SwipeToDelete>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: CARD_RADIUS,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBox: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 16, fontWeight: '500', color: COLORS.ink },
  meta: { fontSize: 13, color: COLORS.muted },
  statusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: COLORS.amberTint,
  },
  statusText: { fontSize: 12, fontWeight: '500', color: COLORS.amber },
  stats: { fontSize: 13, color: COLORS.muted },
});
