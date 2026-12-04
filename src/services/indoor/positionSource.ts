export type PositionSource = 'beacons' | 'gps' | 'none';
export type Environment = 'indoor' | 'outdoor' | 'unknown';

export const MAX_GPS_ACCURACY_M = 10;

export type GpsFix = {
  latitude: number;
  longitude: number;
  accuracyM: number | null;
};

export type IndoorFix = {
  latitude: number;
  longitude: number;
};

export type PositionChoice = {
  source: PositionSource;
  environment: Environment;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
};

export function environmentForSource(source: PositionSource): Environment {
  if (source === 'beacons') {
    return 'indoor';
  }
  if (source === 'gps') {
    return 'outdoor';
  }
  return 'unknown';
}

export function choosePosition(input: {
  beaconsHeard: boolean;
  indoorFix: IndoorFix | null;
  gps: GpsFix | null;
}): PositionChoice {
  if (input.beaconsHeard) {
    return {
      source: 'beacons',
      environment: 'indoor',
      latitude: input.indoorFix ? input.indoorFix.latitude : null,
      longitude: input.indoorFix ? input.indoorFix.longitude : null,
      accuracyM: null,
    };
  }

  const gps = input.gps;
  if (gps && gps.accuracyM !== null && gps.accuracyM <= MAX_GPS_ACCURACY_M) {
    return {
      source: 'gps',
      environment: 'outdoor',
      latitude: gps.latitude,
      longitude: gps.longitude,
      accuracyM: gps.accuracyM,
    };
  }

  return {
    source: 'none',
    environment: 'unknown',
    latitude: null,
    longitude: null,
    accuracyM: null,
  };
}
