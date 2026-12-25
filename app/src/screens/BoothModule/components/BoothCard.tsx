import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Theme, darkColors } from '../../../constants/theme';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { BoothItem } from '../../../store/reducers/booths';
import { listSize, listText } from '../../VoterModule/listTokens';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface BoothCardProps {
  booth: BoothItem;
  onPress?: (booth: BoothItem) => void;
  onPressVoters?: (booth: BoothItem) => void;
}

export const BoothCard: React.FC<BoothCardProps> = memo(({
  booth,
  onPress,
  onPressVoters,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);
  const isDark = theme.colors.background === darkColors.background;

  const totalVoters = booth.totalVoters || 0;
  const maleCount = booth.maleCount || 0;
  const femaleCount = booth.femaleCount || 0;
  const otherCount = booth.otherCount || 0;

  const { malePct, femalePct, otherPct } = useMemo(() => {
    const sumGender = maleCount + femaleCount + otherCount;
    const denom = sumGender > 0 ? sumGender : (totalVoters > 0 ? totalVoters : 1);
    const m = Math.round((maleCount / denom) * 100);
    const f = Math.round((femaleCount / denom) * 100);
    const o = Math.max(0, 100 - m - f);
    return { malePct: m, femalePct: f, otherPct: o };
  }, [maleCount, femaleCount, otherCount, totalVoters]);

  const metaParts: string[] = [];
  if (booth.wardNumber) metaParts.push(`${t('ward')} ${booth.wardNumber}`);
  else if (booth.wardName) metaParts.push(booth.wardName);
  if (booth.acName) metaParts.push(booth.acName);
  const metaLine = metaParts.join(' · ');

  const handleCardPress = () => {
    if (onPressVoters) {
      onPressVoters(booth);
    } else if (onPress) {
      onPress(booth);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handleCardPress}
      style={styles.row}
    >
      {/* Top Row matching VoterCard / InfluencerCard / FamilyCard */}
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.avatarBox,
            {
              backgroundColor: isDark ? '#1E3A8A30' : '#E8EEFD',
            },
          ]}
        >
          <Text
            style={[
              styles.avatarNumber,
              { color: isDark ? '#93C5FD' : '#1E40AF' },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            #{booth.boothNumber}
          </Text>
        </View>

        <View style={styles.infoCol}>
          <Text style={styles.nameText} numberOfLines={1}>
            {booth.name}
          </Text>
          {Boolean(metaLine) && (
            <Text style={styles.metaText} numberOfLines={1}>
              {metaLine}
            </Text>
          )}
          {Boolean(booth.locationBuilding) && (
            <Text style={styles.captionText} numberOfLines={1}>
              {booth.locationBuilding}
            </Text>
          )}
        </View>

        <View style={styles.countWrap}>
          <View style={styles.countTexts}>
            <Text style={styles.countNumber}>{totalVoters.toLocaleString()}</Text>
            <Text style={styles.countCaption} numberOfLines={1}>
              {t('votersCount')}
            </Text>
          </View>
          <ChevronRight {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
        </View>
      </View>

      {/* Inline Gender Bar & Breakdown */}
      <View style={styles.genderSection}>
        <View style={styles.genderBarTrack}>
          {malePct > 0 && (
            <View
              style={[
                styles.genderBarSegment,
                { width: `${malePct}%`, backgroundColor: '#2563EB' },
              ]}
            />
          )}
          {femalePct > 0 && (
            <View
              style={[
                styles.genderBarSegment,
                { width: `${femalePct}%`, backgroundColor: '#EC4899' },
              ]}
            />
          )}
          {otherPct > 0 && otherCount > 0 && (
            <View
              style={[
                styles.genderBarSegment,
                { width: `${otherPct}%`, backgroundColor: '#8B5CF6' },
              ]}
            />
          )}
        </View>

        <View style={styles.genderRow}>
          <View style={styles.genderItem}>
            <MaterialDesignIcons name="gender-male" size={listSize.smallIcon} color="#2563EB" />
            <Text
              style={[
                styles.genderText,
                { color: isDark ? '#93C5FD' : '#1E40AF' },
              ]}
              numberOfLines={1}
            >
              {t('male')}: <Text style={styles.genderBold}>{maleCount.toLocaleString()}</Text> ({malePct}%)
            </Text>
          </View>

          <View style={styles.genderItem}>
            <MaterialDesignIcons name="gender-female" size={listSize.smallIcon} color="#EC4899" />
            <Text
              style={[
                styles.genderText,
                { color: isDark ? '#F9A8D4' : '#9D174D' },
              ]}
              numberOfLines={1}
            >
              {t('female')}: <Text style={styles.genderBold}>{femaleCount.toLocaleString()}</Text> ({femalePct}%)
            </Text>
          </View>

          {otherCount > 0 && (
            <View style={styles.genderItem}>
              <MaterialDesignIcons name="gender-trans" size={listSize.smallIcon} color="#8B5CF6" />
              <Text
                style={[
                  styles.genderText,
                  { color: isDark ? '#C4B5FD' : '#5B21B6' },
                ]}
                numberOfLines={1}
              >
                {t('otherGender')}: <Text style={styles.genderBold}>{otherCount.toLocaleString()}</Text> ({otherPct}%)
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default BoothCard;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 0.5,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatarBox: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.avatar / 2,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
    },
    avatarNumber: {
      ...listText.bodyStrong,
      fontVariant: ['tabular-nums'],
    },
    infoCol: {
      flex: 1,
    },
    nameText: {
      ...listText.name,
      color: theme.colors.text,
    },
    metaText: {
      ...listText.captionStrong,
      color: theme.colors.primary,
    },
    captionText: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    countWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    countTexts: {
      alignItems: 'flex-end',
    },
    countNumber: {
      ...listText.name,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    countCaption: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    genderSection: {
      gap: 6,
      paddingLeft: listSize.avatar + 12,
    },
    genderBarTrack: {
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      flexDirection: 'row',
      backgroundColor: theme.colors.border,
    },
    genderBarSegment: {
      height: '100%',
    },
    genderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 12,
    },
    genderItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    genderText: {
      ...listText.caption,
      fontVariant: ['tabular-nums'],
    },
    genderBold: {
      fontFamily: listText.captionStrong.fontFamily,
    },
  });
