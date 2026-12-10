import { environmentForSource, type PositionSource } from './positionSource';

export type SmellStation = {
  id: string;
  plantedSmell: string;
  latitude: number;
  longitude: number;
};

export const SMELL_STATIONS: SmellStation[] = [
  { id: 'S1', plantedSmell: 'TBD', latitude: 0, longitude: 0 },
  { id: 'S2', plantedSmell: 'TBD', latitude: 0, longitude: 0 },
  { id: 'S3', plantedSmell: 'TBD', latitude: 0, longitude: 0 },
];

export const INDOOR_MATCH_RADIUS_M = 3;
export const OUTDOOR_MATCH_RADIUS_M = 10;

const EARTH_RADIUS_M = 6371000;

export function haversineM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export type SamplePlace = {
  positionSource: PositionSource;
  latitude: number | null;
  longitude: number | null;
};

export type StationMatch = {
  station: SmellStation | null;
  distanceM: number | null;
  inRange: boolean;
};

export function nearestStation(
  place: SamplePlace,
  stations: SmellStation[] = SMELL_STATIONS,
): StationMatch {
  const none: StationMatch = { station: null, distanceM: null, inRange: false };
  const environment = environmentForSource(place.positionSource);
  if (environment === 'unknown') {
    return none;
  }
  if (place.latitude === null || place.longitude === null) {
    return none;
  }

  let best: { station: SmellStation; distanceM: number } | null = null;
  for (const station of stations) {
    const distanceM = haversineM(
      place.latitude,
      place.longitude,
      station.latitude,
      station.longitude,
    );
    if (!best || distanceM < best.distanceM) {
      best = { station, distanceM };
    }
  }
  if (!best) {
    return none;
  }
  const radius =
    environment === 'indoor' ? INDOOR_MATCH_RADIUS_M : OUTDOOR_MATCH_RADIUS_M;
  return {
    station: best.station,
    distanceM: best.distanceM,
    inRange: best.distanceM <= radius,
  };
}
