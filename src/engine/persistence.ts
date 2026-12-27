import { GameState } from '../types/game';

export const STORAGE_KEY = 'dim_mriy_save_v1';
const BACKUP_STORAGE_KEY = 'dim_mriy_save_v1_backup';
const IDB_NAME = 'dim_mriy_persistent_db';
const IDB_STORE = 'saves';
const IDB_KEY = 'primary_save';
const IDB_HISTORY_KEY = 'save_history';
const IDB_BEFORE_TOWN_KEY = 'before_town_save';
const CACHE_NAME = 'dim-mriy-save-cache-v1';
const CACHE_URL = '/__dim_mriy_save_snapshot__.json';

let persistRequested = false;

function requestPersistentStorageOnce(): void {
  if (persistRequested) return;
  persistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore environments without StorageManager
  }
}

export function isValidRawSave(val: unknown): val is GameState {
  if (!val || typeof val !== 'object') return false;
  const candidate = val as Partial<GameState>;
  return Boolean(
    candidate.house &&
      typeof candidate.house === 'object' &&
      Array.isArray(candidate.sims) &&
      // A family may have died out: its home and the rest of the town are still there
      (candidate.sims.length > 0 || Array.isArray(candidate.town?.households))
  );
}

function totalStatsProgress(state: GameState): number {
  const s = state.stats;
  if (!s) return 0;
  return (
    (s.furnitureBought ?? 0) +
    (s.mealsCooked ?? 0) +
    (s.paintingsCreated ?? 0) +
    (s.workoutsDone ?? 0) +
    (s.socialChats ?? 0) +
    (s.plantsTended ?? 0) +
    (s.booksRead ?? 0) +
    (s.skillsLeveled ?? 0) +
    (s.moneyEarned ?? 0) +
    (s.partiesHosted ?? 0) +
    (s.visitsMade ?? 0) +
    (s.scenariosCompleted ?? 0)
  );
}

/**
 * Detects an untouched fresh Day-1 starter state so a cold startup
 * can never accidentally overwrite a real saved game in IndexedDB/Cache.
 */
export function isUntouchedFreshState(state: GameState): boolean {
  return (
    state.day <= 1 &&
    state.timeOfDay < 11 &&
    totalStatsProgress(state) === 0 &&
    state.money === 4200 &&
    state.sims.length === 2 &&
    (state.town?.households.length ?? 1) <= 1
  );
}

export function hasMeaningfulProgress(state: GameState): boolean {
  return !isUntouchedFreshState(state);
}

function openSaveDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeSaveToIndexedDB(
  payload: GameState,
  forceOverwrite = false
): Promise<void> {
  requestPersistentStorageOnce();
  const db = await openSaveDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);

      const finishPut = (existingPrimary: GameState | null) => {
        // Transactional guard: never clobber a real save with an untouched Day-1 startup state
        if (
          !forceOverwrite &&
          existingPrimary &&
          isValidRawSave(existingPrimary) &&
          hasMeaningfulProgress(existingPrimary) &&
          isUntouchedFreshState(payload)
        ) {
          return;
        }

        store.put(payload, IDB_KEY);

        // Maintain up to 3 recent recovery snapshots spaced >= 30s apart
        const histReq = store.get(IDB_HISTORY_KEY);
        histReq.onsuccess = () => {
          try {
            const rawHist = histReq.result;
            const history: GameState[] = Array.isArray(rawHist)
              ? rawHist.filter(isValidRawSave)
              : [];
            if (forceOverwrite) {
              store.put([payload], IDB_HISTORY_KEY);
              return;
            }
            const latest = history[0];
            const elapsed = payload.lastSavedAt - (latest?.lastSavedAt ?? 0);
            if (!latest || elapsed >= 30_000) {
              store.put([payload, ...history].slice(0, 3), IDB_HISTORY_KEY);
            }
          } catch {
            // Ignore history write errors
          }
        };
      };

      if (forceOverwrite) {
        finishPut(null);
      } else {
        const getReq = store.get(IDB_KEY);
        getReq.onsuccess = () => {
          const existing = isValidRawSave(getReq.result) ? getReq.result : null;
          finishPut(existing);
        };
        getReq.onerror = () => finishPut(null);
      }

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve();
    }
  });
}

export async function readSaveFromIndexedDB(): Promise<GameState | null> {
  const db = await openSaveDB();
  if (!db) return null;
  return new Promise<GameState | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const primaryReq = store.get(IDB_KEY);
      const historyReq = store.get(IDB_HISTORY_KEY);

      let primary: GameState | null = null;
      let history: GameState[] = [];

      primaryReq.onsuccess = () => {
        primary = isValidRawSave(primaryReq.result) ? primaryReq.result : null;
      };
      historyReq.onsuccess = () => {
        history = Array.isArray(historyReq.result)
          ? historyReq.result.filter(isValidRawSave)
          : [];
      };

      tx.oncomplete = () => {
        db.close();
        const candidates = [primary, ...history].filter((c): c is GameState => Boolean(c));
        if (candidates.length === 0) {
          resolve(null);
          return;
        }
        // Prefer any save with real progress over an untouched Day-1 state, then newest timestamp
        candidates.sort((a, b) => {
          const aProg = hasMeaningfulProgress(a) ? 1 : 0;
          const bProg = hasMeaningfulProgress(b) ? 1 : 0;
          if (aProg !== bProg) return bProg - aProg;
          return (b.lastSavedAt ?? 0) - (a.lastSavedAt ?? 0);
        });
        resolve(candidates[0]);
      };
      tx.onerror = () => {
        db.close();
        resolve(null);
      };
      tx.onabort = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve(null);
    }
  });
}

