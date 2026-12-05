export interface VolunteerRecord {
  id: string;
  name: string;
  email: string;
  role: 'pc_leader' | 'ac_leader' | 'sub_leader' | 'supporter';
  roleName?: string;
  mobile?: string;
  avatar?: File | string | null;
  status: 'active' | 'inactive' | 'suspended';
  tenantDbName?: string;
  parentLeaderId?: string | null;
  parentLeaderName?: string | null;
  assignedAcId?: string | null;
  assignedBoothIds?: string[];
  assignedBoothCount?: number;
  voterId?: string | null;
  epicNo?: string | null;
  hasMobileAccess?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface VolunteerBoothCoverage {
  totalCadre: number;
  pcLeadersCount: number;
  acLeadersCount: number;
  subLeadersCount: number;
  supportersCount: number;
  mobileAppEnabledCount?: number;
  noAppAccessCount?: number;
  totalBooths: number;
  coveredBooths: number;
  coveragePercentage: number;
  supporterCoveredBooths?: number;
  wardCoveredBooths?: number;
  supporterCoveragePercentage?: number;
  wardCoveragePercentage?: number;
}

export interface VolunteerKpiStats {
  totalContactsSynced: number;
  totalCallsInitiated: number;
  totalWhatsAppSent: number;
  totalSmsSent: number;
  totalVoterTouches: number;
  activeVolunteersCount: number;
  totalVolunteersCount: number;
  mobileAppEnabledCount?: number;
  noAppAccessCount?: number;
}

export interface VolunteerRoleBreakdownItem {
  role: string;
  roleName: string;
  volunteerCount: number;
  contactsSynced: number;
  callsInitiated: number;
  whatsAppSent: number;
  totalTouches: number;
}

export interface VolunteerLeaderboardItem {
  id: string;
  name: string;
  mobile: string;
  avatar: string | null;
  role: string;
  roleName: string;
  voterId?: string | null;
  epicNo?: string | null;
  hasMobileAccess?: boolean;
  assignedBoothsCount: number;
  assignedVotersCount: number;
  uniqueVotersTouched: number;
  contactsSynced: number;
  callsCount: number;
  whatsAppCount: number;
  smsCount: number;
  totalTouches: number;
  engagementScore: number;
}

export interface VolunteerAnalyticsPayload {
  timeRange: '7d' | '30d' | 'all';
  kpis: VolunteerKpiStats;
  roleBreakdown: VolunteerRoleBreakdownItem[];
  leaderboard: VolunteerLeaderboardItem[];
}

export interface VolunteerState {
  volunteers: VolunteerRecord[];
  coverage: VolunteerBoothCoverage | null;
  loading: boolean;
  error: string | null;
  lastCreatedCredentials: {
    name: string;
    mobile: string;
    defaultPassword?: string;
  } | null;
  availableBooths: any[];
  boothsLoading: boolean;
  analytics: VolunteerAnalyticsPayload | null;
  analyticsLoading: boolean;
}

const initialState: VolunteerState = {
  volunteers: [],
  coverage: null,
  loading: false,
  error: null,
  lastCreatedCredentials: null,
  availableBooths: [],
  boothsLoading: false,
  analytics: null,
  analyticsLoading: false,
};

export const SET_VOLUNTEERS = 'SET_VOLUNTEERS';
export const SET_VOLUNTEER_COVERAGE = 'SET_VOLUNTEER_COVERAGE';
export const ADD_VOLUNTEER = 'ADD_VOLUNTEER';
export const UPDATE_VOLUNTEER = 'UPDATE_VOLUNTEER';
export const DELETE_VOLUNTEER = 'DELETE_VOLUNTEER';
export const SET_VOLUNTEER_LOADING = 'SET_VOLUNTEER_LOADING';
export const SET_LAST_CREATED_CREDENTIALS = 'SET_LAST_CREATED_CREDENTIALS';
export const CLEAR_LAST_CREATED_CREDENTIALS = 'CLEAR_LAST_CREATED_CREDENTIALS';
export const SET_VOLUNTEER_BOOTHS = 'SET_VOLUNTEER_BOOTHS';
export const SET_VOLUNTEER_BOOTHS_LOADING = 'SET_VOLUNTEER_BOOTHS_LOADING';
export const SET_VOLUNTEER_ANALYTICS = 'SET_VOLUNTEER_ANALYTICS';
export const SET_VOLUNTEER_ANALYTICS_LOADING = 'SET_VOLUNTEER_ANALYTICS_LOADING';

export default function volunteerReducer(state = initialState, action: any): VolunteerState {
  switch (action.type) {
    case SET_VOLUNTEERS:
      return {
        ...state,
        volunteers: action.payload,
        loading: false,
        error: null,
      };

    case SET_VOLUNTEER_COVERAGE:
      return {
        ...state,
        coverage: action.payload,
      };

    case ADD_VOLUNTEER:
      return {
        ...state,
        volunteers: [action.payload, ...state.volunteers],
        loading: false,
      };

    case UPDATE_VOLUNTEER:
      return {
        ...state,
        volunteers: state.volunteers.map((v) => (v.id === action.payload.id ? action.payload : v)),
        loading: false,
      };

    case DELETE_VOLUNTEER:
      return {
        ...state,
        volunteers: state.volunteers.filter((v) => v.id !== action.payload),
        loading: false,
      };

    case SET_VOLUNTEER_LOADING:
      return {
        ...state,
        loading: action.payload,
      };

    case SET_LAST_CREATED_CREDENTIALS:
      return {
        ...state,
        lastCreatedCredentials: action.payload,
      };

    case CLEAR_LAST_CREATED_CREDENTIALS:
      return {
        ...state,
        lastCreatedCredentials: null,
      };

    case SET_VOLUNTEER_BOOTHS:
      return {
        ...state,
        availableBooths: action.payload,
        boothsLoading: false,
      };

    case SET_VOLUNTEER_BOOTHS_LOADING:
      return {
        ...state,
        boothsLoading: action.payload,
      };

    case SET_VOLUNTEER_ANALYTICS:
      return {
        ...state,
        analytics: action.payload,
        analyticsLoading: false,
      };

    case SET_VOLUNTEER_ANALYTICS_LOADING:
      return {
        ...state,
        analyticsLoading: action.payload,
      };

    default:
      return state;
  }
}
