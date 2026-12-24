import React, { useState, useEffect, useMemo } from 'react';
import { View, FlatList, TouchableOpacity, Text } from 'react-native';
import { MaterialDesignIcons } from '../../components/MaterialDesignIcons';
import { CreateExternalInfluencerModal } from './components/CreateExternalInfluencerModal';
import { InfluencerMemberAssignModal } from '../VoterModule/components/InfluencerMemberAssignModal';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState } from '../../store/store';
import { useLanguage } from '../../languages';
import { useAppTheme } from '../../hooks/useAppTheme';
import { influencerStyles } from './styles';
import { InfluencerCard } from './components/InfluencerCard';
import { InfluencerKpiCards } from './components/InfluencerKpiCards';
import { InfluencerFilterBar } from './components/InfluencerFilterBar';
import { InfluencerCardSkeleton } from './components/InfluencerCardSkeleton';
import { BoothMasterItem } from '../../store/reducers/master';
import { SocialInfluencer } from '../../store/reducers/influencers';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { fetchInfluencersAction, deleteExternalInfluencerAction } from '../../store/actions/influencers';
import { bulkAssignInfluencerAction } from '../../store/actions/voters';
import { ConfirmModal } from '../../components/ConfirmModal';
import toast from '../../utils/toast';
import { fetchFilterMasterDataAction } from '../../store/actions/master';
import { BoothSelectorModal } from '../TeamModule/components/BoothSelectorModal';
import { SearchHeaderWithFilter } from '../../components/SearchHeaderWithFilter';
import NoData from '../../components/NoData';

