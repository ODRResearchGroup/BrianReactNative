import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { zip } from 'react-native-zip-archive';
import Share from 'react-native-share';
import { DateTime } from 'luxon';
import { nearestStation } from '../indoor/stations';
import type { PositionSource } from '../indoor/positionSource';
import {
  listAnnotationsByWalkId,
  listAllSensorRecords,
  listCapturesByWalkId,
  listFingerprintsByWalkId,
  listCaptures,
  listSensorRecordsByWalkId,
} from '../database/db';

const EXPORT_DIR = `${RNFS.DownloadDirectoryPath}/SmellwalkExports`;

export type ExportManifest = {
  exportedAt: string;
  appVersion: string;
  schema: 'smellwalk_export_v1';
  counts: {
    sensorRecords: number;
    captures: number;
  };
  relationships: Array<{ sensorRecordId: string; captureIds: string[] }>;
};

export async function exportAllData(): Promise<void> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const stagingDir = `${EXPORT_DIR}/export_${timestamp}`;

  await RNFS.mkdir(stagingDir);

  const [sensorRecords, captures] = await Promise.all([
    listAllSensorRecords(10000),
    listCaptures(10000),
  ]);

  const manifest: ExportManifest = {
    exportedAt: formatLocalTimestamp(Date.now()),
    appVersion: '1.0.0',
    schema: 'smellwalk_export_v1',
    counts: { sensorRecords: sensorRecords.length, captures: captures.length },
    relationships: sensorRecords.map(sr => ({
      sensorRecordId: sr.id,
      captureIds: captures
        .filter(c => c.sensorRecordId === sr.id)
        .map(c => c.id),
    })),
  };

  await Promise.all([
    RNFS.writeFile(
      `${stagingDir}/manifest.json`,
      JSON.stringify(manifest, null, 2),
      'utf8',
    ),
    RNFS.writeFile(
      `${stagingDir}/sensor_records.json`,
      JSON.stringify(formatExportTimestampFields(sensorRecords), null, 2),
      'utf8',
    ),
    RNFS.writeFile(
      `${stagingDir}/captures.json`,
      JSON.stringify(formatExportTimestampFields(captures), null, 2),
      'utf8',
    ),
  ]);

  const mediaDir = `${stagingDir}/media`;
  await RNFS.mkdir(mediaDir);

  await Promise.all(
    captures
      .filter(c => c.localPath)
      .map(async c => {
        const src = c.localPath!.replace(/^file:\/\//, '');
        const ext = c.type === 'audio' ? 'm4a' : 'jpg';
        const dest = `${mediaDir}/${c.id}.${ext}`;
        const exists = await RNFS.exists(src);
        if (exists) {
          await RNFS.copyFile(src, dest);
        }
      }),
  );

  const zipPath = `${EXPORT_DIR}/smellwalk_${timestamp}.zip`;
  await zip(stagingDir, zipPath);

  await RNFS.unlink(stagingDir).catch(() => {});

  await Share.open({
    title: 'Export Smellwalk Data',
    url: `file://${zipPath}`,
    type: 'application/zip',
    saveToFiles: true,
    failOnCancel: false,
  });
}

function environmentForSource(source: string): string {
  return source === 'beacons'
    ? 'indoor'
    : source === 'gps'
    ? 'outdoor'
    : 'unknown';
}

type PlaceInput = {
  positionSource?: string | null;
  posXM?: number | null;
  posYM?: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

function stationColumns(record: PlaceInput): (string | number | null)[] {
  const match = nearestStation({
    positionSource: (record.positionSource ?? 'none') as PositionSource,
    latitude: record.latitude ?? null,
    longitude: record.longitude ?? null,
  });
  const inRange = match.inRange && match.station !== null;
  return [
    inRange ? match.station!.id : null,
    inRange ? match.station!.plantedSmell : null,
    match.distanceM !== null ? Math.round(match.distanceM * 100) / 100 : null,
  ];
}

function csvValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatLocalTimestamp(timestampMs: number): string {
  const timestamp = DateTime.fromMillis(timestampMs).toISO();
  if (timestamp === null) {
    throw new Error(`Invalid timestamp: ${timestampMs}`);
  }
  return timestamp;
}

const EXPORT_TIMESTAMP_FIELDS = new Set([
  'recordedAt',
  'capturedAt',
  'savedAt',
  'startedAt',
  'resumedAt',
  'endedAt',
  'syncedAt',
  'influxSyncedAt',
  'createdAt',
  'exportedAt',
  'timestamp',
]);

function formatExportTimestampFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(formatExportTimestampFields);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, fieldValue]) => {
      if (
        EXPORT_TIMESTAMP_FIELDS.has(key) &&
        typeof fieldValue === 'number' &&
        Number.isFinite(fieldValue)
      ) {
        return [key, formatLocalTimestamp(fieldValue)];
      }
      return [key, formatExportTimestampFields(fieldValue)];
    }),
  );
}

