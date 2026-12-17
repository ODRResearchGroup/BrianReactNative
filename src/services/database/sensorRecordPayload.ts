import type { SensorRecord } from './db';
import { DELTA_FIELD, RECORD_FIELD } from '../../sensorRecords';
import { GasSensorKey, SENSOR_DEFINITIONS } from '../../sensors';

export type SensorRecordUploadContext = {
  deviceName?: string | null;
  environment?: string | null;
};

export type SensorRecordPayload = {
  id: string;
  recordType: 'walk_sample' | 'fingerprint';
  walkId: string | null;
  title: string;
  description: string;
  deviceName: string | null;
  environment: string | null;
  recordedAt: number;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  positionSource: string | null;
  posXM: number | null;
  posYM: number | null;
  beaconRssi: Record<string, number> | null;
  readings: Record<string, number>;
  deltas: Record<string, number>;
};

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseBeaconRssi(
  json: string | null | undefined,
): Record<string, number> | null {
  if (!json) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const entries = Object.entries(parsed).flatMap(([beaconId, rssi]) => {
      const value = finiteOrNull(rssi);
      return value === null ? [] : [[beaconId, value] as const];
    });
    return entries.length > 0 ? Object.fromEntries(entries) : null;
  } catch {
    return null;
  }
}

export function buildSensorRecordPayload(
  record: SensorRecord,
  context: SensorRecordUploadContext = {},
): SensorRecordPayload {
  const readings: Record<string, number> = {};
  for (const sensor of SENSOR_DEFINITIONS) {
    const value = finiteOrNull(record[RECORD_FIELD[sensor.key]]);
    if (value !== null) {
      readings[sensor.key] = value;
    }
  }

  const deltas: Record<string, number> = {};
  for (const [sensorKey, field] of Object.entries(DELTA_FIELD) as [
    GasSensorKey,
    keyof SensorRecord,
  ][]) {
    const value = finiteOrNull(record[field]);
    if (value !== null) {
      deltas[sensorKey] = value;
    }
  }

  return {
    id: record.id,
    recordType:
      record.recordType === 'walk_sample' ? 'walk_sample' : 'fingerprint',
    walkId: record.walkId ?? null,
    title: record.title,
    description: record.description,
    deviceName: context.deviceName ?? null,
    environment: context.environment ?? null,
    recordedAt: record.recordedAt,
    latitude: record.latitude,
    longitude: record.longitude,
    accuracyM: record.accuracyM ?? null,
    positionSource: record.positionSource ?? null,
    posXM: record.posXM ?? null,
    posYM: record.posYM ?? null,
    beaconRssi: parseBeaconRssi(record.beaconRssiJson),
    readings,
    deltas,
  };
}
