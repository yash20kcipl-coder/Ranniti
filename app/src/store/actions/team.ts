import {
  SET_TEAM_MEMBERS,
  APPEND_TEAM_MEMBERS,
  ADD_TEAM_MEMBER,
  UPDATE_TEAM_MEMBER,
  DELETE_TEAM_MEMBER,
  SET_TEAM_LOADING,
  SET_TEAM_LOADING_MORE,
  SET_CREATABLE_ROLES,
  SET_CREATABLE_ROLES_LOADING,
  SET_TEAM_SUBMITTING,
  DEFAULT_TEAM_ROLE_KEY,
  resolveTeamRoleKey,
  TeamMember,
} from "../reducers/team";
import { Dispatch } from "redux";
import toast from "../../utils/toast";
import apiClient from "../../api/apiClient";

// Latest in-flight request id per role bucket so stale responses cannot overwrite newer ones
const latestRequestByRole = new Map<string, number>();
let nextTeamRequestId = 0;

export const fetchTeamMembersAction = (params?: {
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
  append?: boolean;
}) => {
  return async (dispatch: Dispatch) => {
    const requestedPage = Math.max(1, params?.page || 1);
    const limit = params?.limit || 25;
    const isAppend = Boolean(params?.append && requestedPage > 1);
    const normalizedSearch = params?.search?.trim() || "";
    const roleKey = resolveTeamRoleKey(params?.role);
    const apiRole = roleKey === DEFAULT_TEAM_ROLE_KEY ? undefined : roleKey;

    const requestId = ++nextTeamRequestId;
    latestRequestByRole.set(roleKey, requestId);
    const isSuperseded = () => latestRequestByRole.get(roleKey) !== requestId;

    dispatch({
      type: isAppend ? SET_TEAM_LOADING_MORE : SET_TEAM_LOADING,
      payload: isAppend
        ? { role: roleKey, loadingMore: true }
        : { role: roleKey, loading: true },
    });
    try {
      const response = await apiClient.get('/mobile/team', {
        params: {
          role: apiRole,
          search: normalizedSearch || undefined,
          page: requestedPage,
          limit,
        },
      });
      if (isSuperseded()) return;

      const data = response.data?.data;
      const members = data?.teamMembers || [];
      const rawPagination = data?.pagination || {
        total: members.length,
        page: requestedPage,
        limit,
        totalPages: 1,
      };
      const currentPage = Number(rawPagination.page ?? requestedPage);
      const totalPages = Number(rawPagination.totalPages ?? 1);
      const pagination = {
        total: Number(rawPagination.total ?? 0),
        page: currentPage,
        limit: Number(rawPagination.limit ?? limit),
        totalPages,
        hasMore: currentPage < totalPages && members.length > 0,
      };

      dispatch({
        type: isAppend ? APPEND_TEAM_MEMBERS : SET_TEAM_MEMBERS,
        payload: {
          role: roleKey,
          members,
          pagination,
          queryKey: normalizedSearch,
          loaded: true,
          error: null,
        },
      });
    } catch (error: any) {
      if (isSuperseded()) return;
      const msg = error?.response?.data?.message || 'Failed to load team members';
      toast.error(msg);
      if (!isAppend) {
        dispatch({
          type: SET_TEAM_MEMBERS,
          payload: {
            role: roleKey,
            members: [],
            pagination: { total: 0, page: 1, limit, totalPages: 1, hasMore: false },
            queryKey: normalizedSearch,
            loaded: false,
            error: msg,
          },
        });
      }
    } finally {
      if (!isSuperseded()) {
        dispatch({
          type: isAppend ? SET_TEAM_LOADING_MORE : SET_TEAM_LOADING,
          payload: isAppend
            ? { role: roleKey, loadingMore: false }
            : { role: roleKey, loading: false },
        });
      }
    }
  };
};

export const fetchCreatableRolesAction = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_CREATABLE_ROLES_LOADING, payload: true });
    try {
      const response = await apiClient.get('/mobile/roles', {
        params: { creatableOnly: true },
      });
      const roles = response.data?.data || [];
      dispatch({ type: SET_CREATABLE_ROLES, payload: roles });
      return roles;
    } catch (error: any) {
      dispatch({ type: SET_CREATABLE_ROLES, payload: [] });
      return [];
    } finally {
      dispatch({ type: SET_CREATABLE_ROLES_LOADING, payload: false });
    }
  };
};

export const onboardTeamMemberAction = (
  memberData: {
    name: string;
    email?: string;
    mobile?: string;
    password: string;
    role: string;
    parentLeaderId?: string;
    assignedAcId?: string;
    assignedBoothIds?: string[];
    accessibleTabs?: any;
  },
  onSuccess?: (createdMember?: TeamMember) => void
) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_TEAM_SUBMITTING, payload: true });
    try {
      const response = await apiClient.post('/mobile/team', memberData);
      const rawCreated: TeamMember = response.data?.data;
      const createdMember: TeamMember = {
        ...rawCreated,
        role: rawCreated?.role || memberData.role,
      };
      dispatch({ type: ADD_TEAM_MEMBER, payload: createdMember });
      toast.success(`${createdMember.name || 'Member'} onboarded successfully!`);
      if (onSuccess) onSuccess(createdMember);
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to onboard team member';
      toast.error(msg);
    } finally {
      dispatch({ type: SET_TEAM_SUBMITTING, payload: false });
    }
  };
};

export const updateTeamMemberAction = (
  memberId: string,
  memberData: {
    name?: string;
    email?: string;
    mobile?: string;
    password?: string;
    role?: string;
    status?: string;
    parentLeaderId?: string;
    assignedAcId?: string;
    assignedBoothIds?: string[];
    accessibleTabs?: any;
  },
  onSuccess?: (updatedMember?: TeamMember) => void
) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_TEAM_SUBMITTING, payload: true });
    try {
      const response = await apiClient.put(`/mobile/team/${memberId}`, memberData);
      const rawUpdated: TeamMember = response.data?.data;
      const updatedMember: TeamMember = {
        ...rawUpdated,
        id: rawUpdated?.id || memberId,
        role: rawUpdated?.role || memberData.role || '',
      };
      dispatch({ type: UPDATE_TEAM_MEMBER, payload: updatedMember });
      toast.success(`${updatedMember.name || 'Member'} updated successfully!`);
      if (onSuccess) onSuccess(updatedMember);
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to update team member';
      toast.error(msg);
    } finally {
      dispatch({ type: SET_TEAM_SUBMITTING, payload: false });
    }
  };
};

export const deleteTeamMemberAction = (
  memberId: string,
  onSuccess?: () => void
) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_TEAM_SUBMITTING, payload: true });
    try {
      await apiClient.delete(`/mobile/team/${memberId}`);
      dispatch({ type: DELETE_TEAM_MEMBER, payload: memberId });
      toast.success('Team member removed successfully!');
      if (onSuccess) onSuccess();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to remove team member';
      toast.error(msg);
    } finally {
      dispatch({ type: SET_TEAM_SUBMITTING, payload: false });
    }
  };
};

