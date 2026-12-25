import {
  MdFlatList,
  PartySelectModal,
} from '../../components';
import {
  fetchVotersAction,
  loadMoreVotersAction,
  updateVoterPartyAction,
  setVoterFiltersAction,
  fetchSocietiesAction,
  loadMoreSocietiesAction,
  setVoterViewModeAction,
  bulkAssignVoterTagsAction,
  isVoterListStale,
  isSocietyListStale,
} from '../../store/actions/voters';
import { SET_VOTER_FILTERS } from '../../store/reducers/voters';
import toast from '../../utils/toast';
import { listSize } from './listTokens';
import { voterListStyles } from './styles';
import { useLanguage } from '../../languages';
import { RootState } from '../../store/store';
import VoterCard from './components/VoterCard';
import SocietyCard from './components/SocietyCard';
import { useAppTheme } from '../../hooks/useAppTheme';
import VoterSkeleton from './components/VoterSkeleton';
import { useSelector, useDispatch } from 'react-redux';
import { TabView, Route } from 'react-native-tab-view';
import { Tag, X } from 'lucide-react-native';
import VoterFilterModal from './components/VoterFilterModal';
import AppliedFiltersBar from './components/AppliedFiltersBar';
import { hasVoterPermission } from '../../utils/permissionUtils';
import { canEditAnyVoterField } from './voterForm';
import VoterListEmptyState from './components/VoterListEmptyState';
import SocietyCardSkeleton from './components/SocietyCardSkeleton';
import VoterListHeader from './components/VoterListHeader';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { BulkAssignTagsModal } from './components/BulkAssignTagsModal';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
import { WhatsAppTemplatePickerModal } from './components/WhatsAppTemplatePickerModal';
import { fetchFilterMasterDataAction, fetchMasterPartiesAction } from '../../store/actions/master';

const EMPTY_FILTERS = {
  search: '',
  boothNo: 'All',
  acId: '',
  supportingParty: 'All',
  politicalView: 'All',
  gender: 'all',
  ageGroup: '',
  voterType: '',
  isDead: '',
  influencerRole: '',
  society: '',
};

