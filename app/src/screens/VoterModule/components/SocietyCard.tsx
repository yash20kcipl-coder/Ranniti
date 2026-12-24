import React, { memo } from 'react';
import { Theme } from '../../../constants/theme';
import { listSize, listText } from '../listTokens';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { Building2, ChevronRight } from 'lucide-react-native';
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

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityHint={t('viewSocietyVoters')}
      onPress={() => onViewVoters(item.societyName)}
    >
      <View style={styles.iconBox}>
        <Building2 size={listSize.icon} color={theme.colors.primary} />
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
        <Text style={styles.detail}>
          {t('male')}: {item.maleCount}, {t('female')}: {item.femaleCount}
        </Text>
      </View>

      <View style={styles.total}>
        <Text style={styles.totalCount}>{item.totalVoters}</Text>
        <Text style={styles.detail}>{t('votersCount')}</Text>
      </View>
      <ChevronRight size={listSize.icon} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );
});

export default SocietyCard;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    iconBox: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#E8EEFD',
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
    total: {
      alignItems: 'flex-end',
    },
    totalCount: {
      ...listText.name,
      color: theme.colors.text,
    },
  });
