import React, { useMemo } from 'react';
import { Skeleton } from '../../../components';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { ChevronRight, History } from 'lucide-react-native';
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
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View style={styles.rowMain}>
          <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
            {row.voterName}
          </Text>
          <Text style={[styles.detail, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {getUpdatedFieldNames(row.items, t)}
          </Text>
        </View>
        <View style={styles.rowEnd}>
          <Text style={styles.points}>
            +{row.totalPts} {t('ptsSuffix')}
          </Text>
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
        accentColor={theme.colors.primary}
        icon={<History size={18} color={theme.colors.primary} />}
        rightElement={<ChevronRight size={16} color={theme.colors.textSecondary} />}
      >
        {renderBody()}
      </SectionContainer>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  skeletonWrap: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: 2,
  },
  name: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13),
  },
  detail: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  points: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13),
    color: '#059669',
  },
});
