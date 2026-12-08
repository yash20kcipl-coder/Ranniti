import React, { useState, useMemo } from 'react';
import { ArrowRightLeft, Users, MapPin, Phone, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { fetchMigratedVotersReport, exportReportExcel } from '@/redux/actions/reports';
import { fetchTenantBoothOptions } from '@/redux/actions/voterTenant';
import type { MigratedVoterReportItem } from '@/redux/reducers/reports';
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
import { MIGRATED_DESTINATION_FILTER_OPTIONS } from '@/constants/dropdownOptions';

export const MigratedVotersReportPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items, total, page, limit, totalPages, summary, loading } = useAppSelector(
    (state) => state.reports.migratedVoters
  );
  const boothOptionsRaw = useAppSelector((state) => state.voter.boothOptions);

  const [search, setSearch] = useState('');
  const [hasDestination, setHasDestination] = useState('');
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
      if (hasDestination) filters.hasDestination = hasDestination;
      if (boothId) filters.boothId = boothId;

      dispatch(fetchMigratedVotersReport(filters));
    },
    200,
    [dispatch, search, hasDestination, boothId, currentPage, pageSize]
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
      key: 'hasDestination',
      label: 'Destination Status',
      type: 'select',
      value: hasDestination,
      defaultValue: '',
      placeholder: 'All Shifted',
      onChange: (val: string) => {
        setHasDestination(val);
        setCurrentPage(1);
      },
      options: MIGRATED_DESTINATION_FILTER_OPTIONS,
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
    setHasDestination('');
    setBoothId('');
    setCurrentPage(1);
  };

  const handleExportExcel = async () => {
    const toastId = toast.loading('Generating Migrated Voters Excel report...');
    try {
      const params: Record<string, any> = {};
      if (search.trim()) params.search = search.trim();
      if (hasDestination) params.hasDestination = hasDestination;
      if (boothId) params.boothId = boothId;
      await dispatch(
        exportReportExcel('/tenant/reports/migrated-voters/export', params, 'Migrated_Voters_Report.xlsx')
      );
      toast.success('Excel report downloaded', { id: toastId });
    } catch {
      toast.error('Failed to export report', { id: toastId });
    }
  };

  const columns: Column<MigratedVoterReportItem>[] = [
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
      key: 'migratedTo',
      header: 'Shifted To',
      render: (row) =>
        row.migratedTo ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{row.migratedTo}</span>
          </span>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500 italic">Not specified</span>
        ),
    },
    {
      key: 'boothName',
      header: 'Polling Booth',
      render: (row) => (
        <div>
          <TablePrimaryText>{row.boothNumber ? `#${row.boothNumber}` : '—'}</TablePrimaryText>
          {row.boothName && <TableSecondaryText>{row.boothName}</TableSecondaryText>}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Original Taluka & Village',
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
        title="Shifted Voters Report"
        subtitle="Track shifted voters and where they have moved"
        icon={<ArrowRightLeft />}
        onExportClick={handleExportExcel}
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/20 border border-amber-200/90 dark:border-amber-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                Total Shifted
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.totalMigrated} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-amber-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
              <ArrowRightLeft size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Shifted / migrated voters
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/20 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                With Destination
              </span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                <CountUp to={summary.withDestinationCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-emerald-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
              <CheckCircle2 size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Current location recorded
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-rose-50/90 via-white to-pink-50/40 dark:from-rose-950/40 dark:via-slate-900 dark:to-pink-950/20 border border-rose-200/90 dark:border-rose-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                Destination Missing
              </span>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                <CountUp to={summary.withoutDestinationCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-rose-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
              <AlertCircle size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Needs destination follow-up
          </p>
        </div>

        <div className="p-4 rounded-lg bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/40 dark:from-indigo-950/40 dark:via-slate-900 dark:to-blue-950/20 border border-indigo-200/90 dark:border-indigo-900/60 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                Affected Booths
              </span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <CountUp to={summary.affectedBoothsCount} />
              </div>
            </div>
            <div className="w-9 h-9 rounded-md bg-indigo-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Users size={17} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            Polling booths with shifted voters
          </p>
        </div>
      </div>

      {/* Filter Bar + DataTable */}
      <DataTable<MigratedVoterReportItem>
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
            searchPlaceholder="Search voter name, EPIC no, phone, destination, taluka, or village..."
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

export default MigratedVotersReportPage;
