import React, { memo, useState } from 'react';
import { useLanguage } from '../../../languages';
import { PieChart } from 'react-native-chart-kit';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';

export interface GenderDemographicsProps {
  genderData?: {
    male: number;
    female: number;
    other: number;
  };
  ageData?: {
    youth: number; // 18-30
    adult: number; // 31-50
    senior: number; // 50+
  };
  onPressGender?: () => void;
  onPressAge?: () => void;
}

const CHART_HEIGHT = 136;
const PADDING_LEFT = 15;
const DONUT_HOLE_SIZE = 58;

export const GenderDemographicsSection: React.FC<GenderDemographicsProps> = memo(({
  onPressAge,
  onPressGender,
  ageData = { youth: 0, adult: 0, senior: 0 },
  genderData = { male: 0, female: 0, other: 0 },
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const { width: windowWidth } = useWindowDimensions();
  const chartWidth = Math.max(240, windowWidth - 56);
  const isDark = theme.colors.background === '#0F172A';
  const [activeTab, setActiveTab] = useState<'gender' | 'age'>('gender');

  const legendColor = theme.colors.textSecondary || '#64748B';
  const toggleBg = isDark ? '#0F172A' : '#F1F5F9';
  const toggleActiveBg = isDark ? '#1E293B' : '#FFFFFF';
  const toggleBorder = isDark ? '#334155' : '#E2E8F0';

  const genderChartData = [
    {
      name: t('male'),
      population: genderData.male,
      color: '#2563EB',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
    {
      name: t('female'),
      population: genderData.female,
      color: '#EC4899',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
    {
      name: t('otherGender'),
      population: genderData.other,
      color: '#8B5CF6',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
  ];

  const ageChartData = [
    {
      name: '18-30',
      population: ageData.youth,
      color: '#10B981',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
    {
      name: '31-50',
      population: ageData.adult,
      color: '#0284C7',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
    {
      name: '50+',
      population: ageData.senior,
      color: '#F59E0B',
      legendFontColor: legendColor,
      legendFontSize: rfValue(11),
    },
  ];

  const totalGenderVoters = genderData.male + genderData.female + genderData.other;
  const totalAgeVoters = ageData.youth + ageData.adult + ageData.senior;
  const centerTotal = activeTab === 'gender' ? totalGenderVoters : totalAgeVoters;
  const chartConfig = {
    backgroundColor: theme.colors.surface,
    backgroundGradientFrom: theme.colors.surface,
    backgroundGradientTo: theme.colors.surface,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  const tabToggle = (
    <View
      style={[
        styles.toggleGroup,
        { backgroundColor: toggleBg, borderColor: toggleBorder },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setActiveTab('gender')}
        style={[
          styles.toggleBtn,
          activeTab === 'gender' && { backgroundColor: toggleActiveBg },
        ]}
      >
        <Text
          style={[
            styles.toggleText,
            { color: activeTab === 'gender' ? theme.colors.primary : theme.colors.textSecondary },
          ]}
        >
          {t('gender')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setActiveTab('age')}
        style={[
          styles.toggleBtn,
          activeTab === 'age' && { backgroundColor: toggleActiveBg },
        ]}
      >
        <Text
          style={[
            styles.toggleText,
            { color: activeTab === 'age' ? theme.colors.primary : theme.colors.textSecondary },
          ]}
        >
          {t('ageShort')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const handlePressChart = activeTab === 'gender' ? onPressGender : onPressAge;

  return (
    <SectionContainer
      title={t('demographicsTitle')}
      accentColor="#DB2777"
      icon={<MaterialDesignIcons name="gender" size={14} color="#DB2777" />}
      rightElement={tabToggle}
      contentStyle={styles.cardBody}
    >
      <TouchableOpacity
        onPress={handlePressChart}
        style={styles.chartWrapper}
        activeOpacity={handlePressChart ? 0.85 : 1}
      >
        <PieChart
          data={activeTab === 'gender' ? genderChartData : ageChartData}
          width={chartWidth}
          height={CHART_HEIGHT}
          chartConfig={chartConfig}
          accessor="population"
          backgroundColor="transparent"
          paddingLeft={String(PADDING_LEFT)}
          absolute
        />
        <View
          pointerEvents="none"
          style={[
            styles.donutCenter,
            {
              backgroundColor: theme.colors.surface,
              left: chartWidth / 4 + PADDING_LEFT - DONUT_HOLE_SIZE / 2,
              top: (CHART_HEIGHT - DONUT_HOLE_SIZE) / 2,
            },
          ]}
        >
          <Text style={[styles.donutCenterValue, { color: theme.colors.text }]}>
            {centerTotal.toLocaleString()}
          </Text>
        </View>
      </TouchableOpacity>
    </SectionContainer>
  );
});

export default GenderDemographicsSection;

const styles = StyleSheet.create({
  cardBody: {
    paddingVertical: 4,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    borderWidth: 0.5,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  toggleText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  donutCenter: {
    position: 'absolute',
    width: DONUT_HOLE_SIZE,
    height: DONUT_HOLE_SIZE,
    borderRadius: DONUT_HOLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterValue: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
});
