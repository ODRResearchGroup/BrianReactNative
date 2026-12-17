import type { SensorRecord, WalkSummary } from '../../../services/database/db';

export type LatLng = { latitude: number; longitude: number };

export type MediaFilter = 'all' | 'photo' | 'none';

export type Filters = {
  title: string;
  note: string;
  media: MediaFilter;
  dateFrom: string;
  dateTo: string;
};

export type WalkRow = {
  walk: WalkSummary;
  all: SensorRecord[];
  matching: SensorRecord[];
};

export type SnapName = 'collapsed' | 'half' | 'full';

export type SnapPoints = Record<SnapName, number>;

export type Route =
  | { name: 'history' }
  | { name: 'walk'; walkId: string }
  | { name: 'fingerprint'; recordId: string; back: Route };
