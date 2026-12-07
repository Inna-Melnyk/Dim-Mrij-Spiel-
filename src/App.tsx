import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChefHat,
  Code2,
  Droplets,
  Flag,
  Flame,
  Hammer,
  Heart,
  Home,
  ListChecks,
  Lock,
  Palette,
  Settings,
  Shirt,
  Smile,
  Sparkles,
  Sprout,
  Tag,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { soundEngine } from './audio/soundEngine';
import { BuildPanel } from './ui/build/BuildPanel';
import { MAX_CATCHUP_REAL_SEC, MAX_REAL_STEP_SEC } from './engine/gameTime';
import { CasDrawer } from './components/CasDrawer';
import { CommunityDrawer } from './components/CommunityDrawer';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls';
import { ProgressionDrawer } from './components/ProgressionDrawer';
import { BuildToolState, SceneViewport } from './components/SceneViewport';
import { clampLotX, clampLotZ } from './engine/lot';
import { ActionQueueHud } from './components/ActionQueueHud';
import {
  LoggedNotification,
  NotificationBell,
  NotificationPanel,
  ToastStack,
} from './components/NotificationCenter';
import { ScenariosDrawer } from './components/ScenariosDrawer';
import { CloudSyncStatus, SettingsDrawer } from './components/SettingsDrawer';
import { LiveHud } from './ui/hud/LiveHud';
import { TopViewControls } from './ui/hud/TopViewControls';
import { WorldRail } from './ui/hud/WorldRail';
import { buildCloudFingerprint, loadCloudSave, saveCloudGame } from './engine/cloudSave';
import { isUntouchedFreshState } from './engine/persistence';
import { auth, googleProvider, isQuotaExceededError } from './firebase';
import {
  CATALOG_MAP,
  FLOOR_STYLES,
  GARDEN_CROPS,
  MEAL_RECIPES,
  PAINTING_STYLES,
  PROGRAMMING_PROJECTS,
  SOCIAL_INTERACTIONS,
  WALL_STYLES,
} from './data/catalog';
import { createEmptySkills, createInitialGameState, GAME_EVENTS } from './data/content';
import {
  appendMemory,
  buildCookAndEatActions,
  calculateComputerProjectDetails,
  calculateCropDetails,
  calculatePaintingDetails,
  cancelSimCurrentAction,
  cancelSimQueuedAction,
  canPlaceFurniture,
  decodeHouseBlueprint,
  encodeFloorTileValue,
  enqueueSimActions,
  findBestSeatForTv,
  findSmartRotatedPlacement,
  getActiveHouse,
  getActiveScenario,
  getCareerDef,
  getCareerLevelDef,
  getCropQualityLabel,
  getFamilyRoleLabel,
  getFurnitureCenterWorld,
  getInteractionSpot,
  getMealQualityLabel,
  getPaintingQualityLabel,
  getProjectQualityLabel,
  getRelationship,
  getRelationshipStatus,
  getScenarioGoalProgress,
  hasLocalSaveLoaded,
  hydrateGameState,
  loadGameState,
  loadRecoveredGameState,
  makePairKey,
  saveGameState,
  stepSimulation,
} from './engine/gameLogic';
import {
  ActiveDrawer,
  CameraPreset,
  CareerId,
  CropTypeId,
  FloatingFeedback,
  FriendProfile,
  FurnitureInteraction,
  GameEvent,
  GameMode,
  GameScenario,
  GameState,
  HouseLayout,
  MaterialFinishId,
  MealRecipeId,
  NotificationToast,
  PaintingStyleId,
  ProgrammingProjectTypeId,
  SimAction,
  SimCharacter,
  SocialInteractionDef,
  SocialTone,
  WallDisplayMode,
  WeatherType,
} from './types/game';

interface ContextMenuState {
  kind: 'furniture' | 'sim' | 'self';
  title: string;
  subtitle: string;
  screenX: number;
  screenY: number;
  furnitureId?: string;
  interactions?: FurnitureInteraction[];
  targetSimId?: string;
}

interface SelfInteractionDef {
  id: string;
  label: string;
  nightLabel?: string;
  hint: string;
  durationSec: number;
  animation: SimAction['animation'];
  needEffects: SimAction['needEffects'];
  skillGain?: SimAction['skillGain'];
  statKey?: SimAction['statKey'];
  outdoorSpot?: boolean;
  moodlet: NonNullable<SimAction['selfMoodlet']>;
}

const SELF_INTERACTIONS: SelfInteractionDef[] = [
  {
    id: 'self_meditate',
    label: 'Помедитувати',
    hint: '+Комфорт · +Енергія · Логіка',
    durationSec: 6,
    animation: 'meditate',
    needEffects: { comfort: 28, energy: 16, fun: 10 },
    skillGain: { skill: 'logic', xp: 18 },
    moodlet: { emotion: 'confident', label: 'Внутрішній спокій', durationHours: 4 },
  },
  {
    id: 'self_jog_workout',
    label: 'Зробити зарядку',
    hint: '+Фітнес · +Розваги · Надворі',
    durationSec: 6.5,
    animation: 'workout',
    needEffects: { fun: 18, comfort: 8, energy: -8, hygiene: -10 },
    skillGain: { skill: 'fitness', xp: 24 },
    statKey: 'workoutsDone',
    outdoorSpot: true,
    moodlet: { emotion: 'excited', label: 'Приплив бадьорості', durationHours: 4 },
  },
  {
    id: 'self_sky_gaze',
    label: 'Подивитися на хмари',
    nightLabel: 'Помилуватися зорями',
    hint: '+Розваги · +Комфорт · Творчість',
    durationSec: 6,
    animation: 'stargaze',
    needEffects: { fun: 26, comfort: 22 },
    skillGain: { skill: 'creativity', xp: 16 },
    outdoorSpot: true,
    moodlet: { emotion: 'happy', label: 'Мрійливий настрій', durationHours: 4.5 },
  },
  {
    id: 'self_dance',
    label: 'Потанцювати для настрою',
    hint: '+Розваги · +Комфорт',
    durationSec: 5.5,
    animation: 'dance',
    needEffects: { fun: 30, comfort: 12, energy: -5 },
    moodlet: { emotion: 'happy', label: 'Веселий ритм', durationHours: 3.5 },
  },
  {
    id: 'self_sing',
    label: 'Наспівати мелодію',
    hint: '+Музика · +Розваги',
    durationSec: 5.5,
    animation: 'play',
    needEffects: { fun: 20, comfort: 10 },
    skillGain: { skill: 'music', xp: 22 },
    moodlet: { emotion: 'excited', label: 'Творче натхнення', durationHours: 3.5 },
  },
  {
    id: 'self_speech',
    label: 'Потренувати промову',
    hint: '+Харизма · +Впевненість',
    durationSec: 5.5,
    animation: 'talk',
    needEffects: { fun: 14, social: 10 },
    skillGain: { skill: 'charisma', xp: 22 },
    moodlet: { emotion: 'confident', label: 'Впевненість у собі', durationHours: 4 },
  },
  {
    id: 'self_breathe',
    label: 'Заспокоїтись і перевести подих',
    hint: '+Комфорт · +Енергія',
    durationSec: 4,
    animation: 'meditate',
    needEffects: { comfort: 24, energy: 12 },
    moodlet: { emotion: 'happy', label: 'Спокійний настрій', durationHours: 3 },
  },
];

const SOCIAL_TONE_TABS: Array<{ id: SocialTone; label: string }> = [
  { id: 'friendly', label: 'Дружні' },
  { id: 'funny', label: 'Веселі' },
  { id: 'romantic', label: 'Романтика' },
  { id: 'conflict', label: 'Суперечка' },
];

/** Furniture with a mirror where a Sim can change appearance. */
const MIRROR_ITEM_IDS = ['vanity_sink', 'dresser_vanity', 'bath_mirror', 'wardrobe_oak'];

