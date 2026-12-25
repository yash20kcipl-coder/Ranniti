import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { CARD_BORDER_RADIUS } from '../../../constants/cardTheme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { useLanguage } from '../../../languages';

interface PrimaryMetricsGridProps {
  assignedBoothsCount: number;
  totalVotersCount: number;
  onPressBooths?: () => void;
  onPressVoters?: () => void;
}

export const PrimaryMetricsGrid: React.FC<PrimaryMetricsGridProps> = ({
  assignedBoothsCount,
  totalVotersCount,
  onPressBooths,
  onPressVoters,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';
  const iconBg = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';

  const cards = [
    {
      key: 'booths',
      icon: 'building',
      label: t('assignedBooths'),
      value: assignedBoothsCount.toLocaleString(),
      onPress: onPressBooths,
    },
    {
      key: 'voters',
      icon: 'users',
      label: t('totalVoters'),
      value: totalVotersCount ? totalVotersCount.toLocaleString() : '0',
      onPress: onPressVoters,
    },
  ];

  return (
    <View style={styles.container}>
      {cards.map((card) => (
        <TouchableOpacity
          key={card.key}
          activeOpacity={0.8}
          onPress={card.onPress}
          style={[
            styles.metricCard,
            {
              backgroundColor: theme.colors.surface || '#FFFFFF',
              borderColor: theme.colors.border || '#E2E8F0',
            },
          ]}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.labelGroup}>
              <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                <MaterialDesignIcons name={card.icon} size={13} color={theme.colors.primary} />
              </View>
              <Text
                style={[styles.metricLabel, { color: theme.colors.textSecondary || '#64748B' }]}
                numberOfLines={1}
              >
                {card.label}
              </Text>
            </View>
            <MaterialDesignIcons
              name="chevron-right"
              size={14}
              color={theme.colors.textSecondary}
            />
          </View>

          <Text style={[styles.metricValue, { color: theme.colors.text || '#0F172A' }]}>
            {card.value}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    borderRadius: CARD_BORDER_RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderWidth: .5,
    gap: 6,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  iconBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  metricLabel: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  metricValue: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(18),
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
});
