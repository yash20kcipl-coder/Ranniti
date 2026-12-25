import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'next_queue_skips:';
const SKIP_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SKIPPED_IDS = 200;

type SkipMap = Record<string, number>;

let writeQueue: Promise<unknown> = Promise.resolve();

const getKey = (userId: string) => `${KEY_PREFIX}${userId}`;

const pruneAndCap = (raw: SkipMap, now: number): { map: SkipMap; changed: boolean } => {
  const entries = Object.entries(raw).filter(([, expiresAt]) => {
    return typeof expiresAt === 'number' && expiresAt > now;
  });
  let changed = entries.length !== Object.keys(raw).length;

  entries.sort(([, a], [, b]) => b - a);
  const capped = entries.slice(0, MAX_SKIPPED_IDS);
  if (capped.length !== entries.length) changed = true;

  const map: SkipMap = {};
  for (const [id, expiresAt] of capped) {
    map[id] = expiresAt;
  }
  return { map, changed };
};

const readSkipMap = async (userId: string): Promise<{ map: SkipMap; changed: boolean }> => {
  try {
    const raw = await AsyncStorage.getItem(getKey(userId));
    if (!raw) return { map: {}, changed: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { map: {}, changed: true };
    }
    return pruneAndCap(parsed as SkipMap, Date.now());
  } catch {
    return { map: {}, changed: false };
  }
};

/**
 * Loads non-expired skipped voter IDs (24h TTL, scoped per user) and prunes expired entries.
 */
export const loadSkippedVoterIds = async (userId?: string | null): Promise<string[]> => {
  if (!userId) return [];
  const { map, changed } = await readSkipMap(userId);
  if (changed) {
    try {
      await AsyncStorage.setItem(getKey(userId), JSON.stringify(map));
    } catch {
      // Non-fatal: still return active IDs
    }
  }
  return Object.keys(map);
};

/**
 * Persists a skipped voter ID for 24 hours on this device, serialized to prevent rapid-tap races.
 */
export const saveSkippedVoterId = (
  userId: string | null | undefined,
  voterId: string
): Promise<string[]> => {
  if (!userId) return Promise.resolve([voterId]);

  const task = writeQueue.then(async () => {
    const { map } = await readSkipMap(userId);
    map[voterId] = Date.now() + SKIP_TTL_MS;
    const { map: cleaned } = pruneAndCap(map, Date.now());
    try {
      await AsyncStorage.setItem(getKey(userId), JSON.stringify(cleaned));
    } catch {
      // Non-fatal: still return updated IDs for the current session
    }
    return Object.keys(cleaned);
  });

  writeQueue = task.catch(() => undefined);
  return task;
};
