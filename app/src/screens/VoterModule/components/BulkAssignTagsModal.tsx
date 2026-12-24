import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import {
  Tag,
  X,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  Users,
  Home,
  Check,
} from 'lucide-react-native';
import { Modal } from '../../../components/Modal';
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

  const modes: Array<{
    key: 'add' | 'remove' | 'replace';
    label: string;
    desc: string;
    IconComp: any;
    activeColor: string;
    activeBg: string;
  }> = [
    {
      key: 'add',
      label: t('addTags'),
      desc: t('addTagsDesc'),
      IconComp: PlusCircle,
      activeColor: '#4F46E5',
      activeBg: '#EEF2FF',
    },
    {
      key: 'remove',
      label: t('removeTags'),
      desc: t('removeTagsDesc'),
      IconComp: MinusCircle,
      activeColor: '#DC2626',
      activeBg: '#FEF2F2',
    },
    {
      key: 'replace',
      label: t('replaceTags'),
      desc: t('replaceTagsDesc'),
      IconComp: ArrowLeftRight,
      activeColor: '#D97706',
      activeBg: '#FFFBEB',
    },
  ];

  const activeModeObj = modes.find((m) => m.key === mode) || modes[0];
  const tagOptions = getVoterTagOptions(t);

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={styles.modalCard}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Tag {...({ size: 18, color: theme.colors.primary } as any)} />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>{t('assignTags')}</Text>
              <Text style={styles.subtitle}>
                {selectedCount} {t('votersCount')}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onDismiss} style={styles.closeBtn}>
            <X {...({ size: 20, color: theme.colors.textSecondary } as any)} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* Action Mode Segmented Control */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('actionModeLabel')}</Text>
            <View style={styles.modeGrid}>
              {modes.map((m) => {
                const active = mode === m.key;
                const IconComp = m.IconComp;
                return (
                  <TouchableOpacity
                    key={m.key}
                    activeOpacity={0.8}
                    onPress={() => onModeChange(m.key)}
                    style={[
                      styles.modeChip,
                      active && {
                        borderColor: m.activeColor,
                        backgroundColor: m.activeBg,
                      },
                    ]}
                  >
                    <IconComp
                      {...({ size: 14, color: active ? m.activeColor : theme.colors.textSecondary } as any)}
                    />
                    <Text
                      style={[
                        styles.modeChipText,
                        active && { color: m.activeColor, fontFamily: FontFamily.bodyBold },
                      ]}
                      numberOfLines={1}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.modeHint}>{activeModeObj.desc}</Text>
          </View>

          {/* Tag Cards */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('selectTagsToApply')}</Text>
            <View style={styles.tagList}>
              {tagOptions.map((opt) => {
                const active = selectedTags.includes(opt.id);
                const isBoothTeam = opt.id === 'booth_team';
                const accentColor = isBoothTeam ? '#059669' : '#0284C7';
                const accentBg = isBoothTeam ? '#ECFDF5' : '#F0F9FF';
                const accentBorder = isBoothTeam ? '#A7F3D0' : '#BAE6FD';
                const desc = isBoothTeam ? t('boothTeamDesc') : t('villageLeaderDesc');
                const TagIcon = isBoothTeam ? Users : Home;

                return (
                  <TouchableOpacity
                    key={opt.id}
                    activeOpacity={0.8}
                    onPress={() => onToggleTag(opt.id)}
                    style={[
                      styles.tagCard,
                      active && {
                        borderColor: accentColor,
                        backgroundColor: accentBg,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.tagIconBox,
                        {
                          backgroundColor: active ? '#FFFFFF' : accentBg,
                          borderColor: accentBorder,
                        },
                      ]}
                    >
                      <TagIcon {...({ size: 18, color: accentColor } as any)} />
                    </View>

                    <View style={styles.tagTextCol}>
                      <Text style={[styles.tagTitle, active && { color: accentColor }]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.tagDesc}>{desc}</Text>
                    </View>

                    <View
                      style={[
                        styles.checkCircle,
                        active && {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        },
                      ]}
                    >
                      {active && <Check {...({ size: 13, color: '#FFFFFF' } as any)} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Footer Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onDismiss} disabled={loading}>
              <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.submitBtn,
                mode === 'remove' && { backgroundColor: '#DC2626' },
                loading && styles.submitBtnDisabled,
              ]}
              onPress={onConfirm}
              disabled={loading}
            >
              <Text style={[styles.submitBtnText, loading && { opacity: 0 }]}>
                {mode === 'remove' ? t('removeTags') : t('applyTagsBtn')}
              </Text>
              {loading && (
                <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]} pointerEvents="none">
                  <ActivityIndicator size="small" color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    modalCard: {
      width: '92%',
      maxWidth: 420,
      padding: 18,
      borderRadius: 16,
    },
    container: {
      width: '100%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    headerIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextWrap: {
      flex: 1,
    },
    title: {
      fontSize: rfValue(16),
      fontFamily: FontFamily.heading,
      color: theme.colors.text,
    },
    subtitle: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.body,
      color: theme.colors.textSecondary,
      marginTop: 1,
    },
    closeBtn: {
      padding: 4,
    },
    body: {
      width: '100%',
      gap: 16,
    },
    section: {
      width: '100%',
      gap: 8,
    },
    sectionLabel: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.bodyBold,
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    modeGrid: {
      flexDirection: 'row',
      gap: 8,
    },
    modeChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingVertical: 10,
      paddingHorizontal: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    modeChipText: {
      fontSize: rfValue(11.5),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
    },
    modeHint: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.body,
      color: theme.colors.textSecondary,
    },
    tagList: {
      gap: 10,
    },
    tagCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    tagIconBox: {
      width: 40,
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    tagTitle: {
      fontSize: rfValue(13.5),
      fontFamily: FontFamily.bodyBold,
      color: theme.colors.text,
    },
    tagDesc: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.body,
      color: theme.colors.textSecondary,
    },
    checkCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
    },
    cancelBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
    },
    submitBtn: {
      flex: 2,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
    },
    submitBtnDisabled: {
      opacity: 0.6,
    },
    submitBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.bodyBold,
      color: '#FFFFFF',
    },
  });
