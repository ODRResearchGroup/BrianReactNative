import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, NAME_MAX_LENGTH } from '../../../../consts';
import PillButton from './PillButton';

export default function RenameWalkSheet({
  visible,
  currentName,
  automaticName,
  onCancel,
  onSave,
}: {
  visible: boolean;
  currentName: string | null;
  automaticName: string;
  onCancel: () => void;
  onSave: (name: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setDraft(currentName ?? '');
      setError(null);
      setSaving(false);
    }
  }, [visible, currentName]);

  const save = async () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(draft.trim());
    } catch (err) {
      setError(`Could not save the name. ${String(err)}`);
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityLabel="Close"
        />
        <View style={styles.sheet}>
          <View style={styles.grip} />
          <Text style={styles.heading} accessibilityRole="header">
            Rename walk
          </Text>
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            value={draft}
            onChangeText={text => {
              setDraft(text);
              setError(null);
            }}
            placeholder={automaticName}
            placeholderTextColor={COLORS.muted}
            autoFocus
            maxLength={NAME_MAX_LENGTH}
            returnKeyType="done"
            onSubmitEditing={save}
            accessibilityLabel="Walk name"
          />
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            <Text style={styles.helpText}>
              Leave empty to go back to the automatic name.
            </Text>
          )}
          <View style={styles.buttons}>
            <PillButton label="Cancel" onPress={onCancel} />
            <TouchableOpacity
              style={[styles.solid, saving && styles.disabled]}
              onPress={save}
              disabled={saving}
              accessibilityRole="button">
              <Text style={styles.solidText}>
                {saving ? 'Saving…' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.hintBg,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
    gap: 12,
  },
  grip: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.dashed,
    marginBottom: 4,
  },
  heading: { fontSize: 17, fontWeight: '600', color: COLORS.ink },
  input: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.ink,
  },
  inputError: { borderColor: COLORS.red },
  helpText: { fontSize: 13, lineHeight: 18, color: COLORS.muted },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: COLORS.red,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  solid: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidText: { fontSize: 14, fontWeight: '500', color: COLORS.white },
  disabled: { opacity: 0.5 },
});
