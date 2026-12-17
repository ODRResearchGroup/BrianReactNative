import type { SensorRecord } from './db';
import { backendFetch } from '../backendClient';
import {
  buildSensorRecordPayload,
  type SensorRecordUploadContext,
} from './sensorRecordPayload';

export async function uploadSensorRecord(
  record: SensorRecord,
  context?: SensorRecordUploadContext,
): Promise<void> {
  const res = await backendFetch('/api/mobile/sensor-records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildSensorRecordPayload(record, context)),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`save-sensor-record ${res.status}: ${text}`);
  }
}

export async function deleteSensorRecordRemote(id: string): Promise<void> {
  const res = await backendFetch(
    `/api/mobile/sensor-records/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`delete-sensor-record ${res.status}: ${text}`);
  }
}

export async function deleteWalkRemote(walkId: string): Promise<void> {
  const res = await backendFetch(
    `/api/mobile/walks/${encodeURIComponent(walkId)}`,
    { method: 'DELETE' },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`delete-walk ${res.status}: ${text}`);
  }
}