/**
 * Keeps the last save from before the town existed, so the player can always go back to it.
 * Only saves without a town get here; of several, the one that got furthest is kept.
 */
export async function keepBeforeTownCopy(raw: GameState): Promise<void> {
  if (raw.town || !isValidRawSave(raw) || isUntouchedFreshState(raw)) return;
  const db = await openSaveDB();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(IDB_BEFORE_TOWN_KEY);
    req.onsuccess = () => {
      const kept = isValidRawSave(req.result) ? req.result : null;
      if (!kept || raw.day >= kept.day) store.put(raw, IDB_BEFORE_TOWN_KEY);
    };
    tx.oncomplete = tx.onerror = tx.onabort = () => db.close();
  } catch {
    db.close();
  }
}

export async function readBeforeTownCopy(): Promise<GameState | null> {
  const db = await openSaveDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const done = (copy: GameState | null) => {
      db.close();
      resolve(copy);
    };
    try {
      const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(IDB_BEFORE_TOWN_KEY);
      req.onsuccess = () => done(isValidRawSave(req.result) ? req.result : null);
      req.onerror = () => done(null);
    } catch {
      done(null);
    }
  });
}

async function writeSaveToCacheStorage(serialized: string, forceOverwrite: boolean): Promise<void> {
  try {
    if (typeof caches === 'undefined') return;
    const cache = await caches.open(CACHE_NAME);
    if (!forceOverwrite) {
      const existingRes = await cache.match(CACHE_URL);
      if (existingRes) {
        const existingData = (await existingRes.json().catch(() => null)) as unknown;
        const nextData = JSON.parse(serialized) as GameState;
        if (
          isValidRawSave(existingData) &&
          hasMeaningfulProgress(existingData) &&
          isUntouchedFreshState(nextData)
        ) {
          return;
        }
      }
    }
    await cache.put(
      CACHE_URL,
      new Response(serialized, {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // Ignore Cache API errors (e.g., non-secure context or restricted iframe)
  }
}

export async function readSaveFromCacheStorage(): Promise<GameState | null> {
  try {
    if (typeof caches === 'undefined') return null;
    const cache = await caches.open(CACHE_NAME);
    const res = await cache.match(CACHE_URL);
    if (!res) return null;
    const parsed = (await res.json()) as unknown;
    return isValidRawSave(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readRawLocalSave(): { data: GameState; fromStorage: true } | null {
  let primaryParsed: GameState | null = null;
  let backupParsed: GameState | null = null;

  try {
    const primary = localStorage.getItem(STORAGE_KEY);
    if (primary) {
      const parsed = JSON.parse(primary) as unknown;
      if (isValidRawSave(parsed)) primaryParsed = parsed;
    }
  } catch {
    // Primary corrupted, try backup below
  }

  try {
    const backup = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (backup) {
      const parsed = JSON.parse(backup) as unknown;
      if (isValidRawSave(parsed)) backupParsed = parsed;
    }
  } catch {
    // Ignore backup error
  }

  if (primaryParsed && backupParsed) {
    // If primary was somehow reset to untouched Day 1 while backup has real progress, recover backup
    if (isUntouchedFreshState(primaryParsed) && hasMeaningfulProgress(backupParsed)) {
      return { data: backupParsed, fromStorage: true };
    }
    const chosen =
      (backupParsed.lastSavedAt ?? 0) > (primaryParsed.lastSavedAt ?? 0)
        ? backupParsed
        : primaryParsed;
    return { data: chosen, fromStorage: true };
  }

  if (primaryParsed) return { data: primaryParsed, fromStorage: true };
  if (backupParsed) return { data: backupParsed, fromStorage: true };
  return null;
}

export function writeLocalSaveSync(state: GameState, forceOverwrite = false): number {
  requestPersistentStorageOnce();
  const savedAt = Date.now();
  const payload: GameState = { ...state, lastSavedAt: savedAt };
  const serialized = JSON.stringify(payload);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
    try {
      localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
    } catch {
      // If quota is tight, primary save is still intact
    }
  } catch {
    // Ignore localStorage quota/security errors; IndexedDB & Cache mirrors still run
  }
  void writeSaveToIndexedDB(payload, forceOverwrite);
  void writeSaveToCacheStorage(serialized, forceOverwrite);
  return savedAt;
}
