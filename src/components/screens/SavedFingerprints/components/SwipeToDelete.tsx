import React, { useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { COLORS } from '../../../../consts';
import {
  CARD_RADIUS,
  SWIPE_DELETE_THRESHOLD,
  SWIPE_MAX_DRAG,
  SWIPE_START_DISTANCE,
} from '../consts';

type Props = {
  children: React.ReactNode;
  onDelete?: () => void;
};

export default function SwipeToDelete({ children, onDelete }: Props) {
  const translateX = useRef(new Animated.Value(0)).current;
  const [dragging, setDragging] = useState(false);
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;

  const panResponder = useMemo(() => {
    const settle = () =>
      Animated.spring(translateX, {
        toValue: 0,
        bounciness: 4,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) {
          setDragging(false);
        }
      });

    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) =>
        !!onDeleteRef.current &&
        g.dx > SWIPE_START_DISTANCE &&
        Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_, g) =>
        translateX.setValue(Math.min(Math.max(g.dx, 0), SWIPE_MAX_DRAG)),
      onPanResponderRelease: (_, g) => {
        settle();
        if (g.dx >= SWIPE_DELETE_THRESHOLD) {
          onDeleteRef.current?.();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [translateX]);

  const labelOpacity = translateX.interpolate({
    inputRange: [0, SWIPE_DELETE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const labelShift = translateX.interpolate({
    inputRange: [0, SWIPE_DELETE_THRESHOLD],
    outputRange: [-16, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.root}>
      {onDelete && dragging && (
        <View pointerEvents="none" style={styles.reveal}>
          <Animated.View
            style={[
              styles.revealContent,
              {
                opacity: labelOpacity,
                transform: [{ translateX: labelShift }],
              },
            ]}>
            <Trash2 size={20} color={COLORS.red} />
            <Text style={styles.revealText}>Delete</Text>
          </Animated.View>
        </View>
      )}
      <Animated.View
        style={{ transform: [{ translateX }] }}
        {...(onDelete ? panResponder.panHandlers : {})}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderRadius: CARD_RADIUS, overflow: 'hidden' },
  reveal: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.redTint,
  },
  revealContent: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  revealText: { fontSize: 15, fontWeight: '600', color: COLORS.red },
});