export const VoterListScreen: React.FC<any> = ({ navigation, route }) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const layout = useWindowDimensions();
  const {
    voters,
    societies,
    viewMode,
    filters,
    loading,
    loadingMore,
    pagination,
    societiesLoading,
    societiesLoadingMore,
    societiesPagination,
  } = useSelector((state: RootState) => state.voters);
  const votersStale = useSelector((state: RootState) => isVoterListStale(state.voters));
  const societiesStale = useSelector((state: RootState) => isSocietyListStale(state.voters));
  const master = useSelector((state: RootState) => state.master);
  const access = useSelector((state: RootState) => (state.auth as any)?.access);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedVoterIds, setSelectedVoterIds] = useState<string[]>([]);
  const [isBulkTagModalOpen, setIsBulkTagModalOpen] = useState(false);
  const [isBulkTagSaving, setIsBulkTagSaving] = useState(false);
  const canCreateVoter = hasVoterPermission(access, 'canCreateVoter');
  const canEditParty = hasVoterPermission(access, 'canEditInclination');
  const canEditVoter = canEditAnyVoterField((permission) => hasVoterPermission(access, permission));
  const [templateModalVoter, setTemplateModalVoter] = useState<any>(null);
  const [partyModalVoterId, setPartyModalVoterId] = useState<string | null>(null);
  const [bulkSelectedTags, setBulkSelectedTags] = useState<string[]>(['booth_team']);
  const [bulkTagMode, setBulkTagMode] = useState<'add' | 'remove' | 'replace'>('add');
  const { theme, styles } = useAppTheme<ReturnType<typeof voterListStyles>>(voterListStyles);
  const [templateModalChannel, setTemplateModalChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const currentModalVoter = useMemo(() => voters.find((v) => v.id === partyModalVoterId), [voters, partyModalVoterId]);

  const [tabIndex, setTabIndex] = useState(viewMode === 'societies' ? 1 : 0);

  const routes = useMemo(() => [
    { key: 'voters', title: t('allVoters') || 'All Voters' },
    { key: 'societies', title: t('bySociety') || 'By Society' },
  ], [t]);

  // Quick filter pills for societies tab based on assigned booths
  const societyFilterOptions = useMemo(() => {
    const options = [{ id: 'all', label: t('all') || 'All' }];
    if (master.booths && master.booths.length > 0) {
      master.booths.forEach((b: any) => {
        options.push({
          id: b.id || String(b.boothNo),
          label: `${t('booth') || 'Booth'} ${b.boothNo || b.boothNumber}`,
        });
      });
    }
    return options;
  }, [master.booths, t]);

  const genderFilterOptions = useMemo(
    () => [
      { id: 'all', label: t('all') },
      { id: 'Male', label: t('male') },
      { id: 'Female', label: t('female') },
    ],
    [t]
  );

  // Sync tabIndex when viewMode changes in Redux
  useEffect(() => {
    const targetIndex = viewMode === 'societies' ? 1 : 0;
    if (tabIndex !== targetIndex) {
      setTabIndex(targetIndex);
    }
  }, [viewMode]);

  const handleIndexChange = useCallback(
    (newIndex: number, preserveFilters: boolean = false) => {
      if (newIndex === tabIndex) return;
      if (newIndex === 1 && selectionMode) {
        setSelectionMode(false);
        setSelectedVoterIds([]);
      }
      setTabIndex(newIndex);
      if (!preserveFilters) {
        dispatch({ type: SET_VOTER_FILTERS, payload: EMPTY_FILTERS });
      }
      const newMode = newIndex === 1 ? 'societies' : 'voters';
      dispatch(setVoterViewModeAction(newMode));
    },
    [dispatch, tabIndex, selectionMode]
  );

  useEffect(() => {
    if (route?.params?.boothId) {
      dispatch(setVoterFiltersAction({ boothNo: route.params.boothId }));
    }
  }, [dispatch, route?.params?.boothId]);

  useDebouncedEffect(() => {
    if (!master.parties || master.parties.length === 0) {
      dispatch(fetchMasterPartiesAction());
    }
  }, [dispatch], 200);

  // Lazy-load filter master data (ACs + booths) only when actually needed
  useEffect(() => {
    const needsBooths =
      isFilterModalOpen ||
      tabIndex === 1 ||
      Boolean(filters.boothNo && filters.boothNo !== 'All');
    if (needsBooths && (!master.booths || master.booths.length === 0)) {
      dispatch(fetchFilterMasterDataAction());
    }
  }, [dispatch, isFilterModalOpen, tabIndex, filters.boothNo, master.booths?.length]);

  // Preload societies on mount so the By Society tab badge shows the accurate count immediately
  useDebouncedEffect(() => {
    if (!societiesLoading) {
      dispatch(fetchSocietiesAction(1, false));
    }
  }, [dispatch], 200);

  const handleRefresh = useCallback(() => {
    dispatch(fetchVotersAction(1, false));
    dispatch(fetchSocietiesAction(1, false));
    if (tabIndex === 1 || (filters.boothNo && filters.boothNo !== 'All')) {
      dispatch(fetchFilterMasterDataAction());
    } else {
      dispatch(fetchMasterPartiesAction());
    }
  }, [dispatch, tabIndex, filters.boothNo]);

  const handleLoadMoreVoters = useCallback(() => {
    if (
      !loading &&
      !loadingMore &&
      pagination?.hasMore &&
      voters.length > 0 &&
      pagination.page < pagination.totalPages
    ) {
      dispatch(loadMoreVotersAction());
    }
  }, [dispatch, loading, loadingMore, pagination, voters.length]);

  const handleLoadMoreSocieties = useCallback(() => {
    if (
      !societiesLoading &&
      !societiesLoadingMore &&
      societiesPagination?.hasMore &&
      societies.length > 0 &&
      societiesPagination.page < societiesPagination.totalPages
    ) {
      dispatch(loadMoreSocietiesAction());
    }
  }, [dispatch, societiesLoading, societiesLoadingMore, societiesPagination, societies.length]);

  const handleSelectSociety = useCallback(
    (societyName: string) => {
      // Set the filter first, so switching to the voters view loads the list once
      dispatch(setVoterFiltersAction({ society: societyName }));
      handleIndexChange(0, true);
    },
    [handleIndexChange, dispatch]
  );

  const handleOpenPartyModal = useCallback((voterId: string) => {
    if (!canEditParty) {
      toast.error(t('noPermissionEditParty') || 'You do not have permission to change political party support');
      return;
    }
    setPartyModalVoterId(voterId);
  }, [canEditParty, t]);

  const handleSelectParty = (partyId: string | null, partyName: string) => {
    if (partyModalVoterId) {
      dispatch(updateVoterPartyAction(partyModalVoterId, partyId, partyName));
      setPartyModalVoterId(null);
    }
  };

  const handleApplyExtraFilters = (newFilters: any) => {
    dispatch(setVoterFiltersAction(newFilters));
  };

  const handleResetFilters = useCallback(() => {
    dispatch(setVoterFiltersAction(EMPTY_FILTERS));
  }, [dispatch]);

  const handleRemoveFilter = useCallback((filterKey: string) => {
    const patch: any = {};
    if (filterKey === 'search') patch.search = '';
    else if (filterKey === 'boothNo') patch.boothNo = 'All';
    else if (filterKey === 'acId') patch.acId = '';
    else if (filterKey === 'supportingParty') patch.supportingParty = 'All';
    else if (filterKey === 'gender') patch.gender = 'all';
    else if (filterKey === 'ageGroup') patch.ageGroup = '';
    else if (filterKey === 'voterType') patch.voterType = '';
    else if (filterKey === 'isDead') patch.isDead = '';
    else if (filterKey === 'influencerRole') patch.influencerRole = '';
    else if (filterKey === 'society') patch.society = '';
    dispatch(setVoterFiltersAction(patch));
  }, [dispatch]);

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      (filters.search && filters.search.trim()) ||
      (filters.boothNo && filters.boothNo !== 'All') ||
      (filters.acId && filters.acId !== 'All') ||
      (filters.supportingParty && filters.supportingParty !== 'All') ||
      (filters.politicalView && filters.politicalView !== 'All') ||
      (filters.gender && filters.gender !== 'all') ||
      Boolean(filters.ageGroup) ||
      Boolean(filters.voterType) ||
      (filters.isDead !== undefined && filters.isDead !== '' && filters.isDead !== 'all') ||
      Boolean(filters.influencerRole) ||
      Boolean(filters.society)
    );
  }, [filters]);

  const handleOpenWhatsAppModal = useCallback((voter: any) => {
    setTemplateModalChannel('whatsapp');
    setTemplateModalVoter(voter);
  }, []);

  const handleOpenSmsModal = useCallback((voter: any) => {
    setTemplateModalChannel('sms');
    setTemplateModalVoter(voter);
  }, []);

  const handleToggleSelectVoter = useCallback((voterId: string) => {
    setSelectionMode(true);
    setSelectedVoterIds((prev) =>
      prev.includes(voterId) ? prev.filter((id) => id !== voterId) : [...prev, voterId]
    );
  }, []);

  const handleExitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedVoterIds([]);
  }, []);

  const handleConfirmBulkTags = useCallback(async () => {
    if (selectedVoterIds.length === 0) return;
    if (bulkTagMode !== 'replace' && bulkSelectedTags.length === 0) return;
    setIsBulkTagSaving(true);
    try {
      await dispatch(
        bulkAssignVoterTagsAction({
          voterIds: selectedVoterIds,
          tags: bulkSelectedTags,
          mode: bulkTagMode,
        })
      );
      toast.success(
        `${t('assignTags')}: ${selectedVoterIds.length}`
      );
      setIsBulkTagModalOpen(false);
      setSelectionMode(false);
      setSelectedVoterIds([]);
    } catch {
      // handled in action
    } finally {
      setIsBulkTagSaving(false);
    }
  }, [bulkSelectedTags, bulkTagMode, dispatch, selectedVoterIds, t]);

  const partyLogos = useMemo(
    () => new Map(master.parties.map((party) => [String(party.id), party.symbolLogo])),
    [master.parties]
  );

  const renderVoterItem = useCallback(({ item }: { item: any }) => (
    <VoterCard
      t={t}
      voter={item}
      canEdit={canEditVoter}
      canEditParty={canEditParty}
      selectionMode={selectionMode}
      onSmsPress={handleOpenSmsModal}
      onSelectParty={handleOpenPartyModal}
      onToggleSelect={handleToggleSelectVoter}
      partyLogo={partyLogos.get(item.partyId)}
      onWhatsAppPress={handleOpenWhatsAppModal}
      isSelected={selectedVoterIds.includes(item.id)}
    />
  ), [canEditParty, canEditVoter, handleOpenPartyModal, handleOpenWhatsAppModal, handleOpenSmsModal, handleToggleSelectVoter, partyLogos, selectedVoterIds, selectionMode, t]);

  const renderSocietyItem = useCallback(({ item }: { item: any }) => (
    <SocietyCard
      t={t}
      item={item}
      onViewVoters={handleSelectSociety}
    />
  ), [handleSelectSociety, t]);

  const renderVoterSkeleton = useCallback(() => <VoterSkeleton />, []);
  const renderSocietySkeleton = useCallback(() => <SocietyCardSkeleton />, []);

  const renderScene = useCallback(
    ({ route: tabRoute }: { route: Route }) => {
      switch (tabRoute.key) {
        case 'societies':
          return (
            <MdFlatList
              data={societies}
              isLoading={societiesLoading}
              refresh={handleRefresh}
              onEndReachedThreshold={0.4}
              renderItem={renderSocietyItem}
              onEndReached={handleLoadMoreSocieties}
              showsVerticalScrollIndicator={false}
              renderSkeleton={renderSocietySkeleton}
              keyExtractor={(item: any) => item.societyName}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                !societiesLoading ? (
                  <VoterListEmptyState
                    onRefresh={handleRefresh}
                    searchQuery={filters.search}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={handleResetFilters}
                    onOpenFilterModal={() => setIsFilterModalOpen(true)}
                    title={t('noSocietiesFound') || 'No societies found'}
                    description={t('noSocietiesFoundDesc') || 'No societies match your search or filter criteria'}
                    icon="office-building"
                    t={t}
                  />
                ) : null
              }
              ListFooterComponent={societiesLoadingMore ? () => <SocietyCardSkeleton /> : undefined}
            />
          );
        case 'voters':
        default:
          return (
            <MdFlatList
              data={voters}
              isLoading={loading}
              refresh={handleRefresh}
              onEndReachedThreshold={0.4}
              renderItem={renderVoterItem}
              onEndReached={handleLoadMoreVoters}
              showsVerticalScrollIndicator={false}
              renderSkeleton={renderVoterSkeleton}
              keyExtractor={(item: any) => item.id}
              contentContainerStyle={[styles.listContent, selectionMode && styles.listSelecting]}
              ListEmptyComponent={
                !loading ? (
                  <VoterListEmptyState
                    onRefresh={handleRefresh}
                    searchQuery={filters.search}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={handleResetFilters}
                    onOpenFilterModal={() => setIsFilterModalOpen(true)}
                    t={t}
                  />
                ) : null
              }
              ListFooterComponent={loadingMore ? () => <VoterSkeleton /> : undefined}
            />
          );
      }
    },
    [
      societies,
      societiesLoading,
      societiesLoadingMore,
      handleRefresh,
      renderSocietyItem,
      handleLoadMoreSocieties,
      renderSocietySkeleton,
      selectionMode,
      styles.listContent,
      styles.listSelecting,
      filters.search,
      hasActiveFilters,
      handleResetFilters,
      t,
      voters,
      loading,
      loadingMore,
      renderVoterItem,
      handleLoadMoreVoters,
      renderVoterSkeleton,
    ]
  );

  const isLoading = tabIndex === 1 ? societiesLoading : loading;

  const handleSearch = (text: string) => {
    // Ignore repeat presses while the same search is still loading
    if (isLoading && text === filters.search) return;
    dispatch(setVoterFiltersAction({ search: text }));
  };

  return (
    <View style={styles.container}>
      <VoterListHeader
        search={filters.search}
        onSearch={handleSearch}
        viewMode={tabIndex === 1 ? 'societies' : 'voters'}
        onChangeViewMode={(mode) => handleIndexChange(mode === 'societies' ? 1 : 0)}
        voterCount={loading || votersStale ? undefined : pagination.total}
        societyCount={societiesLoading || societiesStale ? undefined : societiesPagination.total}
        filterOptions={tabIndex === 1 ? societyFilterOptions : genderFilterOptions}
        activeFilterId={
          tabIndex === 1
            ? (filters.boothNo && filters.boothNo !== 'All' ? filters.boothNo : 'all')
            : (filters.gender || 'all')
        }
        onSelectFilterOption={(id) =>
          dispatch(setVoterFiltersAction(tabIndex === 1 ? { boothNo: id === 'all' ? '' : id } : { gender: id }))
        }
        onFilterPress={tabIndex === 0 ? () => setIsFilterModalOpen(true) : undefined}
        onAddPress={canCreateVoter ? () => navigation?.navigate('addeditvoter') : undefined}
        selectionMode={selectionMode}
        onToggleSelectionMode={
          tabIndex === 0
            ? () => (selectionMode ? handleExitSelectionMode() : setSelectionMode(true))
            : undefined
        }
      />

      {/* Dynamic Summary Bar & Applied Filter Chips */}
      <AppliedFiltersBar
        t={t}
        master={master}
        filters={tabIndex === 0 ? { ...filters, gender: 'all' } : filters}
        onClearAll={handleResetFilters}
        onRemoveFilter={handleRemoveFilter}
      />

      {/* Two-Tab Swiping Container via react-native-tab-view */}
      <TabView
        lazy
        style={{ flex: 1 }}
        renderScene={renderScene}
        renderTabBar={() => null}
        onIndexChange={handleIndexChange}
        navigationState={{ index: tabIndex, routes }}
        initialLayout={{ width: layout.width }}
      />

      {/* Selection Action Bar */}
      {tabIndex === 0 && selectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionCount} numberOfLines={1}>
            {selectedVoterIds.length} {t('votersCount')}
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            disabled={selectedVoterIds.length === 0}
            onPress={() => {
              setBulkSelectedTags(['booth_team']);
              setBulkTagMode('add');
              setIsBulkTagModalOpen(true);
            }}
            style={[
              styles.selectionAssignBtn,
              selectedVoterIds.length === 0 && styles.selectionAssignBtnDisabled,
            ]}
          >
            <Tag {...({ size: listSize.icon, color: '#FFFFFF' } as any)} />
            <Text style={styles.selectionAssignText}>{t('assignTags')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('cancel')}
            onPress={handleExitSelectionMode}
            style={styles.selectionCloseBtn}
          >
            <X {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
          </TouchableOpacity>
        </View>
      )}

      {/* Search Filter Modal (uses AppModal) */}
      <VoterFilterModal
        t={t}
        filters={filters}
        visible={isFilterModalOpen}
        onResetFilters={handleResetFilters}
        onApplyFilters={handleApplyExtraFilters}
        onDismiss={() => setIsFilterModalOpen(false)}
      />

      {/* Reusable Common Supporting Party Modal Selector */}
      <PartySelectModal
        canEdit={canEditParty}
        onSelectParty={handleSelectParty}
        visible={Boolean(partyModalVoterId)}
        onClose={() => setPartyModalVoterId(null)}
        currentPartyId={currentModalVoter?.partyId || null}
        currentPartyName={currentModalVoter?.partyId ? (currentModalVoter?.partyName || currentModalVoter?.supportingParty) : ''}
        voterName={
          currentModalVoter
            ? (currentModalVoter.englishName || currentModalVoter.name) +
            (currentModalVoter.hindiName &&
              currentModalVoter.hindiName !== (currentModalVoter.englishName || currentModalVoter.name)
              ? ` (${currentModalVoter.hindiName})`
              : '')
            : undefined
        }
      />

      {/* WhatsApp / SMS Template Picker Bottom Sheet Modal */}
      <WhatsAppTemplatePickerModal
        voter={templateModalVoter}
        visible={Boolean(templateModalVoter)}
        initialChannel={templateModalChannel}
        onClose={() => setTemplateModalVoter(null)}
      />

      {/* Bulk Assign Tags Modal */}
      <BulkAssignTagsModal
        visible={isBulkTagModalOpen}
        onDismiss={() => setIsBulkTagModalOpen(false)}
        selectedCount={selectedVoterIds.length}
        mode={bulkTagMode}
        onModeChange={setBulkTagMode}
        selectedTags={bulkSelectedTags}
        onToggleTag={(tagId) =>
          setBulkSelectedTags((prev) =>
            prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
          )
        }
        loading={isBulkTagSaving}
        onConfirm={handleConfirmBulkTags}
      />
    </View>
  );
};

export default VoterListScreen;
