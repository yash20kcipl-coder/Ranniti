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

export interface TeamPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export interface TeamListBucket {
  members: TeamMember[];
  pagination: TeamPagination;
  loading: boolean;
  loadingMore: boolean;
  loaded: boolean;
  queryKey: string;
  error: string | null;
  lastFetchedAt?: number;
}

export const DEFAULT_TEAM_ROLE_KEY = "all";

export const createEmptyTeamBucket = (): TeamListBucket => ({
  members: [],
  pagination: {
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
    hasMore: false,
  },
  loading: false,
  loadingMore: false,
  loaded: false,
  queryKey: "",
  error: null,
});

export const EMPTY_TEAM_BUCKET: TeamListBucket = Object.freeze(createEmptyTeamBucket());

export const resolveTeamRoleKey = (role?: string): string => {
  const trimmed = role?.trim();
  return trimmed ? trimmed : DEFAULT_TEAM_ROLE_KEY;
};

export interface TeamState {
  byRole: Record<string, TeamListBucket>;
  creatableRoles: CreatableRole[];
  loadingCreatableRoles: boolean;
  isSubmitting: boolean;
}

const initialState: TeamState = {
  byRole: {},
  creatableRoles: [],
  isSubmitting: false,
  loadingCreatableRoles: false,
};

const normalizePagination = (
  raw: Partial<TeamPagination> | undefined,
  fallback: TeamPagination,
  incomingLength: number
): TeamPagination => {
  const merged: TeamPagination = {
    total: Number(raw?.total ?? fallback.total ?? 0),
    page: Number(raw?.page ?? fallback.page ?? 1),
    limit: Number(raw?.limit ?? fallback.limit ?? 25),
    totalPages: Number(raw?.totalPages ?? fallback.totalPages ?? 1),
    hasMore: false,
  };
  merged.hasMore =
    raw?.hasMore !== undefined
      ? Boolean(raw.hasMore)
      : merged.page < merged.totalPages && incomingLength > 0;
  return merged;
};

