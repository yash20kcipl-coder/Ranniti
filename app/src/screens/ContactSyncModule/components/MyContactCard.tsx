import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { listSize, listText } from '../../VoterModule/listTokens';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';
import { formatPhoneNumber } from '../../../utils/phoneUtils';

export interface DeviceContactItem {
  id: string;
  name: string;
  phone: string;
  isMatched?: boolean;
  voterId?: string;
}

interface MyContactCardProps {
  item: DeviceContactItem;
  theme: Theme;
  onPress?: (item: DeviceContactItem) => void;
}

export const MyContactCard: React.FC<MyContactCardProps> = memo(({ item, theme, onPress }) => {
  const { t } = useLanguage();
  const isDark = theme.colors.background === '#0F172A';
  const styles = getStyles(theme, isDark);
  const canOpen = Boolean(item.isMatched && onPress);

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.infoPressable}
        onPress={() => onPress?.(item)}
        disabled={!canOpen}
        activeOpacity={0.7}
        accessibilityRole={canOpen ? 'button' : undefined}
      >
        <SafeImage
          name={item.name}
          placeholderType="avatar"
          style={styles.avatar}
          containerStyles={styles.avatar}
        />

        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <Text style={styles.contactName} numberOfLines={1}>
              {item.name}
            </Text>
            {item.isMatched && (
              <MaterialDesignIcons
                name="check-circle"
                size={14}
                color={isDark ? '#6EE7B7' : '#16A34A'}
              />
            )}
          </View>

          <Text style={styles.phoneText} numberOfLines={1}>
            {formatPhoneNumber(item.phone)}
          </Text>

          {item.isMatched && (
            <Text style={styles.matchedText} numberOfLines={1}>
              {t('matchedVoter')}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {Boolean(item.phone) && (
        <View style={styles.actionsBar}>
          <TouchableOpacity
            hitSlop={4}
            style={[styles.iconBtn, styles.callBtn]}
            onPress={() => openPhoneDialer(item.phone)}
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
            onPress={() => openWhatsAppChat(item.phone)}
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
        </View>
      )}
    </View>
  );
});

const getStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 11,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.colors.border || '#E2E8F0',
      backgroundColor: theme.colors.surface || '#FFFFFF',
    },
    infoPressable: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minWidth: 0,
    },
    avatar: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.avatar / 2,
    },
    infoCol: {
      flex: 1,
      gap: 1,
      minWidth: 0,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    contactName: {
      ...listText.name,
      flexShrink: 1,
      color: theme.colors.text || '#0F172A',
    },
    phoneText: {
      ...listText.caption,
      color: theme.colors.textSecondary || '#64748B',
      fontVariant: ['tabular-nums'],
    },
    matchedText: {
      ...listText.captionStrong,
      color: isDark ? '#6EE7B7' : '#15803D',
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0,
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
  });
