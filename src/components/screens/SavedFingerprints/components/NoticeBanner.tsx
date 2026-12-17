import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../../../consts';
import type { NoticeState } from '../../../../hooks/useNotice';
import { NOTICE_TOP_OFFSET } from '../consts';

export default function NoticeBanner({
  notice,
}: {
  notice: NoticeState | null;
}) {
  const insets = useSafeAreaInsets();
  if (!notice) {
    return null;
  }
  const failed = notice.tone === 'error';
  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { top: insets.top + NOTICE_TOP_OFFSET }]}
      accessibilityLiveRegion="polite">
      <View style={[styles.pill, failed ? styles.error : styles.success]}>
        <Text style={styles.text}>{notice.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  pill: {
    maxWidth: '100%',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  success: { backgroundColor: COLORS.ink },
  error: { backgroundColor: COLORS.red },
  text: { fontSize: 14, fontWeight: '500', color: COLORS.white },
});
