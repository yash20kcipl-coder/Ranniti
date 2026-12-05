import api from '@/services/api';
import { toFormDataOrJson } from '@/utils/formData';
import type { AppDispatch } from '../store';
import {
  SET_VOLUNTEERS,
  SET_VOLUNTEER_COVERAGE,
  ADD_VOLUNTEER,
  UPDATE_VOLUNTEER,
  DELETE_VOLUNTEER,
  SET_VOLUNTEER_LOADING,
  SET_LAST_CREATED_CREDENTIALS,
  CLEAR_LAST_CREATED_CREDENTIALS,
  SET_VOLUNTEER_BOOTHS,
  SET_VOLUNTEER_BOOTHS_LOADING,
  SET_VOLUNTEER_ANALYTICS,
  SET_VOLUNTEER_ANALYTICS_LOADING,
  type VolunteerRecord,
} from '../reducers/volunteer';

export const setVolunteerLoading = (loading: boolean) => ({
  type: SET_VOLUNTEER_LOADING,
  payload: loading,
});

export const setVolunteerBoothsLoading = (loading: boolean) => ({
  type: SET_VOLUNTEER_BOOTHS_LOADING,
  payload: loading,
});

export const clearLastCreatedCredentials = () => ({
  type: CLEAR_LAST_CREATED_CREDENTIALS,
});

export const fetchTenantVolunteers = (filters: {
  role?: string;
  search?: string;
  status?: string;
  acId?: string;
  hasMobileAccess?: string;
} = {}) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerLoading(true));
    try {
      const res = await api.get('/tenant/users/volunteers', { params: filters });
      const data = res.data?.data || [];
      dispatch({ type: SET_VOLUNTEERS, payload: data });
      return data;
    } catch (err: any) {
      dispatch({ type: SET_VOLUNTEERS, payload: [] });
      throw err;
    } finally {
      dispatch(setVolunteerLoading(false));
    }
  };
};

export const fetchVolunteerBoothCoverage = () => {
  return async (dispatch: AppDispatch) => {
    try {
      const res = await api.get('/tenant/users/volunteers/coverage');
      const data = res.data?.data || null;
      if (data) {
        dispatch({ type: SET_VOLUNTEER_COVERAGE, payload: data });
      }
      return data;
    } catch {
      // Keep previous coverage on error
    }
  };
};

export const createTenantVolunteer = (data: {
  name: string;
  mobile: string;
  email?: string;
  password?: string;
  role: string;
  roleName?: string;
  avatar?: File | string | null;
  parentLeaderId?: string | null;
  assignedAcId?: string | null;
  assignedBoothIds?: string[];
  voterId?: string | null;
  epicNo?: string | null;
  hasMobileAccess?: boolean;
}) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerLoading(true));
    try {
      const res = await api.post('/tenant/users', toFormDataOrJson(data));
      const created: VolunteerRecord & { generatedDefaultPassword?: string } = res.data?.data || res.data;
      dispatch({ type: ADD_VOLUNTEER, payload: created });

      if (created.generatedDefaultPassword) {
        dispatch({
          type: SET_LAST_CREATED_CREDENTIALS,
          payload: {
            name: created.name,
            mobile: created.mobile || data.mobile,
            defaultPassword: created.generatedDefaultPassword,
          },
        });
      }

      // Refresh coverage stats
      dispatch(fetchVolunteerBoothCoverage());
      return created;
    } finally {
      dispatch(setVolunteerLoading(false));
    }
  };
};

export const updateTenantVolunteer = (
  id: string,
  data: Partial<VolunteerRecord> & { assignedBoothIds?: string[] }
) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerLoading(true));
    try {
      const res = await api.put(`/tenant/users/${id}`, toFormDataOrJson(data));
      const updated = res.data?.data || res.data;
      dispatch({ type: UPDATE_VOLUNTEER, payload: updated });
      dispatch(fetchVolunteerBoothCoverage());
      return updated;
    } finally {
      dispatch(setVolunteerLoading(false));
    }
  };
};

export const toggleTenantVolunteerStatus = (id: string, status?: string) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerLoading(true));
    try {
      const res = await api.patch(`/tenant/users/${id}/status`, status ? { status } : {});
      const updated = res.data?.data || res.data;
      dispatch({ type: UPDATE_VOLUNTEER, payload: updated });
      dispatch(fetchVolunteerBoothCoverage());
      return updated;
    } finally {
      dispatch(setVolunteerLoading(false));
    }
  };
};

export const deleteTenantVolunteer = (id: string) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerLoading(true));
    try {
      await api.delete(`/tenant/users/${id}`);
      dispatch({ type: DELETE_VOLUNTEER, payload: id });
      dispatch(fetchVolunteerBoothCoverage());
    } finally {
      dispatch(setVolunteerLoading(false));
    }
  };
};

export const fetchVolunteerBooths = (filters: {
  acId?: string;
  pcId?: string;
  wardId?: string;
  search?: string;
} = {}) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerBoothsLoading(true));
    try {
      // High limit to ensure complete list of booths for assignment without 10-item cap
      const params: Record<string, any> = { limit: 10000 };
      if (filters.acId) params.acId = filters.acId;
      if (filters.pcId) params.pcId = filters.pcId;
      if (filters.wardId) params.wardId = filters.wardId;
      if (filters.search) params.search = filters.search;

      const res = await api.get('/tenant/geography/booths', { params });
      const raw = res.data?.data || res.data;
      const booths = Array.isArray(raw) ? raw : (raw?.booths || []);
      dispatch({ type: SET_VOLUNTEER_BOOTHS, payload: booths });
      return booths;
    } catch (err: any) {
      dispatch({ type: SET_VOLUNTEER_BOOTHS, payload: [] });
      throw err;
    } finally {
      dispatch(setVolunteerBoothsLoading(false));
    }
  };
};

export const setVolunteerAnalyticsLoading = (loading: boolean) => ({
  type: SET_VOLUNTEER_ANALYTICS_LOADING,
  payload: loading,
});

export const fetchVolunteerAnalytics = (filters: {
  timeRange?: '7d' | '30d' | 'all';
  role?: string;
  boothId?: string;
  hasMobileAccess?: string;
} = {}) => {
  return async (dispatch: AppDispatch) => {
    dispatch(setVolunteerAnalyticsLoading(true));
    try {
      const res = await api.get('/tenant/analytics/volunteers', { params: filters });
      const data = res.data?.data || null;
      dispatch({ type: SET_VOLUNTEER_ANALYTICS, payload: data });
      return data;
    } catch (err: any) {
      dispatch({ type: SET_VOLUNTEER_ANALYTICS, payload: null });
      throw err;
    } finally {
      dispatch(setVolunteerAnalyticsLoading(false));
    }
  };
};

export const lookupVolunteerVoterByEpic = (epicNo: string) => {
  return async () => {
    const trimmed = epicNo.trim();
    if (!trimmed) return null;
    const res = await api.get('/tenant/voters', {
      params: { search: trimmed, limit: 10 },
    });
    const raw = res.data?.data || res.data;
    const list: any[] = Array.isArray(raw) ? raw : (raw?.voters || raw?.items || []);
    const exactMatch = list.find(
      (v) => String(v.epicNo || '').trim().toUpperCase() === trimmed.toUpperCase()
    );
    return exactMatch || null;
  };
};