export const InfluencerMappingScreen: React.FC = () => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { theme, styles } = useAppTheme<ReturnType<typeof influencerStyles>>(influencerStyles);

  // Redux state selectors
  const user = useSelector((state: RootState) => state.auth?.user);
  const masterWards = useSelector((state: RootState) => state.master?.wards || []);
  const masterBooths = useSelector((state: RootState) => state.master?.booths || []);
  const { influencers, totalCount, loading } = useSelector((state: RootState) => state.influencers);

  const assignedBoothIds: string[] = user?.assignedBoothIds || [];
  const isVolunteer = user?.role === 'supporter' || user?.role === 'sub_leader' || user?.role === 'volunteer';

  // Local state
  const [search, setSearch] = useState('');
  const [isBoothModalOpen, setIsBoothModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<SocialInfluencer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialInfluencer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unassignTarget, setUnassignTarget] = useState<{ voter: any; influencer: SocialInfluencer } | null>(null);
  const [unassigning, setUnassigning] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleConfirmUnassign = async () => {
    if (!unassignTarget) return;
    try {
      setUnassigning(true);
      await dispatch(
        bulkAssignInfluencerAction({
          influencerId: null,
          influencerType: 'social',
          voterIds: [String(unassignTarget.voter.id)],
        })
      );
      toast.success(t('voterUnassignedSuccess'));
      setUnassignTarget(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || t('voterUnassignFailed');
      toast.error(msg);
    } finally {
      setUnassigning(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await dispatch(deleteExternalInfluencerAction(deleteTarget.id));
      toast.success(t('externalInfluencerDeleted'));
      setDeleteTarget(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to delete influencer';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };
  const [selectedBoothIds, setSelectedBoothIds] = useState<string[]>([]);

  // Fetch filter master data on mount for booth picker modal
  useEffect(() => {
    dispatch(fetchFilterMasterDataAction());
  }, [dispatch]);

  // Debounced API fetch whenever search or booth filter changes (strictly type: 'social')
  useDebouncedEffect(
    () => {
      dispatch(
        fetchInfluencersAction({
          search,
          type: 'social',
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
        })
      );
    },
    [dispatch, search, selectedBoothIds, refreshTick],
    250
  );

  // Calculate total influenced voters across all fetched social influencers
  const totalInfluencedVoters = useMemo(() => {
    return influencers.reduce(
      (sum, inf) => sum + (inf.influencedVotersCount || inf.influencedVoters?.length || 0),
      0
    );
  }, [influencers]);

  // Filter booths available to user: volunteers see only their assigned booths
  const selectableBooths = useMemo(() => {
    if (isVolunteer && assignedBoothIds.length > 0) {
      return masterBooths.filter((b: any) =>
        assignedBoothIds.map(String).includes(String(b.id))
      );
    }
    return masterBooths;
  }, [masterBooths, isVolunteer, assignedBoothIds]);

  // Selected booth button display text
  const selectedBoothName = useMemo(() => {
    if (selectedBoothIds.length === 0) return undefined;
    if (selectedBoothIds.length === 1) {
      const found = masterBooths.find((b: BoothMasterItem) => String(b.id) === String(selectedBoothIds[0]));
      return found ? (found.name || `Booth #${found.boothNumber}`) : `1 Booth`;
    }
    return `${selectedBoothIds.length} Booths`;
  }, [selectedBoothIds, masterBooths]);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());
  const handleBackPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header with Search and Booth Filter Button */}
      <SearchHeaderWithFilter
        showBackButton
        onBackPress={handleBackPress}
        value={search}
        onChangeText={setSearch}
        showFilter
        onFilterPress={() => setIsBoothModalOpen(true)}
        isFiltered={selectedBoothIds.length > 0}
        currentCount={totalCount || influencers.length}
        countLabel={t('socialInfluencers') || 'Social Influencers'}
        loadingCount={loading}
        placeholder={t('search')}
      />

      <FlatList
        data={influencers}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listPadding}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* KPI Cards Header for Social Influencers */}
            <InfluencerKpiCards
              totalCount={totalCount || influencers.length}
              totalInfluencedVoters={totalInfluencedVoters}
            />

            {/* Title & Booth Filter Pill */}
            <InfluencerFilterBar
              selectedBoothName={selectedBoothName}
              onOpenBoothModal={() => setIsBoothModalOpen(true)}
              onClearBoothFilter={() => setSelectedBoothIds([])}
              isVolunteer={isVolunteer}
              totalCount={totalCount || influencers.length}
            />
          </View>
        }
        renderItem={({ item }: { item: SocialInfluencer }) => (
          <InfluencerCard
            item={item}
            refreshTick={refreshTick}
            onAssignVoters={(target) => setAssignTarget(target)}
            onDeleteExternal={(target) => setDeleteTarget(target)}
            onUnassignVoter={(voter, influencer) => setUnassignTarget({ voter, influencer })}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingShimmerBox}>
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
            </View>
          ) : (
            <View style={{ alignItems: 'center', paddingBottom: 24 }}>
              <NoData
                text={t('noInfluencersFound') || 'No Influencers Found'}
                description={t('tryAdjustingFilters') || 'Try adjusting your search query or booth filters.'}
                icon="account-search-outline"
              />
              {search.trim().length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsCreateModalOpen(true)}
                  style={{
                    marginTop: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 18,
                    paddingVertical: 11,
                    borderRadius: 12,
                    backgroundColor: theme.colors.primary,
                  }}
                >
                  <MaterialDesignIcons name="account-plus" size={18} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>
                    {t('createInfluencerBtn')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />

      {/* Territory / Booth Filter Modal */}
      <BoothSelectorModal
        wards={masterWards}
        singleSelect={false}
        booths={selectableBooths}
        visible={isBoothModalOpen}
        onSelectBooths={(boothIds) => {
          setSelectedBoothIds(boothIds);
          setIsBoothModalOpen(false);
        }}
        selectedBoothIds={selectedBoothIds}
        onDismiss={() => setIsBoothModalOpen(false)}
        title={t('selectBooths') || 'Filter Booths'}
      />

      <CreateExternalInfluencerModal
        visible={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        defaultBoothId={selectedBoothIds.length === 1 ? selectedBoothIds[0] : undefined}
        searchText={search}
        onCreated={() => setRefreshTick((prev) => prev + 1)}
      />

      <InfluencerMemberAssignModal
        visible={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        influencer={
          assignTarget
            ? {
                id: assignTarget.id,
                name: assignTarget.englishName || assignTarget.name,
              }
            : null
        }
        type="social"
        onSuccess={() => setRefreshTick((prev) => prev + 1)}
      />

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        onDismiss={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('deleteExternalInfluencerTitle')}
        message={t('deleteExternalInfluencerMessage')}
        confirmText={t('delete')}
        cancelText={t('cancel')}
        variant="danger"
        isLoading={deleting}
      />

      <ConfirmModal
        visible={Boolean(unassignTarget)}
        onDismiss={() => setUnassignTarget(null)}
        onConfirm={handleConfirmUnassign}
        title={t('unassignVoterTitle')}
        message={t('unassignVoterMessage')}
        confirmText={t('unlinkVoter')}
        cancelText={t('cancel')}
        variant="danger"
        isLoading={unassigning}
      />
    </View>
  );
};

export default InfluencerMappingScreen;