async function writeSmellWalkCsvFile(walkId: string): Promise<{
  fileName: string;
  csvPath: string;
}> {
  const records = await listSensorRecordsByWalkId(walkId);
  const headers = [
    'walk_id',
    'recorded_at',
    'latitude',
    'longitude',
    'accuracy_m',
    'position_source',
    'environment',
    'pos_x_m',
    'pos_y_m',
    'beacon_rssi_json',
    'ch4',
    'nh3',
    'hcho',
    'voc',
    'odour',
    'h2s',
    'etoh',
    'no2',
    'co',
    'smoke',
    'h2',
    'temperature',
    'pressure',
    'humidity',
    'altitude',
    'bme680_gas_resistance',
    'nearest_station_id',
    'nearest_station_planted_smell',
    'station_distance_m',
  ];
  const lines = [
    headers.join(','),
    ...records.map(record =>
      [
        walkId,
        formatLocalTimestamp(record.recordedAt),
        record.latitude,
        record.longitude,
        record.accuracyM,
        record.positionSource ?? null,
        environmentForSource(record.positionSource ?? 'none'),
        record.posXM ?? null,
        record.posYM ?? null,
        record.beaconRssiJson ?? null,
        record.ch4,
        record.nh3,
        record.hcho,
        record.voc,
        record.odour,
        record.h2s,
        record.etoh,
        record.no2,
        record.co,
        record.smoke,
        record.h2,
        record.temperature,
        record.pressure,
        record.humidity,
        record.altitude,
        record.bme680GasResistance,
        ...stationColumns(record),
      ]
        .map(csvValue)
        .join(','),
    ),
  ];
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `smellwalk_${walkId}_${timestamp}.csv`;
  const csvPath = `${EXPORT_DIR}/${fileName}`;

  await RNFS.mkdir(EXPORT_DIR);
  await RNFS.writeFile(csvPath, `\ufeff${lines.join('\n')}\n`, 'utf8');

  return { fileName, csvPath };
}

export async function exportSmellWalkCsv(walkId: string): Promise<string> {
  const { fileName, csvPath } = await writeSmellWalkCsvFile(walkId);

  if (Platform.OS === 'android') {
    return ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
      { name: fileName, parentFolder: 'SmellWalk', mimeType: 'text/csv' },
      'Download',
      csvPath,
    );
  }

  await Share.open({
    title: 'Save Smell Walk CSV',
    url: `file://${csvPath}`,
    type: 'text/csv',
    saveToFiles: true,
    failOnCancel: false,
  });
  return csvPath;
}

export async function exportSmellWalkZip(walkId: string): Promise<string> {
  const stagingDir = `${EXPORT_DIR}/${walkId}`;
  const mediaDir = `${stagingDir}/media`;
  const { csvPath } = await writeSmellWalkCsvFile(walkId);
  const csvContents = await RNFS.readFile(csvPath, 'utf8');
  const [samples, fingerprints, captures, annotations] = await Promise.all([
    listSensorRecordsByWalkId(walkId),
    listFingerprintsByWalkId(walkId),
    listCapturesByWalkId(walkId),
    listAnnotationsByWalkId(walkId),
  ]);

  await RNFS.mkdir(stagingDir);
  await RNFS.mkdir(mediaDir);

  await Promise.all([
    RNFS.writeFile(`${stagingDir}/samples.csv`, csvContents, 'utf8'),
    RNFS.writeFile(
      `${stagingDir}/walk_samples.json`,
      JSON.stringify(formatExportTimestampFields(samples), null, 2),
      'utf8',
    ),
    RNFS.writeFile(
      `${stagingDir}/fingerprints.json`,
      JSON.stringify(formatExportTimestampFields(fingerprints), null, 2),
      'utf8',
    ),
    RNFS.writeFile(
      `${stagingDir}/captures.json`,
      JSON.stringify(formatExportTimestampFields(captures), null, 2),
      'utf8',
    ),
    RNFS.writeFile(
      `${stagingDir}/annotations.json`,
      JSON.stringify(formatExportTimestampFields(annotations), null, 2),
      'utf8',
    ),
  ]);

  await Promise.all(
    captures
      .filter(c => c.localPath)
      .map(async capture => {
        const source = capture.localPath!.replace(/^file:\/\//, '');
        const extension = capture.type === 'audio' ? 'm4a' : 'jpg';
        const destination = `${mediaDir}/${capture.type}_${capture.id}.${extension}`;
        if (await RNFS.exists(source)) {
          await RNFS.copyFile(source, destination);
        }
      }),
  );

  const zipPath = `${EXPORT_DIR}/${walkId}.zip`;
  await zip(stagingDir, zipPath);
  await RNFS.unlink(stagingDir).catch(() => {});

  if (Platform.OS === 'android') {
    ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
      {
        name: `${walkId}.zip`,
        parentFolder: 'SmellWalk',
        mimeType: 'application/zip',
      },
      'Download',
      zipPath,
    );

    return zipPath;
  }

  await Share.open({
    title: 'Save Smell Walk Export',
    url: `file://${zipPath}`,
    type: 'application/zip',
    saveToFiles: true,
    failOnCancel: false,
  });
  return zipPath;
}

export async function exportFingerprintsJson(
  fingerprints: unknown[],
): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `fingerprints_${timestamp}.json`;
  const jsonPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;

  await RNFS.writeFile(
    jsonPath,
    JSON.stringify(formatExportTimestampFields(fingerprints), null, 2),
    'utf8',
  );

  if (Platform.OS === 'android') {
    return ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
      {
        name: fileName,
        parentFolder: 'SmellWalk',
        mimeType: 'application/json',
      },
      'Download',
      jsonPath,
    );
  }

  await Share.open({
    title: 'Save fingerprints',
    url: `file://${jsonPath}`,
    type: 'application/json',
    saveToFiles: true,
    failOnCancel: false,
  });
  return jsonPath;
}
