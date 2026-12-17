import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  deleteSensorRecords,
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
  onChanged,
  notify,
}: {
  walk: WalkSummary;
  fingerprints: SensorRecord[];
  onBack: () => void;
  onOpenFingerprint: (recordId: string) => void;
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

  const toggleSelected = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(k => k !== id) : [...prev, id],
    );
  };

  const handleFingerprintPress = (id: string) => {
    if (isSelectMode) {
      toggleSelected(id);
      return;
    }
    setFocusedId(null);
    onOpenFingerprint(id);
  };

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
              await onChanged();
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
        heading={plural(fingerprints.length, 'fingerprint')}
        subheading={[walkTimeLabel(walk), duration].filter(Boolean).join(' · ')}
        footer={
          isSelectMode ? (
            <SelectionFooter
              selectedCount={selectedIds.length}
              onAnalyse={() => setShowComparison(true)}
              onDelete={handleDelete}
            />
          ) : undefined
        }>
        <View>
          {duration && <DetailRow label="Duration" value={duration} />}
          {status && <DetailRow label="Status" value={status} />}
          <DetailRow label="Device" value={deviceLabel} />
          <DetailRow label="Sensor samples" value={String(walk.sampleCount)} />
        </View>

        <View>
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
              variant="plain"
              record={record}
              selectMode={isSelectMode}
              selected={selectedIds.includes(record.id)}
              onPress={() => handleFingerprintPress(record.id)}
            />
          ))}
        </View>

        <PillButton
          label={exporting ? 'Exporting…' : 'Export walk'}
          onPress={handleExport}
          disabled={exporting}
          fullWidth
        />
        {/* TODO: walk delete. It must remove the walk's sensor samples, fingerprints, captures, annotations, media folder and walks row together. */}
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
});
