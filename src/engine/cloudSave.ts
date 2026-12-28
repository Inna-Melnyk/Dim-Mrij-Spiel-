import { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { GameState } from '../types/game';
import { hydrateGameState } from './gameLogic';
import { hasMeaningfulProgress, isUntouchedFreshState, isValidRawSave, keepBeforeTownCopy } from './persistence';

const PRIMARY_SLOT_ID = 'primary';

/** The town travels as one string: as nested maps its homes would use up the document's index limit */
type CloudGameState = GameState & { townJson?: string };

function packTown(state: GameState): CloudGameState {
  const { town, ...rest } = state;
  return town ? { ...rest, townJson: JSON.stringify(town) } : rest;
}

export function unpackTown(raw: CloudGameState): GameState {
  const { townJson, ...rest } = raw;
  if (!townJson) return rest;
  // A town that can't be read must not pass as a save without one: that would drop the other families
  return { ...rest, town: JSON.parse(townJson) as GameState['town'] };
}

/**
 * Recursively strips undefined values and non-finite numbers so native Firestore writes never fail.
 */
function stripUndefinedDeep<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return 0 as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === undefined) continue;
    out[k] = stripUndefinedDeep(v);
  }
  return out as T;
}

function clampString(raw: string | null | undefined, fallback: string, maxLen: number): string {
  const trimmed = (raw ?? '').trim();
  const safe = trimmed.length > 0 ? trimmed : fallback;
  return safe.slice(0, maxLen);
}

/**
 * Prepares a compact, schema-compliant native Map/List representation of GameState
 * guaranteed to satisfy firebase-blueprint.json and firestore.rules volumetric bounds.
 */
export function sanitizeGameStateForCloud(state: GameState): GameState {
  const houseName = clampString(state.house?.name, 'Сонячна Оселя', 80);
  const safeDay = Math.max(1, Math.min(99999, Math.floor(Number(state.day) || 1)));
  const safeMoney = Math.max(0, Math.min(999999999, Math.round(Number(state.money) || 0)));

  const compactSims = state.sims.slice(0, 24).map((s) => ({
    ...s,
    // Strip transient walking waypoints to keep cloud document compact
    path: [],
  }));

  const cleaned: GameState = {
    ...state,
    version: 3,
    day: safeDay,
    money: safeMoney,
    sims: compactSims,
    relationships: (state.relationships ?? []).slice(0, 200),
    friends: (state.friends ?? []).slice(0, 30),
    unlockedAchievementIds: (state.unlockedAchievementIds ?? []).slice(0, 100),
    completedScenarioIds: (state.completedScenarioIds ?? []).slice(0, 100),
    customScenarios: (state.customScenarios ?? []).slice(0, 30),
    house: {
      ...state.house,
      name: houseName,
      furniture: (state.house.furniture ?? []).slice(0, 200),
      walls: (state.house.walls ?? []).slice(0, 350),
      pictures: state.house.pictures?.slice(0, 60),
      floorTiles: state.house.floorTiles ?? {},
    },
  };

  return stripUndefinedDeep(packTown(cleaned));
}

export function buildCloudFingerprint(state: GameState): string {
  return JSON.stringify({
    d: state.day,
    t: Math.floor(state.timeOfDay * 4), // quarter-hour resolution so tick jitter doesn't trigger extra writes
    m: state.money,
    w: state.weather,
    h: state.house,
    s: state.sims.map((s) => ({
      id: s.id,
      n: s.name,
      a: s.appearance,
      c: s.careerId,
      cl: s.careerLevel,
      cp: Math.round(s.careerPerformance ?? 0),
      sk: s.skills,
      tr: s.traits,
      mem: s.memories?.length ?? 0,
      nd: [
        Math.round(s.needs.energy / 5),
        Math.round(s.needs.hunger / 5),
        Math.round(s.needs.bladder / 5),
        Math.round(s.needs.fun / 5),
        Math.round(s.needs.social / 5),
        Math.round(s.needs.hygiene / 5),
        Math.round(s.needs.comfort / 5),
      ],
    })),
    r: state.relationships,
    st: state.stats,
    ua: state.unlockedAchievementIds,
    cs: state.completedScenarioIds,
    ac: state.activeScenarioId,
    tw: state.town?.activeId,
    td: state.town?.decor,
    tv: Object.keys(state.town?.vacant ?? {}),
    // Parked families stand still: who they are and where they live is all that can change
    hh: state.town?.households.map((h) => [h.id, h.name, h.lotId, h.parked?.day, h.parked?.timeOfDay, h.parked?.money]),
    cus: state.customScenarios,
  });
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = clampString(user.displayName || user.email?.split('@')[0], 'Гравець', 80);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const data = snap.data();
    if (data?.displayName !== displayName) {
      try {
        await updateDoc(ref, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }
}

export interface CloudSaveResult {
  state: GameState;
  clientSavedAt: number;
  updatedAtMs: number;
}

export async function loadCloudSave(user: User): Promise<CloudSaveResult | null> {
  await ensureUserProfile(user);

  const path = `users/${user.uid}/saves/${PRIMARY_SLOT_ID}`;
  const ref = doc(db, 'users', user.uid, 'saves', PRIMARY_SLOT_ID);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    return null;
  }

  const data = snap.data();
  if (!isValidRawSave(data?.gameState)) {
    return null;
  }
  const rawState = unpackTown(data.gameState);
  void keepBeforeTownCopy(rawState);

  const updatedAtTs = data?.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0;
  const clientSavedAt =
    typeof data?.clientSavedAt === 'number' && Number.isFinite(data.clientSavedAt)
      ? data.clientSavedAt
      : updatedAtTs;

  const hydrated = hydrateGameState({
    ...rawState,
    lastSavedAt: Math.max(clientSavedAt, updatedAtTs, rawState.lastSavedAt ?? 0),
  });

  return {
    state: hydrated,
    clientSavedAt,
    updatedAtMs: updatedAtTs || clientSavedAt,
  };
}

export async function saveCloudGame(
  user: User,
  state: GameState,
  options?: { force?: boolean; knownDocExists?: boolean }
): Promise<{ savedAt: number; docExists: boolean; skipped?: boolean }> {
  await ensureUserProfile(user);

  const path = `users/${user.uid}/saves/${PRIMARY_SLOT_ID}`;
  const ref = doc(db, 'users', user.uid, 'saves', PRIMARY_SLOT_ID);
  const sanitized = sanitizeGameStateForCloud(state);
  const savedAt = Date.now();
  sanitized.lastSavedAt = savedAt;

  let docExists = options?.knownDocExists;
  if (docExists === undefined || !options?.force) {
    try {
      const existingSnap = await getDoc(ref);
      docExists = existingSnap.exists();
      if (docExists && !options?.force) {
        const existingState = existingSnap.data()?.gameState;
        if (
          isValidRawSave(existingState) &&
          hasMeaningfulProgress(unpackTown(existingState)) &&
          isUntouchedFreshState(sanitized)
        ) {
          return { savedAt, docExists: true, skipped: true };
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  const mutableFields = {
    version: 3,
    houseName: sanitized.house.name,
    day: sanitized.day,
    money: sanitized.money,
    simCount: sanitized.sims.length,
    clientSavedAt: savedAt,
    gameState: sanitized,
    updatedAt: serverTimestamp(),
  };

  if (docExists) {
    try {
      await updateDoc(ref, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        ownerId: user.uid,
        slotId: PRIMARY_SLOT_ID,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { savedAt, docExists: true };
}
