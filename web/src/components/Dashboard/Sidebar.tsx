import { Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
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

const MODE_OPTIONS: Array<{ key: HeatmapMetric; name: string; desc: string }> = [
  { key: 'winning_party', name: 'Winning party', desc: 'Colour by who won' },
  { key: 'vote_share', name: 'Party vote share', desc: 'Share of votes for each party' },
  { key: 'turnout', name: 'Voter turnout', desc: 'Low to high turnout' },
  { key: 'margin', name: 'Winning margin', desc: 'Close contests vs safe seats' },
  { key: 'total_votes', name: 'Total votes cast', desc: 'Number of votes polled' },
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
        count: summary ? `${summary.totalStates.toLocaleString('en-IN')} states` : 'States',
      },
      {
        key: 'pc',
        name: 'Parliamentary (PC)',
        count: summary ? `${summary.totalPcs.toLocaleString('en-IN')} seats` : 'PCs',
      },
      {
        key: 'ac',
        name: 'Assembly (AC)',
        count: summary ? `${summary.totalAcs.toLocaleString('en-IN')} seats` : 'ACs',
      },
      {
        key: 'booth',
        name: 'Polling booths',
        count: summary ? `${summary.totalBooths.toLocaleString('en-IN')} booths` : 'Points',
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
      className={`w-[316px] flex-none bg-white dark:bg-slate-900 border-r border-[#E3E8F0] dark:border-slate-800 flex flex-col min-h-0 select-none ${className}`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-5 pb-2 flex flex-col gap-[22px]">
        {/* 1. Find a constituency */}
        <div className="relative">
          <label
            htmlFor="gis-constituency-search"
            className="block mb-2 text-[13px] font-bold text-[#0F172A] dark:text-slate-100"
          >
            Find a constituency
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5 pointer-events-none"
            />
            <input
              id="gis-constituency-search"
              type="search"
              placeholder="Try Betul or Varanasi"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-[44px] pl-10 pr-8 border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white placeholder-[#64748B] text-sm font-medium focus:outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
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
          <div className="mb-2 text-[13px] font-bold text-[#0F172A] dark:text-slate-100">
            Map level
          </div>
          <div className="flex flex-col gap-0.5">
            {levelOptions.map((l) => {
              const isSelected = level === l.key;
              return (
                <button
                  key={l.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectLevel(l.key)}
                  className={`flex items-center gap-2.5 w-full min-h-[44px] px-3.5 rounded-xl cursor-pointer transition-colors ${isSelected
                      ? 'bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#3730A3] dark:text-indigo-200'
                      : 'bg-transparent text-[#0F172A] dark:text-slate-200 hover:bg-[#F5F7FF] dark:hover:bg-slate-800/60'
                    }`}
                >
                  <span className="flex-1 text-left text-sm font-semibold">{l.name}</span>
                  <span
                    className={`tabular-nums text-xs ${isSelected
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
          <label
            htmlFor="gis-state-select"
            className="block mb-2 text-[13px] font-bold text-[#0F172A] dark:text-slate-100"
          >
            State or UT
          </label>
          <select
            id="gis-state-select"
            value={selectedState || ''}
            onChange={(e) => onSelectState(e.target.value)}
            className="w-full h-[44px] px-3.5 border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white text-sm font-medium focus:outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20 cursor-pointer"
          >
            <option value="">
              {summary ? `All India (${summary.totalStates} states & UTs)` : 'All India'}
            </option>
            {states.map((st) => (
              <option key={st.name} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Colour the map by (shown only when an election is selected) */}
        {hasResults && (
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-[13px] font-bold text-[#0F172A] dark:text-slate-100">
                Colour the map by
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              {MODE_OPTIONS.map((m) => {
                const isSelected = metric === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectMetric(m.key)}
                    className={`flex items-center w-full min-h-[52px] px-3.5 py-1.5 rounded-xl text-left transition-colors ${isSelected
                        ? 'cursor-pointer bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#3730A3] dark:text-indigo-200'
                        : 'cursor-pointer text-[#0F172A] dark:text-slate-200 hover:bg-[#F5F7FF] dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{m.name}</span>
                      <span
                        className={`block text-xs ${isSelected
                            ? 'text-[#4338CA] dark:text-indigo-300'
                            : 'text-[#475569] dark:text-slate-400'
                          }`}
                      >
                        {m.desc}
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
