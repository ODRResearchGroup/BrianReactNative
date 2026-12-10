// 'indooratlas': a fresh IndoorAtlas fix. 'beacons': venue beacons heard but no fresh
// IndoorAtlas fix, so the sample is known to be indoors but has no coordinates.
export type PositionSource = 'indooratlas' | 'beacons' | 'gps' | 'none';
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

// Takes a string so that values read back from storage can be passed as they are.
// Anything that is not a known source is 'unknown'.
export function environmentForSource(
  source: PositionSource | string | null | undefined,
): Environment {
  if (source === 'indooratlas' || source === 'beacons') {
    return 'indoor';
  }
  if (source === 'gps') {
    return 'outdoor';
  }
  return 'unknown';
}

// Picks the position saved with a walk sample.
// 1. A fresh IndoorAtlas fix, whether or not the app's own beacon scanner heard
//    anything: IndoorAtlas does its own positioning.
// 2. Venue beacons heard without an IndoorAtlas fix: indoors, no coordinates.
//    Indoor GPS is not trusted, even when it reports good accuracy.
// 3. GPS at MAX_GPS_ACCURACY_M or better.
// 4. Nothing.
export function choosePosition(input: {
  beaconsHeard: boolean;
  indoorFix: IndoorFix | null;
  gps: GpsFix | null;
}): PositionChoice {
  if (input.indoorFix) {
    return {
      source: 'indooratlas',
      environment: 'indoor',
      latitude: input.indoorFix.latitude,
      longitude: input.indoorFix.longitude,
      // The IndoorAtlas native module does not report an accuracy yet.
      accuracyM: null,
    };
  }

  if (input.beaconsHeard) {
    return {
      source: 'beacons',
      environment: 'indoor',
      latitude: null,
      longitude: null,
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
