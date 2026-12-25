import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowLeft, Menu } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { formatRoleLabel } from '../../../utils/roleLabel';
import { listSize, listText } from '../../VoterModule/listTokens';

interface ProfileHeaderCardProps {
  user: any;
  t: (key: any) => string;
  theme: Theme;
  canGoBack: boolean;
  onLeftPress: () => void;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  user,
  t,
  theme,
  canGoBack,
  onLeftPress,
}) => {
  const { top } = useSafeAreaInsets();

  const roleName =
    formatRoleLabel(user?.role, user?.roleName, t('acLeader')) ||
    (user?.role
      ? t(
          user.role === 'pc_leader'
            ? 'pcLeader'
            : user.role === 'ac_leader'
              ? 'acLeader'
              : user.role === 'sub_leader'
                ? 'subLeader'
                : 'supporter'
        )
      : t('supporter'));

  const jurisdictionSub = [user?.assignedPc, user?.assignedAc].filter(Boolean).join(' · ');
  const boothCount = user?.assignedBooth
    ? user.assignedBooth.replace(' Booths', '')
    : user?.assignedBoothIds?.length
      ? String(user.assignedBoothIds.length)
      : t('all');

  const rawStatus = String(user?.status || 'active').toLowerCase();
  const statusText =
    rawStatus === 'inactive'
      ? t('inactive')
      : rawStatus === 'suspended'
        ? t('suspended')
        : t('active');
  const statusColor = rawStatus === 'active' ? '#157A3C' : theme.colors.textSecondary;

  return (
    <View>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.header, paddingTop: top + 4 },
        ]}
      >
        <View style={styles.titleRow}>
          <TouchableOpacity
            onPress={onLeftPress}
            activeOpacity={0.7}
            style={styles.backBtn}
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
          <Text style={styles.title} numberOfLines={1}>
            {t('profileTitle')}
          </Text>
        </View>

        <View style={styles.identityRow}>
          <View style={styles.avatarWrap}>
            <SafeImage
              src={user?.avatar}
              name={user?.name || 'User'}
              placeholderType="avatar"
              style={styles.avatar}
              containerStyles={styles.avatar}
              alt={user?.name || 'User'}
            />
            <View style={[styles.statusDot, { borderColor: theme.colors.header }]} />
          </View>

          <View style={styles.identityCol}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name || ''}
            </Text>
            <Text style={styles.roleText} numberOfLines={1}>
              {roleName}
            </Text>
            {Boolean(jurisdictionSub) && (
              <Text style={styles.jurisdictionSub} numberOfLines={1}>
                {jurisdictionSub}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Flat inline summary strip matching list headers */}
      <View
        style={[
          styles.statsStrip,
          {
            backgroundColor: theme.colors.surface,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]} numberOfLines={1}>
            {roleName}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('role')}
          </Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: theme.colors.border }]} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.text }]} numberOfLines={1}>
            {boothCount}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('assignedBooths')}
          </Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: theme.colors.border }]} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: statusColor }]} numberOfLines={1}>
            {statusText}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('accountStatus')}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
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
  title: {
    flex: 1,
    ...listText.title,
    color: '#FFFFFF',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    backgroundColor: '#10B981',
  },
  identityCol: {
    flex: 1,
    gap: 2,
  },
  userName: {
    ...listText.title,
    color: '#FFFFFF',
  },
  roleText: {
    ...listText.bodyStrong,
    color: '#E0E7FF',
  },
  jurisdictionSub: {
    ...listText.caption,
    color: '#D3DDFA',
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  statValue: {
    ...listText.bodyStrong,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    ...listText.caption,
  },
  statDivider: {
    width: 1,
    height: 24,
  },
});
