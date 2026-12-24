import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { getShadow } from '../../../utils/shadow';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { SocialInfluencer } from '../../../store/reducers/influencers';
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager, ActivityIndicator } from 'react-native';
import { fetchInfluencedVotersAction } from '../../../store/actions/influencers';
import { Globe, Users, UserPlus, UserMinus, Trash2, Star, Home, Briefcase, MapPin, Phone, MessageCircle, ChevronDown, ChevronUp, Info } from 'lucide-react-native';
import { openPhoneDialer, openWhatsAppChat } from '../../../utils/linkingUtils';
import { formatPhoneNumber } from '../../../utils/phoneUtils';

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

  export const InfluencerCard: React.FC<InfluencerCardProps> = ({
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
    const { theme, styles } = useAppTheme(createStyles);

    const voters = loadedVoters ?? item.influencedVoters ?? [];
    const totalInfluenced = item.influencedVotersCount || voters.length;

    useEffect(() => {
      if (refreshTick > 0 && isExpanded) {
        setLoadingVoters(true);
        dispatch(fetchInfluencedVotersAction(item.id))
          .then((fetched: any[]) => setLoadedVoters(fetched || []))
          .catch(() => {})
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
      <View style={styles.card}>
        {/* Influencer Header Details */}
        <View style={styles.headerRow}>
          <View style={styles.avatarWrapper}>
            <SafeImage
              src={item.photo || item.avatar}
              name={item.englishName || item.name}
              alt={item.englishName || item.name}
              placeholderType="avatar"
              style={styles.photo}
            />
            <View style={styles.starBadgeDot}>
              <Star {...({ size: 10, color: '#FFFFFF', fill: '#FFFFFF' } as any)} />
            </View>
          </View>

          <View style={styles.infoCol}>
            {/* Badges Row */}
            <View style={styles.badgeRow}>
              {Boolean(item.socialInfluencerScope) && (
                <View style={[styles.typeBadge, styles.socialBadge]}>
                  <Star {...({ size: 10, color: '#4338CA' } as any)} />
                  <Text style={styles.socialBadgeText}>{t('socialInfluencer') || 'Social'}</Text>
                </View>
              )}
              {item.isExternal && (
                <View style={[styles.typeBadge, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                  <Text style={[styles.socialBadgeText, { color: '#047857' }]}>{t('externalBadge')}</Text>
                </View>
              )}
              {item.socialInfluencerScope === 'ac' && (
                <View style={[styles.typeBadge, { backgroundColor: '#E0E7FF', borderColor: '#C7D2FE' }]}>
                  <Globe {...({ size: 10, color: '#4338CA' } as any)} />
                  <Text style={[styles.socialBadgeText, { color: '#3730A3' }]}>{t('acWise')}</Text>
                </View>
              )}
              {item.isFamilyInfluencer && (
                <View style={[styles.typeBadge, styles.familyBadge]}>
                  <Home {...({ size: 10, color: '#B45309' } as any)} />
                  <Text style={styles.familyBadgeText}>{t('familyHead') || 'Family Head'}</Text>
                </View>
              )}
              {Boolean(item.supportingParty) && (
                <View style={[styles.typeBadge, styles.partyBadge]}>
                  <Text style={styles.partyBadgeText}>{item.supportingParty}</Text>
                </View>
              )}
            </View>

            <Text style={[styles.nameText, { color: theme.colors.text }]} numberOfLines={1}>
              {item.englishName || item.name}
            </Text>
            {Boolean(item.hindiName && (item.englishName || item.name) && item.hindiName !== (item.englishName || item.name)) && (
              <Text style={[styles.professionText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {item.hindiName}
              </Text>
            )}

            {Boolean(item.mobile) && (
              <View style={styles.professionRow}>
                <Phone {...({ size: 11, color: theme.colors.textSecondary } as any)} />
                <Text style={[styles.professionText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                  {formatPhoneNumber(item.mobile)}
                </Text>
              </View>
            )}

            {Boolean(item.profession) && (
              <View style={styles.professionRow}>
                <Briefcase {...({ size: 11, color: theme.colors.textSecondary } as any)} />
                <Text style={[styles.professionText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                  {item.profession}
                </Text>
              </View>
            )}

            {Boolean(item.influenceArea) && (
              <View style={styles.areaRow}>
                <MapPin {...({ size: 11, color: theme.colors.textSecondary } as any)} />
                <Text style={[styles.areaText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                  {item.influenceArea}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Pills Row: Call, WhatsApp, Assign, Delete */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
            {Boolean(item.mobile) && (
              <>
                <TouchableOpacity
                  onPress={() => openPhoneDialer(item.mobile)}
                  activeOpacity={0.75}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: '#EFF6FF',
                  }}
                >
                  <Phone {...({ size: 12, color: '#2563EB' } as any)} />
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#2563EB' }}>{t('call')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openWhatsAppChat(item.mobile)}
                  activeOpacity={0.75}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: '#F0FDF4',
                  }}
                >
                  <MessageCircle {...({ size: 12, color: '#16A34A' } as any)} />
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#16A34A' }}>{t('whatsApp')}</Text>
                </TouchableOpacity>
              </>
            )}
            {Boolean(onAssignVoters) && (
              <TouchableOpacity
                onPress={() => onAssignVoters?.(item)}
                activeOpacity={0.8}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: '#EEF2FF',
                }}
              >
                <UserPlus {...({ size: 12, color: '#4F46E5' } as any)} />
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#4338CA' }}>
                  {t('assignVoters')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {Boolean(item.isExternal && onDeleteExternal) && (
            <TouchableOpacity
              style={[styles.actionIconBtn, { backgroundColor: '#FEF2F2', width: 30, height: 30, borderRadius: 8 }]}
              onPress={() => onDeleteExternal?.(item)}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Trash2 {...({ size: 14, color: '#DC2626' } as any)} />
            </TouchableOpacity>
          )}
        </View>

        {/* Influenced Voters Accordion Toggle */}
        <TouchableOpacity
          style={[styles.accordionHeader, { backgroundColor: theme.colors.inputBackground }]}
          onPress={handleToggleExpand}
          activeOpacity={0.8}
        >
          <View style={styles.accordionLabelRow}>
            <Users {...({ size: 15, color: theme.colors.primary } as any)} />
            <Text style={[styles.accordionTitle, { color: theme.colors.text }]}>
              {t('influencedVoters') || 'Influenced Voters'} ({totalInfluenced})
            </Text>
          </View>

          <View style={styles.accordionRightRow}>
            {isExpanded ? (
              <ChevronUp {...({ size: 16, color: theme.colors.textSecondary } as any)} />
            ) : (
              <ChevronDown {...({ size: 16, color: theme.colors.textSecondary } as any)} />
            )}
          </View>
        </TouchableOpacity>

        {/* Expanded Influenced Voters List */}
        {isExpanded && (
          <View style={styles.votersListContainer}>
            {loadingVoters ? (
              <View style={styles.emptyVotersBox}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text style={[styles.emptyVotersText, { color: theme.colors.textSecondary }]}>
                  {t('loading') || 'Loading...'}
                </Text>
              </View>
            ) : voters.length === 0 ? (
              <View style={styles.emptyVotersBox}>
                <Info {...({ size: 15, color: theme.colors.textSecondary } as any)} />
                <Text style={[styles.emptyVotersText, { color: theme.colors.textSecondary }]}>
                  {t('noInfluencedVoters') || 'No voters mapped under this influencer yet.'}
                </Text>
              </View>
            ) : (
              voters.map((voter: any) => (
                <View
                  key={voter.id}
                  style={[
                    styles.voterItemCard,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                      borderLeftColor: theme.colors.primary,
                    },
                  ]}
                >
                  <View style={styles.voterDetails}>
                    <Text style={[styles.voterNameText, { color: theme.colors.text }]} numberOfLines={1}>
                      {voter.englishName || voter.name}
                    </Text>
                    {Boolean(voter.hindiName && (voter.englishName || voter.name) && voter.hindiName !== (voter.englishName || voter.name)) && (
                      <Text style={[styles.boothText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                        {voter.hindiName}
                      </Text>
                    )}
                    <View style={styles.voterMetaRow}>
                      <View style={styles.epicPill}>
                        <Text style={styles.epicText}>{voter.epicNo || 'NO EPIC'}</Text>
                      </View>
                      {Boolean(voter.boothNo) && (
                        <Text style={[styles.boothText, { color: theme.colors.textSecondary }]}>
                          {voter.boothNo}
                        </Text>
                      )}
                    </View>
                  </View>

                  {/* Quick actions */}
                  <View style={styles.voterActionsRow}>
                    {Boolean(voter.mobile) && (
                      <TouchableOpacity
                        style={styles.voterCallBtn}
                        onPress={() => openPhoneDialer(voter.mobile)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Phone {...({ size: 13, color: '#2563EB' } as any)} />
                      </TouchableOpacity>
                    )}
                    {Boolean(onUnassignVoter) && (
                      <TouchableOpacity
                        style={styles.voterUnassignBtn}
                        onPress={() => onUnassignVoter?.(voter, item)}
                        activeOpacity={0.75}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <UserMinus {...({ size: 13, color: '#DC2626' } as any)} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    );
  };

  const createStyles = (theme: Theme) =>
    StyleSheet.create({
      card: {
        backgroundColor: theme.colors.surface || '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.colors.border || '#E2E8F0',
        padding: 14,
        marginBottom: 10,
        gap: 12,
        ...getShadow(2, '#000000', 0.04),
      },
      headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      },
      avatarWrapper: {
        position: 'relative',
      },
      photo: {
        width: 52,
        height: 52,
        borderRadius: 26,
      },
      starBadgeDot: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: theme.colors.surface || '#FFFFFF',
      },
      infoCol: {
        flex: 1,
        gap: 3,
      },
      badgeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 5,
        marginBottom: 2,
      },
      typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
      },
      socialBadge: {
        backgroundColor: '#EEF2FF',
      },
      socialBadgeText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(9.5),
        color: '#4338CA',
      },
      familyBadge: {
        backgroundColor: '#FEF3C7',
      },
      familyBadgeText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(9.5),
        color: '#B45309',
      },
      partyBadge: {
        backgroundColor: '#F1F5F9',
      },
      partyBadgeText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(9.5),
        color: '#475569',
      },
      nameText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(15),
        letterSpacing: -0.2,
      },
      professionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
      },
      professionText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(11.5),
      },
      areaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
      },
      areaText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(11),
      },
      quickContactCol: {
        flexDirection: 'column',
        gap: 6,
        alignItems: 'center',
      },
      actionIconBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(0, 0, 0, 0.05)',
      },
      accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: 12,
      },
      accordionLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      },
      accordionTitle: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(12.5),
      },
      accordionRightRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      },
      turnoutPill: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
      },
      turnoutPillText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(10),
      },
      votersListContainer: {
        gap: 8,
        paddingTop: 4,
      },
      emptyVotersBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 10,
        backgroundColor: 'rgba(0,0,0,0.02)',
        borderRadius: 10,
      },
      emptyVotersText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(11.5),
        flex: 1,
      },
      voterItemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderLeftWidth: 3.5,
        gap: 8,
      },
      voterDetails: {
        flex: 1,
        gap: 3,
      },
      voterNameText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(13),
      },
      voterMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      },
      epicPill: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: 6,
        paddingVertical: 1.5,
        borderRadius: 6,
      },
      epicText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(10),
        color: '#475569',
      },
      boothText: {
        fontFamily: FontFamily.medium,
        fontSize: rfValue(10.5),
      },
      voterActionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      },
      voterCallBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
      },
      voterUnassignBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#FEF2F2',
        alignItems: 'center',
        justifyContent: 'center',
      },
      votedBadgeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 8,
        borderWidth: 1,
      },
      votedActive: {
        backgroundColor: '#DCFCE7',
        borderColor: '#86EFAC',
      },
      votedInactive: {
        backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
      },
      votedBadgeText: {
        fontFamily: FontFamily.bold,
        fontSize: rfValue(10),
        letterSpacing: 0.3,
      },
      votedTextActive: {
        color: '#15803D',
      },
      votedTextInactive: {
        color: '#64748B',
      },
    });
