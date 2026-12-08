import React from 'react';
import { useLanguage } from '../../../languages';
import { Theme } from '../../../constants/theme';
import { getShadow } from '../../../utils/shadow';
import { rfValue } from '../../../utils/responsive';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { Users, TrendingUp } from 'lucide-react-native';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface InfluencerKpiCardsProps {
  totalCount: number;
  totalInfluencedVoters: number;
}

export const InfluencerKpiCards: React.FC<InfluencerKpiCardsProps> = ({
  totalCount,
  totalInfluencedVoters,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme(createStyles);
  const avgVoters = totalCount > 0 ? (totalInfluencedVoters / totalCount).toFixed(1) : '0';

  return (
    <View style={styles.gridContainer}>
      {/* Card 1: Social Leaders */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface || '#FFFFFF',
            borderColor: `${theme.colors.primary}25`,
          },
        ]}
      >
        <View style={[styles.iconWrapper, { backgroundColor: `${theme.colors.primary}12` }]}>
          <MaterialDesignIcons name="account-star" size={18} color={theme.colors.primary} />
        </View>
        <Text style={[styles.cardValue, { color: theme.colors.text }]} numberOfLines={1}>
          {totalCount.toLocaleString()}
        </Text>
        <Text style={[styles.cardLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {t('socialLeaders') || 'Social Leaders'}
        </Text>
      </View>

      {/* Card 2: Total Influenced Voters */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface || '#FFFFFF',
            borderColor: 'rgba(16, 185, 129, 0.25)',
          },
        ]}
      >
        <View style={[styles.iconWrapper, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
          <Users {...({ size: 18, color: '#059669' } as any)} />
        </View>
        <Text style={[styles.cardValue, { color: theme.colors.text }]} numberOfLines={1}>
          {totalInfluencedVoters.toLocaleString()}
        </Text>
        <Text style={[styles.cardLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {t('votersInfluenced') || 'Voters Reached'}
        </Text>
      </View>

      {/* Card 3: Average Reach */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface || '#FFFFFF',
            borderColor: 'rgba(245, 158, 11, 0.25)',
          },
        ]}
      >
        <View style={[styles.iconWrapper, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
          <TrendingUp {...({ size: 18, color: '#D97706' } as any)} />
        </View>
        <Text style={[styles.cardValue, { color: theme.colors.text }]} numberOfLines={1}>
          {avgVoters}
        </Text>
        <Text style={[styles.cardLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {t('avgReachPerLeader') || 'Avg / Leader'}
        </Text>
      </View>
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    gridContainer: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 12,
    },
    card: {
      flex: 1,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      ...getShadow(2, '#000000', 0.04),
    },
    iconWrapper: {
      width: 32,
      height: 32,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    cardValue: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(16),
      letterSpacing: -0.3,
    },
    cardLabel: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(10.5),
      marginTop: 2,
    },
  });
