import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import type { SensorRecord, WalkSummary } from '../../../services/database/db';
import { formatClock } from '../../common/utils';
import {
  COLLAPSED_HEIGHT,
  DATE_PATTERN,
  DRAWER_FULL_RATIO,
  DRAWER_HALF_RATIO,
  FLICK_VELOCITY,
  SNAP_ORDER,
} from './consts';
import type { Filters, LatLng, SnapName, SnapPoints, WalkRow } from './types';

export function hasValidCoordinate(point: {
  latitude?: number | null;
  longitude?: number | null;
}): point is LatLng {
  const { latitude, longitude } = point;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}

export function withValidCoordinate<
  T extends { latitude?: number | null; longitude?: number | null },
>(items: T[]): (T & LatLng)[] {
  return items.filter((item): item is T & LatLng => hasValidCoordinate(item));
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter(k => k !== id) : [...ids, id];
}

export function countLabel(walkCount: number, fingerprintCount: number) {
  const parts = [
    walkCount > 0 ? plural(walkCount, 'walk') : null,
    fingerprintCount > 0 ? plural(fingerprintCount, 'fingerprint') : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' and ') : null;
}

export function selectionSummary(
  walkCount: number,
  fingerprintCount: number,
): string {
  const label = countLabel(walkCount, fingerprintCount);
  return label ? `${label} selected` : 'Nothing selected';
}

export function deleteSelectionMessage(
  walkCount: number,
  walkFingerprintCount: number,
  fingerprintCount: number,
): string {
  if (walkCount === 0) {
    return 'This cannot be undone.';
  }
  const walkPart = [
    plural(walkCount, 'walk'),
    'with',
    walkFingerprintCount > 0
      ? `${plural(walkFingerprintCount, 'fingerprint')},`
      : null,
    'sensor samples, photos and audio',
  ]
    .filter(Boolean)
    .join(' ');
  const fingerprintPart =
    fingerprintCount > 0 ? plural(fingerprintCount, 'fingerprint') : null;
  const details = [walkPart, fingerprintPart].filter(Boolean).join('; ');
  return `This deletes ${details}. This cannot be undone.`;
}

export function walkDisplayName(walk: WalkSummary): string {
  if (walk.name) {
    return walk.name;
  }
  return `Walk, ${new Date(walk.startedAt).toLocaleDateString()} ${formatClock(
    walk.startedAt,
  )}`;
}

export function walkTimeLabel(walk: WalkSummary): string {
  const start = `${new Date(
    walk.startedAt,
  ).toLocaleDateString()}, ${formatClock(walk.startedAt)}`;
  return walk.endedAt ? `${start}–${formatClock(walk.endedAt)}` : start;
}

export function walkDurationLabel(walk: WalkSummary): string | null {
  if (!walk.endedAt) {
    return null;
  }
  const minutes = Math.max(
    0,
    Math.round((walk.endedAt - walk.startedAt) / 60000),
  );
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function walkStatusLabel(walk: WalkSummary): string | null {
  if (walk.status === 'active') {
    return 'Recording';
  }
  if (walk.status === 'interrupted') {
    return 'Interrupted';
  }
  return null;
}

export function parseDate(value: string, endOfDay: boolean): number | null {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  const date = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);
  if (date.getMonth() !== month - 1) {
    return null;
  }
  return date.getTime();
}

export function isInvalidDate(value: string): boolean {
  return value.trim().length > 0 && parseDate(value, false) === null;
}

export function includes(
  haystack: string | null | undefined,
  needle: string,
): boolean {
  return (haystack ?? '').toLowerCase().includes(needle.trim().toLowerCase());
}

export function matchesFilters(
  record: SensorRecord,
  filters: Filters,
  skipTitle: boolean,
): boolean {
  if (
    !skipTitle &&
    filters.title.trim() &&
    !includes(record.title, filters.title)
  ) {
    return false;
  }
  if (filters.note.trim() && !includes(record.description, filters.note)) {
    return false;
  }
  if (filters.media === 'photo' && !record.photoPath) {
    return false;
  }
  if (filters.media === 'none' && record.photoPath) {
    return false;
  }
  const from = parseDate(filters.dateFrom, false);
  if (from !== null && record.recordedAt < from) {
    return false;
  }
  const to = parseDate(filters.dateTo, true);
  if (to !== null && record.recordedAt > to) {
    return false;
  }
  return true;
}

