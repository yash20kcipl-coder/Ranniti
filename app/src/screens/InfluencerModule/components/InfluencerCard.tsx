import {
  View,
  Text,
  Platform,
  UIManager,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  ActivityIndicator,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { useAppTheme } from '../../../hooks/useAppTheme';
import React, { useState, useEffect, memo } from 'react';
import { SafeImage } from '../../../components/SafeImage';
import { listSize, listText } from '../../VoterModule/listTokens';
import { SocialInfluencer } from '../../../store/reducers/influencers';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';
import { fetchInfluencedVotersAction } from '../../../store/actions/influencers';
import { Phone, Trash2, UserPlus, UserMinus, ChevronDown, ChevronUp, Info, Star, } from 'lucide-react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface InfluencerCardProps {
  item: SocialInfluencer;
  onDeleteExternal?: (item: SocialInfluencer) => void;
  onAssignVoters?: (item: SocialInfluencer) => void;
  onUnassignVoter?: (voter: any, influencer: SocialInfluencer) => void;
  refreshTick?: number;
}

export const InfluencerCard: React.FC<InfluencerCardProps> = memo(({
  item,
  onDeleteExternal,
  onAssignVoters,
  onUnassignVoter,
  refreshTick = 0,
}) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const [isExpanded, setIsExpanded] = useState(false);
  const [loadedVoters, setLoadedVoters] = useState<any[] | null>(null);
  const [loadingVoters, setLoadingVoters] = useState(false);
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);

  const voters = loadedVoters ?? item.influencedVoters ?? [];
  const totalInfluenced = item.influencedVotersCount || voters.length;
  const displayName = item.englishName || item.name;
  const nativeName = item.hindiName && displayName && item.hindiName !== displayName ? item.hindiName : '';

  const tagParts: string[] = [];
  if (item.isExternal) tagParts.push(t('externalBadge'));
  if (item.socialInfluencerScope === 'ac') tagParts.push(t('acWise'));
  if (item.isFamilyInfluencer) tagParts.push(t('familyHead'));
  const tagLine = tagParts.join(' · ');

  const metaParts: string[] = [];
  if (item.profession) metaParts.push(item.profession);
  if (item.influenceArea) metaParts.push(item.influenceArea);
  const metaLine = metaParts.join(' · ');

  const partyShortName = item.partyAbbreviation || item.supportingParty || '';
  const isUndecided = !partyShortName || partyShortName.trim().toLowerCase() === 'undecided';

  useEffect(() => {
    if (refreshTick > 0 && isExpanded) {
      setLoadingVoters(true);
      dispatch(fetchInfluencedVotersAction(item.id))
        .then((fetched: any[]) => setLoadedVoters(fetched || []))
        .catch(() => { })
        .finally(() => setLoadingVoters(false));
    } else if (refreshTick > 0) {
      setLoadedVoters(null);
    }
  }, [refreshTick]);

  const handleToggleExpand = async () => {
    const nextExpanded = !isExpanded;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(nextExpanded);

    if (nextExpanded && loadedVoters === null && voters.length === 0) {
      try {
        setLoadingVoters(true);
        const fetched = await dispatch(fetchInfluencedVotersAction(item.id));
        setLoadedVoters(fetched || []);
      } catch {
        setLoadedVoters([]);
      } finally {
        setLoadingVoters(false);
      }
    }
  };

  return (
    <View style={styles.row}>
      {/* Top Row matching VoterCard.cardHeader */}
      <View style={styles.cardHeader}>
        <TouchableOpacity
          style={styles.personPressable}
          activeOpacity={0.7}
          onPress={handleToggleExpand}
        >
          <View style={styles.avatarWrap}>
            <SafeImage
              placeholderType="avatar"
              style={styles.avatar}
              containerStyles={styles.avatar}
              name={displayName}
              src={item.photo || item.avatar}
              alt={displayName}
            />
            <View style={styles.starDot}>
              <Star {...({ size: 9, color: '#FFFFFF', fill: '#FFFFFF' } as any)} />
            </View>
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.nameText} numberOfLines={1}>
              {displayName}
            </Text>
            {Boolean(nativeName) && (
              <Text style={styles.nativeName} numberOfLines={1}>
                {nativeName}
              </Text>
            )}
            {Boolean(tagLine) && (
              <Text style={styles.tagText} numberOfLines={1}>
                {tagLine}
              </Text>
            )}
            {Boolean(metaLine) && (
              <Text style={styles.metaText} numberOfLines={1}>
                {metaLine}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Right slot: influenced voters count + chevron (matches VoterCard.partyTag placement) */}
        <TouchableOpacity
          style={styles.countToggle}
          activeOpacity={0.7}
          onPress={handleToggleExpand}
          accessibilityRole="button"
          accessibilityLabel={`${t('influencedVoters')} ${totalInfluenced}`}
        >
          <View style={styles.countTexts}>
            <Text style={styles.countNumber}>{totalInfluenced.toLocaleString()}</Text>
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

      {/* Bottom Row matching VoterCard.bottomRow */}
      <View style={styles.bottomRow}>
        <View style={styles.actionsBar}>
          {Boolean(item.mobile) && (
            <>
              <TouchableOpacity
                hitSlop={4}
                activeOpacity={0.7}
                style={[styles.actionBtn, { backgroundColor: '#E8EEFD' }]}
                onPress={() => openPhoneDialer(item.mobile)}
                accessibilityRole="button"
                accessibilityLabel={t('call')}
              >
                <Phone {...({ size: 16, color: '#1E40AF' } as any)} />
              </TouchableOpacity>

              <TouchableOpacity
                hitSlop={4}
                activeOpacity={0.7}
                style={[styles.actionBtn, { backgroundColor: '#E3F6EA' }]}
                onPress={() => openWhatsAppChat(item.mobile)}
                accessibilityRole="button"
                accessibilityLabel={t('whatsApp')}
              >
                <MaterialDesignIcons name="whatsapp" size={16} color="#157A3C" />
              </TouchableOpacity>
            </>
          )}

          {Boolean(onAssignVoters) && (
            <TouchableOpacity
              hitSlop={4}
              activeOpacity={0.7}
              style={[styles.actionBtn, { backgroundColor: '#EEF2FF' }]}
              onPress={() => onAssignVoters?.(item)}
              accessibilityRole="button"
              accessibilityLabel={t('assignVoters')}
            >
              <UserPlus {...({ size: 16, color: '#4338CA' } as any)} />
            </TouchableOpacity>
          )}

          {Boolean(item.isExternal && onDeleteExternal) && (
            <TouchableOpacity
              hitSlop={4}
              activeOpacity={0.7}
              style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
              onPress={() => onDeleteExternal?.(item)}
              accessibilityRole="button"
              accessibilityLabel={t('delete')}
            >
              <Trash2 {...({ size: 16, color: '#DC2626' } as any)} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.rightMeta}>
          {Boolean(partyShortName && !isUndecided) && (
            <View style={styles.partyTag} accessibilityLabel={partyShortName}>
              {item.partySymbol ? (
                <SafeImage
                  uri={item.partySymbol}
                  name={partyShortName}
                  resizeMode="contain"
                  style={styles.partyLogo}
                  containerStyles={styles.partyLogo}
                />
              ) : (
                <MaterialDesignIcons name="flag-variant-outline" size={listSize.icon} color="#64748B" />
              )}
              <Text style={styles.partyText} numberOfLines={1}>
                {partyShortName}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Expanded Influenced Voters List (clean flat indented rows) */}
      {isExpanded && (
        <View style={styles.expandedList}>
          {loadingVoters ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.emptyText}>{t('loading')}</Text>
            </View>
          ) : voters.length === 0 ? (
            <View style={styles.emptyBox}>
              <Info {...({ size: listSize.smallIcon, color: theme.colors.textSecondary } as any)} />
              <Text style={styles.emptyText}>{t('noInfluencedVoters')}</Text>
            </View>
          ) : (
            voters.map((voter: any, index: number) => {
              const vName = voter.englishName || voter.name;
              const vNative = voter.hindiName && vName && voter.hindiName !== vName ? voter.hindiName : '';
              const isLast = index === voters.length - 1;
              return (
                <View
                  key={voter.id}
                  style={[styles.subRow, !isLast && styles.subRowBorder]}
                >
                  <SafeImage
                    name={vName}
                    alt={vName}
                    src={voter.avatar}
                    placeholderType="avatar"
                    style={styles.subAvatar}
                    containerStyles={styles.subAvatar}
                  />
                  <View style={styles.subInfo}>
                    <Text style={styles.subName} numberOfLines={1}>
                      {vName}
                    </Text>
                    {Boolean(vNative) && (
                      <Text style={styles.subCaption} numberOfLines={1}>
                        {vNative}
                      </Text>
                    )}
                    <Text style={styles.subCaption} numberOfLines={1}>
                      {[voter.epicNo, voter.boothNo].filter(Boolean).join(' · ')}
                    </Text>
                  </View>

                  <View style={styles.subActions}>
                    {Boolean(voter.mobile) && (
                      <TouchableOpacity
                        hitSlop={6}
                        activeOpacity={0.7}
                        style={[styles.subActionBtn, { backgroundColor: '#E8EEFD' }]}
                        onPress={() => openPhoneDialer(voter.mobile)}
                        accessibilityRole="button"
                        accessibilityLabel={t('call')}
                      >
                        <Phone {...({ size: 14, color: '#1E40AF' } as any)} />
                      </TouchableOpacity>
                    )}
                    {Boolean(onUnassignVoter) && (
                      <TouchableOpacity
                        hitSlop={6}
                        activeOpacity={0.7}
                        style={[styles.subActionBtn, { backgroundColor: '#FEE2E2' }]}
                        onPress={() => onUnassignVoter?.(voter, item)}
                        accessibilityRole="button"
                        accessibilityLabel={t('unlinkVoter')}
                      >
                        <UserMinus {...({ size: 14, color: '#DC2626' } as any)} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
});

export default InfluencerCard;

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
    starDot: {
      position: 'absolute',
      bottom: -1,
      right: -1,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: '#4F46E5',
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
    tagText: {
      ...listText.captionStrong,
      color: '#0F766E',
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
    partyTag: {
      gap: 6,
      maxWidth: 112,
      flexDirection: 'row',
      alignItems: 'center',
    },
    partyLogo: {
      width: 22,
      height: 22,
      borderRadius: 0,
      backgroundColor: 'transparent',
    },
    partyText: {
      ...listText.bodyStrong,
      flexShrink: 1,
      color: theme.colors.text,
    },
    expandedList: {
      marginTop: 4,
      marginLeft: 12,
      paddingLeft: 12,
      borderLeftWidth: 2,
      borderLeftColor: theme.colors.primary,
    },
    emptyBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 10,
    },
    emptyText: {
      ...listText.caption,
      color: theme.colors.textSecondary,
      flex: 1,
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
