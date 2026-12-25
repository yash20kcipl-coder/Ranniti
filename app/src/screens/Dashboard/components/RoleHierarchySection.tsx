import React, { useMemo } from 'react';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { SectionContainer } from './SectionContainer';
import { darkColors } from '../../../constants/theme';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Shield, Award, Users, UserCheck, ChevronRight } from 'lucide-react-native';

interface RoleHierarchySectionProps {
  role: string;
  hierarchy: {
    acLeadersCount: number;
    subLeadersCount: number;
    supportersCount: number;
  };
  onPressAcLeaders?: () => void;
  onPressSubLeaders?: () => void;
  onPressSupporters?: () => void;
  onPressHeader?: () => void;
}

interface HierarchyCardConfig {
  key: string;
  title: string;
  count: number;
  accentColor: string;
  iconBg: string;
  icon: React.ReactNode;
  onPress?: () => void;
}

export const RoleHierarchySection: React.FC<RoleHierarchySectionProps> = ({
  role,
  hierarchy,
  onPressAcLeaders,
  onPressSubLeaders,
  onPressSupporters,
  onPressHeader,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === darkColors.background;

  const cards: HierarchyCardConfig[] = useMemo(() => {
    const list: HierarchyCardConfig[] = [];

    if (role === 'pc_leader') {
      list.push({
        key: 'ac_leaders',
        title: t('acLeadersCount'),
        count: hierarchy?.acLeadersCount || 0,
        accentColor: '#2563EB',
        iconBg: '#DBEAFE',
        icon: <Award size={13} color="#2563EB" />,
        onPress: onPressAcLeaders,
      });
    }

    if (role === 'pc_leader' || role === 'ac_leader') {
      list.push({
        key: 'sub_leaders',
        title: t('subLeadersCount'),
        count: hierarchy?.subLeadersCount || 0,
        accentColor: '#7C3AED',
        iconBg: '#EDE9FE',
        icon: <Users size={13} color="#7C3AED" />,
        onPress: onPressSubLeaders,
      });
    }

    list.push({
      key: 'supporters',
      title: t('supportersCount'),
      count: hierarchy?.supportersCount || 0,
      accentColor: '#059669',
      iconBg: '#D1FAE5',
      icon: <UserCheck size={13} color="#059669" />,
      onPress: onPressSupporters,
    });

    return list;
  }, [role, hierarchy, t, onPressAcLeaders, onPressSubLeaders, onPressSupporters]);

  const rightElement = onPressHeader ? (
    <ChevronRight size={15} color={theme.colors.textSecondary} />
  ) : undefined;

  return (
    <SectionContainer
      title={t('roleHierarchy')}
      rightElement={rightElement}
      onPressHeader={onPressHeader}
      contentStyle={styles.cardBody}
      accentColor={theme.colors.primary || '#1E40AF'}
      icon={<Shield size={16} color={theme.colors.primary || '#1E40AF'} />}
    >
      <View>
        {cards.map((item, index) => (
          <TouchableOpacity
            key={item.key}
            activeOpacity={0.7}
            onPress={item.onPress}
            style={[
              styles.listItem,
              index !== cards.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
              },
            ]}
          >
            <View style={styles.listItemLeft}>
              <View
                style={[
                  styles.listIconBox,
                  { backgroundColor: isDark ? `${item.accentColor}26` : item.iconBg },
                ]}
              >
                {item.icon}
              </View>
              <Text
                style={[styles.listTitle, { color: theme.colors.text || '#0F172A' }]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
            </View>
            <View style={styles.listItemRight}>
              <Text style={[styles.listCount, { color: item.accentColor }]}>
                {item.count.toLocaleString()}
              </Text>
              <ChevronRight size={15} color="#94A3B8" />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </SectionContainer>
  );
};

const styles = StyleSheet.create({
  cardBody: {
    paddingVertical: 4,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  listIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listTitle: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12.5),
  },
  listItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listCount: {
    fontFamily: FontFamily.black,
    fontSize: rfValue(14),
    fontVariant: ['tabular-nums'],
  },
});
