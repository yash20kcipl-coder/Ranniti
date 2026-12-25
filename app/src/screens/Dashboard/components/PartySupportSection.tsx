import React, { memo, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { Skeleton } from '../../../components';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { SectionContainer } from './SectionContainer';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { useLanguage } from '../../../languages';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { PartySupportData } from '../../../store/reducers/dashboard';

const UNDECIDED_COLOR = '#F59E0B';
const KNOWN_COLOR = '#16A34A';
const OTHER_GROUP_COLOR = '#64748B';
const FALLBACK_PARTY_COLOR = '#4338CA';
const DONUT_SIZE = 126;
const DONUT_STROKE = 15;

interface PartySegment {
  id: string;
  label: string;
  sublabel?: string;
  symbolLogo?: string | null;
  count: number;
  sharePct: number;
  color: string;
}

export interface PartySupportSectionProps {
  data: PartySupportData | null;
  loading: boolean;
  onPressOpenSurveys: () => void;
}

export const PartySupportSection: React.FC<PartySupportSectionProps> = memo(({
  data,
  loading,
  onPressOpenSurveys,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme();
  const isDark = theme.colors.background === '#0F172A';
  const [viewMode, setViewMode] = useState<'bars' | 'donut'>('bars');

  const computed = useMemo(() => {
    const totalVoters = data?.totalVoters ?? 0;
    const decidedCount = data?.decidedCount ?? 0;
    const undecidedCount = data?.undecidedCount ?? 0;
    const decidedPct = data?.decidedPct ?? 0;
    const undecidedPct = data?.undecidedPct ?? 0;
    const decidedParties = (data?.partyBreakdown ?? []).filter((p) => p.count > 0);
    const getShortName = (abbreviation: string | null, partyName: string) =>
      abbreviation?.trim() || partyName;

    const barRows: PartySegment[] = [
      ...(undecidedCount > 0 || decidedParties.length === 0
        ? [
          {
            id: 'undecided',
            label: t('undecidedLabel'),
            count: undecidedCount,
            sharePct: totalVoters > 0 ? (undecidedCount / totalVoters) * 100 : 0,
            color: UNDECIDED_COLOR,
          },
        ]
        : []),
      ...decidedParties.map((p) => ({
        id: p.partyId,
        label: getShortName(p.abbreviation, p.partyName),
        symbolLogo: p.symbolLogo,
        count: p.count,
        sharePct: p.sharePct,
        color: p.color || FALLBACK_PARTY_COLOR,
      })),
    ];

    const topFive = decidedParties.slice(0, 5);
    const remaining = decidedParties.slice(5);
    const otherCount = remaining.reduce((sum, p) => sum + p.count, 0);

    const donutSegments: PartySegment[] = [
      ...(undecidedCount > 0
        ? [
          {
            id: 'undecided',
            label: t('undecidedLabel'),
            count: undecidedCount,
            sharePct: totalVoters > 0 ? (undecidedCount / totalVoters) * 100 : 0,
            color: UNDECIDED_COLOR,
          },
        ]
        : []),
      ...topFive.map((p) => ({
        id: p.partyId,
        label: getShortName(p.abbreviation, p.partyName),
        symbolLogo: p.symbolLogo,
        count: p.count,
        sharePct: p.sharePct,
        color: p.color || FALLBACK_PARTY_COLOR,
      })),
      ...(otherCount > 0
        ? [
          {
            id: 'other-parties',
            label: t('otherParties'),
            sublabel: `${remaining.length}`,
            count: otherCount,
            sharePct: totalVoters > 0 ? (otherCount / totalVoters) * 100 : 0,
            color: OTHER_GROUP_COLOR,
          },
        ]
        : []),
    ];

    return {
      totalVoters,
      decidedCount,
      undecidedCount,
      decidedPct,
      undecidedPct,
      decidedParties,
      barRows,
      donutSegments,
      maxBarCount: Math.max(...barRows.map((r) => r.count), 1),
    };
  }, [data, t]);

  // Hide gracefully when endpoint is unavailable or failed (prevents crashing older backends)
  if (!data && !loading) {
    return null;
  }

  const palette = {
    badgeBg:
      computed.decidedPct > 0
        ? isDark
          ? 'rgba(22, 163, 74, 0.16)'
          : '#ECFDF5'
        : isDark
          ? 'rgba(245, 158, 11, 0.14)'
          : '#FFFBEB',
    badgeText:
      computed.decidedPct > 0
        ? isDark
          ? '#6EE7B7'
          : '#166534'
        : isDark
          ? '#FCD34D'
          : '#92400E',
    badgeDot: computed.decidedPct > 0 ? KNOWN_COLOR : UNDECIDED_COLOR,
    amberBg: isDark ? 'rgba(245, 158, 11, 0.10)' : '#FFFBEB',
    amberLabel: isDark ? '#FCD34D' : '#92400E',
    greenBg: isDark ? 'rgba(22, 163, 74, 0.10)' : '#F0FDF4',
    greenLabel: isDark ? '#6EE7B7' : '#065F46',
    trackBg: isDark ? '#334155' : '#F1F5F9',
    ctaRowBg: isDark ? 'rgba(148, 163, 184, 0.08)' : '#F8FAFC',
    toggleBg: isDark ? '#0F172A' : '#F1F5F9',
    toggleActiveBg: isDark ? '#1E293B' : '#FFFFFF',
    divider: isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9',
  };

  if (loading && !data) {
    return (
      <SectionContainer
        title={t('partySupportTitle')}
        accentColor="#4F46E5"
        icon={<MaterialDesignIcons name="flag" size={13} color="#4F46E5" />}
        rightElement={<Skeleton width={68} height={20} borderRadius={6} />}
      >
        <View style={styles.sectionStack}>
          <View style={styles.statRow}>
            <Skeleton width="48.5%" height={50} borderRadius={7} />
            <Skeleton width="48.5%" height={50} borderRadius={7} />
          </View>
          <Skeleton width="100%" height={6} borderRadius={3} />
          <View style={[styles.emptyActionRow, { backgroundColor: palette.ctaRowBg }]}>
            <Skeleton width="52%" height={12} borderRadius={4} />
            <Skeleton width={92} height={28} borderRadius={6} />
          </View>
        </View>
      </SectionContainer>
    );
  }

  const isEmptyState = computed.decidedParties.length === 0;
  const radius = (DONUT_SIZE - DONUT_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const donutTotal = computed.donutSegments.reduce((sum, seg) => sum + seg.count, 0);
  const gapPx = computed.donutSegments.length > 1 ? 3 : 0;

  let cumulativeOffset = 0;
  const renderedArcs = computed.donutSegments.map((seg) => {
    const ratio = donutTotal > 0 ? seg.count / donutTotal : 0;
    const rawLen = ratio * circumference;
    const dashLen = Math.max(0, rawLen - gapPx);
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += rawLen;
    return { ...seg, dashLen, dashOffset };
  });

  const knownBadge = (
    <View style={[styles.knownBadge, { backgroundColor: palette.badgeBg }]}>
      <View style={[styles.badgeDot, { backgroundColor: palette.badgeDot }]} />
      <Text style={[styles.knownBadgeText, { color: palette.badgeText }]}>
        {computed.decidedPct}% {t('partyKnownBadge')}
      </Text>
    </View>
  );

  return (
    <SectionContainer
      rightElement={knownBadge}
      title={t('partySupportTitle')}
      accentColor="#4F46E5"
      icon={<MaterialDesignIcons name="flag" size={13} color="#4F46E5" />}
    >
      <View style={styles.sectionStack}>
        {isEmptyState ? (
          <>
            <View style={styles.statRow}>
              <View style={[styles.statBox, { backgroundColor: palette.amberBg }]}>
                <Text style={[styles.statLabel, { color: palette.amberLabel }]} numberOfLines={1}>
                  {t('undecidedLabel')}
                </Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.colors.text }]}>
                    {computed.undecidedCount.toLocaleString()}
                  </Text>
                  <Text style={[styles.statPct, { color: theme.colors.textSecondary }]}>
                    {computed.undecidedPct}%
                  </Text>
                </View>
              </View>

              <View style={[styles.statBox, { backgroundColor: palette.greenBg }]}>
                <Text style={[styles.statLabel, { color: palette.greenLabel }]} numberOfLines={1}>
                  {t('partyKnown')}
                </Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.colors.text }]}>0</Text>
                  <Text style={[styles.statPct, { color: theme.colors.textSecondary }]}>0%</Text>
                </View>
              </View>
            </View>

            <View style={[styles.ratioTrack, { backgroundColor: palette.trackBg }]}>
              {computed.undecidedCount > 0 ? (
                <View
                  style={[
                    styles.ratioSegment,
                    { flex: computed.undecidedCount, backgroundColor: UNDECIDED_COLOR },
                  ]}
                />
              ) : null}
            </View>

            <View style={[styles.emptyActionRow, { backgroundColor: palette.ctaRowBg }]}>
              <Text
                style={[styles.emptyActionText, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {t('noPartiesTaggedTitle')}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onPressOpenSurveys}
                style={[styles.ctaButton, { backgroundColor: theme.colors.primary }]}
                accessibilityRole="button"
              >
                <Text style={styles.ctaButtonText}>{t('openSurveys')}</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <View style={styles.populatedTopRow}>
              <View style={styles.compactMetrics}>
                <View style={styles.compactMetricBlock}>
                  <View style={styles.compactLabelRow}>
                    <View style={[styles.smallRoundDot, { backgroundColor: UNDECIDED_COLOR }]} />
                    <Text style={[styles.compactLabel, { color: palette.amberLabel }]}>
                      {t('undecidedLabel')}
                    </Text>
                  </View>
                  <View style={styles.statValueRow}>
                    <Text style={[styles.compactValue, { color: theme.colors.text }]}>
                      {computed.undecidedCount.toLocaleString()}
                    </Text>
                    <Text style={[styles.statPct, { color: theme.colors.textSecondary }]}>
                      {computed.undecidedPct}%
                    </Text>
                  </View>
                </View>

                <View style={[styles.metricDivider, { backgroundColor: palette.divider }]} />

                <View style={styles.compactMetricBlock}>
                  <View style={styles.compactLabelRow}>
                    <View style={[styles.smallRoundDot, { backgroundColor: KNOWN_COLOR }]} />
                    <Text style={[styles.compactLabel, { color: palette.greenLabel }]}>
                      {t('partyKnown')}
                    </Text>
                  </View>
                  <View style={styles.statValueRow}>
                    <Text style={[styles.compactValue, { color: theme.colors.text }]}>
                      {computed.decidedCount.toLocaleString()}
                    </Text>
                    <Text style={[styles.statPct, { color: theme.colors.textSecondary }]}>
                      {computed.decidedPct}%
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[styles.toggleGroup, { backgroundColor: palette.toggleBg }]}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setViewMode('bars')}
                  style={[
                    styles.toggleBtn,
                    viewMode === 'bars' && { backgroundColor: palette.toggleActiveBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      {
                        color:
                          viewMode === 'bars'
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {t('barsView')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setViewMode('donut')}
                  style={[
                    styles.toggleBtn,
                    viewMode === 'donut' && { backgroundColor: palette.toggleActiveBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      {
                        color:
                          viewMode === 'donut'
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {t('donutView')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {viewMode === 'bars' ? (
              <ScrollView
                style={styles.barsScroll}
                contentContainerStyle={styles.barsList}
                nestedScrollEnabled
                showsVerticalScrollIndicator={computed.barRows.length > 5}
              >
                {computed.barRows.map((row) => {
                  const widthPct =
                    computed.maxBarCount > 0 ? (row.count / computed.maxBarCount) * 100 : 0;
                  return (
                    <View key={row.id} style={styles.populatedBarRow}>
                      <View style={styles.populatedBarLabelWrap}>
                        {row.symbolLogo ? (
                          <SafeImage
                            uri={row.symbolLogo}
                            name={row.label}
                            style={styles.partyLogoImg}
                            containerStyles={styles.partyLogoBox}
                            resizeMode="contain"
                          />
                        ) : (
                          <View style={[styles.squareDot, { backgroundColor: row.color }]} />
                        )}
                        <Text
                          style={[styles.barLabel, { color: theme.colors.text }]}
                          numberOfLines={1}
                        >
                          {row.label}
                        </Text>
                      </View>
                      <View style={[styles.barTrack, { backgroundColor: palette.trackBg }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${row.count > 0 ? Math.max(widthPct, 2) : 0}%`,
                              backgroundColor: row.color,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.populatedCountCol}>
                        <Text style={[styles.populatedCount, { color: theme.colors.text }]}>
                          {row.count.toLocaleString()}
                        </Text>
                        <Text
                          style={[
                            styles.populatedShare,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          {row.sharePct.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.donutContainer}>
                <View style={styles.donutGraphicWrap}>
                  <Svg
                    width={DONUT_SIZE}
                    height={DONUT_SIZE}
                    viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
                  >
                    <G rotation={-90} origin={`${DONUT_SIZE / 2}, ${DONUT_SIZE / 2}`}>
                      <Circle
                        cx={DONUT_SIZE / 2}
                        cy={DONUT_SIZE / 2}
                        r={radius}
                        fill="none"
                        stroke={palette.trackBg}
                        strokeWidth={DONUT_STROKE}
                      />
                      {renderedArcs.map((arc) => (
                        <Circle
                          key={arc.id}
                          cx={DONUT_SIZE / 2}
                          cy={DONUT_SIZE / 2}
                          r={radius}
                          fill="none"
                          stroke={arc.color}
                          strokeWidth={DONUT_STROKE}
                          strokeDasharray={`${arc.dashLen} ${circumference}`}
                          strokeDashoffset={arc.dashOffset}
                          strokeLinecap="butt"
                        />
                      ))}
                    </G>
                  </Svg>
                  <View style={styles.donutCenterOverlay} pointerEvents="none">
                    <Text style={[styles.donutCenterPct, { color: theme.colors.text }]}>
                      {computed.decidedPct}%
                    </Text>
                    <Text style={[styles.donutCenterTitle, { color: theme.colors.textSecondary }]}>
                      {t('partyKnownBadge')}
                    </Text>
                  </View>
                </View>

                <View style={styles.donutLegend}>
                  {computed.donutSegments.map((seg) => (
                    <View key={seg.id} style={styles.legendRow}>
                      <View style={styles.legendLeft}>
                        {seg.symbolLogo ? (
                          <SafeImage
                            uri={seg.symbolLogo}
                            name={seg.label}
                            style={styles.partyLogoImg}
                            containerStyles={styles.partyLogoBox}
                            resizeMode="contain"
                          />
                        ) : (
                          <View style={[styles.squareDot, { backgroundColor: seg.color }]} />
                        )}
                        <Text
                          style={[styles.legendLabel, { color: theme.colors.text }]}
                          numberOfLines={1}
                        >
                          {seg.label}
                        </Text>
                        {seg.sublabel ? (
                          <Text
                            style={[styles.legendSub, { color: theme.colors.textSecondary }]}
                          >
                            ({seg.sublabel})
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.legendRight}>
                        <Text style={[styles.populatedCount, { color: theme.colors.text }]}>
                          {seg.count.toLocaleString()}
                        </Text>
                        <Text
                          style={[styles.populatedShare, { color: theme.colors.textSecondary }]}
                        >
                          {seg.sharePct.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </View>
    </SectionContainer>
  );
});

export default PartySupportSection;

const styles = StyleSheet.create({
  sectionStack: {
    gap: 8,
  },
  knownBadge: {
    gap: 4,
    borderRadius: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
  },
  badgeDot: {
    width: 4,
    height: 4,
    borderRadius: 2.5,
  },
  knownBadgeText: {
    fontSize: rfValue(10),
    fontFamily: FontFamily.bold,
    fontVariant: ['tabular-nums'],
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  statLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  statValue: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(16),
    fontVariant: ['tabular-nums'],
  },
  statPct: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
  ratioTrack: {
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  ratioSegment: {
    height: '100%',
  },
  emptyActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 7,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
  },
  emptyActionText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12),
  },
  ctaButton: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    minHeight: 30,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
  },
  populatedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  compactMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  metricDivider: {
    width: 1,
    height: 26,
  },
  compactMetricBlock: {
    gap: 1,
  },
  compactLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallRoundDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  compactLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  compactValue: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(16),
    fontVariant: ['tabular-nums'],
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: 6,
    padding: 2,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 5,
  },
  toggleText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
  },
  squareDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
    flexShrink: 0,
  },
  partyLogoBox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    overflow: 'hidden',
    flexShrink: 0,
  },
  partyLogoImg: {
    width: 18,
    height: 18,
  },
  barLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12),
    flexShrink: 1,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  barsScroll: {
    maxHeight: 185,
  },
  barsList: {
    gap: 7,
  },
  populatedBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 20,
  },
  populatedBarLabelWrap: {
    width: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  populatedCountCol: {
    width: 90,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'baseline',
    gap: 4,
  },
  populatedCount: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
    fontVariant: ['tabular-nums'],
  },
  populatedShare: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
  donutContainer: {
    alignItems: 'center',
    gap: 10,
  },
  donutGraphicWrap: {
    width: DONUT_SIZE,
    height: DONUT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterPct: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(16),
    fontVariant: ['tabular-nums'],
    lineHeight: rfValue(18),
  },
  donutCenterTitle: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  donutLegend: {
    width: '100%',
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  legendLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12),
    flexShrink: 1,
  },
  legendSub: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    flexShrink: 0,
  },
});
