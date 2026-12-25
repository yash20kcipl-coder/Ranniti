import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { TabView, Route } from 'react-native-tab-view';
import { useFocusEffect } from '@react-navigation/native';
import { Trophy, Sparkles, Award, ListChecks } from 'lucide-react-native';
import { AppHeader, AppModal, ScrollView } from '../../components';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useLanguage } from '../../languages';
import { RootState } from '../../store/store';
import { SCREENS } from '../../navigation/constants';
import { mapApiVoterToVoter } from '../../store/actions/voters';
import { NextSurveyVoterItem } from '../../store/reducers/dashboard';
import { loadSkippedVoterIds, saveSkippedVoterId } from '../../utils/nextQueueSkips';
import {
  fetchMySurveyScoreAction,
  fetchNextSurveyVotersAction,
  fetchPendingFieldsAction,
  fetchTeamMemberSurveyScoreAction,
} from '../../store/actions/dashboard';
import { listSize, listText } from '../VoterModule/listTokens';
import { FontFamily } from '../../utils/typography';
import { rfValue } from '../../utils/responsive';
import { SurveyPointsSkeleton } from './components/SurveyPointsSkeleton';
import { MyPointsTab } from './components/MyPointsTab';
import { PointRulesTab } from './components/PointRulesTab';
import { TeamPointsTab } from './components/TeamPointsTab';
import { NextVotersSection } from './components/NextVotersSection';

type TabKey = 'my' | 'next' | 'team';
type TimeRangeKey = 'today' | '7d' | '30d' | 'all';

