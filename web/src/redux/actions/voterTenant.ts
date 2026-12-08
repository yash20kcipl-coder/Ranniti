import {
  setVotersData,
  setVotersLoading,
  setVotersPagination,
  setVoterStats,
  setVoterBoothOptions,
  setVoterBoothOptionsLoading,
} from './voter';
import api from '@/services/api';
import { Loading } from './loader';
import { errorHandler } from '../apiUtils';
import type { AppDispatch } from '../store';
import { toFormDataOrJson } from '@/utils/formData';
import { startBulkImportJob, startBulkImportFileJob } from './importJobs';

export const fetchTenantVotersData = (params: Record<string, any> = {}, showLoader = true) => {
  return async (dispatch: AppDispatch) => {
    if (showLoader) {
      dispatch(setVotersLoading(true));
    }
    try {
      const res = await api.get('/tenant/voters', { params });
      const payload = res.data?.data || res.data || {};
      const voters = payload.voters || [];
      const pagination = payload.pagination || { total: 0, page: 1, limit: 100, totalPages: 1 };

      dispatch(setVotersData(voters));
      dispatch(setVotersPagination(pagination));
      return payload;
    } catch (err) {
      if (showLoader) {
        dispatch(errorHandler(err));
      }
      dispatch(setVotersData([]));
      throw err;
    } finally {
      if (showLoader) {
        dispatch(setVotersLoading(false));
      }
    }
  };
};

export const fetchTenantVoterStats = (params: Record<string, any> = {}) => {
  return async (dispatch: AppDispatch) => {
    try {
      const res = await api.get('/tenant/voters/stats', { params });
      const stats = res.data?.data || res.data || {};
      dispatch(setVoterStats(stats));
      return stats;
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    }
  };
};

export const fetchTenantVoterById = (id: string) => {
  return async (dispatch: AppDispatch) => {
    dispatch(Loading(true));
    try {
      const res = await api.get(`/tenant/voters/${id}`);
      return res.data?.data || res.data;
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    } finally {
      dispatch(Loading(false));
    }
  };
};

export const createTenantVoterItem = (payload: Record<string, any>, currentParams: Record<string, any> = {}) => {
  return async (dispatch: AppDispatch, getState: () => any) => {
    dispatch(Loading(true));
    try {
      const res = await api.post('/tenant/voters', toFormDataOrJson(payload));
      const newVoter = res.data?.data || res.data;
      const params = Object.keys(currentParams).length > 0 ? currentParams : getState()?.voter?.filters || {};
      await dispatch(fetchTenantVotersData(params, false));
      await dispatch(fetchTenantVoterStats(params));
      return newVoter;
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    } finally {
      dispatch(Loading(false));
    }
  };
};

export const updateTenantVoterItem = (id: string, payload: Record<string, any>, currentParams: Record<string, any> = {}) => {
  return async (dispatch: AppDispatch, getState: () => any) => {
    dispatch(Loading(true));
    try {
      const res = await api.put(`/tenant/voters/${id}`, toFormDataOrJson(payload));
      const updated = res.data?.data || res.data;
      const params = Object.keys(currentParams).length > 0 ? currentParams : getState()?.voter?.filters || {};
      await dispatch(fetchTenantVotersData(params, false));
      await dispatch(fetchTenantVoterStats(params));
      return updated;
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    } finally {
      dispatch(Loading(false));
    }
  };
};

export const deleteTenantVoterItem = (id: string, currentParams: Record<string, any> = {}) => {
  return async (dispatch: AppDispatch, getState: () => any) => {
    dispatch(Loading(true));
    try {
      await api.delete(`/tenant/voters/${id}`);
      const params = Object.keys(currentParams).length > 0 ? currentParams : getState()?.voter?.filters || {};
      await dispatch(fetchTenantVotersData(params, false));
      await dispatch(fetchTenantVoterStats(params));
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    } finally {
      dispatch(Loading(false));
    }
  };
};

export const importTenantVotersData = (
  fileOrRecords: File | Record<string, any>[],
  currentParams: Record<string, any> = {},
  context?: Record<string, any>
) => {
  return async (dispatch: AppDispatch) => {
    try {
      const onComplete = () => {
        dispatch(fetchTenantVotersData(currentParams, false)).catch(() => { });
        dispatch(fetchTenantVoterStats(currentParams)).catch(() => { });
      };

      if (fileOrRecords instanceof File) {
        return await dispatch(
          startBulkImportFileJob('voters', fileOrRecords, onComplete, context || currentParams)
        );
      } else {
        return await dispatch(
          startBulkImportJob('voters', fileOrRecords, onComplete, context || currentParams)
        );
      }
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    }
  };
};

