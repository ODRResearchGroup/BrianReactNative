import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  getSensorRecord,
  updateFingerprintAnnotations,
} from '../../../services/database/db';
import type { SensorRecord } from '../../../services/database/db';
import { recordToSaved } from '../../../sensorRecords';
import FingerprintDetailView from '../../common/FingerprintDetailView';
import { COLORS } from '../../../consts';
import type { NoticeTone } from '../../../hooks/useNotice';

export default function FingerprintEditView({
  recordId,
  onBack,
  onSaved,
  onDelete,
  notify,
}: {
  recordId: string;
  onBack: () => void;
  onSaved: () => Promise<void>;
  onDelete: () => void;
  notify: (message: string, tone?: NoticeTone) => void;
}) {
  const [record, setRecord] = useState<SensorRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [showNameError, setShowNameError] = useState(false);
  const [saving, setSaving] = useState(false);

  const applyRecord = useCallback((row: SensorRecord) => {
    setRecord(row);
    setTitle(row.title);
    setNote(row.description);
    setShowNameError(false);
  }, []);

  useEffect(() => {
    let active = true;
    getSensorRecord(recordId)
      .then(row => {
        if (!active) {
          return;
        }
        if (row) {
          applyRecord(row);
        } else {
          setLoadError('This fingerprint no longer exists.');
        }
      })
      .catch(error => {
        if (active) {
          setLoadError(String(error));
        }
      });
    return () => {
      active = false;
    };
  }, [recordId, applyRecord]);

  const saved = useMemo(
    () => (record ? recordToSaved(record) : null),
    [record],
  );

  const dirty =
    record !== null && (title !== record.title || note !== record.description);

  const handleSave = async () => {
    if (!record || saving) {
      return;
    }
    if (!title.trim()) {
      setShowNameError(true);
      return;
    }
    setSaving(true);
    try {
      await updateFingerprintAnnotations(record.id, {
        title: title.trim(),
        description: note.trim(),
      });
      const fresh = await getSensorRecord(record.id);
      if (fresh) {
        applyRecord(fresh);
      }
      setSaving(false);
      await onSaved();
    } catch (error) {
      console.warn('Save failed', error);
      notify('Could not save the fingerprint', 'error');
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (!dirty) {
      onBack();
      return;
    }
    Alert.alert(
      'Discard changes?',
      'Your edits to this fingerprint will be lost.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onBack },
      ],
    );
  };

  if (!record || !saved) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Back">
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          {loadError ? (
            <Text style={styles.errorText}>{loadError}</Text>
          ) : (
            <ActivityIndicator size="large" color={COLORS.green} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <FingerprintDetailView
      data={saved}
      onBack={handleBack}
      editor={{
        title,
        note,
        nameError: showNameError,
        dirty,
        saving,
        onTitleChange: value => {
          setTitle(value);
          setShowNameError(false);
        },
        onNoteChange: setNote,
        onSave: handleSave,
        onDelete,
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 8,
  },
  backButton: {
    minWidth: 72,
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  backText: { fontSize: 16, color: COLORS.ink },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.red,
    paddingHorizontal: 16,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
