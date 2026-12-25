export const ADD_TEAM_MEMBER = "ADD_TEAM_MEMBER";
export const SET_TEAM_LOADING = "SET_TEAM_LOADING";
export const SET_TEAM_LOADING_MORE = "SET_TEAM_LOADING_MORE";
export const SET_TEAM_MEMBERS = "SET_TEAM_MEMBERS";
export const APPEND_TEAM_MEMBERS = "APPEND_TEAM_MEMBERS";
export const UPDATE_TEAM_MEMBER = "UPDATE_TEAM_MEMBER";
export const DELETE_TEAM_MEMBER = "DELETE_TEAM_MEMBER";
export const SET_CREATABLE_ROLES = "SET_CREATABLE_ROLES";
export const SET_TEAM_SUBMITTING = "SET_TEAM_SUBMITTING";
export const SET_CREATABLE_ROLES_LOADING = "SET_CREATABLE_ROLES_LOADING";


export interface AssignedBooth {
  id: string;
  boothNumber: number;
  name: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  roleName: string;
  mobile?: string;
  email?: string;
  avatar?: string;
  status: string;
  parentLeaderId?: string;
  parentLeaderName?: string;
  assignedAcId?: string;
  assignedAcName?: string;
  assignedBoothsCount?: number;
  assignedBooths?: AssignedBooth[];
  voterId?: string | null;
  epicNo?: string | null;
  hasMobileAccess?: boolean;
  accessibleTabs?: {
    mobileScreens?: string[];
    webTabs?: string[];
  };
  createdAt?: string;
  generatedDefaultPassword?: string;
}

export interface CreatableRole {
  roleKey: string;
  roleName: string;
  mobileScreens: string[];
  voterPermissions: {
    canViewVoter?: boolean;
    canEditContact?: boolean;
    canEditDemographics?: boolean;
    canEditInclination?: boolean;
    canEditVoterStatus?: boolean;
    canManageFamily?: boolean;
    canExportData?: boolean;
  };
  canCreateRoles: string[];
}

export interface TeamState {
  members: TeamMember[];
  creatableRoles: CreatableRole[];
  loading: boolean;
  loadingMore: boolean;
  loadingCreatableRoles: boolean;
  isSubmitting: boolean;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
  };
}

const initialState: TeamState = {
  members: [],
  loading: true,
  loadingMore: false,
  creatableRoles: [],
  isSubmitting: false,
  loadingCreatableRoles: false,
  pagination: {
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
    hasMore: false,
  },
};

const teamReducer = (state = initialState, action: any): TeamState => {
  switch (action.type) {
    case SET_TEAM_LOADING:
      return { ...state, loading: action.payload };
    case SET_TEAM_LOADING_MORE:
      return { ...state, loadingMore: action.payload };
    case SET_CREATABLE_ROLES_LOADING:
      return { ...state, loadingCreatableRoles: action.payload };
    case SET_TEAM_SUBMITTING:
      return { ...state, isSubmitting: action.payload };
    case SET_TEAM_MEMBERS: {
      const nextPagination = action.payload.pagination || state.pagination;
      const incoming: TeamMember[] = action.payload.members || [];
      return {
        ...state,
        members: incoming,
        pagination: {
          ...nextPagination,
          hasMore:
            nextPagination.hasMore !== undefined
              ? Boolean(nextPagination.hasMore)
              : Number(nextPagination.page || 1) < Number(nextPagination.totalPages || 1) &&
                incoming.length > 0,
        },
        loading: false,
        loadingMore: false,
      };
    }
    case APPEND_TEAM_MEMBERS: {
      const incoming: TeamMember[] = action.payload.members || [];
      const seen = new Set(state.members.map((m) => String(m.id)));
      const uniqueNext = incoming.filter((m) => {
        const key = String(m.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const nextPagination = action.payload.pagination || state.pagination;
      return {
        ...state,
        members: [...state.members, ...uniqueNext],
        pagination: {
          ...nextPagination,
          hasMore:
            nextPagination.hasMore !== undefined
              ? Boolean(nextPagination.hasMore)
              : Number(nextPagination.page || 1) < Number(nextPagination.totalPages || 1) &&
                incoming.length > 0,
        },
        loadingMore: false,
      };
    }
    case SET_CREATABLE_ROLES:
      return {
        ...state,
        creatableRoles: action.payload,
        loadingCreatableRoles: false,
      };
    case ADD_TEAM_MEMBER:
      return {
        ...state,
        members: [action.payload, ...state.members],
        pagination: {
          ...state.pagination,
          total: state.pagination.total + 1,
        },
      };
    case UPDATE_TEAM_MEMBER:
      return {
        ...state,
        members: state.members.map((m) => (m.id === action.payload.id ? { ...m, ...action.payload } : m)),
      };
    case DELETE_TEAM_MEMBER:
      return {
        ...state,
        members: state.members.filter((m) => m.id !== action.payload),
        pagination: {
          ...state.pagination,
          total: Math.max(0, state.pagination.total - 1),
        },
      };
    default:
      return state;

  }
};

export default teamReducer;
