import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Theme } from '../../../constants/theme';
import { Skeleton } from '../../../components/Skeleton';
import { formatRoleLabel } from '../../../utils/roleLabel';
import { listSize, listText } from '../../VoterModule/listTokens';

export interface LinkedProfileItem {
  userId: string;
  name: string;
  email: string;
  mobile?: string;
  role: string;
  roleName?: string | null;
  tenantDbName: string;
  organizationName: string;
  isCurrent?: boolean;
}

interface ProfileSwitchSectionProps {
  profiles: LinkedProfileItem[];
  loading?: boolean;
  onSelectProfile: (profile: LinkedProfileItem) => void;
  t: (key: any) => string;
  theme: Theme;
}

export const ProfileSwitchSection: React.FC<ProfileSwitchSectionProps> = ({
  profiles,
  loading = false,
  onSelectProfile,
  t,
  theme,
}) => {
  if (!loading && profiles.length <= 1) {
    return null;
  }

  return (
    <View
      style={[
        styles.section,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
        {t('switchProfile')}
      </Text>

      {loading ? (
        <View style={styles.skeletonGroup}>
          <Skeleton height={48} borderRadius={listSize.radius} />
          <Skeleton height={48} borderRadius={listSize.radius} />
        </View>
      ) : (
        profiles.map((item, idx) => {
          const isActive = Boolean(item.isCurrent);
          const isLast = idx === profiles.length - 1;
          return (
            <TouchableOpacity
              key={item.tenantDbName}
              activeOpacity={isActive ? 1 : 0.7}
              disabled={isActive}
              onPress={() => onSelectProfile(item)}
              style={[
                styles.row,
                isActive && { backgroundColor: `${theme.colors.primary}10` },
                !isLast && {
                  borderBottomWidth: 0.5,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.info}>
                <Text style={[styles.orgName, { color: theme.colors.text }]} numberOfLines={1}>
                  {item.organizationName}
                </Text>
                <Text style={[styles.roleText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                  {item.name} · {formatRoleLabel(item.role, item.roleName, t('acLeader'))}
                </Text>
              </View>

              {isActive ? (
                <View style={[styles.activeBadge, { backgroundColor: theme.colors.primary }]}>
                  <Text style={styles.activeBadgeText}>{t('currentProfile')}</Text>
                </View>
              ) : (
                <View style={styles.switchRight}>
                  <Text style={[styles.switchText, { color: theme.colors.primary }]}>
                    {t('switchAction')}
                  </Text>
                  <ChevronRight {...({ size: listSize.icon, color: theme.colors.primary } as any)} />
                </View>
              )}
            </TouchableOpacity>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderBottomWidth: 1,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  skeletonGroup: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  info: {
    flex: 1,
    gap: 1,
  },
  orgName: {
    ...listText.name,
  },
  roleText: {
    ...listText.caption,
  },
  activeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activeBadgeText: {
    ...listText.captionStrong,
    color: '#FFFFFF',
  },
  switchRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  switchText: {
    ...listText.bodyStrong,
  },
});
