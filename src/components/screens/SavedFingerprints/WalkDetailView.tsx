import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  listSensorRecordsByWalkId,
  updateWalkName,
} from '../../../services/database/db';
import type { SensorRecord, WalkSummary } from '../../../services/database/db';
import {
  exportSmellWalkCsv,
  exportSmellWalkZip,
} from '../../../services/sync/exportService';
import { recordToSaved } from '../../../sensorRecords';
import { COLORS } from '../../../consts';
import type { NoticeTone } from '../../../hooks/useNotice';
import ComparisonScreen from '../Comparison/ComparisonScreen';
import DetailRow from './components/DetailRow';
import EditPencil from './components/EditPencil';
import FingerprintRow from './components/FingerprintRow';
import MapDrawerScreen from './components/MapDrawerScreen';
import PillButton from './components/PillButton';
import RenameWalkSheet from './components/RenameWalkSheet';
import SectionHeader from './components/SectionHeader';
import SelectionFooter from './components/SelectionFooter';
import TextAction from './components/TextAction';
import WalkHistoryMap from './components/WalkHistoryMap';
import type { LatLng } from './types';
import {
  plural,
  toggleId,
  walkDisplayName,
  walkDurationLabel,
  walkStatusLabel,
  walkTimeLabel,
  withValidCoordinate,
} from './utils';