const WALL_MODES: WallDisplayMode[] = ['cutaway', 'low', 'full', 'roof'];
const CAMERA_PRESETS: CameraPreset[] = ['isometric', 'closeup', 'topdown', 'garden'];
const WEATHERS: WeatherType[] = ['sunny', 'cloudy', 'rain'];

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function App() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [mode, setMode] = useState<GameMode>('live');
  const [wallMode, setWallMode] = useState<WallDisplayMode>('cutaway');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [muted, setMuted] = useState(false);

  const [buildTool, setBuildTool] = useState<BuildToolState>({
    kind: 'select',
    rotation: 0,
  });
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [socialToneTab, setSocialToneTab] = useState<SocialTone>('friendly');
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [notifLog, setNotifLog] = useState<LoggedNotification[]>([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifOpenRef = useRef(false);
  notifOpenRef.current = notifOpen;
  const [floatingFeedbacks, setFloatingFeedbacks] = useState<FloatingFeedback[]>([]);
  const [buildUndoStack, setBuildUndoStack] = useState<Array<{ house: HouseLayout; money: number }>>([]);
  const [buildRedoStack, setBuildRedoStack] = useState<Array<{ house: HouseLayout; money: number }>>([]);

  const stateRef = useRef(state);
  stateRef.current = state;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const cloneHouse = (h: HouseLayout): HouseLayout => JSON.parse(JSON.stringify(h)) as HouseLayout;

  const pushBuildSnapshot = useCallback(() => {
    const cur = stateRef.current;
    const snap = { house: cloneHouse(cur.house), money: cur.money };
    setBuildUndoStack((prev) => [...prev.slice(-29), snap]);
    setBuildRedoStack([]);
  }, []);

  const handleBuildUndo = useCallback(() => {
    setBuildUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const cur = stateRef.current;
      const redoSnap = { house: cloneHouse(cur.house), money: cur.money };
      setBuildRedoStack((rPrev) => [...rPrev.slice(-29), redoSnap]);
      soundEngine.playTap();
      const nextState: GameState = { ...cur, house: last.house, money: last.money };
      stateRef.current = nextState;
      setState(nextState);
      setBuildTool({ kind: 'select', rotation: 0 });
      setSelectedFurnitureId((selId) =>
        selId && last.house.furniture.some((f) => f.instanceId === selId) ? selId : null
      );
      return prev.slice(0, -1);
    });
  }, []);

  const handleBuildRedo = useCallback(() => {
    setBuildRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      const cur = stateRef.current;
      const undoSnap = { house: cloneHouse(cur.house), money: cur.money };
      setBuildUndoStack((uPrev) => [...uPrev.slice(-29), undoSnap]);
      soundEngine.playTap();
      const nextState: GameState = { ...cur, house: next.house, money: next.money };
      stateRef.current = nextState;
      setState(nextState);
      setBuildTool({ kind: 'select', rotation: 0 });
      setSelectedFurnitureId((selId) =>
        selId && next.house.furniture.some((f) => f.instanceId === selId) ? selId : null
      );
      return prev.slice(0, -1);
    });
  }, []);

  const pushToast = useCallback(
    (title: string, subtitle?: string, kind: NotificationToast['kind'] = 'info') => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cur = stateRef.current;
      // Every notification goes to the board (newest first, capped)
      setNotifLog((prev) =>
        [{ id, title, subtitle, kind, day: cur.day, clock: formatClock(cur.timeOfDay) }, ...prev].slice(0, 80)
      );
      if (notifOpenRef.current) return; // the board is open: no pop-up needed
      setNotifUnread((n) => n + 1);
      // Short pop-up that vanishes almost immediately
      setToasts((prev) => [...prev.slice(-1), { id, title, subtitle, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, kind === 'warning' ? 2400 : 1800);
    },
    []
  );

  const pushFeedbacks = useCallback((items: FloatingFeedback[]) => {
    if (items.length === 0) return;
    const now = performance.now();
    setFloatingFeedbacks((prev) => [
      ...prev.filter((f) => now - f.createdAt < 2500).slice(-10),
      ...items,
    ]);
  }, []);

  // The one game clock driver: every 100 ms the real time since the last tick is handed to
  // stepSimulation, which turns it into game minutes (1 s = 1 game minute at 1x) and moves
  // the clock, needs and actions together. Nothing else keeps its own timer for game time.
  // Auto-pauses in Build Mode.
  useEffect(() => {
    let lastTime = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Prune expired floating feedback badges cleanly
      setFloatingFeedbacks((prev) => {
        if (prev.length === 0) return prev;
        const alive = prev.filter((f) => now - f.createdAt < 2500);
        return alive.length === prev.length ? prev : alive;
      });

      if (stateRef.current.speed === 0 || modeRef.current === 'build') return;

      // A busy frame can delay this tick; cover the whole real gap in sub-steps so the game clock
      // never falls behind real time (capped, so a sleeping tab does not fast-forward the day).
      let remaining = Math.min(dt, MAX_CATCHUP_REAL_SEC);
      let next = stateRef.current;
      let celebrated = false;
      const events: ReturnType<typeof stepSimulation>['events'] = [];
      const feedbacks: FloatingFeedback[] = [];
      while (remaining > 1e-6) {
        const slice = Math.min(remaining, MAX_REAL_STEP_SEC);
        remaining -= slice;
        const res = stepSimulation(next, slice);
        next = res.state;
        celebrated = celebrated || res.celebrated;
        events.push(...res.events);
        feedbacks.push(...res.feedbacks);
      }
      stateRef.current = next;
      setState(next);

      if (celebrated) soundEngine.playCelebrate();
      if (events.length > 0) {
        events.forEach((ev) => pushToast(ev.title, ev.subtitle, ev.kind));
      }
      if (feedbacks.length > 0) {
        pushFeedbacks(feedbacks);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [pushToast, pushFeedbacks]);

  const [lastSavedAt, setLastSavedAt] = useState<number>(() => state.lastSavedAt || Date.now());
  // Block automatic writes until async IndexedDB/Cache recovery completes so a fresh startup never overwrites an existing backup
  const storageReadyRef = useRef(false);

  // Firebase Auth + Firestore Cloud Save state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('signed_out');
  const [cloudSavedAt, setCloudSavedAt] = useState<number | null>(null);
  const [cloudErrorMsg, setCloudErrorMsg] = useState<string | null>(null);
  const cloudUserRef = useRef<User | null>(null);
  cloudUserRef.current = cloudUser;
  const cloudDocExistsRef = useRef<boolean | undefined>(undefined);
  const cloudInitialSyncDoneRef = useRef(false);
  const lastCloudFingerprintRef = useRef<string>('');
  const cloudSyncInFlightRef = useRef(false);

  const persistNow = useCallback((snapshot?: GameState, options?: { force?: boolean }) => {
    if (!storageReadyRef.current && !options?.force) return;
    const target = snapshot ?? stateRef.current;
    const ts = saveGameState(target, options);
    setLastSavedAt(ts);
  }, []);

  const syncToCloudNow = useCallback(
    async (snapshot?: GameState, options?: { force?: boolean; silent?: boolean }) => {
      const user = cloudUserRef.current;
      if (!user) return;
      if (!options?.force && !cloudInitialSyncDoneRef.current) return;
      if (cloudSyncInFlightRef.current && !options?.force) return;

      const target = snapshot ?? stateRef.current;
      const fp = buildCloudFingerprint(target);
      if (!options?.force && fp === lastCloudFingerprintRef.current) return;

      cloudSyncInFlightRef.current = true;
      setCloudStatus('syncing');
      setCloudErrorMsg(null);
      try {
        const res = await saveCloudGame(user, target, {
          force: options?.force,
          knownDocExists: cloudDocExistsRef.current,
        });
        cloudDocExistsRef.current = res.docExists;
        if (!res.skipped) {
          lastCloudFingerprintRef.current = fp;
          setCloudSavedAt(res.savedAt);
        }
        setCloudStatus('synced');
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setCloudStatus('quota');
          setCloudErrorMsg(
            'Денний ліміт хмарних збережень вичерпано. Локальне збереження працює.'
          );
          if (!options?.silent) {
            pushToast('Ліміт хмарної бази', 'Локальне збереження активне', 'warning');
          }
        } else {
          setCloudStatus('error');
          setCloudErrorMsg('Не вдалося синхронізувати з хмарою. Спробуйте пізніше.');
        }
      } finally {
        cloudSyncInFlightRef.current = false;
      }
    },
    [pushToast]
  );

  const handleLoadFromCloud = useCallback(
    async (userOverride?: User, opts?: { silentIfMissing?: boolean }) => {
      const user = userOverride ?? cloudUserRef.current;
      if (!user) return;
      setCloudStatus('syncing');
      setCloudErrorMsg(null);
      try {
        const remote = await loadCloudSave(user);
        if (remote) {
          cloudDocExistsRef.current = true;
          storageReadyRef.current = true;
          stateRef.current = remote.state;
          setState(remote.state);
          const localTs = saveGameState(remote.state, { force: true });
          setLastSavedAt(remote.state.lastSavedAt || localTs);
          setCloudSavedAt(remote.updatedAtMs || Date.now());
          lastCloudFingerprintRef.current = buildCloudFingerprint(remote.state);
          setCloudStatus('synced');
          pushToast(
            'Хмарне збереження завантажено',
            `День ${remote.state.day} · Дім «${remote.state.house.name}»`,
            'success'
          );
        } else {
          cloudDocExistsRef.current = false;
          setCloudStatus('synced');
          if (!opts?.silentIfMissing) {
            pushToast('У хмарі ще немає збережень', 'Збережіть поточний прогрес у хмару', 'info');
          }
        }
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setCloudStatus('quota');
          setCloudErrorMsg('Денний ліміт хмарної бази вичерпано.');
        } else {
          setCloudStatus('error');
          setCloudErrorMsg('Помилка завантаження збереження з хмари.');
        }
      }
    },
    [pushToast]
  );

  const handleSignInCloud = useCallback(async () => {
    setCloudErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        const msg = 'Браузер заблокував вікно входу Google. Дозвольте спливні вікна в Safari.';
        setCloudErrorMsg(msg);
        pushToast('Вікно входу заблоковано', 'Дозвольте спливні вікна у Safari', 'warning');
      } else {
        setCloudErrorMsg('Не вдалося увійти через Google. Спробуйте ще раз.');
        pushToast('Помилка входу', 'Спробуйте увійти через Google ще раз', 'warning');
      }
    }
  }, [pushToast]);

  const handleSignOutCloud = useCallback(async () => {
    try {
      await signOut(auth);
      cloudDocExistsRef.current = undefined;
      cloudInitialSyncDoneRef.current = false;
      lastCloudFingerprintRef.current = '';
      setCloudSavedAt(null);
      setCloudStatus('signed_out');
      setCloudErrorMsg(null);
      pushToast('Вийшли з хмарного акаунта', 'Локальне автозбереження продовжує працювати', 'info');
    } catch {
      // Ignore sign out error
    }
  }, [pushToast]);

  // Listen to Firebase Auth state & reconcile cloud save on sign-in / reload
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCloudUser(user);
      cloudUserRef.current = user;
      if (!user) {
        cloudDocExistsRef.current = undefined;
        cloudInitialSyncDoneRef.current = false;
        lastCloudFingerprintRef.current = '';
        setCloudStatus('signed_out');
        setCloudSavedAt(null);
        return;
      }

      setCloudStatus('syncing');
      setCloudErrorMsg(null);
      try {
        const remote = await loadCloudSave(user);
        if (!active) return;

        const local = stateRef.current;
        if (remote) {
          cloudDocExistsRef.current = true;
          const localFresh = isUntouchedFreshState(local);
          const remoteNewer =
            remote.clientSavedAt > (local.lastSavedAt ?? 0) + 1500 ||
            remote.state.day > local.day;

          if (localFresh || remoteNewer) {
            storageReadyRef.current = true;
            stateRef.current = remote.state;
            setState(remote.state);
            const localTs = saveGameState(remote.state, { force: true });
            setLastSavedAt(remote.state.lastSavedAt || localTs);
            setCloudSavedAt(remote.updatedAtMs || Date.now());
            lastCloudFingerprintRef.current = buildCloudFingerprint(remote.state);
            cloudInitialSyncDoneRef.current = true;
            setCloudStatus('synced');
            pushToast(
              'Хмарне збереження завантажено',
              `День ${remote.state.day} · Дім «${remote.state.house.name}»`,
              'success'
            );
            return;
          }
        } else {
          cloudDocExistsRef.current = false;
        }

        // Either cloud slot is empty or local save is strictly newer: back up local to cloud
        cloudInitialSyncDoneRef.current = true;
        const uploadRes = await saveCloudGame(user, stateRef.current, {
          force: !remote,
          knownDocExists: Boolean(remote),
        });
        if (!active) return;
        cloudDocExistsRef.current = uploadRes.docExists;
        lastCloudFingerprintRef.current = buildCloudFingerprint(stateRef.current);
        setCloudSavedAt(uploadRes.savedAt);
        setCloudStatus('synced');
        pushToast(
          'Хмарне збереження увімкнено',
          `Синхронізовано дім «${stateRef.current.house.name}»`,
          'success'
        );
      } catch (err) {
        if (!active) return;
        cloudInitialSyncDoneRef.current = true;
        if (isQuotaExceededError(err)) {
          setCloudStatus('quota');
          setCloudErrorMsg('Денний ліміт хмарної бази вичерпано.');
        } else {
          setCloudStatus('error');
          setCloudErrorMsg('Не вдалося синхронізувати з хмарою.');
        }
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [pushToast]);

  // Recover from IndexedDB / Cache Storage backup if localStorage was cleared or is older than backup
  useEffect(() => {
    let cancelled = false;
    const localSnapshot = hasLocalSaveLoaded() ? stateRef.current : null;
    loadRecoveredGameState(localSnapshot)
      .then((recovered) => {
        if (cancelled) return;
        storageReadyRef.current = true;
        if (!recovered) return;
        // If cloud save already loaded a newer save, don't roll back to older local backup
        if (
          cloudInitialSyncDoneRef.current &&
          (stateRef.current.lastSavedAt ?? 0) > (recovered.lastSavedAt ?? 0)
        ) {
          return;
        }
        stateRef.current = recovered;
        setState(recovered);
        const ts = saveGameState(recovered, { force: true });
        setLastSavedAt(recovered.lastSavedAt || ts);
        pushToast(
          'Прогрес відновлено',
          `День ${recovered.day} · Дім «${recovered.house.name}»`,
          'info'
        );
      })
      .catch(() => {
        if (!cancelled) storageReadyRef.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  // Immediate debounced local save + quota-friendly debounced cloud sync (6s) on structural changes
  const houseRef = state.house;
  const simsCount = state.sims.length;
  const moneySnap = state.money;
  useEffect(() => {
    const localTimer = window.setTimeout(() => {
      if (!storageReadyRef.current) return;
      persistNow(stateRef.current);
    }, 220);
    const cloudTimer = window.setTimeout(() => {
      if (!cloudUserRef.current || !cloudInitialSyncDoneRef.current) return;
      void syncToCloudNow(stateRef.current, { silent: true });
    }, 6000);
    return () => {
      window.clearTimeout(localTimer);
      window.clearTimeout(cloudTimer);
    };
  }, [
    houseRef,
    simsCount,
    moneySnap,
    state.relationships,
    state.selectedSimId,
    state.day,
    persistNow,
    syncToCloudNow,
  ]);

  // Periodic offline auto-save every 2.5s + low-frequency cloud sync every 25s (only on actual delta)
  useEffect(() => {
    const saveTimer = window.setInterval(() => {
      if (!storageReadyRef.current) return;
      persistNow(stateRef.current);
    }, 2500);
    const cloudTimer = window.setInterval(() => {
      if (!cloudUserRef.current || !cloudInitialSyncDoneRef.current) return;
      void syncToCloudNow(stateRef.current, { silent: true });
    }, 25000);
    const flush = () => {
      if (!storageReadyRef.current) return;
      saveGameState(stateRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flush();
        if (cloudUserRef.current && cloudInitialSyncDoneRef.current) {
          void syncToCloudNow(stateRef.current, { silent: true });
        }
      }
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(saveTimer);
      window.clearInterval(cloudTimer);
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistNow, syncToCloudNow]);

  // Keyboard shortcuts (Ctrl+Z undo, Ctrl+Y redo, R rotate, Space pause, Escape close, Delete furniture)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && mode === 'build') {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleBuildUndo();
          return;
        }
        if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
          e.preventDefault();
          handleBuildRedo();
          return;
        }
      }
      if (e.key.toLowerCase() === 'r' && mode === 'build') {
        setBuildTool((prev) => ({
          ...prev,
          rotation: ((prev.rotation + 1) % 4) as 0 | 1 | 2 | 3,
        }));
      } else if (e.key === ' ' && mode === 'live') {
        e.preventDefault();
        setState((prev) => ({ ...prev, speed: prev.speed === 0 ? 1 : 0 }));
      } else if (e.key === 'Escape') {
        setContextMenu(null);
        setActiveDrawer(null);
        setSelectedFurnitureId(null);
        setBuildTool({ kind: 'select', rotation: 0 });
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        mode === 'build' &&
        !activeDrawer &&
        selectedFurnitureId
      ) {
        const cur = stateRef.current;
        const target = cur.house.furniture.find((f) => f.instanceId === selectedFurnitureId);
        if (target) {
          pushBuildSnapshot();
          const item = CATALOG_MAP[target.catalogId];
          const refund = item ? Math.round(item.price * 0.75) : 50;
          soundEngine.playSell();
          setState((prev) => ({
            ...prev,
            money: prev.money + refund,
            house: {
              ...prev.house,
              furniture: prev.house.furniture.filter((f) => f.instanceId !== target.instanceId),
            },
          }));
          setSelectedFurnitureId(null);
          setBuildTool({ kind: 'select', rotation: 0 });
          pushToast(`Видалено: ${item?.name ?? 'Предмет'}`, `Повернено +§${refund}`, 'info');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, activeDrawer, selectedFurnitureId, pushToast, pushBuildSnapshot, handleBuildUndo, handleBuildRedo]);

  const activeHouse = useMemo(() => getActiveHouse(state), [state]);
  const activeScenario = useMemo(() => getActiveScenario(state), [state]);
  // A finished event whose reward has not been collected yet: shown as a dot on the events icon
  const eventsReady = useMemo(
    () =>
      GAME_EVENTS.some(
        (ev) =>
          !state.claimedEventIds.includes(ev.id) && ev.tasks.every((t) => state.stats[t.statType] >= t.target)
      ),
    [state.claimedEventIds, state.stats]
  );
  const activeSim = useMemo(
    () => state.sims.find((s) => s.id === state.selectedSimId) ?? state.sims[0],
    [state.sims, state.selectedSimId]
  );

  const selectedFurniture = useMemo(
    () =>
      selectedFurnitureId
        ? state.house.furniture.find((f) => f.instanceId === selectedFurnitureId) ?? null
        : null,
    [state.house.furniture, selectedFurnitureId]
  );

  // Enqueue one or more actions onto a Sim WITHOUT interrupting their current action!
  const enqueueForSim = useCallback(
    // The label is kept for callers; the queue itself is shown as pictograms, so no toast is needed.
    (simId: string, actions: SimAction[], _queueNoticeLabel?: string) => {
      if (actions.length === 0) return;
      setState((prev) => {
        const house = getActiveHouse(prev);
        return {
          ...prev,
          sims: prev.sims.map((s) =>
            s.id === simId ? enqueueSimActions(s, actions, house, prev.sims) : s
          ),
        };
      });
    },
    []
  );

  // Mirror / wardrobe: once the Sim has reached it, open the appearance editor (once per action)
  const lookOpenedForRef = useRef<string | null>(null);
  const lookAction = activeSim?.currentAction?.hobbyKind === 'change_look' ? activeSim.currentAction : null;
  const lookArrived = Boolean(lookAction && lookAction.elapsedSec > 0);
  useEffect(() => {
    if (!lookAction || !lookArrived || lookOpenedForRef.current === lookAction.id) return;
    lookOpenedForRef.current = lookAction.id;
    setContextMenu(null);
    setActiveDrawer('cas');
  }, [lookAction, lookArrived]);

  const handleCancelCurrentAction = (simId: string) => {
    soundEngine.playTap();
    setState((prev) => {
      const house = getActiveHouse(prev);
      return {
        ...prev,
        sims: prev.sims.map((s) =>
          s.id === simId ? cancelSimCurrentAction(s, house, prev.sims) : s
        ),
      };
    });
  };

  const handleCancelQueuedAction = (simId: string, actionId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => (s.id === simId ? cancelSimQueuedAction(s, actionId) : s)),
    }));
  };

  // Command active Sim to interact with a furniture object (queued sequentially!)
  const handleRunInteraction = (furnitureId: string, interaction: FurnitureInteraction) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn || !activeSim) return;

    // Watching TV: walk to the nearest sofa/armchair, sit on it, and face the TV
    const tvSeat =
      furn.catalogId === 'tv_console' ? findBestSeatForTv(activeHouse, furn) : undefined;
    const mountFurn = tvSeat ?? furn;
    const spot = getInteractionSpot(mountFurn, activeHouse, activeSim.x, activeSim.z);

    soundEngine.playTap();
    enqueueForSim(
      activeSim.id,
      [
        {
          id: `${interaction.id}_${Date.now()}`,
          label: interaction.label,
          furnitureId: mountFurn.instanceId,
          lookAtFurnitureId: tvSeat ? furn.instanceId : undefined,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: interaction.durationSec,
          elapsedSec: 0,
          needEffects: interaction.needEffects,
          skillGain: interaction.skillGain,
          moneyDelta: interaction.moneyDelta,
          statKey: interaction.statKey,
          animation: tvSeat ? 'sit' : interaction.animation,
        },
      ],
      interaction.label
    );
    setContextMenu(null);
  };

  /** Furniture with a mirror: the Sim walks there, then the appearance editor opens. */
  const handleChangeLookAt = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn || !activeSim) return;
    const spot = getInteractionSpot(furn, activeHouse, activeSim.x, activeSim.z);
    soundEngine.playTap();
    const label = furn.catalogId === 'wardrobe_oak' ? 'Змінити одяг' : 'Змінити зовнішність';
    enqueueForSim(
      activeSim.id,
      [
        {
          id: `change_look_${Date.now()}`,
          label,
          furnitureId: furn.instanceId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 2,
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
          hobbyKind: 'change_look',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  // Progressive Easel Painting handlers (queued sequentially!)
  const handleStartPainting = (furnitureId: string, style: PaintingStyleId) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const def = PAINTING_STYLES.find((p) => p.id === style) ?? PAINTING_STYLES[0];
    if (sim.skills.creativity.level < def.minSkill) {
      pushToast('Потрібен вищий рівень', `Розвиньте Творчість до рівня ${def.minSkill}`, 'warning');
      return;
    }
    const existing = furn.easelState;
    const remainingRatio =
      existing && existing.style === style && existing.progress < 100
        ? Math.max(0.2, 1 - existing.progress / 100)
        : 1;
    const durationSec = Math.max(3, Math.round(def.durationSec * remainingRatio * 10) / 10);
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = `Малювати: ${def.label}`;
    enqueueForSim(
      sim.id,
      [
        {
          id: `paint_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec,
          elapsedSec: 0,
          needEffects: { fun: 34, energy: -6 },
          animation: 'paint',
          hobbyKind: 'paint_easel',
          paintingStyle: style,
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleSellPainting = (furnitureId: string) => {
    const furn = state.house.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn?.easelState || furn.easelState.progress < 100) return;
    const scenario = getActiveScenario(state);
    const mult = scenario?.rules.bonusIncome ? 1.35 : 1.0;
    const salePrice = Math.round(furn.easelState.value * mult);
    const title = furn.easelState.title;
    const qualityLabel = getPaintingQualityLabel(furn.easelState.quality);
    const fc = getFurnitureCenterWorld(furn);

    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      money: prev.money + salePrice,
      stats: { ...prev.stats, moneyEarned: prev.stats.moneyEarned + salePrice },
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, easelState: undefined } : f
        ),
      },
    }));
    pushToast(`Картину продано: +§${salePrice}`, `«${title}» (${qualityLabel}) · Мольберт вільний`, 'reward');
    pushFeedbacks([
      {
        id: `fb_sell_art_${Date.now()}`,
        worldX: fc.x,
        worldY: 1.9,
        worldZ: fc.z,
        text: `+§${salePrice} (${qualityLabel})`,
        color: '#34d399',
        createdAt: performance.now(),
      },
    ]);
    setContextMenu(null);
  };

  const handleClearEasel = (furnitureId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, easelState: undefined } : f
        ),
      },
    }));
    pushToast('Полотно знято', 'Мольберт готовий до нової картини', 'info');
    setContextMenu(null);
  };

  // Progressive Computer Programming Project handlers (queued sequentially!)
  const handleStartCodingProject = (furnitureId: string, projectType: ProgrammingProjectTypeId) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const def = PROGRAMMING_PROJECTS.find((p) => p.id === projectType) ?? PROGRAMMING_PROJECTS[0];
    if (sim.skills.programming.level < def.minSkill) {
      pushToast('Потрібен вищий рівень', `Розвиньте Програмування до рівня ${def.minSkill}`, 'warning');
      return;
    }
    const existing = furn.computerState;
    const remainingRatio =
      existing && existing.projectType === projectType && existing.progress < 100
        ? Math.max(0.18, 1 - existing.progress / 100)
        : 1;
    const durationSec = Math.max(3.5, Math.round(def.durationSec * remainingRatio * 10) / 10);
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = `Розробка: ${def.label}`;
    enqueueForSim(
      sim.id,
      [
        {
          id: `code_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec,
          elapsedSec: 0,
          needEffects: { fun: 12, energy: -8, comfort: 8 },
          animation: 'type',
          hobbyKind: 'code_project',
          projectType,
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleSellCodingProject = (furnitureId: string) => {
    const furn = state.house.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn?.computerState || furn.computerState.progress < 100) return;
    const scenario = getActiveScenario(state);
    const mult = scenario?.rules.bonusIncome ? 1.35 : 1.0;
    const salePrice = Math.round(furn.computerState.value * mult);
    const title = furn.computerState.title;
    const qualityLabel = getProjectQualityLabel(furn.computerState.quality);
    const fc = getFurnitureCenterWorld(furn);

    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      money: prev.money + salePrice,
      stats: { ...prev.stats, moneyEarned: prev.stats.moneyEarned + salePrice },
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, computerState: undefined } : f
        ),
      },
    }));
    pushToast(`Проєкт продано: +§${salePrice}`, `«${title}» (${qualityLabel})`, 'reward');
    pushFeedbacks([
      {
        id: `fb_sell_pc_${Date.now()}`,
        worldX: fc.x,
        worldY: 1.9,
        worldZ: fc.z,
        text: `+§${salePrice} (${qualityLabel})`,
        color: '#38bdf8',
        createdAt: performance.now(),
      },
    ]);
    setContextMenu(null);
  };

  const handleClearCodingProject = (furnitureId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, computerState: undefined } : f
        ),
      },
    }));
    pushToast('Проєкт видалено', 'Комп’ютер готовий до нової розробки', 'info');
    setContextMenu(null);
  };

  // Realistic multi-step Cooking & Dining handlers
  const handleCookAndEatRecipe = (
    recipeId: MealRecipeId,
    options?: { preferredFridgeId?: string; preferredStoveId?: string; preferredDiningId?: string }
  ) => {
    const sim = activeSim;
    if (!sim) return;
    const recipe = MEAL_RECIPES.find((r) => r.id === recipeId) ?? MEAL_RECIPES[0];
    if (sim.skills.cooking.level < recipe.minSkill) {
      pushToast('Потрібен вищий рівень', `Розвиньте Кулінарію до рівня ${recipe.minSkill}`, 'warning');
      return;
    }
    const actions = buildCookAndEatActions(activeHouse, recipe, options);
    if (actions.length === 0) {
      pushToast('Потрібні кухонні меблі', 'Додайте холодильник або плиту в режимі будівництва', 'warning');
      return;
    }
    soundEngine.playTap();
    enqueueForSim(sim.id, actions, `Приготувати та поїсти: ${recipe.label}`);
    setContextMenu(null);
  };

  const handleEatServedMeal = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn?.servedMeal || furn.servedMeal.servingsLeft <= 0 || !sim) return;
    const recipe = MEAL_RECIPES.find((r) => r.id === furn.servedMeal!.recipeId) ?? MEAL_RECIPES[0];
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = `Поїсти: ${furn.servedMeal.dishName}`;
    enqueueForSim(
      sim.id,
      [
        {
          id: `eat_served_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 5.5,
          elapsedSec: 0,
          needEffects: { hunger: recipe.hungerRestore, comfort: 14, fun: 10 },
          animation: 'eat',
          hobbyKind: 'eat_meal',
          recipeId: recipe.id,
          carryProp: 'plate',
          carryColor: furn.servedMeal.color,
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleClearServedMeal = (furnitureId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, servedMeal: undefined } : f
        ),
      },
    }));
    pushToast('Посуд прибрано', 'Стіл знову чистий', 'info');
    setContextMenu(null);
  };

  // Progressive Gardening handlers (queued sequentially!)
  const handlePlantGarden = (furnitureId: string, crop: CropTypeId) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const def = GARDEN_CROPS.find((c) => c.id === crop) ?? GARDEN_CROPS[0];
    if (sim.skills.gardening.level < def.minSkill) {
      pushToast('Потрібен вищий рівень', `Розвиньте Садівництво до рівня ${def.minSkill}`, 'warning');
      return;
    }
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    enqueueForSim(
      sim.id,
      [
        {
          id: `plant_${Date.now()}`,
          label: def.plantLabel,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 4,
          elapsedSec: 0,
          needEffects: { fun: 18, energy: -4 },
          animation: 'garden',
          hobbyKind: 'plant_garden',
          cropType: crop,
        },
      ],
      def.plantLabel
    );
    setContextMenu(null);
  };

  const handleTendGarden = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = 'Полити та доглянути рослини';
    enqueueForSim(
      sim.id,
      [
        {
          id: `tend_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 4.5,
          elapsedSec: 0,
          needEffects: { fun: 20, energy: -5 },
          animation: 'garden',
          hobbyKind: 'tend_garden',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleHarvestGarden = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = 'Зібрати та продати врожай';
    enqueueForSim(
      sim.id,
      [
        {
          id: `harv_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 3.5,
          elapsedSec: 0,
          needEffects: { fun: 26, energy: -3 },
          animation: 'garden',
          hobbyKind: 'harvest_garden',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleClearGarden = (furnitureId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, gardenState: undefined } : f
        ),
      },
    }));
    pushToast('Грядку очищено', 'Можна посадити нову культуру', 'info');
    setContextMenu(null);
  };

  // Floor click handler (walk in Live Mode via action queue + A*, place furniture or paint floor in Build Mode)
  const handleFloorClick = useCallback(
    (gridX: number, gridZ: number, worldX: number, worldZ: number) => {
      setContextMenu(null);

      if (mode === 'live') {
        soundEngine.playTap();
        const clampedX = clampLotX(worldX);
        const clampedZ = clampLotZ(worldZ);
        const curState = stateRef.current;
        enqueueForSim(
          curState.selectedSimId,
          [
            {
              id: `walk_${Date.now()}`,
              label: 'Підійти сюди',
              targetX: clampedX,
              targetZ: clampedZ,
              durationSec: 0.25,
              elapsedSec: 0,
              needEffects: {},
              animation: 'idle',
              isWalkOnly: true,
            },
          ],
          'Підійти сюди'
        );
        return;
      }

      // Build Mode
      if (stateRef.current.visitingFriendId) return;

      if (buildTool.kind === 'select') {
        setSelectedFurnitureId(null);
        return;
      }

      if (buildTool.kind === 'move' && buildTool.movingInstanceId && buildTool.catalogId) {
        const cur = stateRef.current;
        if (
          !canPlaceFurniture(
            cur.house,
            buildTool.catalogId,
            gridX,
            gridZ,
            buildTool.rotation,
            buildTool.movingInstanceId
          )
        ) {
          pushToast('Сюди не можна поставити', 'Заважає стіна або інші меблі — оберіть вільне місце', 'warning');
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        const movedId = buildTool.movingInstanceId;
        setState((prev) => ({
          ...prev,
          house: {
            ...prev.house,
            furniture: prev.house.furniture.map((f) =>
              f.instanceId === movedId
                ? { ...f, gridX, gridZ, rotation: buildTool.rotation }
                : f
            ),
          },
        }));
        setSelectedFurnitureId(movedId);
        setBuildTool({ kind: 'select', rotation: 0 });
        pushToast('Меблі встановлено', 'Предмет надійно закріплено на новому місці', 'success');
        return;
      }

      if (buildTool.kind === 'furniture' && buildTool.catalogId) {
        const item = CATALOG_MAP[buildTool.catalogId];
        if (!item) return;
        const cur = stateRef.current;
        if (cur.money < item.price) {
          pushToast('Недостатньо коштів', `Потрібно §${item.price}`, 'warning');
          return;
        }
        if (!canPlaceFurniture(cur.house, item.id, gridX, gridZ, buildTool.rotation)) {
          pushToast('Сюди не можна поставити', 'Заважає стіна або інші меблі — поверніть (R) або оберіть іншу клітинку', 'warning');
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        const newId = `furn_${Date.now()}`;
        setState((prev) => ({
          ...prev,
          money: prev.money - item.price,
          stats: { ...prev.stats, furnitureBought: prev.stats.furnitureBought + 1 },
          house: {
            ...prev.house,
            furniture: [
              ...prev.house.furniture,
              {
                instanceId: newId,
                catalogId: item.id,
                gridX,
                gridZ,
                rotation: buildTool.rotation,
                color: buildTool.color ?? item.defaultColor,
              },
            ],
          },
        }));
      } else if (buildTool.kind === 'floor' && buildTool.floorStyleId === '__erase__') {
        const cur = stateRef.current;
        const key = `${gridX},${gridZ}`;
        if (!cur.house.floorTiles[key]) return;
        pushBuildSnapshot();
        soundEngine.playSell();
        setState((prev) => {
          const nextTiles = { ...prev.house.floorTiles };
          delete nextTiles[key];
          return {
            ...prev,
            money: prev.money + 10,
            house: { ...prev.house, floorTiles: nextTiles },
          };
        });
      } else if (buildTool.kind === 'floor' && buildTool.floorStyleId) {
        const fl = FLOOR_STYLES.find((f) => f.id === buildTool.floorStyleId);
        if (!fl) return;
        const cur = stateRef.current;
        const key = `${gridX},${gridZ}`;
        const encoded = encodeFloorTileValue(fl.id, buildTool.floorColor);
        if (cur.house.floorTiles[key] === encoded) return;
        if (cur.money < fl.price) {
          pushToast('Недостатньо коштів', `Потрібно §${fl.price}`, 'warning');
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => ({
          ...prev,
          money: prev.money - fl.price,
          house: {
            ...prev.house,
            floorTiles: { ...prev.house.floorTiles, [key]: encoded },
          },
        }));
      }
    },
    [mode, buildTool, pushToast, enqueueForSim, pushBuildSnapshot]
  );

  // Batch single-room swipe-to-paint floor tiles (1 undo step per full swipe stroke!)
  const floorStrokeSnapshottedRef = useRef(false);
  const handleFloorPaintCells = useCallback(
    (cells: Array<{ x: number; z: number }>, isStrokeStart: boolean) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId || cells.length === 0) return;
      if (buildTool.kind !== 'floor' || !buildTool.floorStyleId) return;
      if (isStrokeStart) {
        floorStrokeSnapshottedRef.current = false;
      }

      if (buildTool.floorStyleId === '__erase__') {
        const hasAny = cells.some((c) => Boolean(stateRef.current.house.floorTiles[`${c.x},${c.z}`]));
        if (!hasAny) return;
        if (!floorStrokeSnapshottedRef.current) {
          floorStrokeSnapshottedRef.current = true;
          pushBuildSnapshot();
          soundEngine.playSell();
        }
        setState((prev) => {
          const nextTiles = { ...prev.house.floorTiles };
          let removed = 0;
          for (const c of cells) {
            const key = `${c.x},${c.z}`;
            if (nextTiles[key]) {
              delete nextTiles[key];
              removed += 1;
            }
          }
          if (removed === 0) return prev;
          return {
            ...prev,
            money: prev.money + removed * 10,
            house: { ...prev.house, floorTiles: nextTiles },
          };
        });
        return;
      }

      const fl = FLOOR_STYLES.find((f) => f.id === buildTool.floorStyleId);
      if (!fl) return;
      const encoded = encodeFloorTileValue(fl.id, buildTool.floorColor);
      const needsChange = cells.some(
        (c) => stateRef.current.house.floorTiles[`${c.x},${c.z}`] !== encoded
      );
      if (!needsChange) return;
      if (fl.price > 0 && stateRef.current.money < fl.price) {
        if (isStrokeStart) {
          pushToast('Недостатньо коштів', `Потрібно §${fl.price} за клітинку`, 'warning');
        }
        return;
      }
      if (!floorStrokeSnapshottedRef.current) {
        floorStrokeSnapshottedRef.current = true;
        pushBuildSnapshot();
        soundEngine.playPlace();
      }
      setState((prev) => {
        let remainingMoney = prev.money;
        const nextTiles = { ...prev.house.floorTiles };
        let painted = 0;
        for (const c of cells) {
          const key = `${c.x},${c.z}`;
          if (nextTiles[key] === encoded) continue;
          if (fl.price > 0 && remainingMoney < fl.price) break;
          nextTiles[key] = encoded;
          remainingMoney -= fl.price;
          painted += 1;
        }
        if (painted === 0) return prev;
        return {
          ...prev,
          money: remainingMoney,
          house: { ...prev.house, floorTiles: nextTiles },
        };
      });
    },
    [mode, buildTool.kind, buildTool.floorStyleId, buildTool.floorColor, pushBuildSnapshot, pushToast]
  );

  // Pick up an existing door or window to relocate it to another side or another wall
  const handlePickWallOpening = useCallback(
    (wallId: string) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const seg = stateRef.current.house.walls.find((w) => w.id === wallId);
      const isDefaultStarterWin =
        seg &&
        seg.opening === undefined &&
        ((seg.orientation === 'h' && seg.z === 1 && (seg.x === 3 || seg.x === 7)) ||
          (seg.orientation === 'v' && seg.x === 1 && (seg.z === 5 || seg.z === 6)));
      const openingType: 'door' | 'window' | null =
        seg?.opening === 'door'
          ? 'door'
          : seg?.opening === 'window' || isDefaultStarterWin
          ? 'window'
          : null;

      if (!seg || !openingType) {
        pushToast(
          'Оберіть двері або вікно',
          'Торкніться існуючих дверей чи вікна, щоб перенести їх',
          'info'
        );
        return;
      }

      soundEngine.playTap();
      setSelectedFurnitureId(null);
      setBuildTool({
        kind: 'wall',
        wallOpeningMode: 'move_opening',
        openingColor: seg.openingColor,
        movingOpening: {
          sourceWallId: seg.id,
          opening: openingType,
          openingColor: seg.openingColor,
        },
        rotation: 0,
      });
      pushToast(
        openingType === 'door' ? 'Обрано двері для переносу' : 'Обрано вікно для переносу',
        'Натисніть на іншу сторону або іншу стіну',
        'info'
      );
    },
    [mode, pushToast]
  );

  const handleFillInteriorFloors = () => {
    if (state.visitingFriendId) return;
    if (buildTool.floorStyleId === '__erase__') {
      pushToast('Оберіть покриття підлоги', 'Щоб видалити окрему плитку, натисніть прямо на неї', 'info');
      return;
    }
    const styleId = buildTool.floorStyleId ?? FLOOR_STYLES[1].id;
    const fl = FLOOR_STYLES.find((f) => f.id === styleId) ?? FLOOR_STYLES[1];
    const encoded = encodeFloorTileValue(fl.id, buildTool.floorColor);
    const cost = fl.price === 0 ? 0 : 80;
    if (state.money < cost) {
      pushToast('Недостатньо коштів', `Заповнення дому коштує §${cost}`, 'warning');
      return;
    }
    pushBuildSnapshot();
    soundEngine.playPlace();
    setState((prev) => {
      const nextTiles: Record<string, string> = { ...prev.house.floorTiles };
      for (const key of Object.keys(nextTiles)) {
        nextTiles[key] = encoded;
      }
      return {
        ...prev,
        money: prev.money - cost,
        house: { ...prev.house, floorTiles: nextTiles },
      };
    });
    pushToast(
      `Підлогу оновлено: ${fl.name}`,
      cost > 0 ? `Застосовано до всіх кімнат (-§${cost})` : 'Покриття скинуто для всіх кімнат',
      'success'
    );
  };

  // Wall, Window & Door placement & relocation in Build Mode
  /** Drag with the wall tool: builds (§30 each) or removes (+§20 each) all wall pieces along the line at once. */
  const handleWallStroke = useCallback(
    (edges: Array<{ x: number; z: number; orientation: 'h' | 'v' }>, strokeMode: 'build' | 'erase') => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const cur = stateRef.current;
      const byId = new Map(cur.house.walls.map((w) => [w.id, w]));
      if (strokeMode === 'erase') {
        const ids = new Set(edges.map((e) => `${e.orientation}_${e.x}_${e.z}`).filter((id) => byId.has(id)));
        if (ids.size === 0) return;
        pushBuildSnapshot();
        soundEngine.playSell();
        setState((prev) => ({
          ...prev,
          money: prev.money + 20 * ids.size,
          house: { ...prev.house, walls: prev.house.walls.filter((w) => !ids.has(w.id)) },
        }));
        return;
      }
      const fresh = edges.filter((e) => !byId.has(`${e.orientation}_${e.x}_${e.z}`));
      if (fresh.length === 0) return;
      const affordable = Math.min(fresh.length, Math.floor(cur.money / 30));
      if (affordable === 0) {
        pushToast('Недостатньо коштів', 'Потрібно §30 за кожен сегмент стіни', 'warning');
        return;
      }
      const toBuild = fresh.slice(0, affordable);
      pushBuildSnapshot();
      soundEngine.playPlace();
      setState((prev) => ({
        ...prev,
        money: prev.money - 30 * toBuild.length,
        house: {
          ...prev.house,
          walls: [
            ...prev.house.walls,
            ...toBuild.map((e) => ({
              id: `${e.orientation}_${e.x}_${e.z}`,
              x: e.x,
              z: e.z,
              orientation: e.orientation,
              opening: 'none' as const,
            })),
          ],
        },
      }));
      if (affordable < fresh.length) {
        pushToast('Не вистачило коштів', `Зведено ${affordable} з ${fresh.length} сегментів`, 'warning');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode]
  );

  /**
   * Drag with a fence piece: one section per cell, turned along the drag. Where the line meets a
   * fence running the other way, that piece becomes a corner automatically.
   */
  const handleFenceStroke = useCallback(
    (cells: Array<{ x: number; z: number }>, rotation: 0 | 1 | 2 | 3) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const cur = stateRef.current;
      const color = buildTool.color ?? CATALOG_MAP.fence_wood?.defaultColor ?? '#b79772';
      const cornerFor = (a: number, b: number): 0 | 1 | 2 | 3 | null => {
        const set = new Set([a, b]);
        if (set.has(0) && set.has(1)) return 0;
        if (set.has(1) && set.has(2)) return 1;
        if (set.has(2) && set.has(3)) return 2;
        if (set.has(3) && set.has(0)) return 3;
        return null;
      };
      let furniture = [...cur.house.furniture];
      let spent = 0;
      let placed = 0;
      let skipped = 0;
      const stamp = Date.now();
      for (const c of cells) {
        const here = furniture.find((f) => f.gridX === c.x && f.gridZ === c.z);
        if (here) {
          if (here.catalogId === 'fence_wood' && here.rotation !== rotation) {
            const corner = cornerFor(here.rotation, rotation);
            if (corner !== null && cur.money - spent >= 15) {
              furniture = furniture.map((f) =>
                f.instanceId === here.instanceId ? { ...f, catalogId: 'fence_corner', rotation: corner } : f
              );
              spent += 15;
              placed++;
              continue;
            }
          }
          if (!(here.catalogId === 'fence_wood' && here.rotation === rotation)) skipped++;
          continue;
        }
        if (cur.money - spent < 25) {
          skipped++;
          continue;
        }
        if (!canPlaceFurniture({ ...cur.house, furniture }, 'fence_wood', c.x, c.z, rotation)) {
          skipped++;
          continue;
        }
        furniture.push({
          instanceId: `furn_${stamp}_${c.x}_${c.z}`,
          catalogId: 'fence_wood',
          gridX: c.x,
          gridZ: c.z,
          rotation,
          color,
        });
        spent += 25;
        placed++;
      }
      if (placed === 0) {
        if (skipped > 0) pushToast('Паркан не поставлено', 'Тут уже щось стоїть або не вистачає коштів', 'warning');
        return;
      }
      pushBuildSnapshot();
      soundEngine.playPlace();
      setState((prev) => ({
        ...prev,
        money: prev.money - spent,
        stats: { ...prev.stats, furnitureBought: prev.stats.furnitureBought + placed },
        house: { ...prev.house, furniture },
      }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, buildTool.color]
  );

  const handleWallEdgeClick = useCallback(
    (x: number, z: number, orientation: 'h' | 'v') => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const id = `${orientation}_${x}_${z}`;
      const openingMode = buildTool.wallOpeningMode ?? 'build';
      const existing = stateRef.current.house.walls.find((w) => w.id === id);

      if (openingMode === 'move_opening' && buildTool.movingOpening) {
        const moving = buildTool.movingOpening;
        if (id === moving.sourceWallId) {
          soundEngine.playTap();
          setBuildTool({ kind: 'wall', wallOpeningMode: 'move_opening', rotation: 0 });
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => {
          const targetExists = prev.house.walls.some((w) => w.id === id);
          let nextWalls = prev.house.walls.map((w) => {
            if (w.id === moving.sourceWallId) {
              return { ...w, opening: 'none' as const, openingColor: undefined };
            }
            if (w.id === id) {
              return {
                ...w,
                opening: moving.opening,
                openingColor: moving.openingColor,
              };
            }
            return w;
          });
          if (!targetExists) {
            nextWalls = [
              ...nextWalls,
              {
                id,
                x,
                z,
                orientation,
                opening: moving.opening,
                openingColor: moving.openingColor,
              },
            ];
          }
          return {
            ...prev,
            house: { ...prev.house, walls: nextWalls },
          };
        });
        setBuildTool({ kind: 'wall', wallOpeningMode: 'move_opening', rotation: 0 });
        pushToast(
          moving.opening === 'door' ? 'Двері перенесено' : 'Вікно перенесено',
          'Розташування оновлено на нову стіну',
          'success'
        );
        return;
      }

      if (openingMode === 'erase') {
        if (!existing) return;
        pushBuildSnapshot();
        soundEngine.playTap();
        setState((prev) => ({
          ...prev,
          money: prev.money + 20,
          house: {
            ...prev.house,
            walls: prev.house.walls.filter((w) => w.id !== id),
          },
        }));
        return;
      }

      if (openingMode === 'window' || openingMode === 'door') {
        const chosenColor =
          buildTool.openingColor ??
          (openingMode === 'door'
            ? stateRef.current.house.doorColor
            : stateRef.current.house.windowColor);

        if (!existing && stateRef.current.money < 45) {
          pushToast('Недостатньо коштів', 'Потрібно §45 для встановлення', 'warning');
          return;
        }

        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => {
          if (existing) {
            const isSameOpening = existing.opening === openingMode;
            const isSameColor = (existing.openingColor ?? '') === (chosenColor ?? '');
            const nextOpening = isSameOpening && isSameColor ? 'none' : openingMode;
            const nextColor = nextOpening === 'none' ? undefined : chosenColor;
            return {
              ...prev,
              house: {
                ...prev.house,
                walls: prev.house.walls.map((w) =>
                  w.id === id ? { ...w, opening: nextOpening, openingColor: nextColor } : w
                ),
              },
            };
          }
          if (prev.money < 45) return prev;
          return {
            ...prev,
            money: prev.money - 45,
            house: {
              ...prev.house,
              walls: [
                ...prev.house.walls,
                { id, x, z, orientation, opening: openingMode, openingColor: chosenColor },
              ],
            },
          };
        });
        return;
      }

      if (openingMode === 'build') {
        if (existing && (!existing.opening || existing.opening === 'none')) return;
        if (!existing && stateRef.current.money < 30) {
          pushToast('Недостатньо коштів', 'Потрібно §30 для зведення стіни', 'warning');
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => {
          if (existing) {
            return {
              ...prev,
              house: {
                ...prev.house,
                walls: prev.house.walls.map((w) =>
                  w.id === id ? { ...w, opening: 'none', openingColor: undefined } : w
                ),
              },
            };
          }
          if (prev.money < 30) return prev;
          return {
            ...prev,
            money: prev.money - 30,
            house: {
              ...prev.house,
              walls: [...prev.house.walls, { id, x, z, orientation, opening: 'none' }],
            },
          };
        });
        return;
      }

      if (!existing && stateRef.current.money < 30) {
        pushToast('Недостатньо коштів', 'Потрібно §30 для зведення стіни', 'warning');
        return;
      }
      pushBuildSnapshot();
      soundEngine.playPlace();
      setState((prev) => {
        if (existing) {
          return {
            ...prev,
            money: prev.money + 20,
            house: {
              ...prev.house,
              walls: prev.house.walls.filter((w) => w.id !== id),
            },
          };
        }
        if (prev.money < 30) return prev;
        return {
          ...prev,
          money: prev.money - 30,
          house: {
            ...prev.house,
            walls: [...prev.house.walls, { id, x, z, orientation, opening: 'none' }],
          },
        };
      });
    },
    [
      mode,
      buildTool.wallOpeningMode,
      buildTool.openingColor,
      buildTool.movingOpening,
      pushBuildSnapshot,
      pushToast,
    ]
  );

  // Click furniture in scene
  const handleFurnitureClick = useCallback(
    (instanceId: string, screenX: number, screenY: number) => {
      const curHouse = getActiveHouse(stateRef.current);
      const placed = curHouse.furniture.find((f) => f.instanceId === instanceId);
      if (!placed) return;
      const item = CATALOG_MAP[placed.catalogId];
      if (!item) return;

      soundEngine.playTap();
      if (mode === 'build') {
        setSelectedFurnitureId(instanceId);
        setBuildTool({ kind: 'select', rotation: 0 });
        setContextMenu(null);
      } else {
        setContextMenu({
          kind: 'furniture',
          title: item.name,
          subtitle: item.description,
          screenX,
          screenY,
          furnitureId: instanceId,
          interactions: item.interactions,
        });
      }
    },
    [mode]
  );

  // Click Sim in scene:
  // - Clicking the currently active Sim opens solo self-actions (character editing stays only in the bottom nav bar!)
  // - Clicking any other Sim opens the Sim-to-Sim social interaction popover
  const handleSimClick = useCallback((simId: string, screenX: number, screenY: number) => {
    const target = stateRef.current.sims.find((s) => s.id === simId);
    if (!target) return;
    soundEngine.playTap();
    if (simId === stateRef.current.selectedSimId) {
      setContextMenu({
        kind: 'self',
        title: target.name,
        subtitle: 'Дії для себе',
        screenX,
        screenY,
        targetSimId: simId,
      });
      return;
    }
    setSocialToneTab('friendly');
    setContextMenu({
      kind: 'sim',
      title: target.name,
      subtitle: target.isVisitor ? 'Гість у вашому домі' : target.careerTitle,
      screenX,
      screenY,
      targetSimId: simId,
    });
  }, []);

  const handleRunSelfInteraction = (def: SelfInteractionDef) => {
    const curSim = state.sims.find((s) => s.id === state.selectedSimId);
    if (!curSim) return;
    const isNight = state.timeOfDay >= 19 || state.timeOfDay < 6;
    const actionLabel = isNight && def.nightLabel ? def.nightLabel : def.label;

    let tx = curSim.x;
    let tz = curSim.z;
    if (def.outdoorSpot) {
      // Walk out onto the open front yard lawn so stargazing/exercising happens under the open sky
      const lawnSpots: Array<[number, number]> = [
        [2.5, 10.4],
        [6.5, 10.4],
        [8.5, 10.5],
        [4.5, 10.6],
      ];
      let best = lawnSpots[0];
      let bestDist = Infinity;
      for (const spot of lawnSpots) {
        const d = Math.hypot(curSim.x - spot[0], curSim.z - spot[1]);
        if (d < bestDist) {
          bestDist = d;
          best = spot;
        }
      }
      tx = best[0];
      tz = best[1];
    }

    soundEngine.playTap();
    enqueueForSim(
      curSim.id,
      [
        {
          id: `${def.id}_${Date.now()}`,
          label: actionLabel,
          targetX: tx,
          targetZ: tz,
          durationSec: def.durationSec,
          elapsedSec: 0,
          needEffects: def.needEffects,
          skillGain: def.skillGain,
          statKey: def.statKey,
          animation: def.animation,
          selfMoodlet: def.moodlet,
        },
      ],
      actionLabel
    );
    setContextMenu(null);
  };

  const handleRunSocialInteraction = (targetSimId: string, def: SocialInteractionDef) => {
    const target = state.sims.find((s) => s.id === targetSimId);
    if (!target) return;
    const curSim = state.sims.find((s) => s.id === state.selectedSimId);
    if (!curSim) return;

    const dx = curSim.x - target.x;
    const dz = curSim.z - target.z;
    const dist = Math.hypot(dx, dz) || 1;
    const standX = clampLotX(target.x + (dx / dist) * 0.85, 0.7);
    const standZ = clampLotZ(target.z + (dz / dist) * 0.85, 0.7);

    soundEngine.playTap();
    enqueueForSim(
      curSim.id,
      [
        {
          id: `soc_${def.id}_${Date.now()}`,
          label: `${def.label} (${target.name.split(' ')[0]})`,
          targetSimId,
          targetX: standX,
          targetZ: standZ,
          durationSec: def.durationSec,
          elapsedSec: 0,
          needEffects: def.needEffects,
          skillGain: { skill: 'charisma', xp: def.charismaXp },
          statKey: 'socialChats',
          animation: def.animation,
          socialPayload: {
            targetSimId,
            friendshipDelta: def.friendshipDelta,
            romanceDelta: def.romanceDelta,
            trustDelta: def.trustDelta,
            tone: def.tone,
            setsFamilyRole: def.setsFamilyRole,
            isBreakup: def.isBreakup,
            triggersEmotion: def.triggersEmotion,
          },
        },
      ],
      `${def.label} (${target.name.split(' ')[0]})`
    );
    setContextMenu(null);
  };

  // Selected furniture edits in Build Mode
  const handleStartMoveSelected = () => {
    if (!selectedFurniture) return;
    soundEngine.playTap();
    setBuildTool({
      kind: 'move',
      catalogId: selectedFurniture.catalogId,
      color: selectedFurniture.color,
      rotation: selectedFurniture.rotation,
      movingInstanceId: selectedFurniture.instanceId,
    });
  };

  const handleCancelMove = () => {
    soundEngine.playTap();
    setBuildTool({ kind: 'select', rotation: 0 });
  };

  const handleRotateSelected = () => {
    if (!selectedFurniture) return;
    const nextRot = ((selectedFurniture.rotation + 1) % 4) as 0 | 1 | 2 | 3;
    const smartPos = findSmartRotatedPlacement(state.house, selectedFurniture, nextRot);
    if (!smartPos) {
      pushToast('Неможливо повернути', 'Поруч заважає стіна або інші меблі', 'warning');
      return;
    }
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === selectedFurniture.instanceId
            ? { ...f, gridX: smartPos.gridX, gridZ: smartPos.gridZ, rotation: nextRot }
            : f
        ),
      },
    }));
  };

  const handleNudgeSelected = (dx: number, dz: number) => {
    if (!selectedFurniture) return;
    const nx = selectedFurniture.gridX + dx;
    const nz = selectedFurniture.gridZ + dz;
    if (
      !canPlaceFurniture(
        state.house,
        selectedFurniture.catalogId,
        nx,
        nz,
        selectedFurniture.rotation,
        selectedFurniture.instanceId
      )
    ) {
      pushToast('Далі заважає перешкода', 'Стіна, межа ділянки або інші меблі', 'warning');
      return;
    }
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === selectedFurniture.instanceId ? { ...f, gridX: nx, gridZ: nz } : f
        ),
      },
    }));
  };

  const handleRecolorSelected = (color: string) => {
    if (!selectedFurniture) return;
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === selectedFurniture.instanceId ? { ...f, color } : f
        ),
      },
    }));
  };

  const handleChangeMaterialFinish = (materialFinish: MaterialFinishId) => {
    if (!selectedFurniture) return;
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === selectedFurniture.instanceId
            ? { ...f, materialFinish: materialFinish === 'default' ? undefined : materialFinish }
            : f
        ),
      },
    }));
  };

  // Career handlers (Switch Profession & Start Work Shift)
  const handleApplyCareer = (simId: string, careerId: CareerId) => {
    const career = getCareerDef(careerId);
    const tier = career.levels[0];
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) =>
        s.id === simId
          ? {
              ...s,
              careerId,
              careerLevel: 1,
              careerTitle: tier.title,
              careerPerformance: 15,
              memories: appendMemory(
                s.memories,
                prev.day,
                `Нова професія: ${career.name} (${tier.title})`,
                'confident'
              ),
            }
          : s
      ),
    }));
    pushToast(`Нова робота: ${career.name}`, `${tier.title} · §${tier.salary}/зміна`, 'success');
  };

  const handleGoToWork = (simId: string) => {
    const sim = state.sims.find((s) => s.id === simId);
    if (!sim) return;
    const career = getCareerDef(sim.careerId);
    const tier = getCareerLevelDef(sim.careerId, sim.careerLevel);
    const desk = activeHouse.furniture.find((f) => f.catalogId === 'desk_computer');
    const spot = desk ? getInteractionSpot(desk, activeHouse, sim.x, sim.z) : { x: 4.5, z: 9.6 };
    soundEngine.playTap();
    const label = `Робота: ${tier.title}`;
    enqueueForSim(
      simId,
      [
        {
          id: `work_${Date.now()}`,
          label,
          furnitureId: desk?.instanceId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 6.5,
          elapsedSec: 0,
          needEffects: { energy: -16, hunger: -10, fun: -6, social: 14 },
          animation: desk ? 'type' : 'talk',
          hobbyKind: 'work_shift',
        },
      ],
      label
    );
    setActiveDrawer(null);
    pushToast(`${sim.name.split(' ')[0]}: ${label}`, `${career.name} · +§${tier.salary}`, 'info');
  };

  const handleSetMode = (nextMode: GameMode) => {
    soundEngine.playTap();
    setMode(nextMode);
    setContextMenu(null);
    if (nextMode === 'live') {
      setSelectedFurnitureId(null);
    } else {
      setBuildTool({ kind: 'select', rotation: 0 });
    }
  };

  const handleCycleWallMode = () => {
    soundEngine.playTap();
    const idx = (WALL_MODES.indexOf(wallMode) + 1) % WALL_MODES.length;
    setWallMode(WALL_MODES[idx]);
  };

  const handleCycleCamera = () => {
    soundEngine.playTap();
    const idx = (CAMERA_PRESETS.indexOf(cameraPreset) + 1) % CAMERA_PRESETS.length;
    setCameraPreset(CAMERA_PRESETS[idx]);
    setCameraTrigger((n) => n + 1);
  };

  const handleSelectSim = (id: string) => {
    soundEngine.playTap();
    setState((p) => ({ ...p, selectedSimId: id }));
  };

  const handleOpenDrawer = (drawer: ActiveDrawer) => {
    soundEngine.playTap();
    setContextMenu(null);
    setActiveDrawer(drawer);
  };

  const handleSellSelected = () => {
    if (!selectedFurniture) return;
    pushBuildSnapshot();
    const item = CATALOG_MAP[selectedFurniture.catalogId];
    const refund = item ? Math.round(item.price * 0.75) : 50;
    soundEngine.playSell();
    setState((prev) => ({
      ...prev,
      money: prev.money + refund,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.filter((f) => f.instanceId !== selectedFurniture.instanceId),
      },
    }));
    setSelectedFurnitureId(null);
    pushToast(`Продано: ${item?.name ?? 'Предмет'}`, `+§${refund}`, 'info');
  };

  const handleChangeWallStyle = (styleId: string) => {
    const ws = WALL_STYLES.find((w) => w.id === styleId);
    if (!ws) return;
    if (state.house.wallStyleId === styleId && !state.house.wallColor) return;
    const cost = state.house.wallStyleId === styleId ? 0 : ws.price;
    if (state.money < cost) {
      pushToast('Недостатньо коштів', `Потрібно §${cost}`, 'warning');
      return;
    }
    pushBuildSnapshot();
    soundEngine.playPlace();
    setState((prev) => ({
      ...prev,
      money: prev.money - cost,
      house: { ...prev.house, wallStyleId: styleId, wallColor: undefined },
    }));
  };

  const handleChangeWallColor = (color?: string) => {
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: { ...prev.house, wallColor: color },
    }));
  };

  const handleChangeDoorColor = (color?: string) => {
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        doorColor: color,
        walls: prev.house.walls.map((w) =>
          w.opening === 'door' ? { ...w, openingColor: undefined } : w
        ),
      },
    }));
    if (buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'door') {
      setBuildTool((prev) => ({ ...prev, openingColor: color }));
    }
  };

  const handleChangeWindowColor = (color?: string) => {
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        windowColor: color,
        walls: prev.house.walls.map((w) =>
          w.opening === 'window' ? { ...w, openingColor: undefined } : w
        ),
      },
    }));
    if (buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'window') {
      setBuildTool((prev) => ({ ...prev, openingColor: color }));
    }
  };

  const handleResetWallCoating = () => {
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: { ...prev.house, wallStyleId: 'cream', wallColor: undefined },
    }));
    pushToast('Покриття стін знято', 'Повернуто чисту базову штукатурку', 'info');
  };

  // Community / Events / Packs / Friends handlers
  const handleClaimEvent = (ev: GameEvent) => {
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      money: prev.money + ev.rewardMoney,
      claimedEventIds: [...prev.claimedEventIds, ev.id],
      unlockedRewardItemIds: ev.rewardItemId
        ? [...new Set([...prev.unlockedRewardItemIds, ev.rewardItemId])]
        : prev.unlockedRewardItemIds,
    }));
    pushToast(`Нагорода події: ${ev.title}`, `+§${ev.rewardMoney}`, 'reward');
  };

  const handleInstallPack = (packId: string) => {
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      installedPackIds: [...new Set([...prev.installedPackIds, packId])],
    }));
    pushToast('Набір контенту встановлено', 'Нові меблі та оздоблення вже у режимі «Будівництво»', 'success');
  };

  const handleInviteFriend = (friend: FriendProfile) => {
    soundEngine.playTap();
    setState((prev) => {
      const withoutOldVisitor = prev.sims.filter((s) => !s.isVisitor);
      const visitorSim: SimCharacter = {
        id: `visitor_${friend.id}`,
        name: friend.name,
        aspiration: 'Гість',
        traits: ['friendly'],
        appearance: { ...friend.appearance },
        needs: { energy: 90, hunger: 90, bladder: 90, fun: 90, social: 90, hygiene: 95, comfort: 90 },
        skills: createEmptySkills(),
        x: 4.8,
        z: 9.2,
        rotationY: Math.PI,
        targetX: 4.6,
        targetZ: 6.8,
        currentAction: null,
        careerLevel: 3,
        careerTitle: 'Сусід',
        isVisitor: true,
        visitorFriendId: friend.id,
      };
      return {
        ...prev,
        invitedFriendId: friend.id,
        sims: [...withoutOldVisitor, visitorSim],
      };
    });
    setActiveDrawer(null);
    pushToast(`${friend.name} завітав(ла) у гості!`, 'Торкніться гостя, щоб поспілкуватися', 'success');
  };

  const handleVisitFriend = (friendId: string) => {
    const friend = state.friends.find((f) => f.id === friendId);
    if (!friend) return;
    soundEngine.playTap();
    setMode('live');
    setSelectedFurnitureId(null);
    setState((prev) => ({
      ...prev,
      visitingFriendId: friendId,
      stats: { ...prev.stats, visitsMade: prev.stats.visitsMade + 1 },
      friends: prev.friends.map((f) =>
        f.id === friendId ? { ...f, friendship: Math.min(100, f.friendship + 10) } : f
      ),
      sims: prev.sims.map((s, idx) => ({
        ...s,
        x: 4 + idx * 1.1,
        z: 6.5,
        targetX: 4 + idx * 1.1,
        targetZ: 6.5,
        currentAction: null,
      })),
    }));
    setActiveDrawer(null);
    pushToast(`У гостях: ${friend.house.name}`, `Дружба з ${friend.name} +10%`, 'info');
  };

  const handleReturnHome = () => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      visitingFriendId: null,
      sims: prev.sims.map((s, idx) => ({
        ...s,
        x: 4.2 + idx * 1.2,
        z: 6.2,
        targetX: 4.2 + idx * 1.2,
        targetZ: 6.2,
        currentAction: null,
      })),
    }));
    pushToast('Ви повернулись додому', state.house.name, 'info');
  };

  const handleSendGift = (friendId: string) => {
    if (state.money < 60) return;
    const friend = state.friends.find((f) => f.id === friendId);
    soundEngine.playSell();
    setState((prev) => ({
      ...prev,
      money: prev.money - 60,
      friends: prev.friends.map((f) =>
        f.id === friendId
          ? { ...f, friendship: Math.min(100, f.friendship + 18), giftsSent: f.giftsSent + 1 }
          : f
      ),
    }));
    if (friend) {
      pushToast(`Подарунок для ${friend.name}`, 'Рівень дружби +18%', 'success');
    }
  };

  const handleHostParty = () => {
    if (state.money < 120) return;
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      money: prev.money - 120,
      stats: {
        ...prev.stats,
        partiesHosted: prev.stats.partiesHosted + 1,
        socialChats: prev.stats.socialChats + 2,
      },
      friends: prev.friends.map((f) => ({
        ...f,
        friendship: Math.min(100, f.friendship + 15),
      })),
      sims: prev.sims.map((s) => ({
        ...s,
        needs: {
          ...s.needs,
          social: Math.min(100, s.needs.social + 45),
          fun: Math.min(100, s.needs.fun + 40),
        },
      })),
    }));
    pushToast('Вечірка вдалася на славу!', 'Усі друзі отримали +15% до дружби', 'reward');
  };

  const handleImportHouseCode = (code: string): boolean => {
    const decoded = decodeHouseBlueprint(code);
    if (!decoded) return false;
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      visitingFriendId: null,
      house: decoded,
    }));
    return true;
  };

  // Scenarios handlers
  const handleStartScenario = (scenario: GameScenario) => {
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      money: scenario.startingMoney,
      activeScenarioId: scenario.id,
      activeScenarioStartDay: prev.day,
      visitingFriendId: null,
    }));
    pushToast(`Сценарій активовано: ${scenario.title}`, `Бюджет §${scenario.startingMoney}`, 'info');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e1514]">
      {/* Full-Bleed Interactive 3D Diorama */}
      <SceneViewport
        house={activeHouse}
        sims={state.sims}
        selectedSimId={state.selectedSimId}
        day={state.day}
        timeOfDay={state.timeOfDay}
        weather={state.weather ?? 'sunny'}
        mode={mode}
        wallMode={wallMode}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        buildTool={buildTool}
        selectedFurnitureId={selectedFurnitureId}
        floatingFeedbacks={floatingFeedbacks}
        onFloorClick={handleFloorClick}
        onWallStroke={handleWallStroke}
        onFenceStroke={handleFenceStroke}
        onFloorPaintCells={handleFloorPaintCells}
        onFurnitureClick={handleFurnitureClick}
        onSimClick={handleSimClick}
        onWallEdgeClick={handleWallEdgeClick}
        onPickWallOpening={handlePickWallOpening}
      />

      {/* Top-Left Compact HUD Strip (Zero viewport occlusion, no backdrop-blur over WebGL) */}
      {/* Top bar (right): build and view, world tools, notifications, settings */}
      <header className="fixed top-3 right-3 z-20 flex items-center gap-1.5 max-w-[calc(100vw-24px)]">
        <TopViewControls
          isBuild={mode === 'build'}
          buildDisabled={!!state.visitingFriendId}
          onToggleBuild={() => handleSetMode(mode === 'build' ? 'live' : 'build')}
          onCycleWallMode={handleCycleWallMode}
          onCycleCamera={handleCycleCamera}
        />
        <WorldRail onOpenDrawer={handleOpenDrawer} eventsReady={eventsReady} />
        <NotificationBell
          unread={notifUnread}
          open={notifOpen}
          onToggle={() => {
            soundEngine.playTap();
            setNotifOpen((o) => !o);
            setNotifUnread(0);
            setToasts([]);
          }}
        />
        <button
          type="button"
          onClick={() => setActiveDrawer('settings')}
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#101a19]/95 border border-white/12 text-slate-200 hover:text-white shadow-lg cursor-pointer"
          aria-label="Налаштування та збереження"
        >
          <Settings className="w-4 h-4" />
        </button>
        <PWAInstallButton />
      </header>


      {/* Compact action HUD: round pictogram with progress ring, queued actions underneath */}
      {mode === 'live' && activeSim && (
        <ActionQueueHud
          sim={activeSim}
          house={activeHouse}
          onCancelCurrent={() => handleCancelCurrentAction(activeSim.id)}
          onCancelQueued={(actionId) => handleCancelQueuedAction(activeSim.id, actionId)}
        />
      )}

      {/* Visiting Friend / Active Scenario Compact Top-Right Strip */}
      {(state.visitingFriendId || activeScenario) && (
        <div className="fixed top-16 right-3 z-20 flex flex-col items-end gap-2 max-w-[300px]">
          {state.visitingFriendId && (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#101a19]/95 border border-emerald-400/40 text-xs text-white shadow-xl">
              <span className="truncate">У гостях: {activeHouse.name}</span>
              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[32px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Додому
              </button>
            </div>
          )}

          {activeScenario && (
            <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#101a19]/95 border border-violet-400/35 text-xs text-slate-100 shadow-xl space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-violet-200 flex items-center gap-1.5 truncate">
                  <Flag className="w-3.5 h-3.5 shrink-0" />
                  {activeScenario.title}
                </span>
                {activeScenario.dayLimit > 0 && (
                  <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                    День {Math.max(1, state.day - state.activeScenarioStartDay + 1)}/{activeScenario.dayLimit}
                  </span>
                )}
              </div>
              {activeScenario.goals.map((g) => {
                const cur = Math.min(g.target, getScenarioGoalProgress(state, g));
                const done = cur >= g.target;
                return (
                  <div key={g.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={done ? 'text-emerald-300 line-through' : 'text-slate-300 truncate'}>
                      {g.label}
                    </span>
                    <span className="font-mono-num text-emerald-300 shrink-0">
                      {cur}/{g.target}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Contextual Action Popover over clicked 3D Furniture or Sim */}
      {contextMenu && (() => {
        const liveFurn =
          contextMenu.kind === 'furniture' && contextMenu.furnitureId
            ? activeHouse.furniture.find((f) => f.instanceId === contextMenu.furnitureId)
            : undefined;
        const liveItem = liveFurn ? CATALOG_MAP[liveFurn.catalogId] : undefined;
        const liveTargetSim =
          contextMenu.kind === 'sim' && contextMenu.targetSimId
            ? state.sims.find((s) => s.id === contextMenu.targetSimId)
            : undefined;
        const liveRel =
          liveTargetSim && activeSim
            ? getRelationship(state.relationships, activeSim.id, liveTargetSim.id)
            : undefined;
        const liveRelStatus = liveRel
          ? getRelationshipStatus(liveRel.friendship, liveRel.romance)
          : undefined;
        const popW = 308;

        return (
          <div
            className="fixed z-30 w-[308px] max-h-[70vh] overflow-y-auto thin-scroll rounded-2xl bg-[#101b1a]/98 border border-white/15 p-3.5 text-slate-100 shadow-2xl"
            style={{
              left: Math.min(Math.max(12, contextMenu.screenX - popW / 2), window.innerWidth - popW - 12),
              top: Math.min(Math.max(68, contextMenu.screenY - 24), window.innerHeight - 340),
            }}
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white leading-tight truncate">
                  {contextMenu.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                  {contextMenu.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContextMenu(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Закрити меню"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-2.5 space-y-2">
              {/* 1. PROGRESSIVE EASEL PAINTING MENU */}
              {contextMenu.kind === 'furniture' && liveFurn && liveItem?.isEasel && activeSim && (
                <>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/8 text-[11px]">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-violet-400" />
                      Творчість
                    </span>
                    <span className="font-mono-num font-bold text-violet-300">
                      Рівень {activeSim.skills.creativity.level}
                    </span>
                  </div>

                  {!liveFurn.easelState ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400">
                        Мольберт порожній — оберіть картину:
                      </div>
                      {PAINTING_STYLES.map((ps) => {
                        const locked = activeSim.skills.creativity.level < ps.minSkill;
                        const est = calculatePaintingDetails(ps.id, activeSim.skills.creativity.level);
                        return (
                          <button
                            key={ps.id}
                            type="button"
                            disabled={locked || !!state.visitingFriendId}
                            onClick={() => handleStartPainting(liveFurn.instanceId, ps.id)}
                            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                              locked || state.visitingFriendId
                                ? 'bg-white/[0.03] text-slate-500 cursor-not-allowed'
                                : 'bg-white/6 hover:bg-violet-600 text-white cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{ps.label}</div>
                              <div className="text-[10px] opacity-75">
                                {locked ? `Потрібна Творчість р.${ps.minSkill}` : `≈ §${est.value} · ${est.qualityLabel}`}
                              </div>
                            </div>
                            {locked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : liveFurn.easelState.progress < 100 ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white truncate">
                            «{liveFurn.easelState.title}»
                          </span>
                          <span className="font-mono-num text-violet-300 font-bold">
                            {Math.round(liveFurn.easelState.progress)}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-violet-400 transition-all duration-200"
                            style={{ width: `${Math.round(liveFurn.easelState.progress)}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Якість: {getPaintingQualityLabel(liveFurn.easelState.quality)} · Оцінка ≈ §{liveFurn.easelState.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartPainting(liveFurn.instanceId, liveFurn.easelState!.style)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                      >
                        Продовжити малювати ({Math.round(liveFurn.easelState.progress)}%)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClearEasel(liveFurn.instanceId)}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white/6 hover:bg-rose-600/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Зняти незавершену картину
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-400/35 space-y-1">
                        <div className="text-xs font-bold text-emerald-200">
                          Картина завершена: «{liveFurn.easelState.title}»
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Якість: <span className="text-white font-semibold">{getPaintingQualityLabel(liveFurn.easelState.quality)}</span> · Творчість р.{liveFurn.easelState.skillLevel}
                        </div>
                      </div>
                      {!state.visitingFriendId && (
                        <button
                          type="button"
                          onClick={() => handleSellPainting(liveFurn.instanceId)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Tag className="w-4 h-4" />
                          Продати картину (+§{liveFurn.easelState.value})
                        </button>
                      )}
                      {liveItem.interactions.map((ia) => (
                        <button
                          key={ia.id}
                          type="button"
                          onClick={() => handleRunInteraction(liveFurn.instanceId, ia)}
                          className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-white/6 hover:bg-white/14 text-left text-xs font-semibold text-white cursor-pointer"
                        >
                          {ia.label}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* 2. PROGRESSIVE GARDENING MENU */}
              {contextMenu.kind === 'furniture' && liveFurn && liveItem?.isGardenBed && activeSim && (
                <>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/8 text-[11px]">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <Sprout className="w-3.5 h-3.5 text-lime-400" />
                      Садівництво
                    </span>
                    <span className="font-mono-num font-bold text-lime-300">
                      Рівень {activeSim.skills.gardening.level}
                    </span>
                  </div>

                  {!liveFurn.gardenState ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400">
                        Грядка порожня — оберіть, що посадити:
                      </div>
                      {GARDEN_CROPS.map((cr) => {
                        const locked = activeSim.skills.gardening.level < cr.minSkill;
                        const est = calculateCropDetails(cr.id, activeSim.skills.gardening.level);
                        return (
                          <button
                            key={cr.id}
                            type="button"
                            disabled={locked || !!state.visitingFriendId}
                            onClick={() => handlePlantGarden(liveFurn.instanceId, cr.id)}
                            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                              locked || state.visitingFriendId
                                ? 'bg-white/[0.03] text-slate-500 cursor-not-allowed'
                                : 'bg-white/6 hover:bg-lime-700 text-white cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{cr.plantLabel}</div>
                              <div className="text-[10px] opacity-75">
                                {locked
                                  ? `Потрібне Садівництво р.${cr.minSkill}`
                                  : `Врожай ≈ §${est.value} · ${est.qualityLabel}`}
                              </div>
                            </div>
                            {locked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Sprout className="w-3.5 h-3.5 text-lime-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : liveFurn.gardenState.progress < 100 ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white truncate">
                            {liveFurn.gardenState.cropName}
                          </span>
                          <span className="font-mono-num text-lime-300 font-bold">
                            {Math.round(liveFurn.gardenState.progress)}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-lime-400 transition-all duration-200"
                            style={{ width: `${Math.round(liveFurn.gardenState.progress)}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {liveFurn.gardenState.watered ? 'Полито · Росте швидше' : 'Потребує поливу'} · Очік. §{liveFurn.gardenState.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTendGarden(liveFurn.instanceId)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-lime-600 hover:bg-lime-500 text-xs font-bold text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Droplets className="w-4 h-4" />
                        Полити та доглянути (+Садівництво)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClearGarden(liveFurn.instanceId)}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white/6 hover:bg-rose-600/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Очистити грядку
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-lime-950/50 border border-lime-400/40 space-y-1">
                        <div className="text-xs font-bold text-lime-200">
                          Врожай дозрів: {liveFurn.gardenState.cropName}!
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Якість: <span className="text-white font-semibold">{getCropQualityLabel(liveFurn.gardenState.quality)}</span> · Садівництво р.{liveFurn.gardenState.skillLevel}
                        </div>
                      </div>
                      {!state.visitingFriendId && (
                        <button
                          type="button"
                          onClick={() => handleHarvestGarden(liveFurn.instanceId)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Tag className="w-4 h-4" />
                          Зібрати та продати (+§{liveFurn.gardenState.value})
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* 2B. PROGRESSIVE COMPUTER PROGRAMMING PROJECTS MENU */}
              {contextMenu.kind === 'furniture' && liveFurn && liveItem?.isComputer && activeSim && (
                <>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/8 text-[11px]">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-sky-400" />
                      Програмування
                    </span>
                    <span className="font-mono-num font-bold text-sky-300">
                      Рівень {activeSim.skills.programming.level}
                    </span>
                  </div>

                  {!liveFurn.computerState ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400">
                        Оберіть ІТ-проєкт для розробки:
                      </div>
                      {PROGRAMMING_PROJECTS.map((proj) => {
                        const locked = activeSim.skills.programming.level < proj.minSkill;
                        const est = calculateComputerProjectDetails(proj.id, activeSim.skills.programming.level);
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            disabled={locked || !!state.visitingFriendId}
                            onClick={() => handleStartCodingProject(liveFurn.instanceId, proj.id)}
                            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                              locked || state.visitingFriendId
                                ? 'bg-white/[0.03] text-slate-500 cursor-not-allowed'
                                : 'bg-white/6 hover:bg-sky-600 text-white cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{proj.label}</div>
                              <div className="text-[10px] opacity-75">
                                {locked
                                  ? `Потрібне Програмування р.${proj.minSkill}`
                                  : `≈ §${est.value} · ${est.qualityLabel}`}
                              </div>
                            </div>
                            {locked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Code2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : liveFurn.computerState.progress < 100 ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white truncate">
                            «{liveFurn.computerState.title}»
                          </span>
                          <span className="font-mono-num text-sky-300 font-bold">
                            {Math.round(liveFurn.computerState.progress)}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sky-400 transition-all duration-200"
                            style={{ width: `${Math.round(liveFurn.computerState.progress)}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Якість: {getProjectQualityLabel(liveFurn.computerState.quality)} · Оцінка ≈ §{liveFurn.computerState.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleStartCodingProject(liveFurn.instanceId, liveFurn.computerState!.projectType)
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                      >
                        Продовжити програмувати ({Math.round(liveFurn.computerState.progress)}%)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClearCodingProject(liveFurn.instanceId)}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white/6 hover:bg-rose-600/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Видалити незавершений проєкт
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-sky-950/60 border border-sky-400/40 space-y-1">
                        <div className="text-xs font-bold text-sky-200">
                          Проєкт готовий: «{liveFurn.computerState.title}» (100%)
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Якість:{' '}
                          <span className="text-white font-semibold">
                            {getProjectQualityLabel(liveFurn.computerState.quality)}
                          </span>{' '}
                          · Програмування р.{liveFurn.computerState.skillLevel}
                        </div>
                      </div>
                      {!state.visitingFriendId && (
                        <button
                          type="button"
                          onClick={() => handleSellCodingProject(liveFurn.instanceId)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Tag className="w-4 h-4" />
                          Продати проєкт (+§{liveFurn.computerState.value})
                        </button>
                      )}
                    </div>
                  )}

                  {/* Other PC actions (study, play, chat) */}
                  <div className="pt-1.5 border-t border-white/8 space-y-1.5">
                    {liveItem.interactions
                      .filter((ia) => ia.id !== 'work')
                      .map((ia) => (
                        <button
                          key={ia.id}
                          type="button"
                          onClick={() => handleRunInteraction(liveFurn.instanceId, ia)}
                          className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-white/6 hover:bg-emerald-600 text-left text-xs font-semibold text-white transition-colors cursor-pointer"
                        >
                          {ia.label}
                        </button>
                      ))}
                  </div>
                </>
              )}

              {/* 2C. REAL MULTI-STEP COOKING MENU (FRIDGE & STOVE) */}
              {contextMenu.kind === 'furniture' &&
                liveFurn &&
                (liveItem?.isFridge || liveItem?.isStove) &&
                activeSim && (
                  <>
                    <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/8 text-[11px]">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <ChefHat className="w-3.5 h-3.5 text-amber-400" />
                        Кулінарія
                      </span>
                      <span className="font-mono-num font-bold text-amber-300">
                        Рівень {activeSim.skills.cooking.level}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Оберіть страву (холодильник → плита → стіл):
                    </div>
                    <div className="space-y-1.5">
                      {MEAL_RECIPES.map((rec) => {
                        const locked = activeSim.skills.cooking.level < rec.minSkill;
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            disabled={locked}
                            onClick={() =>
                              handleCookAndEatRecipe(rec.id, {
                                preferredFridgeId: liveItem.isFridge ? liveFurn.instanceId : undefined,
                                preferredStoveId: liveItem.isStove ? liveFurn.instanceId : undefined,
                              })
                            }
                            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                              locked
                                ? 'bg-white/[0.03] text-slate-500 cursor-not-allowed'
                                : 'bg-white/6 hover:bg-amber-600 text-white cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{rec.label}</div>
                              <div className="text-[10px] opacity-80">
                                {locked
                                  ? `Потрібна Кулінарія р.${rec.minSkill}`
                                  : `Голод +${rec.hungerRestore} · ${rec.servings} порц.`}
                              </div>
                            </div>
                            {locked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Utensils className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

              {/* 2D. SERVED MEAL ON DINING TABLE / COUNTER */}
              {contextMenu.kind === 'furniture' &&
                liveFurn?.servedMeal &&
                liveFurn.servedMeal.servingsLeft > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-400/35 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-amber-200 truncate">
                        Страва: {liveFurn.servedMeal.dishName}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-white shrink-0">
                        Порцій: {liveFurn.servedMeal.servingsLeft}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Якість:{' '}
                      <span className="font-semibold text-white">
                        {getMealQualityLabel(liveFurn.servedMeal.quality)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEatServedMeal(liveFurn.instanceId)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Utensils className="w-4 h-4" />
                      Взяти тарілку та поїсти
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearServedMeal(liveFurn.instanceId)}
                      className="w-full min-h-[34px] px-3 py-1.5 rounded-xl bg-white/8 hover:bg-rose-600/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Прибрати посуд
                    </button>
                  </div>
                )}

              {/* 3. STANDARD FURNITURE INTERACTIONS */}
              {contextMenu.kind === 'furniture' &&
                liveFurn &&
                liveItem &&
                !liveItem.isEasel &&
                !liveItem.isGardenBed &&
                !liveItem.isComputer &&
                !liveItem.isFridge &&
                !liveItem.isStove && (
                  <>
                    {liveItem.interactions.map((ia) => (
                      <button
                        key={ia.id}
                        type="button"
                        onClick={() => handleRunInteraction(liveFurn.instanceId, ia)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white/6 hover:bg-emerald-600 text-left text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        {ia.label}
                      </button>
                    ))}
                    {MIRROR_ITEM_IDS.includes(liveFurn.catalogId) && !state.visitingFriendId && (
                      <button
                        type="button"
                        onClick={() => handleChangeLookAt(liveFurn.instanceId)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-600 border border-violet-400/30 text-left text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Shirt className="w-3.5 h-3.5 text-violet-200" />
                        {liveFurn.catalogId === 'wardrobe_oak' ? 'Змінити одяг' : 'Змінити зовнішність'}
                      </button>
                    )}
                  </>
                )}

              {/* Quick Move / Delete button for ALL furniture in Live Mode */}
              {contextMenu.kind === 'furniture' && liveFurn && !state.visitingFriendId && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setMode('build');
                    setBuildTool({ kind: 'select', rotation: 0 });
                    setSelectedFurnitureId(liveFurn.instanceId);
                    setContextMenu(null);
                  }}
                  className="w-full min-h-[38px] mt-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-left text-xs font-semibold text-amber-200 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Hammer className="w-3.5 h-3.5" />
                  Перемістити або видалити
                </button>
              )}

              {/* 3b. SOLO SELF-INTERACTIONS MENU (when clicking the currently controlled Sim) */}
              {contextMenu.kind === 'self' && activeSim && (
                <div className="space-y-1.5">
                  {!activeSim.isVisitor && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setContextMenu(null);
                        setActiveDrawer('cas');
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/30 text-left transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <Shirt className="w-4 h-4 text-violet-200 shrink-0" />
                      <span>
                        <span className="block text-xs font-semibold text-white">Змінити зовнішність</span>
                        <span className="block mt-0.5 text-[10px] text-violet-200/90">Обличчя, зачіска, одяг</span>
                      </span>
                    </button>
                  )}
                  {SELF_INTERACTIONS.map((def) => {
                    const isNight = state.timeOfDay >= 19 || state.timeOfDay < 6;
                    const displayLabel = isNight && def.nightLabel ? def.nightLabel : def.label;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => handleRunSelfInteraction(def)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/35 text-left transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-white">{displayLabel}</div>
                        <div className="mt-0.5 text-[10px] text-emerald-300/90">{def.hint}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 4. RICH SIM-TO-SIM SOCIAL & LIVE RELATIONSHIP MENU */}
              {contextMenu.kind === 'sim' && liveTargetSim && liveRel && liveRelStatus && (
                <>
                  {/* Live Relationship Status Box */}
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: liveRelStatus.color }}>
                        {liveRelStatus.label}
                        {getFamilyRoleLabel(liveRel.familyRole) && (
                          <span className="ml-1 text-amber-300">
                            · {getFamilyRoleLabel(liveRel.familyRole)}
                          </span>
                        )}
                      </span>
                      {liveRelStatus.romanceLabel && (
                        <span className="text-[11px] font-bold text-rose-300">
                          ♥ {liveRelStatus.romanceLabel}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Дружба</span>
                          <span className="font-mono-num text-emerald-300">
                            {liveRel.friendship > 0 ? `+${liveRel.friendship}` : liveRel.friendship}
                          </span>
                        </div>
                        <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.round(((liveRel.friendship + 100) / 200) * 100)}%`,
                              backgroundColor: liveRel.friendship < 0 ? '#f97316' : '#34d399',
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Романтика</span>
                          <span className="font-mono-num text-rose-300">{liveRel.romance}%</span>
                        </div>
                        <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-rose-400 transition-all duration-300"
                            style={{ width: `${liveRel.romance}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Довіра</span>
                        <span className="font-mono-num text-sky-300">{liveRel.trust ?? 50}%</span>
                      </div>
                    </div>
                    {liveRel.lastDeltaText && (
                      <div className="text-[10px] text-slate-400 truncate">
                        Останнє: {liveRel.lastInteractionLabel} ({liveRel.lastDeltaText})
                      </div>
                    )}
                  </div>

                  {/* Tone Category Tabs */}
                  <div className="grid grid-cols-4 gap-1">
                    {SOCIAL_TONE_TABS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSocialToneTab(t.id)}
                        className={`min-h-[30px] px-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          socialToneTab === t.id
                            ? t.id === 'romantic'
                              ? 'bg-rose-600 text-white'
                              : t.id === 'conflict'
                              ? 'bg-orange-600 text-white'
                              : 'bg-emerald-600 text-white'
                            : 'bg-white/6 text-slate-300 hover:bg-white/12'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Filtered Social Actions */}
                  <div className="space-y-1.5">
                    {SOCIAL_INTERACTIONS.filter((ia) => ia.tone === socialToneTab).map((ia) => {
                      const lockedFriend =
                        ia.minFriendship !== undefined && liveRel.friendship < ia.minFriendship;
                      const lockedRomance =
                        ia.minRomance !== undefined && liveRel.romance < ia.minRomance;
                      const locked = lockedFriend || lockedRomance;
                      return (
                        <button
                          key={ia.id}
                          type="button"
                          disabled={locked}
                          onClick={() => handleRunSocialInteraction(liveTargetSim.id, ia)}
                          className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                            locked
                              ? 'bg-white/[0.03] text-slate-500 cursor-not-allowed'
                              : ia.tone === 'romantic'
                              ? 'bg-rose-500/15 hover:bg-rose-600 text-white cursor-pointer'
                              : ia.tone === 'conflict'
                              ? 'bg-orange-500/15 hover:bg-orange-600 text-white cursor-pointer'
                              : 'bg-white/6 hover:bg-emerald-600 text-white cursor-pointer'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{ia.label}</div>
                            <div className="text-[10px] opacity-80">
                              {locked
                                ? lockedRomance
                                  ? `Потрібна Романтика ${ia.minRomance}%`
                                  : `Потрібна Дружба ${ia.minFriendship}`
                                : [
                                    ia.friendshipDelta !== 0
                                      ? `${ia.friendshipDelta > 0 ? '+' : ''}${ia.friendshipDelta} Дружба`
                                      : null,
                                    ia.romanceDelta > 0 ? `+${ia.romanceDelta} ♥` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </div>
                          </div>
                          {locked ? (
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                          ) : ia.tone === 'romantic' ? (
                            <Heart className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                          ) : ia.tone === 'conflict' ? (
                            <Flame className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                          ) : (
                            <Smile className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!liveTargetSim.isVisitor && (
                    <button
                      type="button"
                      onClick={() => {
                        setState((p) => ({ ...p, selectedSimId: liveTargetSim.id }));
                        setContextMenu(null);
                      }}
                      className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-left text-xs font-semibold text-emerald-300 transition-colors cursor-pointer"
                    >
                      Переключитись на цього персонажа
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Compact toasts + notification board */}
      {!notifOpen && <ToastStack toasts={toasts} />}
      {notifOpen && (
        <NotificationPanel
          items={notifLog}
          onDismiss={(id) => setNotifLog((prev) => prev.filter((n) => n.id !== id))}
          onClearAll={() => {
            soundEngine.playTap();
            setNotifLog([]);
          }}
          onClose={() => setNotifOpen(false)}
        />
      )}

      {/* Offline Status Banner */}
      <OfflineBanner />

      {/* Live mode: Sims-style HUD. Build mode: catalog build panel. */}
      {mode === 'live' ? (
        <LiveHud
          state={state}
          clock={formatClock(state.timeOfDay)}
          onTogglePause={() => {
            soundEngine.playTap();
            setState((p) => ({ ...p, speed: p.speed === 0 ? 1 : 0 }));
          }}
          onToggleFast={() => {
            soundEngine.playTap();
            // 1x -> 2x -> 3x -> 1x (from pause it resumes at 1x)
            setState((p) => ({ ...p, speed: p.speed === 0 || p.speed === 3 ? 1 : ((p.speed + 1) as 2 | 3) }));
          }}
          onCycleWeather={() => {
            soundEngine.playTap();
            setState((p) => {
              const cur: WeatherType = p.weather ?? 'sunny';
              return { ...p, weather: WEATHERS[(WEATHERS.indexOf(cur) + 1) % WEATHERS.length] };
            })
          }}
          onSelectSim={handleSelectSim}
          onOpenDrawer={handleOpenDrawer}
          onGoToWork={handleGoToWork}
          onTap={() => soundEngine.playTap()}
        />
      ) : (
      <BuildPanel
        state={state}
        buildTool={buildTool}
        onSetBuildTool={(tool) => {
          soundEngine.playTap();
          setBuildTool(tool);
          if (tool.kind !== 'select' && tool.kind !== 'move') setSelectedFurnitureId(null);
        }}
        selectedFurniture={selectedFurniture}
        onStartMoveSelected={handleStartMoveSelected}
        onCancelMove={handleCancelMove}
        onDeselectFurniture={() => {
          soundEngine.playTap();
          setSelectedFurnitureId(null);
          setBuildTool({ kind: 'select', rotation: 0 });
        }}
        onRotateSelected={handleRotateSelected}
        onNudgeSelected={handleNudgeSelected}
        onRecolorSelected={handleRecolorSelected}
        onChangeMaterialFinish={handleChangeMaterialFinish}
        onSellSelected={handleSellSelected}
        onChangeWallStyle={handleChangeWallStyle}
        onChangeWallColor={handleChangeWallColor}
        onChangeDoorColor={handleChangeDoorColor}
        onChangeWindowColor={handleChangeWindowColor}
        onResetWallCoating={handleResetWallCoating}
        onFillInteriorFloors={handleFillInteriorFloors}
        canUndo={buildUndoStack.length > 0}
        canRedo={buildRedoStack.length > 0}
        onUndo={handleBuildUndo}
        onRedo={handleBuildRedo}
      />
      )}

      {/* Feature Drawers */}
      {activeDrawer === 'cas' && (
        <CasDrawer
          sims={state.sims}
          selectedSimId={state.selectedSimId}
          onSelectSim={(id) => setState((p) => ({ ...p, selectedSimId: id }))}
          onUpdateSim={(updated) =>
            setState((p) => ({
              ...p,
              sims: p.sims.map((s) => (s.id === updated.id ? updated : s)),
            }))
          }
          onAddSim={(newSim, familyRole) => {
            soundEngine.playCelebrate();
            setState((p) => {
              const nextRels = [...p.relationships];
              if (familyRole && familyRole !== 'none' && p.selectedSimId) {
                const pairKey = makePairKey(p.selectedSimId, newSim.id);
                const [simAId, simBId] =
                  p.selectedSimId < newSim.id
                    ? [p.selectedSimId, newSim.id]
                    : [newSim.id, p.selectedSimId];
                nextRels.push({
                  pairKey,
                  simAId,
                  simBId,
                  friendship: 65,
                  romance: familyRole === 'spouse' ? 85 : familyRole === 'partner' ? 55 : 0,
                  trust: 80,
                  familyRole,
                  updatedAt: Date.now(),
                });
              }
              return {
                ...p,
                sims: [...p.sims, newSim],
                relationships: nextRels,
                selectedSimId: newSim.id,
              };
            });
            pushToast(`Новий мешканець: ${newSim.name}`, 'Ласкаво просимо до оселі!', 'success');
          }}
          onRemoveSim={(id) => {
            setState((p) => {
              const remaining = p.sims.filter((s) => s.id !== id);
              const nextSel = remaining.find((s) => !s.isVisitor)?.id ?? remaining[0]?.id ?? '';
              return { ...p, sims: remaining, selectedSimId: nextSel };
            });
          }}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'skills' && activeSim && (
        <ProgressionDrawer
          state={state}
          activeSim={activeSim}
          onApplyCareer={handleApplyCareer}
          onGoToWork={handleGoToWork}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {(activeDrawer === 'events' || activeDrawer === 'social' || activeDrawer === 'packs') && (
        <CommunityDrawer
          initialTab={activeDrawer}
          state={state}
          onClaimEvent={handleClaimEvent}
          onInstallPack={handleInstallPack}
          onInviteFriend={handleInviteFriend}
          onVisitFriend={handleVisitFriend}
          onReturnHome={handleReturnHome}
          onSendGift={handleSendGift}
          onHostParty={handleHostParty}
          onImportHouseCode={handleImportHouseCode}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'scenarios' && (
        <ScenariosDrawer
          state={state}
          onStartScenario={handleStartScenario}
          onStopScenario={() => setState((p) => ({ ...p, activeScenarioId: null }))}
          onSaveCustomScenario={(sc) => {
            soundEngine.playCelebrate();
            setState((p) => ({ ...p, customScenarios: [sc, ...p.customScenarios] }));
            pushToast('Власний сценарій створено', sc.title, 'success');
          }}
          onDeleteCustomScenario={(id) =>
            setState((p) => ({
              ...p,
              customScenarios: p.customScenarios.filter((s) => s.id !== id),
            }))
          }
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'settings' && (
        <SettingsDrawer
          state={state}
          lastSavedAt={lastSavedAt}
          cloudUser={
            cloudUser
              ? {
                  uid: cloudUser.uid,
                  displayName: cloudUser.displayName || cloudUser.email?.split('@')[0] || 'Гравець',
                  email: cloudUser.email,
                }
              : null
          }
          cloudStatus={cloudStatus}
          cloudSavedAt={cloudSavedAt}
          cloudErrorMsg={cloudErrorMsg}
          onSignInCloud={() => {
            void handleSignInCloud();
          }}
          onSignOutCloud={() => {
            void handleSignOutCloud();
          }}
          onLoadFromCloud={() => {
            void handleLoadFromCloud();
          }}
          muted={muted}
          onToggleMute={() => {
            soundEngine.muted = !muted;
            setMuted(!muted);
          }}
          onSaveNow={() => {
            storageReadyRef.current = true;
            persistNow(stateRef.current, { force: true });
            if (cloudUserRef.current) {
              void syncToCloudNow(stateRef.current, { force: true });
            }
          }}
          onResetGame={() => {
            const fresh = createInitialGameState();
            storageReadyRef.current = true;
            stateRef.current = fresh;
            persistNow(fresh, { force: true });
            setState(fresh);
            setMode('live');
            setSelectedFurnitureId(null);
            if (cloudUserRef.current) {
              void syncToCloudNow(fresh, { force: true });
            }
            pushToast('Нову гру розпочато', 'Сонячна Оселя чекає на вас!', 'info');
          }}
          onImportSaveJson={(json) => {
            try {
              const raw = JSON.parse(json) as GameState;
              if (!raw || !raw.house || !Array.isArray(raw.sims) || raw.sims.length === 0) {
                return false;
              }
              const hydrated = hydrateGameState(raw);
              storageReadyRef.current = true;
              stateRef.current = hydrated;
              persistNow(hydrated, { force: true });
              setState(hydrated);
              setMode('live');
              setSelectedFurnitureId(null);
              if (cloudUserRef.current) {
                void syncToCloudNow(hydrated, { force: true });
              }
              pushToast(
                'Збереження відновлено',
                `День ${hydrated.day} · Дім «${hydrated.house.name}»`,
                'success'
              );
              return true;
            } catch {
              return false;
            }
          }}
          onClose={() => setActiveDrawer(null)}
        />
      )}
    </div>
  );
}
