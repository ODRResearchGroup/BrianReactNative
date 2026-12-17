import { DocumentDirectoryPath, unlink } from 'react-native-fs';
import {
  deleteSensorRecords,
  deleteWalkLocal,
  enqueueSync,
  getSensorRecord,
  listAnnotationsByWalkId,
  listAnnotationsForSensorRecord,
  listCapturesByWalkId,
  listCapturesForSensorRecord,
  listSensorRecordsByWalkId,
  removeQueuedSync,
} from './db';
import type { SyncQueueRow } from './db';
import { runSyncWorker } from '../sync/syncWorker';

type LinkedIds = {
  sensorRecordIds: string[];
  captureIds: string[];
  annotationIds: string[];
  localFiles: string[];
};

function queueEntriesFor(linked: LinkedIds): {
  entityType: SyncQueueRow['entityType'];
  entityId: string;
}[] {
  return [
    ...linked.sensorRecordIds.map(entityId => ({
      entityType: 'sensor_record' as const,
      entityId,
    })),
    ...linked.captureIds.flatMap(entityId => [
      { entityType: 'capture' as const, entityId },
      { entityType: 'annotation' as const, entityId },
    ]),
    ...linked.annotationIds.map(entityId => ({
      entityType: 'annotation' as const,
      entityId,
    })),
  ];
}

async function removeFiles(paths: string[]): Promise<void> {
  for (const path of paths) {
    try {
      await unlink(path);
    } catch {
      // The file is already gone, so there is nothing to remove
    }
  }
}

async function collectFingerprintLinks(
  sensorRecordIds: string[],
): Promise<LinkedIds> {
  const linked: LinkedIds = {
    sensorRecordIds,
    captureIds: [],
    annotationIds: [],
    localFiles: [],
  };
  for (const id of sensorRecordIds) {
    const record = await getSensorRecord(id);
    if (record?.photoPath) {
      linked.localFiles.push(record.photoPath);
    }
    for (const capture of await listCapturesForSensorRecord(id)) {
      linked.captureIds.push(capture.id);
      if (capture.localPath) {
        linked.localFiles.push(capture.localPath);
      }
    }
    for (const annotation of await listAnnotationsForSensorRecord(id)) {
      linked.annotationIds.push(annotation.id);
    }
  }
  return linked;
}

export async function deleteFingerprints(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const linked = await collectFingerprintLinks(ids);
  await removeQueuedSync(queueEntriesFor(linked));
  await deleteSensorRecords(ids);
  await removeFiles(linked.localFiles);

  const now = Date.now();
  for (const id of ids) {
    await enqueueSync({
      id: `sensor_record-delete-${id}`,
      entityType: 'sensor_record',
      entityId: id,
      operation: 'delete',
      payloadJson: '{}',
      createdAt: now,
    });
  }
  runSyncWorker().catch(() => {});
}

export async function deleteWalk(walkId: string): Promise<void> {
  const records = await listSensorRecordsByWalkId(walkId);
  const fingerprintIds = records
    .filter(record => record.recordType !== 'walk_sample')
    .map(record => record.id);
  const fingerprintLinks = await collectFingerprintLinks(fingerprintIds);

  const walkCaptures = await listCapturesByWalkId(walkId);
  const walkAnnotations = await listAnnotationsByWalkId(walkId);
  const linked: LinkedIds = {
    sensorRecordIds: records.map(record => record.id),
    captureIds: [
      ...fingerprintLinks.captureIds,
      ...walkCaptures.map(capture => capture.id),
    ],
    annotationIds: [
      ...fingerprintLinks.annotationIds,
      ...walkAnnotations.map(annotation => annotation.id),
    ],
    localFiles: fingerprintLinks.localFiles,
  };

  await removeQueuedSync(queueEntriesFor(linked));
  await deleteWalkLocal(walkId);
  await removeFiles([
    ...linked.localFiles,
    `${DocumentDirectoryPath}/walks/${walkId}`,
  ]);

  await enqueueSync({
    id: `walk-delete-${walkId}`,
    entityType: 'walk',
    entityId: walkId,
    operation: 'delete',
    payloadJson: '{}',
    createdAt: Date.now(),
  });
  runSyncWorker().catch(() => {});
}
