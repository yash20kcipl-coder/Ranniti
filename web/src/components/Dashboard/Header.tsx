import React from 'react';
import { FormInput } from '@/components/common/FormInput';
import type { GeoLevel } from '../../types/electionGis.types';
import { ChevronRight, MapPin, Landmark, RefreshCw } from 'lucide-react';
import type { MapElectionItem, MapAnalyticsSummary } from '@/redux/actions/mapGis';

interface HeaderProps {
  level: GeoLevel;
  selectedState: string | null;
  selectedPc: string | null;
  selectedAc: string | null;
  selectedBooth: string | null;
  elections: MapElectionItem[];
  selectedElectionId: string;
  loadingElections?: boolean;
  loadingAnalytics?: boolean;
  summary?: MapAnalyticsSummary | null;
  onElectionChange: (electionId: string) => void;
  onNavigateLevel: (targetLevel: GeoLevel) => void;
  onRefresh?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  level,
  selectedState,
  selectedPc,
  selectedAc,
  selectedBooth,
  elections,
  selectedElectionId,
  loadingElections = false,
  loadingAnalytics = false,
  summary = null,
  onElectionChange,
  onNavigateLevel,
  onRefresh,
}) => {
  const subtitle = summary
    ? `${summary.totalStates.toLocaleString('en-IN')} States · ${summary.totalPcs.toLocaleString('en-IN')} Parliamentary · ${summary.totalAcs.toLocaleString('en-IN')} Assembly constituencies`
    : 'Explore boundaries & constituency analytics';

  return (
    <header className="flex items-center gap-5 h-[68px] px-5 bg-white dark:bg-slate-900 border-b border-[#E3E8F0] dark:border-slate-800 flex-none select-none">
      {/* Left: Brand Icon + Title + Subtitle */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-[42px] h-[42px] rounded-xl bg-[#4338CA] flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(67,56,202,0.28)]">
          <Landmark aria-hidden="true" className="w-[22px] h-[22px] text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[17px] leading-[22px] font-extrabold text-[#0F172A] dark:text-white tracking-[-0.01em] whitespace-nowrap">
            Indian Election GIS &amp; Analytics
          </h1>
          <p className="text-xs leading-4 text-[#475569] dark:text-slate-400 whitespace-nowrap truncate">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Interactive Drill-Down Breadcrumbs (shown when drilled in) */}
      {selectedState && (
        <nav aria-label="Location breadcrumb" className="hidden xl:flex items-center gap-1.5 text-xs text-[#334155] dark:text-slate-300 min-w-0 pl-3 border-l border-[#E3E8F0] dark:border-slate-800">
          <button
            type="button"
            onClick={() => onNavigateLevel('india')}
            className="font-semibold text-[#475569] dark:text-slate-400 hover:text-[#4338CA] transition-colors cursor-pointer shrink-0"
          >
            India
          </button>
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <button
            type="button"
            onClick={() => onNavigateLevel('state')}
            className={`font-semibold hover:text-[#4338CA] transition-colors cursor-pointer truncate ${level === 'state' ? 'text-[#4338CA]' : 'text-[#475569] dark:text-slate-400'
              }`}
          >
            {selectedState}
          </button>
          {selectedPc && (
            <>
              <ChevronRight size={13} className="text-slate-400 shrink-0" />
              <button
                type="button"
                onClick={() => onNavigateLevel('pc')}
                className={`font-semibold hover:text-[#4338CA] transition-colors cursor-pointer truncate ${level === 'pc' ? 'text-[#4338CA]' : 'text-[#475569] dark:text-slate-400'
                  }`}
              >
                PC: {selectedPc}
              </button>
            </>
          )}
          {selectedAc && (
            <>
              <ChevronRight size={13} className="text-slate-400 shrink-0" />
              <button
                type="button"
                onClick={() => onNavigateLevel('ac')}
                className={`font-semibold hover:text-[#4338CA] transition-colors cursor-pointer truncate ${level === 'ac' ? 'text-[#4338CA]' : 'text-[#475569] dark:text-slate-400'
                  }`}
              >
                AC: {selectedAc}
              </button>
            </>
          )}
          {selectedBooth && (
            <>
              <ChevronRight size={13} className="text-slate-400 shrink-0" />
              <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 truncate">
                <MapPin size={11} />
                <span>{selectedBooth}</span>
              </span>
            </>
          )}
        </nav>
      )}

      <div className="flex-1" />

      {/* Right: Real Elections Selector + Refresh */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-[280px] sm:w-[280px]">
          <FormInput
            name="gis-election-select"
            type="select"
            size="md"
            disabled={loadingElections || elections.length === 0}
            value={selectedElectionId}
            placeholder={loadingElections ? 'Loading elections...' : elections.length === 0 ? 'No election added yet' : 'No election selected'}
            onChange={(e) => onElectionChange(String(e.target.value || ''))}
            options={
              loadingElections
                ? [{ label: 'Loading elections...', value: '' }]
                : elections.length === 0
                  ? [{ label: 'No election added yet', value: '' }]
                  : [
                    { label: 'No election selected', value: '' },
                    ...elections.map((el) => ({
                      label: `${el.name} (${el.electionType})`,
                      value: el.id,
                    })),
                  ]
            }
          />
        </div>

        {onRefresh && (
          <button
            type="button"
            aria-label="Refresh"
            onClick={onRefresh}
            disabled={loadingElections || loadingAnalytics}
            className="w-[36px] h-[36px] rounded-md border-[0.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F1F5F9] dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
          >
            <RefreshCw
              aria-hidden="true"
              className={`w-3 h-3 text-[#334155] dark:text-slate-300 ${loadingElections || loadingAnalytics ? 'animate-spin' : ''
                }`}
            />
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
