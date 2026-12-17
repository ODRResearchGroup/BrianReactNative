import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SensorRecord } from '../../../services/database/db';
import { COLORS } from '../../../consts';
import EmptyState from './components/EmptyState';
import FilterPanel from './components/FilterPanel';
import FingerprintRow from './components/FingerprintRow';
import PillButton from './components/PillButton';
import SearchBar from './components/SearchBar';
import SectionHeader from './components/SectionHeader';
import SelectionFooter from './components/SelectionFooter';
import WalkCard from './components/WalkCard';
import type { Filters, WalkRow } from './types';
import { activeFilterCount, plural } from './utils';

export default function HistoryList({
  walkRows,
  unfiled,
  unfiledTotal,
  totalWalks,
  totalFingerprints,
  filters,
  onChange,
  onClear,
  isSelectMode,
  onToggleSelectMode,
  selectedIds,
  onToggleSelect,
  onOpenWalk,
  onOpenFingerprint,
  onAnalyse,
  onDelete,
}: {
  walkRows: WalkRow[];
  unfiled: SensorRecord[];
  unfiledTotal: number;
  totalWalks: number;
  totalFingerprints: number;
  filters: Filters;
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  onClear: () => void;
  isSelectMode: boolean;
  onToggleSelectMode: () => void;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onOpenWalk: (walkId: string) => void;
  onOpenFingerprint: (recordId: string) => void;
  onAnalyse: () => void;
  onDelete: () => void;
}) {
  const [showFilters, setShowFilters] = useState(false);
  const activeCount = activeFilterCount(filters);
  const filtersActive = activeCount > 0;
  const nothingRecorded = totalWalks === 0 && totalFingerprints === 0;
  const noMatches =
    filtersActive && walkRows.length === 0 && unfiled.length === 0;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          History
        </Text>
        <TouchableOpacity
          style={[styles.headerPill, isSelectMode && styles.headerPillOn]}
          onPress={onToggleSelectMode}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelectMode }}>
          <Text
            style={[
              styles.headerPillText,
              isSelectMode && styles.headerPillTextOn,
            ]}>
            {isSelectMode ? 'Cancel' : 'Select'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          isSelectMode && styles.contentWithFooter,
        ]}
        keyboardShouldPersistTaps="handled">
        <SearchBar
          value={filters.title}
          onChangeText={text => onChange('title', text)}
          filterCount={activeCount}
          panelOpen={showFilters}
          onTogglePanel={() => setShowFilters(open => !open)}
        />

        {showFilters && (
          <FilterPanel
            filters={filters}
            canClear={filtersActive}
            onChange={onChange}
            onClear={onClear}
          />
        )}

        {isSelectMode && (
          <Text style={styles.hint}>
            Select works on unfiled fingerprints. Open a walk to select its own
            fingerprints.
          </Text>
        )}

        {walkRows.length > 0 && (
          <SectionHeader title="Walks" count={walkRows.length} />
        )}
        {walkRows.map(({ walk, all, matching }) => (
          <WalkCard
            key={walk.id}
            walk={walk}
            fingerprintLabel={
              filtersActive
                ? `${matching.length} of ${plural(all.length, 'fingerprint')}`
                : plural(all.length, 'fingerprint')
            }
            dimmed={isSelectMode}
            onPress={isSelectMode ? undefined : () => onOpenWalk(walk.id)}
          />
        ))}

        {(unfiled.length > 0 || !filtersActive) && (
          <SectionHeader title="Unfiled fingerprints" count={unfiled.length} />
        )}
        {unfiled.map(record => (
          <FingerprintRow
            key={record.id}
            record={record}
            selectMode={isSelectMode}
            selected={selectedIds.includes(record.id)}
            onPress={() =>
              isSelectMode
                ? onToggleSelect(record.id)
                : onOpenFingerprint(record.id)
            }
          />
        ))}
        {!filtersActive && unfiledTotal === 0 && totalWalks > 0 && (
          <Text style={styles.hint}>Every fingerprint is on a walk.</Text>
        )}

        {nothingRecorded && (
          <EmptyState
            title="Nothing recorded yet"
            text="Start a smell walk or create a fingerprint to get started"
          />
        )}

        {noMatches && (
          <EmptyState
            title="No matches"
            text="Nothing fits these filters."
            action={<PillButton label="Clear filters" onPress={onClear} />}
          />
        )}
      </ScrollView>

      {isSelectMode && (
        <SelectionFooter
          selectedCount={selectedIds.length}
          onAnalyse={onAnalyse}
          onDelete={onDelete}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: '600', color: COLORS.ink },
  headerPill: {
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.dashed,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
  },
  headerPillOn: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  headerPillText: { fontSize: 14, fontWeight: '500', color: COLORS.ink },
  headerPillTextOn: { color: COLORS.white },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
    gap: 12,
  },
  contentWithFooter: { paddingBottom: 140 },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
});
