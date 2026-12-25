import React, { memo } from 'react';
import {
  View,
  Text,
  Platform,
  UIManager,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
} from 'react-native';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { listSize, listText } from '../../VoterModule/listTokens';
import type { FamilyGroup } from '../../../store/reducers/familyMapping';
import { Home, Phone, ChevronUp, ChevronDown } from 'lucide-react-native';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface FamilyCardProps {
  item: FamilyGroup;
  isExpanded: boolean;
  onToggle: (familyId: string) => void;
}

export const FamilyCard: React.FC<FamilyCardProps> = memo(({
  item,
  isExpanded,
  onToggle,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);

  const members = item.members || [];
  const totalCount = item.totalMembers || members.length;
  const headDisplayName = item.headName || item.headLocalName || '';
  const headNativeSub =
    item.headLocalName && item.headName && item.headLocalName !== item.headName
      ? item.headLocalName
      : '';

  const handleToggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onToggle(item.familyId);
  };

  return (
    <View style={styles.row}>
      {/* Top Row matching VoterCard / InfluencerCard */}
      <View style={styles.cardHeader}>
        <TouchableOpacity
          style={styles.personPressable}
          activeOpacity={0.7}
          onPress={handleToggle}
        >
          <View style={styles.avatarWrap}>
            <SafeImage
              name={headDisplayName}
              alt={headDisplayName}
              src={item.headPhoto}
              placeholderType="avatar"
              style={styles.avatar}
              containerStyles={styles.avatar}
            />
            <View style={styles.homeDot}>
              <Home {...({ size: 9, color: '#FFFFFF' } as any)} />
            </View>
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.nameText} numberOfLines={1}>
              {headDisplayName}
            </Text>
            {Boolean(headNativeSub) && (
              <Text style={styles.nativeName} numberOfLines={1}>
                {headNativeSub}
              </Text>
            )}
            {Boolean(item.address) && (
              <Text style={styles.metaText} numberOfLines={1}>
                {item.address}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Right slot: member count + expand chevron */}
        <TouchableOpacity
          style={styles.countToggle}
          activeOpacity={0.7}
          onPress={handleToggle}
          accessibilityRole="button"
          accessibilityLabel={`${t('familyMembers')} ${totalCount}`}
        >
          <View style={styles.countTexts}>
            <Text style={styles.countNumber}>{totalCount.toLocaleString()}</Text>
            <Text style={styles.countCaption} numberOfLines={1}>
              {t('votersCount')}
            </Text>
          </View>
          {isExpanded ? (
            <ChevronUp {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
          ) : (
            <ChevronDown {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
          )}
        </TouchableOpacity>
      </View>

      {/* Bottom Row matching VoterCard / InfluencerCard (no phone number text) */}
      {(Boolean(item.headMobile) || Boolean(item.headEpic)) && (
        <View style={styles.bottomRow}>
          <View style={styles.actionsBar}>
            {Boolean(item.headMobile) && (
              <>
                <TouchableOpacity
                  hitSlop={4}
                  activeOpacity={0.7}
                  style={[styles.actionBtn, { backgroundColor: '#E8EEFD' }]}
                  onPress={() => openPhoneDialer(item.headMobile)}
                  accessibilityRole="button"
                  accessibilityLabel={t('call')}
                >
                  <Phone {...({ size: 16, color: '#1E40AF' } as any)} />
                </TouchableOpacity>

                <TouchableOpacity
                  hitSlop={4}
                  activeOpacity={0.7}
                  style={[styles.actionBtn, { backgroundColor: '#E3F6EA' }]}
                  onPress={() => openWhatsAppChat(item.headMobile)}
                  accessibilityRole="button"
                  accessibilityLabel={t('whatsApp')}
                >
                  <MaterialDesignIcons name="whatsapp" size={16} color="#157A3C" />
                </TouchableOpacity>
              </>
            )}
          </View>

          <View style={styles.rightMeta}>
            {Boolean(item.headEpic) && (
              <Text style={styles.epicMeta} numberOfLines={1}>
                {item.headEpic}
              </Text>
            )}
          </View>
        </View>
      )}

      {/* Expanded Members List (clean indented flat rows) */}
      {isExpanded && (
        <View style={styles.expandedList}>
          {members.length === 0 ? (
            <Text style={styles.emptyText}>
              {t('noFamilyMembersFound')}
            </Text>
          ) : (
            members.map((member, index) => {
              const mName = member.engName || member.name;
              const mNative = member.name && member.engName && member.name !== member.engName ? member.name : '';
              const mMeta = [
                member.epicNo,
                member.age ? `${member.age} ${t('years')}` : '',
                member.gender || '',
              ]
                .filter(Boolean)
                .join(' · ');
              const isLast = index === members.length - 1;

              return (
                <View
                  key={member.id}
                  style={[styles.subRow, !isLast && styles.subRowBorder]}
                >
                  <SafeImage
                    name={mName}
                    alt={mName}
                    src={member.avatar}
                    placeholderType="avatar"
                    style={styles.subAvatar}
                    containerStyles={styles.subAvatar}
                  />
                  <View style={styles.subInfo}>
                    <Text style={styles.subName} numberOfLines={1}>
                      {mName}
                    </Text>
                    {Boolean(mNative) && (
                      <Text style={styles.subCaption} numberOfLines={1}>
                        {mNative}
                      </Text>
                    )}
                    {Boolean(mMeta) && (
                      <Text style={styles.subCaption} numberOfLines={1}>
                        {mMeta}
                      </Text>
                    )}
                  </View>

                  {Boolean(member.mobile) && (
                    <View style={styles.subActions}>
                      <TouchableOpacity
                        hitSlop={6}
                        activeOpacity={0.7}
                        style={[styles.subActionBtn, { backgroundColor: '#E8EEFD' }]}
                        onPress={() => openPhoneDialer(member.mobile)}
                        accessibilityRole="button"
                        accessibilityLabel={t('call')}
                      >
                        <Phone {...({ size: 14, color: '#1E40AF' } as any)} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        hitSlop={6}
                        activeOpacity={0.7}
                        style={[styles.subActionBtn, { backgroundColor: '#E3F6EA' }]}
                        onPress={() => openWhatsAppChat(member.mobile)}
                        accessibilityRole="button"
                        accessibilityLabel={t('whatsApp')}
                      >
                        <MaterialDesignIcons name="whatsapp" size={14} color="#157A3C" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
});

export default FamilyCard;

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
    personPressable: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatarWrap: {
      position: 'relative',
    },
    avatar: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.avatar / 2,
    },
    homeDot: {
      position: 'absolute',
      bottom: -1,
      right: -1,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: '#D97706',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: theme.colors.surface,
    },
    infoCol: {
      flex: 1,
    },
    nameText: {
      ...listText.name,
      color: theme.colors.text,
    },
    nativeName: {
      ...listText.body,
      color: theme.colors.textSecondary,
    },
    metaText: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    countToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: listSize.rowControl,
    },
    countTexts: {
      alignItems: 'flex-end',
    },
    countNumber: {
      ...listText.name,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    countCaption: {
      ...listText.caption,
      color: theme.colors.textSecondary,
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
    epicMeta: {
      ...listText.captionStrong,
      color: theme.colors.textSecondary,
    },
    expandedList: {
      marginTop: 4,
      marginLeft: 12,
      paddingLeft: 12,
      borderLeftWidth: 2,
      borderLeftColor: theme.colors.primary,
    },
    emptyText: {
      ...listText.caption,
      color: theme.colors.textSecondary,
      paddingVertical: 10,
    },
    subRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 8,
    },
    subAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
    },
    subRowBorder: {
      borderBottomWidth: 0.5,
      borderBottomColor: theme.colors.border,
    },
    subInfo: {
      flex: 1,
    },
    subName: {
      ...listText.name,
      color: theme.colors.text,
    },
    subCaption: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    subActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    subActionBtn: {
      width: 32,
      height: 32,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
