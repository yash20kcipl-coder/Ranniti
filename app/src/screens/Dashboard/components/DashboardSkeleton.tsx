import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { CARD_BORDER_RADIUS } from '../../../constants/cardTheme';

const CardHeaderSkeleton: React.FC<{
  dividerColor: string;
  right?: React.ReactNode;
  titleWidth?: `${number}%` | number;
}> = ({ dividerColor, right, titleWidth = '42%' }) => (
  <View style={[styles.cardHeader, { borderBottomColor: dividerColor }]}>
    <View style={styles.cardHeaderLeft}>
      <Skeleton width={24} height={24} borderRadius={6} />
      <Skeleton width={titleWidth} height={13} borderRadius={4} />
    </View>
    {right}
  </View>
);

export const DashboardSkeleton: React.FC = () => {
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';
  const cardColors = {
    backgroundColor: theme.colors.surface || '#FFFFFF',
    borderColor: theme.colors.border || '#E2E8F0',
  };
  const dividerColor = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background || '#F8FAFC' }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Primary Metrics Grid (Booths & Voters) */}
      <View style={styles.metricsGrid}>
        {[0, 1].map((idx) => (
          <View key={idx} style={[styles.metricCard, cardColors]}>
            <View style={styles.metricTopRow}>
              <View style={styles.metricLabelGroup}>
                <Skeleton width={24} height={24} borderRadius={6} />
                <Skeleton width="58%" height={11} borderRadius={4} />
              </View>
              <Skeleton width={12} height={12} borderRadius={3} />
            </View>
            <Skeleton width="45%" height={20} borderRadius={5} />
          </View>
        ))}
      </View>

      {/* 2. Party Support Section */}
      <View style={[styles.sectionCard, cardColors]}>
        <CardHeaderSkeleton
          dividerColor={dividerColor}
          titleWidth="38%"
          right={<Skeleton width={68} height={20} borderRadius={6} />}
        />
        <View style={styles.partyBody}>
          <View style={styles.statRow}>
            <Skeleton width="48.5%" height={50} borderRadius={7} />
            <Skeleton width="48.5%" height={50} borderRadius={7} />
          </View>
          <Skeleton width="100%" height={6} borderRadius={3} />
          <View style={styles.actionRow}>
            <Skeleton width="52%" height={12} borderRadius={4} />
            <Skeleton width={92} height={28} borderRadius={6} />
          </View>
        </View>
      </View>

      {/* 3. Influencer & Contacts 3-Column Strip */}
      <View style={[styles.sectionCard, cardColors]}>
        <CardHeaderSkeleton dividerColor={dividerColor} titleWidth="44%" />
        <View style={styles.stripBody}>
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              style={[
                styles.stripCell,
                idx < 2 && {
                  borderRightWidth: 1,
                  borderRightColor: dividerColor,
                },
              ]}
            >
              <Skeleton width={38} height={16} borderRadius={4} />
              <Skeleton width="70%" height={10} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>

      {/* 4. Recent Activity Card */}
      <View style={[styles.sectionCard, cardColors]}>
        <CardHeaderSkeleton
          dividerColor={dividerColor}
          titleWidth="36%"
          right={<Skeleton width={12} height={12} borderRadius={3} />}
        />
        <View style={styles.activityBody}>
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              style={[
                styles.activityRow,
                idx < 2 && {
                  borderBottomWidth: 1,
                  borderBottomColor: dividerColor,
                },
              ]}
            >
              <View style={styles.activityMain}>
                <Skeleton width="56%" height={12} borderRadius={4} />
                <Skeleton width="38%" height={10} borderRadius={4} />
              </View>
              <View style={styles.activityEnd}>
                <Skeleton width={46} height={12} borderRadius={4} />
                <Skeleton width={52} height={10} borderRadius={4} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 5. Demographics Card (Gender / Age Toggle + Pie Chart) */}
      <View style={[styles.sectionCard, cardColors]}>
        <CardHeaderSkeleton
          dividerColor={dividerColor}
          titleWidth="34%"
          right={<Skeleton width={96} height={26} borderRadius={6} />}
        />
        <View style={styles.chartBody}>
          <Skeleton width={104} height={104} borderRadius={52} />
          <View style={styles.chartLegend}>
            <Skeleton width="78%" height={11} borderRadius={4} />
            <Skeleton width="66%" height={11} borderRadius={4} />
            <Skeleton width="54%" height={11} borderRadius={4} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 12,
    gap: 10,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: CARD_BORDER_RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    gap: 6,
  },
  metricTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  metricLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sectionCard: {
    borderRadius: CARD_BORDER_RADIUS.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  partyBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  stripBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 10,
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  activityBody: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 7,
  },
  activityMain: {
    flex: 1,
    gap: 4,
  },
  activityEnd: {
    alignItems: 'flex-end',
    gap: 4,
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 20,
  },
  chartLegend: {
    flex: 1,
    gap: 12,
  },
});
