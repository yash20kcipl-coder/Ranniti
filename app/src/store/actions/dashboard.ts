import {
  SET_DASHBOARD_METRICS,
  SET_DASHBOARD_LOADING,
  SET_SURVEY_SCORE_DATA,
  SET_SURVEY_SCORE_LOADING,
  SET_NEXT_SURVEY_VOTERS,
  SET_NEXT_SURVEY_VOTERS_LOADING,
  SET_PENDING_FIELDS,
  SET_PENDING_FIELDS_LOADING,
  SET_NEXT_PREVIEW_VOTERS,
  SET_NEXT_PREVIEW_VOTERS_LOADING,
  SET_MEMBER_SURVEY_SCORE,
  SET_MEMBER_SURVEY_SCORE_LOADING,
  SET_PARTY_SUPPORT_DATA,
  SET_PARTY_SUPPORT_LOADING,
  SET_PARTY_SUPPORT_ERROR,
} from "../reducers/dashboard";
import { Dispatch } from "redux";
import apiClient from "../../api/apiClient";
let partySupportRequestSeq = 0;
let pendingFieldsRequestSeq = 0;
let nextPreviewRequestSeq = 0;

export const fetchDashboardMetricsAction = (boothId?: string) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_DASHBOARD_LOADING, payload: true });
    try {
      const params = boothId ? { boothId } : undefined;
      const response = await apiClient.get("mobile/dashboard", { params });
      if (response?.data?.data) {
        dispatch({
          type: SET_DASHBOARD_METRICS,
          payload: response.data.data,
        });
      }
    } catch (e) {
      console.error("Dashboard API fetch error:", e);
    } finally {
      dispatch({ type: SET_DASHBOARD_LOADING, payload: false });
    }
  };
};

export const fetchMySurveyScoreAction = (timeRange: 'today' | '7d' | '30d' | 'all' = '30d') => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_SURVEY_SCORE_LOADING, payload: true });
    try {
      const response = await apiClient.get("mobile/dashboard/survey-score", {
        params: { timeRange },
      });
      if (response?.data?.data) {
        dispatch({
          type: SET_SURVEY_SCORE_DATA,
          payload: response.data.data,
        });
      }
    } catch (e) {
      console.error("Survey score API fetch error:", e);
    } finally {
      dispatch({ type: SET_SURVEY_SCORE_LOADING, payload: false });
    }
  };
};

export const fetchNextSurveyVotersAction = (options?: {
  boothId?: string;
  excludeIds?: string[];
  limit?: number;
}) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_NEXT_SURVEY_VOTERS_LOADING, payload: true });
    try {
      const params: Record<string, string | number> = {
        limit: options?.limit || 10,
      };
      if (options?.boothId) params.boothId = options.boothId;
      if (options?.excludeIds && options.excludeIds.length > 0) {
        params.excludeIds = options.excludeIds.join(',');
      }
      const response = await apiClient.get("mobile/dashboard/next-survey-voters", { params });
      dispatch({
        type: SET_NEXT_SURVEY_VOTERS,
        payload: response?.data?.data?.voters || [],
      });
    } catch (e) {
      console.error("Next survey voters fetch error:", e);
      dispatch({ type: SET_NEXT_SURVEY_VOTERS, payload: [] });
    } finally {
      dispatch({ type: SET_NEXT_SURVEY_VOTERS_LOADING, payload: false });
    }
  };
};

export const fetchPendingFieldsAction = (boothId?: string) => {
  return async (dispatch: Dispatch) => {
    const requestSeq = ++pendingFieldsRequestSeq;
    dispatch({ type: SET_PENDING_FIELDS_LOADING, payload: true });
    try {
      const params = boothId ? { boothId } : undefined;
      const response = await apiClient.get("mobile/dashboard/pending-fields", { params });
      if (requestSeq !== pendingFieldsRequestSeq) return;
      if (response?.data?.data) {
        dispatch({ type: SET_PENDING_FIELDS, payload: response.data.data });
      } else {
        dispatch({ type: SET_PENDING_FIELDS, payload: null });
      }
    } catch (e) {
      if (requestSeq !== pendingFieldsRequestSeq) return;
      console.warn("Pending fields API fetch error:", e);
      dispatch({ type: SET_PENDING_FIELDS_LOADING, payload: false });
    }
  };
};

export const fetchNextPreviewVotersAction = (options?: {
  boothId?: string;
  excludeIds?: string[];
  limit?: number;
}) => {
  return async (dispatch: Dispatch) => {
    const requestSeq = ++nextPreviewRequestSeq;
    dispatch({ type: SET_NEXT_PREVIEW_VOTERS_LOADING, payload: true });
    try {
      const params: Record<string, string | number> = {
        limit: options?.limit || 3,
      };
      if (options?.boothId) params.boothId = options.boothId;
      if (options?.excludeIds && options.excludeIds.length > 0) {
        params.excludeIds = options.excludeIds.join(',');
      }
      const response = await apiClient.get("mobile/dashboard/next-survey-voters", { params });
      if (requestSeq !== nextPreviewRequestSeq) return;
      dispatch({
        type: SET_NEXT_PREVIEW_VOTERS,
        payload: response?.data?.data?.voters || [],
      });
    } catch (e) {
      if (requestSeq !== nextPreviewRequestSeq) return;
      console.warn("Next preview voters fetch error:", e);
      dispatch({ type: SET_NEXT_PREVIEW_VOTERS_LOADING, payload: false });
    }
  };
};

export const fetchTeamMemberSurveyScoreAction = (memberId: string) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: SET_MEMBER_SURVEY_SCORE_LOADING, payload: true });
    try {
      const response = await apiClient.get(`mobile/team/${memberId}/survey-score`);
      if (response?.data?.data) {
        dispatch({
          type: SET_MEMBER_SURVEY_SCORE,
          payload: response.data.data,
        });
      }
    } catch (e) {
      console.error("Team member survey score fetch error:", e);
    } finally {
      dispatch({ type: SET_MEMBER_SURVEY_SCORE_LOADING, payload: false });
    }
  };
};

export const fetchPartySupportAction = (boothId?: string) => {
  return async (dispatch: Dispatch) => {
    const requestSeq = ++partySupportRequestSeq;
    dispatch({ type: SET_PARTY_SUPPORT_LOADING, payload: true });
    try {
      const params = boothId ? { boothId } : undefined;
      const response = await apiClient.get("mobile/dashboard/party-support", { params });
      if (requestSeq !== partySupportRequestSeq) return;
      if (response?.data?.data) {
        dispatch({
          type: SET_PARTY_SUPPORT_DATA,
          payload: response.data.data,
        });
      } else {
        dispatch({ type: SET_PARTY_SUPPORT_ERROR, payload: true });
      }
    } catch (e) {
      if (requestSeq !== partySupportRequestSeq) return;
      console.warn("Party support API fetch error:", e);
      dispatch({ type: SET_PARTY_SUPPORT_ERROR, payload: true });
    }
  };
};
