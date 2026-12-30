import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SCHOOL_MISSED_AFTER_H, SCHOOL_REMIND_BEFORE_H } from './engine/school';
import { COMPAT, FRIEND_STAGE, getCompatibility, getPersonality, GUEST, isGuest, knowsCompatibility, socialLock, TOPICS } from './engine/social';
import { bookDayOff, cancelDayOff, careerLevelDef, hasActiveJob, isDayOff, isWorkDay, parentalLeave, PARTNER_BIRTH_DAYS, vacationLeft, MISSED_AFTER_H, pad2, PERF, REMIND_BEFORE_H, VACATION } from './engine/career';
import { formatDays, getWeekday, nextDayPhrase, PART_TIME_DAYS, SCHOOL_DAYS, weekdayName } from './engine/weekdays';
import { digPool, fillPool, isPoolThing, POOL_CELL_PRICE, POOL_ID, refundOf, settlePools, shapeOf, turnShape, waterCells, type PoolStroke } from './engine/pool';
import { fallen, isWallThing } from './engine/layers';
import { aimAt, isFine, nudged, type Aim } from './engine/finePlace';
import { carrierOf, ridersOf, settleDecor } from './engine/surfaces';
import { isRoofRectSupported, postHoldsRoof } from './engine/roofSupport';
import { Flag, Home, Settings } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { sceneSound } from './audio/sceneSound';
import { soundEngine } from './audio/soundEngine';
import { BuildPanel } from './ui/build/BuildPanel';
import { moodAction, moodActsFor, moodLock, sportLock, wouldSay } from './engine/character';
import { TRAITS } from './data/traits';
import { applyTimeRules, awayPlace, MAX_CATCHUP_REAL_SEC, MAX_REAL_STEP_SEC, MEAL_TOTAL_MINUTES } from './engine/gameTime';
import PieMenu, { PieNode, PieTone } from './ui/hud/PieMenu';
import { describeEffects, formatGameMinutes, interactionGroup, SOCIAL_CATEGORIES } from './ui/hud/interactionMenu';
import { OUTFIT_SLOTS } from './engine/wardrobe';
import type { OutfitSlot } from './types/game';
import { CasDrawer } from './components/CasDrawer';
import { BabyBirthModal } from './components/BabyBirthModal';
import { applyForAdoption, bearChildren, cancelAdoption, cotOf, type NewBaby } from './engine/babies';
import { callDoctor, type Remedy, remedyAction } from './engine/health';
import { BASKET, PRODUCE_MAP } from './data/produce';
import { ownFor, sellCrop } from './engine/pantry';
import { BIZ_KINDS, COUNTER_ID } from './data/business';
import { callSeller, closeShop, counterOf, makeAction, maySell, openShop, setBusiness, shopLook, stockCrop, stockPicture, takeBack, waitingAlone } from './engine/business';
import type { BusinessActions } from './components/BusinessPage';
import { counterNodes } from './ui/businessMenu';
import { cookNode, leftoversNode, servedNodes } from './ui/foodMenu';
import { clearTableActions, cookLock, eatServedAction, isEdible, leftoverActions } from './engine/food';
import { FIND_MAP } from './data/finds';
import { comfortAction, comfortNeed, gameLock, puddleAction, puddlesLeft, startGame, YARD_GAMES, yardGame } from './engine/weather';
import { MAX_SNOWMEN, onSnow, removeSnowman, snowLies, snowLock, snowmanAt, snowMates, startAngel, startSnowman, watchSnowman } from './engine/snow';
import { snowmenOf } from './engine/snowmen';
import { bagItems, findsHere, giveAction, giveLock, inBag, mayCollect, pickUpAction, sellFind, sellSpares } from './engine/finds';
import { healthNode, type HealthMenuActions } from './ui/healthMenu';
import { ContactCard } from './components/ContactCard';
import { PhoneDrawer, PhonePage } from './components/PhoneDrawer';
import {
  answerVisit,
  EVENT_KINDS,
  friendIdOf,
  getContact,
  GiftDef,
  giftReaction,
  giftWait,
  guestStay,
  LetterKind,
  planEvent,
  sendLetter,
  unreadMessages,
  visitorIdOf,
} from './engine/contacts';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls';
import { ProgressionDrawer } from './components/ProgressionDrawer';
import { BuildToolState, ScenePin, SceneViewport } from './components/SceneViewport';
import { clampLotX, clampLotZ, LOT_GATE_CELL } from './engine/lot';
import { FestCard } from './ui/hud/FestCard';
import { removeHoliday, saveHoliday, startTradition } from './engine/holidays';
import { PartyCard } from './ui/hud/PartyCard';
import { partyView, startScene } from './engine/party';
import type { PartySceneId } from './data/party';
import { ActionQueueHud } from './components/ActionQueueHud';
import {
  LoggedNotification,
  NotificationBell,
  NotificationPanel,
  ToastStack,
} from './components/NotificationCenter';
import { ScenariosDrawer } from './components/ScenariosDrawer';
import { CloudSyncStatus, SettingsDrawer } from './components/SettingsDrawer';
import { ALWAYS_ON_AT_NIGHT_IDS, FIRE_IDS, LightMode, POOL_LIGHT_IDS, SWITCHABLE_LIGHT_IDS } from './data/lighting';
import { LiveHud } from './ui/hud/LiveHud';
import { TopViewControls } from './ui/hud/TopViewControls';
import { WorldRail } from './ui/hud/WorldRail';
import { buildCloudFingerprint, loadCloudSave, saveCloudGame } from './engine/cloudSave';
import { isUntouchedFreshState, isValidRawSave } from './engine/persistence';
import {
  adoptNeighbour,
  clearLot,
  createFamily,
  memberRelationship,
  moveHousehold,
  rebuildHome,
  removeHousehold,
  setTownDecor,
  splitFamily,
  switchHousehold,
  townDays,
  updateFamily,
} from './engine/town';
import { TownScreen } from './components/TownScreen';
import {
  billDue,
  burglarOf,
  callFiremen,
  callMaster,
  callPolice,
  cleanAction,
  fightFireAction,
  FIREMEN_FEE,
  masterFee,
  outOfOrder,
  payBill,
  POLICE_REWARD,
  repairAction,
  setAutopay,
  usableHouse,
} from './engine/homeCare';
import { VENUES, type VenueId } from './data/venues';
import { edgesTaken } from './engine/placement';
import { bites, fishToFry, fryAction, offeredNow } from './engine/lake';
import { teenFamilyNodes, teenNodes, type TeenMenuActions } from './ui/teenMenu';
import { decideAsk, pendingAsk, startTrip, unground } from './engine/teen';
import { desksOf, STUDY_DESK_IDS } from './engine/notebooks';
import { isComputer, isOpenDesk } from './engine/desks';
import { chairsAt } from './engine/tables';
import { ageAllows, canCode, canLearn } from './engine/ageRules';
import { LEVEL_NOW, openSpot, TODDLER_TOPICS, toddlerMay, type ToddlerTopic } from './engine/toddler';
import { answerInvitation, atFeast, greetHost, invitationNow, leaveFriend, visitFriend, visitProblem } from './engine/neighbours';
import { InviteCard } from './ui/hud/InviteCard';
import { inviteFromStreet, passerProblem, townsfolk, buskerAction, enterVenue, jobTitle, leaveVenue, orderActions, TREAT_PRICE, treatAction } from './engine/venue';
import {
  buildSecondFloor,
  hasUpper,
  isStairs,
  isUp,
  removeSecondFloor,
  settleLevels,
  stairsFrom,
  stairsProblem,
  upperFloor,
  upperGround,
} from './engine/levels';
import { findPathWorld, floorsLinked } from './engine/pathfinding';
import { FirstSteps, GUIDE_STEPS, guidePin, type PlayerOrder } from './ui/hud/FirstSteps';
import { setUiPrefs, useUiPrefs } from './ui/uiPrefs';
import { LevelSwitch } from './ui/hud/LevelSwitch';
import { OUTING_MAP, OutingId } from './data/outings';
import { outingAction, outingProblem, saluteNow, tripProblem } from './engine/outings';
import { holidayOn, seasonOf } from './engine/seasons';
import {
  adoptPet,
  BOWL_PORTIONS,
  fillBowlAction,
  PET_FOOD_PRICE,
  petAction,
  PetCare,
  petMood,
  rehomePet,
  renamePet,
} from './engine/pets';
import {
  admireAction,
  freeFaces,
  MAX_PICTURES,
  pictureInfo,
  placePicture,
  sortPictures,
  sourceArt,
  withoutPicture,
} from './engine/gallery';
import type { PictureSource, WallFace } from './engine/gallery';
import { endScenario, startScenario } from './engine/scenarios';
import { genderNotice } from './engine/wording';
import { WRITING_MAP, WRITINGS } from './data/skills';
import {
  BOOK_MINUTES,
  bookPace,
  canStopFor,
  COURSE_MINUTES,
  COURSE_PACE,
  coursePrice,
  CRAFTS,
  craftAction,
  craftPrice,
  craftsFor,
  lessonActions,
  MAX_SKILL,
  practising,
  repairMinutes,
  SKILL_KEYS,
  skillLevel,
  teachable,
  writingAction,
  writingMinutes,
} from './engine/skills';
import { ChanceDialog } from './components/ChanceDialog';
import { buyReward, decideChance, dropWish, pendingCard } from './engine/dailyLife';
import { HousingDialog } from './components/HousingDialog';
import { auth, googleProvider, isQuotaExceededError } from './firebase';
import {
  CATALOG_MAP,
  itemOf,
  baseOf,
  placedAs,
  FLOOR_STYLES,
  GARDEN_CROPS,
  MEAL_RECIPES,
  PAINTING_SIZES,
  PAINTING_TECHNIQUES,
  SKILL_META,
  PROGRAMMING_PROJECTS,
  SOCIAL_INTERACTIONS,
  WALL_STYLES,
} from './data/catalog';
import { createEmptySkills, createInitialGameState, GAME_EVENTS } from './data/content';
import {
  AGE_STAGE_META,
  buildNewbornRelationships,
  calculateDailyPension,
  canComfortBabyInCrib,
  canPickUpBaby,
  canSimsRomance,
  canTryForBaby,
  createNewbornSim,
  DEFAULT_AGING_ENABLED,
  DEFAULT_LIFESPAN,
  ensureSchoolProgress,
  getDirectionalFamilyLabel,
  getNextAgeStage,
  getNextMotorMilestone,
  getPartTimeJobDef,
  getSimAgeGroup,
  getToddlerSkillLevel,
  INFANT_MILESTONE_META,
  LIFESPAN_PRESETS,
  PART_TIME_SHIFT_MINUTES,
  rescaleSimsForLifespanChange,
  SCHOOL_PROJECTS,
  SCHOOL_SCHEDULES,
  TODDLER_SKILL_META,
  transitionSimToNextStage,
} from './engine/lifecycle';
import {
  appendMemory,
  appendMoodlet,
  buildCookAndEatActions,
  calculateComputerProjectDetails,
  calculateCropDetails,
  PaintingChoice,
  paintingEstimate,
  paintingSteps,
  cancelSimCurrentAction,
  cancelSimQueuedAction,
  canPlaceDoorOnWall,
  isStarterWindow,
  canDig,
  canPlaceFurniture,
  cutsOffDoor,
  canPlaceWindowOnWall,
  computeAutoRoofRects,
  decodeHouseBlueprint,
  encodeFloorTileValue,
  enqueueSimActions,
  findBestSeatFor,
  findSmartRotatedPlacement,
  getActiveHouse,
  syncFriend,
  welcomeGuest,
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
  getSimEmotion,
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
  PlacedFurniture,
  PlannedEventKind,
  SimRelationship,
  TopicId,
  HouseLayout,
  LifespanMode,
  MaterialFinishId,
  MealRecipeId,
  ServedMealState,
  NotificationToast,
  PaintingStyleId,
  PartTimeJobId,
  ProgrammingProjectTypeId,
  RoofSection,
  RoofShapeId,
  SchoolProjectKind,
  SimAction,
  SimCharacter,
  SocialInteractionDef,
  SkillKey,
  ToddlerSkillKey,
  WallDisplayMode,
} from './types/game';

interface ContextMenuState {
  kind: 'furniture' | 'sim' | 'self' | 'pet' | 'picture' | 'passer' | 'notebook' | 'snow';
  /** Where the snow was tapped */
  spot?: { x: number; z: number };
  /** The dish on the table was tapped, not the table */
  onMeal?: boolean;
  passerId?: string;
  passerZ?: number;
  pictureId?: string;
  petId?: string;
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

/** Furniture with a mirror where a Sim can change appearance. */
const WARDROBE_IDS = ['wardrobe_oak', 'kids_wardrobe', 'dresser_chest'];
const MIRROR_ITEM_IDS = ['vanity_sink', 'dresser_vanity', 'bath_mirror', 'wardrobe_oak'];

const WALL_MODES: WallDisplayMode[] = ['cutaway', 'low', 'full', 'roof'];
const CAMERA_PRESETS: CameraPreset[] = ['isometric', 'closeup', 'topdown', 'garden'];

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const downstairs = {
  x: LOT_GATE_CELL.x + 0.5,
  z: LOT_GATE_CELL.z - 0.5,
  targetX: LOT_GATE_CELL.x + 0.5,
  targetZ: LOT_GATE_CELL.z - 0.5,
  path: [],
};

/** Free ones first, then those who are only passing the time, sleepers last */
const busyness = (a: SimCharacter, b: SimCharacter) => {
  const rank = (s: SimCharacter) => (!s.currentAction ? 0 : s.currentAction.auto ? 1 : s.currentAction.animation === 'sleep' ? 3 : 2);
  return rank(a) - rank(b);
};

export default function App() {
  const [state, setRawState] = useState<GameState>(() => loadGameState());
  const levelProblemRef = useRef<(why: string) => void>(() => {});
  /** What is true now, also between two renders */
  const stateRef = useRef(state);
  const settledRef = useRef(state);
  /**
   * Every change passes here and counts at once: a step of the clock that comes before the next render
   * would undo it otherwise. And nothing may hang in the air upstairs.
   */
  const setState = useCallback((update: React.SetStateAction<GameState>) => {
    const settle = (): GameState => {
      const prev = settledRef.current;
      const next = typeof update === 'function' ? update(stateRef.current) : update;
      if (next.house === prev.house || modeRef.current !== 'build') return next;
      if (next.house.walls === prev.house.walls && next.house.floorTiles === prev.house.floorTiles && next.house.furniture === prev.house.furniture) return next;
      const { house, problem } = settleLevels(prev.house, next.house);
      if (problem) {
        queueMicrotask(() => levelProblemRef.current(problem));
        return prev;
      }
      // Decor follows the table it stands on; without the table it is paid back
      const down = fallen(house);
      const decor = settleDecor(down.length ? { ...house, furniture: house.furniture.filter((f) => !down.includes(f)) } : house, getFurnitureCenterWorld);
      const money = next.money + [...down, ...decor.lost].reduce((n, f) => n + refundOf(f), 0);
      return decor.house === next.house ? next : { ...next, house: decor.house, money };
    };
    const now = settle();
    stateRef.current = now;
    settledRef.current = now;
    setRawState(now);
  }, []);
  const [mode, setMode] = useState<GameMode>('live');
  /** The game opens on the map of the town; a family's life runs only while its home is on screen */
  const [screen, setScreen] = useState<'town' | 'home'>('town');
  /** The family the map opens with, ready to choose a home for it */
  const [homeSeeker, setHomeSeeker] = useState<string | null>(null);
  const [entering, setEntering] = useState<string | null>(null);
  const [wallMode, setWallMode] = useState<WallDisplayMode>('cutaway');
  /** The floor on view */
  const [level, setLevel] = useState<1 | 2>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);

