import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  SafeAreaView,
} from 'react-native';
import { MapView, Camera, ShapeSource, CircleLayer } from '@rnmapbox/maps';
import { ChevronRight, ChevronUp } from 'lucide-react-native';
import SensorReadingsPanel from './SensorReadingsPanel';
import type { SavedFingerprintData } from '../../types/fingerprintTypes';
import CustomRadarChart, { gasSeries } from './CustomRadarChart';
import {
  COLORS,
  LOCATION_POINT_STYLE,
  MAP_STYLE_URL,
  NAME_MAX_LENGTH,
  NOTE_MAX_LENGTH,
} from '../../consts';
import { capturedLabel } from './utils';

export type FingerprintEditor = {
  title: string;
  note: string;
  nameError: boolean;
  dirty: boolean;
  saving: boolean;
  onTitleChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSave: () => void;
  onDelete?: () => void;
};

export default function FingerprintDetailView({
  data,
  onBack,
  editor,
}: {
  data: SavedFingerprintData;
  onBack: () => void;
  editor?: FingerprintEditor;
}) {
  const [showChart, setShowChart] = useState(false);

  const savedTitle = data.fingerprintTitle?.title?.trim() || '';
  const savedDescription = data.humanDescription?.description?.trim() || '';
  const title = editor ? editor.title.trim() : savedTitle;
  const description = editor ? editor.note.trim() : savedDescription;

  const readings = useMemo(
    () =>
      (data.fingerprint?.olfactoryData?.readings ?? {}) as Record<
        string,
        number
      >,
    [data.fingerprint?.olfactoryData?.readings],
  );

  const radar = useMemo(
    () => gasSeries('detail', title || 'Fingerprint', readings),
    [readings, title],
  );

  const saveDisabled = !editor || !editor.dirty || editor.saving;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={editor ? 'Cancel editing' : 'Back'}>
          <Text style={styles.backText}>{editor ? 'Cancel' : 'Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} accessibilityRole="header">
          Fingerprint
        </Text>
        {editor ? (
          <TouchableOpacity
            onPress={editor.onSave}
            disabled={saveDisabled}
            style={[styles.headerButton, styles.headerButtonEnd]}
            accessibilityRole="button"
            accessibilityLabel="Save changes">
            <Text style={[styles.saveText, saveDisabled && styles.muted]}>
              {editor.saving ? 'Saving…' : 'Save'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerButton} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <View style={styles.radarBox}>
              <CustomRadarChart variant="compact" size={56} data={radar} />
            </View>
            <View style={styles.summaryText}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {title || 'Untitled'}
              </Text>
              <Text style={styles.summarySub}>
                {capturedLabel(new Date(data.timestamp).getTime())}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.fullDataButton}
              onPress={() => setShowChart(open => !open)}
              accessibilityRole="button"
              accessibilityLabel={
                showChart ? 'Hide full chart' : 'View full chart'
              }>
              <Text style={styles.fullDataText}>
                {showChart ? 'Hide' : 'Full data'}
              </Text>
              {showChart ? (
                <ChevronUp size={16} color={COLORS.green} />
              ) : (
                <ChevronRight size={16} color={COLORS.green} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {showChart && (
          <SensorReadingsPanel
            readings={readings}
            title={title || 'Fingerprint'}
          />
        )}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Name</Text>
          {editor ? (
            <>
              <TextInput
                style={[styles.input, editor.nameError && styles.inputError]}
                value={editor.title}
                onChangeText={editor.onTitleChange}
                placeholder="Name this fingerprint"
                placeholderTextColor={COLORS.muted}
                maxLength={NAME_MAX_LENGTH}
                accessibilityLabel="Fingerprint name"
              />
              {editor.nameError && (
                <Text style={styles.errorText}>A name is required</Text>
              )}
            </>
          ) : (
            <View style={styles.valueBox}>
              <Text style={[styles.valueText, !title && styles.placeholder]}>
                {title || 'No name'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Note</Text>
          {editor ? (
            <TextInput
              style={[styles.input, styles.noteInput]}
              value={editor.note}
              onChangeText={editor.onNoteChange}
              placeholder="What did you smell?"
              placeholderTextColor={COLORS.muted}
              multiline
              textAlignVertical="top"
              maxLength={NOTE_MAX_LENGTH}
              accessibilityLabel="Fingerprint note"
            />
          ) : (
            <View style={[styles.valueBox, styles.noteBox]}>
              <Text
                style={[
                  styles.valueText,
                  styles.noteText,
                  !description && styles.placeholder,
                ]}>
                {description || 'No note'}
              </Text>
            </View>
          )}
        </View>

        {data.photoPath && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Photo</Text>
            <Image
              source={{ uri: `file://${data.photoPath}` }}
              style={styles.photo}
              resizeMode="cover"
              accessibilityLabel="Attached photo"
            />
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Location</Text>
          {data.location ? (
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                styleURL={MAP_STYLE_URL}
                attributionEnabled={false}
                logoEnabled={false}
                scrollEnabled={false}
                zoomEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}>
                <Camera
                  centerCoordinate={[
                    data.location.longitude,
                    data.location.latitude,
                  ]}
                  zoomLevel={14}
                />
                <ShapeSource
                  id="fingerprint-location"
                  shape={{
                    type: 'FeatureCollection',
                    features: [
                      {
                        type: 'Feature',
                        geometry: {
                          type: 'Point',
                          coordinates: [
                            data.location.longitude,
                            data.location.latitude,
                          ],
                        },
                        properties: {},
                      },
                    ],
                  }}>
                  <CircleLayer
                    id="location-point"
                    style={LOCATION_POINT_STYLE}
                  />
                </ShapeSource>
              </MapView>
            </View>
          ) : (
            <View style={[styles.mapContainer, styles.noLocation]}>
              <Text style={styles.placeholder}>No location data</Text>
            </View>
          )}
        </View>
        {editor?.onDelete && (
          <TouchableOpacity
            onPress={editor.onDelete}
            style={styles.deleteButton}
            accessibilityRole="button"
            accessibilityLabel="Delete fingerprint">
            <Text style={styles.deleteText}>Delete fingerprint</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  deleteButton: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.red,
    backgroundColor: COLORS.redTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  deleteText: { fontSize: 16, fontWeight: '500', color: COLORS.red },
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 8,
    backgroundColor: COLORS.bg,
  },
  headerButton: {
    minWidth: 72,
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  headerButtonEnd: { alignItems: 'flex-end' },
  headerTitle: { fontSize: 17, fontWeight: '500', color: COLORS.ink },
  backText: { fontSize: 16, color: COLORS.ink },
  saveText: { fontSize: 16, fontWeight: '600', color: COLORS.green },
  muted: { opacity: 0.4 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardLabel: { fontSize: 15, fontWeight: '500', color: COLORS.ink },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  radarBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: { flex: 1, minWidth: 0 },
  summaryTitle: { fontSize: 16, fontWeight: '500', color: COLORS.ink },
  summarySub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  fullDataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingLeft: 8,
  },
  fullDataText: { fontSize: 14, fontWeight: '500', color: COLORS.green },
  valueBox: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  noteBox: {
    minHeight: 76,
    paddingVertical: 12,
    justifyContent: 'flex-start',
  },
  valueText: { fontSize: 17, color: COLORS.ink },
  noteText: { fontSize: 16, lineHeight: 22 },
  placeholder: { color: COLORS.muted, fontSize: 14 },
  input: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    fontSize: 17,
    color: COLORS.ink,
  },
  inputError: { borderColor: COLORS.red },
  noteInput: {
    minHeight: 110,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  errorText: { fontSize: 13, fontWeight: '500', color: COLORS.red },
  photo: { width: '100%', height: 220, borderRadius: 16 },
  mapContainer: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.bg,
  },
  map: { flex: 1 },
  noLocation: { justifyContent: 'center', alignItems: 'center' },
});
