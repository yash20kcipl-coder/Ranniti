import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Platform,
  UIManager,
  StyleSheet,
  LayoutAnimation,
  TouchableOpacity,
} from 'react-native';
import { Award, ArrowRight, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react-native';
import NoData from '../../../components/NoData';
import { darkColors } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { listSize, listText } from '../../VoterModule/listTokens';
import { VolunteerSurveyStatsPayload } from '../../../store/reducers/dashboard';
import { formatActivityTime, groupUpdatesByVoter } from '../../../utils/surveyActivity';
import { rfValue } from '../../../utils/responsive';
import { FieldBreakdownModal } from './FieldBreakdownModal';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface MyPointsTabProps {
  stats: VolunteerSurveyStatsPayload | null;
  theme: any;
  t: (key: any) => string;
}

export const MyPointsTab: React.FC<MyPointsTabProps> = ({ stats, theme, t }) => {
  const [breakdownVisible, setBreakdownVisible] = useState(false);
  const [expandedVoterIds, setExpandedVoterIds] = useState<Record<string, boolean>>({});
  const isDark = theme.colors.background === darkColors.background;
  const positiveBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const positiveText = isDark ? '#6EE7B7' : '#157A3C';

  const handleToggleVoter = (voterId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedVoterIds((prev) => ({ ...prev, [voterId]: !prev[voterId] }));
  };

  const summary = stats?.summary || {
    totalScore: 0,
    votersSurveyed: 0,
    fieldsUpdated: 0,
    contactPoints: 0,
    politicalPoints: 0,
    demographicPoints: 0,
    statusPoints: 0,
  };
  const fieldEntries = useMemo(
    () => Object.entries(stats?.fieldCounts || {}).sort(([, a], [, b]) => b - a),
    [stats?.fieldCounts]
  );
  const totalFieldUpdates = useMemo(
    () => fieldEntries.reduce((sum, [, count]) => sum + Number(count || 0), 0),
    [fieldEntries]
  );
  const recentUpdates = stats?.recentUpdates || [];
  const groupedRecent = useMemo(() => groupUpdatesByVoter(recentUpdates), [recentUpdates]);

  const categories = [
    { key: 'contact', label: t('contactPoints'), pts: summary.contactPoints, color: '#10B981' },
    { key: 'political', label: t('politicalPoints'), pts: summary.politicalPoints, color: '#F59E0B' },
    { key: 'demographic', label: t('demographicPoints'), pts: summary.demographicPoints, color: '#6366F1' },
    { key: 'status', label: t('statusPoints'), pts: summary.statusPoints, color: '#F43F5E' },
  ];

  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      {/* Compact Category Summary Strip (no bars, no boxes) */}
      <View style={[styles.section, { borderBottomColor: theme.colors.border }]}>
        <View style={styles.catStrip}>
          {categories.map((cat, idx) => (
            <React.Fragment key={cat.key}>
              {idx > 0 && (
                <View style={[styles.catDivider, { backgroundColor: theme.colors.border }]} />
              )}
              <View style={styles.catCell}>
                <Text
                  style={[
                    styles.catPts,
                    { color: cat.pts > 0 ? theme.colors.text : theme.colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {cat.pts > 0 ? `+${cat.pts}` : '0'}
                </Text>
                <View style={styles.catLabelWrap}>
                  <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[styles.catLabel, { color: theme.colors.textSecondary }]}
                  >
                    {cat.label}
                  </Text>
                </View>
              </View>
            </React.Fragment>
          ))}
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setBreakdownVisible(true)}
          accessibilityRole="button"
          style={[styles.breakdownBtn, { borderTopColor: theme.colors.border }]}
        >
          <Award {...({ size: listSize.icon, color: theme.colors.primary } as any)} />
          <Text style={[styles.breakdownText, { color: theme.colors.primary }]}>
            {t('fieldBreakdown')}
          </Text>
          <Text style={[styles.breakdownCount, { color: theme.colors.textSecondary }]}>
            {summary.fieldsUpdated.toLocaleString()}
          </Text>
          <ChevronRight {...({ size: listSize.icon, color: theme.colors.primary } as any)} />
        </TouchableOpacity>
      </View>

      {/* Recent Updates */}
      <View style={styles.recentHeader}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
          {t('recentUpdates')}
        </Text>
        {groupedRecent.length > 0 && (
          <Text style={[styles.recentCount, { color: theme.colors.textSecondary }]}>
            {groupedRecent.length}
          </Text>
        )}
      </View>

      {groupedRecent.length === 0 ? (
        <NoData text={t('noSurveyUpdatesYet')} icon="history" />
      ) : (
        groupedRecent.map((group, gIdx) => {
          const isLastGroup = gIdx === groupedRecent.length - 1;
          const isExpanded = Boolean(expandedVoterIds[group.voterId]);
          const timeAgo = formatActivityTime(group.latestAt, t);
          const metaLine = [
            group.voterEpicNo,
            `${group.items.length} ${t('updatesCount')}`,
            timeAgo,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <View
              key={group.voterId}
              style={[
                styles.voterBlock,
                !isLastGroup && {
                  borderBottomWidth: 0.5,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleToggleVoter(group.voterId)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                style={styles.voterHead}
              >
                <SafeImage
                  uri={group.voterAvatar}
                  name={group.voterName}
                  placeholderType="avatar"
                  style={styles.voterAvatar}
                  containerStyles={styles.voterAvatar}
                />
                <View style={styles.voterMeta}>
                  <Text style={[styles.voterName, { color: theme.colors.text }]} numberOfLines={1}>
                    {group.voterName}
                  </Text>
                  {Boolean(metaLine) && (
                    <Text
                      style={[styles.metaText, { color: theme.colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {metaLine}
                    </Text>
                  )}
                </View>
                <View style={[styles.ptsBadge, { backgroundColor: positiveBg }]}>
                  <Text style={[styles.ptsBadgeText, { color: positiveText }]}>
                    +{group.totalPts} {t('ptsSuffix')}
                  </Text>
                </View>
                {isExpanded ? (
                  <ChevronUp {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
                ) : (
                  <ChevronDown {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
                )}
              </TouchableOpacity>

              {isExpanded && (
                <View style={[styles.changesRail, { borderLeftColor: theme.colors.border }]}>
                  {group.items.map((item, cIdx) => {
                    const isLastChange = cIdx === group.items.length - 1;
                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.changeRow,
                          !isLastChange && {
                            paddingBottom: 6,
                            borderBottomWidth: 0.5,
                            borderBottomColor: theme.colors.border,
                          },
                        ]}
                      >
                        <View style={styles.changeInfo}>
                          <Text
                            style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {item.fieldLabel}
                          </Text>
                          <View style={styles.valPair}>
                            <Text
                              style={[styles.oldVal, { color: theme.colors.textSecondary }]}
                              numberOfLines={1}
                            >
                              {item.oldValue || '—'}
                            </Text>
                            <ArrowRight size={11} color={theme.colors.textSecondary} />
                            <Text
                              style={[styles.newVal, { color: positiveText }]}
                              numberOfLines={1}
                            >
                              {item.newValue || '—'}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.itemPts, { color: positiveText }]}>
                          +{item.pointsAwarded}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}

      <FieldBreakdownModal
        visible={breakdownVisible}
        onClose={() => setBreakdownVisible(false)}
        fieldEntries={fieldEntries}
        totalUpdates={totalFieldUpdates}
        theme={theme}
        t={t}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderBottomWidth: 1,
  },
  catStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  catCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  catDivider: {
    width: 0.5,
    height: 28,
  },
  catPts: {
    ...listText.name,
    fontVariant: ['tabular-nums'],
  },
  catLabelWrap: {
    gap: 3,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  catLabel: {
    ...listText.caption,
    flexShrink: 1,
    fontSize: rfValue(10),
  },
  breakdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    borderTopWidth: 0.5,
    paddingHorizontal: 16,
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breakdownText: {
    ...listText.bodyStrong,
    flex: 1,
  },
  breakdownCount: {
    ...listText.bodyStrong,
    fontVariant: ['tabular-nums'],
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  sectionLabel: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  recentCount: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
  },
  voterBlock: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  voterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  voterAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  voterMeta: {
    flex: 1,
  },
  voterName: {
    ...listText.name,
  },
  metaText: {
    ...listText.caption,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
  ptsBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ptsBadgeText: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
    fontSize: rfValue(10),
  },
  changesRail: {
    marginLeft: 18,
    paddingLeft: 14,
    borderLeftWidth: 2,
    gap: 6,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  changeInfo: {
    flex: 1,
  },
  fieldLabel: {
    ...listText.captionStrong,
    fontSize: rfValue(12),
  },
  valPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  oldVal: {
    ...listText.caption,
    flexShrink: 1,
    fontSize: rfValue(11),
  },
  newVal: {
    ...listText.captionStrong,
    flexShrink: 1,
    fontSize: rfValue(11),
  },
  itemPts: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
  },
});