  const [buildTool, setBuildTool] = useState<BuildToolState>({
    kind: 'select',
    rotation: 0,
  });
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  /** The contact card on screen (a Sim id, or visitor_<friend> for a neighbour) */
  const [contactId, setContactId] = useState<string | null>(null);
  const [phonePage, setPhonePage] = useState<PhonePage>('home');
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [hanging, setHanging] = useState<PictureSource | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [notifLog, setNotifLog] = useState<LoggedNotification[]>([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifOpenRef = useRef(false);
  notifOpenRef.current = notifOpen;
  const [floatingFeedbacks, setFloatingFeedbacks] = useState<FloatingFeedback[]>([]);
  const [buildUndoStack, setBuildUndoStack] = useState<Array<{ house: HouseLayout; money: number }>>([]);
  const [buildRedoStack, setBuildRedoStack] = useState<Array<{ house: HouseLayout; money: number }>>([]);
  const [manualBirthSimId, setManualBirthSimId] = useState<string | null>(null);

  const activeBirthMother = useMemo(() => {
    if (manualBirthSimId) {
      const m = state.sims.find(
        (s) => s.id === manualBirthSimId && !s.isVisitor && Boolean(s.pregnancy)
      );
      if (m) return m;
    }
    return state.sims.find((s) => !s.isVisitor && Boolean(s.pregnancy?.readyForBirth)) ?? null;
  }, [manualBirthSimId, state.sims]);

  const birthModalOpenRef = useRef(false);
  // The card stays open after the decision to show what came of it
  const [chanceShown, setChanceShown] = useState<ReturnType<typeof pendingCard>>(null);
  const chanceDue = pendingCard(state) ?? pendingAsk(state);
  const chanceOpen = chanceShown ?? chanceDue;
  birthModalOpenRef.current = Boolean(activeBirthMother || state.housingChoice || chanceOpen);

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const buildToolRef = useRef(buildTool);
  buildToolRef.current = buildTool;
  const selectedFurnitureIdRef = useRef(selectedFurnitureId);
  selectedFurnitureIdRef.current = selectedFurnitureId;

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
    (rawTitle: string, rawSubtitle?: string, kind: NotificationToast['kind'] = 'info') => {
      const [title, subtitle] = genderNotice(rawTitle, rawSubtitle, [...stateRef.current.sims, ...stateRef.current.friends]);
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cur = stateRef.current;
      // Every notification goes to the board (newest first, capped)
      setNotifLog((prev) =>
        [
          { id, title, subtitle, kind, day: cur.day, clock: formatClock(cur.timeOfDay) },
          // The same notice again only moves up
          ...prev.filter((n, i) => i > 0 || n.title !== title || n.subtitle !== subtitle),
        ].slice(0, 80)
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

      // Life stands still while the player is not looking at the game
      if (document.hidden || screenRef.current === 'town') return;
      if (stateRef.current.speed === 0 || modeRef.current === 'build' || birthModalOpenRef.current) return;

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
    // A hidden tab saved when it was hidden; saving again could overwrite progress made in another tab
    if ((!storageReadyRef.current || document.hidden) && !options?.force) return;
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
            townDays(remote.state) > townDays(local);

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
    const flushIfVisible = () => {
      if (!document.hidden) flush();
    };
    window.addEventListener('beforeunload', flushIfVisible);
    window.addEventListener('pagehide', flushIfVisible);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(saveTimer);
      window.clearInterval(cloudTimer);
      window.removeEventListener('beforeunload', flushIfVisible);
      window.removeEventListener('pagehide', flushIfVisible);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistNow, syncToCloudNow]);

  // Keyboard shortcuts (Ctrl+Z undo, Ctrl+Y redo, R rotate, Space pause, Escape close, Delete furniture)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current === 'town') return;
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
      if ((e.key.toLowerCase() === 'r' || e.key === ']' || e.key.toLowerCase() === 'q' || e.key === '[') && mode === 'build') {
        const delta: -1 | 1 = e.key.toLowerCase() === 'q' || e.key === '[' ? -1 : 1;
        const curTool = buildToolRef.current;
        if (curTool.kind === 'furniture' || curTool.kind === 'move') {
          setBuildTool((prev) => ({
            ...prev,
            rotation: ((prev.rotation + delta + 4) % 4) as 0 | 1 | 2 | 3,
          }));
        } else if (selectedFurnitureIdRef.current) {
          const curHouse = getActiveHouse(stateRef.current);
          const sel = curHouse.furniture.find((f) => f.instanceId === selectedFurnitureIdRef.current);
          if (sel) {
            const nextRot = ((sel.rotation + delta + 4) % 4) as 0 | 1 | 2 | 3;
            if (sel.catalogId === POOL_ID) return turnPool(sel.instanceId, 1);
            const smartPos = findSmartRotatedPlacement(curHouse, sel, nextRot);
            if (smartPos) {
              pushBuildSnapshot();
              soundEngine.playTap();
              setState((prev) => ({
                ...prev,
                house: {
                  ...prev.house,
                  furniture: prev.house.furniture.map((f) =>
                    f.instanceId === sel.instanceId
                      ? { ...f, gridX: smartPos.gridX, gridZ: smartPos.gridZ, off: smartPos.off, rotation: nextRot }
                      : f
                  ),
                },
              }));
            } else {
              pushToast('Неможливо повернути', 'Поруч заважає стіна або інші меблі', 'warning');
            }
          }
        }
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
          const item = itemOf(target);
          const left = settlePools(cur.house.furniture, cur.house.furniture.filter((f) => f.instanceId !== target.instanceId));
          const refund = refundOf(target) + left.refund;
      const withTop = refund + ridersOf(cur.house.furniture, target.instanceId).reduce((n, f) => n + refundOf(f), 0);
          soundEngine.playSell();
          setState((prev) => ({
            ...prev,
            money: prev.money + refund,
            house: {
              ...prev.house,
              furniture: left.furniture,
            },
          }));
          setSelectedFurnitureId(null);
          setBuildTool({ kind: 'select', rotation: 0 });
          pushToast(`Видалено: ${item?.name ?? 'Предмет'}`, `Повернено +§${withTop}`, 'info');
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
  // Music for the place the player is in
  useEffect(() => {
    soundEngine.setPlace(screen === 'town' ? 'town' : activeDrawer === 'cas' ? 'create' : mode === 'build' ? 'build' : 'home');
  }, [screen, mode, activeDrawer]);
  const isEvening = state.timeOfDay >= 20 || state.timeOfDay < 6;
  useEffect(() => soundEngine.setEvening(isEvening), [isEvening]);
  const letters = unreadMessages(state);
  const lettersBefore = useRef(letters);
  useEffect(() => {
    if (letters > lettersBefore.current && screen === 'home') soundEngine.signal('message');
    lettersBefore.current = letters;
  }, [letters, screen]);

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

  /** A Sim at work or school takes no orders: says so and returns true. */
  const blockedWhileAway = useCallback(
    (simId: string): boolean => {
      const cur = stateRef.current;
      const sim = cur.sims.find((s) => s.id === simId);
      const place = sim ? awayPlace(sim) : null;
      if (!sim?.currentAction || !place) return false;
      const back = cur.timeOfDay + (sim.currentAction.durationSec - sim.currentAction.elapsedSec) / 60;
      pushToast(
        `${sim.name.split(' ')[0]} ${place === 'school' ? 'у школі' : place === 'daycare' ? 'у садочку' : place === 'town' ? 'у місті' : 'на роботі'}`,
        `Повернеться о ${pad2(Math.round(back * 60) / 60)}`,
        'info'
      );
      return true;
    },
    [pushToast]
  );

  // Enqueue one or more actions onto a Sim WITHOUT interrupting their current action!
  const orderRef = useRef<PlayerOrder>({ n: 0, kind: 'walk' });
  const enqueueForSim = useCallback(
    // The label is kept for callers; the queue itself is shown as pictograms, so no toast is needed.
    (simId: string, actions: SimAction[], _queueNoticeLabel?: string) => {
      if (actions.length === 0) return;
      sceneSound.answer(simId);
      const first = actions[0];
      orderRef.current = { n: orderRef.current.n + 1, kind: first.socialPayload ? 'talk' : first.furnitureId ? 'use' : 'walk' };
      setState((prev) => {
        const house = getActiveHouse(prev);
        return {
          ...prev,
          sims: prev.sims.map((s) =>
            s.id === simId && !awayPlace(s) ? enqueueSimActions(s, actions, house, prev.sims) : s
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
    if (blockedWhileAway(simId)) return;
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

    // TV or a coffee table: walk to a sofa or armchair, sit on it, and face that thing
    const tvSeat = findBestSeatFor(activeHouse, furn, state.sims, activeSim.id);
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

  /** Fresh clothes from the wardrobe, worn until bedtime */
  const handleDress = (furnitureId: string, slot: OutfitSlot | 'day' | 'auto', label: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn || !activeSim) return;
    const spot = getInteractionSpot(furn, activeHouse, activeSim.x, activeSim.z);
    soundEngine.playTap();
    enqueueForSim(
      activeSim.id,
      [
        {
          id: `dress_${slot}_${Date.now()}`,
          label: `Перевдягнутися: ${label}`,
          furnitureId: furn.instanceId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 2,
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
        },
      ],
      label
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
  const handleStartPainting = (furnitureId: string, picture: Omit<PaintingChoice, 'style'> & { style?: PaintingChoice['style'] }) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const existing = furn.easelState;
    const remainingRatio = existing && existing.progress < 100 ? Math.max(0.05, 1 - existing.progress / 100) : 1;
    const durationSec = Math.max(0.5, paintingSteps(picture) * remainingRatio);
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = `Малювати: ${PAINTING_TECHNIQUES.find((t) => t.id === (picture.technique ?? 'oil'))!.label.toLowerCase()}`;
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
          paintingStyle: picture.style,
          paintingTechnique: picture.technique,
          paintingSize: picture.size,
        },
      ],
      label
    );
    setContextMenu(null);
  };

  /** Learning from a textbook, or paying for an online course */
  const handleStudy = (furnitureId: string, skill: SkillKey, course: boolean) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn || !activeSim) return;
    const price = course ? coursePrice(skillLevel(activeSim, skill)) : 0;
    if (state.money < price) return;
    const spot = getInteractionSpot(furn, activeHouse, activeSim.x, activeSim.z);
    const label = `${course ? 'Курс' : 'Підручник'}: ${SKILL_META[skill].label}`;
    soundEngine.playTap();
    if (price) setState((prev) => ({ ...prev, money: Math.max(0, prev.money - price) }));
    enqueueForSim(
      activeSim.id,
      [
        {
          id: `${course ? 'course' : 'book'}_${skill}_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: course ? COURSE_MINUTES : BOOK_MINUTES,
          elapsedSec: 0,
          needEffects: { fun: course ? 4 : 8 },
          skillGain: { skill, xp: 0 },
          pace: course ? COURSE_PACE : bookPace(activeSim, skill),
          statKey: course ? undefined : 'booksRead',
          animation: course ? 'type' : 'sit',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  /** One Sim teaches another; both are busy together */
  const handleLesson = (mentorId: string, pupilId: string, skill: SkillKey) => {
    const cur = stateRef.current;
    const mentor = cur.sims.find((s) => s.id === mentorId);
    const pupil = cur.sims.find((s) => s.id === pupilId);
    if (!mentor || !pupil) return;
    const dist = Math.hypot(mentor.x - pupil.x, mentor.z - pupil.z) || 1;
    const { teach, learn } = lessonActions(mentor, pupil, skill, {
      x: clampLotX(pupil.x + ((mentor.x - pupil.x) / dist) * 0.85, 0.7),
      z: clampLotZ(pupil.z + ((mentor.z - pupil.z) / dist) * 0.85, 0.7),
    });
    soundEngine.playTap();
    setState((prev) => {
      const house = getActiveHouse(prev);
      return {
        ...prev,
        sims: prev.sims.map((s) =>
          s.id === mentorId || s.id === pupilId
            ? enqueueSimActions(
                { ...s, currentAction: null, actionQueue: [], path: [] },
                [s.id === mentorId ? teach : learn],
                house,
                prev.sims
              )
            : s
        ),
      };
    });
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

  // The shop at home
  const business: BusinessActions = {
    onKind: (kind) => {
      soundEngine.playTap();
      setState((prev) => setBusiness(prev, kind));
    },
    onOpen: (sellerId) => {
      soundEngine.playCelebrate();
      setContextMenu(null);
      setState((prev) => openShop(prev, sellerId));
      pushToast('Крамницю відчинено', 'Покупці приходять із вулиці через хвіртку', 'success');
    },
    onClose: () => {
      soundEngine.playTap();
      setContextMenu(null);
      const t = stateRef.current.business?.today;
      setState(closeShop);
      pushToast('Крамницю зачинено', t?.sold ? `Сьогодні продано ${t.sold} на §${t.income}` : undefined, 'info');
    },
    onMake: (id) => {
      const cur = stateRef.current;
      const sim = cur.sims.find((s) => s.id === cur.selectedSimId);
      const product = cur.business && BIZ_KINDS[cur.business.kind].products.find((p) => p.id === id);
      const action = sim && product && makeAction(cur, product, sim);
      setContextMenu(null);
      if (!action || blockedWhileAway(sim.id)) return;
      soundEngine.playTap();
      enqueueForSim(sim.id, [action]);
      if (activeDrawer) pushToast(`${sim.name.split(' ')[0]}: ${product.name.toLowerCase()}`, 'Додано до справ', 'info');
    },
    onChange: (change) => {
      soundEngine.playTap();
      setState((prev) => (prev.business ? { ...prev, business: { ...prev.business, ...change } } : prev));
    },
    onStockCrop: (crop) => {
      soundEngine.playTap();
      setState((prev) => stockCrop(prev, crop));
    },
    onStockPicture: (id) => {
      soundEngine.playTap();
      setState((prev) => stockPicture(prev, id));
    },
    onTakeBack: (id) => {
      soundEngine.playTap();
      setState((prev) => takeBack(prev, id));
    },
    onBuyCounter: () => {
      const item = CATALOG_MAP[COUNTER_ID];
      if (state.money < item.price) return pushToast('Недостатньо коштів', `Прилавок коштує §${item.price}`, 'warning');
      setActiveDrawer(null);
      handleSetMode('build');
      setSelectedFurnitureId(null);
      setBuildTool({ kind: 'furniture', catalogId: COUNTER_ID, color: item.defaultColor, rotation: 0 });
      pushToast('Оберіть місце для прилавка', 'Лицем до покупців, а позаду — місце для продавця', 'info');
    },
  };

  // Own paintings on the walls
  const changeHouse = (change: (house: HouseLayout) => HouseLayout) => setState((prev) => ({ ...prev, house: change(prev.house) }));

  const handleStartHanging = (from: PictureSource) => {
    soundEngine.playTap();
    setContextMenu(null);
    if ('easelId' in from && (state.house.pictures?.length ?? 0) >= MAX_PICTURES) {
      pushToast('Картин уже забагато', `Продайте якусь: місця вистачає на ${MAX_PICTURES}`, 'warning');
      return;
    }
    // Lowered walls leave nothing to hang it on, and the roof would be in the way
    if (wallMode === 'low' || wallMode === 'roof') setWallMode('cutaway');
    if (mode === 'build') {
      setBuildTool({ kind: 'select', rotation: 0 });
      setSelectedFurnitureId(null);
    }
    setHanging(from);
  };

  const handleHangAt = (face: WallFace) => {
    if (!hanging) return;
    if (mode === 'build') pushBuildSnapshot();
    soundEngine.playPlace();
    changeHouse((house) => placePicture(house, hanging, face));
    setHanging(null);
  };

  const handleStorePicture = (from: PictureSource) => {
    if (mode === 'build') pushBuildSnapshot();
    soundEngine.playTap();
    changeHouse((house) => placePicture(house, from, null));
    pushToast('Картина в коморі', 'Дістати її можна через мольберт', 'info');
    setHanging(null);
    setContextMenu(null);
  };

  const handleSellPicture = (id: string) => {
    const art = state.house.pictures?.find((p) => p.id === id)?.art;
    if (!art) return;
    const price = Math.round(art.value * (getActiveScenario(state)?.rules.bonusIncome ? 1.35 : 1));
    soundEngine.playCelebrate();
    setState((prev) =>
      prev.house.pictures?.some((p) => p.id === id)
        ? {
            ...prev,
            money: prev.money + price,
            stats: { ...prev.stats, moneyEarned: prev.stats.moneyEarned + price },
            house: withoutPicture(prev.house, id),
          }
        : prev
    );
    pushToast(`Картину продано: +§${price}`, `«${art.title}»`, 'reward');
    setContextMenu(null);
  };

  const handleAdmire = (id: string) => {
    const picture = sortPictures(state.house).hung.find((p) => p.id === id);
    const action = picture && activeSim && admireAction(state.house, picture, activeSim);
    if (!action) return;
    soundEngine.playTap();
    enqueueForSim(activeSim.id, [action], action.label);
    setContextMenu(null);
  };

  const handlePictureClick = (id: string, screenX: number, screenY: number) => {
    if (state.visitingFriendId) return;
    if (mode === 'build') {
      if (buildTool.kind === 'delete') handleStorePicture({ pictureId: id });
      else handleStartHanging({ pictureId: id });
      return;
    }
    const art = state.house.pictures?.find((p) => p.id === id)?.art;
    if (!art) return;
    soundEngine.playTap();
    setContextMenu({ kind: 'picture', pictureId: id, title: `«${art.title}»`, subtitle: '', screenX, screenY });
  };

  const handleNotebookClick = (simId: string, screenX: number, screenY: number) => {
    const owner = state.sims.find((s) => s.id === simId);
    if (!owner) return;
    soundEngine.playTap();
    setContextMenu({ kind: 'notebook', targetSimId: simId, title: `Зошит: ${owner.name.split(' ')[0]}`, subtitle: '', screenX, screenY });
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
    if (!furn || !sim || !canCode(sim)) return;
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
    const lock = cookLock(sim, recipe);
    if (lock) {
      pushToast('Поки що ні', lock, 'warning');
      return;
    }
    const actions = buildCookAndEatActions(usableHouse(state, activeHouse), recipe, { ...options, own: ownFor(recipe, state.bag) });
    if (actions.length === 0) {
      pushToast('Потрібні кухонні меблі', 'Додайте холодильник або плиту в режимі будівництва', 'warning');
      return;
    }
    soundEngine.playTap();
    const queueLabel = recipe.isBirthdayCake
      ? `Спекти: ${recipe.label}`
      : `Приготувати та поїсти: ${recipe.label}`;
    enqueueForSim(sim.id, actions, queueLabel);
    setContextMenu(null);
  };

  const handleBlowCandlesOnTable = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn?.servedMeal?.isBirthdayCake || !sim) return;
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = 'Задути свічки (День народження)';
    enqueueForSim(
      sim.id,
      [
        {
          id: `blow_candles_${Date.now()}`,
          label,
          furnitureId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 4.5,
          elapsedSec: 0,
          needEffects: { fun: 32, social: 16 },
          animation: 'idle',
          hobbyKind: 'blow_candles',
          recipeId: 'birthday_cake',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleRelightCandlesOnTable = (furnitureId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId && f.servedMeal?.isBirthdayCake
            ? { ...f, servedMeal: { ...f.servedMeal, candlesLit: true } }
            : f
        ),
      },
    }));
    pushToast('Свічки запалено!', 'Торт готовий до нового святкування дня народження', 'info');
    setContextMenu(null);
  };

  const handleEatServedMeal = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!isEdible(furn?.servedMeal) || !activeSim) return;
    soundEngine.playTap();
    enqueueForSim(activeSim.id, [eatServedAction(activeHouse, furn!, activeSim)]);
    setContextMenu(null);
  };

  const handleCallToTable = (furnitureId: string, who: SimCharacter[]) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!isEdible(furn?.servedMeal)) return;
    soundEngine.playTap();
    who.forEach((s) => enqueueForSim(s.id, [eatServedAction(activeHouse, furn!, s)]));
    pushToast('До столу!', who.map((s) => s.name.split(' ')[0]).join(', '), 'info');
    setContextMenu(null);
  };

  const handleEatLeftover = (fridgeId: string, meal: ServedMealState) => {
    const fridge = activeHouse.furniture.find((f) => f.instanceId === fridgeId);
    if (!fridge || !activeSim) return;
    soundEngine.playTap();
    enqueueForSim(activeSim.id, leftoverActions(activeHouse, fridge, meal, activeSim));
    setContextMenu(null);
  };

  const handleSetLightMode = (furnitureId: string, mode: LightMode) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        furniture: prev.house.furniture.map((f) =>
          f.instanceId === furnitureId ? { ...f, lightMode: mode === 'auto' ? undefined : mode } : f
        ),
      },
    }));
    setContextMenu(null);
  };

  const handleClearServedMeal = (furnitureId: string) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    if (!furn?.servedMeal || !activeSim) return;
    soundEngine.playTap();
    enqueueForSim(activeSim.id, clearTableActions(activeHouse, furn, activeSim));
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

  const handleHarvestGarden = (furnitureId: string, keepCrop = false) => {
    const furn = activeHouse.furniture.find((f) => f.instanceId === furnitureId);
    const sim = activeSim;
    if (!furn || !sim) return;
    const spot = getInteractionSpot(furn, activeHouse, sim.x, sim.z);
    soundEngine.playTap();
    const label = keepCrop ? 'Зібрати врожай для кухні' : 'Зібрати та продати врожай';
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
          keepCrop,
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
  const turnPool = (id: string, delta: -1 | 1) => {
    const { house } = stateRef.current;
    const pool = house.furniture.find((f) => f.instanceId === id);
    if (!pool) return;
    const turned = { ...pool, rotation: 0 as const, pool: turnShape(shapeOf(pool), delta) };
    const next = [...house.furniture.filter((f) => f.instanceId !== id), turned];
    if (!canPlaceFurniture({ ...house, furniture: next }, POOL_ID, turned.gridX, turned.gridZ, 0, id)) {
      pushToast('Неможливо повернути', 'Поруч заважає стіна або меблі', 'warning');
      return;
    }
    const left = settlePools(house.furniture, next);
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({ ...prev, money: prev.money + left.refund, house: { ...prev.house, furniture: left.furniture } }));
  };

  /** Ladders and rings follow their pool */
  const settle = (before: PlacedFurniture[], after: PlacedFurniture[]) => settlePools(before, after).furniture;

  const handleFloorClick = useCallback(
    (gridX: number, gridZ: number, worldX: number, worldZ: number, on?: PlacedFurniture['on'], screen?: { x: number; y: number }) => {
      setContextMenu(null);

      if (mode === 'live') {
        soundEngine.playTap();
        const clampedX = clampLotX(worldX);
        const clampedZ = clampLotZ(worldZ);
        const curState = stateRef.current;
        if (blockedWhileAway(curState.selectedSimId)) return;
        // A tap on dirt sends the Sim to clean it
        const mess = curState.visitingFriendId
          ? undefined
          : curState.house.mess?.find((m) => Math.hypot(m.x - worldX, m.z - worldZ) < 0.42);
        if (mess) {
          enqueueForSim(curState.selectedSimId, [cleanAction(mess)]);
          return;
        }
        const activeWalker = curState.sims.find((s) => s.id === curState.selectedSimId);
        const near = (f: { x: number; z: number }) => Math.hypot(f.x - worldX, f.z - worldZ);
        const find = findsHere(curState).filter((f) => near(f) < 0.75).sort((a, b) => near(a) - near(b))[0];
        if (find && activeWalker && mayCollect(activeWalker)) {
          enqueueForSim(activeWalker.id, [pickUpAction(find)]);
          return;
        }
        if (activeWalker && !AGE_STAGE_META[getSimAgeGroup(activeWalker)].canWalkFreely) {
          pushToast(
            'Малюк ще не ходить самостійно',
            'Оберіть дорослого персонажа, щоб доглядати за ним',
            'info'
          );
          return;
        }
        const man = snowmanAt(curState, { x: worldX, z: worldZ });
        if (screen && activeWalker && (man || onSnow(curState, { x: worldX, z: worldZ })) && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(activeWalker))) {
          setContextMenu({ kind: 'snow', spot: { x: clampedX, z: clampedZ }, title: man ? 'Сніговик' : 'Сніг', subtitle: '', screenX: screen.x, screenY: screen.y });
          return;
        }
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
        const curSelId = selectedFurnitureIdRef.current;
        if (curSelId && gridX >= 0 && gridZ >= 0) {
          const cur = stateRef.current;
          const sel = cur.house.furniture.find((f) => f.instanceId === curSelId);
          if (sel) {
            const selId = sel.variant ?? sel.catalogId;
            if (!sel.on && !isFine(selId) && sel.gridX === gridX && sel.gridZ === gridZ) return;
            const to: Aim = isFine(selId)
              ? aimAt(cur.house, selId, { x: gridX, z: gridZ }, { x: worldX, z: worldZ }, sel.rotation, (x, z, r, off) => canPlaceFurniture(cur.house, selId, x, z, r, sel.instanceId, off), sel.instanceId)
              : { x: gridX, z: gridZ, rotation: sel.rotation };
            if (!canPlaceFurniture(cur.house, selId, to.x, to.z, to.rotation, sel.instanceId, to.off)) {
              pushToast('Сюди не можна поставити', 'Заважає стіна або інші меблі — оберіть вільне місце', 'warning');
              return;
            }
            pushBuildSnapshot();
            soundEngine.playPlace();
            setState((prev) => ({
              ...prev,
              house: {
                ...prev.house,
                furniture: settle(prev.house.furniture, prev.house.furniture.map((f) =>
                  f.instanceId === curSelId ? { ...f, gridX: to.x, gridZ: to.z, off: to.off, rotation: to.rotation, on: undefined } : f
                )),
              },
            }));
            return;
          }
        }
        setSelectedFurnitureId(null);
        return;
      }

      if (buildTool.kind === 'move' && buildTool.movingInstanceId && buildTool.catalogId) {
        const cur = stateRef.current;
        const { catalogId: movedCat, movingInstanceId } = buildTool;
        const spot = aimAt(cur.house, movedCat, { x: gridX, z: gridZ }, { x: worldX, z: worldZ }, buildTool.rotation, (x, z, r, off) =>
          canPlaceFurniture(cur.house, movedCat, x, z, r, movingInstanceId, off), movingInstanceId
        );
        gridX = spot.x;
        gridZ = spot.z;
        const turned = movedCat === POOL_ID ? 0 : spot.rotation;
        if (!on && !canPlaceFurniture(cur.house, movedCat, gridX, gridZ, turned, movingInstanceId, spot.off)) {
          pushToast('Сюди не можна поставити', isWallThing(movedCat) ? 'Потрібна вільна стіна: без дверей, високих шаф і картин' : 'Заважає стіна або інші меблі — оберіть вільне місце', 'warning');
          return;
        }
        if (postHoldsRoof(cur.house, buildTool.movingInstanceId, { gridX, gridZ })) {
          pushToast('Колона тримає дах', 'Спершу приберіть дах над нею', 'warning');
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        const movedId = buildTool.movingInstanceId;
        setState((prev) => ({
          ...prev,
          house: {
            ...prev.house,
            furniture: settle(prev.house.furniture, prev.house.furniture.map((f) =>
              f.instanceId === movedId
                ? { ...f, gridX, gridZ, off: on ? undefined : spot.off, rotation: turned, on }
                : f
            )),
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
        const spot = aimAt(cur.house, item.id, { x: gridX, z: gridZ }, { x: worldX, z: worldZ }, buildTool.rotation, (x, z, r, off) => canPlaceFurniture(cur.house, item.id, x, z, r, undefined, off));
        gridX = spot.x;
        gridZ = spot.z;
        if (!on && !canPlaceFurniture(cur.house, item.id, gridX, gridZ, spot.rotation, undefined, spot.off)) {
          if (isPoolThing(item.id))
            pushToast(waterCells(cur.house).size ? 'Поставте біля басейну' : 'Спершу викопайте басейн', waterCells(cur.house).size ? 'Торкніться води або її краю' : 'Двір → Басейн', 'warning');
          else
            pushToast(
              'Сюди не можна поставити',
              (isStairs(item.id) && stairsProblem(cur.house, gridX, gridZ, spot.rotation)) ||
                (isStairs(item.id)
                  ? 'Сходам треба вільне місце внизу і вгорі — поверніть або оберіть інше місце'
                  : isWallThing(item.id)
                  ? 'Потрібна вільна стіна: без дверей, високих шаф і картин'
                  : 'Заважає стіна або інші меблі — поверніть (R) або оберіть іншу клітинку'),
              'warning'
            );
          return;
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        const newId = `furn_${Date.now()}`;
        if (isStairs(item.id)) {
          setBuildTool({ kind: 'select', rotation: 0 });
          // Stairs may stand anywhere, but nobody uses them when their foot is shut in
          const { bottom } = stairsFrom({ instanceId: newId, gridX, gridZ, rotation: spot.rotation });
          const withStairs = { ...cur.house, furniture: [...cur.house.furniture, { instanceId: newId, catalogId: item.id, gridX, gridZ, rotation: spot.rotation, color: item.defaultColor }] };
          const end = findPathWorld(withStairs, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5, bottom.x + 0.5, bottom.z + 0.5, undefined, true).at(-1);
          if (!end || Math.hypot(end.x - bottom.x - 0.5, end.z - bottom.z - 0.5) > 0.6)
            pushToast('До сходів не пройти', 'Звільніть шлях до нижньої сходинки або поверніть сходи', 'warning');
        }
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
                ...placedAs(item.id),
                gridX,
                gridZ,
                rotation: spot.rotation,
                color: buildTool.color ?? item.defaultColor,
                ...(on ? { on } : spot.off ? { off: spot.off } : {}),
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
    [mode, buildTool, pushToast, enqueueForSim, blockedWhileAway, pushBuildSnapshot]
  );

  // Wall face swipe painting strictly bounded to single enclosed room or exterior faces
  const wallPaintSnapshottedRef = useRef(false);
  const handleWallPaintFaces = useCallback(
    (targets: Array<{ wallId: string; side: 'A' | 'B' }>, isStrokeStart: boolean) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId || targets.length === 0) return;
      const tool = buildToolRef.current;
      if (tool.kind !== 'wall_paint') return;
      if (isStrokeStart) {
        wallPaintSnapshottedRef.current = false;
      }

      const styleId = tool.wallStyleId;
      const isReset = styleId === '__reset__';
      const isColorOnly = styleId === '__color_only__';
      const ws = !isReset && !isColorOnly && styleId ? WALL_STYLES.find((w) => w.id === styleId) : undefined;
      if (!isReset && !isColorOnly && !ws) return;

      const panelCost = ws ? (ws.price === 0 ? 0 : Math.max(8, Math.round(ws.price / 10))) : 0;

      const resolveNextCoat = (seg: HouseLayout['walls'][number], side: 'A' | 'B') => {
        if (isReset) return undefined;
        const curCoat = side === 'A' ? seg.coatA : seg.coatB;
        if (isColorOnly) {
          const baseStyle = curCoat?.styleId ?? stateRef.current.house.wallStyleId;
          return { styleId: baseStyle, ...(tool.wallColor ? { color: tool.wallColor } : {}) };
        }
        return { styleId: ws!.id, ...(tool.wallColor ? { color: tool.wallColor } : {}) };
      };

      const isSameCoat = (
        a: { styleId: string; color?: string } | undefined,
        b: { styleId: string; color?: string } | undefined
      ) => (a?.styleId ?? '') === (b?.styleId ?? '') && (a?.color ?? '') === (b?.color ?? '');

      const hasAnyChange = targets.some(({ wallId, side }) => {
        const seg = stateRef.current.house.walls.find((w) => w.id === wallId);
        if (!seg) return false;
        const curCoat = side === 'A' ? seg.coatA : seg.coatB;
        const nextCoat = resolveNextCoat(seg, side);
        return !isSameCoat(curCoat, nextCoat);
      });
      if (!hasAnyChange) return;

      if (panelCost > 0 && stateRef.current.money < panelCost) {
        if (isStrokeStart) {
          pushToast('Недостатньо коштів', `Потрібно §${panelCost} за секцію стіни`, 'warning');
        }
        return;
      }

      if (!wallPaintSnapshottedRef.current) {
        wallPaintSnapshottedRef.current = true;
        pushBuildSnapshot();
        soundEngine.playPlace();
      }

      setState((prev) => {
        let remainingMoney = prev.money;
        const byWall = new Map<string, Set<'A' | 'B'>>();
        for (const t of targets) {
          const set = byWall.get(t.wallId) ?? new Set<'A' | 'B'>();
          set.add(t.side);
          byWall.set(t.wallId, set);
        }
        let changed = 0;
        const nextWalls = prev.house.walls.map((seg) => {
          const sides = byWall.get(seg.id);
          if (!sides) return seg;
          let updated = seg;
          for (const side of sides) {
            const curCoat = side === 'A' ? updated.coatA : updated.coatB;
            const nextCoat = isReset
              ? undefined
              : isColorOnly
              ? {
                  styleId: curCoat?.styleId ?? prev.house.wallStyleId,
                  ...(tool.wallColor ? { color: tool.wallColor } : {}),
                }
              : {
                  styleId: ws!.id,
                  ...(tool.wallColor ? { color: tool.wallColor } : {}),
                };
            if (isSameCoat(curCoat, nextCoat)) continue;
            if (panelCost > 0 && remainingMoney < panelCost) continue;
            remainingMoney -= panelCost;
            changed += 1;
            updated = side === 'A' ? { ...updated, coatA: nextCoat } : { ...updated, coatB: nextCoat };
          }
          return updated;
        });
        if (changed === 0) return prev;
        return {
          ...prev,
          money: remainingMoney,
          house: { ...prev.house, walls: nextWalls },
        };
      });
    },
    [mode, pushBuildSnapshot, pushToast]
  );

  // Long-press drag-to-move handlers for furniture
  const handleBeginDragMove = useCallback(
    (instanceId: string) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const curHouse = getActiveHouse(stateRef.current);
      const placed = curHouse.furniture.find((f) => f.instanceId === instanceId);
      if (!placed) return;
      soundEngine.playTap();
      setSelectedFurnitureId(instanceId);
      setContextMenu(null);
      setBuildTool({
        kind: 'move',
        catalogId: placed.variant ?? placed.catalogId,
        color: placed.color,
        rotation: placed.rotation,
        movingInstanceId: instanceId,
      });
    },
    [mode]
  );

  const handleFinishDragMove = useCallback(
    (instanceId: string, gridX: number, gridZ: number, on?: PlacedFurniture['on'], at?: { x: number; z: number }) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const cur = stateRef.current;
      const placed = cur.house.furniture.find((f) => f.instanceId === instanceId);
      if (!placed) {
        setBuildTool({ kind: 'select', rotation: 0 });
        return;
      }
      const asked =
        buildToolRef.current.movingInstanceId === instanceId
          ? buildToolRef.current.rotation
          : placed.rotation;
      const placedId = placed.variant ?? placed.catalogId;
      // Dropped where it was: it keeps its exact place
      const spot: Aim =
        !at && !on && gridX === placed.gridX && gridZ === placed.gridZ && asked === placed.rotation
          ? { x: gridX, z: gridZ, rotation: asked, off: placed.off }
          : aimAt(cur.house, placedId, { x: gridX, z: gridZ }, at, asked, (x, z, r, off) => canPlaceFurniture(cur.house, placedId, x, z, r, instanceId, off), instanceId);
      gridX = spot.x;
      gridZ = spot.z;
      const rot = placed.catalogId === POOL_ID ? placed.rotation : spot.rotation;
      if (placed.gridX !== gridX || placed.gridZ !== gridZ || placed.rotation !== rot || on || placed.on || spot.off?.x !== placed.off?.x || spot.off?.z !== placed.off?.z) {
        if (!on && !canPlaceFurniture(cur.house, placedId, gridX, gridZ, rot, instanceId, spot.off)) {
          soundEngine.playTap();
          pushToast(
            'Сюди не можна поставити',
            (isStairs(placed.catalogId) && stairsProblem(cur.house, gridX, gridZ, rot, instanceId)) || 'Заважає стіна або інші меблі',
            'warning'
          );
        } else if (postHoldsRoof(cur.house, instanceId, { gridX, gridZ })) {
          pushToast('Колона тримає дах', 'Спершу приберіть дах над нею', 'warning');
        } else {
          pushBuildSnapshot();
          soundEngine.playPlace();
          setState((prev) => ({
            ...prev,
            house: {
              ...prev.house,
              furniture: settle(prev.house.furniture, prev.house.furniture.map((f) =>
                f.instanceId === instanceId ? { ...f, gridX, gridZ, off: on ? undefined : spot.off, rotation: rot, on } : f
              )),
            },
          }));
        }
      } else {
        soundEngine.playPlace();
      }
      setSelectedFurnitureId(instanceId);
      setBuildTool({ kind: 'select', rotation: 0 });
    },
    [mode, pushBuildSnapshot, pushToast]
  );

  const handleDeleteFurnitureAt = useCallback(
    (instanceId: string) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const cur = stateRef.current;
      const target = cur.house.furniture.find((f) => f.instanceId === instanceId);
      if (!target) return;
      if (postHoldsRoof(cur.house, instanceId)) {
        pushToast('Колона тримає дах', 'Спершу приберіть дах над нею', 'warning');
        return;
      }
      pushBuildSnapshot();
      const item = itemOf(target);
      const left = settlePools(cur.house.furniture, cur.house.furniture.filter((f) => f.instanceId !== instanceId));
      const refund = refundOf(target) + left.refund;
      const withTop = refund + ridersOf(cur.house.furniture, target.instanceId).reduce((n, f) => n + refundOf(f), 0);
      soundEngine.playSell();
      setState((prev) => ({
        ...prev,
        money: prev.money + refund,
        house: {
          ...prev.house,
          furniture: left.furniture,
        },
      }));
      if (selectedFurnitureIdRef.current === instanceId) setSelectedFurnitureId(null);
      pushToast(`Видалено: ${item?.name ?? 'Предмет'}`, `+§${withTop}`, 'info');
    },
    [mode, pushBuildSnapshot, pushToast]
  );

  const handleRemoveOpening = (wallId: string) => {
    if (stateRef.current.visitingFriendId) return;
    pushBuildSnapshot();
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        walls: prev.house.walls.map((w) =>
          w.id === wallId ? { ...w, opening: 'none' as const, openingColor: undefined } : w
        ),
      },
    }));
  };

  const handleDeleteFloorAt = useCallback(
    (gridX: number, gridZ: number) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const key = `${gridX},${gridZ}`;
      if (!stateRef.current.house.floorTiles[key]) return;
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
    },
    [mode, pushBuildSnapshot]
  );

  // Batch single-room swipe-to-paint floor tiles (1 undo step per full swipe stroke!)
  const floorStrokeSnapshottedRef = useRef(false);
  const handleFloorPaintCells = useCallback(
    (cells: Array<{ x: number; z: number }>, isStrokeStart: boolean) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId || cells.length === 0) return;
      if (isUp(cells[0].x) && buildTool.floorStyleId !== '__erase__') {
        const ground = upperGround(stateRef.current.house);
        cells = cells.filter((c) => ground.has(`${c.x},${c.z}`));
        if (cells.length === 0) {
          if (isStrokeStart) pushToast('Тут підлога не триматиметься', 'Другий поверх стоїть на кімнатах; балкон може виступати на одну клітинку', 'warning');
          return;
        }
      }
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
      const openingType: 'door' | 'window' | null =
        seg?.opening === 'door'
          ? 'door'
          : seg?.opening === 'window' || (seg && isStarterWindow(seg))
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
      const floorUp = upperFloor(cur.house);
      let fresh = edges.filter(
        (e) =>
          !byId.has(`${e.orientation}_${e.x}_${e.z}`) &&
          (!isUp(e.x) || floorUp.has(`${e.x},${e.z}`) || floorUp.has(e.orientation === 'h' ? `${e.x},${e.z - 1}` : `${e.x - 1},${e.z}`))
      );
      const taken = edgesTaken(cur.house);
      const inWay = fresh.map((e) => taken.get(`${e.orientation}_${e.x}_${e.z}`)).find(Boolean);
      if (inWay) {
        fresh = fresh.filter((e) => !taken.has(`${e.orientation}_${e.x}_${e.z}`));
        pushToast('Стіна не пройде крізь меблі', `Спершу пересуньте: ${itemOf(inWay)?.name ?? 'меблі'}`, 'warning');
      }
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
        if (!existing) {
          soundEngine.playTap();
          pushToast(
            'Оберіть існуючу стіну',
            moving.opening === 'door'
              ? 'Двері можна перенести лише на вже зведену стіну'
              : 'Вікно можна перенести лише на вже зведену стіну',
            'warning'
          );
          return;
        }
        if (moving.opening === 'door') {
          const check = canPlaceDoorOnWall(stateRef.current.house, { x, z, orientation });
          if (!check.ok) {
            soundEngine.playTap();
            pushToast(
              'Двері не зможуть відкритися',
              check.blockerName
                ? `Звільніть місце біля стіни (заважає: ${check.blockerName})`
                : 'З одного з боків стіни є перешкода',
              'warning'
            );
            return;
          }
        }
        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => {
          const nextWalls = prev.house.walls.map((w) => {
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
        if (!existing) {
          soundEngine.playTap();
          pushToast(
            'Потрібна існуюча стіна',
            openingMode === 'door'
              ? 'Двері ставляться лише на вже зведену стіну'
              : 'Вікна ставляться лише на вже зведену стіну',
            'warning'
          );
          return;
        }

        const chosenColor =
          buildTool.openingColor ??
          (openingMode === 'door'
            ? stateRef.current.house.doorColor
            : stateRef.current.house.windowColor);

        const isSameOpening = existing.opening === openingMode;
        const isSameColor = (existing.openingColor ?? '') === (chosenColor ?? '');
        const removingOpening = isSameOpening && isSameColor;

        if (!removingOpening && openingMode === 'door') {
          const doorCheck = canPlaceDoorOnWall(stateRef.current.house, { x, z, orientation });
          if (!doorCheck.ok) {
            soundEngine.playTap();
            pushToast(
              'Двері не зможуть відкритися',
              doorCheck.blockerName
                ? `Звільніть простір біля стіни (заважає: ${doorCheck.blockerName})`
                : 'З одного з боків стіни є перешкода',
              'warning'
            );
            return;
          }
        }

        if (!removingOpening && openingMode === 'window') {
          const winCheck = canPlaceWindowOnWall(stateRef.current.house, { x, z, orientation });
          if (!winCheck.ok) {
            soundEngine.playTap();
            pushToast('Потрібна існуюча стіна', 'Вікна ставляться лише на вже зведену стіну', 'warning');
            return;
          }
        }

        const isNewOpeningOnWall = !removingOpening && (!existing.opening || existing.opening === 'none');
        const openingCost = isNewOpeningOnWall ? 45 : 0;
        if (openingCost > 0 && stateRef.current.money < openingCost) {
          pushToast('Недостатньо коштів', `Потрібно §${openingCost} для встановлення`, 'warning');
          return;
        }

        pushBuildSnapshot();
        soundEngine.playPlace();
        setState((prev) => {
          if (openingCost > 0 && prev.money < openingCost) return prev;
          const nextOpening = removingOpening ? 'none' : openingMode;
          const nextColor = nextOpening === 'none' ? undefined : chosenColor;
          return {
            ...prev,
            money: prev.money - openingCost,
            house: {
              ...prev.house,
              walls: prev.house.walls.map((w) =>
                w.id === id ? { ...w, opening: nextOpening, openingColor: nextColor } : w
              ),
            },
          };
        });
        return;
      }

      const inWay = existing ? undefined : edgesTaken(stateRef.current.house).get(id);
      if (inWay) {
        pushToast('Стіна не пройде крізь меблі', `Спершу пересуньте: ${itemOf(inWay)?.name ?? 'меблі'}`, 'warning');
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

  // Adaptive & Custom Roof Builder handlers
  const handleChangeRoofStyle = useCallback(
    (style: RoofShapeId) => {
      if (stateRef.current.visitingFriendId) return;
      pushBuildSnapshot();
      soundEngine.playPlace();
      setWallMode('roof');
      setState((prev) => ({
        ...prev,
        house: {
          ...prev.house,
          roofStyle: style,
          roofSections:
            style === 'none'
              ? undefined
              : prev.house.roofSections?.map((s) => ({ ...s, shape: style })),
        },
      }));
      if (style !== 'none') {
        setBuildTool((prev) =>
          prev.kind === 'roof' ? { ...prev, roofShape: style } : prev
        );
      }
    },
    [pushBuildSnapshot]
  );

  const handleChangeRoofColor = useCallback(
    (color: string) => {
      if (stateRef.current.visitingFriendId) return;
      pushBuildSnapshot();
      soundEngine.playTap();
      setWallMode('roof');
      setState((prev) => ({
        ...prev,
        house: {
          ...prev.house,
          roofColor: color,
          roofSections: prev.house.roofSections?.map((s) => ({ ...s, color })),
        },
      }));
      setBuildTool((prev) =>
        prev.kind === 'roof' ? { ...prev, roofColor: color } : prev
      );
    },
    [pushBuildSnapshot]
  );

  const handleAutoFitRoof = useCallback(() => {
    if (stateRef.current.visitingFriendId) return;
    pushBuildSnapshot();
    soundEngine.playPlace();
    setWallMode('roof');
    setState((prev) => ({
      ...prev,
      house: {
        ...prev.house,
        roofStyle: prev.house.roofStyle === 'none' ? 'gable' : prev.house.roofStyle ?? 'gable',
        roofSections: undefined,
      },
    }));
    pushToast('Авто-дах увімкнено', 'Усі замкнуті кімнати автоматично накриті дахом', 'success');
  }, [pushBuildSnapshot, pushToast]);

  /** Digs a pool in the drawn cells, or fills them in again */
  const handlePoolStroke = useCallback(
    (cells: Array<{ x: number; z: number }>, strokeMode: PoolStroke) => {
      const cur = stateRef.current;
      if (mode !== 'build' || cur.visitingFriendId || cells.length === 0) return;
      const water = waterCells(cur.house);
      const newId = `pool_${Date.now()}`;
      if (strokeMode === 'erase') {
        const gone = cells.filter((c) => water.has(`${c.x},${c.z}`));
        if (gone.length === 0) return;
        const left = settlePools(cur.house.furniture, fillPool(cur.house.furniture, gone, newId));
        const back = Math.round(gone.length * POOL_CELL_PRICE * 0.75) + left.refund;
        pushBuildSnapshot();
        soundEngine.playSell();
        setState((prev) => ({ ...prev, money: prev.money + back, house: { ...prev.house, furniture: left.furniture } }));
        pushToast('Засипано', `+§${back}`, 'info');
        return;
      }
      let fresh = cells.filter((c) => !water.has(`${c.x},${c.z}`));
      const check = canDig(cur.house, fresh);
      if (!check.ok) {
        // The brush goes around things; a shape has to fit as it was drawn
        if (strokeMode === 'brush') fresh = fresh.filter((c) => !check.blocked.has(`${c.x},${c.z}`));
        if (strokeMode !== 'brush' || fresh.length === 0) {
          soundEngine.playTap();
          pushToast('Тут басейн не вміститься', 'Заважають меблі, стіна або край ділянки', 'warning');
          return;
        }
      }
      if (fresh.length === 0) return;
      const cost = fresh.length * POOL_CELL_PRICE;
      if (cur.money < cost) {
        pushToast('Недостатньо коштів', `Потрібно §${cost}: по §${POOL_CELL_PRICE} за клітинку`, 'warning');
        return;
      }
      const color = buildToolRef.current.poolColor ?? CATALOG_MAP[POOL_ID].defaultColor;
      const dug = digPool(cur.house.furniture, fresh, strokeMode === 'rect' ? 's' : 'r', color, newId);
      if (cutsOffDoor(cur.house, { ...cur.house, furniture: dug })) {
        soundEngine.playTap();
        pushToast('Басейн перекриє дорогу до дверей', 'Залиште прохід від хвіртки', 'warning');
        return;
      }
      const left = settlePools(cur.house.furniture, dug);
      pushBuildSnapshot();
      soundEngine.playPlace();
      setState((prev) => ({
        ...prev,
        money: prev.money - cost + left.refund,
        stats: { ...prev.stats, furnitureBought: prev.stats.furnitureBought + (water.size ? 0 : 1) },
        house: { ...prev.house, furniture: left.furniture },
      }));
    },
    [mode, pushBuildSnapshot, pushToast]
  );

  const handleRoofSectionAdd = useCallback(
    (rect: { minX: number; minZ: number; maxX: number; maxZ: number }) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const w = rect.maxX - rect.minX;
      const d = rect.maxZ - rect.minZ;
      if (w < 1 || d < 1) return;
      if (!isRoofRectSupported(stateRef.current.house, rect)) {
        soundEngine.playTap();
        pushToast('Дах має на чомусь стояти', 'Потрібні стіни або колона в кожному куті', 'warning');
        return;
      }
      pushBuildSnapshot();
      soundEngine.playPlace();
      setWallMode('roof');
      const curTool = buildTool;
      setState((prev) => {
        const baseStyle =
          curTool.roofShape ??
          (prev.house.roofStyle && prev.house.roofStyle !== 'none' ? prev.house.roofStyle : 'gable');
        const baseColor = curTool.roofColor ?? prev.house.roofColor ?? '#475569';
        const existingSections: RoofSection[] =
          prev.house.roofSections && prev.house.roofSections.length > 0
            ? [...prev.house.roofSections]
            : prev.house.roofStyle === 'none'
            ? []
            : computeAutoRoofRects(prev.house).map((autoSec) => ({
                ...autoSec,
                shape:
                  prev.house.roofStyle && prev.house.roofStyle !== 'none'
                    ? prev.house.roofStyle
                    : 'gable',
                color: prev.house.roofColor ?? '#475569',
              }));
        const newSection: RoofSection = {
          id: `roof_${Date.now()}_${rect.minX}_${rect.minZ}`,
          minX: rect.minX,
          minZ: rect.minZ,
          maxX: rect.maxX,
          maxZ: rect.maxZ,
          shape: baseStyle,
          orientation: curTool.roofOrientation ?? (w >= d ? 'x' : 'z'),
          color: baseColor,
        };
        return {
          ...prev,
          house: {
            ...prev.house,
            roofStyle: prev.house.roofStyle === 'none' ? baseStyle : prev.house.roofStyle ?? baseStyle,
            roofSections: [...existingSections, newSection],
          },
        };
      });
    },
    [mode, buildTool, pushBuildSnapshot]
  );

  const handleRoofSectionEraseAt = useCallback(
    (sectionId: string | null, cellX: number, cellZ: number) => {
      if (mode !== 'build' || stateRef.current.visitingFriendId) return;
      const curHouse = stateRef.current.house;
      if (curHouse.roofStyle === 'none') return;
      const activeList: RoofSection[] =
        curHouse.roofSections && curHouse.roofSections.length > 0
          ? curHouse.roofSections
          : computeAutoRoofRects(curHouse).map((autoSec) => ({
              ...autoSec,
              shape:
                curHouse.roofStyle && curHouse.roofStyle !== 'none'
                  ? curHouse.roofStyle
                  : 'gable',
              color: curHouse.roofColor ?? '#475569',
            }));
      let targetIdx = sectionId ? activeList.findIndex((s) => s.id === sectionId) : -1;
      if (targetIdx < 0) {
        for (let i = activeList.length - 1; i >= 0; i--) {
          const s = activeList[i];
          if (cellX >= s.minX && cellX < s.maxX && cellZ >= s.minZ && cellZ < s.maxZ) {
            targetIdx = i;
            break;
          }
        }
      }
      if (targetIdx < 0) return;
      pushBuildSnapshot();
      soundEngine.playTap();
      const remaining = activeList.filter((_, i) => i !== targetIdx);
      setState((prev) => ({
        ...prev,
        house: {
          ...prev.house,
          roofStyle: remaining.length === 0 ? 'none' : prev.house.roofStyle ?? 'gable',
          roofSections: remaining.length === 0 ? undefined : remaining,
        },
      }));
    },
    [mode, pushBuildSnapshot]
  );

  // Click furniture in scene
  const handleFurnitureClick = useCallback(
    (instanceId: string, screenX: number, screenY: number, onMeal = false) => {
      const curHouse = getActiveHouse(stateRef.current);
      const placed = curHouse.furniture.find((f) => f.instanceId === instanceId);
      if (!placed) return;
      const item = itemOf(placed);
      if (!item) return;

      soundEngine.playTap();
      if (mode === 'build') {
        const nextId =
          buildToolRef.current.kind === 'select' && selectedFurnitureIdRef.current === instanceId
            ? null
            : instanceId;
        setSelectedFurnitureId(nextId);
        setBuildTool({ kind: 'select', rotation: 0 });
        setContextMenu(null);
      } else {
        if (blockedWhileAway(stateRef.current.selectedSimId)) return;
        setContextMenu({
          kind: 'furniture',
          onMeal,
          title: onMeal && placed.servedMeal ? placed.servedMeal.dishName : item.name,
          subtitle: item.description,
          screenX,
          screenY,
          furnitureId: instanceId,
          interactions: item.interactions,
        });
      }
    },
    [mode, blockedWhileAway]
  );

  // Click Sim in scene:
  // - Clicking the currently active Sim opens solo self-actions (character editing stays only in the bottom nav bar!)
  // - Clicking any other Sim opens the Sim-to-Sim social interaction popover
  const handleSimClick = useCallback((simId: string, screenX: number, screenY: number) => {
    const target = stateRef.current.sims.find((s) => s.id === simId);
    if (!target) return;
    soundEngine.playTap();
    if (blockedWhileAway(stateRef.current.selectedSimId)) return;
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
    setContextMenu({
      kind: 'sim',
      title: target.name,
      subtitle: target.isNanny ? 'Доглядає малюків' : target.isDoctor ? 'Прийшла до хворого' : target.customer ? 'Покупець' : target.isDaycareTeacher ? 'Прийшла за малюком' : target.venueJob ? jobTitle(target.venueJob) : target.venueRole ? 'Проводить тут час' : target.isVisitor ? 'Гість у вашому домі' : target.careerTitle,
      screenX,
      screenY,
      targetSimId: simId,
    });
  }, [blockedWhileAway]);

  const moodNow = (s: SimCharacter) => getSimEmotion(s, state.day * 24 + state.timeOfDay).id;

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
    const locked =
      moodLock(moodNow(curSim), def) ?? socialLock(def, curSim, target, getRelationship(state.relationships, curSim.id, target.id), state.day, state.money);
    if (locked) {
      pushToast(def.label, locked, 'info');
      return;
    }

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
            defId: def.id,
            topic: def.topic,
            cost: def.cost,
            friendshipDelta: def.friendshipDelta,
            romanceDelta: def.romanceDelta,
            trustDelta: def.trustDelta,
            tone: def.tone,
            setsFamilyRole: def.setsFamilyRole,
            isBreakup: def.isBreakup,
            triggersEmotion: def.triggersEmotion,
            triggersPregnancy: def.triggersPregnancy,
            isBellyTalk: def.isBellyTalk,
          },
        },
      ],
      `${def.label} (${target.name.split(' ')[0]})`
    );
    setContextMenu(null);
  };

  const handleDeliverBaby = useCallback((simId: string) => {
    soundEngine.playCelebrate();
    setContextMenu(null);
    setActiveDrawer(null);
    setManualBirthSimId(simId);
  }, []);

  const handleConfirmBirth = useCallback(
    (motherId: string, babies: NewBaby[]) => {
      const born = bearChildren(stateRef.current, motherId, babies);
      setManualBirthSimId(null);
      if (!born.names.length) return;
      stateRef.current = born.state;
      setState(born.state);
      soundEngine.playCelebrate();
      pushToast(
        `Вітаємо в родині: ${born.names.map((n) => n.split(' ')[0]).join(' і ')}!`,
        born.cots ? 'Дитячу колиску автоматично встановлено у домі' : 'Малюк уже чекає на турботу у колисці',
        'reward'
      );
    },
    [pushToast]
  );

  const handleBabyCare = useCallback(
    (
      babyId: string,
      kind: 'feed' | 'diaper' | 'rock' | 'coo' | 'tummy_time' | 'first_food' | 'crib_rock' | 'smile',
      explicitCarerId?: string
    ) => {
      const curState = stateRef.current;
      const baby = curState.sims.find((s) => s.id === babyId);
      if (!baby) return;

      const requiresPickUp =
        kind === 'feed' ||
        kind === 'first_food' ||
        kind === 'rock' ||
        kind === 'diaper' ||
        kind === 'tummy_time';

      let carer = curState.sims.find(
        (s) => s.id === (explicitCarerId ?? curState.selectedSimId)
      );
      const carerStage = carer ? getSimAgeGroup(carer) : 'newborn';

      if (
        carer &&
        carer.id !== baby.id &&
        carerStage === 'child' &&
        requiresPickUp
      ) {
        pushToast(
          'Дія для старшої школи й дорослих',
          'Школяр може заколисати в ліжечку, посміхнутися або поговорити з малюком',
          'info'
        );
        return;
      }

      if (
        !carer ||
        carer.id === baby.id ||
        carerStage === 'newborn' ||
        carerStage === 'infant' ||
        carerStage === 'toddler'
      ) {
        carer = curState.sims
          .filter((s) => !s.isVisitor && s.id !== baby.id && !awayPlace(s) && (requiresPickUp ? canPickUpBaby(s) : canComfortBabyInCrib(s)))
          .sort(busyness)[0];
      }
      if (!carer) {
        pushToast(
          'Потрібен старший персонаж',
          requiresPickUp
            ? 'Брати немовля на руки можуть підлітки (старша школа) і дорослі'
            : 'Немає вільного персонажа для турботи про малюка',
          'warning'
        );
        return;
      }

      const labels: Record<
        'feed' | 'diaper' | 'rock' | 'coo' | 'tummy_time' | 'first_food' | 'crib_rock' | 'smile',
        string
      > = {
        feed: 'Погодувати пляшечкою',
        first_food: 'Дати перше пюре',
        tummy_time: 'Вправа на животику',
        diaper: 'Змінити підгузок',
        rock: 'Поколисати на руках',
        crib_rock: 'Поколисати в ліжечку',
        smile: 'Посміхнутися малюку',
        coo: 'Поговорити з малюком',
      };

      const babyStage = getSimAgeGroup(baby);
      const homeCrib =
        babyStage === 'newborn' || babyStage === 'infant'
          ? cotOf(curState.house.furniture, curState.sims, baby)
          : undefined;

      const useCribSpot = Boolean(homeCrib && kind !== 'tummy_time');
      let standX: number;
      let standZ: number;
      let furnitureId: string | undefined;

      if (useCribSpot && homeCrib) {
        const spot = getInteractionSpot(homeCrib, curState.house, carer.x, carer.z);
        standX = spot.x;
        standZ = spot.z;
        furnitureId = homeCrib.instanceId;
      } else {
        const dx = carer.x - baby.x;
        const dz = carer.z - baby.z;
        const dist = Math.hypot(dx, dz) || 1;
        standX = clampLotX(baby.x + (dx / dist) * 0.78, 0.6);
        standZ = clampLotZ(baby.z + (dz / dist) * 0.78, 0.6);
      }

      soundEngine.playTap();
      enqueueForSim(
        carer.id,
        [
          {
            id: `baby_${kind}_${Date.now()}`,
            label: `${labels[kind]} (${baby.name.split(' ')[0]})`,
            furnitureId,
            targetSimId: baby.id,
            targetX: standX,
            targetZ: standZ,
            durationSec: 4,
            elapsedSec: 0,
            needEffects: { social: 14, fun: 8 },
            animation: kind === 'tummy_time' ? 'play' : kind === 'smile' || kind === 'coo' ? 'talk' : 'hug',
            hobbyKind: 'baby_care',
            babyCareKind: kind,
          },
        ],
        `${labels[kind]} (${baby.name.split(' ')[0]})`
      );
      setContextMenu(null);
    },
    [enqueueForSim, pushToast]
  );

  /** A chat with a toddler who can talk already, whoever of the two begins it */
  const handleToddlerChat = (adultId: string, toddlerId: string, topic: ToddlerTopic) => {
    const { sims } = stateRef.current;
    const adult = sims.find((s) => s.id === adultId);
    const toddler = sims.find((s) => s.id === toddlerId);
    if (!adult || !toddler) return;
    soundEngine.playTap();
    enqueueForSim(adultId, [
      {
        id: `soc_tod_${Date.now()}`,
        label: `${topic.label} (${toddler.name.split(' ')[0]})`,
        targetSimId: toddlerId,
        targetX: toddler.x,
        targetZ: toddler.z,
        durationSec: 12,
        elapsedSec: 0,
        needEffects: { social: 22, fun: 10 },
        animation: 'talk',
        hobbyKind: 'teach_toddler',
        toddlerSkill: 'talking',
        toddlerTopic: topic.id,
      },
    ]);
    setContextMenu(null);
  };

  const handleTeachToddler = useCallback(
    (toddlerId: string, skill: ToddlerSkillKey, furnitureId?: string, teacherId = stateRef.current.selectedSimId) => {
      const curState = stateRef.current;
      const toddler = curState.sims.find((s) => s.id === toddlerId);
      if (!toddler) return;

      // Pick the active Sim if they are teen/adult/elder; otherwise pick an available parent/adult
      let teacher = curState.sims.find((s) => s.id === teacherId);
      const tStage = teacher ? getSimAgeGroup(teacher) : 'newborn';
      if (
        !teacher ||
        teacher.id === toddler.id ||
        tStage === 'newborn' ||
        tStage === 'infant' ||
        tStage === 'toddler' ||
        tStage === 'child'
      ) {
        teacher = curState.sims.filter((s) => !s.isVisitor && s.id !== toddler.id && !awayPlace(s) && canPickUpBaby(s)).sort(busyness)[0];
      }
      if (!teacher) {
        pushToast('Потрібен дорослий', 'Зараз удома немає нікого, хто б навчив малюка', 'warning');
        return;
      }
      if (awayPlace(toddler) || toddler.currentAction?.animation === 'sleep') {
        pushToast(`${toddler.name.split(' ')[0]} ${awayPlace(toddler) ? 'не вдома' : 'спить'}`, 'Вчитися можна, коли малюк удома й не спить', 'info');
        return;
      }

      const house = getActiveHouse(curState);
      const targetFurn = furnitureId
        ? house.furniture.find((f) => f.instanceId === furnitureId)
        : skill === 'potty'
        ? house.furniture.find((f) => f.catalogId === 'toddler_potty')
        : skill === 'thinking'
        ? house.furniture.find((f) => f.catalogId === 'toddler_blocks')
        : undefined;

      const labels: Record<ToddlerSkillKey, string> = {
        walking: 'Вчити ходити',
        talking: 'Вчити говорити',
        potty: 'Привчити до горщика',
        thinking: 'Гратися кубиками разом',
        imagination: 'Почитати казку',
      };
      const tFirst = toddler.name.split(' ')[0];
      const actionLabel = `${labels[skill]} (${tFirst})`;

      soundEngine.playTap();
      enqueueForSim(
        teacher.id,
        [
          {
            id: `teach_${skill}_${Date.now()}`,
            label: actionLabel,
            // The toddler sits down at it; engine/toddler.ts brings both together
            lookAtFurnitureId: targetFurn?.instanceId,
            targetSimId: toddler.id,
            targetX: toddler.x,
            targetZ: toddler.z,
            durationSec: 5,
            elapsedSec: 0,
            needEffects: { social: 18, fun: 12 },
            animation: skill === 'talking' || skill === 'imagination' ? 'talk' : 'play',
            hobbyKind: 'teach_toddler',
            toddlerSkill: skill,
          },
        ],
        actionLabel
      );

      if (teacher.id !== curState.selectedSimId && teacher.currentAction)
        pushToast(`${teacher.name.split(' ')[0]} підійде трохи згодом`, 'Спершу закінчить свою справу', 'info');
      setContextMenu(null);
    },
    [enqueueForSim, pushToast]
  );

  const handleToddlerPractice = useCallback(
    (toddlerId: string, skill: ToddlerSkillKey, furnitureId?: string) => {
      const curState = stateRef.current;
      const toddler = curState.sims.find((s) => s.id === toddlerId);
      if (!toddler) return;
      const house = getActiveHouse(curState);
      const furn = furnitureId ? house.furniture.find((f) => f.instanceId === furnitureId) : undefined;
      const spot = furn ? getInteractionSpot(furn, house, toddler.x, toddler.z) : { x: toddler.x, z: toddler.z };
      const across = skill === 'walking' ? (openSpot(house, spot, { x: spot.x, z: spot.z + 1 }, 1.4) ?? undefined) : undefined;
      if (skill === 'walking' && !across) {
        pushToast('Тут затісно', 'Для перших кроків потрібне вільне місце на підлозі', 'info');
        return;
      }

      const labels: Record<ToddlerSkillKey, string> = {
        walking: 'Тренуватися ходити',
        talking: 'Белькотіти й вчити слова',
        potty: 'Сходити на горщик',
        thinking: 'Складати кубики',
        imagination: 'Уявна гра',
      };
      const animMap: Record<ToddlerSkillKey, SimAction['animation']> = {
        walking: 'idle',
        talking: 'talk',
        potty: 'sit',
        thinking: 'play',
        imagination: 'play',
      };
      const needsMap: Record<ToddlerSkillKey, Partial<SimCharacter['needs']>> = {
        walking: { fun: 20, energy: -8 },
        talking: { social: 18, fun: 16 },
        potty: { bladder: 94, hygiene: 18, comfort: 12 },
        thinking: { fun: 30, comfort: 10 },
        imagination: { fun: 34, comfort: 14 },
      };

      const idPrefix =
        skill === 'potty'
          ? 'toddler_potty'
          : skill === 'thinking'
          ? 'toddler_blocks'
          : skill === 'walking'
          ? 'toddler_walk'
          : skill === 'talking'
          ? 'toddler_talk'
          : 'toddler_imagine';

      soundEngine.playTap();
      enqueueForSim(
        toddler.id,
        [
          {
            id: `${idPrefix}_${Date.now()}`,
            label: labels[skill],
            furnitureId: furn?.instanceId,
            targetX: clampLotX(spot.x, 0.6),
            targetZ: clampLotZ(spot.z, 0.6),
            durationSec: 4,
            elapsedSec: 0,
            needEffects: needsMap[skill],
            animation: animMap[skill],
            hobbyKind: 'toddler_practice',
            toddlerSkill: skill,
            lookAt: across,
          },
        ],
        labels[skill]
      );
      setContextMenu(null);
    },
    [enqueueForSim, pushToast]
  );

  // Selected furniture edits in Build Mode
  const handleStartMoveSelected = () => {
    if (!selectedFurniture) return;
    soundEngine.playTap();
    setBuildTool({
      kind: 'move',
      catalogId: selectedFurniture.variant ?? selectedFurniture.catalogId,
      color: selectedFurniture.color,
      rotation: selectedFurniture.rotation,
      movingInstanceId: selectedFurniture.instanceId,
    });
  };

  const handleCancelMove = () => {
    soundEngine.playTap();
    setBuildTool({ kind: 'select', rotation: 0 });
  };

  const handleRotateSelected = (delta: -1 | 1 = 1) => {
    const curTool = buildToolRef.current;
    if (curTool.kind === 'move' || curTool.kind === 'furniture') {
      soundEngine.playTap();
      setBuildTool((prev) => ({
        ...prev,
        rotation: ((prev.rotation + delta + 4) % 4) as 0 | 1 | 2 | 3,
      }));
      return;
    }
    if (!selectedFurniture) return;
    if (selectedFurniture.catalogId === POOL_ID) {
      turnPool(selectedFurniture.instanceId, delta);
      return;
    }
    const nextRot = ((selectedFurniture.rotation + delta + 4) % 4) as 0 | 1 | 2 | 3;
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
            ? { ...f, gridX: smartPos.gridX, gridZ: smartPos.gridZ, off: smartPos.off, rotation: nextRot }
            : f
        ),
      },
    }));
  };

  const handleNudgeSelected = (dx: number, dz: number) => {
    if (!selectedFurniture || selectedFurniture.on) return;
    const id = selectedFurniture.variant ?? selectedFurniture.catalogId;
    const to = isFine(id) ? nudged(selectedFurniture, dx, dz) : { x: selectedFurniture.gridX + dx, z: selectedFurniture.gridZ + dz, off: undefined };
    if (
      !canPlaceFurniture(
        state.house,
        id,
        to.x,
        to.z,
        selectedFurniture.rotation,
        selectedFurniture.instanceId,
        to.off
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
        furniture: settle(prev.house.furniture, prev.house.furniture.map((f) =>
          f.instanceId === selectedFurniture.instanceId ? { ...f, gridX: to.x, gridZ: to.z, off: to.off } : f
        )),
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
              careerPerformance: PERF.start,
              careerShiftsAtLevel: 0,
              careerWarning: false,
              careerProbation: false,
              careerTaskProgress: 0,
              careerDaily: undefined,
              careerVacationDays: VACATION.start,
              careerDaysOff: [],
              careerDayOffDay: undefined,
              isUnemployed: false,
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

  /** Already doing or queued this kind of outing (school, shift, work, homework)? */
  const hasQueuedKind = (sim: SimCharacter, kind: NonNullable<SimAction['hobbyKind']>) =>
    sim.currentAction?.hobbyKind === kind || (sim.actionQueue ?? []).some((a) => a.hobbyKind === kind);

  /** Refuses with a short toast; returns true when the action must not start. */
  const refuse = (sim: SimCharacter, why: string, sub?: string) => {
    pushToast(`${sim.name.split(' ')[0]}: ${why}`, sub, 'warning');
    return true;
  };

  const handleGoToWork = (simId: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    if (sim.isRetired) {
      refuse(sim, 'на пенсії', 'Пенсіонери більше не ходять на роботу');
      return;
    }
    if (sim.isUnemployed) {
      refuse(sim, 'зараз без роботи', 'Оберіть нову професію у вкладці «Кар’єра»');
      setActiveDrawer('career');
      return;
    }
    if (sim.careerOnLeave) {
      refuse(sim, 'зараз у декреті', 'Повернеться на роботу, коли малюк підросте');
      return;
    }
    const lvl = careerLevelDef(sim);
    if (sim.lastWorkedDay === cur.day || hasQueuedKind(sim, 'work_shift')) {
      refuse(sim, 'сьогодні вже на роботі', `Наступна зміна — ${nextDayPhrase(cur.day, lvl.workDays)}`);
      return;
    }
    if (isDayOff(sim, cur.day)) {
      refuse(sim, 'сьогодні взяв(ла) вихідний', 'Скасувати можна у вкладці «Кар’єра» до початку зміни');
      return;
    }
    if (!isWorkDay(lvl, cur.day)) {
      refuse(
        sim,
        `сьогодні вихідний (${weekdayName(cur.day)})`,
        `${formatDays(lvl.workDays)} ${pad2(lvl.shiftStart)}–${pad2(lvl.shiftEnd)} · наступна зміна ${nextDayPhrase(cur.day, lvl.workDays)}`
      );
      return;
    }
    // Work starts on schedule: up to an hour early, and before the shift counts as missed
    if (cur.timeOfDay < lvl.shiftStart - REMIND_BEFORE_H || cur.timeOfDay >= lvl.shiftStart + MISSED_AFTER_H) {
      refuse(
        sim,
        cur.timeOfDay < lvl.shiftStart ? `зміна о ${pad2(lvl.shiftStart)}` : 'зміна вже почалася без вас',
        `${lvl.title} · ${pad2(lvl.shiftStart)}–${pad2(lvl.shiftEnd)} · вихід автоматично за 15 хв до початку`
      );
      return;
    }
    soundEngine.playTap();
    const label = `Робота: ${lvl.title}`;
    enqueueForSim(
      simId,
      [
        {
          id: `work_${Date.now()}`,
          label,
          targetX: LOT_GATE_CELL.x + 0.5,
          targetZ: LOT_GATE_CELL.z + 0.5,
          durationSec: Math.max(30, Math.round((lvl.shiftEnd - cur.timeOfDay) * 60)),
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
          hobbyKind: 'work_shift',
        },
      ],
      label
    );
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => (s.id === simId ? { ...s, careerDepartDay: prev.day } : s)),
    }));
    setActiveDrawer(null);
    pushToast(`${sim.name.split(' ')[0]}: ${label}`, `до ${pad2(lvl.shiftEnd)} · +§${lvl.salary}`, 'info');
  };

  /** Either daycare or a nanny: with a nanny the toddlers stay at home with her. */
  const handleToggleDaycare = (simId: string) => {
    soundEngine.playTap();
    setState((prev) => {
      const on = !prev.sims.find((s) => s.id === simId)?.daycare;
      return {
        ...prev,
        childcare: on ? { ...prev.childcare, nannyOn: false } : prev.childcare,
        sims: prev.sims.map((s) => (s.id === simId ? { ...s, daycare: on } : s)),
      };
    });
  };
  const handleToggleNanny = () => {
    soundEngine.playTap();
    setState((prev) => {
      const on = !prev.childcare?.nannyOn;
      return {
        ...prev,
        childcare: { ...prev.childcare, nannyOn: on },
        sims: on ? prev.sims.map((s) => (s.daycare ? { ...s, daycare: false } : s)) : prev.sims,
      };
    });
  };

  /** Back to work before the baby is a toddler. */
  const handleEndLeave = (simId: string) => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => {
        if (s.id !== simId) return s;
        const leave = parentalLeave(s, prev.sims, prev.day * 24 + prev.timeOfDay, prev.lifespan ?? 'normal');
        return leave?.baby ? { ...s, careerLeaveEndedFor: leave.baby.id } : s;
      }),
    }));
  };

  /** Books the next working day off, or cancels the latest booked one. */
  const handleDayOff = (simId: string, change: 'book' | 'cancel') => {
    soundEngine.playTap();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) =>
        s.id !== simId ? s : change === 'book' ? bookDayOff(s, prev.day, prev.timeOfDay) : cancelDayOff(s)
      ),
    }));
  };

  // Stage 4: Elementary & High School, Homework, School Projects, Parent Help & Teen Part-Time Jobs
  const handleGoToSchool = (simId: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    const stage = getSimAgeGroup(sim);
    if (stage !== 'child' && stage !== 'teen') return;
    const sched = stage === 'teen' ? SCHOOL_SCHEDULES.teen : SCHOOL_SCHEDULES.child;
    if (sim.school?.attendedDay === cur.day || hasQueuedKind(sim, 'school_day')) {
      refuse(sim, 'сьогодні вже був(ла) у школі', `Наступні уроки ${nextDayPhrase(cur.day, SCHOOL_DAYS)}`);
      return;
    }
    if (!SCHOOL_DAYS.includes(getWeekday(cur.day))) {
      refuse(sim, `${weekdayName(cur.day).toLowerCase()} — у школі вихідний`, `Уроки Пн–Пт · наступні ${nextDayPhrase(cur.day, SCHOOL_DAYS)}`);
      return;
    }
    // Classes run on schedule: you can be late, but not after the last lesson has started
    if (cur.timeOfDay < sched.startHour - SCHOOL_REMIND_BEFORE_H || cur.timeOfDay >= sched.startHour + SCHOOL_MISSED_AFTER_H) {
      refuse(
        sim,
        cur.timeOfDay < sched.startHour ? `уроки о ${pad2(sched.startHour)}` : 'уроки вже йдуть',
        `${sched.title} · ${sched.scheduleLabel} · вихід сам за 15 хв до початку`
      );
      return;
    }
    soundEngine.playTap();
    const label = sched.title;
    enqueueForSim(
      simId,
      [
        {
          id: `school_day_${Date.now()}`,
          label,
          targetX: LOT_GATE_CELL.x + 0.5,
          targetZ: LOT_GATE_CELL.z + 0.5,
          durationSec: Math.max(30, Math.round((sched.endHour - cur.timeOfDay) * 60)),
          elapsedSec: 0,
          needEffects: { social: 14, fun: -8 },
          animation: 'idle',
          hobbyKind: 'school_day',
        },
      ],
      label
    );
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => (s.id === simId ? { ...s, schoolDepartDay: prev.day } : s)),
    }));
    setContextMenu(null);
    setActiveDrawer(null);
    pushToast(
      `${sim.name.split(' ')[0]} пішов(ла) до школи`,
      `${sched.title} · уроки до ${pad2(sched.endHour)}`,
      'info'
    );
  };

  const handleDoHomework = (simId: string, preferredFurnId?: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    const stage = getSimAgeGroup(sim);
    if (stage !== 'child' && stage !== 'teen') return;
    if (sim.school?.homeworkReady || hasQueuedKind(sim, 'do_homework')) {
      refuse(sim, 'домашнє завдання вже зроблено', 'Здасть на наступному уроці, тоді задають нове');
      return;
    }
    const house = getActiveHouse(cur);
    const desk =
      (preferredFurnId ? house.furniture.find((f) => f.instanceId === preferredFurnId) : undefined) ?? desksOf(house, cur.sims).get(sim.id)?.desk;
    if (!desk) {
      pushToast('Потрібен письмовий стіл', 'Уроки роблять за письмовим столом або партою: поставте його в режимі будівництва', 'warning');
      return;
    }
    const spot = getInteractionSpot(desk, house, sim.x, sim.z);
    soundEngine.playTap();
    enqueueForSim(
      simId,
      [
        {
          id: `do_homework_${Date.now()}`,
          label: 'Домашнє завдання',
          furnitureId: desk.instanceId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 45,
          elapsedSec: 0,
          needEffects: { fun: -6, comfort: 6 },
          animation: 'type',
          hobbyKind: 'do_homework',
        },
      ],
      'Домашнє завдання'
    );
    setContextMenu(null);
    setActiveDrawer(null);
  };

  const handleWorkSchoolProject = (simId: string, projectKind: SchoolProjectKind, preferredFurnId?: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    const stage = getSimAgeGroup(sim);
    if (stage !== 'child' && stage !== 'teen') return;
    const proj = SCHOOL_PROJECTS.find((p) => p.id === projectKind) ?? SCHOOL_PROJECTS[0];
    if (!canLearn(sim, proj.skill)) {
      refuse(sim, 'ще рано для програмування', 'Такий проєкт роблять у старшій школі');
      return;
    }
    if (sim.school?.projectKind && sim.school.projectProgress >= 100) {
      refuse(sim, 'проєкт уже готовий', 'Здасть його на наступному уроці');
      return;
    }
    const house = getActiveHouse(cur);
    const desk =
      (preferredFurnId ? house.furniture.find((f) => f.instanceId === preferredFurnId) : undefined) ?? desksOf(house, cur.sims).get(sim.id)?.desk;
    if (!desk) {
      pushToast('Потрібен письмовий стіл', 'Уроки роблять за письмовим столом або партою: поставте його в режимі будівництва', 'warning');
      return;
    }
    const spot = getInteractionSpot(desk, house, sim.x, sim.z);
    soundEngine.playTap();
    const label = `Проєкт: ${proj.label}`;
    enqueueForSim(
      simId,
      [
        {
          id: `school_project_${Date.now()}`,
          label,
          furnitureId: desk.instanceId,
          targetX: spot.x,
          targetZ: spot.z,
          durationSec: 65,
          elapsedSec: 0,
          needEffects: { fun: 10, comfort: 4 },
          animation: 'paint',
          hobbyKind: 'school_project',
          schoolProjectKind: projectKind,
          // skill XP is earned per minute of work (practicedSkill); xp here is unused
          skillGain: { skill: proj.skill, xp: 0 },
        },
      ],
      label
    );
    setContextMenu(null);
    setActiveDrawer(null);
  };

  const handleHelpWithHomework = (studentId: string) => {
    const cur = stateRef.current;
    const helper = cur.sims.find((s) => s.id === cur.selectedSimId);
    const student = cur.sims.find((s) => s.id === studentId);
    if (!helper || !student || helper.id === student.id) return;
    const dx = helper.x - student.x;
    const dz = helper.z - student.z;
    const dist = Math.hypot(dx, dz) || 1;
    const tx = clampLotX(student.x + (dx / dist) * 0.85, 0.7);
    const tz = clampLotZ(student.z + (dz / dist) * 0.85, 0.7);
    soundEngine.playTap();
    const label = `Допомогти з ДЗ (${student.name.split(' ')[0]})`;
    enqueueForSim(
      helper.id,
      [
        {
          id: `help_homework_${Date.now()}`,
          label,
          targetSimId: student.id,
          targetX: tx,
          targetZ: tz,
          durationSec: 35,
          elapsedSec: 0,
          needEffects: { social: 18, fun: 6 },
          animation: 'talk',
          hobbyKind: 'help_homework',
        },
      ],
      label
    );
    setContextMenu(null);
  };

  const handleApplyPartTimeJob = (simId: string, jobId: PartTimeJobId) => {
    const job = getPartTimeJobDef(jobId);
    if (!job) return;
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) =>
        s.id === simId
          ? {
              ...s,
              partTimeJobId: jobId,
              partTimeLevel: 1,
              memories: appendMemory(
                s.memories,
                prev.day,
                `Перший підробіток: ${job.name} (${job.titles[0]})`,
                'confident'
              ),
            }
          : s
      ),
    }));
    pushToast(`Підробіток: ${job.name}`, `${job.titles[0]} · ${job.shiftLabel} · §${job.salaries[0]}/зміна`, 'success');
  };

  const healthActions: HealthMenuActions = {
    treat: (patientId: string, remedy: Remedy) => {
      const { sims, selectedSimId } = stateRef.current;
      const carer = sims.find((s) => s.id === selectedSimId);
      const patient = sims.find((s) => s.id === patientId);
      if (!carer || !patient || blockedWhileAway(carer.id)) return;
      soundEngine.playTap();
      const act = remedyAction(patient, remedy, stateRef.current.house, carer);
      enqueueForSim(carer.id, [act], act.label);
      setContextMenu(null);
    },
    doctor: (patientId: string) => {
      const next = callDoctor(stateRef.current, patientId);
      soundEngine.playTap();
      setContextMenu(null);
      if (next === stateRef.current) return;
      stateRef.current = next;
      setState(next);
      pushToast('Лікарку викликано', 'Прийде менш ніж за годину', 'info');
    },
  };

  const teenActions: TeenMenuActions = {
    go: (id, sneaky) => {
      const next = startTrip(stateRef.current, stateRef.current.selectedSimId, id, sneaky);
      soundEngine.playTap();
      stateRef.current = next;
      setState(next);
      setContextMenu(null);
    },
    change: (simId, patch, note) => {
      const sim = stateRef.current.sims.find((s) => s.id === simId);
      if (!sim) return;
      soundEngine.playTap();
      setState((prev) => ({ ...prev, sims: prev.sims.map((s) => (s.id === simId ? { ...s, teen: { ...s.teen, ...patch } } : s)) }));
      pushToast(`${sim.name.split(' ')[0]}: ${note.toLowerCase()}`, undefined, 'info');
      setContextMenu(null);
    },
    talk: (targetId, def) => handleRunSocialInteraction(targetId, def),
    unground: (simId) => {
      soundEngine.playTap();
      setState((prev) => unground(prev, simId));
      setContextMenu(null);
    },
  };

  const handleGoToPartTimeJob = (simId: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim || getSimAgeGroup(sim) !== 'teen') return;
    const job = getPartTimeJobDef(sim.partTimeJobId);
    if (!job) {
      setActiveDrawer('career');
      return;
    }
    if (sim.lastPartTimeDay === cur.day || hasQueuedKind(sim, 'part_time_shift')) {
      refuse(sim, 'сьогодні вже відпрацював(ла) зміну', `Наступна — ${nextDayPhrase(cur.day, PART_TIME_DAYS)}`);
      return;
    }
    if (!PART_TIME_DAYS.includes(getWeekday(cur.day))) {
      refuse(sim, 'у неділю підробіток не працює', `Зміни Пн–Сб · наступна ${nextDayPhrase(cur.day, PART_TIME_DAYS)}`);
      return;
    }
    // Shifts are 15:00–19:00: allow arriving up to an hour early or two hours late
    if (cur.timeOfDay < 14 || cur.timeOfDay >= 17) {
      refuse(sim, 'зараз не робочий час', `${job.name} · ${job.shiftLabel}`);
      return;
    }
    const lvl = Math.min(3, Math.max(1, sim.partTimeLevel ?? 1));
    const title = job.titles[lvl - 1];
    const pay = job.salaries[lvl - 1];
    soundEngine.playTap();
    const label = `Підробіток: ${title}`;
    enqueueForSim(
      simId,
      [
        {
          id: `part_time_shift_${Date.now()}`,
          label,
          targetX: LOT_GATE_CELL.x + 0.5,
          targetZ: LOT_GATE_CELL.z + 0.5,
          durationSec: PART_TIME_SHIFT_MINUTES,
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
          hobbyKind: 'part_time_shift',
        },
      ],
      label
    );
    setContextMenu(null);
    setActiveDrawer(null);
    pushToast(`${sim.name.split(' ')[0]}: ${label}`, `${job.name} · ${job.shiftLabel} · +§${pay}`, 'info');
  };

  // Lifecycle handlers: Birthday age-up, Elder retirement, Aging toggle & Lifespan preset
  const handleCelebrateBirthday = (simId: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    const lifespan = cur.lifespan ?? DEFAULT_LIFESPAN;
    const grown = transitionSimToNextStage(sim, lifespan);
    if (!grown) {
      pushToast('Максимальний етап життя', `${sim.name.split(' ')[0]} вже у літньому віці`, 'info');
      return;
    }
    const dayTime = cur.day * 24 + cur.timeOfDay;
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) =>
        s.id === simId
          ? {
              ...grown.updated,
              moodlets: appendMoodlet(grown.updated.moodlets, 'excited', 'День народження!', dayTime, 8),
              memories: appendMemory(
                grown.updated.memories,
                prev.day,
                `День народження: новий етап «${AGE_STAGE_META[grown.toStage].label}»`,
                'excited'
              ),
            }
          : s
      ),
    }));
    pushToast(grown.headline, grown.detail, 'reward');
    pushFeedbacks([
      {
        id: `fb_bday_manual_${Date.now()}`,
        worldX: sim.x,
        worldY: 2.35,
        worldZ: sim.z,
        text: `★ ${AGE_STAGE_META[grown.toStage].label}!`,
        color: '#fbbf24',
        createdAt: performance.now(),
      },
    ]);
  };

  const handleToggleRetire = (simId: string) => {
    const cur = stateRef.current;
    const sim = cur.sims.find((s) => s.id === simId);
    if (!sim) return;
    const tier = getCareerLevelDef(sim.careerId, sim.careerLevel);
    const pension = calculateDailyPension(sim, tier.salary);
    const nextRetired = !sim.isRetired;
    soundEngine.playCelebrate();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) =>
        s.id === simId
          ? {
              ...s,
              isRetired: nextRetired,
              pensionAmount: pension,
              memories: appendMemory(
                s.memories,
                prev.day,
                nextRetired ? `Вихід на пенсію (§${pension}/день)` : 'Повернення до активної кар’єри',
                'happy'
              ),
            }
          : s
      ),
    }));
    pushToast(
      nextRetired ? `${sim.name.split(' ')[0]} на пенсії` : `${sim.name.split(' ')[0]} повернувся(лась) до роботи`,
      nextRetired ? `Щоденна пенсія §${pension} о 09:00` : `${tier.title} · §${tier.salary}/зміна`,
      'success'
    );
  };

  const handleToggleAging = () => {
    soundEngine.playTap();
    setState((prev) => {
      const next = !(prev.agingEnabled ?? DEFAULT_AGING_ENABLED);
      pushToast(
        next ? 'Старіння увімкнено' : 'Старіння вимкнено',
        next ? 'Персонажі ростуть і старіють із кожним днем' : 'Вік усіх персонажів на паузі',
        'info'
      );
      return { ...prev, agingEnabled: next };
    });
  };

  const handleChangeLifespan = (nextMode: LifespanMode) => {
    soundEngine.playTap();
    const preset = LIFESPAN_PRESETS.find((p) => p.id === nextMode);
    setState((prev) => {
      const prevMode = prev.lifespan ?? DEFAULT_LIFESPAN;
      return {
        ...prev,
        lifespan: nextMode,
        sims: rescaleSimsForLifespanChange(prev.sims, prevMode, nextMode),
      };
    });
    if (preset) {
      pushToast(`Тривалість життя: ${preset.label}`, `${preset.totalDaysLabel} за повний цикл`, 'info');
    }
  };

  levelProblemRef.current = (why) => pushToast('Так не можна', why, 'warning');
  // The picture follows the active Sim up and down the stairs
  const simLevel: 1 | 2 = activeSim && isUp(activeSim.x) ? 2 : 1;
  useEffect(() => {
    if (mode === 'live') setLevel(simLevel);
  }, [simLevel, activeSim?.id, state.visitingFriendId, mode]);

  const handleSetMode = (nextMode: GameMode) => {
    soundEngine.playTap();
    setMode(nextMode);
    setContextMenu(null);
    setHanging(null);
    if (nextMode === 'live') {
      setSelectedFurnitureId(null);
      if (!state.visitingFriendId && !floorsLinked(state.house))
        pushToast('На другий поверх не потрапити', 'Поставте сходи: будівництво → «Стіни, поверх і сходи»', 'warning');
    } else {
      setBuildTool({ kind: 'select', rotation: 0 });
    }
  };

  const handleLevel = (to: 1 | 2) => {
    soundEngine.playTap();
    setLevel(to);
    setContextMenu(null);
    if (mode === 'build') setSelectedFurnitureId(null);
    if (wallMode === 'roof') setWallMode('cutaway');
  };

  const handleAddFloor = () => {
    const plan = buildSecondFloor(state.house);
    if (!plan) {
      pushToast('Спершу зведіть дім', 'Другий поверх стоїть на закритих кімнатах', 'warning');
      return;
    }
    if (state.money < plan.cost) {
      pushToast('Недостатньо коштів', `Другий поверх коштує §${plan.cost.toLocaleString('uk-UA')}`, 'warning');
      return;
    }
    pushBuildSnapshot();
    soundEngine.playPlace();
    setState((prev) => ({ ...prev, money: prev.money - plan.cost, house: plan.house }));
    handleLevel(2);
    pushToast('Другий поверх готовий', 'Тепер поставте сходи на першому поверсі', 'success');
  };

  const handleRemoveFloor = () => {
    const { house, things, refund } = removeSecondFloor(state.house);
    const back = refund + things.reduce((sum, f) => sum + Math.round((itemOf(f)?.price ?? 0) / 2), 0);
    pushBuildSnapshot();
    soundEngine.playSell();
    setState((prev) => ({
      ...prev,
      money: prev.money + back,
      house,
      // Whoever was upstairs is at the front gate now
      sims: prev.sims.map((s) => (isUp(s.x) ? { ...s, ...downstairs, currentAction: null, actionQueue: [] } : s)),
      pets: prev.pets?.map((p) => (isUp(p.x) ? { ...p, x: downstairs.x, z: downstairs.z, path: [] } : p)),
    }));
    handleLevel(1);
    pushToast('Другий поверх прибрано', `Повернуто §${back.toLocaleString('uk-UA')}`, 'info');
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

  // The showcase holds twelve, the rarest first
  const treasures = useMemo(
    () =>
      Object.keys(state.bag ?? {})
        .filter((id) => FIND_MAP[id])
        .sort((a, b) => FIND_MAP[b].value - FIND_MAP[a].value)
        .slice(0, 12),
    [state.bag]
  );

  const handleOpenDrawer = (drawer: ActiveDrawer) => {
    soundEngine.playTap();
    setContextMenu(null);
    setContactId(null);
    if (drawer === 'phone' || drawer === 'bag' || drawer === 'business') setPhonePage(drawer === 'phone' ? 'home' : drawer);
    setActiveDrawer(drawer === 'bag' || drawer === 'business' ? 'phone' : drawer);
  };

  const handleSellSelected = () => {
    if (!selectedFurniture) return;
    if (postHoldsRoof(state.house, selectedFurniture.instanceId)) {
      pushToast('Колона тримає дах', 'Спершу приберіть дах над нею', 'warning');
      return;
    }
    pushBuildSnapshot();
    const item = itemOf(selectedFurniture);
    const left = settlePools(state.house.furniture, state.house.furniture.filter((f) => f.instanceId !== selectedFurniture.instanceId));
    const refund = refundOf(selectedFurniture) + left.refund;
    const withTop = refund + ridersOf(state.house.furniture, selectedFurniture.instanceId).reduce((n, f) => n + refundOf(f), 0);
    soundEngine.playSell();
    setState((prev) => ({
      ...prev,
      money: prev.money + refund,
      house: {
        ...prev.house,
        furniture: left.furniture,
      },
    }));
    setSelectedFurnitureId(null);
    pushToast(`Продано: ${item?.name ?? 'Предмет'}`, `+§${withTop}`, 'info');
  };

  const handleChangeWallStyle = (styleId: string) => {
    const ws = WALL_STYLES.find((w) => w.id === styleId);
    if (!ws) return;
    soundEngine.playTap();
    setSelectedFurnitureId(null);
    setBuildTool((prev) => ({
      kind: 'wall_paint',
      wallStyleId: styleId,
      wallColor: prev.kind === 'wall_paint' ? prev.wallColor : undefined,
      rotation: 0,
    }));
  };

  const handleChangeWallColor = (color?: string) => {
    soundEngine.playTap();
    setSelectedFurnitureId(null);
    setBuildTool((prev) => ({
      kind: 'wall_paint',
      wallStyleId:
        prev.kind === 'wall_paint' && prev.wallStyleId && prev.wallStyleId !== '__reset__'
          ? prev.wallStyleId
          : '__color_only__',
      wallColor: color,
      rotation: 0,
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
    soundEngine.playTap();
    setSelectedFurnitureId(null);
    setBuildTool({
      kind: 'wall_paint',
      wallStyleId: '__reset__',
      wallColor: undefined,
      rotation: 0,
    });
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
    const cur = stateRef.current;
    const first = friend.name.split(' ')[0];
    if (cur.sims.some((s) => s.visitorFriendId === friend.id)) {
      pushToast(`${first} уже у вас`, 'Торкніться гостя, щоб поспілкуватися', 'info');
      return;
    }
    if (cur.timeOfDay < GUEST.opens || cur.timeOfDay >= GUEST.lastInvite) {
      pushToast(`${first}: не зараз`, `У гості ходять з ${pad2(GUEST.opens)} до ${pad2(GUEST.lastInvite)}`, 'info');
      return;
    }
    if (friend.friendship < FRIEND_STAGE.acquaintance) {
      pushToast(`${first} поки не прийде`, 'Спершу познайомтеся ближче', 'info');
      return;
    }
    setState((prev) => {
      const now = prev.day * 24 + prev.timeOfDay;
      const visitorId = visitorIdOf(friend.id);
      const arriving = welcomeGuest(friend, now + guestStay(friend), getActiveHouse(prev), prev.sims);
      // Everybody at home knows this neighbour at least as well as the household does
      const relationships = [...prev.relationships];
      for (const s of prev.sims) {
        if (s.isVisitor || relationships.some((r) => r.pairKey === makePairKey(s.id, visitorId))) continue;
        relationships.push({ ...getRelationship(relationships, s.id, visitorId), friendship: friend.friendship, lastDay: prev.day });
      }
      return {
        ...prev,
        invitedFriendId: friend.id,
        relationships,
        sims: [...prev.sims, arriving],
      };
    });
    setActiveDrawer(null);
    pushToast(`${friend.name} іде в гості`, 'Гість сам піде додому за кілька годин', 'success');
  };

  /** Shows a guest the door, politely. */
  const handleAskToLeave = (guestId: string) => {
    soundEngine.playTap();
    setContextMenu(null);
    setState((prev) => {
      const now = prev.day * 24 + prev.timeOfDay;
      const rel = getRelationship(prev.relationships, prev.selectedSimId, guestId);
      // After a quarrel being sent away hurts
      const offended = rel.friendship < 0 || (rel.lastDay === prev.day && Boolean(rel.today?.used.argue_drama || rel.today?.used.yell));
      const others = prev.relationships.filter((r) => r.pairKey !== rel.pairKey);
      return {
        ...prev,
        relationships: offended ? [...others, { ...rel, friendship: Math.max(-100, rel.friendship - 4) }] : prev.relationships,
        sims: prev.sims.map((s) =>
          s.id === guestId ? { ...s, visitUntil: now, currentAction: null, actionQueue: [], path: [], targetX: s.x, targetZ: s.z } : s
        ),
      };
    });
  };

  /** Changes what the active Sim feels for a contact; a neighbour's household number follows. */
  const changeRel = (
    prev: GameState,
    contactId: string,
    change: { friendship: number; romance?: number; patch?: Partial<SimRelationship> }
  ): Pick<GameState, 'friends' | 'relationships'> => {
    const friendId = friendIdOf(contactId);
    const key = makePairKey(prev.selectedSimId, contactId);
    const known = prev.relationships.find((r) => r.pairKey === key);
    const rel = known ?? {
      ...getRelationship(prev.relationships, prev.selectedSimId, contactId),
      ...(friendId ? { friendship: prev.friends.find((f) => f.id === friendId)?.friendship ?? 0 } : {}),
    };
    const relationships = [
      ...prev.relationships.filter((r) => r.pairKey !== key),
      {
        ...rel,
        friendship: Math.max(-100, Math.min(100, rel.friendship + change.friendship)),
        romance: Math.max(0, Math.min(100, rel.romance + (change.romance ?? 0))),
        lastDay: prev.day,
        updatedAt: Date.now(),
        ...change.patch,
      },
    ];
    return { relationships, friends: friendId ? syncFriend(prev.friends, friendId, relationships) : prev.friends };
  };

  const handleVisitFriend = (friendId: string) => {
    const cur = stateRef.current;
    const friend = cur.friends.find((f) => f.id === friendId);
    if (!friend) return;
    const problem = visitProblem(cur);
    if (problem) {
      pushToast('Зараз не вийде', problem, 'warning');
      return;
    }
    soundEngine.playTap();
    setMode('live');
    setSelectedFurnitureId(null);
    setState((prev) => visitFriend(prev, friendId));
    setActiveDrawer(null);
    pushToast(`У гостях: ${friend.house.name}`, friend.lastVisitDay === cur.day ? undefined : `Дружба з ${friend.name.split(' ')[0]} +3`, 'info');
  };

  const backFromVisit = (prev: GameState): GameState => (prev.venue ? leaveVenue(prev) : leaveFriend(prev));

  /** Closes everything that belongs to the family or the home on screen */
  const resetHomeUi = () => {
    setHanging(null);
    setSelectedFurnitureId(null);
    setContextMenu(null);
    setContactId(null);
    setManualBirthSimId(null);
    setActiveDrawer(null);
    setNotifOpen(false);
    setFloatingFeedbacks([]);
    setBuildUndoStack([]);
    setBuildRedoStack([]);
    setBuildTool({ kind: 'select', rotation: 0 });
  };

  /** Families and homes changed on the map are saved at once: nothing else is going on there */
  const changeTown = (change: (prev: GameState) => GameState) => {
    const next = change(stateRef.current);
    stateRef.current = next;
    setState(next);
    persistNow(next);
  };

  const handleOpenTown = () => {
    soundEngine.playTap();
    const next = backFromVisit(stateRef.current);
    stateRef.current = next;
    setState(next);
    persistNow(next);
    resetHomeUi();
    setMode('live');
    setScreen('town');
  };

  /** From the map into a home; `then` runs once the right family is in play */
  const enterHome = (householdId: string, build = false, then?: () => void) => {
    if (entering) return;
    soundEngine.playTap();
    const h = stateRef.current.town?.households.find((x) => x.id === householdId);
    // Building the 3D scene takes a moment, so the player first gets to see where they are going
    setEntering(h ? `Родина ${h.name}` : 'Завантажуємо');
    window.setTimeout(() => {
      const next = switchHousehold(stateRef.current, householdId);
      stateRef.current = next;
      setState(next);
      persistNow(next);
      resetHomeUi();
      setMode(build ? 'build' : 'live');
      setScreen('home');
      setHomeSeeker(null);
      then?.();
      window.setTimeout(() => setEntering(null), 500);
    }, 60);
  };

  // --- A couple decides where to live
  const housing = state.housingChoice;
  const housingSim = housing && state.sims.find((s) => s.id === housing.simId);
  const housingPartner = housing && state.sims.find((s) => s.id === housing.partnerId);
  // The neighbour of the two moves in with the other one, whoever of them proposed
  const [hostSim, newcomer] = housingSim?.visitorFriendId ? [housingPartner, housingSim] : [housingSim, housingPartner];
  const settleChoice = (change: (prev: GameState) => GameState) =>
    changeTown((prev) => ({ ...change(prev), housingChoice: undefined }));

  const handleMoveOut = (leaving: string[], share: number) => {
    const friendId = newcomer?.visitorFriendId;
    settleChoice((prev) => {
      const all = friendId ? adoptNeighbour(prev, friendId, Infinity) : prev;
      return splitFamily(all, all.town!.activeId, leaving, share);
    });
    const families = stateRef.current.town!.households;
    handleOpenTown();
    setHomeSeeker(families[families.length - 1].id);
  };

  const handlePetClick = (petId: string, screenX: number, screenY: number) => {
    const cur = stateRef.current;
    const pet = cur.pets?.find((p) => p.id === petId);
    if (!pet || mode !== 'live' || blockedWhileAway(cur.selectedSimId)) return;
    soundEngine.playTap();
    setContextMenu({ kind: 'pet', title: pet.name, subtitle: '', screenX, screenY, petId });
  };

  // The street: people of the town and the neighbours walk by
  const atHome = screen === 'home' && !state.visitingFriendId;
  useEffect(() => {
    if (atHome && (state.townsfolk?.length ?? 0) < 6) setState((prev) => ({ ...prev, townsfolk: townsfolk(prev) }));
  }, [atHome, state.townsfolk, setState]);
  const inside = state.sims.map((s) => s.visitorFriendId ?? '').join();
  const passers = useMemo(
    () => {
      const here = new Set(inside.split(','));
      return [...(state.townsfolk ?? []), ...state.friends].filter((x) => !here.has(x.id)).map(({ id, name, appearance }) => ({ id, name, appearance }));
    },
    [state.townsfolk, state.friends, inside]
  );

  const handlePasserClick = (passerId: string, screenX: number, screenY: number, passerZ: number) => {
    const cur = stateRef.current;
    const who = passers.find((p) => p.id === passerId);
    if (!who || !cur.sims.some((s) => s.id === cur.selectedSimId) || blockedWhileAway(cur.selectedSimId)) return;
    soundEngine.playTap();
    setContextMenu({ kind: 'passer', title: who.name, subtitle: '', screenX, screenY, passerId, passerZ });
  };

  /** A greeting over the fence. Whoever is busy just calls out; it is not worth a place in the queue. */
  const handleWave = (name: string, z: number) => {
    soundEngine.playTap();
    setContextMenu(null);
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => {
        if (s.id !== prev.selectedSimId) return s;
        const now = s.currentAction;
        if (now && !now.auto && !now.isWalkOnly) return { ...s, needs: { ...s.needs, social: Math.min(100, s.needs.social + 5) } };
        return {
          ...s,
          path: [],
          targetX: s.x,
          targetZ: s.z,
          rotationY: z < s.z ? Math.PI : 0,
          currentAction: {
            id: `wave_${Date.now()}`,
            label: `Махає: ${name.split(' ')[0]}`,
            targetX: s.x,
            targetZ: s.z,
            durationSec: 3,
            elapsedSec: 0,
            needEffects: { social: 5 },
            animation: 'idle',
          },
        };
      }),
    }));
  };

  const handleInvitePasser = (id: string, name: string) => {
    soundEngine.playTap();
    setContextMenu(null);
    setState((prev) => inviteFromStreet(prev, id));
    pushToast(`${name.split(' ')[0]} заходить`, 'Поговоріть: хто подружиться, залишить свій номер', 'success');
  };

  const handlePetCare = (petId: string, care: PetCare) => {
    soundEngine.playTap();
    setContextMenu(null);
    setState((prev) => {
      const pet = prev.pets?.find((p) => p.id === petId);
      if (!pet) return prev;
      const act = petAction(pet, care, prev.day);
      return { ...prev, sims: prev.sims.map((s) => (s.id === prev.selectedSimId ? enqueueSimActions(s, [act], prev.house, prev.sims) : s)) };
    });
  };

  const handleTrip = (placeId: OutingId, simIds: string[], friendId?: string) => {
    const cur = stateRef.current;
    const place = OUTING_MAP[placeId];
    const going = cur.sims.filter((s) => simIds.includes(s.id) && !outingProblem(cur, s, place)).map((s) => s.id);
    if (cur.visitingFriendId || tripProblem(cur, place, going)) return;
    soundEngine.playTap();
    if (placeId in VENUES) {
      const venueId = placeId as VenueId;
      // The player comes along: the scene changes to the place itself
      setEntering(place.name);
      window.setTimeout(() => {
        const next = enterVenue(stateRef.current, venueId, going, friendId);
        stateRef.current = next;
        setState(next);
        resetHomeUi();
        setMode('live');
        window.setTimeout(() => setEntering(null), 500);
        const alone = next.venue?.home.filter((s) => !s.isVisitor).length;
        pushToast(`${place.icon} ${place.name}`, alone ? 'Решта родини вдома живе своїм життям' : `Відчинено до ${pad2(place.close)}`, 'info');
      }, 60);
      return;
    }
    const stamp = Date.now();
    setState((prev) => ({
      ...prev,
      sims: prev.sims.map((s) => {
        if (!going.includes(s.id)) return s;
        const withIds = going.filter((id) => id !== s.id);
        const free = { ...s, currentAction: null, actionQueue: [], path: [], targetX: s.x, targetZ: s.z };
        return enqueueSimActions(free, [outingAction(place, prev.day, withIds, friendId, stamp)], prev.house, prev.sims);
      }),
    }));
    setActiveDrawer(null);
    pushToast(`${place.icon} ${place.name}`, `Назад приблизно о ${pad2(Math.round((cur.timeOfDay + place.minutes / 60 + 0.3) * 4) / 4)}`, 'info');
  };

  /** Something in the snow, or a word on why it does not work */
  const runSnow = (go: (g: GameState) => GameState | null, title: string, text: string) => {
    setContextMenu(null);
    if (!go(stateRef.current)) return pushToast(title, text, 'warning');
    soundEngine.playTap();
    setState((prev) => go(prev) ?? prev);
  };

  /** Alone or with somebody, where the finger was or nearby */
  const snowmanNode = (sim: SimCharacter, at?: { x: number; z: number }): PieNode => {
    const make = (mateId?: string) => runSnow((g) => startSnowman(g, sim.id, at, mateId), 'Немає місця для сніговика', 'Потрібен вільний сніг, не біля хвіртки');
    const mates = snowMates(state, sim);
    return {
      id: 'snow_man',
      label: mates.length ? 'Зліпити сніговика…' : 'Зліпити сніговика',
      icon: '⛄',
      hint: mates.length ? undefined : '45 хв',
      locked: snowLock(sim) ?? (snowmenOf(state.house).length >= MAX_SNOWMEN ? `Уже ${MAX_SNOWMEN} у дворі` : undefined),
      ...(mates.length
        ? {
            children: [
              { id: 'alone', label: 'Самостійно', hint: '45 хв', onSelect: () => make() },
              ...mates.map(({ sim: o, lock }) => ({ id: o.id, label: `Разом: ${o.name.split(' ')[0]}`, hint: '30 хв', locked: lock ?? undefined, onSelect: () => make(o.id) })),
            ],
          }
        : { onSelect: () => make() }),
    };
  };

  const handlePayBill = () => {
    const sum = billDue(stateRef.current);
    if (!sum || stateRef.current.money < sum) return;
    soundEngine.playSell();
    setState(payBill);
    pushToast(`Рахунок сплачено: −§${sum}`, 'Дякуємо!', 'success');
    setContextMenu(null);
  };

  // Signs over whatever needs the player at home
  // Tips for new players: offered once, in the first day of a new game
  const guidePref = useUiPrefs().guide;
  const guide = typeof guidePref === 'number' ? Math.min(guidePref, GUIDE_STEPS - 1) : null;
  useEffect(() => {
    if (screen === 'home' && guidePref === undefined) setUiPrefs({ guide: state.day === 1 ? 0 : null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, guidePref]);

  const handleCallSeller = useCallback(() => {
    soundEngine.playTap();
    setState(callSeller);
  }, []);
  const scenePins = useMemo<ScenePin[]>(() => {
    if (mode !== 'live' || state.visitingFriendId) return [];
    const at = (f: PlacedFurniture, icon: string, label: string, y: number, urgent = false): ScenePin => {
      const c = getFurnitureCenterWorld(f);
      return { id: `${icon}_${f.instanceId}`, icon, label, x: c.x, y, z: c.z, urgent, sticky: icon !== '🔧', onTap: (x, y2) => handleFurnitureClick(f.instanceId, x, y2) };
    };
    const list: ScenePin[] = [];
    for (const f of state.house.furniture) {
      if (state.fire?.furnitureId === f.instanceId) list.push(at(f, '🔥', 'Пожежа', 2.1, true));
      else if (f.broken) list.push(at(f, '🔧', `Не працює: ${itemOf(f)?.name ?? ''}`, 1.5));
      else if (state.bills?.due && itemOf(f)?.isMailbox) list.push(at(f, '🧾', 'Рахунок до сплати', 1.4, Boolean(state.bills.powerOff)));
    }
    const bell = waitingAlone(state) && counterOf(state.house);
    if (bell) list.push({ ...at(bell, '🛎️', 'Покупець чекає', 1.7, true), onTap: handleCallSeller });
    // First steps: where to tap
    const target = guidePin(guide, mode);
    if (target === 'fridge') {
      const fridge = state.house.furniture.find((f) => itemOf(f)?.isFridge);
      if (fridge) list.push(at(fridge, '👆', 'Торкніться холодильника', 2.2));
    }
    const other = target === 'person' && state.sims.find((s) => s.id !== state.selectedSimId && !s.isVisitor && !awayPlace(s));
    if (other) list.push({ id: 'guide_person', icon: '👆', label: other.name, x: other.x, y: 2.1, z: other.z, sticky: true, onTap: (x, y) => handleSimClick(other.id, x, y) });
    const thief = burglarOf(state);
    if (thief)
      list.push({
        id: 'thief', icon: '🚨', label: 'Викликати поліцію', x: thief.x, y: 2.3, z: thief.z, urgent: true, sticky: true,
        onTap: () => {
          soundEngine.playCelebrate();
          setState(callPolice);
          pushToast('Злодія спіймано!', `Подяка від поліції +§${POLICE_REWARD}`, 'reward');
        },
      });
    return list;
    // The burglar moves; everything else only changes with the home
  }, [mode, state.visitingFriendId, state.house.furniture, state.fire, state.bills, state.sims, state.business, handleFurnitureClick, handleCallSeller, pushToast, guide, state.selectedSimId]);

  const handleReturnHome = () => {
    soundEngine.playTap();
    setState(backFromVisit);
    pushToast('Ви повернулись додому', state.house.name, 'info');
  };

  /** A present for a contact: what they love counts double. */
  const handleGiveGift = (contactId: string, gift: GiftDef) => {
    const cur = stateRef.current;
    const giver = cur.sims.find((s) => s.id === cur.selectedSimId);
    const contact = giver && getContact(cur, giver, contactId, (a, b) => getRelationship(cur.relationships, a, b));
    if (!giver || !contact || cur.money < gift.price || giftWait(contact.rel, cur.day) > 0) return;
    const romanceOpen = canSimsRomance(giver, contact.sim, contact.rel) && contact.rel.friendship >= FRIEND_STAGE.acquaintance;
    const r = giftReaction(gift, contact.sim, romanceOpen);
    soundEngine.playSell();
    setState((prev) => {
      const next = changeRel(prev, contactId, { friendship: r.friendship, romance: r.romance, patch: { lastGiftDay: prev.day } });
      return {
        ...prev,
        ...next,
        money: prev.money - gift.price,
        friends: next.friends.map((f) => (visitorIdOf(f.id) === contactId ? { ...f, giftsSent: f.giftsSent + 1 } : f)),
      };
    });
    pushToast(
      `${contact.sim.name.split(' ')[0]}: ${r.text}`,
      `${gift.label} · дружба +${String(r.friendship).replace('.', ',')}${r.romance ? ` · ♥ +${r.romance}` : ''}`,
      'success'
    );
  };

  const handleCall = (contactId: string) => {
    const cur = stateRef.current;
    const caller = cur.sims.find((s) => s.id === cur.selectedSimId);
    const contact = caller && getContact(cur, caller, contactId, (a, b) => getRelationship(cur.relationships, a, b));
    if (!caller || !contact || blockedWhileAway(caller.id)) return;
    soundEngine.playTap();
    enqueueForSim(caller.id, [
      {
        id: `phone_${Date.now()}`,
        label: `Дзвонить: ${contact.sim.name.split(' ')[0]}`,
        targetSimId: contactId,
        targetX: caller.x,
        targetZ: caller.z,
        durationSec: 15,
        elapsedSec: 0,
        needEffects: { social: 22, fun: 8 },
        animation: 'talk',
        hobbyKind: 'phone_call',
      },
    ]);
    setContactId(null);
    setActiveDrawer(null);
  };

  const handleSendLetter = (contactId: string, kind: LetterKind) => {
    soundEngine.playTap();
    setState((prev) => sendLetter(prev, contactId, kind));
  };

  const handleReadMessages = useCallback((simId: string, contactId: string) => {
    setState((prev) =>
      prev.phone?.messages.some((m) => !m.read && m.simId === simId && m.contactId === contactId)
        ? {
            ...prev,
            phone: {
              ...prev.phone,
              messages: prev.phone.messages.map((m) => (m.simId === simId && m.contactId === contactId ? { ...m, read: true } : m)),
            },
          }
        : prev
    );
  }, []);

  const [lookHere, setLookHere] = useState<{ x: number; z: number; n: number } | undefined>();
  const showParty = () => {
    const party = stateRef.current.party;
    if (party) setLookHere((v) => ({ ...partyView(party), n: (v?.n ?? 0) + 1 }));
  };
  const handlePartyScene = (id: PartySceneId) => {
    soundEngine.playTap();
    showParty();
    setState((prev) => startScene(prev, id));
  };

  const handlePlanEvent = (kind: PlannedEventKind, guestIds: string[], at: number, partnerId?: string) => {
    if (stateRef.current.money < EVENT_KINDS[kind].price || stateRef.current.plannedEvent || stateRef.current.party) return;
    soundEngine.playCelebrate();
    setState((prev) => planEvent(prev, kind, guestIds, at, partnerId));
    pushToast(`${EVENT_KINDS[kind].label}: заплановано`, 'Гості прийдуть самі, коли настане час', 'success');
  };

  const handleCancelEvent = () => {
    soundEngine.playTap();
    setState((prev) =>
      prev.plannedEvent ? { ...prev, money: prev.money + EVENT_KINDS[prev.plannedEvent.kind].price, plannedEvent: null } : prev
    );
  };

  /** Returns what went wrong, or null */
  const handleImportHouseCode = (code: string): string | null => {
    const decoded = decodeHouseBlueprint(code);
    if (!decoded) return 'Неправильний код будинку. Він починається з DM1: або DM2:';
    const next = rebuildHome(stateRef.current, decoded);
    if (!next) return 'Цей будинок дорожчий, ніж ваш: бракує грошей на різницю';
    soundEngine.playCelebrate();
    stateRef.current = next;
    setState(next);
    return null;
  };

  // Scenarios handlers
  const handleStartScenario = (scenario: GameScenario) => {
    soundEngine.playCelebrate();
    setState((prev) => startScenario(prev, scenario));
    pushToast(`Сценарій активовано: ${scenario.title}`, `Бюджет §${scenario.startingMoney} · заощадження чекають`, 'info');
  };

  const settingsDrawer = activeDrawer === 'settings' && (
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
          onSaveNow={() => {
            storageReadyRef.current = true;
            persistNow(stateRef.current, { force: true });
            if (cloudUserRef.current) {
              void syncToCloudNow(stateRef.current, { force: true });
            }
          }}
          onToggleAging={handleToggleAging}
          onChangeLifespan={handleChangeLifespan}
          onResetGame={() => {
            const fresh = createInitialGameState();
            storageReadyRef.current = true;
            stateRef.current = fresh;
            persistNow(fresh, { force: true });
            setState(fresh);
            setUiPrefs({ guide: 0 });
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
              if (!isValidRawSave(raw)) {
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
      );

  const practisingNow = mode === 'live' ? state.sims.flatMap((s) => practising(s, state.sims) ?? []) : [];
  // The neighbours or the whole town celebrate where the family is now
  const festiveAway = state.venue ? holidayOn(state.day) !== null : atFeast(state);
  const hangingArt = hanging && !state.visitingFriendId ? sourceArt(state.house, hanging) : undefined;

  const enteringCover = entering && (
    <div role="status" className="town-cover fixed inset-0 z-[90] flex flex-col items-center justify-center gap-3 text-white">
      <Home className="w-10 h-10" />
      <p className="text-lg font-extrabold">{entering}</p>
    </div>
  );

  if (screen === 'town') {
    return (
      <div className="relative w-screen h-screen overflow-hidden bg-[#cfe3ea]">
        <TownScreen
          state={state}
          onPlay={(id, build) => enterHome(id, build)}
          onVisit={(friendId) => enterHome(stateRef.current.town!.activeId, false, () => handleVisitFriend(friendId))}
          onChangeDecor={(decor) => setState((prev) => setTownDecor(prev, decor))}
          onMove={(id, lotId) => {
            const family = stateRef.current.town?.households.find((h) => h.id === id);
            changeTown((prev) => moveHousehold(prev, id, lotId));
            pushToast(lotId ? 'Переїзд завершено' : 'Дім продано', `Родина ${family?.name ?? ''}`, 'success');
          }}
          onCreate={(draft, lotId) => {
            soundEngine.playCelebrate();
            changeTown((prev) => {
              const next = createFamily(prev, draft.name, draft.sims, draft.relationships);
              return lotId ? moveHousehold(next, next.town!.households[next.town!.households.length - 1].id, lotId) : next;
            });
          }}
          onUpdateFamily={(id, draft) => changeTown((prev) => updateFamily(prev, id, draft.name, draft.sims, draft.relationships))}
          onRemoveFamily={(id) => changeTown((prev) => removeHousehold(prev, id))}
          seeker={homeSeeker}
          onSplit={(id, leaving, share) => changeTown((prev) => splitFamily(prev, id, leaving, share))}
          onClearLot={(lotId) => changeTown((prev) => clearLot(prev, lotId))}
          onOpenSettings={() => setActiveDrawer(activeDrawer === 'settings' ? null : 'settings')}
        />
        {settingsDrawer}
        <ToastStack toasts={toasts} />
        <OfflineBanner />
        {enteringCover}
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e1514]">
      {/* Full-Bleed Interactive 3D Diorama */}
      <SceneViewport
        house={activeHouse}
        fire={state.visitingFriendId ? undefined : state.fire}
        party={state.visitingFriendId ? undefined : state.party}
        garlands={festiveAway || (!state.visitingFriendId && state.fest?.day === state.day && Boolean(state.fest.decor))}
        festive={festiveAway}
        salute={mode === 'live' && saluteNow(state)}
        holiday={holidayOn(state.day) !== null}
        lookHere={lookHere}
        powerOff={!state.visitingFriendId && state.bills?.powerOff}
        pins={scenePins}
        pets={state.visitingFriendId ? undefined : state.pets}
        onPetClick={handlePetClick}
        practising={practisingNow}
        hanging={state.visitingFriendId ? null : hanging}
        onHangAt={handleHangAt}
        onPictureClick={handlePictureClick}
        onNotebookClick={state.visitingFriendId ? undefined : handleNotebookClick}
        sims={state.sims}
        selectedSimId={state.selectedSimId}
        day={state.day}
        speed={state.speed}
        timeOfDay={state.timeOfDay}
        weather={state.weather ?? 'sunny'}
        puddlesUntil={state.puddlesUntil}
        mode={mode}
        wallMode={wallMode}
        level={level}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        buildTool={buildTool}
        selectedFurnitureId={selectedFurnitureId}
        floatingFeedbacks={floatingFeedbacks}
        finds={findsHere(state)}
        treasures={treasures}
        shop={shopLook(state)}
        onFloorClick={handleFloorClick}
        onWallStroke={handleWallStroke}
        onFenceStroke={handleFenceStroke}
        onFloorPaintCells={handleFloorPaintCells}
        onWallPaintFaces={handleWallPaintFaces}
        onBeginDragMove={handleBeginDragMove}
        onNoRoom={() => pushToast('Тут уже немає місця', 'Приберіть щось зі столу або оберіть інший', 'warning')}
        onFinishDragMove={handleFinishDragMove}
        onDeleteFurnitureAt={handleDeleteFurnitureAt}
        onDeleteFloorAt={handleDeleteFloorAt}
        onRemoveOpening={handleRemoveOpening}
        onFurnitureClick={handleFurnitureClick}
        onSimClick={handleSimClick}
        passers={state.venue ? undefined : passers}
        onPasserClick={state.visitingFriendId ? undefined : handlePasserClick}
        onWallEdgeClick={handleWallEdgeClick}
        onPickWallOpening={handlePickWallOpening}
        onRoofSectionAdd={handleRoofSectionAdd}
        onPoolStroke={handlePoolStroke}
        money={state.money}
        onRoofSectionEraseAt={handleRoofSectionEraseAt}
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
        <WorldRail onOpenTown={handleOpenTown} onOpenDrawer={handleOpenDrawer} phoneNews={eventsReady || unreadMessages(state) > 0} />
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
      {(state.visitingFriendId || activeScenario || hasUpper(activeHouse) || state.party || state.fest || invitationNow(state)) && (
        <div className="fixed top-16 right-3 z-20 flex flex-col items-end gap-2 max-w-[300px]">
          {hasUpper(activeHouse) && <LevelSwitch level={level} onLevel={handleLevel} />}
          {state.party && !state.visitingFriendId && mode === 'live' && <PartyCard state={state} onScene={handlePartyScene} onShow={showParty} />}
          {state.fest?.day === state.day && state.fest.stars === undefined && !state.party && !state.visitingFriendId && mode === 'live' && state.timeOfDay >= 6 && (
            <FestCard
              state={state}
              onStart={(id) => {
                soundEngine.playTap();
                setState((prev) => startTradition(prev, id));
              }}
            />
          )}
          {mode === 'live' && !state.party && (
            <InviteCard
              state={state}
              onAnswer={(answer) => {
                soundEngine.playTap();
                setState((prev) => answerInvitation(prev, answer));
              }}
              onGo={handleVisitFriend}
              onGreet={() => {
                soundEngine.playTap();
                setState(greetHost);
              }}
            />
          )}
          {state.visitingFriendId && (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#101a19]/95 border border-emerald-400/40 text-xs text-white shadow-xl">
              <span className="truncate">{state.venue ? `${activeHouse.name} · до ${pad2(OUTING_MAP[state.venue.id].close)}` : `У гостях: ${activeHouse.name}`}</span>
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

      {/* Round Sims-style interaction menu over the clicked furniture or Sim */}
      {contextMenu && (() => {
        const liveFurn =
          contextMenu.kind === 'furniture' && contextMenu.furnitureId
            ? activeHouse.furniture.find((f) => f.instanceId === contextMenu.furnitureId)
            : undefined;
        const liveItem = liveFurn ? itemOf(liveFurn) : undefined;
        const liveTargetSim =
          contextMenu.kind === 'sim' && contextMenu.targetSimId
            ? state.sims.find((s) => s.id === contextMenu.targetSimId)
            : undefined;
        const liveNotebookOwner = contextMenu.kind === 'notebook' ? state.sims.find((s) => s.id === contextMenu.targetSimId) : undefined;
        const liveRel =
          liveTargetSim && activeSim
            ? getRelationship(state.relationships, activeSim.id, liveTargetSim.id)
            : undefined;
        const liveRelStatus = liveRel
          ? getRelationshipStatus(liveRel.friendship, liveRel.romance)
          : undefined;
        const visiting = !!state.visitingFriendId;

        const nodes: PieNode[] = [];
        let info: string | undefined;
        let infoColor: string | undefined;

        /**
         * The care actions for a newborn/infant, the same wherever the menu is opened (the crib,
         * the bassinet or the baby itself). A child may only rock it in the crib and talk to it;
         * older Sims can also pick it up, feed it and change it.
         */
        const babyCareNodes = (baby: SimCharacter, byChild: boolean): PieNode[] => {
          const first = baby.name.split(' ')[0];
          const care = (kind: Parameters<typeof handleBabyCare>[1]) => () => handleBabyCare(baby.id, kind);
          const inBed = getSimAgeGroup(baby) === 'newborn' ? 'в колисці' : 'в ліжечку';
          if (byChild) {
            return [
              { id: 'care_crib_rock', label: 'Колисати', title: `Колисати ${inBed} — ${first}`, hint: 'Не беручи на руки', icon: '🛏️', onSelect: care('crib_rock') },
              { id: 'care_smile', label: 'Посміхнутися', title: '+Спілкування · +Дозвілля', icon: '😊', tone: 'romantic', onSelect: care('smile') },
              { id: 'care_coo', label: 'Поговорити', title: '+Спілкування · +Дружба', icon: '💬', onSelect: care('coo') },
            ];
          }
          const nodes: PieNode[] = [
            { id: 'care_feed', label: 'Погодувати', title: `Погодувати пляшечкою — ${first}`, hint: 'На руках', icon: '🍼', tone: 'skill', onSelect: care('feed') },
          ];
          const isInfant = getSimAgeGroup(baby) === 'infant';
          if (isInfant) {
            const hasPuree = (baby.infantMilestones ?? []).includes('first_puree');
            nodes.push({ id: 'care_puree', label: hasPuree ? 'Пюре' : 'Перше пюре', title: hasPuree ? 'Погодувати пюре' : 'Дати перше пюре', hint: hasPuree ? 'На руках' : '→ Етап', icon: '🥣', tone: 'skill', onSelect: care('first_food') });
          }
          nodes.push(
            { id: 'care_rock', label: 'На руки', title: 'Взяти на руки й поколисати', hint: 'На руках', icon: '🤱', onSelect: care('rock') },
            { id: 'care_diaper', label: 'Підгузок', title: 'Змінити підгузок · +Гігієна', icon: '🧷', onSelect: care('diaper') }
          );
          if (isInfant) {
            const nextMotor = getNextMotorMilestone(baby);
            nodes.push({ id: 'care_tummy', label: 'Животик', title: 'Вправа на животику: розвиває тримання голівки, перевертання та повзання', hint: nextMotor ? `→ ${INFANT_MILESTONE_META[nextMotor].label}` : 'Етапи ✓', icon: '🤸', tone: 'skill', onSelect: care('tummy_time') });
          }
          nodes.push(
            { id: 'care_crib_rock', label: 'Колисати', title: `Колисати ${inBed}`, icon: '🛏️', onSelect: care('crib_rock') },
            isInfant
              ? { id: 'care_smile', label: 'Посміхнутися', icon: '😊', tone: 'romantic', onSelect: care('smile') }
              : { id: 'care_coo', label: 'Агукати', title: '+Спілкування · +Дозвілля · +Дружба', icon: '💛', tone: 'romantic', onSelect: care('coo') }
          );
          return nodes;
        };

        const furnNode = (furnId: string, ia: FurnitureInteraction): PieNode => ({
          id: ia.id,
          label: ia.label,
          hint: formatGameMinutes(
            applyTimeRules(
              {
                id: `${ia.id}_0`,
                label: ia.label,
                furnitureId: furnId,
                targetX: 0,
                targetZ: 0,
                durationSec: ia.durationSec,
                elapsedSec: 0,
                needEffects: ia.needEffects,
                skillGain: ia.skillGain,
                animation: ia.animation,
              } as SimAction,
              activeHouse
            ).durationSec
          ),
          title: describeEffects(ia.needEffects, ia.skillGain?.skill, ia.moneyDelta),
          tone: ia.skillGain ? 'skill' : 'default',
          locked: (activeSim && sportLock(activeSim, ia)) ?? undefined,
          onSelect: () => handleRunInteraction(furnId, ia),
        });
        const askFood = (kid: SimCharacter) =>
          ['Поплакати, бо голодно', '«Ням-ням!»', '«Хочу їсти!»', 'Попросити поїсти', 'Попросити щось смачне'][getToddlerSkillLevel(kid, 'talking') - 1];
        /** Subjects open up as the toddler learns to talk */
        const toddlerTalkNode = (adult: SimCharacter, kid: SimCharacter, active: SimCharacter): PieNode => {
          const talk = getToddlerSkillLevel(kid, 'talking');
          return {
            id: 'toddler_talk_about',
            label: 'Поговорити…',
            icon: '💬',
            locked: talk < 3 ? 'Мовлення р.3' : !canPickUpBaby(adult) ? 'Зі старшими' : kid.id !== active.id && kid.currentAction?.animation === 'sleep' ? 'Спить' : undefined,
            children: TODDLER_TOPICS.map((t) => ({
              id: `tod_${t.id}`,
              label: t.label,
              icon: t.icon,
              locked: talk < t.level ? `Мовлення р.${t.level}` : undefined,
              onSelect: () => handleToddlerChat(adult.id, kid.id, t),
            })),
          };
        };
        const sortedInteractions = (list: FurnitureInteraction[]) =>
          list.filter((ia) => !activeSim || !liveFurn || (ageAllows(activeSim, liveFurn.catalogId, ia.id) && offeredNow(liveFurn.catalogId, ia.id, state.day))).sort((a, b) => interactionGroup(a) - interactionGroup(b));

        /** What is in a pupil's notebook: today's homework and the project */
        const schoolworkNodes = (pupil: SimCharacter, deskId?: string): PieNode[] => {
          const sc = ensureSchoolProgress(pupil);
          return [
            {
              id: 'furn_do_homework',
              label: 'Домашнє завдання',
              hint: sc.homeworkReady ? 'Готове ✓' : `Оцінка ${sc.grade}`,
              icon: '📘',
              tone: 'skill',
              onSelect: () => handleDoHomework(pupil.id, deskId),
            },
            {
              id: 'furn_school_project',
              label: 'Шкільний проєкт…',
              hint: sc.projectKind ? `${sc.projectProgress}%` : '+Оцінка',
              icon: '🧪',
              tone: 'skill',
              children: SCHOOL_PROJECTS.map((p) => ({
                id: `proj_${p.id}`,
                label: `${p.icon} ${p.label}`,
                hint: sc.projectKind === p.id ? `${sc.projectProgress}%` : '+50%',
                tone: 'skill' as PieTone,
                locked: canLearn(pupil, p.skill) ? undefined : 'Старша школа',
                onSelect: () => handleWorkSchoolProject(pupil.id, p.id, deskId),
              })),
            },
          ];
        };

        const trouble = contextMenu.kind === 'furniture' && liveFurn ? outOfOrder(state, liveFurn) : null;
        const due = visiting ? 0 : billDue(state);
        const payNode: PieNode = {
          id: 'pay_bill',
          label: 'Сплатити рахунок',
          hint: `−§${due}`,
          icon: '🧾',
          tone: 'money',
          locked: state.money < due ? 'Бракує грошей' : undefined,
          onSelect: handlePayBill,
        };
        const helper = activeSim && !['newborn', 'infant', 'toddler', 'child'].includes(getSimAgeGroup(activeSim));
        if (trouble && liveFurn && activeSim) {
          infoColor = '#fda4af';
          const fee = masterFee(liveFurn);
          if (trouble === 'fire') {
            info = 'Горить!';
            if (helper)
              nodes.push({
                id: 'fight_fire',
                label: 'Гасити',
                icon: '🧯',
                onSelect: () => {
                  setState((prev) => ({
                    ...prev,
                    sims: prev.sims.map((s) =>
                      s.id === activeSim.id ? enqueueSimActions({ ...s, currentAction: null, actionQueue: [], path: [] }, [fightFireAction(prev.house, liveFurn, s)], prev.house, prev.sims) : s
                    ),
                  }));
                  setContextMenu(null);
                },
              });
            nodes.push({
              id: 'call_firemen',
              label: state.fire?.firemenAt === undefined ? 'Викликати пожежників' : 'Пожежники вже їдуть',
              hint: `−§${FIREMEN_FEE}`,
              icon: '🚒',
              locked: state.fire?.firemenAt === undefined ? undefined : 'Викликано',
              onSelect: () => {
                setState(callFiremen);
                setContextMenu(null);
              },
            });
          } else if (trouble === 'broken') {
            info = 'Не працює';
            if (helper)
              nodes.push({
                id: 'repair',
                label: 'Полагодити',
                hint: `${repairMinutes(activeSim)} хв`,
                icon: '🔧',
                tone: 'skill',
                onSelect: () => {
                  soundEngine.playTap();
                  enqueueForSim(activeSim.id, [repairAction(activeHouse, liveFurn, activeSim)]);
                  setContextMenu(null);
                },
              });
            nodes.push({
              id: 'master',
              label: 'Викликати майстра',
              hint: `−§${fee}`,
              icon: '👷',
              tone: 'money',
              locked: state.money < fee ? 'Бракує грошей' : undefined,
              onSelect: () => {
                soundEngine.playPlace();
                setState((prev) => callMaster(prev, liveFurn.instanceId));
                pushToast('Майстер усе полагодив', liveItem?.name, 'success');
                setContextMenu(null);
              },
            });
          } else {
            info = 'Немає світла: рахунок не сплачено';
            nodes.push(payNode);
          }
        } else if (state.venue && activeSim && ((liveFurn && liveFurn.catalogId === VENUES[state.venue.id].counter) || liveTargetSim?.venueRole === 'staff')) {
          const venueId = state.venue.id;
          const order = (actions: SimAction[]) => {
            enqueueForSim(activeSim.id, actions);
            setContextMenu(null);
          };
          if (liveTargetSim?.venueJob === 'lifeguard') {
            info = 'Стежить, щоб усі повернулися на берег';
          } else if (liveTargetSim?.venueJob === 'busker') {
            nodes.push(
              { id: 'busker_listen', label: 'Послухати', hint: '20 хв', icon: '🎶', onSelect: () => order([buskerAction('listen', liveTargetSim)]) },
              { id: 'busker_tip', label: 'Кинути монету', hint: '−§5', icon: '🪙', locked: state.money < 5 ? 'Бракує грошей' : undefined, onSelect: () => order([buskerAction('tip', liveTargetSim)]) }
            );
          } else {
            for (const o of VENUES[venueId].orders)
              nodes.push({
                id: `order_${o.id}`,
                label: o.label,
                hint: `−§${o.price}`,
                title: describeEffects(o.needs, undefined, undefined),
                icon: o.icon,
                locked: state.money < o.price ? 'Бракує грошей' : undefined,
                onSelect: () => order(orderActions(venueId, o, activeSim, activeHouse, state.sims)),
              });
          }
        } else if (contextMenu.onMeal && activeSim && liveFurn?.servedMeal && liveFurn.servedMeal.servingsLeft > 0) {
          // The food has its own menu: tapped on the dish, not on the table
          if (liveFurn.servedMeal.isBirthdayCake) {
            const curStage = getSimAgeGroup(activeSim);
            const nextSt = getNextAgeStage(curStage);
            info = liveFurn.servedMeal.candlesLit
              ? `Святковий торт · свічки горять`
              : `Святковий торт · ${liveFurn.servedMeal.servingsLeft} порц.`;
            infoColor = '#fcd34d';
            if (liveFurn.servedMeal.candlesLit) {
              nodes.push({
                id: 'blow_candles',
                label: 'Задути свічки',
                hint: nextSt ? `→ ${AGE_STAGE_META[nextSt].label}` : 'Ювілей',
                icon: '🎂',
                tone: 'skill',
                title: nextSt
                  ? `Святкувати день народження та перейти на етап «${AGE_STAGE_META[nextSt].label}»`
                  : 'Загадати бажання та задути свічки',
                onSelect: () => handleBlowCandlesOnTable(liveFurn.instanceId),
              });
            } else {
              nodes.push({
                id: 'relight_candles',
                label: 'Запалити свічки',
                hint: 'День народження',
                icon: '🎂',
                onSelect: () => handleRelightCandlesOnTable(liveFurn.instanceId),
              });
            }
          } else if (liveFurn.servedMeal.spoiled) {
            info = `Зіпсувалося: ${liveFurn.servedMeal.dishName}`;
            infoColor = '#a3b18a';
          }
          const small = getSimAgeGroup(activeSim) === 'toddler';
          if (!liveFurn.servedMeal.candlesLit || !liveFurn.servedMeal.isBirthdayCake)
            nodes.push(
              ...servedNodes(state, liveFurn, {
                eat: () => handleEatServedMeal(liveFurn.instanceId),
                call: (who) => handleCallToTable(liveFurn.instanceId, who),
                clear: () => handleClearServedMeal(liveFurn.instanceId),
              }).filter((n) => !small || n.id === 'eat_served')
            );
        } else if (
          contextMenu.kind === 'furniture' &&
          liveFurn &&
          liveItem &&
          activeSim &&
          getSimAgeGroup(activeSim) === 'toddler' &&
          !liveItem.isFridge &&
          !liveItem.isStove &&
          liveFurn.catalogId !== 'toddler_potty' &&
          !toddlerMay(activeSim, liveFurn.catalogId)
        ) {
          info = 'Малюкові ще зарано';
        } else if (contextMenu.kind === 'furniture' && liveFurn && liveItem && activeSim) {
          if (liveItem.isMailbox && due) nodes.push(payNode);
          if (liveFurn.catalogId === 'pet_bowl') {
            info = liveFurn.petFood ? `Порцій: ${liveFurn.petFood}` : 'Порожня';
            nodes.push({
              id: 'fill_bowl',
              label: 'Насипати корму',
              hint: `−§${PET_FOOD_PRICE}`,
              icon: '🥣',
              locked: liveFurn.petFood === BOWL_PORTIONS ? 'Повна' : state.money < PET_FOOD_PRICE ? 'Бракує грошей' : undefined,
              onSelect: () => {
                enqueueForSim(activeSim.id, [fillBowlAction(activeHouse, liveFurn, activeSim)]);
                setContextMenu(null);
              },
            });
          }
          const fid = liveFurn.instanceId;
          const skills = activeSim.skills;

          if (liveFurn.catalogId === 'memorial_urn' && liveFurn.memorialEpitaph) {
            info = liveFurn.memorialEpitaph;
            infoColor = '#cbd5e1';
          }

          if (liveFurn.catalogId === COUNTER_ID && !visiting && maySell(activeSim)) {
            if (state.business) info = `${BIZ_KINDS[state.business.kind].name} · ★ ${state.business.rating.toFixed(1).replace('.', ',')}`;
            nodes.push(...counterNodes(state, activeSim, { open: () => business.onOpen(activeSim.id), close: business.onClose, make: business.onMake, page: () => handleOpenDrawer('business') }));
          }
          if (liveFurn.catalogId === 'find_case' && !visiting)
            nodes.push({
              id: 'open_bag',
              label: 'Сумка й колекції',
              icon: '🔎',
              onSelect: () => {
                setContextMenu(null);
                handleOpenDrawer('bag');
              },
            });

          if (liveItem.isEasel) {
            const es = liveFurn.easelState;
            info = `Творчість р.${skills.creativity.level}`;
            if (!es) {
              const level = skills.creativity.level;
              const lockAt = (min: number) => (level < min ? `р. ${min}` : visiting ? 'У гостях' : undefined);
              // First the size, then the style; what it shows is up to the painter
              nodes.push(
                ...PAINTING_SIZES.map((size) => ({
                  id: `paint_${size.id}`,
                  label: size.label,
                  icon: '🎨',
                  locked: lockAt(size.minSkill),
                  children: PAINTING_TECHNIQUES.map((t) => {
                    const picture = { size: size.id, technique: t.id };
                    return {
                      id: t.id,
                      label: t.label,
                      hint: `≈ §${paintingEstimate(picture, level)}`,
                      title: formatGameMinutes(Math.round(paintingSteps(picture) * 12)),
                      locked: lockAt(t.minSkill),
                      onSelect: () => handleStartPainting(fid, picture),
                    };
                  }),
                }))
              );
            } else if (es.progress < 100) {
              info = `«${es.title}» · ${Math.round(es.progress)}%`;
              nodes.push({ id: 'paint_more', label: 'Малювати далі', hint: `${Math.round(es.progress)}%`, icon: '🎨', onSelect: () => handleStartPainting(fid, es) });
              nodes.push({ id: 'paint_clear', label: 'Зняти полотно', tone: 'danger', onSelect: () => handleClearEasel(fid) });
            } else {
              info = `Готово: «${es.title}» · ${getPaintingQualityLabel(es.quality)}`;
              infoColor = '#6ee7b7';
              if (!visiting) nodes.push({ id: 'paint_sell', label: 'Продати', hint: `+§${es.value}`, icon: '💰', tone: 'money', onSelect: () => handleSellPainting(fid) });
              if (!visiting) nodes.push({ id: 'paint_hang', label: 'На стіну', icon: '🖼️', onSelect: () => handleStartHanging({ easelId: fid }) });
            }
            const stored = visiting ? [] : sortPictures(state.house).stored;
            if (stored.length > 0)
              nodes.push({
                id: 'storeroom',
                label: 'Комора',
                hint: `${stored.length}`,
                icon: '📦',
                children: stored.map((p) => ({
                  id: p.id,
                  label: `«${p.art.title}»`,
                  title: pictureInfo(p.art),
                  children: [
                    { id: 'hang', label: 'На стіну', icon: '🖼️', onSelect: () => handleStartHanging({ pictureId: p.id }) },
                    { id: 'sell', label: 'Продати', hint: `+§${p.art.value}`, icon: '💰', tone: 'money', onSelect: () => handleSellPicture(p.id) },
                  ],
                })),
              });
            if (es && es.progress >= 100) nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
          } else if (liveItem.isGardenBed) {
            const gs = liveFurn.gardenState;
            info = `Садівництво р.${skills.gardening.level}`;
            if (!gs) {
              nodes.push({
                id: 'plant',
                label: 'Посадити…',
                icon: '🌱',
                children: GARDEN_CROPS.map((cr) => {
                  const est = calculateCropDetails(cr.id, skills.gardening.level);
                  return {
                    id: cr.id,
                    label: cr.plantLabel,
                    hint: `≈ §${est.value}`,
                    title: est.qualityLabel,
                    locked: skills.gardening.level < cr.minSkill ? `Садівництво ${cr.minSkill}` : visiting ? 'У гостях' : undefined,
                    onSelect: () => handlePlantGarden(fid, cr.id),
                  };
                }),
              });
            } else if (gs.progress < 100) {
              info = `${gs.cropName} · ${Math.round(gs.progress)}% · ${gs.watered ? 'полито' : 'треба полити'}`;
              infoColor = gs.watered ? '#bef264' : '#fcd34d';
              nodes.push({ id: 'tend', label: 'Полити', hint: '15 хв', icon: '💧', tone: 'skill', onSelect: () => handleTendGarden(fid) });
              nodes.push({ id: 'garden_clear', label: 'Очистити грядку', tone: 'danger', onSelect: () => handleClearGarden(fid) });
            } else {
              info = `Дозріло: ${gs.cropName} · ${getCropQualityLabel(gs.quality)}`;
              infoColor = '#bef264';
              const food = PRODUCE_MAP[gs.crop];
              if (!visiting && food)
                nodes.push({ id: 'harvest_keep', label: 'Для кухні', hint: `+${BASKET} ${food.icon}`, icon: '🧺', tone: 'skill', title: 'У сумку: страви з власних овочів дешевші й смачніші', onSelect: () => handleHarvestGarden(fid, true) });
              if (!visiting) nodes.push({ id: 'harvest', label: 'Зібрати й продати', hint: `+§${gs.value}`, icon: '💰', tone: 'money', onSelect: () => handleHarvestGarden(fid) });
            }
          } else if (liveItem.isComputer && !canCode(activeSim)) {
            info = 'Чат, ігри та знайомства. Код — зі старшої школи';
            nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
          } else if (liveItem.isComputer) {
            const cs = liveFurn.computerState;
            info = `Програмування р.${skills.programming.level}`;
            if (!cs) {
              nodes.push({
                id: 'project',
                label: 'Проєкт…',
                icon: '💻',
                tone: 'skill',
                children: PROGRAMMING_PROJECTS.map((proj) => {
                  const est = calculateComputerProjectDetails(proj.id, skills.programming.level);
                  return {
                    id: proj.id,
                    label: proj.label,
                    hint: `≈ §${est.value}`,
                    title: est.qualityLabel,
                    locked: skills.programming.level < proj.minSkill ? `Програмування ${proj.minSkill}` : visiting ? 'У гостях' : undefined,
                    onSelect: () => handleStartCodingProject(fid, proj.id),
                  };
                }),
              });
            } else if (cs.progress < 100) {
              info = `«${cs.title}» · ${Math.round(cs.progress)}% · ${getProjectQualityLabel(cs.quality)}`;
              nodes.push({ id: 'code_more', label: 'Програмувати далі', hint: `${Math.round(cs.progress)}%`, icon: '💻', tone: 'skill', onSelect: () => handleStartCodingProject(fid, cs.projectType) });
            } else {
              info = `Готово: «${cs.title}» · ${getProjectQualityLabel(cs.quality)}`;
              infoColor = '#7dd3fc';
              if (!visiting) nodes.push({ id: 'code_sell', label: 'Продати проєкт', hint: `+§${cs.value}`, icon: '💰', tone: 'money', onSelect: () => handleSellCodingProject(fid) });
            }
            nodes.push(...sortedInteractions(liveItem.interactions.filter((ia) => ia.id !== 'work')).map((ia) => furnNode(fid, ia)));
            if (cs && cs.progress < 100) nodes.push({ id: 'code_clear', label: 'Видалити проєкт', tone: 'danger', onSelect: () => handleClearCodingProject(fid) });
          } else if (liveItem.isFridge || liveItem.isStove) {
            if (getSimAgeGroup(activeSim) === 'toddler') {
              info = 'Малюк ще не готує: нагодує хтось старший';
              nodes.push({
                id: 'toddler_ask_food',
                label: askFood(activeSim),
                icon: '🥣',
                tone: 'skill',
                title: 'Дорослий підійде й погодує малюка',
                onSelect: () => handleBabyCare(activeSim.id, 'feed'),
              });
            } else {
              info = `Кулінарія р.${skills.cooking.level}`;
              const rest = !visiting && liveItem.isFridge ? leftoversNode(state, liveFurn, (m) => handleEatLeftover(fid, m)) : null;
              if (rest) nodes.push(rest);
              nodes.push(
                cookNode(state, activeSim, (rec) =>
                  handleCookAndEatRecipe(rec.id, {
                    preferredFridgeId: liveItem.isFridge ? fid : undefined,
                    preferredStoveId: liveItem.isStove ? fid : undefined,
                  })
                )
              );
              if (liveItem.isFridge) nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
            }
          } else if (liveFurn.catalogId === 'toddler_potty') {
            const activeSt = getSimAgeGroup(activeSim);
            const householdToddler =
              activeSt === 'toddler'
                ? activeSim
                : state.sims.find((s) => !s.isVisitor && getSimAgeGroup(s) === 'toddler');
            if (activeSt === 'toddler') {
              const pottyLvl = getToddlerSkillLevel(activeSim, 'potty');
              info = `Навичка «Горщик» р.${pottyLvl}/5`;
              infoColor = '#fbbf24';
              nodes.push({
                id: 'potty_solo',
                label: 'Сходити на горщик',
                hint: pottyLvl >= 2 ? `р.${pottyLvl}/5` : 'Потрібен р.2',
                icon: '🚽',
                tone: 'skill',
                locked: pottyLvl < 2 ? 'Горщик р.2' : undefined,
                onSelect: () => handleToddlerPractice(activeSim.id, 'potty', fid),
              });
              nodes.push({
                id: 'potty_ask_help',
                label: 'Попросити допомоги',
                icon: '🙋',
                tone: 'romantic',
                title: 'Дорослий допоможе з горщиком (+навичка «Горщик»)',
                onSelect: () => handleTeachToddler(activeSim.id, 'potty', fid),
              });
            } else if (householdToddler) {
              const tFirst = householdToddler.name.split(' ')[0];
              const pottyLvl = getToddlerSkillLevel(householdToddler, 'potty');
              info = `${tFirst}: горщик р.${pottyLvl}/5`;
              infoColor = '#fbbf24';
              nodes.push({
                id: 'potty_teach',
                label: 'Вчити на горщик',
                title: `Привчити до горщика — ${tFirst}`,
                hint: `р.${pottyLvl}/5`,
                icon: '🚽',
                tone: 'skill',
                onSelect: () => handleTeachToddler(householdToddler.id, 'potty', fid),
              });
            } else {
              info = 'Для малюків (етап «Малюк»)';
            }
          } else if (liveFurn.catalogId === 'toddler_blocks') {
            const activeSt = getSimAgeGroup(activeSim);
            const householdToddler =
              activeSt === 'toddler'
                ? activeSim
                : state.sims.find((s) => !s.isVisitor && getSimAgeGroup(s) === 'toddler');
            if (activeSt === 'toddler') {
              const thinkLvl = getToddlerSkillLevel(activeSim, 'thinking');
              const imagLvl = getToddlerSkillLevel(activeSim, 'imagination');
              info = `Мислення р.${thinkLvl} · Уява р.${imagLvl}`;
              infoColor = '#a78bfa';
              nodes.push(
                {
                  id: 'blocks_think',
                  label: 'Складати кубики',
                  hint: `Мислення р.${thinkLvl}/5`,
                  icon: '🧱',
                  tone: 'skill',
                  onSelect: () => handleToddlerPractice(activeSim.id, 'thinking', fid),
                },
                {
                  id: 'blocks_imagine',
                  label: 'Уявна гра',
                  hint: `Уява р.${imagLvl}/5`,
                  icon: '✨',
                  tone: 'romantic',
                  onSelect: () => handleToddlerPractice(activeSim.id, 'imagination', fid),
                }
              );
            } else if (householdToddler) {
              const tFirst = householdToddler.name.split(' ')[0];
              info = `Розвиток малюка: ${tFirst}`;
              infoColor = '#a78bfa';
              nodes.push(
                {
                  id: 'blocks_teach_think',
                  label: 'Кубики разом',
                  title: `Складати кубики з ${tFirst}`,
                  hint: `р.${getToddlerSkillLevel(householdToddler, 'thinking')}/5`,
                  icon: '🧱',
                  tone: 'skill',
                  onSelect: () => handleTeachToddler(householdToddler.id, 'thinking', fid),
                },
                {
                  id: 'blocks_teach_imag',
                  label: 'Казкова гра',
                  title: `Казкова гра з ${tFirst}`,
                  hint: `р.${getToddlerSkillLevel(householdToddler, 'imagination')}/5`,
                  icon: '✨',
                  tone: 'romantic',
                  onSelect: () => handleTeachToddler(householdToddler.id, 'imagination', fid),
                }
              );
            } else {
              nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
            }
          } else if (liveFurn.catalogId === 'baby_crib') {
            const activeSt = getSimAgeGroup(activeSim);
            const householdYoung = state.sims.find((s) => {
              if (s.isVisitor) return false;
              const st = getSimAgeGroup(s);
              return st === 'toddler' || ((st === 'infant' || st === 'newborn') && cotOf(state.house.furniture, state.sims, s)?.instanceId === liveFurn.instanceId);
            });
            if (activeSt === 'toddler') {
              nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
            } else if (householdYoung) {
              const yStage = getSimAgeGroup(householdYoung);
              const yFirst = householdYoung.name.split(' ')[0];
              info = `Ліжечко для ${yFirst}`;
              infoColor = '#93c5fd';
              if (yStage === 'toddler') {
                nodes.push({
                  id: 'crib_read_story',
                  label: 'Казка на ніч',
                  title: `Почитати казку на ніч — ${yFirst}`,
                  hint: `Уява р.${getToddlerSkillLevel(householdYoung, 'imagination')}/5`,
                  icon: '📖',
                  tone: 'skill',
                  onSelect: () => handleTeachToddler(householdYoung.id, 'imagination', fid),
                });
              } else {
                nodes.push(...babyCareNodes(householdYoung, activeSt === 'child'));
              }
            } else {
              info = 'Для немовлят і малюків';
            }
          } else {
            if (liveFurn.catalogId === 'fishing_spot') info = `Спіймано: ${activeSim.tally?.fish ?? 0} · клює ${bites(state) === 'good' ? 'чудово' : 'помірно'}`;
            if (liveFurn.catalogId === 'camp_fire') {
              const fish = fishToFry(state);
              nodes.push({
                id: 'fry_fish',
                label: 'Посмажити рибу',
                hint: fish ? `${fish.name} · 25 хв` : undefined,
                title: 'Рибу беруть із сумки',
                icon: '🐟',
                locked: fish ? undefined : 'Немає риби',
                onSelect: () => {
                  enqueueForSim(activeSim.id, [fryAction(liveFurn, activeSim, activeHouse)]);
                  setContextMenu(null);
                },
              });
            }
            nodes.push(...sortedInteractions(liveItem.interactions).map((ia) => furnNode(fid, ia)));
          }

          const learner = !visiting && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(activeSim));
          const studyNodes = (course: boolean): PieNode[] =>
            SKILL_KEYS.filter((k) => canLearn(activeSim, k) && skillLevel(activeSim, k) < MAX_SKILL).map((k) => {
              const price = coursePrice(skillLevel(activeSim, k));
              return {
                id: `study_${k}`,
                label: SKILL_META[k].label,
                hint: course ? `−§${price}` : `р. ${skillLevel(activeSim, k)}`,
                locked: course && state.money < price ? 'Бракує грошей' : undefined,
                onSelect: () => handleStudy(fid, k, course),
              };
            });
          if (learner && ['bookshelf_tall', 'wall_shelf_books'].includes(liveFurn.catalogId))
            nodes.push({ id: 'textbook', label: 'Підручник…', icon: '📘', tone: 'skill', children: studyNodes(false) });
          if (learner && liveItem.isComputer && canCode(activeSim))
            nodes.push({ id: 'course', label: 'Онлайн-курс…', icon: '🎓', tone: 'skill', children: studyNodes(true) });
          if (learner && ((liveItem.isComputer && canCode(activeSim)) || /^desk_(simple|double|corner|open|wide)$/.test(liveFurn.catalogId))) {
            const draft = activeSim.writing;
            const write = (kind: keyof typeof WRITING_MAP) => {
              soundEngine.playTap();
              enqueueForSim(activeSim.id, [writingAction(activeSim, activeHouse, liveFurn, kind)]);
              setContextMenu(null);
            };
            if (draft)
              nodes.push({
                id: 'write_more',
                label: 'Писати далі',
                title: `«${draft.title}»`,
                hint: `${Math.floor(draft.progress)}%`,
                icon: '✍️',
                tone: 'skill',
                onSelect: () => write(draft.kind),
              });
            nodes.push({
              id: 'write',
              label: draft ? 'Нове замість цього…' : 'Писати…',
              icon: draft ? '🗒️' : '✍️',
              tone: 'skill',
              children: WRITINGS.map((w) => ({
                id: `write_${w.id}`,
                label: w.label,
                icon: w.icon,
                hint: formatGameMinutes(writingMinutes(w.id, skillLevel(activeSim, 'writing'))),
                title: w.days ? `Гроші щоранку, ${w.days} дн.` : 'Гонорар одразу',
                locked: skillLevel(activeSim, 'writing') < w.minSkill ? `Письмо ${w.minSkill}` : undefined,
                onSelect: () => {
                  if (draft) setState((prev) => ({ ...prev, sims: prev.sims.map((s) => (s.id === activeSim.id ? { ...s, writing: undefined } : s)) }));
                  write(w.id);
                },
              })),
            });
          }
          const crafts = helper && !visiting ? craftsFor(liveFurn) : [];
          if (crafts.length)
            nodes.push({
              id: 'craft',
              label: 'Майструвати…',
              icon: '🛠️',
              tone: 'skill',
              children: crafts.map((kind) => {
                const def = CRAFTS[kind];
                const price = craftPrice(kind, liveFurn);
                return {
                  id: `craft_${kind}`,
                  label: def.label,
                  icon: def.icon,
                  hint: price ? `−§${price}` : `${def.minutes} хв`,
                  locked:
                    skillLevel(activeSim, 'handiness') < def.minSkill
                      ? `Майстерність ${def.minSkill}`
                      : state.money < price
                        ? 'Бракує грошей'
                        : undefined,
                  onSelect: () => {
                    soundEngine.playTap();
                    enqueueForSim(activeSim.id, [craftAction(kind, activeHouse, liveFurn, activeSim)]);
                    setContextMenu(null);
                  },
                };
              }),
            });

          // Lamps: switch by hand, or leave them automatic (on while an awake Sim is in the room)
          const isPool = POOL_LIGHT_IDS.has(liveFurn.catalogId);
          if ((SWITCHABLE_LIGHT_IDS.has(liveFurn.catalogId) || isPool) && !visiting) {
            const mode = liveFurn.lightMode ?? 'auto';
            const lightNodes: PieNode[] = [];
            if (mode !== 'on') lightNodes.push({ id: 'light_on', label: isPool ? 'Увімкнути світло' : 'Увімкнути', title: 'Світло горітиме, доки не вимкнете', icon: '💡', onSelect: () => handleSetLightMode(fid, 'on') });
            if (mode !== 'off') lightNodes.push({ id: 'light_off', label: isPool ? 'Вимкнути світло' : 'Вимкнути', title: 'Світло не вмикатиметься саме', icon: '🌑', onSelect: () => handleSetLightMode(fid, 'off') });
            if (mode !== 'auto') lightNodes.push({
              id: 'light_auto',
              label: isPool ? 'Світло автоматично' : 'Автоматично',
              title: isPool
                ? 'Вмикається ввечері, коли хтось плаває'
                : ALWAYS_ON_AT_NIGHT_IDS.has(liveFurn.catalogId)
                ? 'Горить уночі'
                : 'Вмикається ввечері, коли в кімнаті є хтось, хто не спить',
              icon: '🔄',
              onSelect: () => handleSetLightMode(fid, 'auto'),
            });
            nodes.unshift(...lightNodes);
          }

          if (FIRE_IDS.has(liveFurn.catalogId) && !visiting) {
            const lit = liveFurn.lightMode === 'on';
            nodes.unshift({
              id: lit ? 'fire_out' : 'fire_on',
              label: lit ? 'Загасити' : 'Розпалити',
              title: lit ? 'Вогонь згасне' : 'Вогонь горітиме, доки не загасите',
              icon: lit ? '🧯' : '🔥',
              onSelect: () => handleSetLightMode(fid, lit ? 'auto' : 'on'),
            });
          }

          // Double bed shortcut: «Зачати дитину» with an eligible household partner
          if ((liveFurn.catalogId === 'bed_double' || liveFurn.catalogId === 'bed_queen') && !visiting && !activeSim.isVisitor) {
            const tryBabyDef = SOCIAL_INTERACTIONS.find((ia) => ia.id === 'try_for_baby');
            const householdCount = state.sims.filter((s) => !s.isVisitor).length;
            if (tryBabyDef) {
              const eligiblePartner = state.sims.find((other) => {
                if (other.id === activeSim.id || other.isVisitor) return false;
                const pairRel = getRelationship(state.relationships, activeSim.id, other.id);
                return canTryForBaby(activeSim, other, pairRel, householdCount).allowed;
              });
              if (eligiblePartner) {
                nodes.push({
                  id: 'bed_try_for_baby',
                  label: `Зачати дитину (${eligiblePartner.name.split(' ')[0]})`,
                  hint: 'Сім’я',
                  icon: '👶',
                  tone: 'romantic',
                  title: 'Спробувати завести дитину разом',
                  onSelect: () => handleRunSocialInteraction(eligiblePartner.id, tryBabyDef),
                });
              }
            }
          }

          // Baby bassinet shortcut: age-gated care for household newborn/infant
          if (liveFurn.catalogId === 'baby_bassinet' && !visiting) {
            const householdBaby = state.sims.find(
              (s) =>
                !s.isVisitor &&
                (getSimAgeGroup(s) === 'newborn' || getSimAgeGroup(s) === 'infant') &&
                cotOf(state.house.furniture, state.sims, s)?.instanceId === liveFurn.instanceId
            );
            if (householdBaby) {
              const babyFirst = householdBaby.name.split(' ')[0];
              const actorSt = getSimAgeGroup(activeSim);
              info = `Малюк: ${babyFirst}`;
              infoColor = '#f9a8d4';
              nodes.unshift(...babyCareNodes(householdBaby, actorSt === 'child'));
            }
          }

          // From an empty desk straight to the computer on it; without a chair one has to stand
          const deskAt = carrierOf(activeHouse.furniture, liveFurn) ?? liveFurn;
          if (isOpenDesk(deskAt.catalogId)) {
            if (deskAt === liveFurn)
              for (const pc of ridersOf(activeHouse.furniture, liveFurn.instanceId).filter((f) => isComputer(f.catalogId)))
                nodes.unshift({
                  id: `at_${pc.instanceId}`,
                  label: pc.catalogId === 'decor_laptop' ? 'За ноутбук…' : 'За комп’ютер…',
                  icon: '💻',
                  tone: 'skill',
                  onSelect: () => handleFurnitureClick(pc.instanceId, contextMenu.screenX, contextMenu.screenY),
                });
            if (!chairsAt(activeHouse.furniture, deskAt.instanceId).length && (deskAt === liveFurn || liveItem.isComputer)) info = 'Присуньте стілець до столу, щоб сидіти';
          }

          // Homework and projects are done at a writing desk
          if (STUDY_DESK_IDS.includes(liveFurn.catalogId) && !visiting && activeSim && (!liveItem.isComputer || canCode(activeSim))) {
            const activeSt = getSimAgeGroup(activeSim);
            if (activeSt === 'child' || activeSt === 'teen') {
              nodes.unshift(...schoolworkNodes(activeSim, fid));
            } else if (
              ['school_desk', 'desk_double', 'desk_open', 'desk_wide'].includes(liveFurn.catalogId) &&
              (activeSt === 'young_adult' || activeSt === 'adult' || activeSt === 'elder')
            ) {
              const student = state.sims.find(
                (s) => !s.isVisitor && (getSimAgeGroup(s) === 'child' || getSimAgeGroup(s) === 'teen')
              );
              if (student) {
                const stFirst = student.name.split(' ')[0];
                nodes.unshift({
                  id: 'desk_help_hw',
                  label: 'Допомогти з уроками',
                  title: `Допомогти з уроками — ${stFirst}`,
                  hint: '+Успішність',
                  icon: '📚',
                  tone: 'skill',
                  onSelect: () => handleHelpWithHomework(student.id),
                });
              }
            }
          }

          if (WARDROBE_IDS.includes(liveFurn.catalogId) && !visiting && activeSim && !['newborn', 'infant'].includes(getSimAgeGroup(activeSim))) {
            nodes.push({
              id: 'dress',
              label: 'Перевдягнутися…',
              icon: '👕',
              children: [
                { id: 'dress_auto', label: 'За нагодою', title: 'Знову самі обирають одяг за нагодою', icon: '✨', onSelect: () => handleDress(fid, 'auto', 'за нагодою') },
                ...OUTFIT_SLOTS.map((o) => ({
                  id: `dress_${o.id}`,
                  label: o.label,
                  title: o.about,
                  icon: o.icon,
                  onSelect: () => handleDress(fid, o.id, o.label),
                })),
              ],
            });
          }

          if (MIRROR_ITEM_IDS.includes(liveFurn.catalogId) && !visiting) {
            nodes.push({
              id: 'change_look',
              label: liveFurn.catalogId === 'wardrobe_oak' ? 'Гардероб' : 'Змінити вигляд',
              icon: '👗',
              tone: 'romantic',
              onSelect: () => handleChangeLookAt(fid),
            });
          }
        }

        if (contextMenu.kind === 'self' && activeSim) {
          if (state.venue) {
            nodes.push({
              id: 'self_home',
              label: 'Піти додому',
              title: 'Додому повертається лише цей персонаж; усі разом — кнопка «Додому» вгорі',
              icon: '🏠',
              onSelect: () => {
                soundEngine.playTap();
                setContextMenu(null);
                setState((prev) => leaveVenue(prev, [activeSim.id]));
              },
            });
          }
          if (!visiting && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(activeSim))) {
            nodes.push({
              id: 'self_trip', label: 'Вийти в місто', icon: '🗺️',
              onSelect: () => {
                setContextMenu(null);
                setPhonePage('trip');
                setActiveDrawer('phone');
              },
            });
            if (snowLies(state)) nodes.push(snowmanNode(activeSim));
          }
          const selfStage = getSimAgeGroup(activeSim);
          if (!['newborn', 'infant', 'toddler'].includes(selfStage)) {
            const need = comfortNeed(activeSim);
            const relief = need && comfortAction(activeHouse, activeSim);
            if (need && relief) nodes.unshift({ id: 'self_comfort', label: need.label, icon: need.icon, hint: '15 хв', onSelect: () => (setContextMenu(null), enqueueForSim(activeSim.id, [relief])) });
            if (puddlesLeft(state) > 0.3 && !activeSim.ill) {
              const jump = puddleAction(state, activeSim);
              if (jump) nodes.push({ id: 'self_puddle', label: 'По калюжах!', icon: '💧', hint: '20 хв', onSelect: () => (setContextMenu(null), enqueueForSim(activeSim.id, [jump])) });
            }
          }
          if (selfStage === 'newborn' || selfStage === 'infant') {
            info =
              selfStage === 'infant'
                ? `Етапи розвитку: ${(activeSim.infantMilestones ?? []).length}/4`
                : 'Малюк потребує турботи дорослих';
            infoColor = '#f9a8d4';
          } else if (selfStage === 'toddler') {
            info = `${LEVEL_NOW.walking[getToddlerSkillLevel(activeSim, 'walking') - 1]} · ${LEVEL_NOW.talking[getToddlerSkillLevel(activeSim, 'talking') - 1]}`;
            infoColor = '#34d399';
            nodes.push(
              {
                id: 'self_toddler_walk',
                label: 'Тренуватися ходити',
                hint: `р.${getToddlerSkillLevel(activeSim, 'walking')}/5`,
                icon: '👣',
                tone: 'skill',
                locked: getToddlerSkillLevel(activeSim, 'walking') < 2 ? 'Спершу з дорослим' : undefined,
                onSelect: () => handleToddlerPractice(activeSim.id, 'walking'),
              },
              {
                id: 'self_toddler_talk',
                label: getToddlerSkillLevel(activeSim, 'talking') < 2 ? 'Лепетати' : 'Повторювати слова',
                hint: `р.${getToddlerSkillLevel(activeSim, 'talking')}/5`,
                icon: '🗣️',
                tone: 'skill',
                onSelect: () => handleToddlerPractice(activeSim.id, 'talking'),
              },
              {
                id: 'self_toddler_imag',
                label: 'Фантазувати',
                hint: `р.${getToddlerSkillLevel(activeSim, 'imagination')}/5`,
                icon: '✨',
                tone: 'romantic',
                onSelect: () => handleToddlerPractice(activeSim.id, 'imagination'),
              }
            );
          } else {
            const isNight = state.timeOfDay >= 19 || state.timeOfDay < 6;
            info =
              selfStage === 'child'
                ? `Молодша школа · Оцінка ${ensureSchoolProgress(activeSim).grade}`
                : selfStage === 'teen'
                ? `Старша школа · Оцінка ${ensureSchoolProgress(activeSim).grade}`
                : 'Дії для себе';

            if ((selfStage === 'child' || selfStage === 'teen') && !activeSim.isVisitor) {
              const sched = selfStage === 'teen' ? SCHOOL_SCHEDULES.teen : SCHOOL_SCHEDULES.child;
              nodes.push(
                {
                  id: 'self_go_school',
                  label: 'Піти до школи',
                  hint: sched.scheduleLabel,
                  icon: '🎒',
                  tone: 'skill',
                  onSelect: () => handleGoToSchool(activeSim.id),
                },
                ...schoolworkNodes(activeSim)
              );
              if (selfStage === 'teen') {
                if (!visiting) nodes.push(...teenNodes(state, activeSim, teenActions));
                const ptJob = getPartTimeJobDef(activeSim.partTimeJobId);
                nodes.push({
                  id: 'self_part_time',
                  label: ptJob ? `Підробіток: ${ptJob.name}` : 'Обрати підробіток',
                  hint: ptJob ? ptJob.shiftLabel : '15:00–19:00',
                  icon: '💼',
                  tone: 'money',
                  onSelect: () => handleGoToPartTimeJob(activeSim.id),
                });
              }
            }

            const care = visiting ? null : healthNode(state, activeSim, activeSim, healthActions);
            if (care) nodes.unshift(care);
            nodes.unshift(
              ...moodActsFor(activeSim, moodNow(activeSim)).map((act) => ({
                id: act.id,
                label: act.label,
                icon: act.icon,
                hint: formatGameMinutes(act.minutes),
                title: act.hint,
                tone: 'romantic' as PieTone,
                onSelect: () => {
                  soundEngine.playTap();
                  enqueueForSim(activeSim.id, [moodAction(act, activeSim)], act.label);
                  setContextMenu(null);
                },
              }))
            );
            nodes.push(
              ...SELF_INTERACTIONS.map((def) => ({
                id: def.id,
                label: isNight && def.nightLabel ? def.nightLabel : def.label,
                hint: formatGameMinutes(
                  applyTimeRules(
                    { id: `${def.id}_0`, label: def.label, targetX: 0, targetZ: 0, durationSec: def.durationSec, elapsedSec: 0, needEffects: def.needEffects, animation: def.animation } as SimAction,
                    activeHouse
                  ).durationSec
                ),
                title: def.hint,
                tone: (def.skillGain ? 'skill' : 'default') as PieTone,
                onSelect: () => handleRunSelfInteraction(def),
              }))
            );
          }
          if (!activeSim.isVisitor) {
            nodes.push({
              id: 'cas',
              label: 'Змінити вигляд',
              icon: '👗',
              tone: 'romantic',
              onSelect: () => {
                soundEngine.playTap();
                setContextMenu(null);
                setActiveDrawer('cas');
              },
            });
          }
        }

        const pupil = contextMenu.kind === 'notebook' ? liveNotebookOwner : undefined;
        if (pupil && activeSim) {
          const sc = ensureSchoolProgress(pupil);
          const grown = ['young_adult', 'adult', 'elder'].includes(getSimAgeGroup(activeSim));
          info = sc.homeworkReady ? 'Уроки зроблено' : 'Уроки ще не зроблено';
          nodes.push(...schoolworkNodes(pupil));
          if (grown && !sc.homeworkReady)
            nodes.push({ id: 'note_help', label: 'Допомогти з уроками', icon: '📚', tone: 'skill', onSelect: () => handleHelpWithHomework(pupil.id) });
        }
        const picture = contextMenu.kind === 'picture' ? state.house.pictures?.find((p) => p.id === contextMenu.pictureId) : undefined;
        if (picture) {
          const from = { pictureId: picture.id };
          info = pictureInfo(picture.art);
          if (picture.art.quality === 'masterpiece') infoColor = '#fcd34d';
          if (activeSim && !['newborn', 'infant'].includes(getSimAgeGroup(activeSim)))
            nodes.push({ id: 'pic_admire', label: 'Милуватися', icon: '😍', onSelect: () => handleAdmire(picture.id) });
          nodes.push({ id: 'pic_move', label: 'Перевісити', icon: '🖼️', onSelect: () => handleStartHanging(from) });
          nodes.push({ id: 'pic_store', label: 'У комору', icon: '📦', onSelect: () => handleStorePicture(from) });
          nodes.push({ id: 'pic_sell', label: 'Продати', hint: `+§${picture.art.value}`, icon: '💰', tone: 'money', onSelect: () => handleSellPicture(picture.id) });
        }

        if (contextMenu.kind === 'snow' && contextMenu.spot && activeSim) {
          const at = contextMenu.spot;
          const man = snowmanAt(state, at);
          if (man)
            nodes.push(
              { id: 'snow_look', label: 'Милуватися', icon: '😊', hint: '10 хв', onSelect: () => runSnow((g) => watchSnowman(g, activeSim.id, man), 'Не підійти', 'Навколо сніговика немає вільного місця') },
              { id: 'snow_remove', label: 'Розібрати', icon: '🧹', tone: 'build', onSelect: () => runSnow((g) => removeSnowman(g, man.id), '', '') }
            );
          else {
            nodes.push({ id: 'snow_walk', label: 'Іти сюди', icon: '👣', onSelect: () => { setContextMenu(null); enqueueForSim(activeSim.id, [{ id: `walk_${Date.now()}`, label: 'Підійти сюди', targetX: at.x, targetZ: at.z, durationSec: 0.25, elapsedSec: 0, needEffects: {}, animation: 'idle', isWalkOnly: true }], 'Підійти сюди'); } });
            nodes.push(snowmanNode(activeSim, at));
            nodes.push({ id: 'snow_angel', label: 'Сніговий ангел', icon: '👼', hint: '15 хв', locked: snowLock(activeSim) ?? undefined, onSelect: () => runSnow((g) => startAngel(g, activeSim.id, at), 'Немає де лягти', 'Потрібно дві вільні клітинки снігу') });
            const mates = snowMates(state, activeSim);
            nodes.push({
              id: 'snow_fight',
              label: 'Грати в сніжки…',
              icon: '❄️',
              locked: snowLock(activeSim) ?? (state.timeOfDay < 8 || state.timeOfDay >= 21 ? 'З 8 до 21' : !yardGame(state) ? 'Не в дощ' : mates.length ? undefined : 'Немає з ким'),
              children: mates.map(({ sim, lock }) => ({
                id: sim.id,
                label: sim.name.split(' ')[0],
                hint: '30 хв',
                locked: lock ?? undefined,
                onSelect: () => runSnow((g) => startGame(g, 'snowball', activeSim.id, sim.id, false, at), 'Немає де розвернутися', 'Потрібно більше вільного снігу'),
              })),
            });
          }
        }

        const passer = contextMenu.kind === 'passer' ? passers.find((p) => p.id === contextMenu.passerId) : undefined;
        if (passer) {
          nodes.push({ id: 'wave', label: 'Помахати', icon: '👋', onSelect: () => handleWave(passer.name, contextMenu.passerZ ?? 0) });
          const neighbour = state.friends.find((f) => f.id === passer.id);
          if (neighbour) nodes.push({ id: 'invite', label: 'Запросити', icon: '🏠', onSelect: () => { setContextMenu(null); handleInviteFriend(neighbour); } });
          else {
            const adult = activeSim && !['toddler', 'child'].includes(getSimAgeGroup(activeSim));
            nodes.push({
              id: 'meet',
              label: 'Познайомитися',
              icon: '🙂',
              title: 'Перехожий зайде у двір приблизно на півтори години',
              locked: adult ? (passerProblem(state, passer.id) ?? undefined) : 'Лише дорослі й підлітки',
              onSelect: () => handleInvitePasser(passer.id, passer.name),
            });
          }
          info = neighbour ? 'Сусід' : 'Перехожий';
        }
        const livePet = contextMenu.kind === 'pet' ? state.pets?.find((p) => p.id === contextMenu.petId) : undefined;
        if (livePet && activeSim) {
          const stage = getSimAgeGroup(activeSim);
          info = petMood(livePet);
          infoColor = livePet.needs.food < 25 ? '#fda4af' : '#fcd34d';
          const care = (id: PetCare, label: string, icon: string, hint?: string, locked?: string) =>
            nodes.push({ id: `pet_${id}`, label, icon, hint, locked, onSelect: () => handlePetCare(livePet.id, id) });
          if (!['newborn', 'infant'].includes(stage)) {
            care('stroke', 'Погладити', '🤍');
            if (stage !== 'toddler') {
              care('play', 'Погратися', livePet.kind === 'cat' ? '🧶' : '🎾');
              care('feed', 'Нагодувати', '🍖', `−§${PET_FOOD_PRICE}`, state.money < PET_FOOD_PRICE ? 'Бракує грошей' : undefined);
              if (livePet.tricks < 3) care('train', 'Вчити трюк', '🎓', `${Math.floor(livePet.tricks)}/3`);
              if (livePet.tricks >= 1) care('show', 'Показати трюк', '🎪');
              if (livePet.kind === 'dog' && stage !== 'child') care('walk', 'Погуляти', '🦮', '50 хв');
            }
          }
        }

        if (contextMenu.kind === 'sim' && liveTargetSim && liveTargetSim.venueRole !== 'staff' && liveRel && liveRelStatus && activeSim) {
          const activeStage = getSimAgeGroup(activeSim);
          const targetStage = getSimAgeGroup(liveTargetSim);
          const isTargetNewborn = targetStage === 'newborn';
          const isTargetInfant = targetStage === 'infant';
          const isTargetToddler = targetStage === 'toddler';
          const dirRole =
            getDirectionalFamilyLabel(activeSim, liveTargetSim, liveRel) ??
            getFamilyRoleLabel(liveRel.familyRole);
          const canRomancePair = canSimsRomance(activeSim, liveTargetSim, liveRel);

          info = [
            liveRelStatus.label + (dirRole ? ` · ${dirRole}` : ''),
            `Дружба ${Math.round(liveRel.friendship)}`,
            canRomancePair ? `♥ ${Math.round(liveRel.romance)}` : '',
            knowsCompatibility(liveRel) ? COMPAT[getCompatibility(activeSim, liveTargetSim).tier].uk : 'Сумісність: ?',
          ]
            .filter(Boolean)
            .join(' · ');
          infoColor = liveRelStatus.color;

          if (isTargetNewborn || isTargetInfant) {
            nodes.push(...babyCareNodes(liveTargetSim, activeStage === 'child'));
          } else if (isTargetToddler) {
            const walkLvl = getToddlerSkillLevel(liveTargetSim, 'walking');
            const talkLvl = getToddlerSkillLevel(liveTargetSim, 'talking');
            const pottyLvl = getToddlerSkillLevel(liveTargetSim, 'potty');
            const imagLvl = getToddlerSkillLevel(liveTargetSim, 'imagination');
            info = `${LEVEL_NOW.walking[walkLvl - 1]} · ${LEVEL_NOW.talking[talkLvl - 1]}`;
            nodes.push(
              toddlerTalkNode(activeSim, liveTargetSim, activeSim),
              {
                id: 'teach_walk',
                label: 'Вчити ходити',
                hint: `р.${walkLvl}/5`,
                icon: '👣',
                tone: 'skill',
                onSelect: () => handleTeachToddler(liveTargetSim.id, 'walking'),
              },
              {
                id: 'teach_talk',
                label: 'Вчити говорити',
                hint: `р.${talkLvl}/5`,
                icon: '🗣️',
                tone: 'skill',
                onSelect: () => handleTeachToddler(liveTargetSim.id, 'talking'),
              },
              {
                id: 'teach_potty',
                label: 'Привчити до горщика',
                hint: `р.${pottyLvl}/5`,
                icon: '🚽',
                tone: 'skill',
                onSelect: () => handleTeachToddler(liveTargetSim.id, 'potty'),
              },
              {
                id: 'teach_story',
                label: 'Почитати казку',
                hint: `р.${imagLvl}/5`,
                icon: '📖',
                tone: 'romantic',
                onSelect: () => handleTeachToddler(liveTargetSim.id, 'imagination'),
              },
              {
                id: 'toddler_feed',
                label: 'Погодувати малюка',
                icon: '🥣',
                onSelect: () => handleBabyCare(liveTargetSim.id, 'feed'),
              },
              {
                id: 'toddler_diaper',
                label: 'Змінити підгузок',
                icon: '🧷',
                onSelect: () => handleBabyCare(liveTargetSim.id, 'diaper'),
              }
            );
          } else if (!AGE_STAGE_META[activeStage].canWalkFreely) {
            // Active Sim is a newborn or infant tapping an older Sim: invite that Sim to care/comfort them!
            if (targetStage === 'child') {
              nodes.push(
                {
                  id: 'baby_ask_child_rock',
                  label: 'Поколисати в ліжечку',
                  icon: '🛏️',
                  onSelect: () => handleBabyCare(activeSim.id, 'crib_rock', liveTargetSim.id),
                },
                {
                  id: 'baby_ask_child_smile',
                  label: 'Посміхнутися мені',
                  icon: '😊',
                  tone: 'romantic',
                  onSelect: () => handleBabyCare(activeSim.id, 'smile', liveTargetSim.id),
                },
                {
                  id: 'baby_ask_child_coo',
                  label: 'Поговорити зі мною',
                  icon: '💬',
                  onSelect: () => handleBabyCare(activeSim.id, 'coo', liveTargetSim.id),
                }
              );
            } else if (canPickUpBaby(liveTargetSim)) {
              nodes.push(
                {
                  id: 'baby_ask_feed',
                  label: 'Попросити пляшечку',
                  icon: '🍼',
                  tone: 'skill',
                  onSelect: () => handleBabyCare(activeSim.id, 'feed', liveTargetSim.id),
                },
                {
                  id: 'baby_ask_rock',
                  label: 'На ручки!',
                  icon: '🤱',
                  tone: 'romantic',
                  onSelect: () => handleBabyCare(activeSim.id, 'rock', liveTargetSim.id),
                },
                {
                  id: 'baby_ask_diaper',
                  label: 'Змінити підгузок',
                  icon: '🧷',
                  onSelect: () => handleBabyCare(activeSim.id, 'diaper', liveTargetSim.id),
                }
              );
            } else {
              info = 'Малюк ще замалий для самостійного спілкування';
            }
          } else if (activeStage === 'toddler') {
            const talk = getToddlerSkillLevel(activeSim, 'talking');
            const grown = canPickUpBaby(liveTargetSim);
            info = `${LEVEL_NOW.walking[getToddlerSkillLevel(activeSim, 'walking') - 1]} · ${LEVEL_NOW.talking[talk - 1]}`;
            if (grown)
              nodes.push(
                toddlerTalkNode(liveTargetSim, activeSim, activeSim),
                { id: 'toddler_ask_feed', label: askFood(activeSim), icon: '🥣', onSelect: () => handleBabyCare(activeSim.id, 'feed', liveTargetSim.id) },
                { id: 'toddler_ask_hug', label: talk >= 2 ? '«На ручки!»' : 'Тягнути рученята', icon: '🤗', onSelect: () => handleBabyCare(activeSim.id, 'coo', liveTargetSim.id) },
                {
                  id: 'toddler_ask_walk',
                  label: 'Вчитися ходити разом',
                  hint: `р.${getToddlerSkillLevel(activeSim, 'walking')}/5`,
                  icon: '👣',
                  tone: 'skill',
                  onSelect: () => handleTeachToddler(activeSim.id, 'walking', undefined, liveTargetSim.id),
                },
                {
                  id: 'toddler_ask_talk',
                  label: 'Вчитися говорити разом',
                  hint: `р.${talk}/5`,
                  icon: '🗣️',
                  tone: 'skill',
                  onSelect: () => handleTeachToddler(activeSim.id, 'talking', undefined, liveTargetSim.id),
                },
                {
                  id: 'toddler_ask_potty',
                  label: talk >= 2 ? 'Попросити на горщик' : 'Показати на горщик',
                  icon: '🚽',
                  onSelect: () => handleTeachToddler(activeSim.id, 'potty', undefined, liveTargetSim.id),
                }
              );
          } else {
            const householdCount = state.sims.filter((s) => !s.isVisitor).length;
            if (!visiting && !liveTargetSim.isVisitor && !activeSim.isVisitor) {
              const lesson = (mentor: SimCharacter, pupil: SimCharacter, id: string, label: string, icon: string) => {
                const list = teachable(mentor, pupil);
                if (!list.length) return;
                nodes.push({
                  id,
                  label,
                  icon,
                  tone: 'skill',
                  locked: canStopFor(liveTargetSim) ? undefined : 'Зайнято',
                  children: list.map((k) => ({
                    id: `${id}_${k}`,
                    label: SKILL_META[k].label,
                    hint: `${skillLevel(mentor, k)} і ${skillLevel(pupil, k)}`,
                    title: 'Рівень учителя й учня',
                    onSelect: () => handleLesson(mentor.id, pupil.id, k),
                  })),
                });
              };
              lesson(activeSim, liveTargetSim, 'teach_skill', 'Навчити…', '🧑‍🏫');
              lesson(liveTargetSim, activeSim, 'learn_skill', 'Повчитися…', '🎓');
            }
            if (
              (activeStage === 'young_adult' || activeStage === 'adult' || activeStage === 'elder') &&
              (targetStage === 'child' || targetStage === 'teen') &&
              !liveTargetSim.isVisitor
            ) {
              const tSchool = ensureSchoolProgress(liveTargetSim);
              const hwDone = Boolean(tSchool.homeworkReady);
              nodes.push({
                id: 'quick_help_homework',
                label: hwDone ? 'Перевірити домашнє завдання' : 'Допомогти з уроками',
                hint: hwDone ? 'ДЗ ✓' : `Оцінка ${tSchool.grade}`,
                icon: '📚',
                tone: 'skill',
                title: 'Допомагає виконати ДЗ швидше й покращити оцінки',
                onSelect: () => handleHelpWithHomework(liveTargetSim.id),
              });
            }

            if (!visiting && !activeSim.isVisitor && !liveTargetSim.isVisitor) nodes.push(...teenFamilyNodes(state, activeSim, liveTargetSim, teenActions));

            const feelBellyDef = SOCIAL_INTERACTIONS.find((ia) => ia.id === 'feel_belly');
            if (liveTargetSim.pregnancy && feelBellyDef) {
              nodes.push({
                id: 'quick_feel_belly',
                label: 'Погладити животик',
                hint: 'Малюк',
                icon: '🤰',
                tone: 'romantic',
                title: 'Поговорити з малюком у животику · +Дружба',
                onSelect: () => handleRunSocialInteraction(liveTargetSim.id, feelBellyDef),
              });
            }

            // Topics: what they share works best, what the other cannot stand spoils it
            const known = knowsCompatibility(liveRel);
            const theirs = getPersonality(liveTargetSim);
            const compat = getCompatibility(activeSim, liveTargetSim);
            nodes.push({
              id: 'topics',
              label: 'Поговорити про…',
              icon: '💬',
              children: (Object.keys(TOPICS) as TopicId[]).map((topic) => ({
                id: `topic_${topic}`,
                label: TOPICS[topic].uk,
                icon: TOPICS[topic].icon,
                hint: !known ? undefined : compat.shared.includes(topic) ? 'спільне' : theirs.dislikes === topic ? 'не любить' : theirs.likes.includes(topic) ? 'любить' : undefined,
                onSelect: () =>
                  handleRunSocialInteraction(liveTargetSim.id, {
                    id: `topic_${topic}`,
                    label: `Поговорити: ${TOPICS[topic].uk.toLowerCase()}`,
                    tone: 'friendly',
                    durationSec: 4.5,
                    friendshipDelta: 11,
                    romanceDelta: 0,
                    needEffects: { social: 32, fun: 14 },
                    charismaXp: 22,
                    animation: 'talk',
                    topic,
                  }),
              })),
            });

            for (const cat of SOCIAL_CATEGORIES) {
              if (cat.id === 'romantic' && !canRomancePair) continue;
              const catItems = SOCIAL_INTERACTIONS.filter((ia) => {
                if (ia.tone !== cat.id) return false;
                if (ia.isBellyTalk && !liveTargetSim.pregnancy) return false;
                if (!wouldSay(activeSim, moodNow(activeSim), ia)) return false;
                return true;
              });
              if (catItems.length === 0) continue;

              nodes.push({
                id: `tone_${cat.id}`,
                label: `${cat.label}…`,
                icon: cat.icon,
                tone: cat.tone,
                children: catItems
                  .map((ia) => {
                    let locked = moodLock(moodNow(activeSim), ia) ?? socialLock(ia, activeSim, liveTargetSim, liveRel, state.day, state.money) ?? undefined;
                    if (!locked && ia.triggersPregnancy) {
                      const check = canTryForBaby(activeSim, liveTargetSim, liveRel, householdCount);
                      if (!check.allowed) locked = check.reason;
                    }
                    return {
                      id: ia.id,
                      label: ia.label,
                      icon: ia.triggersPregnancy ? '👶' : ia.isBellyTalk ? '🤰' : ia.needsTrait ? TRAITS[ia.needsTrait].icon : ia.needsMood ? '✨' : undefined,
                      tone: cat.tone,
                      title: ia.cost ? `§${ia.cost}` : undefined,
                      locked,
                      onSelect: () => handleRunSocialInteraction(liveTargetSim.id, ia),
                    };
                  })
                  .sort((a, b) => Number(!!a.locked) - Number(!!b.locked) || Number(!!b.icon) - Number(!!a.icon)),
              });
            }
          }

          if (state.venue && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(activeSim))) {
            const venueId = state.venue.id;
            nodes.push({
              id: 'treat',
              label: venueId === 'cafe' ? 'Пригостити кавою' : 'Пригостити морозивом',
              hint: `−§${TREAT_PRICE[venueId]}`,
              icon: venueId === 'cafe' ? '☕' : '🍦',
              locked: state.money < TREAT_PRICE[venueId] ? 'Бракує грошей' : undefined,
              onSelect: () => {
                enqueueForSim(activeSim.id, [treatAction(liveTargetSim, venueId)]);
                setContextMenu(null);
              },
            });
          }

          if (isGuest(liveTargetSim) && !liveTargetSim.venueRole) {
            nodes.push({
              id: 'ask_leave',
              label: 'Попросити піти додому',
              icon: '👋',
              onSelect: () => handleAskToLeave(liveTargetSim.id),
            });
          }

          if (!liveTargetSim.isVisitor) {
            nodes.push({
              id: 'switch_sim',
              label: 'Керувати',
              icon: '🎮',
              tone: 'build',
              title: 'Переключитися на цього персонажа',
              onSelect: () => {
                setState((p) => ({ ...p, selectedSimId: liveTargetSim.id }));
                setContextMenu(null);
              },
            });
          }
        }

        if (contextMenu.kind === 'sim' && liveTargetSim && activeSim && !visiting && liveTargetSim.id !== activeSim.id) {
          const care = healthNode(state, activeSim, liveTargetSim, healthActions);
          if (care) nodes.unshift(care);
        }
        const yard = yardGame(state);
        const kinder = (s: SimCharacter) => !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
        if (yard && contextMenu.kind === 'sim' && liveTargetSim && activeSim && liveTargetSim.id !== activeSim.id && kinder(activeSim) && kinder(liveTargetSim) && !liveTargetSim.venueRole) {
          const fun = nodes.find((n) => n.id === 'tone_funny');
          // First among the jolly things
          (fun?.children ?? nodes).unshift({
            id: 'yard_game',
            label: YARD_GAMES[yard].label,
            icon: YARD_GAMES[yard].icon,
            hint: '30 хв',
            locked: gameLock(activeSim, liveTargetSim) ?? undefined,
            onSelect: () => {
              setContextMenu(null);
              const next = startGame(stateRef.current, yard, activeSim.id, liveTargetSim.id);
              if (!next) return pushToast('Немає де розвернутися', 'Потрібно більше вільної трави', 'warning');
              soundEngine.playTap();
              sceneSound.answer(activeSim.id);
              setState((prev) => startGame(prev, yard, activeSim.id, liveTargetSim.id) ?? prev);
            },
          });
        }
        if (contextMenu.kind === 'sim' && liveTargetSim && activeSim && liveTargetSim.id !== activeSim.id && mayCollect(activeSim) && mayCollect(liveTargetSim) && !liveTargetSim.venueRole) {
          const things = bagItems(state);
          if (things.length)
            nodes.push({
              id: 'give_find',
              label: 'Подарувати знахідку…',
              icon: '🎁',
              locked: giveLock(state, activeSim, liveTargetSim) ?? undefined,
              children: things.map((d) => ({
                id: d.id,
                label: d.name,
                hint: inBag(state, d.id) > 1 ? `×${inBag(state, d.id)}` : undefined,
                onSelect: () => {
                  soundEngine.playTap();
                  enqueueForSim(activeSim.id, [giveAction(d.id, liveTargetSim, activeHouse, activeSim)]);
                  setContextMenu(null);
                },
              })),
            });
        }

        return (
          <PieMenu
            key={`${contextMenu.kind}-${contextMenu.furnitureId ?? contextMenu.pictureId ?? contextMenu.targetSimId ?? contextMenu.petId ?? ''}-${contextMenu.screenX}-${contextMenu.screenY}`}
            x={contextMenu.screenX}
            y={contextMenu.screenY}
            title={
              liveFurn?.catalogId === 'memorial_urn' && liveFurn.memorialSimName
                ? `Пам’ять: ${liveFurn.memorialSimName}`
                : contextMenu.title
            }
            info={info}
            infoColor={infoColor}
            nodes={nodes}
            onClose={closeContextMenu}
          />
        );
      })()}

      {hanging && hangingArt && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100vw-16px)] flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-2xl bg-[#101b1a]/95 border border-white/15 shadow-2xl text-white ${mode === 'build' ? 'top-20' : 'bottom-[126px] md:bottom-24'}`}
        >
          <span role="status" className="basis-full sm:basis-auto text-center text-[13px] font-bold px-1">
            {freeFaces(state.house, 'pictureId' in hanging ? hanging.pictureId : undefined).length > 0
              ? 'Торкніться зеленого місця'
              : 'Немає вільного місця на стінах'}
          </span>
          {'easelId' in hanging && (
            <button type="button" onClick={() => handleStorePicture(hanging)} className="h-10 px-3 rounded-xl bg-white/12 text-[13px] font-bold cursor-pointer">
              У комору
            </button>
          )}
          <button type="button" onClick={() => setHanging(null)} className="h-10 px-3 rounded-xl bg-white/12 text-[13px] font-bold cursor-pointer">
            Скасувати
          </button>
        </div>
      )}

      {/* Compact toasts + notification board */}
      {!notifOpen && <ToastStack toasts={toasts} beside={hasUpper(activeHouse)} />}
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

      {guide !== null && !state.visitingFriendId && activeSim && <FirstSteps step={guide} state={state} mode={mode} drawer={activeDrawer} order={orderRef.current} />}

      {/* Offline Status Banner */}
      <OfflineBanner />

      {/* Live mode: Sims-style HUD. Build mode: catalog build panel. */}
      {mode === 'live' && !activeSim && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-4 z-20 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#101b1a]/95 border border-white/14 shadow-2xl text-slate-100 pointer-events-auto">
          <span className="text-xs text-slate-200">Оселя чекає на нове покоління</span>
          <button
            type="button"
            onClick={() => handleOpenDrawer('cas')}
            className="min-h-[36px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            Оселити мешканця
          </button>
        </div>
      )}
      {mode === 'live' ? (
        <LiveHud
          state={state}
          clock={formatClock(state.timeOfDay)}
          onTogglePause={() => {
            soundEngine.playTap();
            setState((p) => ({ ...p, speed: p.speed === 0 ? 1 : 0 }));
          }}
          onSetSpeed={(n) => {
            soundEngine.playTap();
            setState((p) => ({ ...p, speed: n }));
          }}
          onSelectSim={handleSelectSim}
          onOpenDrawer={handleOpenDrawer}
          onHolidays={() => {
            soundEngine.playTap();
            setPhonePage('holidays');
            setActiveDrawer('phone');
          }}
          pageOpen={Boolean(activeDrawer)}
          onGoToWork={handleGoToWork}
          onDayOff={handleDayOff}
          onDropWish={(simId, wishId) => {
            soundEngine.playTap();
            setState((prev) => dropWish(prev, simId, wishId));
          }}
          onBuyReward={(simId, rewardId) => {
            soundEngine.playCelebrate();
            setState((prev) => buyReward(prev, simId, rewardId));
          }}
          onEndLeave={handleEndLeave}
          onToggleDaycare={handleToggleDaycare}
          onToggleNanny={handleToggleNanny}
          onOpenContact={(id) => {
            soundEngine.playTap();
            setContactId(id);
          }}
          onGoToSchool={handleGoToSchool}
          onDoHomework={(id) => handleDoHomework(id)}
          onGoToPartTimeJob={handleGoToPartTimeJob}
          onCelebrateBirthday={handleCelebrateBirthday}
          onDeliverBaby={handleDeliverBaby}
          onTap={() => soundEngine.playTap()}
        />
      ) : (
      <BuildPanel
        state={state}
        level={level}
        onLevel={handleLevel}
        onAddFloor={handleAddFloor}
        onRemoveFloor={handleRemoveFloor}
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
        onChangeRoofStyle={handleChangeRoofStyle}
        onChangeRoofColor={handleChangeRoofColor}
        onAutoFitRoof={handleAutoFitRoof}
        onShowRoofView={() => setWallMode('roof')}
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
          day={state.day}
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
              const nextRels =
                familyRole && familyRole !== 'none' && p.selectedSimId
                  ? [...p.relationships, memberRelationship(p.selectedSimId, newSim.id, familyRole)]
                  : p.relationships;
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

      {(activeDrawer === 'skills' || activeDrawer === 'career' || activeDrawer === 'family') && activeSim && (
        <ProgressionDrawer
          initialTab={activeDrawer}
          state={state}
          activeSim={activeSim}
          onSelectSim={handleSelectSim}
          onApplyCareer={handleApplyCareer}
          onGoToWork={handleGoToWork}
          onGoToSchool={handleGoToSchool}
          onDoHomework={(id) => handleDoHomework(id)}
          onWorkSchoolProject={(id, kind) => handleWorkSchoolProject(id, kind)}
          onApplyPartTimeJob={handleApplyPartTimeJob}
          onGoToPartTimeJob={handleGoToPartTimeJob}
          onToggleRetire={handleToggleRetire}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'phone' && (
        <PhoneDrawer
          state={state}
          activeSim={activeSim}
          page={phonePage}
          business={business}
          onPage={setPhonePage}
          onOpenContact={(id) => {
            soundEngine.playTap();
            setContactId(id);
          }}
          onReadMessages={handleReadMessages}
          onSendLetter={handleSendLetter}
          onAnswerVisit={(id, welcome) => {
            soundEngine.playTap();
            setState((prev) => answerVisit(prev, id, welcome));
          }}
          onSaveHoliday={(h) => {
            soundEngine.playCelebrate();
            setState((prev) => saveHoliday(prev, h));
          }}
          onRemoveHoliday={(id) => {
            soundEngine.playTap();
            setState((prev) => removeHoliday(prev, id));
          }}
          onPlanEvent={handlePlanEvent}
          onCancelEvent={handleCancelEvent}
          onPayBill={handlePayBill}
          onHomework={(id) => handleDoHomework(id)}
          onProject={(id, kind) => handleWorkSchoolProject(id, kind)}
          onSellFind={(item) => {
            soundEngine.playSell();
            setState((prev) => sellFind(prev, item));
          }}
          onSellCrop={(crop) => {
            soundEngine.playSell();
            setState((prev) => sellCrop(prev, crop));
          }}
          onSellSpares={() => {
            soundEngine.playSell();
            setState(sellSpares);
          }}
          onAdoptPet={(pet, name) => {
            soundEngine.playCelebrate();
            setState((prev) => adoptPet(prev, pet, name));
            pushToast(`${name.trim() || pet.name} тепер удома`, 'Погладьте й нагодуйте нового друга', 'reward');
          }}
          onRenamePet={(id, name) => setState((prev) => renamePet(prev, id, name))}
          onRehomePet={(id) => setState((prev) => rehomePet(prev, id))}
          onTrip={handleTrip}
          onApplyAdoption={(child) => {
            soundEngine.playCelebrate();
            setState((prev) => applyForAdoption(prev, child));
            pushToast(`${child.name} приїде завтра об 11:00`, 'Підготуйте місце й ліжко', 'reward');
          }}
          onCancelAdoption={() => setState((prev) => cancelAdoption(prev))}
          onAutopay={(on) => setState((prev) => setAutopay(prev, on))}
          onClaimEvent={handleClaimEvent}
          onInstallPack={handleInstallPack}
          onImportHouseCode={handleImportHouseCode}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {contactId && mode === 'live' && activeSim && (
        <ContactCard
          state={state}
          activeSim={activeSim}
          contactId={contactId}
          onClose={() => setContactId(null)}
          onCall={handleCall}
          onOpenLetters={(id) => {
            handleReadMessages(activeSim.id, id);
            setContactId(null);
            setPhonePage(`chat:${id}`);
            setActiveDrawer('phone');
          }}
          onInvite={(friend) => {
            setContactId(null);
            handleInviteFriend(friend);
          }}
          onLiveTogether={(id) => {
            setContactId(null);
            setState((prev) => ({ ...prev, housingChoice: { simId: prev.selectedSimId, partnerId: id, wedding: false } }));
          }}
          onAskToLeave={(id) => {
            setContactId(null);
            handleAskToLeave(id);
          }}
          onVisit={(friendId) => {
            setContactId(null);
            handleVisitFriend(friendId);
          }}
          onReturnHome={() => {
            setContactId(null);
            handleReturnHome();
          }}
          onGift={handleGiveGift}
          onInteract={(id, def) => {
            setContactId(null);
            setActiveDrawer(null);
            handleRunSocialInteraction(id, def);
          }}
          onControl={(id) => {
            setContactId(null);
            handleSelectSim(id);
          }}
        />
      )}

      {activeDrawer === 'scenarios' && (
        <ScenariosDrawer
          state={state}
          onStartScenario={handleStartScenario}
          onStopScenario={() => setState(endScenario)}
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

      {settingsDrawer}
      {enteringCover}

      {chanceOpen && !hostSim && !activeBirthMother && mode === 'live' && (
        <ChanceDialog
          key={chanceOpen.card.id}
          sim={chanceOpen.sim}
          card={chanceOpen.card}
          onDecide={(option) => {
            soundEngine.playTap();
            setChanceShown(chanceOpen);
            const cur = stateRef.current;
            const { state: next, outcome } = pendingCard(cur) ? decideChance(cur, option) : decideAsk(cur, option);
            stateRef.current = next;
            setState(next);
            return outcome;
          }}
          onClose={() => setChanceShown(null)}
        />
      )}

      {/* Celebratory Birth & Baby Naming Modal */}
      {hostSim && newcomer && !activeBirthMother && mode === 'live' && (
        <HousingDialog
          sim={hostSim}
          partner={newcomer.visitorFriendId ? { ...newcomer, id: newcomer.visitorFriendId } : newcomer}
          wedding={Boolean(housing?.wedding)}
          members={state.sims.filter((s) => !s.isVisitor)}
          partnerIsNeighbour={Boolean(newcomer.visitorFriendId)}
          cash={state.money}
          onMoveIn={() => {
            soundEngine.playCelebrate();
            settleChoice((prev) => adoptNeighbour(prev, newcomer.visitorFriendId!));
            pushToast(`${newcomer.name.split(' ')[0]} тепер живе з вами`, 'Ласкаво просимо додому!', 'success');
          }}
          onMoveOut={handleMoveOut}
          onLater={() => settleChoice((prev) => prev)}
        />
      )}
      {activeBirthMother && (
        <BabyBirthModal
          mother={activeBirthMother}
          partner={
            activeBirthMother.pregnancy?.partnerId
              ? state.sims.find((s) => s.id === activeBirthMother.pregnancy?.partnerId)
              : undefined
          }
          onConfirmBirth={handleConfirmBirth}
          onCancel={activeBirthMother.pregnancy?.readyForBirth ? undefined : () => setManualBirthSimId(null)}
        />
      )}
    </div>
  );
}
