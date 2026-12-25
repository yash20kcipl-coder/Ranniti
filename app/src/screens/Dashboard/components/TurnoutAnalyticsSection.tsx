import React, { memo } from 'react';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export interface TurnoutAnalyticsProps {
  electionName?: string;
  turnoutData?: {
    votedCount: number;
    totalVoters: number;
  };
  onPressTurnout?: () => void;
}

export const TurnoutAnalyticsSection: React.FC<TurnoutAnalyticsProps> = memo(({
  electionName,
  turnoutData = { votedCount: 0, totalVoters: 0 },
  onPressTurnout,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';

  if (!electionName) {
    return null;
  }

  const votedCount = turnoutData?.votedCount || 0;
  const totalVoters = turnoutData?.totalVoters || 0;
  const votedPercent = totalVoters > 0
    ? Math.round((votedCount / totalVoters) * 100)
    : 0;
  const remainingCount = Math.max(totalVoters - votedCount, 0);

  const liveBadge = (
    <View
      style={[
        styles.liveBadge,
        {
          backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
          borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
        },
      ]}
    >
      <View style={styles.pulseDot} />
      <Text style={[styles.liveBadgeText, { color: isDark ? '#6EE7B7' : '#065F46' }]}>
        {t('live')}
      </Text>
    </View>
  );

  return (
    <SectionContainer
      onPressHeader={onPressTurnout}
      title={electionName || t('turnoutAnalytics')}
      rightElement={liveBadge}
      accentColor="#059669"
      icon={<MaterialDesignIcons name="check-circle" size={14} color="#059669" />}
    >
      <TouchableOpacity
        onPress={onPressTurnout}
        style={styles.container}
        activeOpacity={onPressTurnout ? 0.85 : 1}
      >
        <View style={styles.turnoutHeader}>
          <Text style={[styles.turnoutLabel, { color: theme.colors.text || '#0F172A' }]}>
            {t('voted')}: <Text style={styles.boldText}>{votedCount.toLocaleString()}</Text> ({votedPercent}%)
          </Text>
          <Text style={[styles.turnoutLabel, { color: theme.colors.textSecondary || '#64748B' }]}>
            <Text style={styles.boldText}>{totalVoters.toLocaleString()}</Text>
          </Text>
        </View>

        <View
          style={[
            styles.progressTrack,
            { backgroundColor: isDark ? '#334155' : '#E2E8F0' },
          ]}
        >
          <View
            style={[
              styles.progressSegment,
              { flex: Math.max(votedCount, 0), backgroundColor: '#10B981' },
            ]}
          />
          <View
            style={[
              styles.progressSegment,
              {
                flex: totalVoters === 0 ? 1 : remainingCount,
                backgroundColor: 'transparent',
              },
            ]}
          />
        </View>
      </TouchableOpacity>
    </SectionContainer>
  );
});

export default TurnoutAnalyticsSection;

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  turnoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  turnoutLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12),
    fontVariant: ['tabular-nums'],
  },
  boldText: {
    fontFamily: FontFamily.bold,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  progressSegment: {
    height: '100%',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 0.5,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pulseDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
  },
  liveBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
    letterSpacing: 0.3,
  },
});
