import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Modal } from '../../../components/Modal';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { getVoterTagOptions } from '../../../constants/dropdownOptions';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { Theme } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';

export interface BulkAssignTagsModalProps {
  visible: boolean;
  onDismiss: () => void;
  selectedCount: number;
  mode: 'add' | 'remove' | 'replace';
  onModeChange: (mode: 'add' | 'remove' | 'replace') => void;
  selectedTags: string[];
  onToggleTag: (tagId: string) => void;
  loading?: boolean;
  onConfirm: () => void;
}

export const BulkAssignTagsModal: React.FC<BulkAssignTagsModalProps> = ({
  visible,
  onDismiss,
  selectedCount,
  mode,
  onModeChange,
  selectedTags,
  onToggleTag,
  loading = false,
  onConfirm,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme(createStyles);

  const modes: Array<{ key: 'add' | 'remove' | 'replace'; label: string }> = [
    { key: 'add', label: t('addTags') },
    { key: 'remove', label: t('removeTags') },
    { key: 'replace', label: t('replaceTags') },
  ];

  const tagOptions = getVoterTagOptions(t);

  return (
    <Modal visible={visible} position="bottom" onDismiss={onDismiss}>
      <View style={styles.sheetHandleWrap}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
      </View>

      {/* Mode Selector + Selected Count */}
      <View style={styles.modeSection}>
        <View style={styles.modeHeaderRow}>
          <Text style={styles.sectionLabel}>{t('actionModeLabel')}</Text>
          <Text style={styles.countText}>
            {selectedCount} {t('votersCount')}
          </Text>
        </View>
        <View style={styles.segmentedBar}>
          {modes.map((m) => {
            const active = mode === m.key;
            const activeColor = m.key === 'remove' ? theme.colors.error : theme.colors.primary;
            return (
              <TouchableOpacity
                key={m.key}
                activeOpacity={0.75}
                onPress={() => onModeChange(m.key)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && { color: activeColor, fontFamily: FontFamily.bold },
                  ]}
                  numberOfLines={1}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Flat Tag Rows */}
      <View style={styles.tagList}>
        {tagOptions.map((opt, idx) => {
          const active = selectedTags.includes(opt.id);
          const isLast = idx === tagOptions.length - 1;
          const iconName = opt.id === 'booth_team' ? 'users' : 'home';

          return (
            <TouchableOpacity
              key={opt.id}
              activeOpacity={0.75}
              onPress={() => onToggleTag(opt.id)}
              style={[
                styles.tagRow,
                {
                  backgroundColor: active ? theme.colors.vegBackground : theme.colors.surface,
                  borderBottomWidth: isLast ? 0 : 1,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.tagIconWrap}>
                <MaterialDesignIcons
                  name={iconName}
                  size={16}
                  color={active ? theme.colors.primary : theme.colors.textSecondary}
                />
              </View>

              <Text
                style={[
                  styles.tagLabel,
                  active && { color: theme.colors.primary, fontFamily: FontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {opt.label}
              </Text>

              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: active ? theme.colors.primary : 'transparent',
                  },
                ]}
              >
                {active && <MaterialDesignIcons name="check" size={13} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onDismiss}
          disabled={loading}
          activeOpacity={0.75}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.submitBtn,
            mode === 'remove' && { backgroundColor: theme.colors.error },
            loading && styles.submitBtnDisabled,
          ]}
          onPress={onConfirm}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={[styles.submitBtnText, loading && styles.hiddenText]}>
            {mode === 'remove' ? t('removeTags') : t('applyTagsBtn')}
          </Text>
          {loading && (
            <View style={styles.spinnerOverlay} pointerEvents="none">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    sheetHandleWrap: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 6,
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
    },
    modeSection: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 10,
      gap: 8,
    },
    modeHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionLabel: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.bold,
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    countText: {
      fontSize: rfValue(11.5),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    segmentedBar: {
      flexDirection: 'row',
      backgroundColor: theme.colors.inputBackground,
      borderRadius: 9,
      padding: 3,
      gap: 3,
    },
    segmentBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      borderRadius: 7,
    },
    segmentBtnActive: {
      backgroundColor: theme.colors.surface,
    },
    segmentText: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
    },
    tagList: {
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    tagRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    tagIconWrap: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: theme.colors.inputBackground,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagLabel: {
      flex: 1,
      fontSize: rfValue(13.5),
      fontFamily: FontFamily.medium,
      color: theme.colors.text,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 6,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    cancelBtn: {
      flex: 1,
      height: 42,
      borderRadius: 10,
      backgroundColor: theme.colors.inputBackground,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.bold,
      color: theme.colors.textSecondary,
    },
    submitBtn: {
      flex: 2,
      height: 42,
      borderRadius: 10,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitBtnDisabled: {
      opacity: 0.6,
    },
    submitBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.bold,
      color: '#FFFFFF',
    },
    hiddenText: {
      opacity: 0,
    },
    spinnerOverlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
