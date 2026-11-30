import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import React, { useMemo } from 'react';
import type { GeoLevel } from '../../types/electionGis.types';
import type { MapAnalyticsSummary, MapPartyBreakdownItem } from '@/redux/actions/mapGis';

export interface ChartFeatureItem {
  id: string;
  name: string;
  codeOrNumber?: string | null;
  totalVoters?: number;
  votedCount?: number;
  turnoutPercentage?: number;
}

interface AnalyticsChartsViewProps {
  hasResults: boolean;
  level: GeoLevel;
  summary: MapAnalyticsSummary | null;
  partyBreakdown: MapPartyBreakdownItem[];
  features: ChartFeatureItem[];
}

export const AnalyticsChartsView: React.FC<AnalyticsChartsViewProps> = ({
  hasResults,
  level,
  summary,
  partyBreakdown,
  features,
}) => {
  const totalVoters = summary?.totalVoters || 0;
  const totalTagged = summary?.totalPartyTagged || 0;
  const undecidedCount = Math.max(0, totalVoters - totalTagged);

  // 1. Party Leaning + Undecided Donut Data
  const donutData = useMemo(() => {
    const rows = partyBreakdown.slice(0, 6).map((p) => ({
      name: p.abbreviation,
      fullName: p.name,
      value: p.voterCount,
      color: p.color || '#64748B',
    }));
    if (undecidedCount > 0) {
      rows.push({
        name: 'Undecided',
        fullName: 'Undecided / Untagged',
        value: undecidedCount,
        color: '#CBD5E1',
      });
    }
    return rows;
  }, [partyBreakdown, undecidedCount]);

  // 2. Gender Turnout Breakdown (when election is active)
  const genderData = useMemo(() => {
    const male = summary?.maleVoted || 0;
    const female = summary?.femaleVoted || 0;
    const other = summary?.otherVoted || 0;
    const total = male + female + other;
    if (!hasResults || total === 0) return null;
    return {
      total,
      items: [
        { label: 'Male', count: male, pct: Number(((male / total) * 100).toFixed(1)), color: '#3B82F6' },
        { label: 'Female', count: female, pct: Number(((female / total) * 100).toFixed(1)), color: '#EC4899' },
        ...(other > 0
          ? [{ label: 'Other', count: other, pct: Number(((other / total) * 100).toFixed(1)), color: '#8B5CF6' }]
          : []),
      ],
    };
  }, [hasResults, summary]);

  // 3a. Booth Turnout Histogram (when at booth level with election)
  const boothBuckets = useMemo(() => {
    if (level !== 'booth' || !hasResults || features.length === 0) return [];
    const buckets = [
      { range: '<40%', count: 0, color: '#EF4444' },
      { range: '40–50%', count: 0, color: '#F97316' },
      { range: '50–60%', count: 0, color: '#EAB308' },
      { range: '60–70%', count: 0, color: '#84CC16' },
      { range: '70%+', count: 0, color: '#10B981' },
    ];
    for (const b of features) {
      const pct = Number(b.turnoutPercentage || 0);
      if (pct < 40) buckets[0].count++;
      else if (pct < 50) buckets[1].count++;
      else if (pct < 60) buckets[2].count++;
      else if (pct < 70) buckets[3].count++;
      else buckets[4].count++;
    }
    return buckets;
  }, [level, hasResults, features]);

  // 3b. Top Constituencies by Voters (at india/state/pc levels)
  const topConstituencies = useMemo(() => {
    if (level === 'booth' || features.length === 0) return [];
    return features
      .slice(0, 6)
      .map((f) => ({
        name: f.name.length > 14 ? `${f.name.slice(0, 12)}…` : f.name,
        fullName: f.name,
        voters: Number(f.totalVoters || 0),
      }));
  }, [level, features]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
      {/* 1. Party Leaning Share Donut */}
      <div className="p-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-[13px] font-bold text-[#0F172A] dark:text-white">
              Party Leaning Share
            </h3>
            <p className="text-[11px] text-slate-400">Across all registered voters</p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
            {totalTagged.toLocaleString('en-IN')} tagged
          </span>
        </div>

        {donutData.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No voter data available</p>
        ) : (
          <div className="flex items-center gap-4 my-auto">
            <div className="w-[144px] h-[144px] shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={66}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {donutData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any, _name: any, props: any) => [
                      `${Number(val || 0).toLocaleString('en-IN')} (${totalVoters > 0 ? ((Number(val || 0) / totalVoters) * 100).toFixed(1) : 0}%)`,
                      props?.payload?.fullName || props?.payload?.name,
                    ]}
                    contentStyle={{
                      fontSize: '11px',
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      padding: '6px 10px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xs font-extrabold text-[#0F172A] dark:text-white tabular-nums">
                  {totalVoters >= 100000 ? `${(totalVoters / 100000).toFixed(1)}L` : totalVoters.toLocaleString('en-IN')}
                </span>
                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Voters</span>
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              {donutData.map((d) => (
                <div key={d.name} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="truncate font-semibold">{d.name}</span>
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0">
                    {totalVoters > 0 ? `${((d.value / totalVoters) * 100).toFixed(1)}%` : '0%'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Gender Turnout Breakdown */}
      {genderData && (
        <div className="p-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-bold text-[#0F172A] dark:text-white">
                Gender Turnout Breakdown
              </h3>
              <p className="text-[11px] text-slate-400">Demographic share of votes polled</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
              {genderData.total.toLocaleString('en-IN')} voted
            </span>
          </div>

          <div className="space-y-3 my-auto">
            {genderData.items.map((g) => (
              <div key={g.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                    {g.label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-900 dark:text-white font-bold">{g.count.toLocaleString('en-IN')}</strong> ({g.pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${g.pct}%`, backgroundColor: g.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3a. Booth Turnout Distribution Histogram */}
      {boothBuckets.length > 0 && (
        <div className="p-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-[13px] font-bold text-[#0F172A] dark:text-white">
                Booth Turnout Distribution
              </h3>
              <p className="text-[11px] text-slate-400">Booth count per turnout bracket</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
              {features.length} booths
            </span>
          </div>

          <div className="h-[155px] w-full mt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={boothBuckets} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="range" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${val} booths`, 'Count']}
                  contentStyle={{
                    fontSize: '11px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    padding: '6px 10px',
                  }}
                />
                <Bar dataKey="count" maxBarSize={40} radius={[6, 6, 0, 0]}>
                  {boothBuckets.map((b, idx) => (
                    <Cell key={`bucket-${idx}`} fill={b.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3b. Top Areas by Voters (non-booth levels) */}
      {topConstituencies.length > 0 && (
        <div className="p-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-[13px] font-bold text-[#0F172A] dark:text-white">
                Registered Voters by Area
              </h3>
              <p className="text-[11px] text-slate-400">Electorate size comparison</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-[10px] font-mono font-semibold text-indigo-600 dark:text-indigo-300">
              Top {topConstituencies.length}
            </span>
          </div>

          <div className="h-[155px] w-full mt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topConstituencies} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  formatter={(val: any, _n: any, props: any) => [
                    `${Number(val || 0).toLocaleString('en-IN')} voters`,
                    props?.payload?.fullName || '',
                  ]}
                  contentStyle={{
                    fontSize: '11px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    padding: '6px 10px',
                  }}
                />
                <Bar dataKey="voters" maxBarSize={48} fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsChartsView;