export const exportTenantVotersData = (params: Record<string, any> = {}) => {
  return async (dispatch: AppDispatch) => {
    dispatch(Loading(true));
    try {
      const res = await api.get('/tenant/voters/export', {
        params,
        responseType: 'blob',
      });

      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `voters_export_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      dispatch(errorHandler(err));
      throw err;
    } finally {
      dispatch(Loading(false));
    }
  };
};

  export const exportTenantVotersPdfData = (params: { boothId: string; language?: string; includePhotos?: boolean; boothLabel?: string }) => {
    return async (dispatch: AppDispatch) => {
      dispatch(Loading(true));
      try {
        const { boothLabel, ...apiParams } = params;
        const res = await api.get('/tenant/voters/export-pdf', {
          params: apiParams,
          responseType: 'blob',
        });

        let downloadName = '';
        const disposition = res.headers['content-disposition'];
        if (disposition && disposition.indexOf('filename=') !== -1) {
          const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
          if (matches != null && matches[1]) {
            downloadName = matches[1].replace(/['"]/g, '');
          }
        }
        if (!downloadName) {
          const cleanLabel = boothLabel
            ? boothLabel.replace(/[^a-zA-Z0-9_\u0A80-\u0AFF-]/g, '_').replace(/__+/g, '_')
            : `Booth_${params.boothId}`;
          downloadName = `${cleanLabel}_Voter_List.pdf`;
        }

        const blob = new Blob([res.data], {
          type: 'application/pdf',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', downloadName);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      } finally {
        dispatch(Loading(false));
      }
    };
  };

  export const fetchTenantInfluencerOptions = (params: { search?: string; boothId?: string; excludeId?: string; type?: string }) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.get('/tenant/voters/influencer-options', { params });
        return res.data?.data || res.data || [];
      } catch (err) {
        dispatch(errorHandler(err));
        return [];
      }
    };
  };

  export const createTenantExternalInfluencerAction = (payload: {
    name: string;
    mobileNo: string;
    boothId?: string | null;
    socialInfluencerScope?: 'booth' | 'ac';
    profession?: string | null;
    notes?: string | null;
  }) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.post('/tenant/voters/external-influencers', payload);
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const fetchTenantExternalInfluencersAction = (params?: {
    search?: string;
    boothId?: string;
    page?: number;
    limit?: number;
  }) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.get('/tenant/voters/external-influencers', { params });
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        return { externalInfluencers: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 1 } };
      }
    };
  };

  export const deleteTenantExternalInfluencerAction = (id: string) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.delete(`/tenant/voters/external-influencers/${id}`);
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const bulkAssignTenantInfluencerAction = (payload: {
    influencerId: string | null;
    influencerType: 'family' | 'social';
    voterIds: string[];
    socialInfluencerScope?: 'booth' | 'ac' | null;
  }) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.post('/tenant/voters/bulk-assign-influencer', payload);
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const bulkAssignTenantTagsAction = (payload: {
    voterIds: string[];
    tags: string[];
    mode?: 'add' | 'remove' | 'replace';
  }) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.post('/tenant/voters/bulk-assign-tags', payload);
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const fetchFamilyCandidatesAction = (params: Record<string, any>) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.get('/tenant/voters/family-candidates', { params });
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const fetchSocialCandidatesAction = (params: Record<string, any>) => {
    return async (dispatch: AppDispatch) => {
      try {
        const res = await api.get('/tenant/voters/social-candidates', { params });
        return res.data?.data || res.data;
      } catch (err) {
        dispatch(errorHandler(err));
        throw err;
      }
    };
  };

  export const fetchTenantBoothOptions = (params: {
    acId?: string;
    wardId?: string;
    search?: string;
    limit?: number;
    saveToStore?: boolean;
  }) => {
    return async (dispatch: AppDispatch) => {
      const shouldSave = params.saveToStore !== false;
      if (shouldSave) dispatch(setVoterBoothOptionsLoading(true));
      try {
        const res = await api.get('/tenant/geography/booths/options', { params });
        const options = res.data?.data || res.data || [];
        if (shouldSave) dispatch(setVoterBoothOptions(options));
        return options;
      } catch (err) {
        dispatch(errorHandler(err));
        if (shouldSave) dispatch(setVoterBoothOptions([]));
        return [];
      } finally {
        if (shouldSave) dispatch(setVoterBoothOptionsLoading(false));
      }
    };
  };
