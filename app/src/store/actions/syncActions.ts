import {
  fetchMasterStatesAction,
  fetchMasterDistrictsAction,
  fetchMasterPcsAction,
  fetchMasterAcsAction,
  fetchMasterWardsAction,
  fetchMasterPartiesAction,
  fetchMasterReligionsAction,
  fetchMasterCastesAction,
  fetchMasterTalukasAction,
  fetchMasterVillagesAction,
  fetchMasterProfessionCategoriesAction,
  fetchMasterProfessionsAction,
} from './master';
import { AppDispatch } from '../store';
import apiClient from '../../api/apiClient';
import { clearLocalVersions, getLocalVersions, saveLocalVersions } from '../../utils/syncManager';

export const checkAndSyncDatasetsAction = () => {
  return async (dispatch: AppDispatch) => {
      try {
        const clientVersions = await getLocalVersions();

        // Call Sync Manifest Endpoint
        const res = await apiClient.post('/sync/manifest', { clientVersions });
        const payload = res?.data?.data || res?.data || {};
        const { requiresSync, staleApis } = payload;

        if (!requiresSync || !Array.isArray(staleApis) || staleApis.length === 0) {
          return { syncedCount: 0, requiresSync: false };
        }

        const datasetFetchers: Record<string, () => any> = {
          states: fetchMasterStatesAction,
          districts: fetchMasterDistrictsAction,
          pcs: fetchMasterPcsAction,
          acs: fetchMasterAcsAction,
          wards: fetchMasterWardsAction,
          parties: fetchMasterPartiesAction,
          religions: fetchMasterReligionsAction,
          castes: fetchMasterCastesAction,
          talukas: fetchMasterTalukasAction,
          villages: fetchMasterVillagesAction,
          'profession-categories': fetchMasterProfessionCategoriesAction,
          professionCategories: fetchMasterProfessionCategoriesAction,
          professions: fetchMasterProfessionsAction,
        };

        let syncedCount = 0;
        const versionUpdates: Record<string, number> = {};

        // Dispatch thunks for all stale datasets in parallel, then persist versions in one write
        await Promise.allSettled(
          staleApis.map(async (item: any) => {
            const fetcher = datasetFetchers[item.key];
            if (!fetcher) return;

            await (fetcher() as any)(dispatch);
            if (item.serverVersion) {
              versionUpdates[item.key] = item.serverVersion;
            }
            syncedCount++;
          })
        );

        await saveLocalVersions(versionUpdates);

        return { syncedCount, requiresSync: true };
      } catch (e) {
        console.warn('Sync manifest check degraded. Proceeding with standard flow.', e);
        return { syncedCount: 0, requiresSync: false, error: e };
      }
    };
  };

/**
 * Single-call Redis-backed bootstrap sync for profile switches and fresh tenant sessions.
 * Clears local dataset versions and hydrates fresh master data from Redis.
 */
export const bootstrapTenantSyncAction = () => {
  return async (dispatch: AppDispatch) => {
    try {
      await clearLocalVersions();
      const res = await apiClient.post('/sync/bootstrap', { clientVersions: {} });
      const payload = res?.data?.data || res?.data || {};
      const { syncedDatasets = [], serverVersions = {} } = payload;

      const versionUpdates: Record<string, number> = {};
      for (const key of syncedDatasets) {
        if (serverVersions[key]) {
          versionUpdates[key] = serverVersions[key];
        }
      }
      await saveLocalVersions(versionUpdates);

      // Also ensure Redux master stores are hydrated cleanly
      await (checkAndSyncDatasetsAction() as any)(dispatch);
      return { syncedDatasets, serverVersions };
    } catch (e) {
      console.warn('Bootstrap tenant sync degraded. Falling back to manifest sync.', e);
      return await (checkAndSyncDatasetsAction() as any)(dispatch);
    }
  };
};
