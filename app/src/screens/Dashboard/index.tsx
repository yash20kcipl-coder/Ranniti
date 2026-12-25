import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { useLanguage } from '../../languages';
import { rfValue } from '../../utils/responsive';
import { FontFamily } from '../../utils/typography';
import {
  DashboardSkeleton,
  DashboardProfileCard,
  DashboardBoothFilter,
  PrimaryMetricsGrid,
  SurveyQueueCard,
  RecentActivityCard,
  // RoleHierarchySection,
  PartySupportSection,
  InfluencerOverviewSection,
  GenderDemographicsSection,
  TurnoutAnalyticsSection,
} from './components';
import { dashboardStyles } from './styles';
import { RootState } from '../../store/store';
import { navigatToVoters } from '../../navigation';
import { SCREENS } from '../../navigation/constants';
import React, { useEffect, useCallback, useState } from 'react';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { AppHeader, SafeView, ScrollView } from '../../components';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { fetchProfileAndRoleAccessAction } from '../../store/actions/auth';
import {
  fetchDashboardMetricsAction,
  fetchMySurveyScoreAction,
  fetchPartySupportAction,
  fetchPendingFieldsAction,
  fetchNextPreviewVotersAction,
} from '../../store/actions/dashboard';
import { mapApiVoterToVoter } from '../../store/actions/voters';
import { NextSurveyVoterItem } from '../../store/reducers/dashboard';
import { loadSkippedVoterIds } from '../../utils/nextQueueSkips';
import { fetchMasterBoothsAction } from '../../store/actions/master';
import { checkAndSyncDatasetsAction } from '../../store/actions/syncActions';

