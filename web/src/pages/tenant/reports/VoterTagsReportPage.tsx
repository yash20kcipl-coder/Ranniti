import React, { useState, useMemo } from 'react';
import { Tag, Users, Phone, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { fetchVoterTagsReport, exportReportExcel } from '@/redux/actions/reports';
import { fetchTenantBoothOptions } from '@/redux/actions/voterTenant';
import type { VoterTagsReportItem } from '@/redux/reducers/reports';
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
import { formatPhoneNumber } from '@/utils/phoneUtils';
import {
  VOTER_TAG_OPTIONS,
  VOTER_TAG_REPORT_FILTER_OPTIONS,
} from '@/constants/dropdownOptions';
import {
  BoothTeamIcon,
  VillageLeaderIcon,
  VoterTagIcon,
} from '@/components/common/voter/VoterTagIcons';

export const VoterTagsReportPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items, total, page, limit, totalPages, summary, loading } = useAppSelector(
    (state) => state.reports.voterTags
  );
  const boothOptionsRaw = useAppSelector((state) => state.voter.boothOptions);

  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [boothId, setBoothId] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

  useDebouncedEffect(
    () => {
      if (!boothOptionsRaw || boothOptionsRaw.length === 0) {
        dispatch(fetchTenantBoothOptions({}));
      }
    },
    150,
    [dispatch]
  );

  useDebouncedEffect(
    () => {
      const filters: Record<string, any> = {
        page: currentPage,
        limit: pageSize,
      };
      if (search.trim()) filters.search = search.trim();
      if (tag) filters.tag = tag;
      if (boothId) filters.boothId = boothId;

      dispatch(fetchVoterTagsReport(filters));
    },
    200,
    [dispatch, search, tag, boothId, currentPage, pageSize]
  );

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
      key: 'tag',
      label: 'Voter Tag',
      type: 'select',
      value: tag,
      defaultValue: '',
      placeholder: 'All Tagged Voters',
      onChange: (val: string) => {
        setTag(val);
        setCurrentPage(1);
      },
      options: VOTER_TAG_REPORT_FILTER_OPTIONS,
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

  const handleResetFilters = () => {
    setSearch('');
    setTag('');
    setBoothId('');
    setCurrentPage(1);
  };

  const handleExportExcel = async () => {
    const toastId = toast.loading('Generating Voter Tags Excel report...');
    try {
      const params: Record<string, any> = {};
      if (search.trim()) params.search = search.trim();
      if (tag) params.tag = tag;
      if (boothId) params.boothId = boothId;
      await dispatch(exportReportExcel('/tenant/reports/voter-tags/export', params, 'Voter_Tags_Report.xlsx'));
      toast.success('Excel report downloaded', { id: toastId });
    } catch {
      toast.error('Failed to export report', { id: toastId });
    }
  };

  const columns: Column<VoterTagsReportItem>[] = [
    {
      key: 'voterName',
      header: 'Voter',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <SafeImage
            src={row.voterAvatar}
            alt={row.voterName || row.epicNo}
            fallbackText={row.voterName || row.epicNo}
            className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 text-[10px] font-bold"
          />
          <div className="min-w-0">
            <TablePrimaryText>{row.voterName || 'Unnamed Voter'}</TablePrimaryText>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <TableMonoText>{row.epicNo}</TableMonoText>
              {row.mobileNo && (
                <a
                  href={`tel:${row.mobileNo}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-mono"
                >
                  <Phone className="w-3 h-3" />
                  <span>{formatPhoneNumber(row.mobileNo)}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'tags',
      header: 'Assigned Tags',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {(row.tags || []).map((tagVal) => {
            const label = VOTER_TAG_OPTIONS.find((o) => o.value === tagVal)?.label || tagVal;
            const isBoothTeam = tagVal === 'booth_team';
            return (
              <span
                key={tagVal}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isBoothTeam
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30'
                }`}
              >
                <VoterTagIcon tag={tagVal} size={12} />
                <span>{label}</span>
              </span>
            );
          })}
        </div>
      ),
    },
    {
      key: 'boothName',
      header: 'Polling Booth',
      render: (row) => (
        <div>
          <TablePrimaryText>
            {row.boothNumber ? `#${row.boothNumber}` : '—'}
          </TablePrimaryText>
          {row.boothName && <TableSecondaryText>{row.boothName}</TableSecondaryText>}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Taluka & Village',
      render: (row) => (
        <div>
          <TablePrimaryText>{row.taluka || '—'}</TablePrimaryText>
          <TableSecondaryText>{row.village || '—'}</TableSecondaryText>
        </div>
      ),
    },
    {
      key: 'partyName',
      header: 'Party',
      render: (row) => (
        <TableSecondaryText>{row.partyAbbreviation || row.partyName || 'Undecided'}</TableSecondaryText>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Voter Tags Report"
        subtitle="Track and export voters tagged as Booth Team and Village Leader"
        icon={<Tag />}
        onExportClick={handleExportExcel}
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/40 dark:from-indigo-950/40 dark:via-slate-900 dark:to-blue-950/20 border border-indigo-200/90 dark:border-indigo-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                Total Tagged Voters
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.totalTagged} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-indigo-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Users size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Voters with campaign tags
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/20 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                Booth Team
              </span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                <CountUp to={summary.boothTeamCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-emerald-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
              <BoothTeamIcon size={17} className="text-white" />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Booth-level team members
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/40 dark:from-sky-950/40 dark:via-slate-900 dark:to-cyan-950/20 border border-sky-200/90 dark:border-sky-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 block">
                Village Leaders
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.villageLeaderCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-sky-600 text-white shadow-md shadow-sky-500/25 flex items-center justify-center shrink-0">
              <VillageLeaderIcon size={17} className="text-white" />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Key village-level leaders
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/20 border border-amber-200/90 dark:border-amber-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                Both Tags
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.bothTagsCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-amber-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
              <Sparkles size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Dual-role tagged voters
          </p>
        </div>
      </div>

      {/* Filter Bar + DataTable */}
      <DataTable<VoterTagsReportItem>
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
            searchPlaceholder="Search by voter name, EPIC no, phone, taluka, or village..."
            filters={filterFields}
            onReset={handleResetFilters}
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
    </div>
  );
};

export default VoterTagsReportPage;
