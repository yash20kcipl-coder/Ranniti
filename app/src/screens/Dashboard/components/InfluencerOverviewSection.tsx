import React from 'react';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface InfluencerOverviewSectionProps {
  influencers: {
    familyInfluencersCount: number;
    socialInfluencersCount: number;
  };
  syncedContactsVotersCount: number;
  onPressFamily?: () => void;
  onPressSocial?: () => void;
  onPressContactSync?: () => void;
  onPressHeader?: () => void;
}

export const InfluencerOverviewSection: React.FC<InfluencerOverviewSectionProps> = ({
  influencers,
  syncedContactsVotersCount,
  onPressFamily,
  onPressSocial,
  onPressContactSync,
  onPressHeader,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';
  const dividerColor = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';

  const items = [
    {
      key: 'family',
      icon: 'crown',
      color: '#D97706',
      value: influencers?.familyInfluencersCount || 0,
      label: t('familyInfluencers'),
      onPress: onPressFamily,
    },
    {
      key: 'social',
      icon: 'user-star',
      color: '#7C3AED',
      value: influencers?.socialInfluencersCount || 0,
      label: t('socialInfluencers'),
      onPress: onPressSocial,
    },
    {
      key: 'contacts',
      icon: 'phone',
      color: '#059669',
      value: syncedContactsVotersCount || 0,
      label: t('contactSyncVoters'),
      onPress: onPressContactSync,
    },
  ];

  return (
    <SectionContainer
      title={t('influencerOverview')}
      accentColor="#7C3AED"
      icon={<MaterialDesignIcons name="users" size={13} color="#7C3AED" />}
      onPressHeader={onPressHeader}
      contentStyle={styles.bodyPadding}
    >
      <View style={styles.strip}>
        {items.map((item, idx) => (
          <TouchableOpacity
            key={item.key}
            activeOpacity={0.75}
            onPress={item.onPress}
            style={[
              styles.cell,
              idx < items.length - 1 && {
                borderRightWidth: 0.5,
                borderRightColor: dividerColor,
              },
            ]}
          >
            <Text style={[styles.value, { color: theme.colors.text }]}>
              {item.value.toLocaleString()}
            </Text>
            <View style={styles.labelRow}>
              <MaterialDesignIcons
                size={12}
                name={item.icon}
                color={item.color}
              />
              <Text
                style={[styles.label, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </SectionContainer>
  );
};

const styles = StyleSheet.create({
  bodyPadding: {
    paddingHorizontal: 4,
    paddingVertical: 10,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 3,
  },
  value: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(16),
    fontVariant: ['tabular-nums'],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '100%',
  },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
    flexShrink: 1,
  },
});
