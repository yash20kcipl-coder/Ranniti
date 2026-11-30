import {
  fetchMapElectionsAction,
  fetchMapAnalyticsAction,
  type MapElectionItem,
  type MapAnalyticsResponse,
} from '@/redux/actions/mapGis';
import { Header } from './Header';
import toast from 'react-hot-toast';
import type {
  GeoLevel,
  HeatmapMetric,
  PollingBoothRecord,
} from '../../types/electionGis.types';
import { IndiaMap } from '../Map/IndiaMap';
import { AnalyticsPanel } from './AnalyticsPanel';
import pcRawData from '../maps/india_pc_simplified.json';
import React, { useState, useMemo, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useDebouncedEffect } from '@/hooks/useDebouncedEffect';
import { Sidebar, type ConstituencySearchItem } from './Sidebar';
import { geoDataService, type StateMetadata } from '../../services/geoDataService';

const EMPTY_STRINGS: string[] = [];

export const ElectionDashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.user.myprofile || state.user.user);
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'super_admin';

  const [level, setLevel] = useState<GeoLevel>('india');
  const [loadingElections, setLoadingElections] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [selectedPc, setSelectedPc] = useState<string | null>(null);
  const [selectedAc, setSelectedAc] = useState<string | null>(null);
  const [elections, setElections] = useState<MapElectionItem[]>([]);
  const [metric, setMetric] = useState<HeatmapMetric>('winning_party');
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedElectionId, setSelectedElectionId] = useState<string>('');
  const [analytics, setAnalytics] = useState<MapAnalyticsResponse | null>(null);
  const [selectedBooth, setSelectedBooth] = useState<PollingBoothRecord | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const hasResults = Boolean(selectedElectionId && analytics?.hasResults);

  useDebouncedEffect(() => {
    setLoadingElections(true);
    dispatch(fetchMapElectionsAction(isSuperAdmin))
      .then((list) => {
        setElections(list);
        const def = list.find((e) => e.isDefault) || list.find((e) => e.isActive) || list[0];
        if (def) {
          setSelectedElectionId(def.id);
        }
      })
      .finally(() => setLoadingElections(false));
  }, 100, [dispatch, isSuperAdmin, refreshTick]);

  useDebouncedEffect(() => {
    setLoadingAnalytics(true);
    dispatch(
      fetchMapAnalyticsAction(
        {
          electionId: selectedElectionId || undefined,
          level,
          stateName: selectedState || undefined,
          pcName: selectedPc || undefined,
          acName: selectedAc || undefined,
          boothId: selectedBooth?.id || undefined,
          metric,
        },
        isSuperAdmin
      )
    )
      .then((data) => {
        if (data) setAnalytics(data);
      })
      .finally(() => setLoadingAnalytics(false));
  }, 200, [dispatch, isSuperAdmin, selectedElectionId, level, selectedState, selectedPc, selectedAc, selectedBooth?.id, metric, refreshTick]);

  // States & Constituencies extracted from PC boundaries
  const states: StateMetadata[] = useMemo(() => {
    return geoDataService.getStatesFromPcData(pcRawData);
  }, []);

  const constituencies: ConstituencySearchItem[] = useMemo(() => {
    const features = (pcRawData as any)?.features || [];
    const seen = new Set<string>();
    const list: ConstituencySearchItem[] = [];
    for (const f of features) {
      const p = f?.properties || {};
      const name = String(p.pc_name || p.PC_NAME || '').trim();
      const stateName = String(p.st_name || p.ST_NAME || '').trim();
      const pcNumber = Number(p.pc_no || p.PC_NO || 0) || undefined;
      if (!name || !stateName) continue;
      const key = `${stateName}::${name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ name, stateName, pcNumber });
    }
    return list;
  }, []);

  // Handle Level Navigation from Breadcrumbs or Sidebar
  const handleNavigateLevel = useCallback((targetLevel: GeoLevel) => {
    setLevel(targetLevel);
    if (targetLevel === 'india') {
      setSelectedState(null);
      setSelectedPc(null);
      setSelectedAc(null);
      setSelectedBooth(null);
    } else if (targetLevel === 'state') {
      setSelectedPc(null);
      setSelectedAc(null);
      setSelectedBooth(null);
    } else if (targetLevel === 'pc') {
      setSelectedAc(null);
      setSelectedBooth(null);
    } else if (targetLevel === 'ac') {
      setSelectedBooth(null);
    }
  }, []);

  // State selection handler
  const handleSelectState = useCallback(
    (stateName: string) => {
      if (!stateName) {
        handleNavigateLevel('india');
        return;
      }
      setSelectedState(stateName);
      setLevel('state');
      setSelectedPc(null);
      setSelectedAc(null);
      setSelectedBooth(null);
      toast.success(`Zoomed into ${stateName}`);
    },
    [handleNavigateLevel]
  );

  // PC selection handler
  const handleSelectPc = useCallback((pcName: string, stateName: string, pcNumber?: number) => {
    setSelectedPc(pcName);
    setSelectedState(stateName);
    setLevel('pc');
    setSelectedAc(null);
    setSelectedBooth(null);

    const officialAcs = geoDataService.getOfficialAcsForPc(stateName, pcName, pcNumber);
    toast.success(`Selected PC: ${pcName} (${officialAcs.length} Assembly Segments)`);
  }, []);

  // AC selection handler
  const handleSelectAc = useCallback((acName: string, acNumber: number, pcName: string, stateName: string) => {
    setSelectedAc(acName);
    if (pcName) setSelectedPc(pcName);
    if (stateName) setSelectedState(stateName);
    setLevel('ac');
    setSelectedBooth(null);
    toast.success(`Selected AC: ${acName} (#${acNumber})`);
  }, []);

  // Booth selection handler
  const handleSelectBooth = useCallback((booth: PollingBoothRecord) => {
    setSelectedBooth(booth);
    setLevel('booth');
    toast.success(`Selected Booth: #${booth.boothNumber}`);
  }, []);

  // Search Jump handler
  const handleSearchSelect = useCallback(
    (type: 'pc' | 'ac', name: string, stateName: string) => {
      if (type === 'pc') {
        handleSelectPc(name, stateName);
      } else {
        handleSelectAc(name, 1, '', stateName);
      }
    },
    [handleSelectPc, handleSelectAc]
  );

  return (
    <div className="flex flex-col w-full h-full bg-[#F1F4F9] dark:bg-slate-950 overflow-hidden">
      {/* 1. Top Bar */}
      <Header
        level={level}
        selectedState={selectedState}
        selectedPc={selectedPc}
        selectedAc={selectedAc}
        selectedBooth={selectedBooth ? selectedBooth.boothName : null}
        elections={elections}
        selectedElectionId={selectedElectionId}
        loadingElections={loadingElections}
        loadingAnalytics={loadingAnalytics}
        summary={analytics?.summary || null}
        onElectionChange={setSelectedElectionId}
        onNavigateLevel={handleNavigateLevel}
        onRefresh={() => setRefreshTick((t) => t + 1)}
      />

      {/* 2. Main Work Area: Left Controls + Full-bleed Map + Right Summary */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Left Panel */}
        <Sidebar
          hasResults={hasResults}
          level={level}
          metric={metric}
          states={states}
          constituencies={constituencies}
          selectedState={selectedState}
          summary={analytics?.summary || null}
          onSelectLevel={handleNavigateLevel}
          onSelectMetric={setMetric}
          onSelectState={handleSelectState}
          onSearchSelect={handleSearchSelect}
        />

        {/* Center Interactive Vector Map */}
        <main aria-label="Map" className="flex-1 min-w-0 h-full relative bg-[#E8F0FB] overflow-hidden">
          <IndiaMap
            level={level}
            selectedState={selectedState}
            selectedPc={selectedPc}
            selectedAc={selectedAc}
            selectedBooth={selectedBooth ? selectedBooth.id : null}
            metric={metric}
            onSelectState={handleSelectState}
            onSelectPc={handleSelectPc}
            onSelectAc={handleSelectAc}
            onSelectBooth={handleSelectBooth}
            showNeighboringCountries={false}
            showLayerToggles={false}
            showLegend={hasResults}
            hasResults={hasResults}
            savedPcNames={analytics?.savedConstituencies?.pcNames || EMPTY_STRINGS}
            savedAcNames={analytics?.savedConstituencies?.acNames || EMPTY_STRINGS}
            electionStatus={analytics?.election?.status || null}
            analyticsSummary={analytics?.summary || null}
            onNavigateUp={() => {
              if (level === 'booth') handleNavigateLevel('ac');
              else if (level === 'ac') handleNavigateLevel('pc');
              else if (level === 'pc') handleNavigateLevel('state');
              else if (level === 'state') handleNavigateLevel('india');
            }}
            className="w-full h-full rounded-none border-0"
          />

          {/* Neutral Boundaries Legend when no election is selected */}
          {!hasResults && !loadingElections && (
            <div className="absolute right-4 bottom-4 z-20 max-w-[340px] p-3.5 px-4 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_2px_12px_rgba(15,23,42,0.14)] border border-[#E3E8F0] dark:border-slate-800">
              <div className="flex justify-between items-baseline gap-4">
                <span className="text-[13px] font-bold text-[#0F172A] dark:text-white">
                  Boundaries only
                </span>
                <span className="text-[11px] text-[#475569] dark:text-slate-400">
                  No election selected
                </span>
              </div>
              <div className="flex flex-col gap-1.5 mt-2.5 text-[12px] text-[#334155] dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="w-3.5 h-3.5 rounded bg-[#6366F1] border border-indigo-700/30" />
                  <span>Saved in database</span>
                </div>
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="w-3.5 h-3.5 rounded bg-[#E2E8F0] border border-slate-300" />
                  <span>Other constituencies</span>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Panel */}
        <AnalyticsPanel
          hasResults={hasResults}
          loading={loadingAnalytics}
          election={analytics?.election || null}
          level={level}
          selectedState={selectedState}
          selectedPc={selectedPc}
          selectedAc={selectedAc}
          selectedBooth={selectedBooth}
          summary={analytics?.summary || null}
          partyBreakdown={analytics?.partyBreakdown || []}
          onDrillDown={() => {
            if (level === 'pc') setLevel('ac');
          }}
          onViewBooths={() => {
            setLevel('booth');
          }}
        />
      </div>
    </div>
  );
};

export default ElectionDashboard;
