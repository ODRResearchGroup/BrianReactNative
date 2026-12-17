import { COLORS } from '../../../consts';
import type { Filters, SnapName } from './types';

export const TAP_SLOP = 6;
export const FLICK_VELOCITY = 0.5;
export const COLLAPSED_HEIGHT = 116;
export const DRAWER_HALF_RATIO = 0.45;
export const DRAWER_FULL_RATIO = 0.68;
export const SNAP_ORDER: SnapName[] = ['collapsed', 'half', 'full'];

export const NOTICE_TOP_OFFSET = 68;

export const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const EMPTY_FILTERS: Filters = {
  title: '',
  note: '',
  media: 'all',
  dateFrom: '',
  dateTo: '',
};

export const FALLBACK_CENTER: [number, number] = [10, 50];
export const FALLBACK_ZOOM = 3;
export const DEFAULT_WALK_ZOOM = 15;
export const CARD_MIN_ZOOM = 13;
export const MAX_CARDS = 30;
export const MAP_PRESS_GUARD_MS = 400;
export const WALK_MAP_EMPTY_TEXT =
  'No GPS trail or located fingerprints for this walk';

export const TRAIL_LINE_STYLE = {
  lineColor: COLORS.trail,
  lineWidth: 4,
  lineOpacity: 0.9,
  lineJoin: 'round' as const,
  lineCap: 'round' as const,
};

export const FINGERPRINT_POINT_STYLE = {
  circleColor: COLORS.marker,
  circleRadius: 5,
  circleStrokeWidth: 2,
  circleStrokeColor: COLORS.white,
};

export const START_POINT_STYLE = {
  circleColor: COLORS.green,
  circleRadius: 7,
  circleStrokeWidth: 2,
  circleStrokeColor: COLORS.white,
};

export const END_POINT_STYLE = {
  circleColor: COLORS.red,
  circleRadius: 7,
  circleStrokeWidth: 2,
  circleStrokeColor: COLORS.white,
};

export const SWIPE_DELETE_THRESHOLD = 96;
export const SWIPE_MAX_DRAG = 120;
export const SWIPE_START_DISTANCE = 12;

export const CARD_RADIUS = 22;
export const SELECTED_CARD_STYLE = {
  borderColor: COLORS.green,
  backgroundColor: COLORS.greenTint,
};
