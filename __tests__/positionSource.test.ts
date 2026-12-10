import {
  choosePosition,
  environmentForSource,
  MAX_GPS_ACCURACY_M,
  type PositionSource,
} from '../src/services/indoor/positionSource';
import {
  buildInfluxPoints,
  buildSamplePosition,
  currentIndoorFix,
  SMELL_WALK_MEASUREMENT,
} from '../src/services/influx/walkSample';
import { IA_FIX_MAX_AGE_MS } from '../src/services/indoor/indoorAtlas';
import { SENSOR_DEFINITIONS } from '../src/sensors';

const indoorFix = { latitude: 35.6595, longitude: 139.7005 };
const goodGps = { latitude: 55.605, longitude: 13.0038, accuracyM: 5 };
const poorGps = { latitude: 55.605, longitude: 13.0038, accuracyM: 35 };

describe('choosePosition', () => {
  it('uses an IndoorAtlas fix when no beacons were heard', () => {
    expect(
      choosePosition({ beaconsHeard: false, indoorFix, gps: poorGps }),
    ).toEqual({
      source: 'indooratlas',
      environment: 'indoor',
      latitude: indoorFix.latitude,
      longitude: indoorFix.longitude,
      accuracyM: null,
    });
  });

  it('uses an IndoorAtlas fix when beacons were heard', () => {
    expect(
      choosePosition({ beaconsHeard: true, indoorFix, gps: goodGps }),
    ).toEqual({
      source: 'indooratlas',
      environment: 'indoor',
      latitude: indoorFix.latitude,
      longitude: indoorFix.longitude,
      accuracyM: null,
    });
  });

  it('prefers an IndoorAtlas fix over accurate GPS', () => {
    expect(
      choosePosition({ beaconsHeard: false, indoorFix, gps: goodGps }).source,
    ).toBe('indooratlas');
  });

  it('marks the sample indoor without coordinates when beacons are heard but there is no fix', () => {
    expect(
      choosePosition({ beaconsHeard: true, indoorFix: null, gps: goodGps }),
    ).toEqual({
      source: 'beacons',
      environment: 'indoor',
      latitude: null,
      longitude: null,
      accuracyM: null,
    });
  });

  it('uses GPS at the accuracy limit when there is no fix', () => {
    const gps = { ...goodGps, accuracyM: MAX_GPS_ACCURACY_M };
    expect(
      choosePosition({ beaconsHeard: false, indoorFix: null, gps }),
    ).toEqual({
      source: 'gps',
      environment: 'outdoor',
      latitude: gps.latitude,
      longitude: gps.longitude,
      accuracyM: MAX_GPS_ACCURACY_M,
    });
  });

  it.each([
    ['worse than the limit', poorGps],
    ['with no accuracy', { ...goodGps, accuracyM: null }],
    ['missing', null],
  ])('returns none when GPS is %s and there is no fix', (_label, gps) => {
    expect(
      choosePosition({ beaconsHeard: false, indoorFix: null, gps }),
    ).toEqual({
      source: 'none',
      environment: 'unknown',
      latitude: null,
      longitude: null,
      accuracyM: null,
    });
  });
});

describe('environmentForSource', () => {
  const expected: Record<PositionSource, string> = {
    indooratlas: 'indoor',
    beacons: 'indoor',
    gps: 'outdoor',
    none: 'unknown',
  };

  it.each(Object.entries(expected))('maps %s to %s', (source, environment) => {
    expect(environmentForSource(source)).toBe(environment);
  });

  it.each([['checkpoint'], [null], [undefined], ['']])(
    'maps stored value %p to unknown',
    source => {
      expect(environmentForSource(source)).toBe('unknown');
    },
  );
});

describe('currentIndoorFix', () => {
  const now = 1_000_000;

  it('returns a fix within the age limit', () => {
    expect(
      currentIndoorFix(
        { ...indoorFix, recordedAt: now - IA_FIX_MAX_AGE_MS },
        now,
      ),
    ).toEqual(indoorFix);
  });

  it('drops a fix older than the age limit', () => {
    expect(
      currentIndoorFix(
        { ...indoorFix, recordedAt: now - IA_FIX_MAX_AGE_MS - 1 },
        now,
      ),
    ).toBeNull();
    expect(currentIndoorFix(null, now)).toBeNull();
  });
});

describe('walk sample with an IndoorAtlas fix and no beacons', () => {
  const sensorKey = SENSOR_DEFINITIONS[0].key;
  const recordedAt = Date.UTC(2026, 11, 10, 5, 0, 0);

  it('keeps the position in the sample and the Influx point', () => {
    const position = buildSamplePosition(poorGps, [], indoorFix);
    expect(position).toMatchObject({
      positionSource: 'indooratlas',
      latitude: indoorFix.latitude,
      longitude: indoorFix.longitude,
      accuracyM: null,
      beaconRssi: {},
      beaconRssiJson: null,
    });

    const points = buildInfluxPoints(
      'walk-1',
      'Brian-ABC123',
      { [sensorKey]: 0.42 },
      position,
      recordedAt,
    );
    expect(points).toHaveLength(1);
    expect(points[0].measurement).toBe(SMELL_WALK_MEASUREMENT);
    expect(points[0].measurement).toBe('smell_walk_point');
    expect(points[0].tags).toMatchObject({
      environment: 'indoor',
      walk_id: 'walk-1',
      device_name: 'Brian-ABC123',
    });
    expect(points[0].fields).toEqual({
      [sensorKey]: 0.42,
      latitude: indoorFix.latitude,
      longitude: indoorFix.longitude,
    });
  });

  it('still records beacon RSSI alongside an IndoorAtlas fix', () => {
    const position = buildSamplePosition(
      null,
      [{ beaconId: 'b1', rssi: -70 }],
      indoorFix,
    );
    expect(position.positionSource).toBe('indooratlas');
    expect(position.beaconRssiJson).toBe('{"b1":-70}');
    const [point] = buildInfluxPoints(
      'walk-1',
      'Brian-ABC123',
      { [sensorKey]: 0.42 },
      position,
      recordedAt,
    );
    expect(point.fields.rssi_b1).toBe(-70);
    expect(point.fields.latitude).toBe(indoorFix.latitude);
  });

  it('falls back to GPS exactly as before when there is no IndoorAtlas fix (iOS)', () => {
    const position = buildSamplePosition(goodGps, [], null);
    expect(position).toMatchObject({
      positionSource: 'gps',
      latitude: goodGps.latitude,
      longitude: goodGps.longitude,
      accuracyM: goodGps.accuracyM,
    });
    const [point] = buildInfluxPoints(
      'walk-1',
      'Brian-ABC123',
      { [sensorKey]: 0.42 },
      position,
      recordedAt,
    );
    expect(point.tags?.environment).toBe('outdoor');
    expect(point.fields.accuracy_m).toBe(goodGps.accuracyM);
  });
});
