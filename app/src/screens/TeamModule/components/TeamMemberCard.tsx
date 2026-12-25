import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Phone, Pencil, Trash2 } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Theme } from '../../../constants/theme';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { TeamMember } from '../../../store/reducers/team';
import { SCREENS } from '../../../navigation/constants';
import { formatPhoneNumber } from '../../../utils/phoneUtils';
import { listSize, listText } from '../../VoterModule/listTokens';
import { handleCall, handleWhatsApp } from '../../../utils/linkingUtils';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface TeamMemberCardProps {
  member: TeamMember;
  onEdit?: (member: TeamMember) => void;
  onDelete?: (member: TeamMember) => void;
  canManage?: boolean;
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = memo(({
  member,
  onEdit,
  onDelete,
  canManage = true,
}) => {
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const { styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);

  const contactLine = [
    member.mobile ? formatPhoneNumber(member.mobile) : '',
    member.email || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const boothText =
    member.assignedBoothsCount !== undefined && member.assignedBoothsCount > 0
      ? `${member.assignedBoothsCount} ${member.assignedBoothsCount === 1 ? t('booth') : t('booths')}`
      : '';

  const territoryLine = [member.assignedAcName || '', boothText]
    .filter(Boolean)
    .join(' · ');

  const handlePressCard = () => {
    navigation.navigate(SCREENS.VOLUNTEER_DETAIL, { member });
  };

  const hasActions = Boolean(member.mobile || (canManage && (onEdit || onDelete)));

  return (
    <View style={styles.row}>
      {/* Top Row matching VoterCard / InfluencerCard / FamilyCard / BoothCard */}
      <TouchableOpacity
        style={styles.cardHeader}
        activeOpacity={0.7}
        onPress={handlePressCard}
      >
        <SafeImage
          alt={member.name}
          name={member.name}
          src={member.avatar}
          style={styles.avatar}
          placeholderType="avatar"
          containerStyles={styles.avatar}
        />

        <View style={styles.infoCol}>
          <Text style={styles.nameText} numberOfLines={1}>
            {member.name}
          </Text>
          {Boolean(contactLine) && (
            <Text style={styles.metaText} numberOfLines={1}>
              {contactLine}
            </Text>
          )}
          {Boolean(member.parentLeaderName) && (
            <Text style={styles.captionText} numberOfLines={1}>
              {t('reportsTo')}: {member.parentLeaderName}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Bottom Row: tinted 36×36 actions + territory right caption */}
      {(hasActions || Boolean(territoryLine)) && (
        <View style={styles.bottomRow}>
          <View style={styles.actionsBar}>
            {Boolean(member.mobile) && (
              <>
                <TouchableOpacity
                  hitSlop={4}
                  activeOpacity={0.7}
                  onPress={() => handleCall(member.mobile)}
                  style={[styles.actionBtn, { backgroundColor: '#E8EEFD' }]}
                  accessibilityRole="button"
                  accessibilityLabel={t('call')}
                >
                  <Phone {...({ size: 16, color: '#1E40AF' } as any)} />
                </TouchableOpacity>

                <TouchableOpacity
                  hitSlop={4}
                  activeOpacity={0.7}
                  onPress={() => handleWhatsApp(member.mobile)}
                  style={[styles.actionBtn, { backgroundColor: '#E3F6EA' }]}
                  accessibilityRole="button"
                  accessibilityLabel={t('whatsApp')}
                >
                  <MaterialDesignIcons name="whatsapp" size={16} color="#157A3C" />
                </TouchableOpacity>
              </>
            )}

            {Boolean(canManage && onEdit) && (
              <TouchableOpacity
                hitSlop={4}
                activeOpacity={0.7}
                onPress={() => onEdit!(member)}
                style={[styles.actionBtn, { backgroundColor: '#EEF2FF' }]}
                accessibilityRole="button"
                accessibilityLabel={t('edit')}
              >
                <Pencil {...({ size: 16, color: '#4338CA' } as any)} />
              </TouchableOpacity>
            )}

            {Boolean(canManage && onDelete) && (
              <TouchableOpacity
                hitSlop={4}
                activeOpacity={0.7}
                onPress={() => onDelete!(member)}
                style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
                accessibilityRole="button"
                accessibilityLabel={t('delete')}
              >
                <Trash2 {...({ size: 16, color: '#DC2626' } as any)} />
              </TouchableOpacity>
            )}
          </View>

          {Boolean(territoryLine) && (
            <View style={styles.rightMeta}>
              <Text style={styles.territoryMeta} numberOfLines={1}>
                {territoryLine}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
});

export default TeamMemberCard;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 0.5,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    cardHeader: {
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
    },
    nameText: {
      ...listText.name,
      color: theme.colors.text,
    },
    metaText: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    captionText: {
      ...listText.captionStrong,
      color: theme.colors.primary,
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
    actionBtn: {
      width: listSize.rowControl,
      height: listSize.rowControl,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rightMeta: {
      flex: 1,
      alignItems: 'flex-end',
    },
    territoryMeta: {
      ...listText.captionStrong,
      color: theme.colors.textSecondary,
    },
  });
