export type BeaconReading = { beaconId: string; rssi: number };
export type BeaconConfig = { id: string; xM: number; yM: number };
export type PathLossModel = { rssiAt1m: number; exponent: number };
export type PositionEstimate = {
  xM: number;
  yM: number;
  rmsErrorM: number;
  beaconCount: number;
};

const MIN_BEACONS = 3;
const MAX_STEP_M = 1;
const MIN_DISTANCE_M = 0.3;
const MAX_ITERATIONS = 50;

export function rssiToDistanceM(rssi: number, model: PathLossModel): number {
  return Math.pow(10, (model.rssiAt1m - rssi) / (10 * model.exponent));
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function estimatePosition(
  readings: BeaconReading[],
  beacons: BeaconConfig[],
  model: PathLossModel,
): PositionEstimate | null {
  const known: { x: number; y: number; d: number }[] = [];
  for (const reading of readings) {
    const beacon = beacons.find(b => b.id === reading.beaconId);
    if (beacon) {
      known.push({
        x: beacon.xM,
        y: beacon.yM,
        d: rssiToDistanceM(reading.rssi, model),
      });
    }
  }
  if (known.length < MIN_BEACONS) {
    return null;
  }

  // Start from the centroid weighted towards the nearest beacons.
  let weightSum = 0;
  let px = 0;
  let py = 0;
  for (const k of known) {
    const w = 1 / Math.max(k.d, MIN_DISTANCE_M) ** 2;
    weightSum += w;
    px += w * k.x;
    py += w * k.y;
  }
  px /= weightSum;
  py /= weightSum;

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    let a11 = 0;
    let a12 = 0;
    let a22 = 0;
    let g1 = 0;
    let g2 = 0;
    for (const k of known) {
      const dx = px - k.x;
      const dy = py - k.y;
      const dist = Math.max(Math.hypot(dx, dy), 1e-6);
      const w = 1 / Math.max(k.d, MIN_DISTANCE_M);
      const r = (dist - k.d) * w;
      const jx = (dx / dist) * w;
      const jy = (dy / dist) * w;
      a11 += jx * jx;
      a12 += jx * jy;
      a22 += jy * jy;
      g1 += jx * r;
      g2 += jy * r;
    }

    const det = a11 * a22 - a12 * a12;
    if (Math.abs(det) < 1e-9) {
      return null;
    }

    let stepX = -(a22 * g1 - a12 * g2) / det;
    let stepY = -(a11 * g2 - a12 * g1) / det;
    const stepLength = Math.hypot(stepX, stepY);
    if (stepLength > MAX_STEP_M) {
      stepX = (stepX / stepLength) * MAX_STEP_M;
      stepY = (stepY / stepLength) * MAX_STEP_M;
    }
    px += stepX;
    py += stepY;

    if (Math.hypot(stepX, stepY) < 1e-4) {
      break;
    }
  }

  let squaredSum = 0;
  for (const k of known) {
    const r = Math.hypot(px - k.x, py - k.y) - k.d;
    squaredSum += r * r;
  }

  return {
    xM: Math.round(px * 100) / 100,
    yM: Math.round(py * 100) / 100,
    rmsErrorM: Math.round(Math.sqrt(squaredSum / known.length) * 100) / 100,
    beaconCount: known.length,
  };
}
