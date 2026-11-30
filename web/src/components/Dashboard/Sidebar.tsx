import { Search, X, Award, PieChart, Flame, TrendingUp, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { FormInput } from '@/components/common/FormInput';
import type { StateMetadata } from '../../services/geoDataService';
import type { GeoLevel, HeatmapMetric } from '../../types/electionGis.types';

export interface ConstituencySearchItem {
  name: string;
  stateName: string;
  pcNumber?: number;
}

interface SidebarSummaryCounts {
  totalStates: number;
  totalPcs: number;
  totalAcs: number;
  totalBooths: number;
}

interface SidebarProps {
  hasResults: boolean;
  level: GeoLevel;
  metric: HeatmapMetric;
  states: StateMetadata[];
  constituencies?: ConstituencySearchItem[];
  selectedState: string | null;
  summary?: SidebarSummaryCounts | null;
  onSelectLevel: (lvl: GeoLevel) => void;
  onSelectMetric: (m: HeatmapMetric) => void;
  onSelectState: (stateName: string) => void;
  onSearchSelect: (type: 'pc' | 'ac', name: string, stateName: string) => void;
  className?: string;
}

const MODE_OPTIONS: Array<{
  key: HeatmapMetric;
  name: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
    { key: 'winning_party', name: 'Leading party', desc: 'Top party by voter support', Icon: Award },
    { key: 'vote_share', name: 'Party support (%)', desc: 'Share of party-tagged voters', Icon: PieChart },
    { key: 'turnout', name: 'Voter turnout (%)', desc: 'Percentage of voters who voted', Icon: Flame },
    { key: 'margin', name: 'Lead margin', desc: 'Gap between top two parties', Icon: TrendingUp },
    { key: 'total_votes', name: 'Voter count', desc: 'Votes polled or registered voters', Icon: Users },
  ];

export const Sidebar: React.FC<SidebarProps> = ({
  hasResults,
  level,
  metric,
  states,
  constituencies = [],
  selectedState,
  summary = null,
  onSelectLevel,
  onSelectMetric,
  onSelectState,
  onSearchSelect,
  className = '',
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const levelOptions = useMemo<Array<{ key: GeoLevel; name: string; count: string }>>(
    () => [
      { key: 'india', name: 'All India', count: 'National' },
      {
        key: 'state',
        name: 'State level',
        count: summary ? `${summary.totalStates.toLocaleString('en-IN')} ${summary.totalStates === 1 ? 'state' : 'states'}` : 'States',
      },
      {
        key: 'pc',
        name: 'Parliamentary (PC)',
        count: summary ? `${summary.totalPcs.toLocaleString('en-IN')} ${summary.totalPcs === 1 ? 'seat' : 'seats'}` : 'PCs',
      },
      {
        key: 'ac',
        name: 'Assembly (AC)',
        count: summary ? `${summary.totalAcs.toLocaleString('en-IN')} ${summary.totalAcs === 1 ? 'seat' : 'seats'}` : 'ACs',
      },
      {
        key: 'booth',
        name: 'Polling booths',
        count: summary ? `${summary.totalBooths.toLocaleString('en-IN')} ${summary.totalBooths === 1 ? 'booth' : 'booths'}` : 'Points',
      },
    ],
    [summary]
  );

  const matchingConstituencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return constituencies
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.stateName.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, constituencies]);

  return (
    <aside
      aria-label="Map controls"
      className={`w-[292px] flex-none bg-white dark:bg-slate-900 border-r border-[#E3E8F0] dark:border-slate-800 flex flex-col min-h-0 select-none ${className}`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-4 flex flex-col gap-4">
        {/* 1. Find a constituency */}
        <div className="relative">
          <label
            htmlFor="gis-constituency-search"
            className="block mb-1.5 text-xs font-bold text-[#0F172A] dark:text-slate-100"
          >
            Find a constituency
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-3 pointer-events-none"
            />
            <input
              id="gis-constituency-search"
              type="search"
              placeholder="Try Betul or Varanasi"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-[38px] pl-9 pr-8 border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white placeholder-[#64748B] text-[13px] font-medium focus:outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {matchingConstituencies.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl bg-white dark:bg-slate-900 border border-[#E3E8F0] dark:border-slate-700 shadow-xl overflow-hidden max-h-60 overflow-y-auto">
              {matchingConstituencies.map((item) => (
                <button
                  key={`${item.stateName}-${item.name}`}
                  type="button"
                  onClick={() => {
                    onSearchSelect('pc', item.name, item.stateName);
                    setSearchQuery('');
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F7FF] dark:hover:bg-slate-800 border-b border-[#EEF1F6] dark:border-slate-800 last:border-b-0 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
                    {item.name}
                  </span>
                  <span className="text-xs text-[#475569] dark:text-slate-400 shrink-0">
                    {item.stateName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. Map level */}
        <div>
          <div className="mb-1.5 text-xs font-bold text-[#0F172A] dark:text-slate-100">
            Map level
          </div>
          <div className="flex flex-col gap-1">
            {levelOptions.map((l) => {
              const isSelected = level === l.key;
              return (
                <button
                  key={l.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectLevel(l.key)}
                  className={`flex items-center gap-2 w-full min-h-[38px] px-3 rounded-xl cursor-pointer transition-colors ${isSelected
                    ? 'bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#3730A3] dark:text-indigo-200'
                    : 'bg-transparent text-[#0F172A] dark:text-slate-200 hover:bg-[#F5F7FF] dark:hover:bg-slate-800/60'
                    }`}
                >
                  <span className="flex-1 text-left text-[13px] font-semibold">{l.name}</span>
                  <span
                    className={`tabular-nums text-[11px] ${isSelected
                      ? 'text-[#4338CA] dark:text-indigo-300'
                      : 'text-[#475569] dark:text-slate-400'
                      }`}
                  >
                    {l.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. State or UT */}
        <div>
          <FormInput
            label="State or UT"
            name="gis-state-select"
            type="select"
            size="md"
            searchable
            value={selectedState || ''}
            onChange={(e) => onSelectState(String(e.target.value || ''))}
            options={[
              {
                label: summary
                  ? `All India (${summary.totalStates} ${summary.totalStates === 1 ? 'state' : 'states'})`
                  : 'All India',
                value: '',
              },
              ...states.map((st) => ({ label: st.name, value: st.name })),
            ]}
          />
        </div>

        {/* 4. Colour the map by (shown only when an election is selected) */}
        {hasResults && (
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-xs font-bold text-[#0F172A] dark:text-slate-100">
                Colour the map by
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {MODE_OPTIONS.map(({ key, name, desc, Icon }) => {
                const isSelected = metric === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectMetric(key)}
                    className={`flex items-center gap-2.5 w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${isSelected
                      ? 'bg-[#EEF2FF] dark:bg-indigo-950/60 border-[#C7D2FE] dark:border-indigo-800 text-[#3730A3] dark:text-indigo-200 shadow-2xs'
                      : 'bg-transparent border-transparent text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 hover:border-[#E2E8F0] dark:hover:border-slate-700'
                      }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${isSelected
                        ? 'bg-[#4338CA] text-white'
                        : 'bg-[#F1F5F9] dark:bg-slate-800 text-[#64748B] dark:text-slate-400'
                        }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-semibold leading-tight truncate">{name}</span>
                      <span
                        className={`block text-[11px] leading-tight mt-0.5 truncate ${isSelected
                          ? 'text-[#4338CA] dark:text-indigo-300'
                          : 'text-[#64748B] dark:text-slate-400'
                          }`}
                      >
                        {desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
