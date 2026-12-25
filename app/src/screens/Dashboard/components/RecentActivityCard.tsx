import React, { useMemo } from 'react';
import { Skeleton } from '../../../components';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { darkColors } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { VolunteerSurveyStatsPayload } from '../../../store/reducers/dashboard';
import {
  formatActivityTime,
  getUpdatedFieldNames,
  groupUpdatesByVoter,
} from '../../../utils/surveyActivity';

const MAX_ROWS = 3;

interface RecentActivityCardProps {
  stats: VolunteerSurveyStatsPayload | null;
  loading: boolean;
  onPress: () => void;
}

export const RecentActivityCard: React.FC<RecentActivityCardProps> = ({
  stats,
  loading,
  onPress,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === darkColors.background;
  const positiveBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const positiveText = isDark ? '#6EE7B7' : '#157A3C';
  const rows = useMemo(
    () => groupUpdatesByVoter(stats?.recentUpdates || []).slice(0, MAX_ROWS),
    [stats?.recentUpdates]
  );

  // Points could not be loaded, so an empty message here would be wrong
  if (!stats && !loading) return null;

  const renderBody = () => {
    if (!stats) {
      return (
        <View style={styles.skeletonWrap}>
          <Skeleton width="100%" height={34} />
          <Skeleton width="100%" height={34} />
          <Skeleton width="100%" height={34} />
        </View>
      );
    }

    if (rows.length === 0) {
      return (
        <Text style={[styles.detail, { color: theme.colors.textSecondary }]}>
          {t('noSurveyUpdatesYet')}
        </Text>
      );
    }

    return rows.map((row, index) => (
      <View
        key={row.voterId}
        style={[
          styles.row,
          index < rows.length - 1 && {
            borderBottomWidth: 0.5,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <SafeImage
          uri={row.voterAvatar}
          name={row.voterName}
          placeholderType="avatar"
          style={styles.avatar}
          containerStyles={styles.avatar}
        />
        <View style={styles.rowMain}>
          <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
            {row.voterName}
          </Text>
          <Text style={[styles.detail, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {getUpdatedFieldNames(row.items, t)}
          </Text>
        </View>
        <View style={styles.rowEnd}>
          <View style={[styles.ptsBadge, { backgroundColor: positiveBg }]}>
            <Text style={[styles.ptsBadgeText, { color: positiveText }]}>
              +{row.totalPts} {t('ptsSuffix')}
            </Text>
          </View>
          <Text style={[styles.detail, { color: theme.colors.textSecondary }]}>
            {formatActivityTime(row.latestAt, t)}
          </Text>
        </View>
      </View>
    ));
  };

  return (
    <TouchableOpacity activeOpacity={0.85} accessibilityRole="button" onPress={onPress}>
      <SectionContainer
        title={t('recentActivity')}
        accentColor="#059669"
        icon={<MaterialDesignIcons name="list" size={14} color="#059669" />}
        rightElement={
          <MaterialDesignIcons name="chevron-right" size={15} color={theme.colors.textSecondary} />
        }
        contentStyle={styles.cardBody}
      >
        {renderBody()}
      </SectionContainer>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardBody: {
    paddingVertical: 4,
  },
  skeletonWrap: {
    gap: 8,
    paddingVertical: 6,
  },
  row: {
    gap: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 30,
    marginTop: 2,
  },
  rowMain: {
    flex: 1,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: 3,
  },
  name: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
  },
  detail: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(10.5),
  },
  ptsBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ptsBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(9.5),
    fontVariant: ['tabular-nums'],
  },
});
