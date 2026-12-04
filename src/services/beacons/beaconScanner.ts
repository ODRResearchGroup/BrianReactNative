/* eslint-disable no-bitwise */
import {
  BEACON_MAX_SAMPLES,
  BEACON_WINDOW_MS,
  VENUE_UUID,
} from '../indoor/beaconConfig';
import { median } from '../indoor/positioning';
import type { BeaconReading } from '../indoor/positioning';
import type { Device } from 'react-native-ble-plx';

type Sample = { rssi: number; at: number };

const samplesById = new Map<string, Sample[]>();

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64(text: string): number[] {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of text) {
    const value = BASE64_ALPHABET.indexOf(ch);
    if (value < 0) {
      continue;
    }
    buffer = ((buffer << 6) | value) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return bytes;
}

export function parseIBeacon(
  manufacturerData: string | null | undefined,
): { uuid: string; major: number; minor: number } | null {
  if (!manufacturerData) {
    return null;
  }
  const bytes = decodeBase64(manufacturerData);
  let start = -1;
  for (let i = 0; i <= 2 && i + 1 < bytes.length; i++) {
    if (bytes[i] === 0x02 && bytes[i + 1] === 0x15) {
      start = i + 2;
      break;
    }
  }
  if (start < 0 || bytes.length < start + 21) {
    return null;
  }
  const hex = bytes
    .slice(start, start + 16)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  const majorAt = start + 16;
  return {
    uuid: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(
      12,
      16,
    )}-${hex.slice(16, 20)}-${hex.slice(20)}`,
    major: (bytes[majorAt] << 8) | bytes[majorAt + 1],
    minor: (bytes[majorAt + 2] << 8) | bytes[majorAt + 3],
  };
}

export function ingestBeaconAdvertisement(
  device: Pick<Device, 'manufacturerData' | 'rssi'>,
  now: number = Date.now(),
): boolean {
  const beacon = parseIBeacon(device.manufacturerData);
  if (!beacon || beacon.uuid.toLowerCase() !== VENUE_UUID.toLowerCase()) {
    return false;
  }
  if (typeof device.rssi !== 'number' || !Number.isFinite(device.rssi)) {
    return false;
  }

  const id = `${beacon.major}-${beacon.minor}`;
  const cutoff = now - BEACON_WINDOW_MS;
  const kept = (samplesById.get(id) ?? [])
    .filter(sample => sample.at >= cutoff)
    .concat({ rssi: device.rssi, at: now })
    .slice(-BEACON_MAX_SAMPLES);
  samplesById.set(id, kept);
  return true;
}

export function getBeaconReadings(now: number = Date.now()): BeaconReading[] {
  const cutoff = now - BEACON_WINDOW_MS;
  const readings: BeaconReading[] = [];
  samplesById.forEach((samples, beaconId) => {
    const fresh = samples
      .filter(sample => sample.at >= cutoff)
      .map(sample => sample.rssi);
    if (fresh.length > 0) {
      readings.push({ beaconId, rssi: median(fresh) });
    }
  });
  return readings;
}

export function clearBeaconSamples(): void {
  samplesById.clear();
}
