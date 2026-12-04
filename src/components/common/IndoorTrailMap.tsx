import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Polygon,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';
import type {
  BeaconConfig,
  PositionEstimate,
} from '../../services/indoor/positioning';

export type IndoorPoint = { xM: number; yM: number };

type Props = {
  beacons: BeaconConfig[];
  trail: IndoorPoint[];
  live: PositionEstimate | null;
  height?: number;
};

const MARGIN_M = 1;
const PAD_PX = 12;

export default function IndoorTrailMap({
  beacons,
  trail,
  live,
  height = 260,
}: Props) {
  const bounds = useMemo(() => {
    const xs: number[] = beacons.map(b => b.xM);
    const ys: number[] = beacons.map(b => b.yM);
    trail.forEach(p => {
      xs.push(p.xM);
      ys.push(p.yM);
    });
    if (live) {
      xs.push(live.xM);
      ys.push(live.yM);
    }
    if (xs.length === 0) {
      return { minX: 0, minY: 0, width: 10, depth: 10 };
    }
    const minX = Math.min(...xs) - MARGIN_M;
    const minY = Math.min(...ys) - MARGIN_M;
    const maxX = Math.max(...xs) + MARGIN_M;
    const maxY = Math.max(...ys) + MARGIN_M;
    return {
      minX,
      minY,
      width: Math.max(maxX - minX, 1),
      depth: Math.max(maxY - minY, 1),
    };
  }, [beacons, trail, live]);

  const innerWidth = 1000;
  const scale = innerWidth / bounds.width;
  const innerHeight = bounds.depth * scale;
  const toSvg = (p: IndoorPoint) => ({
    x: (p.xM - bounds.minX) * scale,
    y: (p.yM - bounds.minY) * scale,
  });

  const polygon = beacons
    .map(b => toSvg(b))
    .map(p => `${p.x},${p.y}`)
    .join(' ');
  const path = trail
    .map(toSvg)
    .map(p => `${p.x},${p.y}`)
    .join(' ');
  const liveDot = live ? toSvg(live) : null;

  return (
    <View style={styles.wrapper}>
      <View style={[styles.box, { height }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`-${PAD_PX} -${PAD_PX} ${innerWidth + PAD_PX * 2} ${
            innerHeight + PAD_PX * 2
          }`}
          preserveAspectRatio="xMidYMid meet">
          {beacons.length >= 3 && (
            <Polygon
              points={polygon}
              fill="#EEF4FB"
              stroke="#7A8CA3"
              strokeWidth={4}
            />
          )}
          {beacons.map(b => {
            const p = toSvg(b);
            return (
              <React.Fragment key={b.id}>
                <Circle cx={p.x} cy={p.y} r={10} fill="#3D5A80" />
                <SvgText x={p.x + 14} y={p.y - 10} fontSize={26} fill="#3D5A80">
                  {b.id}
                </SvgText>
              </React.Fragment>
            );
          })}
          {trail.length > 1 && (
            <Polyline
              points={path}
              fill="none"
              stroke="#E07A5F"
              strokeWidth={6}
            />
          )}
          {liveDot && (
            <>
              <Circle
                cx={liveDot.x}
                cy={liveDot.y}
                r={12}
                fill="#E07A5F"
                stroke="#FFFFFF"
                strokeWidth={3}
              />
            </>
          )}
        </Svg>
      </View>
      <Text style={styles.caption}>
        {live
          ? `Position from beacons (about ${live.rmsErrorM.toFixed(
              1,
            )} m fit error)`
          : 'Waiting for beacon signal'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  box: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  caption: {
    fontSize: 12,
    color: '#5C6670',
    marginTop: 4,
    textAlign: 'center',
  },
});
