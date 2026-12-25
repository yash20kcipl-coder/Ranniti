import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, FlatList, TouchableOpacity, Text, RefreshControl } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState } from '../../store/store';
import { useLanguage } from '../../languages';
import { useAppTheme } from '../../hooks/useAppTheme';
import { influencerStyles } from './styles';
import { InfluencerCard } from './components/InfluencerCard';
import { InfluencerListHeader } from './components/InfluencerListHeader';
import { InfluencerCardSkeleton } from './components/InfluencerCardSkeleton';
import { CreateExternalInfluencerModal } from './components/CreateExternalInfluencerModal';
import { InfluencerMemberAssignModal } from '../VoterModule/components/InfluencerMemberAssignModal';
import { BoothMasterItem } from '../../store/reducers/master';
import { SocialInfluencer } from '../../store/reducers/influencers';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { fetchInfluencersAction, deleteExternalInfluencerAction } from '../../store/actions/influencers';
import { fetchFilterMasterDataAction } from '../../store/actions/master';
import { bulkAssignInfluencerAction } from '../../store/actions/voters';
import { ConfirmModal } from '../../components/ConfirmModal';
import { BoothSelectModal } from '../../components/BoothSelectModal';
import { MaterialDesignIcons } from '../../components/MaterialDesignIcons';
import NoData from '../../components/NoData';
import toast from '../../utils/toast';
import { listSize } from '../VoterModule/listTokens';

export const InfluencerMappingScreen: React.FC = () => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { theme, styles } = useAppTheme<ReturnType<typeof influencerStyles>>(influencerStyles);

  // Redux state selectors
  const user = useSelector((state: RootState) => state.auth?.user);
  const masterWards = useSelector((state: RootState) => state.master?.wards || []);
  const masterBooths = useSelector((state: RootState) => state.master?.booths || []);
  const {
    influencers,
    totalCount,
    page,
    totalPages,
    hasMore,
    loading,
    loadingMore,
  } = useSelector((state: RootState) => state.influencers);

  const assignedBoothIds: string[] = user?.assignedBoothIds || [];
  const isVolunteer = user?.role === 'supporter' || user?.role === 'sub_leader' || user?.role === 'volunteer';

  // Local state
  const [search, setSearch] = useState('');
  const [selectedBoothIds, setSelectedBoothIds] = useState<string[]>([]);
  const [isBoothModalOpen, setIsBoothModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<SocialInfluencer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialInfluencer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unassignTarget, setUnassignTarget] = useState<{ voter: any; influencer: SocialInfluencer } | null>(null);
  const [unassigning, setUnassigning] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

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
      const msg = err?.response?.data?.message || err?.message || t('delete');
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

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
          page: 1,
          append: false,
        })
      );
    },
    [dispatch, search, selectedBoothIds, refreshTick],
    150
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await dispatch(
        fetchInfluencersAction({
          search,
          type: 'social',
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
          page: 1,
          append: false,
        })
      );
      setRefreshTick((prev) => prev + 1);
    } finally {
      setRefreshing(false);
    }
  }, [dispatch, search, selectedBoothIds]);

  const handleLoadMore = useCallback(() => {
    if (!loading && !loadingMore && hasMore && influencers.length > 0 && page < totalPages) {
      dispatch(
        fetchInfluencersAction({
          search,
          type: 'social',
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
          page: page + 1,
          append: true,
        })
      );
    }
  }, [dispatch, loading, loadingMore, hasMore, influencers.length, page, totalPages, search, selectedBoothIds]);

  const totalInfluencedVoters = useMemo(() => {
    return influencers.reduce(
      (sum, inf) => sum + (inf.influencedVotersCount || inf.influencedVoters?.length || 0),
      0
    );
  }, [influencers]);

  const selectableBooths = useMemo(() => {
    if (isVolunteer && assignedBoothIds.length > 0) {
      return masterBooths.filter((b: any) =>
        assignedBoothIds.map(String).includes(String(b.id))
      );
    }
    return masterBooths;
  }, [masterBooths, isVolunteer, assignedBoothIds]);

  const selectedBoothName = useMemo(() => {
    if (selectedBoothIds.length === 0) return undefined;
    if (selectedBoothIds.length === 1) {
      const found = masterBooths.find((b: BoothMasterItem) => String(b.id) === String(selectedBoothIds[0]));
      return found ? (found.name || `${t('booth')} #${found.boothNumber}`) : `1 ${t('booth')}`;
    }
    return `${selectedBoothIds.length} ${t('booths')}`;
  }, [selectedBoothIds, masterBooths, t]);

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
      <InfluencerListHeader
        search={search}
        onSearch={setSearch}
        onBackPress={handleBackPress}
        onFilterPress={() => setIsBoothModalOpen(true)}
        onAddPress={() => setIsCreateModalOpen(true)}
        totalCount={totalCount || influencers.length}
        totalInfluencedVoters={totalInfluencedVoters}
        selectedBoothName={selectedBoothName}
        onClearBoothFilter={() => setSelectedBoothIds([])}
        isVolunteer={isVolunteer}
        loading={loading && influencers.length === 0}
      />

      <FlatList
        data={influencers}
        keyExtractor={(item) => `${item.isExternal ? 'ext' : 'v'}:${item.id}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <InfluencerCardSkeleton /> : undefined}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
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
            <View>
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
              <InfluencerCardSkeleton />
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <NoData
                text={t('noInfluencersFound')}
                description={t('tryAdjustingFilters')}
                icon="account-search-outline"
              />
              {search.trim().length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsCreateModalOpen(true)}
                  style={styles.createBtn}
                >
                  <MaterialDesignIcons name="account-plus" size={listSize.icon} color="#FFFFFF" />
                  <Text style={styles.createBtnText}>
                    {t('createInfluencerBtn')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />

      <BoothSelectModal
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
