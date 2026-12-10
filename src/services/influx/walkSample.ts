import { DateTime } from 'luxon';

import { SENSOR_DEFINITIONS } from '../../sensors';
import { IA_FIX_MAX_AGE_MS } from '../indoor/indoorAtlas';
import type { BeaconReading } from '../indoor/positioning';
import {
  choosePosition,
  environmentForSource,
  type GpsFix,
  type IndoorFix,
  type PositionSource,
} from '../indoor/positionSource';
import { InfluxPoint } from './types';

// Measurement and tag/field names are read by analysis code: do not rename them.
export const SMELL_WALK_MEASUREMENT = 'smell_walk_point';

const VALID_SENSOR_KEYS = new Set<string>(
  SENSOR_DEFINITIONS.map(sensor => sensor.key),
);

export type SamplePosition = {
  positionSource: PositionSource;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  posXM: number | null;
  posYM: number | null;
  beaconRssi: Record<string, number>;
  beaconRssiJson: string | null;
};

// The last IndoorAtlas fix, or null when there is none or it is older than
// IA_FIX_MAX_AGE_MS.
export function currentIndoorFix(
  fix: { latitude: number; longitude: number; recordedAt: number } | null,
  now: number = Date.now(),
): IndoorFix | null {
  if (!fix || now - fix.recordedAt > IA_FIX_MAX_AGE_MS) {
    return null;
  }
  return { latitude: fix.latitude, longitude: fix.longitude };
}

// The position saved with one walk sample, locally and in Influx. Beacon RSSI is
// kept as extra data; it does not decide which position is used.
export function buildSamplePosition(
  location: GpsFix | null,
  beacons: BeaconReading[],
  indoorFix: IndoorFix | null,
): SamplePosition {
  const beaconRssi: Record<string, number> = {};
  beacons.forEach(beacon => {
    beaconRssi[beacon.beaconId] = beacon.rssi;
  });
  const beaconRssiJson = beacons.length > 0 ? JSON.stringify(beaconRssi) : null;

  const choice = choosePosition({
    beaconsHeard: beacons.length > 0,
    indoorFix,
    gps: location
      ? {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracyM: location.accuracyM,
        }
      : null,
  });

  return {
    positionSource: choice.source,
    latitude: choice.latitude,
    longitude: choice.longitude,
    accuracyM: choice.accuracyM,
    posXM: null,
    posYM: null,
    beaconRssi,
    beaconRssiJson,
  };
}

export function buildInfluxPoints(
  walkId: string,
  deviceName: string,
  readings: Record<string, number>,
  position: SamplePosition,
  recordedAt: number,
): InfluxPoint[] {
  const tags: Record<string, string> = {
    device_name: deviceName || 'unknown',
    walk_id: walkId,
    date: DateTime.fromMillis(recordedAt).toFormat('yyyy-MM-dd'),
    environment: environmentForSource(position.positionSource),
  };

  const fields: Record<string, string | number | boolean> = {};

  Object.entries(readings).forEach(([sensorKey, value]) => {
    if (!VALID_SENSOR_KEYS.has(sensorKey)) {
      return;
    }

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return;
    }

    fields[sensorKey] = value;
  });

  if (Object.keys(fields).length === 0) {
    return [];
  }

  if (position.latitude !== null && position.longitude !== null) {
    fields.latitude = position.latitude;
    fields.longitude = position.longitude;
  }

  if (position.accuracyM !== null) {
    fields.accuracy_m = position.accuracyM;
  }

  if (position.posXM !== null && position.posYM !== null) {
    fields.pos_x_m = position.posXM;
    fields.pos_y_m = position.posYM;
  }

  Object.entries(position.beaconRssi).forEach(([beaconId, rssi]) => {
    fields[`rssi_${beaconId}`] = rssi;
  });

  return [
    {
      measurement: SMELL_WALK_MEASUREMENT,
      tags,
      fields,
      timestamp: recordedAt * 1_000_000,
    },
  ];
}
