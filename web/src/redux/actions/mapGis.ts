import api from '@/services/api';
import { errorHandler } from '../apiUtils';
import type { AppDispatch } from '../store';

export interface MapElectionItem {
  id: string;
  name: string;
  electionCode: string | null;
  electionType: string;
  electionDate: string;
  countingDate: string | null;
  stateId: string | null;
  pcId: string | null;
  acId: string | null;
  isActive: boolean;
  isDefault: boolean;
  status: string;
}

export interface MapPartyBreakdownItem {
  partyId: string;
  name: string;
  abbreviation: string;
  color: string;
  voterCount: number;
  sharePercentage: number;
}

export interface MapAnalyticsSummary {
  areaBadge: string;
  areaTitle: string;
  totalVoters: number;
  totalVoted: number;
  turnoutPercentage: number;
  marginPercentage: number;
  maleVoted: number;
  femaleVoted: number;
  otherVoted: number;
  totalStates: number;
  totalPcs: number;
  totalAcs: number;
  totalBooths: number;
  totalPartyTagged: number;
  leadingParty: MapPartyBreakdownItem | null;
}

export interface ConstituencyMetricItem {
  totalVoters: number;
  votedCount: number;
  turnoutPct: number;
  winningParty: string;
  voteSharePct: number;
  marginPct: number;
}

export interface MapAnalyticsResponse {
  hasResults: boolean;
  election: MapElectionItem | null;
  summary: MapAnalyticsSummary;
  partyBreakdown: MapPartyBreakdownItem[];
  features: any[];
  savedConstituencies?: {
    pcNames: string[];
    acNames: string[];
    acKeys?: string[];
  };
  pcMetrics?: Record<string, ConstituencyMetricItem>;
  acMetrics?: Record<string, ConstituencyMetricItem>;
  parties?: Array<{ name: string; abbreviation: string; color: string }>;
}

export const fetchMapElectionsAction = (isSuperAdmin: boolean = false) => {
  return async (dispatch: AppDispatch): Promise<MapElectionItem[]> => {
    try {
      const endpoint = isSuperAdmin ? '/super-admin/map/elections' : '/tenant/map/elections';
      const res = await api.get(endpoint);
      return res.data?.data || [];
    } catch (err) {
      dispatch(errorHandler(err));
      return [];
    }
  };
};

export const fetchMapAnalyticsAction = (
  params: {
    electionId?: string;
    level?: string;
    stateName?: string;
    pcName?: string;
    acName?: string;
    boothId?: string;
    metric?: string;
  },
  isSuperAdmin: boolean = false
) => {
  return async (dispatch: AppDispatch): Promise<MapAnalyticsResponse | null> => {
    try {
      const endpoint = isSuperAdmin ? '/super-admin/map/analytics' : '/tenant/map/analytics';
      const res = await api.get(endpoint, { params });
      return res.data?.data || null;
    } catch (err) {
      dispatch(errorHandler(err));
      return null;
    }
  };
};

export const searchMapEntitiesAction = (q: string, isSuperAdmin: boolean = false) => {
  return async (dispatch: AppDispatch): Promise<any[]> => {
    try {
      const endpoint = isSuperAdmin ? '/super-admin/map/search' : '/tenant/map/search';
      const res = await api.get(endpoint, { params: { q } });
      return res.data?.data || [];
    } catch (err) {
      dispatch(errorHandler(err));
      return [];
    }
  };
};
