import type {
  MapAnalyticsSummary,
  MapElectionItem,
  MapPartyBreakdownItem,
} from '@/redux/actions/mapGis';
import { Search } from 'lucide-react';
import React, { useState } from 'react';
import { FormInput } from '@/components/common/FormInput';
import type { GeoLevel, PollingBoothRecord } from '../../types/electionGis.types';

export interface BoothFeatureItem {
  id: string;
  name: string;
  codeOrNumber?: string | null;
  locationBuilding?: string | null;
  totalVoters?: number;
  votedCount?: number;
  turnoutPercentage?: number;
  leadingParty?: string;
  leadingPartyColor?: string;
}

interface AnalyticsPanelProps {
  hasResults: boolean;
  loading?: boolean;
  election: MapElectionItem | null;
  level: GeoLevel;
  selectedState: string | null;
  selectedPc: string | null;
  selectedAc: string | null;
  selectedBooth: PollingBoothRecord | null;
  summary: MapAnalyticsSummary | null;
  partyBreakdown: MapPartyBreakdownItem[];
  features?: BoothFeatureItem[];
  onSelectBooth?: (booth: PollingBoothRecord) => void;
  onDrillDown: () => void;
  onViewBooths: () => void;
  className?: string;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  hasResults,
  loading = false,
  election,
  level,
  selectedState,
  selectedPc,
  selectedAc,
  selectedBooth,
  summary,
  partyBreakdown,
  features = [],
  onSelectBooth,
  onDrillDown,
  onViewBooths,
  className = '',
}) => {
  const [boothQuery, setBoothQuery] = useState('');
  const [boothSort, setBoothSort] = useState<'number' | 'turnout'>('number');
  const [panelTab, setPanelTab] = useState<'overview' | 'booths'>('overview');
  const areaBadge =
    summary?.areaBadge ||
    (level === 'booth'
      ? 'Polling Booth'
      : level === 'ac'
        ? 'Assembly Constituency'
        : level === 'pc'
          ? 'Parliamentary Constituency'
          : level === 'state'
            ? 'State Summary'
            : 'All India');

  const areaTitle = selectedBooth
    ? selectedBooth.boothName
    : selectedAc || selectedPc || selectedState || summary?.areaTitle || 'Republic of India';

  const areaSubtitle = !hasResults
    ? `${(summary?.totalVoters || 0).toLocaleString('en-IN')} registered voters · Select an election`
    : `${election?.name || 'Election'} · ${(summary?.totalVoters || 0).toLocaleString('en-IN')} voters`;

  const leadingParty = summary?.leadingParty || null;
  const turnoutPct = summary?.turnoutPercentage || 0;
  const marginPct = summary?.marginPercentage || 0;

  return (
    <aside
      aria-label="Area summary"
      className={`w-[356px] flex-none bg-white dark:bg-slate-900 border-l border-[#E3E8F0] dark:border-slate-800 overflow-y-auto min-h-0 select-none ${className}`}
    >
      <div className="p-[22px] pb-7 flex flex-col gap-[18px]">
        {/* 1. Area Badge & Title */}
        <div>
          <span className="inline-flex px-2.5 py-1 rounded-full bg-[#EEF1F6] dark:bg-slate-800 text-[#334155] dark:text-slate-300 text-xs font-semibold">
            {areaBadge}
          </span>
          <h2 className="mt-2 text-2xl leading-[30px] font-extrabold text-[#0F172A] dark:text-white tracking-[-0.02em]">
            {areaTitle}
          </h2>
          <p className="mt-0.5 text-sm text-[#475569] dark:text-slate-400">
            {areaSubtitle}
          </p>

          {/* Switch between Overview & Booth-wise Turnout when Polling Booths level is active */}
          {level === 'booth' && features.length > 0 && (
            <div className="mt-3 grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPanelTab('overview')}
                className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                  panelTab === 'overview'
                    ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('booths')}
                className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                  panelTab === 'booths'
                    ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Booth-wise ({features.length})
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-24 rounded-[18px] bg-slate-100 dark:bg-slate-800" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="h-40 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (hasResults || partyBreakdown.length > 0) ? (
          <>
            {!(level === 'booth' && features.length > 0 && panelTab === 'booths') && (
              <>
            {/* 2. Leading Party Leaning Card */}
            {leadingParty ? (
              <div className="p-4 px-[18px] rounded-[18px] bg-[#FFF7ED] dark:bg-orange-950/25 border border-[#FED7AA] dark:border-orange-800/50">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-[52px] h-[52px] rounded-full text-white flex items-center justify-center text-sm font-extrabold shrink-0 shadow-xs"
                    style={{ backgroundColor: leadingParty.color }}
                  >
                    {leadingParty.abbreviation.slice(0, 4)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#9A3412] dark:text-orange-300">
                      Leading party leaning
                    </div>
                    <div className="tabular-nums text-[20px] leading-6 font-extrabold text-[#0F172A] dark:text-white truncate">
                      {leadingParty.sharePercentage.toFixed(1)}%{' '}
                      <span className="text-xs font-semibold text-[#475569] dark:text-slate-400">
                        ({leadingParty.voterCount.toLocaleString('en-IN')})
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-[17px] text-[#7C2D12] dark:text-orange-200/90">
                  {leadingParty.name} leads among {(summary?.totalPartyTagged || 0).toLocaleString('en-IN')} party-tagged {(summary?.totalPartyTagged || 0) === 1 ? 'voter' : 'voters'} in this view.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-[18px] bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E3E8F0] dark:border-slate-700 text-xs text-[#475569] dark:text-slate-400">
                No party-leaning tags recorded for voters in this scope yet.
              </div>
            )}

            {/* 3. 2-Column KPI Grid */}
            {hasResults ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 px-3.5 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-400">Voter turnout</div>
                  <div className="tabular-nums text-[22px] leading-7 font-extrabold text-[#047857] dark:text-emerald-400 mt-0.5">
                    {turnoutPct.toFixed(1)}%
                  </div>
                  <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-[#E8ECF3] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#10B981] rounded-full"
                      style={{ width: `${Math.min(100, turnoutPct)}%` }}
                    />
                  </div>
                </div>

                <div className="p-3 px-3.5 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-400">Votes polled</div>
                  <div className="tabular-nums text-[20px] leading-7 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                    {(summary?.totalVoted || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="mt-1 text-[11px] text-[#475569] dark:text-slate-400">
                    Lead margin: {marginPct.toFixed(1)}%
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 px-3.5 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-400">Party-tagged</div>
                  <div className="tabular-nums text-[20px] leading-7 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                    {(summary?.totalPartyTagged || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="mt-1 text-[11px] text-[#475569] dark:text-slate-400">
                    Of {(summary?.totalVoters || 0).toLocaleString('en-IN')} voters
                  </div>
                </div>

                <div className="p-3 px-3.5 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-400">Lead margin</div>
                  <div className="tabular-nums text-[20px] leading-7 font-extrabold text-[#4338CA] dark:text-indigo-400 mt-0.5">
                    {marginPct.toFixed(1)}%
                  </div>
                  <div className="mt-1 text-[11px] text-[#475569] dark:text-slate-400">
                    Gap between top 2
                  </div>
                </div>
              </div>
            )}

            {/* 4. Party Leaning Breakdown */}
            <div>
              <div className="flex justify-between items-baseline mb-3">
                <h3 className="text-[15px] font-bold text-[#0F172A] dark:text-white">
                  Party leaning breakdown
                </h3>
                <span className="text-xs text-[#475569] dark:text-slate-400">
                  50% line
                </span>
              </div>

              {partyBreakdown.length === 0 ? (
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  No party leaning data available for this selection.
                </p>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {partyBreakdown.slice(0, 6).map((p) => (
                    <div key={p.partyId}>
                      <div className="flex justify-between items-center text-sm mb-1.5 gap-2">
                        <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate">{p.abbreviation}</span>
                        </span>
                        <span className="tabular-nums font-bold text-[#0F172A] dark:text-white shrink-0">
                          {p.voterCount.toLocaleString('en-IN')} ({p.sharePercentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div aria-hidden="true" className="relative h-2 rounded-full bg-[#EEF1F6] dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, p.sharePercentage)}%`,
                            backgroundColor: p.color,
                          }}
                        />
                        <span className="absolute left-[50%] -top-[3px] w-0.5 h-3.5 bg-[#334155] dark:bg-slate-400 rounded-sm" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(level === 'pc' || level === 'ac') && (
              <div className="flex gap-2.5">
                {level === 'pc' && (
                  <button
                    type="button"
                    onClick={onDrillDown}
                    className="flex-1 min-h-[40px] rounded-[10px] bg-[#4338CA] hover:bg-[#3730A3] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    View Assembly Segments
                  </button>
                )}
                <button
                  type="button"
                  onClick={onViewBooths}
                  className="flex-1 min-h-[40px] rounded-[10px] bg-[#E0E7FF] hover:bg-[#C7D2FE] text-[#3730A3] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  View Polling Booths
                </button>
              </div>
            )}
              </>
            )}

            {/* 5. Booth-wise Turnout & Leaning List (shown when Booth-wise tab is active) */}
            {level === 'booth' && features.length > 0 && panelTab === 'booths' && (
              <div className="pt-3 border-t border-[#E3E8F0] dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-[#0F172A] dark:text-white">
                    Booths ({features.length})
                  </h3>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setBoothSort('number')}
                      className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${boothSort === 'number'
                          ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                        }`}
                    >
                      Booth #
                    </button>
                    {hasResults && (
                      <button
                        type="button"
                        onClick={() => setBoothSort('turnout')}
                        className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${boothSort === 'turnout'
                            ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                          }`}
                      >
                        Turnout ↓
                      </button>
                    )}
                  </div>
                </div>

                {features.length > 6 && (
                  <FormInput
                    type="text"
                    placeholder="Search booth no. or name..."
                    value={boothQuery}
                    onChange={(e) => setBoothQuery(e.target.value)}
                    icon={<Search className="w-3.5 h-3.5 text-slate-400" />}
                  />
                )}

                <div className="rounded-2xl border border-[#E3E8F0] dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                  <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                    {features
                      .filter((b) => {
                        const q = boothQuery.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          String(b.name || '').toLowerCase().includes(q) ||
                          String(b.codeOrNumber || '').toLowerCase().includes(q)
                        );
                      })
                      .sort((a, b) => {
                        if (boothSort === 'turnout') {
                          return Number(b.turnoutPercentage || 0) - Number(a.turnoutPercentage || 0);
                        }
                        return Number(a.codeOrNumber || 0) - Number(b.codeOrNumber || 0);
                      })
                      .slice(0, 600)
                      .map((b) => {
                        const tv = Number(b.totalVoters || 0);
                        const vc = Number(b.votedCount || 0);
                        const pct = Number(b.turnoutPercentage || 0);
                        const isSelected = selectedBooth?.id === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() =>
                              onSelectBooth?.({
                                id: b.id,
                                boothNumber: Number(b.codeOrNumber) || 0,
                                boothName: b.name,
                                buildingName: b.locationBuilding || '',
                                lat: 0,
                                lng: 0,
                                acCode: 0,
                                acName: selectedAc || '',
                                pcName: selectedPc || '',
                                stateName: selectedState || '',
                                totalVoters: tv,
                                maleVoters: 0,
                                femaleVoters: 0,
                                turnoutPercentage: pct,
                                winningParty: b.leadingParty || '',
                                winningCandidate: '',
                                marginPercentage: 0,
                              })
                            }
                            className={`w-full text-left px-3 py-2 transition-colors cursor-pointer ${isSelected
                                ? 'bg-indigo-50/90 dark:bg-indigo-950/40'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-8 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                                  #{b.codeOrNumber || '—'}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                                    {b.name}
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {b.leadingParty && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                        <span
                                          className="w-2 h-2 rounded-full shrink-0"
                                          style={{ backgroundColor: b.leadingPartyColor || '#64748B' }}
                                        />
                                        {b.leadingParty}
                                      </span>
                                    )}
                                    <span className="text-[10px] font-mono text-slate-400">
                                      {hasResults
                                        ? `${vc.toLocaleString('en-IN')}/${tv.toLocaleString('en-IN')}`
                                        : `${tv.toLocaleString('en-IN')} voters`}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                {hasResults ? (
                                  <span className="text-xs font-mono font-extrabold text-[#047857] dark:text-emerald-400">
                                    {pct.toFixed(1)}%
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-mono text-slate-400">
                                    —
                                  </span>
                                )}
                              </div>
                            </div>

                            {hasResults && (
                              <div className="mt-1.5 h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full"
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            <p className="p-3 px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 text-[13px] leading-[19px] text-[#475569] dark:text-slate-400">
              Click a state or constituency on the map to view its live turnout and party-leaning breakdown.
            </p>
          </>
        ) : (
          <>
            {/* Empty / No Election State */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">States &amp; UTs</div>
                <div className="tabular-nums text-[26px] leading-8 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                  {(summary?.totalStates || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">Parliamentary (PC)</div>
                <div className="tabular-nums text-[26px] leading-8 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                  {(summary?.totalPcs || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">Assembly (AC)</div>
                <div className="tabular-nums text-[26px] leading-8 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                  {(summary?.totalAcs || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">Polling booths</div>
                <div className="tabular-nums text-[26px] leading-8 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                  {(summary?.totalBooths || 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="p-[18px] rounded-[18px] bg-[#F5F7FF] dark:bg-indigo-950/30 border border-[#C7D2FE] dark:border-indigo-800/60">
              <h3 className="text-base font-bold text-[#1E1B4B] dark:text-indigo-200">
                No active election selected
              </h3>
              <p className="mt-1 text-[13px] leading-[19px] text-[#475569] dark:text-slate-400">
                Create or activate an election in Elections Master to view live turnout, polling booth progress, and constituency analytics here.
              </p>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};

export default AnalyticsPanel;
