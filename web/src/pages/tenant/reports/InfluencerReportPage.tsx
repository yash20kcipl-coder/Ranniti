import React, { useState, useMemo } from 'react';
import { Users, Crown, Sparkles, Phone, Globe, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { fetchInfluencerReport, exportReportExcel } from '@/redux/actions/reports';
import {
  fetchTenantBoothOptions,
  deleteTenantExternalInfluencerAction,
} from '@/redux/actions/voterTenant';
import type { InfluencerReportItem } from '@/redux/reducers/reports';
import { useDebouncedEffect } from '@/hooks/useDebouncedEffect';
import { PageHeader } from '@/components/common/PageHeader';
import {
  DataTable,
  TablePrimaryText,
  TableSecondaryText,
  TableMonoText,
  type Column,
} from '@/components/common/DataTable';
import { FilterBar, type FilterField, type Option } from '@/components/common/FilterBar';
import { SafeImage } from '@/components/common/SafeImage';
import { CountUp } from '@/components/common/CountUp';
import { TableActions, TableActionButton } from '@/components/common/TableActions';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import {
  CreateExternalInfluencerModal,
  SocialInfluencerAssignModal,
  FamilyInfluencerAssignModal,
  type SocialInfluencerTarget,
  type FamilyInfluencerTarget,
} from '@/components/common/influencer';
import { formatPhoneNumber } from '@/utils/phoneUtils';
import { INFLUENCER_SOURCE_FILTER_OPTIONS } from '@/constants/dropdownOptions';

export const InfluencerReportPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items, total, page, limit, totalPages, summary, loading } = useAppSelector(
    (state) => state.reports.influencers
  );
  const boothOptionsRaw = useAppSelector((state) => state.voter.boothOptions);

  const [search, setSearch] = useState('');
  const [boothId, setBoothId] = useState('');
  const [pageSize, setPageSize] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [sourceType, setSourceType] = useState('all');

  // Modals state
  const [deleting, setDeleting] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InfluencerReportItem | null>(null);
  const [socialAssignTarget, setSocialAssignTarget] = useState<SocialInfluencerTarget | null>(null);
  const [familyAssignTarget, setFamilyAssignTarget] = useState<FamilyInfluencerTarget | null>(null);

  useDebouncedEffect(() => {
    if (!boothOptionsRaw || boothOptionsRaw.length === 0) {
      dispatch(fetchTenantBoothOptions({}));
    }
  }, 150, [dispatch]);

  useDebouncedEffect(() => {
    const filters: Record<string, any> = {
      page: currentPage,
      limit: pageSize,
      sourceType,
    };
    if (search.trim()) filters.search = search.trim();
    if (boothId) filters.boothId = boothId;

    dispatch(fetchInfluencerReport(filters));
  }, 200, [dispatch, search, sourceType, boothId, currentPage, pageSize, refreshTick]);

  const boothOptions: Option[] = useMemo(() => {
    return [
      { label: 'All Polling Booths', value: '' },
      ...(boothOptionsRaw || []).map((b: any) => ({
        label: b.boothNumber ? `#${b.boothNumber} - ${b.name}` : b.name,
        value: b.id,
      })),
    ];
  }, [boothOptionsRaw]);

  const filterFields: FilterField[] = [
    {
      key: 'sourceType',
      label: 'Influencer Type',
      type: 'select',
      value: sourceType,
      defaultValue: 'all',
      placeholder: 'All Influencers',
      onChange: (val: string) => {
        setSourceType(val || 'all');
        setCurrentPage(1);
      },
      options: INFLUENCER_SOURCE_FILTER_OPTIONS,
      isPrimary: true,
    },
    {
      key: 'boothId',
      label: 'Polling Booth',
      type: 'select',
      value: boothId,
      defaultValue: '',
      placeholder: 'All Polling Booths',
      onChange: (val: string) => {
        setBoothId(val);
        setCurrentPage(1);
      },
      options: boothOptions,
      isPrimary: true,
    },
  ];

  const handleExport = async () => {
    const toastId = toast.loading('Generating Influencer Excel report...');
    try {
      const params: Record<string, any> = { sourceType };
      if (search.trim()) params.search = search.trim();
      if (boothId) params.boothId = boothId;
      await dispatch(exportReportExcel('/tenant/reports/influencers/export', params, 'Influencer_Report.xlsx'));
      toast.success('Excel report downloaded', { id: toastId });
    } catch {
      toast.error('Failed to export report', { id: toastId });
    }
  };

  const handleManageVoters = (row: InfluencerReportItem) => {
    if (row.isExternal || row.socialInfluencerScope) {
      setSocialAssignTarget({
        id: row.id,
        name: row.name,
        engName: row.name,
        epicNo: row.epicNo,
        acId: row.acId || undefined,
        boothId: row.boothId || undefined,
        boothName: row.boothName || undefined,
        avatar: row.avatar || undefined,
        socialInfluencedCount: row.influencedVotersCount,
        socialInfluencerScope: row.socialInfluencerScope,
        isExternal: row.isExternal,
      });
    } else if (row.isFamilyInfluencer) {
      setFamilyAssignTarget({
        id: row.id,
        name: row.name,
        engName: row.name,
        epicNo: row.epicNo,
        boothId: row.boothId || undefined,
        boothName: row.boothName || undefined,
        avatar: row.avatar || undefined,
        familyInfluencedCount: row.influencedVotersCount,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await dispatch(deleteTenantExternalInfluencerAction(deleteTarget.id));
      toast.success('External influencer deleted successfully!');
      setDeleteTarget(null);
      setRefreshTick((t) => t + 1);
    } catch {
      // Handled by errorHandler
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<InfluencerReportItem>[] = [
    {
      key: 'name',
      header: 'Influencer',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <SafeImage
            src={row.avatar || undefined}
            alt={row.name}
            fallbackText={row.name}
            className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 text-[10px] font-bold"
          />
          <div className="min-w-0">
            <TablePrimaryText className="truncate">{row.name}</TablePrimaryText>
            <div className="flex items-center gap-1.5 mt-0.5">
              {row.isExternal ? (
                <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold">
                  External Influencer
                </span>
              ) : (
                <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-[10px] font-bold">
                  Voter Influencer
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role / Scope',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.socialInfluencerScope === 'ac' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 text-[11px] font-semibold">
              <Globe className="w-3 h-3" />
              AC-Wise
            </span>
          )}
          {row.socialInfluencerScope === 'booth' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20 text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              Social (Booth)
            </span>
          )}
          {row.isFamilyInfluencer && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20 text-[11px] font-semibold">
              <Crown className="w-3 h-3" />
              Family Head
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Mobile / EPIC',
      render: (row) => (
        <div>
          {row.mobileNo ? (
            <a
              href={`tel:${row.mobileNo}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-mono"
            >
              <Phone className="w-3 h-3" />
              <span>{formatPhoneNumber(row.mobileNo)}</span>
            </a>
          ) : (
            <TableSecondaryText>No mobile</TableSecondaryText>
          )}
          {!row.isExternal && row.epicNo && (
            <TableMonoText className="text-[11px] mt-0.5 block">{row.epicNo}</TableMonoText>
          )}
        </div>
      ),
    },
    {
      key: 'booth',
      header: 'Polling Booth',
      render: (row) =>
        row.boothName || row.boothNumber ? (
          <div>
            <TablePrimaryText>{row.boothNumber ? `#${row.boothNumber}` : '—'}</TablePrimaryText>
            {row.boothName && <TableSecondaryText>{row.boothName}</TableSecondaryText>}
          </div>
        ) : (
          <TableSecondaryText>AC-Wide / Unassigned</TableSecondaryText>
        ),
    },
    {
      key: 'influencedVotersCount',
      header: 'Assigned Voters',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <Users className="w-3.5 h-3.5 text-indigo-500" />
          <span>{row.influencedVotersCount}</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <TableActions
          onDelete={row.isExternal ? () => setDeleteTarget(row) : undefined}
          extra={
            <TableActionButton
              variant="edit"
              icon={UserCheck}
              title="Manage / Assign Voters"
              onClick={() => handleManageVoters(row)}
            />
          }
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Influencer Report"
        subtitle="Track external and voter influencers, filter by type, create influencers, and assign voters"
        icon={<Sparkles />}
        onExportClick={handleExport}
        onAddClick={() => setIsCreateOpen(true)}
        addLabel="Create Influencer"
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/40 dark:from-indigo-950/40 dark:via-slate-900 dark:to-blue-950/20 border border-indigo-200/90 dark:border-indigo-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                Total Influencers
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.totalInfluencers} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-indigo-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Users size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Combined External &amp; Voter Influencers
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/20 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                External Influencers
              </span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                <CountUp to={summary.externalCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-emerald-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
              <Globe size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Out-of-AC / Non-voter influencers
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/20 border border-amber-200/90 dark:border-amber-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                Voter Influencers
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.voterInfluencerCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-amber-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
              <Crown size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Social &amp; Family Head voters
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-violet-50/90 via-white to-purple-50/40 dark:from-violet-950/40 dark:via-slate-900 dark:to-purple-950/20 border border-violet-200/90 dark:border-violet-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
                Assigned Voters
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.totalLinkedVoters} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-violet-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center shrink-0">
              <UserCheck size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Total voters mapped to influencers
          </p>
        </div>
      </div>

      {/* Filter Bar + DataTable */}
      <DataTable<InfluencerReportItem>
        showHeader={false}
        columns={columns}
        data={items}
        loading={loading}
        filterBar={
          <FilterBar
            embedded
            showDrawerButton={false}
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            searchPlaceholder="Search by influencer name, mobile number, or EPIC..."
            filters={filterFields}
            onReset={() => {
              setSearch('');
              setSourceType('all');
              setBoothId('');
              setCurrentPage(1);
            }}
          />
        }
        serverPagination={{
          page,
          limit,
          total,
          totalPages,
          onPageChange: setCurrentPage,
          onLimitChange: (newLimit) => {
            setPageSize(newLimit);
            setCurrentPage(1);
          },
        }}
      />

      {/* Create External Influencer Modal */}
      <CreateExternalInfluencerModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultBoothId={boothId}
        onCreated={() => setRefreshTick((t) => t + 1)}
      />

      {/* Assign / Manage Social Influencer Voters */}
      <SocialInfluencerAssignModal
        isOpen={Boolean(socialAssignTarget)}
        onClose={() => setSocialAssignTarget(null)}
        influencer={socialAssignTarget}
        onSuccess={() => setRefreshTick((t) => t + 1)}
      />

      {/* Assign / Manage Family Influencer Voters */}
      <FamilyInfluencerAssignModal
        isOpen={Boolean(familyAssignTarget)}
        onClose={() => setFamilyAssignTarget(null)}
        influencer={familyAssignTarget}
        onSuccess={() => setRefreshTick((t) => t + 1)}
      />

      {/* Delete External Influencer Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete External Influencer"
        description={`Are you sure you want to delete "${deleteTarget?.name || ''}"? Any voters assigned to this influencer will be unlinked.`}
        confirmText="Delete"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
};
