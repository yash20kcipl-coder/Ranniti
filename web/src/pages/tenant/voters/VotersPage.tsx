import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Vote, Tag, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchTenantVotersData as fetchVotersData,
  fetchTenantVoterStats as fetchVoterStats,
  deleteTenantVoterItem as deleteVoterItem,
  exportTenantVotersData as exportVotersData,
  exportTenantVotersPdfData as exportVotersPdfData,
  fetchTenantInfluencerOptions as fetchInfluencerOptions,
  fetchTenantBoothOptions,
  bulkAssignTenantTagsAction,
} from '@/redux/actions/voterTenant';
import { setVoterFilters } from '@/redux/actions/voter';
import { useTenantMasterData } from '@/hooks/useTenantMasterData';
import { initialVoterFilters } from '@/redux/reducers/voter';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useDebouncedEffect } from '@/hooks/useDebouncedEffect';
import { useFilterParams, cleanParams } from '@/hooks/useFilterParams';

// Shared Standard Components
import { FilterBar } from '@/components/common/FilterBar';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';

// Screen Subcomponents & Utilities
import {
  buildVoterFilterFields,
  buildVoterFilterPresets,
  buildVoterTableColumns,
  formatBoothOption,
  VoterStatsCards,
  VoterRowActions,
  VoterModals,
  ExportVotersModal,
  BulkAssignTagsModal,
  VoterIconsLegendButton,
} from '@/components/common/voter/list';