export const SurveyPointsScreen: React.FC<any> = ({ navigation, route }) => {
  const { theme } = useAppTheme();
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const layout = useWindowDimensions();

  const initialTab = route?.params?.initialTab as TabKey | undefined;
  const scopedBoothId = route?.params?.boothId as string | undefined;

  const surveyScore = useSelector((state: RootState) => state.dashboard.surveyScore);
  const pendingFields = useSelector((state: RootState) => state.dashboard.pendingFields);
  const pendingFieldsLoading = useSelector((state: RootState) => state.dashboard.pendingFieldsLoading);
  const userId = useSelector((state: RootState) => state.auth.user?.id as string | undefined);
  const [tabIndex, setTabIndex] = useState(initialTab === 'next' ? 1 : 0);
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('30d');
  const [rulesModalVisible, setRulesModalVisible] = useState(false);
  const [memberModalVisible, setMemberModalVisible] = useState(false);
  const skippedIdsRef = useRef<string[]>([]);

  const loadData = useCallback(
    (range: TimeRangeKey) => {
      dispatch(fetchMySurveyScoreAction(range));
      dispatch(fetchPendingFieldsAction(scopedBoothId));
      loadSkippedVoterIds(userId).then((ids) => {
        skippedIdsRef.current = ids;
        dispatch(
          fetchNextSurveyVotersAction({
            boothId: scopedBoothId,
            excludeIds: ids,
            limit: 10,
          })
        );
      });
    },
    [dispatch, userId, scopedBoothId]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(timeRange);
    }, [loadData, timeRange])
  );

  const handleSelectMember = (memberId: string) => {
    setMemberModalVisible(true);
    dispatch(fetchTeamMemberSurveyScoreAction(memberId));
  };

  const handlePressNextVoter = useCallback(
    (item: NextSurveyVoterItem) => {
      navigation.navigate(SCREENS.ADD_EDIT_VOTER, {
        voter: mapApiVoterToVoter(item),
      });
    },
    [navigation]
  );

  const handleSkipNextVoter = useCallback(
    (voterId: string) => {
      if (!skippedIdsRef.current.includes(voterId)) {
        skippedIdsRef.current = [voterId, ...skippedIdsRef.current].slice(0, 200);
      }
      if (!userId) {
        dispatch(
          fetchNextSurveyVotersAction({
            boothId: scopedBoothId,
            excludeIds: skippedIdsRef.current,
            limit: 10,
          })
        );
        return;
      }
      saveSkippedVoterId(userId, voterId).then((ids) => {
        skippedIdsRef.current = ids;
        dispatch(
          fetchNextSurveyVotersAction({
            boothId: scopedBoothId,
            excludeIds: ids,
            limit: 10,
          })
        );
      });
    },
    [dispatch, userId, scopedBoothId]
  );

  const mySummary = surveyScore.myStats?.summary || {
    totalScore: 0,
    votersSurveyed: 0,
    fieldsUpdated: 0,
    contactPoints: 0,
    politicalPoints: 0,
    demographicPoints: 0,
    statusPoints: 0,
  };

  const hasTeam = (surveyScore.teamScores?.length || 0) > 0;

  const timeRanges: { key: TimeRangeKey; label: string }[] = [
    { key: 'today', label: t('today') },
    { key: '7d', label: t('last7Days') },
    { key: '30d', label: t('last30Days') },
    { key: 'all', label: t('allTime') },
  ];

  const tabs = useMemo<Array<{ key: TabKey; title: string; count?: number }>>(
    () => [
      { key: 'my', title: t('myPoints') },
      { key: 'next', title: t('nextTenTab') },
      ...(hasTeam
        ? [{ key: 'team' as TabKey, title: t('myTeamPoints'), count: surveyScore.teamScores.length }]
        : []),
    ],
    [t, surveyScore.nextVoters?.length, hasTeam, surveyScore.teamScores.length]
  );

  const safeIndex = Math.min(tabIndex, Math.max(0, tabs.length - 1));
  const routes = useMemo<Route[]>(
    () => tabs.map((tab) => ({ key: tab.key, title: tab.title })),
    [tabs]
  );

  const renderScene = useCallback(
    ({ route }: { route: Route }) => {
      if (surveyScore.loading && !surveyScore.myStats) {
        return <SurveyPointsSkeleton />;
      }

      switch (route.key) {
        case 'next':
          return (
            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              refreshApi={() => loadData(timeRange)}
              contentContainerStyle={styles.content}
            >
              <NextVotersSection
                voters={surveyScore.nextVoters || []}
                rules={surveyScore.rules}
                loading={Boolean(surveyScore.nextVotersLoading)}
                pendingFields={pendingFields}
                pendingLoading={pendingFieldsLoading}
                onPressVoter={handlePressNextVoter}
                onSkipVoter={handleSkipNextVoter}
                theme={theme}
                t={t}
              />
            </ScrollView>
          );
        case 'team':
          return (
            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              refreshApi={() => loadData(timeRange)}
              contentContainerStyle={styles.content}
            >
              <TeamPointsTab
                teamScores={surveyScore.teamScores}
                onSelectMember={handleSelectMember}
                theme={theme}
                t={t}
              />
            </ScrollView>
          );
        case 'my':
        default:
          return (
            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              refreshApi={() => loadData(timeRange)}
              contentContainerStyle={styles.content}
            >
              <MyPointsTab stats={surveyScore.myStats} theme={theme} t={t} />
            </ScrollView>
          );
      }
    },
    [
      surveyScore.loading,
      surveyScore.myStats,
      surveyScore.nextVoters,
      surveyScore.nextVotersLoading,
      surveyScore.rules,
      surveyScore.teamScores,
      pendingFields,
      pendingFieldsLoading,
      loadData,
      timeRange,
      handlePressNextVoter,
      handleSkipNextVoter,
      theme,
      t,
    ]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <StatusBar barStyle="light-content" />

      <AppHeader
        noShadow
        showBack
        variant="primary"
        statusBar="hidden"
        title={t('surveyPointsTitle')}
        onBack={() => navigation.goBack()}
        style={[styles.header, { backgroundColor: theme.colors.header }]}
        rightElement={
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.headerIconBtn}
            onPress={() => setRulesModalVisible(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('pointRules')}
          >
            <ListChecks size={18} color="#FFFFFF" />
          </TouchableOpacity>
        }
        bottomContent={
          <View style={styles.headerBody}>
            {/* Score Hero */}
            <View style={styles.heroRow}>
              <View style={styles.heroLeft}>
                <View style={styles.scoreLine}>
                  <Text style={styles.scoreValue}>{mySummary.totalScore.toLocaleString()}</Text>
                  <Text style={styles.scoreUnit}>{t('ptsSuffix')}</Text>
                </View>
                <View style={styles.heroMetaRow}>
                  <View style={styles.metaItem}>
                    <Sparkles size={12} color="#FDE047" />
                    <Text style={styles.metaText}>
                      {mySummary.votersSurveyed} {t('votersSurveyed')}
                    </Text>
                  </View>
                  <Text style={styles.metaDot}>·</Text>
                  <View style={styles.metaItem}>
                    <Award size={12} color="rgba(255,255,255,0.82)" />
                    <Text style={styles.metaText}>
                      {mySummary.fieldsUpdated} {t('fieldsEnriched')}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.rankPill}>
                <Trophy size={13} color="#0F172A" />
                <Text style={styles.rankText}>
                  #{surveyScore.rank || 1}
                </Text>
              </View>
            </View>

            {/* Time Range Segmented Track (or Queue Hint on Next 10 tab — fixed height avoids tab jump) */}
            <View style={styles.rangeTrack}>
              {tabs[safeIndex]?.key === 'next' ? (
                <View style={styles.queueHintWrap}>
                  <Text style={styles.queueHintText} numberOfLines={1}>
                    {t('nextQueueHint')}
                  </Text>
                </View>
              ) : (
                timeRanges.map((r) => {
                  const active = timeRange === r.key;
                  return (
                    <TouchableOpacity
                      key={r.key}
                      activeOpacity={0.8}
                      onPress={() => setTimeRange(r.key)}
                      style={[styles.rangeItem, active && styles.rangeItemActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rangeText,
                          active
                            ? { color: theme.colors.header }
                            : styles.rangeTextInactive,
                        ]}
                      >
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Top Tab Bar matching VoterListHeader / TeamListHeader */}
            <View style={styles.tabsRow}>
              {tabs.map((tab, i) => {
                const active = safeIndex === i;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    activeOpacity={0.8}
                    onPress={() => setTabIndex(i)}
                    style={[styles.tabItem, active && styles.tabItemActive]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.tabText, active && styles.tabTextActive]}
                    >
                      {tab.count !== undefined ? `${tab.title} (${tab.count})` : tab.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        }
      />

      <TabView
        lazy
        style={styles.tabView}
        renderScene={renderScene}
        renderTabBar={() => null}
        onIndexChange={setTabIndex}
        navigationState={{ index: safeIndex, routes }}
        initialLayout={{ width: layout.width }}
      />

      {/* Point Rules Bottom Sheet Modal */}
      <AppModal
        visible={rulesModalVisible}
        position="bottom"
        icon="list"
        title={t('pointRules')}
        noBodyPadding
        onDismiss={() => setRulesModalVisible(false)}
      >
        <PointRulesTab rules={surveyScore.rules} theme={theme} t={t} />
      </AppModal>

      {/* Subordinate Scorecard Modal */}
      <AppModal
        visible={memberModalVisible}
        position="bottom"
        icon="account-circle-outline"
        title={
          surveyScore.memberLoading
            ? t('myTeamPoints')
            : surveyScore.selectedMemberStats?.volunteer?.name || t('myTeamPoints')
        }
        loading={surveyScore.memberLoading}
        noBodyPadding
        onDismiss={() => setMemberModalVisible(false)}
      >
        <MyPointsTab stats={surveyScore.selectedMemberStats} theme={theme} t={t} />
      </AppModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 0,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderWidth: 0.5,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerBody: {
    paddingHorizontal: 16,
    gap: 10,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  scoreValue: {
    color: '#FFFFFF',
    fontSize: rfValue(28),
    fontFamily: FontFamily.bold,
    fontVariant: ['tabular-nums'],
  },
  scoreUnit: {
    color: '#D3DDFA',
    fontSize: rfValue(13),
    fontFamily: FontFamily.medium,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...listText.caption,
    color: '#D3DDFA',
    fontVariant: ['tabular-nums'],
  },
  metaDot: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: rfValue(12),
  },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FACC15',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  rankText: {
    color: '#0F172A',
    fontSize: rfValue(12.5),
    fontFamily: FontFamily.bold,
    fontVariant: ['tabular-nums'],
  },
  rangeTrack: {
    gap: 4,
    padding: 3,
    flexDirection: 'row',
    borderRadius: listSize.control,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  rangeItem: {
    flex: 1,
    height: 35,
    borderRadius: 30,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeItemActive: {
    backgroundColor: '#FFFFFF',
  },
  rangeText: {
    ...listText.captionStrong,
  },
  rangeTextInactive: {
    color: '#E0E7FF',
  },
  queueHintWrap: {
    flex: 1,
    height: 35,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueHintText: {
    ...listText.caption,
    color: '#E0E7FF',
  },
  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: -16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
    borderBottomWidth: 3,
    justifyContent: 'center',
    height: listSize.control,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#FFFFFF',
  },
  tabText: {
    ...listText.caption,
    color: 'rgba(255, 255, 255, 0.72)',
  },
  tabTextActive: {
    ...listText.bodyStrong,
    color: '#FFFFFF',
  },
  tabView: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 32,
  },
});

export default SurveyPointsScreen;
