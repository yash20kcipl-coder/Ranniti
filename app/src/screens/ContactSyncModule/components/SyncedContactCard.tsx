import React from 'react';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { getShadow } from '../../../utils/shadow';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { SafeImage } from '../../../components/SafeImage';
import { Phone, MessageCircle, Trash2, Pencil } from 'lucide-react-native';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SyncedContactVoter } from '../../../store/reducers/contactSync';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';
import { formatPhoneNumber } from '../../../utils/phoneUtils';

interface SyncedContactCardProps {
  item: SyncedContactVoter;
  theme: Theme;
  onRequestUnlink: (item: SyncedContactVoter) => void;
  canEditVoter?: boolean;
  onRequestEdit?: (item: SyncedContactVoter) => void;
}

export const SyncedContactCard: React.FC<SyncedContactCardProps> = ({
  item,
  theme,
  onRequestUnlink,
  canEditVoter = false,
  onRequestEdit,
}) => {
  const { t } = useLanguage();
  const styles = getStyles(theme);

  const phoneToCall = item.mobileNo || item.devicePhone;
  const boothDisplay = item.boothName || (item.boothNo ? `${t('booth')} #${item.boothNo}` : '');
  const englishName = item.englishName || item.name || '';
  const hindiName = item.hindiName || '';
  const voterDisplayName =
    englishName && hindiName && englishName !== hindiName
      ? `${englishName} (${hindiName})`
      : englishName || hindiName;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <SafeImage
          uri={item.avatar}
          placeholderType="avatar"
          style={styles.avatar}
          name={englishName || hindiName}
        />

        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <View style={styles.phoneBadge}>
              <Text style={styles.phoneBadgeLabel}>{t('phoneBookName')}</Text>
            </View>
            <Text style={styles.contactName} numberOfLines={1}>
              {item.deviceContactName || formatPhoneNumber(item.devicePhone)}
            </Text>
            {Boolean(item.voterType) && (
              <View style={styles.voterTypeBadge}>
                <Text style={styles.voterTypeBadgeText}>{item.voterType}</Text>
              </View>
            )}
          </View>

          <View style={styles.voterRollRow}>
            <Text style={styles.voterRollLabel}>{t('voterRollName')}:</Text>
            <Text style={styles.voterName} numberOfLines={1}>
              {voterDisplayName}
            </Text>
          </View>

          <Text style={styles.voterSub} numberOfLines={1}>
            {formatPhoneNumber(item.devicePhone)} | EPIC: {item.epicNo}
          </Text>

          {Boolean(boothDisplay || item.houseNo) && (
            <Text style={styles.boothText} numberOfLines={1}>
              {boothDisplay}
              {Boolean(boothDisplay && item.houseNo) && ' • '}
              {item.houseNo ? `H.No: ${item.houseNo}` : ''}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.unlinkBtn}
          onPress={() => onRequestUnlink(item)}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Trash2 {...({ size: 15, color: '#EF4444' } as any)} />
        </TouchableOpacity>
      </View>

      <View style={styles.actionsBar}>
        {Boolean(phoneToCall) && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openPhoneDialer(phoneToCall)}
            activeOpacity={0.8}
          >
            <Phone {...({ size: 14, color: '#2563EB' } as any)} />
            <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>{t('call')}</Text>
          </TouchableOpacity>
        )}

        {Boolean(phoneToCall) && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openWhatsAppChat(phoneToCall)}
            activeOpacity={0.8}
          >
            <MessageCircle {...({ size: 14, color: '#16A34A' } as any)} />
            <Text style={[styles.actionBtnText, { color: '#16A34A' }]}>{t('whatsApp')}</Text>
          </TouchableOpacity>
        )}

        {canEditVoter && onRequestEdit && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => onRequestEdit(item)}
            activeOpacity={0.8}
          >
            <Pencil {...({ size: 13, color: '#4F46E5' } as any)} />
            <Text style={[styles.actionBtnText, { color: '#4F46E5' }]}>{t('edit')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface || '#FFFFFF',
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.colors.border || '#E2E8F0',
      gap: 10,
      ...getShadow(2, '#000000', 0.04),
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    infoCol: {
      gap: 2,
      flex: 1,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    contactName: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(14),
      color: theme.colors.text || '#0F172A',
      flex: 1,
    },
    phoneBadge: {
      backgroundColor: '#F0FDF4',
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: '#BBF7D0',
    },
    phoneBadgeLabel: {
      fontFamily: FontFamily.bodyBold,
      fontSize: rfValue(9),
      color: '#15803D',
    },
    voterRollRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    voterRollLabel: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary || '#64748B',
    },
    voterTypeBadge: {
      backgroundColor: '#EFF6FF',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    voterTypeBadgeText: {
      fontFamily: FontFamily.bodyBold,
      fontSize: rfValue(10),
      color: '#1E40AF',
    },
    voterName: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(12),
      color: theme.colors.text || '#334155',
    },
    voterSub: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary || '#64748B',
    },
    boothText: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(10),
      color: '#2563EB',
    },
    unlinkBtn: {
      padding: 4,
      borderRadius: 6,
      backgroundColor: '#FEF2F2',
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingTop: 4,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border || '#F1F5F9',
    },
    actionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    actionBtnText: {
      fontFamily: FontFamily.bodyBold,
      fontSize: rfValue(11),
    },
  });