export const VotersPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const isInitialMountRef = React.useRef(true);
  const lastFilterKeyRef = React.useRef<string>('');
  const {
    voters,
    loading,
    stats,
    pagination,
    filters: savedFilters,
    initialized,
    boothOptions,
    isBoothOptionsLoading,
  } = useAppSelector((state) => state.voter);
  const masterData = useTenantMasterData(['states', 'districts', 'pcs', 'acs', 'religions', 'castes', 'parties']);
  const {
    filterParams,
    setFilter,
    resetFilters,
    page,
    setPage,
    limit,
    setLimit,
    getApiParams,
    syncPage,
  } = useFilterParams({
    initialFilters: {
      search: savedFilters?.search ?? '',
      stateId: savedFilters?.stateId ?? '',
      districtId: savedFilters?.districtId ?? '',
      pcId: savedFilters?.pcId ?? '',
      acId: savedFilters?.acId ?? '',
      boothId: savedFilters?.boothId ?? '',
      gender: savedFilters?.gender ?? '',
      casteId: savedFilters?.casteId ?? '',
      voterType: savedFilters?.voterType ?? '',
      status: savedFilters?.status ?? '',
      isDead: savedFilters?.isDead ?? '',
      partyId: savedFilters?.partyId ?? '',
      religionId: savedFilters?.religionId ?? '',
      ageGroup: savedFilters?.ageGroup ?? '',
      familyInfluencerId: savedFilters?.familyInfluencerId ?? '',
      socialInfluencerId: savedFilters?.socialInfluencerId ?? '',
      isFamilyInfluencer: savedFilters?.isFamilyInfluencer ?? '',
      socialInfluencerScope: savedFilters?.socialInfluencerScope ?? '',
      influencerStatus: savedFilters?.influencerStatus ?? '',
      influencerRole: savedFilters?.influencerRole ?? '',
      tags: savedFilters?.tags ?? '',
      isVolunteer: savedFilters?.isVolunteer ?? '',
    },
    initialPage: savedFilters?.page ?? 1,
    initialLimit: savedFilters?.limit ?? 100,
  });
  // ─── UI Modal State ──────────────────────────────────────────────────────────
  const { boothId } = filterParams;
  const [manageInfluencerVoter, setManageInfluencerVoter] = useState<any | null>(null);
  const [activeRowMenuId, setActiveRowMenuId] = useState<string | null>(null);
  const [familyInfluencers, setFamilyInfluencers] = useState<any[]>([]);
  const [socialInfluencers, setSocialInfluencers] = useState<any[]>([]);
  const [selectedVoter, setSelectedVoter] = useState<any>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedVoters, setSelectedVoters] = useState<any[]>([]);
  const [isBulkTagsModalOpen, setIsBulkTagsModalOpen] = useState(false);
  const [isBulkTagging, setIsBulkTagging] = useState(false);

  // Direct AC change handler for filter component
  const handleAcChange = (newAcId: string) => {
    setFilter('acId', newAcId);
    setFilter('boothId', '');
    setFamilyInfluencers([]);
    setSocialInfluencers([]);
    if (filterParams.familyInfluencerId) setFilter('familyInfluencerId', '');
    if (filterParams.socialInfluencerId) setFilter('socialInfluencerId', '');
    dispatch(fetchTenantBoothOptions({ acId: newAcId || undefined }));
  };

  // Immediate draft AC change handler to populate booth dropdown inside filter drawer
  const handleAcDraftChange = (newAcId: string) => {
    setFamilyInfluencers([]);
    setSocialInfluencers([]);
    dispatch(fetchTenantBoothOptions({ acId: newAcId || undefined }));
  };

  // Remote search handler for booth dropdown
  const handleBoothSearch = async (query: string, acFilter?: string) => {
    const results = await dispatch(
      fetchTenantBoothOptions({
        acId: acFilter || undefined,
        search: query,
        limit: 50,
        saveToStore: false,
      })
    );
    return (results || []).map(formatBoothOption);
  };

  // Direct Booth change handler for filter component
  const handleBoothChange = (newBoothId: string) => {
    setFilter('boothId', newBoothId);
    if (filterParams.familyInfluencerId) setFilter('familyInfluencerId', '');
    if (filterParams.socialInfluencerId) setFilter('socialInfluencerId', '');
    if (newBoothId) {
      dispatch(fetchInfluencerOptions({ boothId: newBoothId, type: 'family' }))
        .then((opts: any[]) => setFamilyInfluencers(opts || []))
        .catch(() => { });
      dispatch(fetchInfluencerOptions({ boothId: newBoothId, type: 'social' }))
        .then((opts: any[]) => setSocialInfluencers(opts || []))
        .catch(() => { });
    } else {
      setFamilyInfluencers([]);
      setSocialInfluencers([]);
    }
  };

  // Immediate draft Booth change handler to populate influencer options inside filter drawer
  const handleBoothDraftChange = (newBoothId: string) => {
    if (newBoothId) {
      dispatch(fetchInfluencerOptions({ boothId: newBoothId, type: 'family' }))
        .then((opts: any[]) => setFamilyInfluencers(opts || []))
        .catch(() => { });
      dispatch(fetchInfluencerOptions({ boothId: newBoothId, type: 'social' }))
        .then((opts: any[]) => setSocialInfluencers(opts || []))
        .catch(() => { });
    } else {
      setFamilyInfluencers([]);
      setSocialInfluencers([]);
    }
  };

  // Recover options on initial mount / back navigation if boothOptions is empty
  React.useEffect(() => {
    if (!boothOptions || boothOptions.length === 0) {
      dispatch(fetchTenantBoothOptions({ acId: filterParams.acId || undefined }));
    }
    if (filterParams.boothId) {
      dispatch(fetchInfluencerOptions({ boothId: filterParams.boothId, type: 'family' }))
        .then((opts: any[]) => setFamilyInfluencers(opts || []))
        .catch(() => { });
      dispatch(fetchInfluencerOptions({ boothId: filterParams.boothId, type: 'social' }))
        .then((opts: any[]) => setSocialInfluencers(opts || []))
        .catch(() => { });
    }
  }, []);

  // Auto-select single AC if tenant only has one Assembly Constituency
  useDebouncedEffect(() => {
    if (masterData.acs?.length === 1) {
      const singleAcId = String(masterData.acs[0].id);
      if (filterParams.acId !== singleAcId) {
        setFilter('acId', singleAcId);
        dispatch(fetchTenantBoothOptions({ acId: singleAcId }));
      }
    }
  }, 50, [masterData.acs, filterParams.acId]);

  useDebouncedEffect(() => {
    const currentFilterKey = JSON.stringify(filterParams);
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (initialized && voters && voters.length > 0) {
        lastFilterKeyRef.current = currentFilterKey;
        return;
      }
    }

    const { activePage } = syncPage();
    const baseParams = { ...getApiParams(), page: activePage };
    const isPaginationOnlyChange =
      lastFilterKeyRef.current !== '' &&
      lastFilterKeyRef.current === currentFilterKey &&
      typeof pagination?.total === 'number' &&
      pagination.total > 0;

    lastFilterKeyRef.current = currentFilterKey;
    dispatch(setVoterFilters(baseParams));
    dispatch(
      fetchVotersData(
        isPaginationOnlyChange ? { ...baseParams, cachedTotal: pagination.total } : baseParams
      )
    );
    if (!isPaginationOnlyChange) {
      dispatch(fetchVoterStats(baseParams));
    }
  }, 200, [dispatch, page, limit, filterParams]);

  const handleOpenDelete = (voter: any) => {
    setSelectedVoter(voter);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedVoter) return;
    try {
      await dispatch(deleteVoterItem(selectedVoter.id, getApiParams()));
      setIsDeleteModalOpen(false);
    } catch (_) { }
  };

  const handleExportExcel = async (extraParams: Record<string, any> = {}) => {
    setIsExporting(true);
    try {
      await dispatch(exportVotersData({ ...getApiParams(), ...extraParams }));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async ({ boothId: exportBoothId, language, includePhotos, boothLabel }: { boothId: string; language: 'gu' | 'en'; includePhotos: boolean; boothLabel?: string }) => {
    setIsExporting(true);
    try {
      await dispatch(exportVotersPdfData({ boothId: exportBoothId, language, includePhotos, boothLabel }));
    } finally {
      setIsExporting(false);
    }
  };

  const handleInfluencerSuccess = () => {
    const params = cleanParams({
      boothId,
      page, limit,
      search: filterParams.search,
      influencerStatus: filterParams.influencerStatus,
      isFamilyInfluencer: filterParams.isFamilyInfluencer,
      socialInfluencerScope: filterParams.socialInfluencerScope,
    });
    dispatch(fetchVotersData(params));
    dispatch(fetchVoterStats(params));
  };

  const handleResetFilters = () => {
    resetFilters(initialVoterFilters);
    setFamilyInfluencers([]);
    setSocialInfluencers([]);
    dispatch(fetchTenantBoothOptions({}));
    dispatch(setVoterFilters(initialVoterFilters));
    dispatch(fetchVotersData({ page: 1, limit }));
    dispatch(fetchVoterStats({}));
  };

  const handleBulkAssignTags = async (tags: string[], mode: 'add' | 'remove' | 'replace') => {
    const voterIds = selectedVoters.map((v) => v.id).filter(Boolean);
    if (voterIds.length === 0) return;
    setIsBulkTagging(true);
    try {
      await dispatch(bulkAssignTenantTagsAction({ voterIds, tags, mode }));
      toast.success(`Updated tags for ${voterIds.length} voter${voterIds.length === 1 ? '' : 's'}`);
      setIsBulkTagsModalOpen(false);
      setSelectedVoters([]);
      const params = cleanParams({ ...filterParams, page, limit });
      dispatch(fetchVotersData(params));
    } finally {
      setIsBulkTagging(false);
    }
  };

  // ─── Filter Config ────────────────────────────────────────────────────────────
  const columns = buildVoterTableColumns();
  const filterPresets = buildVoterFilterPresets({
    filterParams,
    setFilter,
    onAcChange: handleAcChange,
    onBoothChange: handleBoothChange,
  });
  const filterMasterBundle = {
    ...masterData,
    booths: boothOptions,
    isBoothsLoading: isBoothOptionsLoading,
    familyInfluencers,
    socialInfluencers,
  };
  const filterFields = buildVoterFilterFields(
    {
      filterParams,
      setFilter,
      onAcChange: handleAcChange,
      onBoothChange: handleBoothChange,
      onAcDraftChange: handleAcDraftChange,
      onBoothDraftChange: handleBoothDraftChange,
      onBoothSearch: handleBoothSearch,
    },
    filterMasterBundle,
    { isTenant: true }
  );

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <PageHeader
        title="Voter Directory"
        icon={<Vote className="w-6 h-6" />}
        subtitle="Electoral directory, booth assignment, extended fields, and campaign overlays"
        onExportClick={() => setIsExportModalOpen(true)}
        exportLabel="Export"
        onAddClick={() => navigate('/dashboard/voters/new')}
        addLabel="Add Voter"
      />

      <VoterStatsCards
        stats={stats}
        activeGender={filterParams.gender}
        activeVoterType={filterParams.voterType}
        onToggleGender={(g) =>
          setFilter('gender', filterParams.gender?.toLowerCase() === g.toLowerCase() ? '' : g)
        }
        onToggleVoterType={(vt) =>
          setFilter('voterType', filterParams.voterType === vt ? '' : vt)
        }
        onResetQuickFilters={() => {
          setFilter('gender', '');
          setFilter('voterType', '');
        }}
      />

      {/* Bulk Selection Action Bar */}
      {selectedVoters.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px]">
              {selectedVoters.length}
            </span>
            <span>voter{selectedVoters.length === 1 ? '' : 's'} selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsBulkTagsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Assign Tags</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedVoters([])}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      )}

      {/* Unified Voter Table & FilterBar Card */}
      <DataTable
        columns={columns}
        data={voters}
        loading={loading}
        showHeader={false}
        selectable={true}
        onSelectionChange={setSelectedVoters}
        filterBar={
          <FilterBar
            embedded
            filters={filterFields}
            presets={filterPresets}
            onReset={handleResetFilters}
            searchValue={filterParams.search}
            onSearchChange={(val) => setFilter('search', val)}
            searchPlaceholder="Search Name, EPIC No, Mobile, House..."
            extraActions={<VoterIconsLegendButton />}
          />
        }
        serverPagination={{
          page: pagination?.page || page,
          limit: pagination?.limit || limit,
          total: pagination?.total || 0,
          totalPages: pagination?.totalPages || 1,
          onPageChange: (newPage) => setPage(newPage),
          onLimitChange: (newLimit) => { setLimit(newLimit); setPage(1); },
        }}
        actions={(row: any) => (
          <VoterRowActions
            row={row}
            activeRowMenuId={activeRowMenuId}
            onDelete={() => handleOpenDelete(row)}
            setActiveRowMenuId={setActiveRowMenuId}
            onView={() => navigate(`/dashboard/voters/${row.id}`)}
            onEdit={() => navigate(`/dashboard/voters/${row.id}/edit`)}
            onManageInfluencer={(voter) => setManageInfluencerVoter(voter)}
          />
        )}
      />

      <VoterModals
        isDeleteModalOpen={isDeleteModalOpen}
        setIsDeleteModalOpen={setIsDeleteModalOpen}
        selectedVoter={selectedVoter}
        onDeleteConfirm={handleDeleteConfirm}
        manageInfluencerVoter={manageInfluencerVoter}
        setManageInfluencerVoter={setManageInfluencerVoter}
        onInfluencerSuccess={handleInfluencerSuccess}
      />

      <ExportVotersModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        acOptions={masterData.acs || []}
        currentAcId={filterParams.acId}
        onFetchBooths={(fetchAcId) =>
          dispatch(
            fetchTenantBoothOptions({
              acId: fetchAcId || undefined,
              limit: 500,
              saveToStore: false,
            })
          )
        }
        currentBoothId={filterParams.boothId}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        isLoading={isExporting}
      />

      <BulkAssignTagsModal
        isOpen={isBulkTagsModalOpen}
        onClose={() => setIsBulkTagsModalOpen(false)}
        selectedCount={selectedVoters.length}
        isLoading={isBulkTagging}
        onConfirm={handleBulkAssignTags}
      />
    </div>
  );
};

export default VotersPage;