export const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const auth = useSelector((state: RootState) => state.auth);
  const election = useSelector((state: RootState) => state.election);
  const [selectedBoothId, setSelectedBoothId] = useState<string>('');
  const masterBooths = useSelector((state: RootState) => state.master.booths);
  const masterBoothsLoading = useSelector((state: RootState) => state.master.boothsLoading);
  const dashboard = useSelector((state: RootState) => state.dashboard);
  const { styles } = useAppTheme<ReturnType<typeof dashboardStyles>>(dashboardStyles);

  useEffect(() => {
    dispatch(checkAndSyncDatasetsAction());
  }, [dispatch]);

  const handleOpenBoothFilter = useCallback(() => {
    if (masterBooths.length === 0) {
      dispatch(fetchMasterBoothsAction());
    }
  }, [dispatch, masterBooths.length]);

  const user = auth.user;
  const userId = user?.id as string | undefined;

  const refreshPendingQueue = useCallback(
    (boothId?: string) => {
      dispatch(fetchPendingFieldsAction(boothId));
      loadSkippedVoterIds(userId).then((ids) => {
        dispatch(fetchNextPreviewVotersAction({ boothId, excludeIds: ids, limit: 3 }));
      });
    },
    [dispatch, userId]
  );

  useFocusEffect(
    useCallback(() => {
      const boothId = selectedBoothId || undefined;
      dispatch(fetchDashboardMetricsAction(boothId));
      dispatch(fetchMySurveyScoreAction('30d'));
      dispatch(fetchPartySupportAction(boothId));
      refreshPendingQueue(boothId);
    }, [dispatch, selectedBoothId, refreshPendingQueue])
  );

  const role = auth.role || user?.role || 'pc_leader';
  const hasMultipleProfiles = Array.isArray(auth?.linkedProfiles) && auth.linkedProfiles.length > 1;
  const activeElectionName = dashboard?.activeElection?.name || election?.election?.name;

  const handleNavigateProfile = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.PROFILE);
    }
  }, [navigation]);

  const handleNavigateSwitchProfile = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.SWITCH_PROFILE);
    }
  }, [navigation]);

  const handleNavigateBooths = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.ASSIGNED_BOOTHS);
    }
  }, [navigation]);

  const handleNavigateVoters = useCallback(() => {
    navigatToVoters();
  }, []);

  const handleNavigatePartyVoters = useCallback(() => {
    navigatToVoters(selectedBoothId ? { boothId: selectedBoothId } : undefined);
  }, [selectedBoothId]);

  const handleNavigateTeam = useCallback((initialRoleFilter?: string) => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.TEAM_MANAGEMENT, initialRoleFilter ? { initialRoleFilter } : undefined);
    }
  }, [navigation]);

  const handleNavigateFamily = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.FAMILY_MAPPING);
    }
  }, [navigation]);

  const handleNavigateSocial = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.INFLUENCER_MAPPING);
    }
  }, [navigation]);

  const handleNavigateContactSync = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.CONTACT_SYNC);
    }
  }, [navigation]);

  const handleNavigateElectionPolling = useCallback(() => {
    if (activeElectionName && navigation?.navigate) {
      navigation.navigate(SCREENS.ELECTION_POLLING);
    }
  }, [activeElectionName, navigation]);

  const handleNavigateSurveyPoints = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.SURVEY_POINTS);
    }
  }, [navigation]);

  const handleNavigateNextQueue = useCallback(() => {
    if (navigation?.navigate) {
      navigation.navigate(SCREENS.SURVEY_POINTS, {
        initialTab: 'next',
        boothId: selectedBoothId || undefined,
      });
    }
  }, [navigation, selectedBoothId]);

  const handlePressPreviewVoter = useCallback(
    (item: NextSurveyVoterItem) => {
      if (navigation?.navigate) {
        navigation.navigate(SCREENS.ADD_EDIT_VOTER, {
          voter: mapApiVoterToVoter(item),
        });
      }
    },
    [navigation]
  );

  const totalScore = dashboard.surveyScore?.myStats?.summary?.totalScore || 0;
  const rank = dashboard.surveyScore?.rank || 0;

  return (
    <SafeView>
      {/* Reusable Common AppHeader Component with V1 (Dark Hero) & V2 (Light Card) */}
      <AppHeader
        showMenu
        showLogo
        showLanguageToggle
        statusBar="hidden"
        style={localStyles.header}
        bottomContent={
          <>
            <DashboardProfileCard
              mode="dark"
              user={user}
              onPressProfile={handleNavigateProfile}
              onPressSwitch={hasMultipleProfiles ? handleNavigateSwitchProfile : undefined}
            />
            <View style={localStyles.headerBottomRow}>
              <DashboardBoothFilter
                variant="hero-text"
                booths={masterBooths}
                totalBooths={dashboard.assignedBoothsCount || masterBooths.length}
                selectedBoothId={selectedBoothId}
                onSelectBooth={setSelectedBoothId}
                onOpen={handleOpenBoothFilter}
                loading={masterBoothsLoading && masterBooths.length === 0}
              />
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleNavigateSurveyPoints}
                style={localStyles.pointsPill}
              >
                <Trophy size={12} color="#0F172A" />
                <Text style={localStyles.pointsText}>
                  {totalScore} {t('ptsSuffix')}
                </Text>
                {rank > 0 && (
                  <View style={localStyles.rankChip}>
                    <Text style={localStyles.rankText}>#{rank}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </>
        }
      />

      {/* Main Content / Skeleton Loading */}
      {dashboard.loading ? (
        <DashboardSkeleton />
      ) : (
        <ScrollView
          style={{ ...styles.container }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
          refreshApi={() => {
            const boothId = selectedBoothId || undefined;
            dispatch(fetchDashboardMetricsAction(boothId));
            dispatch(fetchMySurveyScoreAction('30d'));
            dispatch(fetchPartySupportAction(boothId));
            refreshPendingQueue(boothId);
            dispatch(fetchProfileAndRoleAccessAction());
          }}
        >
          {/* Primary Metrics Grid Section (Booths & Voters) */}
          <PrimaryMetricsGrid
            onPressBooths={handleNavigateBooths}
            onPressVoters={handleNavigateVoters}
            totalVotersCount={dashboard.totalVotersCount}
            assignedBoothsCount={dashboard.assignedBoothsCount}
          />

          {/* Real-time Voting Turnout Analytics Section (Only shown when active election exists) */}
          {activeElectionName && (
            <TurnoutAnalyticsSection
              electionName={activeElectionName}
              turnoutData={dashboard?.turnoutData}
              onPressTurnout={handleNavigateElectionPolling}
            />
          )}

          {/* Party support & undecided voters */}
          <PartySupportSection
            data={dashboard.partySupport}
            loading={dashboard.partySupportLoading}
            onPressOpenSurveys={handleNavigatePartyVoters}
          />

          {/* Merged pending update fields strip + Next 3 voters preview */}
          <SurveyQueueCard
            pendingFields={dashboard.pendingFields}
            pendingLoading={dashboard.pendingFieldsLoading}
            voters={dashboard.nextPreviewVoters}
            votersLoading={dashboard.nextPreviewLoading}
            rules={dashboard.surveyScore.rules}
            onPressHeader={handleNavigateNextQueue}
            onPressVoter={handlePressPreviewVoter}
          />

          {/* Influencers & Contacts Overview Section */}
          <InfluencerOverviewSection
            influencers={dashboard.influencers}
            onPressFamily={handleNavigateFamily}
            onPressSocial={handleNavigateSocial}
            onPressHeader={handleNavigateFamily}
            onPressContactSync={handleNavigateContactSync}
            syncedContactsVotersCount={dashboard.syncedContactsVotersCount}
          />

          {/* Latest updates that earned points */}
          <RecentActivityCard
            stats={dashboard.surveyScore.myStats}
            loading={dashboard.surveyScore.loading}
            onPress={handleNavigateSurveyPoints}
          />

          {/* Gender Demographics & Age Analytics Section */}
          <GenderDemographicsSection
            ageData={dashboard.ageData}
            genderData={dashboard.genderData}
            onPressAge={handleNavigateVoters}
            onPressGender={handleNavigateVoters}
          />

          {/* Role Hierarchy Counts Section */}
          {/* <RoleHierarchySection
            role={role}
            hierarchy={dashboard.hierarchy}
            onPressHeader={() => handleNavigateTeam()}
            onPressAcLeaders={() => handleNavigateTeam('ac_leader')}
            onPressSupporters={() => handleNavigateTeam('supporter')}
            onPressSubLeaders={() => handleNavigateTeam('sub_leader')}
          /> */}
        </ScrollView>
      )}
    </SafeView>
  );
};

const localStyles = StyleSheet.create({
  header: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingBottom: 12,
  },
  headerBottomRow: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FACC15',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pointsText: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.bold,
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  rankChip: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  rankText: {
    fontSize: rfValue(9.5),
    fontFamily: FontFamily.bold,
    color: '#FACC15',
    fontVariant: ['tabular-nums'],
  },
});

export default Dashboard;
