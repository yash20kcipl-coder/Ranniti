import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StatusBar,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, ChevronRight, Menu } from 'lucide-react-native';
import { RootState } from '../../store/store';
import { useLanguage } from '../../languages';
import NoData from '../../components/NoData';
import { darkColors } from '../../constants/theme';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Skeleton } from '../../components/Skeleton';
import { formatRoleLabel } from '../../utils/roleLabel';
import { SafeImage } from '../../components/SafeImage';
import { formatPhoneNumber } from '../../utils/phoneUtils';
import { ConfirmModal } from '../../components/ConfirmModal';
import { listSize, listText } from '../VoterModule/listTokens';
import { LinkedProfileItem } from './components/ProfileSwitchSection';
import { navigateToDashboard } from '../../navigation/navigationUtils';
import { fetchLinkedProfilesAction, switchProfileAction } from '../../store/actions/auth';

export const SwitchProfileScreen: React.FC = () => {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const isDark = theme.colors.background === darkColors.background;

  const user = useSelector((state: RootState) => state.auth.user);
  const linkedProfiles: LinkedProfileItem[] = useSelector(
    (state: RootState) => state.auth.linkedProfiles || []
  );

  const [refreshing, setRefreshing] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [loading, setLoading] = useState(linkedProfiles.length === 0);
  const [pendingProfile, setPendingProfile] = useState<LinkedProfileItem | null>(null);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());

  useEffect(() => {
    let mounted = true;
    dispatch(fetchLinkedProfilesAction()).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [dispatch]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    dispatch(fetchLinkedProfilesAction()).finally(() => {
      setRefreshing(false);
    });
  }, [dispatch]);

  const handleConfirmSwitch = async () => {
    if (!pendingProfile) return;
    setIsSwitching(true);
    try {
      await dispatch(switchProfileAction(pendingProfile.tenantDbName));
    } finally {
      setIsSwitching(false);
      setPendingProfile(null);
    }
  };

  const handleLeftHeaderPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  const { activeProfile, otherProfiles } = useMemo(() => {
    const active = linkedProfiles.find((p) => p.isCurrent) || null;
    const others = linkedProfiles.filter((p) => !p.isCurrent);
    return { activeProfile: active, otherProfiles: others };
  }, [linkedProfiles]);

  const rawContact = user?.mobile || activeProfile?.mobile || user?.email || '';
  const displayPhone = rawContact ? formatPhoneNumber(rawContact) : '';
  const headerMeta = [
    displayPhone,
    linkedProfiles.length > 0 ? `${linkedProfiles.length} ${t('campaignsLinked')}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const currentPillBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const currentPillText = isDark ? '#6EE7B7' : '#157A3C';
  const switchPillBg = isDark ? 'rgba(59, 130, 246, 0.18)' : '#E8EEFD';
  const switchPillText = isDark ? '#93C5FD' : '#1E40AF';

  const renderAccountSubtitle = (item: LinkedProfileItem) => {
    const roleLabel = formatRoleLabel(item.role, item.roleName, t('acLeader'));
    return [item.name, roleLabel].filter(Boolean).join(' · ');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.surface }]}>
      {/* Clean Flat Navy Header with inline phone + count */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.header, paddingTop: Math.max(insets.top, 8) + 4 },
        ]}
      >
        <View style={styles.titleRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.backBtn}
            onPress={handleLeftHeaderPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
          >
            {canGoBack ? (
              <ArrowLeft {...({ size: 18, color: '#FFFFFF' } as any)} />
            ) : (
              <Menu {...({ size: 18, color: '#FFFFFF' } as any)} />
            )}
          </TouchableOpacity>

          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {t('switchCampaignTitle')}
            </Text>
            {/* {Boolean(headerMeta) && (
              <Text style={styles.headerMeta} numberOfLines={1}>
                {headerMeta}
              </Text>
            )} */}
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {loading && linkedProfiles.length === 0 ? (
          <View>
            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.accountRow,
                  { borderBottomWidth: 0.5, borderBottomColor: theme.colors.border },
                ]}
              >
                <Skeleton width={48} height={48} borderRadius={24} />
                <View style={styles.skeletonCol}>
                  <Skeleton width={170} height={15} borderRadius={4} />
                  <Skeleton width={130} height={12} borderRadius={4} />
                </View>
                <Skeleton width={68} height={28} borderRadius={999} />
              </View>
            ))}
          </View>
        ) : linkedProfiles.length === 0 ? (
          <NoData
            text={t('switchCampaignTitle')}
            icon="account-switch-outline"
          />
        ) : (
          <>
            {/* Active Account — highlighted edge-to-edge with left accent bar */}
            {activeProfile && (
              <TouchableOpacity
                activeOpacity={0.75}
                accessibilityRole="button"
                onPress={() => navigateToDashboard(activeProfile.role)}
                style={[
                  styles.accountRow,
                  styles.activeRow,
                  {
                    backgroundColor: `${theme.colors.primary}0D`,
                    borderBottomColor: theme.colors.border,
                  },
                ]}
              >
                <View style={[styles.activeBar, { backgroundColor: theme.colors.primary }]} />

                <View style={styles.avatarWrap}>
                  <SafeImage
                    alt={activeProfile.organizationName}
                    placeholderType="avatar"
                    src={(activeProfile as any).avatar}
                    name={activeProfile.organizationName || activeProfile.name}
                    style={styles.activeAvatar}
                    containerStyles={styles.activeAvatar}
                  />
                  <View
                    style={[
                      styles.onlineDot,
                      { borderColor: theme.colors.surface },
                    ]}
                  />
                </View>

                <View style={styles.accountInfo}>
                  <Text
                    style={[styles.orgTitle, { color: theme.colors.text }]}
                    numberOfLines={1}
                  >
                    {activeProfile.organizationName}
                  </Text>
                  <Text
                    style={[styles.accountSub, { color: theme.colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {renderAccountSubtitle(activeProfile)}
                  </Text>
                  <View style={styles.statusRow}>
                    <View style={[styles.currentPill, { backgroundColor: currentPillBg }]}>
                      <CheckCircle2 {...({ size: 12, color: currentPillText } as any)} />
                      <Text style={[styles.currentPillText, { color: currentPillText }]}>
                        {t('currentProfile')}
                      </Text>
                    </View>
                  </View>
                </View>

                <ChevronRight {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
              </TouchableOpacity>
            )}

            {/* Other Accounts */}
            {otherProfiles.length > 0 && (
              <View style={styles.otherGroup}>
                <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                  {t('yourOtherCampaigns')}
                </Text>

                {otherProfiles.map((item, idx) => {
                  const isLast = idx === otherProfiles.length - 1;
                  return (
                    <TouchableOpacity
                      key={item.tenantDbName}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      onPress={() => setPendingProfile(item)}
                      style={[
                        styles.accountRow,
                        !isLast && {
                          borderBottomWidth: 0.5,
                          borderBottomColor: theme.colors.border,
                        },
                      ]}
                    >
                      <SafeImage
                        alt={item.organizationName}
                        placeholderType="avatar"
                        src={(item as any).avatar}
                        name={item.organizationName || item.name}
                        style={styles.otherAvatar}
                        containerStyles={styles.otherAvatar}
                      />

                      <View style={styles.accountInfo}>
                        <Text
                          style={[styles.orgTitle, { color: theme.colors.text }]}
                          numberOfLines={1}
                        >
                          {item.organizationName}
                        </Text>
                        <Text
                          style={[styles.accountSub, { color: theme.colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {renderAccountSubtitle(item)}
                        </Text>
                      </View>

                      <View style={[styles.switchPill, { backgroundColor: switchPillBg }]}>
                        <Text style={[styles.switchText, { color: switchPillText }]}>
                          {t('switchAction')}
                        </Text>
                        <ChevronRight {...({ size: 14, color: switchPillText } as any)} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <ConfirmModal
        variant="info"
        position="bottom"
        loading={isSwitching}
        cancelText={t('cancel')}
        icon="account-switch-outline"
        confirmText={t('switchAction')}
        onConfirm={handleConfirmSwitch}
        visible={Boolean(pendingProfile)}
        title={t('confirmSwitchProfile')}
        message={
          pendingProfile
            ? `${pendingProfile.organizationName} (${formatRoleLabel(pendingProfile.role, pendingProfile.roleName, t('acLeader'))})\n\n${t('switchProfileConfirmMsg')}`
            : t('switchProfileConfirmMsg')
        }
        onClose={() => !isSwitching && setPendingProfile(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderWidth: 0.5,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerTextCol: {
    flex: 1,
    gap: 1,
  },
  headerTitle: {
    ...listText.title,
    color: '#FFFFFF',
  },
  headerMeta: {
    ...listText.caption,
    color: '#D3DDFA',
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  accountRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  activeRow: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  avatarWrap: {
    position: 'relative',
  },
  activeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  otherAvatar: {
    width: listSize.avatar,
    height: listSize.avatar,
    borderRadius: listSize.avatar / 2,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 2,
    backgroundColor: '#10B981',
  },
  accountInfo: {
    flex: 1,
    gap: 2,
  },
  orgTitle: {
    ...listText.name,
  },
  accountSub: {
    ...listText.caption,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  currentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  currentPillText: {
    ...listText.captionStrong,
  },
  otherGroup: {
    paddingTop: 16,
  },
  sectionLabel: {
    ...listText.captionStrong,
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  switchPill: {
    height: 32,
    borderRadius: listSize.radius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 10,
    paddingRight: 6,
  },
  switchText: {
    ...listText.captionStrong,
  },
  skeletonCol: {
    flex: 1,
    gap: 6,
  },
});

export default SwitchProfileScreen;
