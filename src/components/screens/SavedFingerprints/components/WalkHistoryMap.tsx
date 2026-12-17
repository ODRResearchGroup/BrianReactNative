import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  MapView,
  Camera,
  ShapeSource,
  CircleLayer,
  LineLayer,
  MarkerView,
} from '@rnmapbox/maps';
import type { Feature, Point } from 'geojson';
import { COLORS, MAP_STYLE_URL } from '../../../../consts';
import type { SensorRecord } from '../../../../services/database/db';
import FingerprintMapCard from '../../FingerprintMap/FingerprintMapCard';
import {
  CARD_MIN_ZOOM,
  DEFAULT_WALK_ZOOM,
  END_POINT_STYLE,
  FALLBACK_CENTER,
  FALLBACK_ZOOM,
  FINGERPRINT_POINT_STYLE,
  MAP_PRESS_GUARD_MS,
  MAX_CARDS,
  START_POINT_STYLE,
  TRAIL_LINE_STYLE,
  WALK_MAP_EMPTY_TEXT,
} from '../consts';
import type { LatLng } from '../types';
import {
  boundsOf,
  fingerprintCollection,
  pointCollection,
  trailFeature,
  withValidCoordinate,
} from '../utils';

export default function WalkHistoryMap({
  trail,
  fingerprints,
  focusedId,
  onMarkerPress,
  onMapPress,
}: {
  trail: LatLng[];
  fingerprints: SensorRecord[];
  focusedId: string | null;
  onMarkerPress: (record: SensorRecord) => void;
  onMapPress: () => void;
}) {
  const cameraRef = useRef<React.ElementRef<typeof Camera> | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const zoomRef = useRef<number | null>(null);
  zoomRef.current = zoom;
  const lastFeaturePressRef = useRef(0);

  const located = useMemo(
    () => withValidCoordinate(fingerprints),
    [fingerprints],
  );
  const trailLine = useMemo(() => trailFeature(trail), [trail]);
  const startShape = useMemo(
    () => (trail.length > 0 ? pointCollection(trail[0]) : null),
    [trail],
  );
  const endShape = useMemo(
    () => (trail.length > 1 ? pointCollection(trail[trail.length - 1]) : null),
    [trail],
  );
  const fingerprintShape = useMemo(
    () => fingerprintCollection(located),
    [located],
  );

  const fitKey = `${trail.length}:${located.length}`;
  useEffect(() => {
    if (!mapReady) {
      return;
    }
    const points: [number, number][] = [
      ...trail.map(p => [p.longitude, p.latitude] as [number, number]),
      ...located.map(r => [r.longitude, r.latitude] as [number, number]),
    ];
    if (points.length === 0) {
      return;
    }
    const { ne, sw } = boundsOf(points);
    if (ne[0] === sw[0] && ne[1] === sw[1]) {
      cameraRef.current?.setCamera({
        centerCoordinate: ne,
        zoomLevel: DEFAULT_WALK_ZOOM,
        animationMode: 'moveTo',
        animationDuration: 0,
      });
    } else {
      cameraRef.current?.fitBounds(ne, sw, 40, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, fitKey]);

  useEffect(() => {
    if (!mapReady || !focusedId) {
      return;
    }
    const record = located.find(r => r.id === focusedId);
    if (!record) {
      return;
    }
    const zoomedOut = (zoomRef.current ?? 0) < CARD_MIN_ZOOM + 1;
    cameraRef.current?.setCamera({
      centerCoordinate: [record.longitude, record.latitude],
      ...(zoomedOut ? { zoomLevel: CARD_MIN_ZOOM + 2 } : {}),
      animationMode: 'easeTo',
      animationDuration: 400,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedId, mapReady]);

  const handleMapIdle = useCallback(
    (state: { properties?: { zoom?: number } }) => {
      const z = state?.properties?.zoom;
      if (typeof z === 'number') {
        setZoom(z);
      }
    },
    [],
  );

  const handleMapPress = useCallback(() => {
    if (Date.now() - lastFeaturePressRef.current < MAP_PRESS_GUARD_MS) {
      return;
    }
    onMapPress();
  }, [onMapPress]);

  const handleDotPress = (event: { features: Feature[] }) => {
    const feature = event.features[0] as Feature<Point> | undefined;
    const id = feature?.properties?.id as string | undefined;
    const record = located.find(r => r.id === id);
    if (record) {
      lastFeaturePressRef.current = Date.now();
      onMarkerPress(record);
    }
  };

  const cardRecords = useMemo(() => {
    if (zoom === null || zoom < CARD_MIN_ZOOM) {
      return [];
    }
    const base = located.slice(0, MAX_CARDS);
    const focused = focusedId
      ? located.find(r => r.id === focusedId)
      : undefined;
    return focused && !base.includes(focused) ? [...base, focused] : base;
  }, [zoom, located, focusedId]);

  const first = trail[0] ?? located[0];

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        styleURL={MAP_STYLE_URL}
        attributionEnabled={false}
        logoEnabled={false}
        onDidFinishLoadingMap={() => setMapReady(true)}
        onMapIdle={handleMapIdle}
        onPress={handleMapPress}>
        <Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: first
              ? [first.longitude, first.latitude]
              : FALLBACK_CENTER,
            zoomLevel: first ? DEFAULT_WALK_ZOOM : FALLBACK_ZOOM,
          }}
        />

        {trail.length > 1 && (
          <ShapeSource id="walk-trail" shape={trailLine}>
            <LineLayer id="walk-trail-line" style={TRAIL_LINE_STYLE} />
          </ShapeSource>
        )}

        {startShape && (
          <ShapeSource id="walk-start" shape={startShape}>
            <CircleLayer id="walk-start-point" style={START_POINT_STYLE} />
          </ShapeSource>
        )}

        {endShape && (
          <ShapeSource id="walk-end" shape={endShape}>
            <CircleLayer id="walk-end-point" style={END_POINT_STYLE} />
          </ShapeSource>
        )}

        {located.length > 0 && (
          <ShapeSource
            id="walk-fingerprints"
            shape={fingerprintShape}
            onPress={handleDotPress}>
            <CircleLayer
              id="walk-fingerprint-points"
              style={FINGERPRINT_POINT_STYLE}
            />
          </ShapeSource>
        )}

        {cardRecords.map(record => (
          <MarkerView
            key={record.id}
            coordinate={[record.longitude, record.latitude]}
            anchor={{ x: 0.5, y: 1 }}>
            <FingerprintMapCard
              record={record}
              onPress={onMarkerPress}
              focused={record.id === focusedId}
              dimmed={focusedId !== null && record.id !== focusedId}
            />
          </MarkerView>
        ))}
      </MapView>

      {trail.length === 0 && located.length === 0 && (
        <View style={styles.emptyOverlay} pointerEvents="none">
          <Text style={styles.emptyText}>{WALK_MAP_EMPTY_TEXT}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  map: { flex: 1 },
  emptyOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
});
