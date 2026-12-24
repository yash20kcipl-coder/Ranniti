import AsyncStorage from '@react-native-async-storage/async-storage';

const SYNC_VERSIONS_KEY = '@RANNITI_DATASET_VERSIONS';

// Serialize version storage mutations so concurrent reads/writes never overwrite each other
let versionWriteQueue: Promise<void> = Promise.resolve();

const enqueueVersionWrite = (task: () => Promise<void>): Promise<void> => {
  const next = versionWriteQueue.then(task, task);
  versionWriteQueue = next.catch(() => {});
  return next;
};

/**
 * Retrieve client stored dataset versions
 */
export const getLocalVersions = async (): Promise<Record<string, number>> => {
  try {
    const raw = await AsyncStorage.getItem(SYNC_VERSIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

/**
 * Merge and save multiple dataset versions in a single serialized write
 */
export const saveLocalVersions = async (updates: Record<string, number>): Promise<void> => {
  const entries = Object.entries(updates);
  if (entries.length === 0) return;

  return enqueueVersionWrite(async () => {
    try {
      const versions = await getLocalVersions();
      for (const [key, version] of entries) {
        versions[key] = version;
      }
      await AsyncStorage.setItem(SYNC_VERSIONS_KEY, JSON.stringify(versions));
    } catch (error) {
      console.warn('Failed to save dataset versions:', error);
    }
  });
};

/**
 * Save updated version for a dataset key atomically
 */
export const saveLocalVersion = async (key: string, version: number): Promise<void> => {
  return saveLocalVersions({ [key]: version });
};

/**
 * Clear dataset versions (e.g. on logout or tenant change)
 */
export const clearLocalVersions = async (): Promise<void> => {
  return enqueueVersionWrite(async () => {
    try {
      await AsyncStorage.removeItem(SYNC_VERSIONS_KEY);
    } catch (error) {
      console.warn('Failed to clear dataset versions:', error);
    }
  });
};