const teamReducer = (state = initialState, action: any): TeamState => {
  switch (action.type) {
    case SET_TEAM_LOADING: {
      const roleKey = resolveTeamRoleKey(action.payload?.role);
      const bucket = state.byRole[roleKey] ?? createEmptyTeamBucket();
      const isLoading = Boolean(action.payload?.loading);
      return {
        ...state,
        byRole: {
          ...state.byRole,
          [roleKey]: {
            ...bucket,
            loading: isLoading,
            error: isLoading ? null : bucket.error,
          },
        },
      };
    }
    case SET_TEAM_LOADING_MORE: {
      const roleKey = resolveTeamRoleKey(action.payload?.role);
      const bucket = state.byRole[roleKey] ?? createEmptyTeamBucket();
      return {
        ...state,
        byRole: {
          ...state.byRole,
          [roleKey]: {
            ...bucket,
            loadingMore: Boolean(action.payload?.loadingMore),
          },
        },
      };
    }
    case SET_CREATABLE_ROLES_LOADING:
      return { ...state, loadingCreatableRoles: action.payload };
    case SET_TEAM_SUBMITTING:
      return { ...state, isSubmitting: action.payload };
    case SET_TEAM_MEMBERS: {
      const roleKey = resolveTeamRoleKey(action.payload?.role);
      const bucket = state.byRole[roleKey] ?? createEmptyTeamBucket();
      const incoming: TeamMember[] = action.payload?.members || [];
      const nextPagination = normalizePagination(
        action.payload?.pagination,
        bucket.pagination,
        incoming.length
      );
      return {
        ...state,
        byRole: {
          ...state.byRole,
          [roleKey]: {
            ...bucket,
            members: incoming,
            pagination: nextPagination,
            queryKey: action.payload?.queryKey ?? "",
            loaded:
              action.payload?.loaded !== undefined
                ? Boolean(action.payload.loaded)
                : true,
            error: action.payload?.error ?? null,
            loading: false,
            loadingMore: false,
            lastFetchedAt: action.payload?.error ? bucket.lastFetchedAt : Date.now(),
          },
        },
      };
    }
    case APPEND_TEAM_MEMBERS: {
      const roleKey = resolveTeamRoleKey(action.payload?.role);
      const bucket = state.byRole[roleKey] ?? createEmptyTeamBucket();
      const incomingQueryKey: string | undefined = action.payload?.queryKey;
      if (incomingQueryKey !== undefined && bucket.queryKey !== incomingQueryKey) {
        return state;
      }
      const incoming: TeamMember[] = action.payload?.members || [];
      const seen = new Set(bucket.members.map((m) => String(m.id)));
      const uniqueNext = incoming.filter((m) => {
        const key = String(m.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const nextPagination = normalizePagination(
        action.payload?.pagination,
        bucket.pagination,
        incoming.length
      );
      return {
        ...state,
        byRole: {
          ...state.byRole,
          [roleKey]: {
            ...bucket,
            members: [...bucket.members, ...uniqueNext],
            pagination: nextPagination,
            loaded: true,
            error: null,
            loadingMore: false,
            lastFetchedAt: Date.now(),
          },
        },
      };
    }
    case SET_CREATABLE_ROLES:
      return {
        ...state,
        creatableRoles: action.payload,
        loadingCreatableRoles: false,
      };
    case ADD_TEAM_MEMBER: {
      const created: TeamMember | undefined = action.payload;
      if (!created?.id) return state;
      const targetKeys = new Set([resolveTeamRoleKey(created.role), DEFAULT_TEAM_ROLE_KEY]);
      let changed = false;
      const nextByRole: Record<string, TeamListBucket> = { ...state.byRole };

      targetKeys.forEach((key) => {
        const bucket = state.byRole[key];
        if (!bucket || !bucket.loaded || bucket.queryKey) return;
        const alreadyExists = bucket.members.some((m) => String(m.id) === String(created.id));
        if (alreadyExists) return;
        nextByRole[key] = {
          ...bucket,
          members: [created, ...bucket.members],
          pagination: {
            ...bucket.pagination,
            total: bucket.pagination.total + 1,
          },
        };
        changed = true;
      });

      return changed ? { ...state, byRole: nextByRole } : state;
    }
    case UPDATE_TEAM_MEMBER: {
      const updated: TeamMember | undefined = action.payload;
      if (!updated?.id) return state;
      const targetRoleKey = resolveTeamRoleKey(updated.role);
      const bucketKeys = Object.keys(state.byRole);
      let changed = false;
      const nextByRole: Record<string, TeamListBucket> = { ...state.byRole };

      bucketKeys.forEach((key) => {
        const bucket = state.byRole[key];
        const exists = bucket.members.some((m) => String(m.id) === String(updated.id));
        const belongsHere = key === targetRoleKey || key === DEFAULT_TEAM_ROLE_KEY;

        if (exists && belongsHere) {
          nextByRole[key] = {
            ...bucket,
            members: bucket.members.map((m) =>
              String(m.id) === String(updated.id) ? { ...m, ...updated } : m
            ),
          };
          changed = true;
        } else if (exists && !belongsHere) {
          nextByRole[key] = {
            ...bucket,
            members: bucket.members.filter((m) => String(m.id) !== String(updated.id)),
            pagination: {
              ...bucket.pagination,
              total: Math.max(0, bucket.pagination.total - 1),
            },
          };
          changed = true;
        } else if (!exists && belongsHere && bucket.loaded && !bucket.queryKey) {
          nextByRole[key] = {
            ...bucket,
            members: [updated, ...bucket.members],
            pagination: {
              ...bucket.pagination,
              total: bucket.pagination.total + 1,
            },
          };
          changed = true;
        }
      });

      return changed ? { ...state, byRole: nextByRole } : state;
    }
    case DELETE_TEAM_MEMBER: {
      const memberId = String(action.payload);
      const bucketKeys = Object.keys(state.byRole);
      let changed = false;
      const nextByRole: Record<string, TeamListBucket> = { ...state.byRole };

      bucketKeys.forEach((key) => {
        const bucket = state.byRole[key];
        const exists = bucket.members.some((m) => String(m.id) === memberId);
        if (!exists) return;
        nextByRole[key] = {
          ...bucket,
          members: bucket.members.filter((m) => String(m.id) !== memberId),
          pagination: {
            ...bucket.pagination,
            total: Math.max(0, bucket.pagination.total - 1),
          },
        };
        changed = true;
      });

      return changed ? { ...state, byRole: nextByRole } : state;
    }
    default:
      return state;
  }
};

export default teamReducer;