export function activeFilterCount(filters: Filters): number {
  let count = 0;
  if (filters.title.trim()) {
    count++;
  }
  if (filters.note.trim()) {
    count++;
  }
  if (filters.media !== 'all') {
    count++;
  }
  if (parseDate(filters.dateFrom, false) !== null) {
    count++;
  }
  if (parseDate(filters.dateTo, true) !== null) {
    count++;
  }
  return count;
}

export function groupFingerprintsByWalk(records: SensorRecord[]): {
  byWalk: Map<string, SensorRecord[]>;
  unfiled: SensorRecord[];
} {
  const byWalk = new Map<string, SensorRecord[]>();
  const unfiled: SensorRecord[] = [];
  for (const record of records) {
    if (!record.walkId) {
      unfiled.push(record);
      continue;
    }
    const list = byWalk.get(record.walkId);
    if (list) {
      list.push(record);
    } else {
      byWalk.set(record.walkId, [record]);
    }
  }
  for (const list of byWalk.values()) {
    list.reverse();
  }
  return { byWalk, unfiled };
}

export function buildWalkRows(
  walks: WalkSummary[],
  byWalk: Map<string, SensorRecord[]>,
  filters: Filters,
): WalkRow[] {
  const filtersActive = activeFilterCount(filters) > 0;
  const titleQuery = filters.title.trim();
  return walks.flatMap(walk => {
    const all = byWalk.get(walk.id) ?? [];
    const nameHit =
      titleQuery !== '' && includes(walkDisplayName(walk), filters.title);
    const matching = all.filter(r => matchesFilters(r, filters, nameHit));
    const visible = !filtersActive || nameHit || matching.length > 0;
    return visible ? [{ walk, all, matching }] : [];
  });
}

export function filterUnfiled(
  unfiled: SensorRecord[],
  filters: Filters,
): SensorRecord[] {
  return unfiled.filter(r => matchesFilters(r, filters, false));
}

export function snapPointsFor(bodyHeight: number): SnapPoints {
  return {
    collapsed: COLLAPSED_HEIGHT,
    half: Math.max(
      COLLAPSED_HEIGHT,
      Math.round(bodyHeight * DRAWER_HALF_RATIO),
    ),
    full: Math.max(
      COLLAPSED_HEIGHT,
      Math.round(bodyHeight * DRAWER_FULL_RATIO),
    ),
  };
}

export function clampHeight(height: number, points: SnapPoints): number {
  return Math.min(points.full, Math.max(points.collapsed, height));
}

export function nearestSnap(
  height: number,
  velocity: number,
  points: SnapPoints,
): SnapName {
  let index = 0;
  let best = Infinity;
  SNAP_ORDER.forEach((name, i) => {
    const distance = Math.abs(points[name] - height);
    if (distance < best) {
      best = distance;
      index = i;
    }
  });
  if (velocity > FLICK_VELOCITY) {
    index = Math.max(0, index - 1);
  } else if (velocity < -FLICK_VELOCITY) {
    index = Math.min(SNAP_ORDER.length - 1, index + 1);
  }
  return SNAP_ORDER[index];
}

export function pointCollection(point: LatLng): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Point',
          coordinates: [point.longitude, point.latitude],
        },
      },
    ],
  };
}

export function fingerprintCollection(
  records: (LatLng & { id: string })[],
): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: records.map(r => ({
      type: 'Feature',
      properties: { id: r.id },
      geometry: { type: 'Point', coordinates: [r.longitude, r.latitude] },
    })),
  };
}

export function trailFeature(trail: LatLng[]): Feature<LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: trail.map(p => [p.longitude, p.latitude]),
    },
  };
}

export function boundsOf(points: [number, number][]): {
  ne: [number, number];
  sw: [number, number];
} {
  const lngs = points.map(p => p[0]);
  const lats = points.map(p => p[1]);
  return {
    ne: [Math.max(...lngs), Math.max(...lats)],
    sw: [Math.min(...lngs), Math.min(...lats)],
  };
}
