import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  listAllFingerprints,
  listWalkSummaries,
} from '../../../services/database/db';
import {
  deleteFingerprints,
  deleteWalk,
} from '../../../services/database/recordDeletion';
import type { SensorRecord, WalkSummary } from '../../../services/database/db';
import { recordToSaved } from '../../../sensorRecords';
import { COLORS } from '../../../consts';
import { useNotice } from '../../../hooks/useNotice';
import ComparisonScreen from '../Comparison/ComparisonScreen';
import NoticeBanner from './components/NoticeBanner';
import { confirmDestructive } from './confirmDestructive';
import FingerprintEditView from './FingerprintEditView';
import HistoryList from './HistoryList';
import { EMPTY_FILTERS } from './consts';
import type { Filters, Route } from './types';
import WalkDetailView from './WalkDetailView';
import {
  buildWalkRows,
  countLabel,
  deleteSelectionMessage,
  filterUnfiled,
  groupFingerprintsByWalk,
  plural,
  toggleId,
  walkDisplayName,
} from './utils';

export default function SavedFingerprintsScreen() {
  const [walks, setWalks] = useState<WalkSummary[]>([]);
  const [fingerprints, setFingerprints] = useState<SensorRecord[]>([]);
  const [route, setRoute] = useState<Route>({ name: 'history' });
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedWalkIds, setSelectedWalkIds] = useState<string[]>([]);
  const [selectedFingerprintIds, setSelectedFingerprintIds] = useState<
    string[]
  >([]);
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

  const shownSelectedWalkIds = useMemo(() => {
    const shown = new Set(walkRows.map(row => row.walk.id));
    return selectedWalkIds.filter(id => shown.has(id));
  }, [selectedWalkIds, walkRows]);

  const shownSelectedFingerprintIds = useMemo(() => {
    const shown = new Set(visibleUnfiled.map(record => record.id));
    return selectedFingerprintIds.filter(id => shown.has(id));
  }, [selectedFingerprintIds, visibleUnfiled]);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters(prev => ({ ...prev, [key]: value }));

  const clearSelection = useCallback(() => {
    setSelectedWalkIds([]);
    setSelectedFingerprintIds([]);
  }, []);

  const toggleSelectMode = useCallback(() => {
    setIsSelectMode(open => !open);
    clearSelection();
  }, [clearSelection]);

  const toggleWalk = useCallback((walkId: string) => {
    setSelectedWalkIds(prev => toggleId(prev, walkId));
  }, []);

  const toggleFingerprint = useCallback((recordId: string) => {
    setSelectedFingerprintIds(prev => toggleId(prev, recordId));
  }, []);

  const startSelectingWalk = useCallback((walkId: string) => {
    setIsSelectMode(true);
    setSelectedWalkIds([walkId]);
    setSelectedFingerprintIds([]);
  }, []);

  const startSelectingFingerprint = useCallback((recordId: string) => {
    setIsSelectMode(true);
    setSelectedWalkIds([]);
    setSelectedFingerprintIds([recordId]);
  }, []);

  const openWalk = useCallback((walkId: string) => {
    setRoute({ name: 'walk', walkId });
  }, []);

  const openFingerprint = useCallback((recordId: string) => {
    setRoute({ name: 'fingerprint', recordId, back: { name: 'history' } });
  }, []);

  const openWalkFingerprint = useCallback(
    (recordId: string) => {
      setRoute({ name: 'fingerprint', recordId, back: route });
    },
    [route],
  );

  const deleteFingerprintsWithConfirm = useCallback(
    async (ids: string[]): Promise<boolean> => {
      if (ids.length === 0) {
        return false;
      }
      const confirmed = await confirmDestructive(
        'Delete fingerprints',
        `Delete ${plural(ids.length, 'fingerprint')}? This cannot be undone.`,
      );
      if (!confirmed) {
        return false;
      }
      try {
        await deleteFingerprints(ids);
        await loadHistory();
        notify(`Deleted ${plural(ids.length, 'fingerprint')}`);
        return true;
      } catch (error) {
        console.warn('Delete failed', error);
        notify('Could not delete the fingerprints', 'error');
        return false;
      }
    },
    [loadHistory, notify],
  );

  const deleteWalkWithConfirm = useCallback(
    async (walk: WalkSummary): Promise<boolean> => {
      if (walk.status === 'active') {
        notify('Stop the walk before deleting it', 'error');
        return false;
      }
      const count = byWalk.get(walk.id)?.length ?? 0;
      const confirmed = await confirmDestructive(
        `Delete ${walkDisplayName(walk)}?`,
        `This deletes the walk with its ${plural(
          count,
          'fingerprint',
        )}, all sensor samples, photos and audio. This cannot be undone.`,
      );
      if (!confirmed) {
        return false;
      }
      try {
        await deleteWalk(walk.id);
        setRoute({ name: 'history' });
        await loadHistory();
        notify('Walk deleted');
        return true;
      } catch (error) {
        console.warn('Walk delete failed', error);
        notify('Could not delete the walk', 'error');
        return false;
      }
    },
    [byWalk, loadHistory, notify],
  );

  const deleteWalkById = useCallback(
    (walkId: string) => {
      const walk = walks.find(w => w.id === walkId);
      if (walk) {
        deleteWalkWithConfirm(walk);
      }
    },
    [walks, deleteWalkWithConfirm],
  );

  const deleteFingerprintById = useCallback(
    (recordId: string) => {
      deleteFingerprintsWithConfirm([recordId]);
    },
    [deleteFingerprintsWithConfirm],
  );

  const deleteSelected = async () => {
    const selectedWalks = walks.filter(w =>
      shownSelectedWalkIds.includes(w.id),
    );
    const unfiledCount = shownSelectedFingerprintIds.length;
    if (selectedWalks.length === 0 && unfiledCount === 0) {
      return;
    }
    if (selectedWalks.some(w => w.status === 'active')) {
      notify('Stop the walk before deleting it', 'error');
      return;
    }
    const walkFingerprintCount = selectedWalks.reduce(
      (total, walk) => total + (byWalk.get(walk.id)?.length ?? 0),
      0,
    );
    const label = countLabel(selectedWalks.length, unfiledCount);
    const confirmed = await confirmDestructive(
      `Delete ${label}?`,
      deleteSelectionMessage(
        selectedWalks.length,
        walkFingerprintCount,
        unfiledCount,
      ),
    );
    if (!confirmed) {
      return;
    }
    try {
      if (unfiledCount > 0) {
        await deleteFingerprints(shownSelectedFingerprintIds);
      }
      for (const walk of selectedWalks) {
        await deleteWalk(walk.id);
      }
      notify(`Deleted ${label}`);
    } catch (error) {
      console.warn('Delete failed', error);
      notify('Could not delete everything selected', 'error');
    } finally {
      await loadHistory();
      clearSelection();
      setIsSelectMode(false);
    }
  };

  const renderContent = () => {
    if (showComparison) {
      const selectedItems = fingerprints
        .filter(r => shownSelectedFingerprintIds.includes(r.id))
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
            onOpenFingerprint={openWalkFingerprint}
            onDeleteWalk={() => deleteWalkWithConfirm(walk)}
            onDeleteFingerprints={deleteFingerprintsWithConfirm}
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
            onDelete={async () => {
              if (await deleteFingerprintsWithConfirm([recordId])) {
                setRoute(back);
              }
            }}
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
        selectedWalkIds={shownSelectedWalkIds}
        selectedFingerprintIds={shownSelectedFingerprintIds}
        onToggleWalk={toggleWalk}
        onToggleFingerprint={toggleFingerprint}
        onStartSelectWalk={startSelectingWalk}
        onStartSelectFingerprint={startSelectingFingerprint}
        onOpenWalk={openWalk}
        onOpenFingerprint={openFingerprint}
        onAnalyse={() => setShowComparison(true)}
        onDelete={deleteSelected}
        onDeleteWalk={deleteWalkById}
        onDeleteFingerprint={deleteFingerprintById}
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
