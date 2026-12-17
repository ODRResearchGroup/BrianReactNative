import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, Footprints } from 'lucide-react-native';
import type { WalkSummary } from '../../../../services/database/db';
import { COLORS } from '../../../../consts';
import {
  plural,
  walkDisplayName,
  walkDurationLabel,
  walkStatusLabel,
  walkTimeLabel,
} from '../utils';

export default function WalkCard({
  walk,
  fingerprintLabel,
  onPress,
  dimmed = false,
}: {
  walk: WalkSummary;
  fingerprintLabel: string;
  onPress?: () => void;
  dimmed?: boolean;
}) {
  const name = walkDisplayName(walk);
  const status = walkStatusLabel(walk);
  const duration = walkDurationLabel(walk);
  const meta = [walkTimeLabel(walk), duration].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
      style={[styles.card, dimmed && styles.dimmed]}
      accessibilityRole="button"
      accessibilityLabel={`Open walk ${name}`}>
      <View style={styles.header}>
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
        {onPress && <ChevronRight size={18} color={COLORS.muted} />}
      </View>

      <Text style={styles.stats}>
        {fingerprintLabel} · {plural(walk.sampleCount, 'sample')}
        {walk.deviceName ? ` · ${walk.deviceName}` : ''}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  dimmed: { opacity: 0.45 },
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
