import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../../../../consts';
import type { Filters, MediaFilter } from '../types';
import { isInvalidDate } from '../utils';
import FilterField from './FilterField';
import Segmented from './Segmented';

export default function FilterPanel({
  filters,
  canClear,
  onChange,
  onClear,
}: {
  filters: Filters;
  canClear: boolean;
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  onClear: () => void;
}) {
  const dateFromInvalid = isInvalidDate(filters.dateFrom);
  const dateToInvalid = isInvalidDate(filters.dateTo);

  return (
    <View style={styles.panel}>
      <FilterField label="Note">
        <TextInput
          style={styles.input}
          value={filters.note}
          onChangeText={text => onChange('note', text)}
          placeholder="Text in the note"
          placeholderTextColor={COLORS.muted}
          autoCorrect={false}
          accessibilityLabel="Filter by note"
        />
      </FilterField>

      <FilterField label="Media">
        <Segmented<MediaFilter>
          value={filters.media}
          onChange={value => onChange('media', value)}
          options={[
            { value: 'all', label: 'All' },
            { value: 'photo', label: 'Photo' },
            { value: 'none', label: 'No photo' },
          ]}
        />
      </FilterField>

      <View style={styles.dateRow}>
        <View style={styles.dateColumn}>
          <FilterField label="From">
            <TextInput
              style={[styles.input, dateFromInvalid && styles.inputError]}
              value={filters.dateFrom}
              onChangeText={text => onChange('dateFrom', text)}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.muted}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              accessibilityLabel="From date"
            />
          </FilterField>
        </View>
        <View style={styles.dateColumn}>
          <FilterField label="To">
            <TextInput
              style={[styles.input, dateToInvalid && styles.inputError]}
              value={filters.dateTo}
              onChangeText={text => onChange('dateTo', text)}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.muted}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              accessibilityLabel="To date"
            />
          </FilterField>
        </View>
      </View>
      {(dateFromInvalid || dateToInvalid) && (
        <Text style={styles.errorText}>
          Use the format YYYY-MM-DD, e.g. 2026-09-25
        </Text>
      )}

      <TouchableOpacity
        style={[styles.clearButton, !canClear && styles.clearOff]}
        onPress={onClear}
        disabled={!canClear}
        accessibilityRole="button">
        <Text style={styles.clearText}>Clear filters</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 14,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.ink,
  },
  inputError: { borderColor: COLORS.red, backgroundColor: COLORS.surface },
  errorText: { fontSize: 13, fontWeight: '500', color: COLORS.red },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateColumn: { flex: 1 },
  clearButton: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearOff: { opacity: 0.4 },
  clearText: { fontSize: 14, fontWeight: '500', color: COLORS.green },
});
