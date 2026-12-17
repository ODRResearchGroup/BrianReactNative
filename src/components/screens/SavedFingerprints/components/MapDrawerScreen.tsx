import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronUp } from 'lucide-react-native';
import { COLORS } from '../../../../consts';
import { COLLAPSED_HEIGHT, TAP_SLOP } from '../consts';
import type { SnapName, SnapPoints } from '../types';
import { clampHeight, nearestSnap, snapPointsFor } from '../utils';

type Props = {
  title: string;
  onBack: () => void;
  titleAction?: React.ReactNode;
  map: React.ReactNode;
  heading: string;
  subheading?: string;
  leading?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

export default function MapDrawerScreen({
  title,
  onBack,
  titleAction,
  map,
  heading,
  subheading,
  leading,
  footer,
  children,
}: Props) {
  const [bodyHeight, setBodyHeight] = useState(0);
  const [snap, setSnap] = useState<SnapName>('full');
  const points: SnapPoints = snapPointsFor(bodyHeight);

  const height = useRef(new Animated.Value(COLLAPSED_HEIGHT)).current;
  const heightNow = useRef(COLLAPSED_HEIGHT);
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const snapRef = useRef<SnapName>('full');
  const dragStart = useRef(0);

  useEffect(() => {
    const id = height.addListener(({ value }) => {
      heightNow.current = value;
    });
    return () => height.removeListener(id);
  }, [height]);

  useEffect(() => {
    if (bodyHeight > 0) {
      height.setValue(pointsRef.current[snapRef.current]);
    }
  }, [bodyHeight, height]);

  const settle = (name: SnapName) => {
    snapRef.current = name;
    setSnap(name);
    Animated.spring(height, {
      toValue: pointsRef.current[name],
      useNativeDriver: false,
      bounciness: 0,
      speed: 20,
    }).start();
  };

  const toggleFold = () => {
    settle(snapRef.current === 'collapsed' ? 'full' : 'collapsed');
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        height.stopAnimation();
        dragStart.current = heightNow.current;
      },
      onPanResponderMove: (_, g) => {
        height.setValue(
          clampHeight(dragStart.current - g.dy, pointsRef.current),
        );
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dy) < TAP_SLOP) {
          toggleFold();
          return;
        }
        const releasedAt = clampHeight(
          dragStart.current - g.dy,
          pointsRef.current,
        );
        settle(nearestSnap(releasedAt, g.vy, pointsRef.current));
      },
      onPanResponderTerminate: () => settle(snapRef.current),
    }),
  ).current;

  const folded = snap === 'collapsed';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View
        style={styles.body}
        onLayout={event => setBodyHeight(event.nativeEvent.layout.height)}>
        <View style={styles.map}>{map}</View>

        <View style={styles.floating} pointerEvents="box-none">
          <TouchableOpacity
            onPress={onBack}
            style={[styles.floatCircle, styles.shadow]}
            accessibilityRole="button"
            accessibilityLabel="Back">
            <ChevronLeft size={22} color={COLORS.ink} />
          </TouchableOpacity>
          <View style={[styles.titlePill, styles.shadow]}>
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
            {titleAction}
          </View>
          <View style={styles.floatSpacer} />
        </View>

        <Animated.View style={[styles.drawer, styles.shadow, { height }]}>
          <View
            style={styles.gripArea}
            {...panResponder.panHandlers}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={folded ? 'Show details' : 'Hide details'}
            accessibilityHint="Drag up or down, or tap to fold the details">
            <View style={styles.grip} />
          </View>

          <TouchableOpacity
            onPress={toggleFold}
            activeOpacity={0.7}
            style={styles.drawerHeader}
            accessibilityRole="button"
            accessibilityLabel={folded ? 'Show details' : 'Hide details'}
            accessibilityState={{ expanded: !folded }}>
            {leading}
            <View style={styles.headingText}>
              <Text style={styles.heading} numberOfLines={1}>
                {heading}
              </Text>
              {!!subheading && (
                <Text style={styles.subheading} numberOfLines={1}>
                  {subheading}
                </Text>
              )}
            </View>
            <View style={styles.chevron}>
              {folded ? (
                <ChevronUp size={18} color={COLORS.ink} />
              ) : (
                <ChevronDown size={18} color={COLORS.ink} />
              )}
            </View>
          </TouchableOpacity>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              footer ? styles.contentAboveFooter : null,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </Animated.View>

        {footer}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { flex: 1 },
  map: { flex: 1, overflow: 'hidden', backgroundColor: COLORS.bg },
  shadow: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  floating: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floatCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePill: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  titleText: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.ink,
  },
  floatSpacer: { width: 44 },
  drawer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  gripArea: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grip: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.dashed,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
  },
  headingText: { flex: 1, gap: 2 },
  heading: { fontSize: 18, fontWeight: '600', color: COLORS.ink },
  subheading: { fontSize: 14, color: COLORS.muted },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 20 },
  contentAboveFooter: { paddingBottom: 170 },
});