export default function WalkDetailView({
  walk,
  fingerprints,
  onBack,
  onOpenFingerprint,
  onDeleteWalk,
  onDeleteFingerprints,
  onChanged,
  notify,
}: {
  walk: WalkSummary;
  fingerprints: SensorRecord[];
  onBack: () => void;
  onOpenFingerprint: (recordId: string) => void;
  onDeleteWalk: () => void;
  onDeleteFingerprints: (ids: string[]) => Promise<boolean>;
  onChanged: () => Promise<void>;
  notify: (message: string, tone?: NoticeTone) => void;
}) {
  const [samples, setSamples] = useState<SensorRecord[]>([]);
  const [renaming, setRenaming] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listSensorRecordsByWalkId(walk.id)
      .then(rows => {
        if (active) {
          setSamples(rows);
        }
      })
      .catch(error => console.warn('Failed to load walk trail', error));
    return () => {
      active = false;
    };
  }, [walk.id, walk.endedAt]);

  const trail = useMemo<LatLng[]>(
    () =>
      withValidCoordinate(samples).map(s => ({
        latitude: s.latitude,
        longitude: s.longitude,
      })),
    [samples],
  );

  const name = walkDisplayName(walk);
  const automaticName = walkDisplayName({ ...walk, name: null });
  const duration = walkDurationLabel(walk);
  const status = walkStatusLabel(walk);
  const deviceLabel =
    walk.deviceName ??
    (walk.deviceId !== 'unknown' ? walk.deviceId : 'Unknown');

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds(prev => toggleId(prev, id));
  }, []);

  const handleFingerprintPress = useCallback(
    (id: string) => {
      if (isSelectMode) {
        toggleSelected(id);
        return;
      }
      setFocusedId(null);
      onOpenFingerprint(id);
    },
    [isSelectMode, toggleSelected, onOpenFingerprint],
  );

  const handleMapMarkerPress = (record: SensorRecord) => {
    if (isSelectMode) {
      toggleSelected(record.id);
      return;
    }
    if (focusedId === record.id) {
      setFocusedId(null);
      onOpenFingerprint(record.id);
      return;
    }
    setFocusedId(record.id);
  };

  const handleSaveName = async (newName: string) => {
    await updateWalkName(walk.id, newName);
    await onChanged();
    setRenaming(false);
    notify(newName ? 'Walk renamed' : 'Using the automatic name');
  };

  const toggleSelectMode = () => {
    setIsSelectMode(open => !open);
    setSelectedIds([]);
  };

  const handleDeleteSelected = async () => {
    const deleted = await onDeleteFingerprints(selectedIds);
    if (deleted) {
      setSelectedIds([]);
      setIsSelectMode(false);
    }
  };

  const runExport = async (exportFn: (walkId: string) => Promise<string>) => {
    setExporting(true);
    try {
      await exportFn(walk.id);
    } catch (error) {
      console.warn('Export failed', error);
      notify('Export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExport = () => {
    Alert.alert('Export walk', 'Choose what to export.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Readings (CSV)', onPress: () => runExport(exportSmellWalkCsv) },
      {
        text: 'Everything (ZIP)',
        onPress: () => runExport(exportSmellWalkZip),
      },
    ]);
  };

  const startSelecting = useCallback((id: string) => {
    setFocusedId(null);
    setIsSelectMode(true);
    setSelectedIds([id]);
  }, []);

  const deleteFingerprint = useCallback(
    (id: string) => onDeleteFingerprints([id]),
    [onDeleteFingerprints],
  );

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

  return (
    <>
      <MapDrawerScreen
        title={name}
        onBack={onBack}
        titleAction={
          <EditPencil label="Rename walk" onPress={() => setRenaming(true)} />
        }
        map={
          <WalkHistoryMap
            trail={trail}
            fingerprints={fingerprints}
            focusedId={focusedId}
            onMarkerPress={handleMapMarkerPress}
            onMapPress={() => setFocusedId(null)}
          />
        }
        heading={
          isSelectMode
            ? `${selectedIds.length} selected`
            : plural(fingerprints.length, 'fingerprint')
        }
        subheading={[walkTimeLabel(walk), duration].filter(Boolean).join(' · ')}
        footer={
          isSelectMode ? (
            <SelectionFooter
              walkCount={0}
              fingerprintCount={selectedIds.length}
              onAnalyse={() => setShowComparison(true)}
              onDelete={handleDeleteSelected}
            />
          ) : undefined
        }>
        <View>
          {duration && <DetailRow label="Duration" value={duration} />}
          {status && <DetailRow label="Status" value={status} />}
          <DetailRow label="Device" value={deviceLabel} />
          <DetailRow label="Sensor samples" value={String(walk.sampleCount)} />
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Fingerprints"
            count={fingerprints.length}
            action={
              fingerprints.length > 0 ? (
                <TextAction
                  label={isSelectMode ? 'Cancel' : 'Select'}
                  accessibilityLabel={
                    isSelectMode ? 'Cancel selecting' : 'Select fingerprints'
                  }
                  onPress={toggleSelectMode}
                />
              ) : undefined
            }
          />

          {fingerprints.length === 0 && (
            <Text style={styles.emptyText}>
              No fingerprints were taken on this walk.
            </Text>
          )}

          {fingerprints.map(record => (
            <FingerprintRow
              key={record.id}
              record={record}
              selectMode={isSelectMode}
              selected={selectedIds.includes(record.id)}
              onPress={handleFingerprintPress}
              onLongPress={isSelectMode ? undefined : startSelecting}
              onDelete={isSelectMode ? undefined : deleteFingerprint}
            />
          ))}
        </View>

        <View style={styles.pillButtonContainer}>
          <PillButton
            label={exporting ? 'Exporting…' : 'Export walk'}
            onPress={handleExport}
            disabled={exporting}
            fullWidth
          />
          <PillButton
            label="Delete walk"
            onPress={onDeleteWalk}
            destructive
            fullWidth
          />
        </View>
      </MapDrawerScreen>

      <RenameWalkSheet
        visible={renaming}
        currentName={walk.name ?? null}
        automaticName={automaticName}
        onCancel={() => setRenaming(false)}
        onSave={handleSaveName}
      />
    </>
  );
}

const styles = StyleSheet.create({
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.muted,
    paddingVertical: 16,
  },
  section: { gap: 12 },
  pillButtonContainer: {
    display: 'flex',
    gap: 8,
  },
});
