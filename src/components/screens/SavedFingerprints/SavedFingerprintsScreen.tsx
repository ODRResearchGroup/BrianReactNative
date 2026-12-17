import React, { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  deleteSensorRecords,
  listAllFingerprints,
  listWalkSummaries,
} from '../../../services/database/db';
import type { SensorRecord, WalkSummary } from '../../../services/database/db';
import { recordToSaved } from '../../../sensorRecords';
import { COLORS } from '../../../consts';
import { useNotice } from '../../../hooks/useNotice';
import ComparisonScreen from '../Comparison/ComparisonScreen';
import NoticeBanner from './components/NoticeBanner';
import FingerprintEditView from './FingerprintEditView';
import HistoryList from './HistoryList';
import { EMPTY_FILTERS } from './consts';
import type { Filters, Route } from './types';
import WalkDetailView from './WalkDetailView';
import {
  buildWalkRows,
  filterUnfiled,
  groupFingerprintsByWalk,
  plural,
} from './utils';

export default function SavedFingerprintsScreen() {
  const [walks, setWalks] = useState<WalkSummary[]>([]);
  const [fingerprints, setFingerprints] = useState<SensorRecord[]>([]);
  const [route, setRoute] = useState<Route>({ name: 'history' });
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const { notify, notice } = useNotice();

  const loadHistory = useCallback(async () => {
    try {
      const [walkRows, fingerprintRows] = await Promise.all([
        listWalkSummaries(),
        listAllFingerprints(),
      ]);
      setWalks(walkRows);
      setFingerprints(fingerprintRows);
    } catch (error) {
      console.error('Error loading history:', error);
      notify('Could not load history', 'error');
    }
  }, [notify]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  const { byWalk, unfiled } = useMemo(
    () => groupFingerprintsByWalk(fingerprints),
    [fingerprints],
  );
  const walkRows = useMemo(
    () => buildWalkRows(walks, byWalk, filters),
    [walks, byWalk, filters],
  );
  const visibleUnfiled = useMemo(
    () => filterUnfiled(unfiled, filters),
    [unfiled, filters],
  );

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters(prev => ({ ...prev, [key]: value }));

  const toggleSelectMode = () => {
    setIsSelectMode(open => !open);
    setSelectedIds([]);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(k => k !== id) : [...prev, id],
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete fingerprints',
      `Delete ${plural(
        selectedIds.length,
        'fingerprint',
      )}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const count = selectedIds.length;
            try {
              await deleteSensorRecords(selectedIds);
              setSelectedIds([]);
              setIsSelectMode(false);
              await loadHistory();
              notify(`Deleted ${plural(count, 'fingerprint')}`);
            } catch (error) {
              console.warn('Delete failed', error);
              notify('Could not delete the fingerprints', 'error');
            }
          },
        },
      ],
    );
  };

  const renderContent = () => {
    if (showComparison) {
      const selectedItems = fingerprints
        .filter(r => selectedIds.includes(r.id))
        .map(r => ({ key: r.id, data: recordToSaved(r) }));
      return (
        <ComparisonScreen
          selectedItems={selectedItems}
          onBack={() => setShowComparison(false)}
        />
      );
    }

    if (route.name === 'walk') {
      const walk = walks.find(w => w.id === route.walkId);
      if (walk) {
        return (
          <WalkDetailView
            walk={walk}
            fingerprints={byWalk.get(walk.id) ?? []}
            onBack={() => setRoute({ name: 'history' })}
            onOpenFingerprint={recordId =>
              setRoute({ name: 'fingerprint', recordId, back: route })
            }
            onChanged={loadHistory}
            notify={notify}
          />
        );
      }
    }

    if (route.name === 'fingerprint') {
      const { recordId, back } = route;
      if (fingerprints.some(r => r.id === recordId)) {
        return (
          <FingerprintEditView
            recordId={recordId}
            onBack={() => setRoute(back)}
            onSaved={async () => {
              await loadHistory();
              notify('Fingerprint saved');
            }}
            notify={notify}
          />
        );
      }
    }

    return (
      <HistoryList
        walkRows={walkRows}
        unfiled={visibleUnfiled}
        unfiledTotal={unfiled.length}
        totalWalks={walks.length}
        totalFingerprints={fingerprints.length}
        filters={filters}
        onChange={setFilter}
        onClear={() => setFilters(EMPTY_FILTERS)}
        isSelectMode={isSelectMode}
        onToggleSelectMode={toggleSelectMode}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onOpenWalk={walkId => setRoute({ name: 'walk', walkId })}
        onOpenFingerprint={recordId =>
          setRoute({
            name: 'fingerprint',
            recordId,
            back: { name: 'history' },
          })
        }
        onAnalyse={() => setShowComparison(true)}
        onDelete={handleDelete}
      />
    );
  };

  return (
    <View style={styles.root}>
      {renderContent()}
      <NoticeBanner notice={notice} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
});
