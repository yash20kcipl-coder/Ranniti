import React, { memo } from 'react';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { listSize, listText } from '../../VoterModule/listTokens';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SyncedContactVoter } from '../../../store/reducers/contactSync';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';
import { formatPhoneNumber } from '../../../utils/phoneUtils';

interface SyncedContactCardProps {
  item: SyncedContactVoter;
  theme: Theme;
  onPress?: (item: SyncedContactVoter) => void;
  onRequestUnlink: (item: SyncedContactVoter) => void;
  canEditVoter?: boolean;
  isLoadingEdit?: boolean;
  onRequestEdit?: (item: SyncedContactVoter) => void;
}

export const SyncedContactCard: React.FC<SyncedContactCardProps> = memo(({
  item,
  theme,
  onPress,
  onRequestUnlink,
  canEditVoter = false,
  isLoadingEdit = false,
  onRequestEdit,
}) => {
  const { t } = useLanguage();
  const isDark = theme.colors.background === '#0F172A';
  const styles = getStyles(theme, isDark);

  const phoneToCall = item.mobileNo || item.devicePhone;
  const boothDisplay = item.boothName || (item.boothNo ? `${t('booth')} #${item.boothNo}` : '');
  const englishName = item.englishName || item.name || '';
  const hindiName = item.hindiName || '';
  const primaryName = englishName || hindiName || formatPhoneNumber(item.devicePhone);
  const showNativeName = Boolean(hindiName && englishName && hindiName !== englishName);
  const savedName = item.deviceContactName?.trim();
  const displayPhone = formatPhoneNumber(phoneToCall);

  return (
    <View style={styles.row}>
      {/* Top Info Row */}
      <TouchableOpacity
        style={styles.headerPressable}
        onPress={() => onPress?.(item)}
        disabled={!onPress}
        activeOpacity={0.7}
        accessibilityRole={onPress ? 'button' : undefined}
      >
        <SafeImage
          uri={item.avatar}
          placeholderType="avatar"
          style={styles.avatar}
          containerStyles={styles.avatar}
          name={primaryName}
        />

        <View style={styles.infoCol}>
          <Text style={styles.voterName} numberOfLines={1}>
            {primaryName}
          </Text>

          {showNativeName && (
            <Text style={styles.nativeName} numberOfLines={1}>
              {hindiName}
            </Text>
          )}

          {Boolean(savedName) && (
            <Text style={styles.savedPhoneText} numberOfLines={1}>
              {t('savedInPhone')}: {savedName}
            </Text>
          )}

          {Boolean(displayPhone) && (
            <Text style={styles.phoneText} numberOfLines={1}>
              {displayPhone}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Bottom Row: Icon Actions + Booth/House Info (matches VoterCard) */}
      <View style={styles.bottomRow}>
        <View style={styles.actionsBar}>
          {Boolean(phoneToCall) && (
            <>
              <TouchableOpacity
                hitSlop={4}
                style={[styles.iconBtn, styles.callBtn]}
                onPress={() => openPhoneDialer(phoneToCall)}
                accessibilityRole="button"
                accessibilityLabel={t('call')}
                activeOpacity={0.7}
              >
                <MaterialDesignIcons
                  name="phone"
                  size={16}
                  color={isDark ? '#93C5FD' : '#1E40AF'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                hitSlop={4}
                style={[styles.iconBtn, styles.whatsappBtn]}
                onPress={() => openWhatsAppChat(phoneToCall)}
                accessibilityRole="button"
                accessibilityLabel={t('whatsApp')}
                activeOpacity={0.7}
              >
                <MaterialDesignIcons
                  name="whatsapp"
                  size={16}
                  color={isDark ? '#86EFAC' : '#157A3C'}
                />
              </TouchableOpacity>
            </>
          )}

          {canEditVoter && onRequestEdit && (
            <TouchableOpacity
              hitSlop={4}
              style={[styles.iconBtn, styles.editBtn]}
              onPress={() => onRequestEdit(item)}
              disabled={isLoadingEdit}
              accessibilityRole="button"
              accessibilityLabel={t('edit')}
              activeOpacity={0.7}
            >
              {isLoadingEdit ? (
                <ActivityIndicator size="small" color={isDark ? '#CBD5E1' : '#475569'} />
              ) : (
                <MaterialDesignIcons
                  name="edit"
                  size={16}
                  color={isDark ? '#CBD5E1' : '#475569'}
                />
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            hitSlop={4}
            style={[styles.iconBtn, styles.unlinkBtn]}
            onPress={() => onRequestUnlink(item)}
            accessibilityRole="button"
            accessibilityLabel={t('unlinkContact')}
            activeOpacity={0.7}
          >
            <MaterialDesignIcons
              name="trash"
              size={16}
              color={isDark ? '#FCA5A5' : '#DC2626'}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.metaCol}>
          {Boolean(boothDisplay) && (
            <Text style={styles.boothText} numberOfLines={1}>
              {boothDisplay}
            </Text>
          )}
          {Boolean(item.houseNo) && (
            <Text style={styles.houseText} numberOfLines={1}>
              {t('houseNo')} {item.houseNo}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
});

const getStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    row: {
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: .5,
      borderColor: theme.colors.border || '#E2E8F0',
      backgroundColor: theme.colors.surface || '#FFFFFF',
    },
    headerPressable: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatar: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.avatar / 2,
    },
    infoCol: {
      flex: 1,
      minWidth: 0,
    },
    voterName: {
      ...listText.name,
      color: theme.colors.text || '#0F172A',
    },
    nativeName: {
      ...listText.body,
      color: theme.colors.textSecondary || '#64748B',
    },
    savedPhoneText: {
      ...listText.captionStrong,
      color: isDark ? '#5EEAD4' : '#0F766E',
    },
    phoneText: {
      ...listText.caption,
      color: theme.colors.textSecondary || '#64748B',
      fontVariant: ['tabular-nums'],
    },
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    iconBtn: {
      width: listSize.rowControl,
      height: listSize.rowControl,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
    },
    callBtn: {
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.18)' : '#E8EEFD',
    },
    whatsappBtn: {
      backgroundColor: isDark ? 'rgba(22, 163, 74, 0.18)' : '#E3F6EA',
    },
    editBtn: {
      backgroundColor: isDark ? 'rgba(148, 163, 184, 0.16)' : '#EEF1F6',
    },
    unlinkBtn: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.16)' : '#FEF2F2',
    },
    metaCol: {
      flex: 1,
      alignItems: 'flex-end',
      gap: 1,
    },
    boothText: {
      ...listText.caption,
      textAlign: 'right',
      color: theme.colors.textSecondary || '#64748B',
    },
    houseText: {
      ...listText.captionStrong,
      textAlign: 'right',
      color: theme.colors.text || '#0F172A',
    },
  });
