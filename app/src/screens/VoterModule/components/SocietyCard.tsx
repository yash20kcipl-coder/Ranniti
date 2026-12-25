import React, { memo } from 'react';
import { Theme, darkColors } from '../../../constants/theme';
import { listSize, listText } from '../listTokens';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { SocietyGroupItem } from '../../../store/reducers/voters';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export interface SocietyCardProps {
  item: SocietyGroupItem;
  onViewVoters: (societyName: string) => void;
  t: (key: any) => string;
}

export const SocietyCard: React.FC<SocietyCardProps> = memo(({
  item,
  onViewVoters,
  t,
}) => {
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);
  const isDark = theme.colors.background === darkColors.background;
  const maleColor = isDark ? '#60A5FA' : '#2563EB';
  const femaleColor = isDark ? '#F472B6' : '#EC4899';

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityHint={t('viewSocietyVoters')}
      onPress={() => onViewVoters(item.societyName)}
    >
      <View style={styles.iconBox}>
        <MaterialDesignIcons name="office-building-outline" size={listSize.icon} color={theme.colors.primary} />
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{item.societyName}</Text>
        {Boolean(item.boothNumbers) && (
          <Text style={styles.detail} numberOfLines={1}>
            {t('booth')}: {item.boothNumbers}
          </Text>
        )}
        <Text style={styles.detail}>
          {t('households')}: {item.totalHouseholds}
        </Text>
        <View style={styles.genderRow}>
          <View
            style={styles.genderItem}
            accessibilityLabel={`${t('male')}: ${item.maleCount}`}
          >
            <MaterialDesignIcons name="gender-male" size={listSize.smallIcon} color={maleColor} />
            <Text style={styles.genderCount}>{item.maleCount.toLocaleString()}</Text>
          </View>
          <View
            style={styles.genderItem}
            accessibilityLabel={`${t('female')}: ${item.femaleCount}`}
          >
            <MaterialDesignIcons name="gender-female" size={listSize.smallIcon} color={femaleColor} />
            <Text style={styles.genderCount}>{item.femaleCount.toLocaleString()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.total}>
        <Text style={styles.totalCount}>{item.totalVoters.toLocaleString()}</Text>
        <Text style={styles.detail}>{t('votersCount')}</Text>
      </View>
      <MaterialDesignIcons name="chevron-right" size={listSize.icon} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );
});

export default SocietyCard;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: 12,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      borderRadius: 0,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    iconBox: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.vegBackground,
    },
    info: {
      flex: 1,
    },
    name: {
      ...listText.name,
      color: theme.colors.text,
    },
    detail: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    genderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 2,
    },
    genderItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    genderCount: {
      ...listText.captionStrong,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    total: {
      alignItems: 'flex-end',
    },
    totalCount: {
      ...listText.name,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
  });
