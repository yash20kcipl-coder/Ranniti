import React from 'react';
import type {
  MapAnalyticsSummary,
  MapElectionItem,
  MapPartyBreakdownItem,
} from '@/redux/actions/mapGis';
import type { GeoLevel, PollingBoothRecord } from '../../types/electionGis.types';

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
  onDrillDown,
  onViewBooths,
  className = '',
}) => {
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
        ) : hasResults ? (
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
                    <div className="tabular-nums text-[24px] leading-[28px] font-extrabold text-[#0F172A] dark:text-white truncate">
                      {leadingParty.sharePercentage.toFixed(1)}%{' '}
                      <span className="text-sm font-semibold text-[#475569] dark:text-slate-400">
                        ({leadingParty.voterCount.toLocaleString('en-IN')})
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[13px] leading-[19px] text-[#7C2D12] dark:text-orange-200/90">
                  {leadingParty.name} leads among {(summary?.totalPartyTagged || 0).toLocaleString('en-IN')} party-tagged voters in this view.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-[18px] bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E3E8F0] dark:border-slate-700 text-xs text-[#475569] dark:text-slate-400">
                No party-leaning tags recorded for voters in this scope yet.
              </div>
            )}

            {/* 3. 2-Column KPI Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">Voter turnout</div>
                <div className="tabular-nums text-[26px] leading-8 font-extrabold text-[#047857] dark:text-emerald-400 mt-0.5">
                  {turnoutPct.toFixed(1)}%
                </div>
                <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-[#E8ECF3] dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#10B981] rounded-full"
                    style={{ width: `${Math.min(100, turnoutPct)}%` }}
                  />
                </div>
              </div>

              <div className="p-3.5 px-4 rounded-2xl border border-[#E3E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">Votes polled</div>
                <div className="tabular-nums text-[22px] leading-8 font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                  {(summary?.totalVoted || 0).toLocaleString('en-IN')}
                </div>
                <div className="mt-1.5 text-xs text-[#475569] dark:text-slate-400">
                  Lead margin: {marginPct.toFixed(1)}%
                </div>
              </div>
            </div>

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
