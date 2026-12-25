import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { Theme, darkColors } from '../../../constants/theme';
import { FontFamily } from '../../../utils/typography';
import { Skeleton } from '../../../components/Skeleton';
import { Modal } from '../../../components/Modal';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { ScrollView } from '../../../components/ScrollView';
import { MobileTurnoutSummary } from '../../../store/actions/mobileElection';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

export interface HourlyTurnoutModalProps {
  visible: boolean;
  onClose: () => void;
  booth: {
    id: string;
    boothNumber: number | null;
    name: string;
    wardName?: string | null;
    wardNumber?: number | null;
    acName?: string | null;
    locationBuilding?: string | null;
  } | null;
  summary: MobileTurnoutSummary;
  hourlyData: {
    hourlySurge?: Array<{
      timeSlot?: string;
      hour?: string;
      votesCast?: number;
      count?: number;
      percentage?: number;
    }>;
    boothTurnout?: any;
    summary?: Record<string, any>;
  } | null;
  isLoading?: boolean;
}

export const HourlyTurnoutModal: React.FC<HourlyTurnoutModalProps> = ({
  visible,
  onClose,
  booth,
  summary,
  hourlyData,
  isLoading = false,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme(modalStyles);
  const isDark = theme.colors.background === darkColors.background;

  const surgeList = (hourlyData?.hourlySurge || []).map((s) => ({
    timeSlot: s.timeSlot || s.hour || '',
    votesCast: s.votesCast !== undefined ? s.votesCast : (s.count !== undefined ? s.count : 0),
  }));
  const maxSlotVotes = Math.max(1, ...surgeList.map((s) => s.votesCast));

  const peakSlot = surgeList.length > 0
    ? [...surgeList].sort((a, b) => b.votesCast - a.votesCast)[0]
    : null;

  const formatSlotLabel = (slot: string) => {
    if (!slot) return '';
    const hour = parseInt(slot.split(':')[0], 10);
    if (isNaN(hour)) return slot;
    const startPeriod = hour >= 12 ? 'PM' : 'AM';
    const startH = hour % 12 === 0 ? 12 : hour % 12;
    const nextH = (hour + 1) % 12 === 0 ? 12 : (hour + 1) % 12;
    const nextPeriod = (hour + 1) >= 12 && (hour + 1) < 24 ? 'PM' : 'AM';
    return `${startH}:00 ${startPeriod} - ${nextH}:00 ${nextPeriod}`;
  };

  const successCol = isDark ? '#34D399' : '#059669';
  const warningCol = isDark ? '#FBBF24' : '#D97706';
  const maleCol = isDark ? '#60A5FA' : '#2563EB';
  const femaleCol = isDark ? '#F472B6' : '#DB2777';
  const maleBg = isDark ? 'rgba(30, 58, 138, 0.25)' : '#EFF6FF';
  const femaleBg = isDark ? 'rgba(131, 24, 67, 0.25)' : '#FDF2F8';

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.handleWrap}>
        <View style={styles.handle} />
      </View>

      {/* Booth Context Row */}
      <View style={styles.boothRow}>
        <View style={styles.badgeBox}>
          <Text style={styles.badgeText}>#{booth?.boothNumber || '-'}</Text>
        </View>
        <View style={styles.boothInfo}>
          <Text style={styles.boothName} numberOfLines={1}>
            {booth?.name || t('noBoothAssignedForElection')}
          </Text>
          {Boolean(booth?.locationBuilding || booth?.wardName) && (
            <Text style={styles.boothSub} numberOfLines={1}>
              {booth?.locationBuilding || booth?.wardName}
            </Text>
          )}
        </View>
      </View>

      {/* Turnout Summary Strip */}
      <View style={styles.summaryStrip}>
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>{t('totalVoters')}</Text>
          <Text style={styles.summaryValue}>{summary.totalVoters.toLocaleString()}</Text>
        </View>
        <View style={styles.gridDivider} />
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>{t('voted')}</Text>
          <Text style={[styles.summaryValue, { color: successCol }]}>
            {summary.votedCount.toLocaleString()} ({summary.turnoutPercentage}%)
          </Text>
        </View>
        <View style={styles.gridDivider} />
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>{t('pending')}</Text>
          <Text style={[styles.summaryValue, { color: warningCol }]}>
            {summary.pendingCount.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* Demographics Strip */}
      <View style={styles.demographicRow}>
        <View style={[styles.demoPill, { backgroundColor: maleBg }]}>
          <MaterialDesignIcons name="gender-male" size={14} color={maleCol} />
          <Text style={[styles.demoText, { color: maleCol }]}>
            {t('male')}: {summary.votedMale || 0}
          </Text>
        </View>
        <View style={[styles.demoPill, { backgroundColor: femaleBg }]}>
          <MaterialDesignIcons name="gender-female" size={14} color={femaleCol} />
          <Text style={[styles.demoText, { color: femaleCol }]}>
            {t('female')}: {summary.votedFemale || 0}
          </Text>
        </View>
        {summary.votedOther > 0 && (
          <View style={[styles.demoPill, { backgroundColor: theme.colors.inputBackground }]}>
            <MaterialDesignIcons name="gender-male-female" size={14} color={theme.colors.textSecondary} />
            <Text style={[styles.demoText, { color: theme.colors.textSecondary }]}>
              {t('other')}: {summary.votedOther}
            </Text>
          </View>
        )}
      </View>

      {/* Hourly Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('turnoutByHour')}</Text>
      </View>

      <ScrollView
        style={styles.modalScroll}
        showsVerticalScrollIndicator={false}
        useFlex={false}
        useThemeBackground={false}
      >
        {isLoading ? (
          <View style={styles.slotsList}>
            {[1, 2, 3, 4].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.slotRow,
                  { borderBottomWidth: idx === 4 ? 0 : 1 },
                ]}
              >
                <View style={styles.slotHeaderRow}>
                  <Skeleton width={120} height={14} borderRadius={4} />
                  <Skeleton width={52} height={14} borderRadius={4} />
                </View>
                <Skeleton width="100%" height={5} borderRadius={2.5} />
              </View>
            ))}
          </View>
        ) : surgeList.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialDesignIcons name="clock-outline" size={28} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>{t('noHourlyDataYet')}</Text>
          </View>
        ) : (
          <View style={styles.slotsList}>
            {surgeList.map((slot, idx) => {
              const fillPct = Math.min(100, Math.round((slot.votesCast / maxSlotVotes) * 100));
              const isPeak = Boolean(peakSlot && peakSlot.votesCast > 0 && peakSlot.timeSlot === slot.timeSlot);

              return (
                <View
                  key={slot.timeSlot || idx}
                  style={[
                    styles.slotRow,
                    { borderBottomWidth: idx === surgeList.length - 1 ? 0 : 1 },
                  ]}
                >
                  <View style={styles.slotHeaderRow}>
                    <View style={styles.slotTimeRow}>
                      <MaterialDesignIcons
                        name={isPeak ? 'fire' : 'clock-time-four-outline'}
                        size={15}
                        color={isPeak ? '#F59E0B' : theme.colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.slotTimeText,
                          isPeak && { fontFamily: FontFamily.bold, color: successCol },
                        ]}
                      >
                        {formatSlotLabel(slot.timeSlot)}
                      </Text>
                    </View>
                    <View style={styles.slotCountBox}>
                      <Text style={[styles.slotCountNumber, isPeak && { color: successCol }]}>
                        {slot.votesCast}
                      </Text>
                      <Text style={styles.slotCountUnit}>{t('votes')}</Text>
                    </View>
                  </View>

                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${fillPct}%`,
                          backgroundColor: isPeak ? '#10B981' : theme.colors.primary,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Modal>
  );
};

const modalStyles = (theme: Theme) =>
  StyleSheet.create({
    handleWrap: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 6,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
    },
    boothRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 16,
      paddingBottom: 10,
    },
    badgeBox: {
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 4,
      backgroundColor: theme.colors.vegBackground,
    },
    badgeText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12),
      color: theme.colors.primary,
      fontVariant: ['tabular-nums'],
    },
    boothInfo: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    boothName: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13.5),
      color: theme.colors.text,
    },
    boothSub: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
    },
    summaryStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
      paddingVertical: 10,
    },
    summaryCol: {
      flex: 1,
      alignItems: 'center',
    },
    gridDivider: {
      width: 1,
      height: 28,
      backgroundColor: theme.colors.border,
    },
    summaryLabel: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
      marginBottom: 2,
    },
    summaryValue: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13),
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    demographicRow: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    demoPill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: 6,
      borderRadius: 8,
    },
    demoText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(11),
      fontVariant: ['tabular-nums'],
    },
    sectionHeader: {
      paddingHorizontal: 16,
      paddingTop: 2,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    sectionTitle: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    modalScroll: {
      flexGrow: 0,
    },
    emptyBox: {
      paddingVertical: 32,
      paddingHorizontal: 24,
      alignItems: 'center',
      gap: 6,
    },
    emptyText: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(12),
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    slotsList: {
      paddingBottom: 8,
    },
    slotRow: {
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 0,
      borderBottomColor: theme.colors.border,
      gap: 6,
    },
    slotHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    slotTimeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    slotTimeText: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(12),
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    slotCountBox: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
    },
    slotCountNumber: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(12.5),
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    slotCountUnit: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
    },
    barTrack: {
      height: 5,
      borderRadius: 2.5,
      overflow: 'hidden',
      width: '100%',
      backgroundColor: theme.colors.inputBackground,
    },
    barFill: {
      height: '100%',
      borderRadius: 2.5,
    },
  });

export default HourlyTurnoutModal;
