import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SlidersHorizontal, Search } from 'lucide-react-native';
import { COLORS } from '../../../../consts';

export default function SearchBar({
  value,
  onChangeText,
  filterCount,
  panelOpen,
  onTogglePanel,
}: {
  value: string;
  onChangeText: (value: string) => void;
  filterCount: number;
  panelOpen: boolean;
  onTogglePanel: () => void;
}) {
  const highlighted = panelOpen || filterCount > 0;
  return (
    <View style={styles.row}>
      <View style={styles.box}>
        <Search size={16} color={COLORS.muted} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder="Search walks and fingerprints"
          placeholderTextColor={COLORS.muted}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search by name"
        />
      </View>
      <TouchableOpacity
        style={[styles.filterButton, highlighted && styles.filterButtonOn]}
        onPress={onTogglePanel}
        accessibilityRole="button"
        accessibilityState={{ expanded: panelOpen }}
        accessibilityLabel={panelOpen ? 'Hide filters' : 'Show filters'}>
        <SlidersHorizontal
          size={16}
          color={highlighted ? COLORS.white : COLORS.ink}
        />
        <Text style={[styles.filterText, highlighted && styles.filterTextOn]}>
          Filters
        </Text>
        {filterCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{filterCount}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  input: { flex: 1, fontSize: 16, color: COLORS.ink, paddingVertical: 8 },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.dashed,
    backgroundColor: COLORS.surface,
  },
  filterButtonOn: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  filterText: { fontSize: 14, fontWeight: '500', color: COLORS.ink },
  filterTextOn: { color: COLORS.white },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: COLORS.green },
});
