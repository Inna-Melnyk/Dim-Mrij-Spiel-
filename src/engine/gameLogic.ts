import { formatDays, nextDayPhrase } from './weekdays';
import { computeRoomIds, roomIdAt } from './rooms';
import { venueHouse, venueOf } from '../data/venues';
import { gaitOf, gaitPlace, gatherToddlers, LEVEL_NOTE, toddlerMay, toddlerPace, toddlersSpeak, waitsForOther } from './toddler';
import { ageAllows } from './ageRules';
import { BASKET, PRODUCE_MAP } from '../data/produce';
import { dishCost, ownFor } from './pantry';
import { eatServedAction, foodStep, freePlates, leftoverActions, oldestLeftover, pickDish, storeMeal } from './food';
import { findsStep } from './finds';
import { weatherStep } from './weather';
import { snowStep } from './snow';
import { lakeStep, offeredNow } from './lake';
import { outOfWater } from './swimming';
import { crowdStep, sameRoom, talkSpot, together } from './company';
import { isFine, turnedFine } from './finePlace';
import { facesTaken, hasWall, isTv, isWallThing, shareCell } from './layers';
import { CORNER_ID } from './corners';
import { meetsWall, mendHouse } from './placement';
import { renewVilla } from './villa';
import { bathroomTaken, inTheWay, privacyStep, undisturbed } from './privacy';
import { businessStep } from './business';
import { bedFits, bedFull, bedStep, bestBeds } from './beds';
import { neighboursStep, visitedHouse } from './neighbours';
import { exchangeNumbers, leaveVenue, onlineFriends, venueStep } from './venue';
import { partyStep } from './party';
import { holidaysStep } from './holidays';
import { adoptionStep, cotOf, expectsTwins } from './babies';
import { healthStep, illDecay } from './health';
import { answerLetter, applyRemote, EVENT_KINDS, getContact, guestStay, neighbourSim, newsOf, visitorIdOf } from './contacts';
import { CROP_SEASON, holidayOn, rollWeather, seasonOf } from './seasons';
import { endScenario, SCENARIO_BONUS, scenarioExpired } from './scenarios';
import { genderSim, moodWord } from './wording';
import { petsStep } from './pets';
import { teenStep } from './teen';
import { townFeastStep, townLifeStep } from './outings';
import { SKILL_GUIDE } from '../data/skills';
import { comfortOf, copySkills, learningPace, musicPay, QUALITY_PAY, rollQuality, skillsStep, studyPace, tiredness } from './skills';
import { addTally, dailyLifeStep, hasPerk, leavesWithin, perkDecay, pressingNeed } from './dailyLife';
import { homeCareStep, usableHouse } from './homeCare';
import { habitsStep } from './habits';
import { mealTable } from './tables';
import { cosyAround, needPace, pickBetter, ratingForNeed, ratingsOf, speedOf, workPace } from '../data/quality';
import { characterStep, has, paceOf, pastime, traitDecay } from './character';
import { chooseSocial, defenders, friendIdea, incomingLetter, quarrelReason, TAKES_SIDES } from './autonomy';
import {
  applySocial,
  coolDown,
  FRIEND_STAGE,
  guestWantsHome,
  isGuest,
  JEALOUSY,
  jealousWitnesses,
  SocialAct,
} from './social';
import { updateDaycareTrips } from './daycareTrips';
import {
  carerAtHome,
  CARE_LABEL,
  DAYCARE,
  littleOnesHome,
  NANNY_ID,
  NANNY_PER_HOUR,
  FAMILY_LIMITS,
  freeCarer,
  nextCare,
  nextAloneHour,
} from './childcare';
import {
  isPupil,
  isSchoolDay,
  SCHOOL_DEPART_BEFORE_H,
  SCHOOL_LATE_AFTER_H,
  SCHOOL_MISSED_AFTER_H,
  SCHOOL_POINTS,
  SCHOOL_REMIND_BEFORE_H,
  schoolDayPoints,
  schoolPoints,
  schoolSchedule,
} from './school';
import { careerTaskLabel } from '../data/careerTasks';
import {
  applyMissedShift,
  dailyTask,
  LEAVE_PAY,
  parentalLeave,
  isDayOff,
  levelTask,
  refitDaysOff,
  TaskActivity,
  taskGain,
  VACATION,
  vacationLeft,
  careerLevelDef,
  DEPART_BEFORE_H,
  hasActiveJob,
  isWorkDay,
  LATE_AFTER_H,
  MISSED_AFTER_H,
  REMIND_BEFORE_H,
  pad2,
  PERF,
  PROBATION_SHIFTS,
  promotionCheck,
  shiftHours,
  shiftPerformanceDelta,
} from './career';
import {
  awayPlace,
  advanceClock,
  applyTimeRules,
  decayNeeds,
  fitMealChain,
  gameMinutesFor,
  MINUTES_PER_DAY,
  needsRestoredBy,
  AT_WORK_DECAY,
  CROP_PROGRESS_PER_MINUTE,
  isActionRunning,
  SLEEP_DECAY,
  WORK_PRACTICE_EFFICIENCY,
  practicedSkill,
  xpPerPracticeMinute,
  toddlerXpForMinutes,
} from './gameTime';
import {
  canPickUpBaby,
  canSimsRomance,
  addToddlerSkillXp,
  advanceSchoolGrade,
  AGE_STAGE_META,
  buildDeceasedRecord,
  buildFamilyTreeData,
  calculateDailyPension,
  calculateElderInheritance,
  canTryForBaby,
  createPregnancyState,
  DEFAULT_AGING_ENABLED,
  DEFAULT_LIFESPAN,
  ensureSchoolProgress,
  getNextAgeStage,
  getNextMotorMilestone,
  getPartTimeJobDef,
  getPregnancyProgress,
  getSchoolGradeLabel,
  getSimAgeGroup,
  isBirthdayNear,
  getStageDurationDays,
  getToddlerSkillLevel,
  INFANT_MILESTONE_META,
  pickCarrierForBaby,
  SCHOOL_PROJECTS,
  SCHOOL_SCHEDULES,
  ensureToddlerSkills,
  TODDLER_SKILL_META,
  transitionSimToNextStage,
  unlockInfantMilestone,
} from './lifecycle';
import {
  CAREERS,
  CATALOG_MAP, baseOf, placedAs,
  EMOTION_META,
  GARDEN_CROPS,
  MEAL_RECIPES,
  MealRecipeDef,
  PAINTING_SIZES,
  PAINTING_STYLES,
  PAINTING_TECHNIQUES,
  SKILL_META,
  PROGRAMMING_PROJECTS,
} from '../data/catalog';
import { createEmptySkills,
  ACHIEVEMENTS,
  BUILTIN_SCENARIOS,
  createInitialGameState,
} from '../data/content';
import { renewNeighbourHome } from '../data/homes';
import { TOWN_LOTS } from '../data/town';
import { buildLotYard, LOT_LAYOUT_VERSION } from '../data/yard';
import { LOT, LOT_GATE_CELL, MAIL_ARRIVAL_HOUR, clampLotX, clampLotZ, hasMailWaiting, isCellInLot } from './lot';
import { hasUpper, isLanding, isStairs, isUp, lotAt, onStairs, stairsFrom, stairsProblem, UP_DX, upperFloor } from './levels';
import {
  FriendProfile,
  AchievementDef,
  CareerDef,
  CareerId,
  CareerLevelDef,
  ComputerProjectState,
  CropTypeId,
  EaselPaintingState,
  FamilyRoleId,
  FloatingFeedback,
  GameScenario,
  GameState,
  GardenPlantState,
  HouseLayout,
  InfantMilestoneId,
  MaterialFinishId,
  MealRecipeId,
  PaintingSizeId,
  PaintingStyleId,
  PaintingTechniqueId,
  PlacedFurniture,
  PoolShape,
  PregnancyState,
  ProgrammingProjectTypeId,
  RoofSection,
  ScenarioGoal,
  SimAction,
  SimCharacter,
  SimEmotionId,
  SimMemory,
  SimMoodlet,
  SimNeeds,
  SimRelationship,
  SkillKey,
  ToddlerSkillKey,
  WeatherType,
  BabyCareKind,
} from '../types/game';
import {
  buildNavGrid,
  findPathWorld,
  findWalkableInteractionSpot,
  yogaMats,
  getRoomCells,
  isCellWalkable,
  pickRandomWalkablePoint,
  reachableFrom,
  reachesFurniture,
} from './pathfinding';
import { isSmallDecor, settleDecor } from './surfaces';
import { boxCells, cellsOf, isPoolThing, poolAt, POOL_FLOAT_IDS, POOL_ID, readShape, shapeSize, waterCells } from './pool';

import {
  hasMeaningfulProgress,
  isUntouchedFreshState,
  isValidRawSave,
  readRawLocalSave,
  readSaveFromCacheStorage,
  readSaveFromIndexedDB,
  writeLocalSaveSync,
  keepBeforeTownCopy,
} from './persistence';
import { isGrownUp, parkFamily, repairTown, unparkFamily } from './town';

export function parseFloorTileValue(val: string | undefined): {
  styleId: string;
  colorOverride?: string;
} {
  if (!val) return { styleId: 'oak' };
  const idx = val.indexOf('|');
  if (idx === -1) return { styleId: val };
  return {
    styleId: val.slice(0, idx),
    colorOverride: val.slice(idx + 1) || undefined,
  };
}

export function encodeFloorTileValue(styleId: string, colorOverride?: string): string {
  return colorOverride ? `${styleId}|${colorOverride}` : styleId;
}

export function makePairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
}

export function getRelationship(
  relationships: SimRelationship[],
  simAId: string,
  simBId: string
): SimRelationship {
  const key = makePairKey(simAId, simBId);
  const found = relationships.find((r) => r.pairKey === key);
  if (found) return found;
  const [a, b] = simAId < simBId ? [simAId, simBId] : [simBId, simAId];
  return {
    pairKey: key,
    simAId: a,
    simBId: b,
    friendship: 12,
    romance: 0,
    trust: 50,
    familyRole: 'none',
    updatedAt: 0,
  };
}

/** A neighbour's friendship is the warmest one anybody in the household has with them. */
export function syncFriend(friends: FriendProfile[], friendId: string, relationships: SimRelationship[]): FriendProfile[] {
  const visitorId = `visitor_${friendId}`;
  const values = relationships
    .filter((r) => r.simAId === visitorId || r.simBId === visitorId)
    .map((r) => r.friendship);
  if (values.length === 0) return friends;
  const best = Math.round(Math.max(0, ...values));
  return friends.map((f) => (f.id === friendId && f.friendship !== best ? { ...f, friendship: best } : f));
}

export function getFamilyRoleLabel(role?: FamilyRoleId): string | null {
  switch (role) {
    case 'spouse':
      return 'Подружжя';
    case 'partner':
      return 'Пара';
    case 'fiance':
      return 'Заручені';
    case 'parent':
      return 'Батьки';
    case 'child':
      return 'Діти';
    case 'sibling':
      return 'Брат / Сестра';
    default:
      return null;
  }
}

/**
 * Generations only change when someone is born, dies or a family link is added, so the family tree
 * (Maps, sorting, strings) is rebuilt only when those change, not on every simulation tick.
 */
let maxGenCache: { key: string; value: number } | null = null;
function cachedMaxGeneration(state: GameState): number {
  const deceased = state.deceasedSims ?? [];
  const key = `${state.sims.map((s) => s.id).join(',')}|${deceased.length}|${state.relationships.length}`;
  if (maxGenCache?.key !== key) {
    maxGenCache = { key, value: buildFamilyTreeData(state.sims, deceased, state.relationships).maxGeneration };
  }
  return maxGenCache.value;
}

let floatingSeq = 0;
/** A floating text over the scene (XP, money, milestones...) with a unique id for React keys. */
function floatingText(tag: string, x: number, y: number, z: number, text: string, color: string): FloatingFeedback {
  floatingSeq += 1;
  return { id: `fb_${tag}_${Date.now()}_${floatingSeq}`, worldX: x, worldY: y, worldZ: z, text, color, createdAt: performance.now() };
}

export function getCareerDef(careerId?: CareerId): CareerDef {
  return CAREERS.find((c) => c.id === careerId) ?? CAREERS[CAREERS.length - 1];
}

export function getCareerLevelDef(careerId: CareerId | undefined, level: number): CareerLevelDef {
  const career = getCareerDef(careerId);
  const clamped = Math.max(1, Math.min(career.levels.length, level));
  return career.levels[clamped - 1];
}

export function appendMemory(
  memories: SimMemory[] | undefined,
  day: number,
  text: string,
  emotion: SimEmotionId
): SimMemory[] {
  const next: SimMemory = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    day,
    text,
    emotion,
  };
  return [next, ...(memories ?? [])].slice(0, 18);
}

export function appendMoodlet(
  moodlets: SimMoodlet[] | undefined,
  emotion: SimEmotionId,
  label: string,
  currentDayTime: number,
  durationHours: number
): SimMoodlet[] {
  const active = (moodlets ?? []).filter(
    (m) => m.expiresAtDayTime > currentDayTime && m.label !== label
  );
  return [
    {
      id: `mdl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      emotion,
      label,
      expiresAtDayTime: currentDayTime + durationHours,
    },
    ...active,
  ].slice(0, 5);
}

export function getRelationshipStatus(
  friendship: number,
  romance: number
): { label: string; color: string; romanceLabel?: string } {
  let label = 'Знайомі';
  let color = '#38bdf8';

  if (friendship <= -40) {
    label = 'Вороги';
    color = '#ef4444';
  } else if (friendship <= -10) {
    label = 'Суперники';
    color = '#f97316';
  } else if (friendship < FRIEND_STAGE.acquaintance) {
    label = 'Незнайомці';
    color = '#94a3b8';
  } else if (friendship < FRIEND_STAGE.friend) {
    label = 'Знайомі';
    color = '#38bdf8';
  } else if (friendship < FRIEND_STAGE.best) {
    label = 'Друзі';
    color = '#34d399';
  } else {
    label = 'Найкращі друзі';
    color = '#10b981';
  }

  let romanceLabel: string | undefined;
  if (romance >= 75) romanceLabel = 'Справжнє кохання';
  else if (romance >= 40) romanceLabel = 'Закоханість';
  else if (romance >= 20) romanceLabel = 'Симпатія';

  return { label, color, romanceLabel };
}

export interface PaintingChoice {
  style: PaintingStyleId;
  technique?: PaintingTechniqueId;
  size?: PaintingSizeId;
}

const QUALITY_LABEL: Record<EaselPaintingState['quality'], string> = {
  sketch: 'Проста',
  nice: 'Гарна',
  great: 'Чудова',
  masterpiece: 'Шедевр',
};

/** Price of a picture of this quality; `luck` 0.8..1.2 makes no two alike */
export function paintingPrice(p: PaintingChoice, level: number, quality: EaselPaintingState['quality'], luck = 1): number {
  const subject = PAINTING_STYLES.find((x) => x.id === p.style) ?? PAINTING_STYLES[0];
  const technique = PAINTING_TECHNIQUES.find((x) => x.id === (p.technique ?? 'oil'))!;
  const size = PAINTING_SIZES.find((x) => x.id === (p.size ?? 'medium'))!;
  // An hour at the easel brings a little more than an hour of work at the same level
  const base = (subject.baseValue * 0.55 + level * 5) * technique.price * size.price * (level >= 10 ? 1.2 : 1);
  return Math.max(10, Math.round(base * QUALITY_PAY[quality] * luck));
}

/** Length in the steps used by engine/gameTime.ts (12 game minutes each) */
export function paintingSteps(p: Omit<PaintingChoice, 'style'>): number {
  const technique = PAINTING_TECHNIQUES.find((x) => x.id === (p.technique ?? 'oil'))!;
  const size = PAINTING_SIZES.find((x) => x.id === (p.size ?? 'medium'))!;
  return 11 * technique.time * size.time;
}

const oneOf = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const mastered = <T extends { minSkill: number }>(list: T[], level: number) => list.filter((x) => x.minSkill <= level);

/** Roughly what such a picture brings when it is no masterpiece */
export function paintingEstimate(p: Omit<PaintingChoice, 'style'>, level: number): number {
  const subjects = mastered(PAINTING_STYLES, level);
  const usual = level >= 5 ? 'great' : level >= 3 ? 'nice' : 'sketch';
  const sum = subjects.reduce((n, x) => n + paintingPrice({ ...p, style: x.id }, level, usual), 0);
  return Math.round(sum / subjects.length / 10) * 10;
}

/** The painter chooses the subject, and everything else too when left to themselves */
function choosePainting(action: SimAction, level: number): PaintingChoice {
  return {
    style: action.paintingStyle ?? oneOf(mastered(PAINTING_STYLES, level)).id,
    technique: action.paintingTechnique ?? oneOf(mastered(PAINTING_TECHNIQUES, level)).id,
    size: action.paintingSize ?? oneOf(mastered(PAINTING_SIZES, level)).id,
  };
}

export function calculateCropDetails(
  crop: CropTypeId,
  skillLevel: number
): {
  quality: GardenPlantState['quality'];
  qualityLabel: string;
  value: number;
  cropName: string;
} {
  const def = GARDEN_CROPS.find((c) => c.id === crop) ?? GARDEN_CROPS[0];
  let quality: GardenPlantState['quality'] = 'common';
  let qualityLabel = 'Звичайний';
  let mult = 1.0;

  if (skillLevel >= 8 || (crop === 'golden_roses' && skillLevel >= 6)) {
    quality = 'premium';
    qualityLabel = 'Преміум';
    mult = 2.0;
  } else if (skillLevel >= 5) {
    quality = 'organic';
    qualityLabel = 'Органічний';
    mult = 1.5;
  } else if (skillLevel >= 3) {
    quality = 'fresh';
    qualityLabel = 'Добірний';
    mult = 1.25;
  }

  const value = Math.round((def.baseValue * 0.35 + skillLevel * 4) * mult * (skillLevel >= 10 ? 1.2 : 1));
  return { quality, qualityLabel, value, cropName: def.label };
}

export function getPaintingQualityLabel(q: EaselPaintingState['quality']): string {
  return QUALITY_LABEL[q];
}

export function getCropQualityLabel(q: GardenPlantState['quality']): string {
  switch (q) {
    case 'premium':
      return 'Преміум';
    case 'organic':
      return 'Органічний';
    case 'fresh':
      return 'Добірний';
    default:
      return 'Звичайний';
  }
}

export function calculateComputerProjectDetails(
  projectType: ProgrammingProjectTypeId,
  skillLevel: number
): {
  quality: ComputerProjectState['quality'];
  qualityLabel: string;
  value: number;
  title: string;
  xpReward: number;
} {
  const def = PROGRAMMING_PROJECTS.find((p) => p.id === projectType) ?? PROGRAMMING_PROJECTS[0];
  let quality: ComputerProjectState['quality'] = 'prototype';
  let qualityLabel = 'Прототип';
  let mult = 1.0;

  if (skillLevel >= 8 || (projectType === 'tech_startup' && skillLevel >= 7)) {
    quality = 'hit';
    qualityLabel = 'Хіт продажів';
    mult = 2.15;
  } else if (skillLevel >= 5) {
    quality = 'release';
    qualityLabel = 'Реліз';
    mult = 1.55;
  } else if (skillLevel >= 3) {
    quality = 'beta';
    qualityLabel = 'Бета-версія';
    mult = 1.25;
  }

  const value = Math.round((def.baseValue * 0.35 + skillLevel * 6) * mult * (skillLevel >= 10 ? 1.2 : 1));
  return { quality, qualityLabel, value, title: def.sampleTitle, xpReward: def.xpReward };
}

export function getProjectQualityLabel(q: ComputerProjectState['quality']): string {
  switch (q) {
    case 'hit':
      return 'Хіт продажів';
    case 'release':
      return 'Реліз';
    case 'beta':
      return 'Бета-версія';
    default:
      return 'Прототип';
  }
}

export function getMealQualityLabel(q: 'home' | 'tasty' | 'chef'): string {
  switch (q) {
    case 'chef':
      return 'Від шефа';
    case 'tasty':
      return 'Смачна';
    default:
      return 'Домашня';
  }
}

/** A guest arriving at the gate and walking up to the house. */
export function welcomeGuest(friend: FriendProfile, until: number, house: HouseLayout, sims: SimCharacter[], place = 0): SimCharacter {
  return enqueueSimActions(
    { ...neighbourSim(friend), visitUntil: until },
    [
      {
        id: `guest_in_${friend.id}`,
        label: 'Заходить у гості',
        targetX: 4.6 + (place % 3) * 0.9,
        targetZ: 9.4 - Math.floor(place / 3) * 0.9,
        durationSec: 0.25,
        elapsedSec: 0,
        needEffects: {},
        animation: 'idle',
        isWalkOnly: true,
      },
    ],
    house,
    sims
  );
}

/** Walking up to a little one, or to the crib they lie in, and looking after them */
function careAction(
  carer: SimCharacter,
  care: { baby: SimCharacter; kind: BabyCareKind },
  furniture: PlacedFurniture[],
  sims: SimCharacter[]
): SimAction {
  const { baby, kind } = care;
  const crib = getSimAgeGroup(baby) === 'toddler' ? undefined : cotOf(furniture, sims, baby);
  const dx = carer.x - baby.x;
  const dz = carer.z - baby.z;
  const dist = Math.hypot(dx, dz) || 1;
  return {
    id: `baby_${kind}_${Date.now()}`,
    label: `${CARE_LABEL[kind]} (${baby.name.split(' ')[0]})`,
    furnitureId: crib?.instanceId,
    targetSimId: baby.id,
    targetX: clampLotX(baby.x + (dx / dist) * 0.78, 0.6),
    targetZ: clampLotZ(baby.z + (dz / dist) * 0.78, 0.6),
    durationSec: 4,
    elapsedSec: 0,
    needEffects: carer.isNanny ? {} : { social: 14, fun: 8 },
    animation: kind === 'coo' ? 'talk' : 'hug',
    hobbyKind: 'baby_care',
    babyCareKind: kind,
  };
}

/** The nanny and the daycare teacher: friendly visitors who only look after the little ones. */
function createHelper(kind: 'nanny' | 'teacher', id: string, x: number, z: number, now: number): SimCharacter {
  const nanny = kind === 'nanny';
  return {
    id,
    name: nanny ? 'Няня Марта' : 'Вихователька Ольга',
    aspiration: nanny ? 'Няня' : 'Вихователька',
    traits: ['friendly'],
    appearance: {
      gender: 'female',
      ageGroup: 'adult',
      bodyBuild: 'average',
      faceShape: 'round',
      eyeColor: '#6b4a2f',
      eyebrowStyle: 'natural',
      lipColor: '#c97a72',
      facialHair: 'none',
      skinTone: '#eec3a0',
      hairStyle: 'bun',
      hairColor: nanny ? '#8a5a3a' : '#2f2622',
      topColor: nanny ? '#7fb7a6' : '#e8a93a',
      bottomColor: '#4b5563',
      shoeColor: '#f8fafc',
      outfitStyle: 'casual',
      accessory: 'none',
    },
    needs: { energy: 90, hunger: 90, bladder: 90, fun: 90, social: 90, hygiene: 90, comfort: 90 },
    skills: createEmptySkills(),
    x,
    z,
    rotationY: Math.PI,
    targetX: x,
    targetZ: z,
    path: [],
    currentAction: null,
    actionQueue: [],
    careerLevel: 1,
    careerTitle: nanny ? 'Няня' : 'Вихователька',
    isVisitor: true,
    ...(nanny ? { isNanny: true, nannySince: now } : { isDaycareTeacher: true }),
  };
}

function hydrateSim(sim: SimCharacter, fallback: SimCharacter): SimCharacter {
  const careerId: CareerId =
    sim.careerId ??
    (sim.careerTitle?.includes('Науков') ? 'scientist' : 'designer');
  const hydrated: SimCharacter = {
    ...fallback,
    ...sim,
    path: Array.isArray(sim.path) ? sim.path : [],
    actionQueue: Array.isArray(sim.actionQueue) ? sim.actionQueue : [],
    carryingProp: sim.carryingProp ?? null,
    careerId,
    careerPerformance: sim.careerPerformance ?? 25,
    moodlets: Array.isArray(sim.moodlets) ? sim.moodlets : [],
    memories: Array.isArray(sim.memories) ? sim.memories : fallback.memories ?? [],
    ageDays: typeof sim.ageDays === 'number' && Number.isFinite(sim.ageDays) ? Math.max(0, sim.ageDays) : 0,
    bornOnDay: typeof sim.bornOnDay === 'number' ? sim.bornOnDay : 1,
    isRetired: Boolean(sim.isRetired),
    appearance: {
      gender: 'female',
      ageGroup: 'young_adult',
      bodyBuild: 'average',
      faceShape: 'oval',
      eyeColor: '#3b82f6',
      eyebrowStyle: 'natural',
      lipColor: '#c0716b',
      facialHair: 'none',
      ...sim.appearance,
    },
    needs: {
      energy: sim.needs?.energy ?? 80,
      hunger: sim.needs?.hunger ?? 80,
      bladder: sim.needs?.bladder ?? 85,
      fun: sim.needs?.fun ?? 80,
      social: sim.needs?.social ?? 80,
      hygiene: sim.needs?.hygiene ?? 85,
      comfort: sim.needs?.comfort ?? 80,
    },
    skills: copySkills(sim.skills),
  };
  // Working adults pick up the title of their level in the current (8-level) career ladder
  if (AGE_STAGE_META[getSimAgeGroup(hydrated)].canWorkFullTime && !hydrated.isRetired) {
    return { ...hydrated, careerTitle: careerLevelDef(hydrated).title };
  }
  return hydrated;
}

/**
 * Saves from before the whole-lot update had a fixed decorative fence. Give them the
 * default yard (fence, gate, mailbox, trash container, trees, lamps) without
 * overwriting anything the player already placed.
 */
export function migrateLotYard(house: HouseLayout): HouseLayout {
  if ((house.lotVersion ?? 0) >= LOT_LAYOUT_VERSION) return house;
  const occupied = new Set<string>();
  for (const pf of house.furniture) {
    for (const c of cellsOf(pf)) {
      occupied.add(`${c.x},${c.z}`);
    }
  }
  const existingIds = new Set(house.furniture.map((f) => f.instanceId));
  const additions = buildLotYard('lot').filter((pf) => {
    if (existingIds.has(pf.instanceId)) return false;
    const cells = getFurnitureFootprint(pf.catalogId, pf.gridX, pf.gridZ, pf.rotation).cells;
    return cells.every((c) => !occupied.has(`${c.x},${c.z}`));
  });
  return { ...house, furniture: [...house.furniture, ...additions], lotVersion: LOT_LAYOUT_VERSION };
}

/** The first home had an easel that shut the corner behind the sofa; it moves one step aside */
function openStarterCorner(house: HouseLayout): HouseLayout {
  const has = (id: string, x: number, z: number) => house.furniture.find((f) => f.catalogId === id && f.gridX === x && f.gridZ === z);
  const easel = has('easel_art', 1, 7);
  if (!easel || !has('coffee_table', 2, 5) || !has('sofa_modern', 2, 6)) return house;
  if (!canPlaceFurniture(house, 'easel_art', 1, 8, easel.rotation, easel.instanceId)) return house;
  return { ...house, furniture: house.furniture.map((f) => (f === easel ? { ...f, gridZ: 8 } : f)) };
}

export function hydrateGameState(saved: GameState): GameState {
  // Whoever was out in town when the game was closed is at home again
  const parsed = saved?.venue && Array.isArray(saved.sims) ? leaveVenue(saved) : saved;
  const fresh = createInitialGameState();
  const nobody = !Array.isArray(parsed?.sims) || (parsed.sims.length === 0 && !Array.isArray(parsed.town?.households));
  if (!parsed || !parsed.house || nobody) {
    return fresh;
  }

  const migratedSims = parsed.sims.map((s, idx) =>
    hydrateSim(s, fresh.sims[idx % fresh.sims.length])
  );
  const migratedRels = Array.isArray(parsed.relationships)
    ? parsed.relationships.map((r) => ({
        ...r,
        trust: r.trust ?? 55,
        familyRole: r.familyRole ?? 'none',
      }))
    : fresh.relationships;

  const validSelectedSimId = migratedSims.some((s) => s.id === parsed.selectedSimId)
    ? parsed.selectedSimId
    : (migratedSims[0]?.id ?? '');

  const friendsList = Array.isArray(parsed.friends) && (parsed.friends.length > 0 || parsed.town)
    ? parsed.friends
    : fresh.friends;

  const validVisitingFriendId =
    parsed.visitingFriendId && friendsList.some((f) => f.id === parsed.visitingFriendId)
      ? parsed.visitingFriendId
      : null;

  const rawWalls = Array.isArray(parsed.house.walls) ? parsed.house.walls : fresh.house.walls;
  const rawFurn = Array.isArray(parsed.house.furniture)
    ? parsed.house.furniture
    : fresh.house.furniture;

  // Migrate legacy starter saves where starter TV at (2,4)-(3,4) blocked bedroom door h_3_4
  const starterTvBlocksDoor = rawFurn.some(
    (f) => f.catalogId === 'tv_console' && f.gridX === 2 && f.gridZ === 4 && f.rotation % 2 === 0
  );
  const oldDoorAt3 = rawWalls.find((w) => w.id === 'h_3_4' && w.opening === 'door');
  const solidWallAt4 = rawWalls.find(
    (w) => w.id === 'h_4_4' && (!w.opening || w.opening === 'none')
  );
  const migratedWalls =
    starterTvBlocksDoor && oldDoorAt3 && solidWallAt4
      ? rawWalls.map((w) => {
          if (w.id === 'h_3_4') return { ...w, opening: undefined, openingColor: undefined };
          if (w.id === 'h_4_4')
            return { ...w, opening: 'door' as const, openingColor: oldDoorAt3.openingColor };
          return w;
        })
      : rawWalls;

  const migratedHouse = migrateLotYard({
    ...fresh.house,
    ...parsed.house,
    floorTiles: parsed.house.floorTiles ?? fresh.house.floorTiles,
    walls: migratedWalls,
    furniture: rawFurn,
  });

  const town = repairTown(parsed.town, migratedSims);

  const hydrated: GameState = {
    ...fresh,
    ...parsed,
    version: 3,
    weather: parsed.weather ?? 'sunny',
    selectedSimId: validSelectedSimId,
    visitingFriendId: validVisitingFriendId,
    sims: validVisitingFriendId ? migratedSims : migratedSims.filter((s) => !s.venueRole),
    relationships: migratedRels,
    house: withDecor(renewVilla(mendHouse(openStarterCorner(migratedHouse)), town.households.find((h) => h.id === town.activeId)?.lotId)),
    friends: friendsList.map((f) => ({ ...f, house: mendHouse(renewNeighbourHome(migrateLotYard(f.house), f.id)) })),
    stats: {
      ...fresh.stats,
      ...(parsed.stats ?? {}),
    },
    // Saves from before the life cycle existed keep their Sims ageless until the player turns aging on
    agingEnabled: parsed.agingEnabled ?? false,
    lifespan: parsed.lifespan ?? DEFAULT_LIFESPAN,
    deceasedSims: Array.isArray(parsed.deceasedSims) ? parsed.deceasedSims : [],
    town: undefined,
  };
  // Parked families go through the same migrations as the one being played
  const households = town.households.map((h) => {
    if (!h.parked) return h;
    const own = parkFamily(hydrateGameState(unparkFamily(hydrated, h.parked, fresh.house)));
    return { ...h, parked: h.parked.house ? { ...own, house: own.house && renewVilla(own.house, h.lotId) } : { ...own, house: null } };
  });
  const vacant = town.vacant && Object.fromEntries(Object.entries(town.vacant).map(([id, h]) => [id, renewVilla(mendHouse(renewNeighbourHome(h, TOWN_LOTS.find((l) => l.id === id)?.friendId)), id)]));
  return { ...hydrated, town: { ...town, households, ...(vacant ? { vacant } : {}) } };
}

let loadedFromLocalSave = false;

export function hasLocalSaveLoaded(): boolean {
  return loadedFromLocalSave;
}

export function loadGameState(): GameState {
  const raw = readRawLocalSave();
  if (!raw) {
    loadedFromLocalSave = false;
    return createInitialGameState();
  }
  loadedFromLocalSave = true;
  void keepBeforeTownCopy(raw.data);
  return hydrateGameState(raw.data);
}

export async function loadRecoveredGameState(
  currentLocal?: GameState | null
): Promise<GameState | null> {
  const [idbData, cacheData] = await Promise.all([
    readSaveFromIndexedDB(),
    readSaveFromCacheStorage(),
  ]);
  const candidates = [idbData, cacheData].filter(isValidRawSave);
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => (b.lastSavedAt ?? 0) - (a.lastSavedAt ?? 0));
  const best = candidates[0];

  if (currentLocal) {
    const bestTs = best.lastSavedAt ?? 0;
    const localTs = currentLocal.lastSavedAt ?? 0;
    const bestAhead = bestTs > localTs + 1500;
    const localLooksEmpty = isUntouchedFreshState(currentLocal) && hasMeaningfulProgress(best);
    if (!bestAhead && !localLooksEmpty) {
      return null;
    }
  }

  void keepBeforeTownCopy(best);
  return hydrateGameState(best);
}

export function saveGameState(state: GameState, options?: { force?: boolean }): number {
  loadedFromLocalSave = true;
  return writeLocalSaveSync(state, options?.force ?? false);
}

export function getActiveHouse(state: GameState): HouseLayout {
  const venue = venueOf(state.visitingFriendId);
  if (venue) return venueHouse(venue, Boolean(holidayOn(state.day)));
  if (state.visitingFriendId) {
    const friend = state.friends.find((f) => f.id === state.visitingFriendId);
    if (friend) return visitedHouse(state, friend);
  }
  return state.house;
}

export function getSimEmotion(
  sim: SimCharacter,
  currentDayTime?: number
): {
  id: SimEmotionId;
  label: string;
  color: string;
  hint: string;
  score: number;
} {
  const n = sim.needs;
  const bladder = n.bladder ?? 85;
  const avg = (n.energy + n.hunger + bladder + n.fun + n.social + n.hygiene + n.comfort) / 7;
  const named = (label: string) => moodWord(label, sim.appearance.gender === 'female');
  const minNeed = Math.min(n.energy, n.hunger, bladder, n.fun, n.social, n.hygiene, n.comfort);
  const score = Math.round(avg * 0.72 + minNeed * 0.28);

  // Urgent physiological stress overrides everything
  if (bladder < 20 || n.energy < 18 || n.hunger < 18) {
    const m = EMOTION_META.stressed;
    return { id: 'stressed', label: named(m.label), color: m.color, hint: m.hint, score };
  }

  // Active timed moodlets drive expressive life emotions (romance, anger, confidence, excitement, sadness)
  const activeMoodlet = (sim.moodlets ?? []).find((m) =>
    currentDayTime !== undefined ? m.expiresAtDayTime > currentDayTime : true
  );
  if (activeMoodlet) {
    const m = EMOTION_META[activeMoodlet.emotion];
    return {
      id: activeMoodlet.emotion,
      label: named(m.label),
      color: m.color,
      hint: activeMoodlet.label,
      score,
    };
  }

  // Derive natural emotion from daily needs
  let emotionId: SimEmotionId = 'happy';
  if (n.hygiene < 25 || n.comfort < 24) emotionId = 'stressed';
  else if (n.social < 28) emotionId = 'lonely';
  else if (n.fun < 28) emotionId = 'bored';
  else if (score < 38) emotionId = 'sad';
  else if (score >= 86) emotionId = 'excited';
  else if (score >= 76) emotionId = 'confident';
  else emotionId = 'happy';

  const meta = EMOTION_META[emotionId];
  return { id: emotionId, label: named(meta.label), color: meta.color, hint: meta.hint, score };
}

export function getSimMood(
  sim: SimCharacter,
  currentDayTime?: number
): {
  score: number;
  label: string;
  color: string;
  emotionId: SimEmotionId;
} {
  const emo = getSimEmotion(sim, currentDayTime);
  return {
    score: emo.score,
    label: emo.label,
    color: emo.color,
    emotionId: emo.id,
  };
}

export function getFurnitureFootprint(
  catalogId: string,
  gridX: number,
  gridZ: number,
  rotation: 0 | 1 | 2 | 3,
  /** Pools: the shape the player drew */
  pool?: PoolShape
): { cells: Array<{ x: number; z: number }>; w: number; d: number } {
  if (pool)
    return {
      cells: cellsOf({ instanceId: '', catalogId, gridX, gridZ, rotation: 0, color: '', pool }),
      ...shapeSize(pool),
    };
  const item = CATALOG_MAP[catalogId];
  const baseW = item ? item.width : 1;
  const baseD = item ? item.depth : 1;
  const w = rotation % 2 === 0 ? baseW : baseD;
  const d = rotation % 2 === 0 ? baseD : baseW;
  return { cells: boxCells(catalogId, gridX, gridZ, rotation), w, d };
}

/** Yard things that make no sense on the second floor */
const GROUND_ONLY = /^(mailbox|trash_|lot_gate|garden_fountain|bbq_|tree_|apple_tree|sandbox|kids_slide|play_swing|festive_tree_big|camp_fire|venue_)/;

export function canPlaceFurniture(
  house: HouseLayout,
  catalogId: string,
  gridX: number,
  gridZ: number,
  rotation: 0 | 1 | 2 | 3,
  ignoreInstanceId?: string,
  /** Shifted by a part of a cell */
  off?: PlacedFurniture['off']
): boolean {
  const variant = catalogId !== baseOf(catalogId) ? catalogId : house.furniture.find((f) => f.instanceId === ignoreInstanceId)?.variant;
  catalogId = baseOf(catalogId);
  // A pool keeps the shape it was drawn in, and its ladders and rings come along
  const moving = catalogId === POOL_ID ? house.furniture.find((f) => f.instanceId === ignoreInstanceId) : undefined;
  if (moving) return canDig(house, cellsOf({ ...moving, gridX, gridZ }), ignoreInstanceId).ok;
  if (isPoolThing(catalogId) && !poolAt(waterCells(house), catalogId, gridX, gridZ, rotation)) return false;
  const cells = off ? cellsOf({ instanceId: '', color: '', catalogId, variant, gridX, gridZ, rotation, off }) : getFurnitureFootprint(catalogId, gridX, gridZ, rotation).cells;
  for (const c of cells) {
    if (!isCellInLot(c.x, c.z)) return false;
  }
  if (isStairs(catalogId) && stairsProblem(house, gridX, gridZ, rotation, ignoreInstanceId)) return false;
  if (isUp(gridX)) {
    // Up there things stand on the floor, and what belongs to the garden stays in the garden
    if (catalogId === POOL_ID || isPoolThing(catalogId) || GROUND_ONLY.test(catalogId)) return false;
    const floor = upperFloor(house);
    if (!cells.every((c) => floor.has(`${c.x},${c.z}`))) return false;
  }
  // Pictures do not stand in the way at the ends of the stairs
  if (!CATALOG_MAP[catalogId]?.isCeiling && !CATALOG_MAP[catalogId]?.isWalkable && !isWallThing(catalogId) && cells.some((c) => isLanding(house, c.x, c.z, ignoreInstanceId))) return false;
  if (isStairs(catalogId)) {
    // Room to get on and off, and nothing in the opening above
    const s = stairsFrom({ instanceId: '', gridX, gridZ, rotation });
    if (!isCellInLot(s.bottom.x, s.bottom.z)) return false;
    const ends = new Set([s.top, s.bottom].map((c) => `${c.x},${c.z}`));
    const hole = new Set(s.cells.map((c) => `${c.x + UP_DX},${c.z}`));
    for (const f of house.furniture) {
      if (f.instanceId === ignoreInstanceId) continue;
      const it = CATALOG_MAP[f.catalogId];
      for (const c of cellsOf(f)) {
        const k = `${c.x},${c.z}`;
        if (hole.has(k) || (ends.has(k) && !it?.isCeiling && !it?.isWalkable && !isWallThing(f.catalogId))) return false;
      }
    }
  }

  // Neither across a wall, nor with a chair or a crown in it
  if ((off || !CATALOG_MAP[catalogId]?.isCeiling) && meetsWall(house, { catalogId, variant, gridX, gridZ, rotation, off })) return false;

  const me = { catalogId, gridX, gridZ, rotation, variant, off };
  if (isWallThing(catalogId)) {
    if (!hasWall(house, me)) return false;
    if (house.pictures?.length) {
      const mine = facesTaken([{ ...me, instanceId: '', color: '' }]);
      if (house.pictures.some((p) => p.wallId && mine.has(`${p.wallId}|${p.side}`))) return false;
    }
  }

  const occupied = new Set<string>();
  for (const placed of house.furniture) {
    if (placed.instanceId === ignoreInstanceId) continue;
    if (placed.catalogId === POOL_ID && POOL_FLOAT_IDS.has(catalogId)) continue;
    if (shareCell(me, placed)) continue;
    for (const c of cellsOf(placed)) {
      occupied.add(`${c.x},${c.z}`);
    }
  }
  for (const c of cells) {
    if (occupied.has(`${c.x},${c.z}`)) return false;
  }
  return true;
}

/** Can a pool be dug in these cells? `blocked`: the ones where something is in the way */
export function canDig(
  house: HouseLayout,
  cells: Array<{ x: number; z: number }>,
  /** The pool that is being moved; it and everything at its edge make room */
  movingId?: string
): { ok: boolean; blocked: Set<string> } {
  const water = waterCells(house);
  const taken = new Set<string>();
  for (const f of house.furniture) {
    if (f.instanceId === movingId || CATALOG_MAP[f.catalogId]?.isCeiling || isWallThing(f.catalogId)) continue;
    if (isPoolThing(f.catalogId)) {
      if (movingId ? poolAt(water, f.catalogId, f.gridX, f.gridZ, f.rotation)?.instanceId === movingId : POOL_FLOAT_IDS.has(f.catalogId)) continue;
    }
    if (f.catalogId === POOL_ID && !movingId) continue;
    for (const c of cellsOf(f)) taken.add(`${c.x},${c.z}`);
  }
  const mine = new Set(cells.map((c) => `${c.x},${c.z}`));
  const walls = new Set(house.walls.map((w) => `${w.orientation}_${w.x}_${w.z}`));
  const blocked = new Set<string>();
  for (const { x, z } of cells) {
    const wet = (cx: number, cz: number) => mine.has(`${cx},${cz}`);
    if (
      !isCellInLot(x, z) ||
      taken.has(`${x},${z}`) ||
      // Nobody can come home through water
      (x === LOT_GATE_CELL.x && z === LOT_GATE_CELL.z) ||
      // Water does not run under a wall
      (walls.has(`v_${x}_${z}`) && wet(x - 1, z)) ||
      (walls.has(`v_${x + 1}_${z}`) && wet(x + 1, z)) ||
      (walls.has(`h_${x}_${z}`) && wet(x, z - 1)) ||
      (walls.has(`h_${x}_${z + 1}`) && wet(x, z + 1))
    )
      blocked.add(`${x},${z}`);
  }
  return { ok: blocked.size === 0, blocked };
}

/** Would these pools leave a door nobody can walk to from the gate any more? */
export function cutsOffDoor(before: HouseLayout, after: HouseLayout): boolean {
  const reach = (h: HouseLayout, x: number, z: number) => {
    const end = findPathWorld(h, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5, x + 0.5, z + 0.5, undefined, true).at(-1);
    return Boolean(end) && Math.hypot(end!.x - x - 0.5, end!.z - z - 0.5) < 0.6;
  };
  return before.walls.some((w) => {
    if (w.opening !== 'door') return false;
    const sides = w.orientation === 'h' ? [[w.x, w.z - 1], [w.x, w.z]] : [[w.x - 1, w.z], [w.x, w.z]];
    return sides.some(([x, z]) => isCellInLot(x, z) && reach(before, x, z) && !reach(after, x, z));
  });
}

/** The first homes have four windows that are not written down in their walls */
export const isStarterWindow = (w: HouseLayout['walls'][number]): boolean =>
  w.opening === undefined &&
  (w.orientation === 'h' ? w.z === 1 && (w.x === 3 || w.x === 7) : w.x === 1 && (w.z === 5 || w.z === 6));

/**
 * Checks whether a window can be placed on the given wall edge:
 * windows may only be installed on an already-existing wall segment.
 */
export function canPlaceWindowOnWall(
  house: HouseLayout,
  edge: { x: number; z: number; orientation: 'h' | 'v' }
): { ok: boolean; reason?: 'no_wall' } {
  const id = `${edge.orientation}_${edge.x}_${edge.z}`;
  const exists = house.walls.some((w) => w.id === id);
  if (!exists) return { ok: false, reason: 'no_wall' };
  return { ok: true };
}

/**
 * Checks whether a door can be placed on the given wall edge:
 * 1) The wall segment must already exist.
 * 2) Neither of the two adjacent cells on either side of the wall may be occupied by
 *    a solid blocking furniture piece (flat walkable rugs/mats do not block doors).
 */
export function canPlaceDoorOnWall(
  house: HouseLayout,
  edge: { x: number; z: number; orientation: 'h' | 'v' }
): { ok: boolean; reason?: 'no_wall' | 'blocked'; blockerName?: string } {
  const id = `${edge.orientation}_${edge.x}_${edge.z}`;
  const exists = house.walls.some((w) => w.id === id);
  if (!exists) return { ok: false, reason: 'no_wall' };

  const cellA =
    edge.orientation === 'h' ? { x: edge.x, z: edge.z - 1 } : { x: edge.x - 1, z: edge.z };
  const cellB = { x: edge.x, z: edge.z };

  for (const placed of house.furniture) {
    const item = CATALOG_MAP[placed.catalogId];
    if (
      item?.isWalkable
    ) {
      continue;
    }
    for (const c of cellsOf(placed)) {
      if ((c.x === cellA.x && c.z === cellA.z) || (c.x === cellB.x && c.z === cellB.z)) {
        return { ok: false, reason: 'blocked', blockerName: item?.name ?? 'Меблі' };
      }
    }
  }
  return { ok: true };
}

/**
 * Returns the set of all lot cells ("x,z") that are fully enclosed by wall segments
 * (unreachable from outside the lot boundary without crossing a wall, door, or window).
 */
export function getEnclosedIndoorCells(house: HouseLayout): Set<string> {
  const indoor = enclosedCells(house, 0);
  if (house.walls.some((w) => isUp(w.x))) for (const c of enclosedCells(house, UP_DX)) indoor.add(c);
  return indoor;
}

function enclosedCells(house: HouseLayout, dx0: number): Set<string> {
  const minX = LOT.minX + dx0 - 1;
  const maxX = LOT.maxX + dx0; // inclusive virtual ring around lot
  const minZ = LOT.minZ - 1;
  const maxZ = LOT.maxZ;

  const hWalls = new Set<string>();
  const vWalls = new Set<string>();
  for (const w of house.walls) {
    if (w.orientation === 'h') hWalls.add(`${w.x},${w.z}`);
    else vWalls.add(`${w.x},${w.z}`);
  }

  const canCross = (x1: number, z1: number, x2: number, z2: number): boolean => {
    if (x2 === x1 && z2 === z1 + 1) return !hWalls.has(`${x1},${z2}`);
    if (x2 === x1 && z2 === z1 - 1) return !hWalls.has(`${x1},${z1}`);
    if (x2 === x1 + 1 && z2 === z1) return !vWalls.has(`${x2},${z1}`);
    if (x2 === x1 - 1 && z2 === z1) return !vWalls.has(`${x1},${z1}`);
    return false;
  };

  const wSpan = maxX - minX + 1;
  const dSpan = maxZ - minZ + 1;
  const outdoor = new Uint8Array(wSpan * dSpan);
  const idx = (x: number, z: number) => (z - minZ) * wSpan + (x - minX);

  const queueX: number[] = [];
  const queueZ: number[] = [];
  const push = (x: number, z: number) => {
    const i = idx(x, z);
    if (outdoor[i]) return;
    outdoor[i] = 1;
    queueX.push(x);
    queueZ.push(z);
  };

  for (let x = minX; x <= maxX; x++) {
    push(x, minZ);
    push(x, maxZ);
  }
  for (let z = minZ; z <= maxZ; z++) {
    push(minX, z);
    push(maxX, z);
  }

  let head = 0;
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (head < queueX.length) {
    const cx = queueX[head];
    const cz = queueZ[head];
    head++;
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < minX || nx > maxX || nz < minZ || nz > maxZ) continue;
      if (outdoor[idx(nx, nz)]) continue;
      if (!canCross(cx, cz, nx, nz)) continue;
      outdoor[idx(nx, nz)] = 1;
      queueX.push(nx);
      queueZ.push(nz);
    }
  }

  const indoor = new Set<string>();
  for (let x = minX + 1; x < maxX; x++) {
    for (let z = LOT.minZ; z < LOT.maxZ; z++) {
      if (!outdoor[idx(x, z)]) {
        indoor.add(`${x},${z}`);
      }
    }
  }
  return indoor;
}

/**
 * Decomposes all enclosed indoor cells into clean maximal non-overlapping rectangles so
 * L-shaped rooms, extensions, and separate wings each get a crisp architectural roof automatically.
 */
export function computeAutoRoofRects(house: HouseLayout): RoofSection[] {
  const indoor = getEnclosedIndoorCells(house);
  if (indoor.size === 0) return [];
  if (!hasUpper(house)) return roofRects(indoor, LOT);
  const up = new Set([...indoor].filter((k) => isUp(parseInt(k, 10))));
  const floor = upperFloor(house);
  // Rooms with another floor above them need no roof of their own
  const ground = new Set([...indoor].filter((k) => {
    const [x, z] = k.split(',').map(Number);
    return !isUp(x) && !up.has(`${x + UP_DX},${z}`) && !floor.has(`${x + UP_DX},${z}`);
  }));
  return [...roofRects(ground, LOT), ...roofRects(up, lotAt(true))];
}

/** Rooms that lie under the second floor, as rectangles */
export function coveredRects(house: HouseLayout): RoofSection[] {
  if (!hasUpper(house)) return [];
  const floor = upperFloor(house);
  return roofRects(new Set([...floor].map((k) => { const [x, z] = k.split(',').map(Number); return `${x - UP_DX},${z}`; })), LOT);
}

function roofRects(indoor: Set<string>, LOT: { minX: number; maxX: number; minZ: number; maxZ: number }): RoofSection[] {

  const cols = LOT.maxX - LOT.minX;
  const rows = LOT.maxZ - LOT.minZ;
  const grid = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (indoor.has(`${LOT.minX + c},${LOT.minZ + r}`)) {
        grid[r * cols + c] = 1;
      }
    }
  }

  const sections: RoofSection[] = [];
  const heights = new Int32Array(cols);

  for (let guard = 0; guard < 24; guard++) {
    heights.fill(0);
    let bestArea = 0;
    let bestMinC = 0;
    let bestMaxC = 0;
    let bestMinR = 0;
    let bestMaxR = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        heights[c] = grid[r * cols + c] ? heights[c] + 1 : 0;
      }
      // Largest rectangle in histogram for row r
      for (let c = 0; c < cols; c++) {
        let minH = heights[c];
        if (minH === 0) continue;
        for (let c2 = c; c2 < cols; c2++) {
          if (heights[c2] === 0) break;
          if (heights[c2] < minH) minH = heights[c2];
          const w = c2 - c + 1;
          const area = w * minH;
          if (area > bestArea) {
            bestArea = area;
            bestMinC = c;
            bestMaxC = c2 + 1;
            bestMinR = r - minH + 1;
            bestMaxR = r + 1;
          }
        }
      }
    }

    if (bestArea === 0) break;

    for (let r = bestMinR; r < bestMaxR; r++) {
      for (let c = bestMinC; c < bestMaxC; c++) {
        grid[r * cols + c] = 0;
      }
    }

    const minX = LOT.minX + bestMinC;
    const maxX = LOT.minX + bestMaxC;
    const minZ = LOT.minZ + bestMinR;
    const maxZ = LOT.minZ + bestMaxR;
    const w = maxX - minX;
    const d = maxZ - minZ;

    sections.push({
      id: `auto_${minX}_${minZ}_${maxX}_${maxZ}`,
      minX,
      minZ,
      maxX,
      maxZ,
      orientation: w >= d ? 'x' : 'z',
    });
  }

  return sections;
}

/**
 * Finds a wall-safe, collision-free grid position when rotating furniture near a wall.
 */
export function findSmartRotatedPlacement(
  house: HouseLayout,
  placed: PlacedFurniture,
  nextRot: 0 | 1 | 2 | 3
): { gridX: number; gridZ: number; off?: PlacedFurniture['off'] } | null {
  if (placed.on) return { gridX: placed.gridX, gridZ: placed.gridZ };
  const own = turnedFine(placed, nextRot);
  if (own && canPlaceFurniture(house, placed.catalogId, own.x, own.z, nextRot, placed.instanceId, own.off)) return { gridX: own.x, gridZ: own.z, off: own.off };
  // Round its own middle, and a step aside where that is needed
  const c = getFurnitureCenterWorld(placed);
  const fp = getFurnitureFootprint(placed.catalogId, 0, 0, nextRot, placed.pool);
  const spots: Array<{ nx: number; nz: number; far: number }> = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const [nx, nz] = [Math.floor(c.x - fp.w / 2) + i, Math.floor(c.z - fp.d / 2) + j];
      const [mx, mz] = [nx + fp.w / 2 - c.x, nz + fp.d / 2 - c.z];
      // Between two equal places there and back along the same line, or four turns would walk it across the room
      const far = Math.hypot(mx, mz) + 0.001 * (fp.w > fp.d ? mx - mz : mz - mx);
      if (far <= 1.6) spots.push({ nx, nz, far });
    }
  spots.sort((a, b) => a.far - b.far);
  for (const { nx, nz } of spots) {
    if (canPlaceFurniture(house, placed.catalogId, nx, nz, nextRot, placed.instanceId)) {
      return { gridX: nx, gridZ: nz };
    }
  }
  return null;
}

/** The next way round that fits: a sofa between two walls turns about at once */
export function turnOnSpot(house: HouseLayout, placed: PlacedFurniture, delta: -1 | 1) {
  for (const k of [1, 2, 3]) {
    const rotation = ((placed.rotation + delta * k + 12) % 4) as 0 | 1 | 2 | 3;
    const at = findSmartRotatedPlacement(house, placed, rotation);
    if (at) return { ...at, rotation };
  }
  return null;
}

/** The small things follow the furniture they stand on */
export const withDecor = (house: HouseLayout): HouseLayout => settleDecor(house, getFurnitureCenterWorld).house;

export function getFurnitureCenterWorld(placed: PlacedFurniture): { x: number; z: number } {
  const { w, d } = getFurnitureFootprint(placed.catalogId, placed.gridX, placed.gridZ, placed.rotation, placed.pool);
  return {
    x: placed.gridX + w / 2 + (placed.off?.x ?? 0),
    z: placed.gridZ + d / 2 + (placed.off?.z ?? 0),
  };
}

/** How many people fit on each seat that somebody can watch TV from or drink tea on */
const COMFY_SEATS: Record<string, number> = {
  sofa_modern: 2,
  sofa_lshape: 3,
  loveseat: 2,
  armchair_fjord: 1,
  armchair_classic: 1,
  pouf_round: 1,
};

/**
 * A free sofa or armchair for a screen (in front of it, in the same room) or for a coffee table (next to it).
 * Nothing suitable: undefined, and the Sim makes do without.
 */
export function findBestSeatFor(house: HouseLayout, thing: PlacedFurniture, sims: SimCharacter[] = [], simId?: string): PlacedFurniture | undefined {
  const screen = isTv(thing.catalogId);
  if (!screen && thing.catalogId !== 'coffee_table') return undefined;
  const at = getFurnitureCenterWorld(thing);
  const angle = (thing.rotation * Math.PI) / 2;
  let room: Set<string> | undefined;
  let best: PlacedFurniture | undefined;
  let bestScore = Infinity;
  for (const seat of house.furniture) {
    const places = COMFY_SEATS[seat.catalogId];
    if (!places) continue;
    const c = getFurnitureCenterWorld(seat);
    const dx = c.x - at.x;
    const dz = c.z - at.z;
    const dist = Math.hypot(dx, dz);
    if (dist > (screen ? 9 : 2.7)) continue;
    // Nobody sees the picture from behind the set
    if (screen && (dx * Math.sin(angle) + dz * Math.cos(angle)) / (dist || 1) < 0.3) continue;
    const taken = sims.filter(
      (o) => o.id !== simId && (o.currentAction?.furnitureId === seat.instanceId || o.actionQueue?.some((a) => a.furnitureId === seat.instanceId))
    ).length;
    const asleep = sims.some((o) => o.id !== simId && o.currentAction?.animation === 'sleep' && o.currentAction.furnitureId === seat.instanceId);
    if (asleep || taken >= places) continue;
    if (!room) room = getRoomCells(house, Math.floor(at.x), Math.floor(at.z));
    if (!room.has(`${Math.floor(c.x)},${Math.floor(c.z)}`)) continue;
    // A seat that looks the other way is second best, and so is one that is not a sofa
    const sa = (seat.rotation * Math.PI) / 2;
    const facing = -(dx * Math.sin(sa) + dz * Math.cos(sa)) / (dist || 1);
    const score = dist + (places === 1 ? 0.8 : 0) + (facing < 0.3 ? 4 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = seat;
    }
  }
  return best;
}

export function getInteractionSpot(
  placed: PlacedFurniture,
  gridSizeOrHouse: number | HouseLayout,
  fromX?: number,
  fromZ?: number
): { x: number; z: number } {
  if (typeof gridSizeOrHouse !== 'number') {
    return findWalkableInteractionSpot(gridSizeOrHouse, placed, fromX, fromZ);
  }
  const center = getFurnitureCenterWorld(placed);
  const { w, d } = getFurnitureFootprint(placed.catalogId, placed.gridX, placed.gridZ, placed.rotation);
  const angle = (placed.rotation * Math.PI) / 2;
  const offsetDist = Math.max(w, d) * 0.5 + 0.42;
  const tx = clampLotX(center.x + Math.sin(angle) * offsetDist);
  const tz = clampLotZ(center.z + Math.cos(angle) * offsetDist);
  return { x: tx, z: tz };
}

/**
 * Resolves a fresh target point and collision-free A* path when starting an action.
 */
export function prepareActionStart(
  sim: SimCharacter,
  action: SimAction,
  house: HouseLayout,
  allSims?: SimCharacter[]
): { action: SimAction; targetX: number; targetZ: number; path: Array<{ x: number; z: number }> } {
  let tx = action.targetX;
  let tz = action.targetZ;
  const refuse = (label: string) => ({
    action: {
      id: `unreachable_${Date.now()}`,
      label,
      targetX: sim.x,
      targetZ: sim.z,
      durationSec: 1.5,
      elapsedSec: 0,
      needEffects: {},
      animation: 'idle' as const,
    },
    targetX: sim.x,
    targetZ: sim.z,
    path: [],
  });

  if (action.furnitureId) {
    const furn = house.furniture.find((f) => f.instanceId === action.furnitureId);
    if (furn) {
      if (action.animation === 'sleep' && allSims) {
        if (!bedFits(sim, furn.catalogId)) return refuse(getSimAgeGroup(sim) === 'toddler' ? 'Малюк спить у своєму ліжечку' : 'Це ліжко для малюків');
        if (bedFull(sim, furn, house, allSims)) return refuse('Тут уже зайнято');
      }
      let spot = findWalkableInteractionSpot(house, furn, sim.x, sim.z);
      if (furn.catalogId === 'rug_woven') {
        // Each on their own mat
        const taken = (m: { x: number; z: number }) =>
          allSims?.some((o) => o.id !== sim.id && o.currentAction?.furnitureId === furn.instanceId && Math.hypot(o.currentAction.targetX - m.x, o.currentAction.targetZ - m.z) < 0.4);
        if (taken(spot)) spot = yogaMats(furn).find((m) => !taken(m)) ?? spot;
      }
      tx = spot.x;
      tz = spot.z;
    }
  } else if ((action.socialPayload || action.hobbyKind === 'help_homework') && allSims) {
    const partner = allSims.find((o) => o.id === (action.socialPayload?.targetSimId ?? action.targetSimId));
    if (partner) {
      const at = talkSpot(house, sim, partner, allSims);
      if (!at) return refuse(`${partner.name.split(' ')[0]}: не підійти`);
      tx = at.x;
      tz = at.z;
    }
  }

  const path = findPathWorld(house, sim.x, sim.z, tx, tz);
  const finalPt = path.length > 0 ? path[path.length - 1] : { x: tx, z: tz };
  // Behind walls or furniture: better to give up than to walk through them
  const outOfReach = !!action.furnitureId && Math.hypot(finalPt.x - tx, finalPt.z - tz) > 0.6;
  if (outOfReach) {
    return refuse('Туди не дістатися: прохід загороджено');
  }
  return {
    action: { ...applyTimeRules(action, house), targetX: finalPt.x, targetZ: finalPt.z },
    targetX: finalPt.x,
    targetZ: finalPt.z,
    path,
  };
}

/** Somebody who stands inside a piece of furniture (it was put there just now) steps out of it */
export function findPathOrStay(sim: SimCharacter, house: HouseLayout): SimCharacter {
  if (onStairs(house, sim.x, sim.z) || isCellWalkable(buildNavGrid(house), Math.floor(sim.x), Math.floor(sim.z))) return sim;
  const path = findPathWorld(house, sim.x, sim.z, sim.x, sim.z);
  const end = path[path.length - 1];
  return { ...sim, path, targetX: end.x, targetZ: end.z };
}

/**
 * Enqueues one or more actions onto a Sim without interrupting their current action!
 * If the Sim is currently idle, starts the first action immediately with A* pathfinding.
 */
export function enqueueSimActions(
  sim: SimCharacter,
  newActions: SimAction[],
  house: HouseLayout,
  allSims?: SimCharacter[]
): SimCharacter {
  if (newActions.length === 0) return sim;
  const existingQueue = sim.actionQueue ?? [];

  // What a Sim does just for fun gives way to the player at once
  const forFun = sim.currentAction?.auto && !newActions[0].auto && existingQueue.length === 0;
  if (!sim.currentAction || forFun) {
    const [first, ...rest] = newActions;
    const prepared = prepareActionStart(sim, first, house, allSims);
    return {
      ...sim,
      currentAction: prepared.action,
      targetX: prepared.targetX,
      targetZ: prepared.targetZ,
      path: prepared.path,
      actionQueue: [...existingQueue, ...rest].slice(0, 8),
    };
  }

  return {
    ...sim,
    actionQueue: [...existingQueue, ...newActions].slice(0, 8),
  };
}

/**
 * Cancels the Sim's currently active action and immediately advances to the next queued action (if any).
 */
export function cancelSimCurrentAction(
  sim: SimCharacter,
  house: HouseLayout,
  allSims?: SimCharacter[]
): SimCharacter {
  const queue = sim.actionQueue ?? [];
  // If canceling a step of a cooking chain, also drop remaining linked steps of that same chain
  const canceledChainId = sim.currentAction?.chainId;
  const filteredQueue = canceledChainId
    ? queue.filter((a) => a.chainId !== canceledChainId)
    : queue;

  if (filteredQueue.length > 0) {
    const [next, ...rest] = filteredQueue;
    const prepared = prepareActionStart(sim, next, house, allSims);
    return {
      ...sim,
      carryingProp: null,
      currentAction: prepared.action,
      targetX: prepared.targetX,
      targetZ: prepared.targetZ,
      path: prepared.path,
      actionQueue: rest,
    };
  }

  return {
    ...sim,
    carryingProp: null,
    currentAction: null,
    targetX: sim.x,
    targetZ: sim.z,
    path: [],
    actionQueue: [],
  };
}

/**
 * Removes a specific upcoming action from the Sim's action queue.
 */
export function cancelSimQueuedAction(sim: SimCharacter, actionId: string): SimCharacter {
  const queue = sim.actionQueue ?? [];
  const target = queue.find((a) => a.id === actionId);
  if (!target) return sim;
  // If removing a multi-step chain entry, remove that step (or whole remaining chain if it's the start of a chain)
  const nextQueue = target.chainId
    ? queue.filter((a) => a.chainId !== target.chainId)
    : queue.filter((a) => a.id !== actionId);
  return {
    ...sim,
    actionQueue: nextQueue,
  };
}

/**
 * Builds the realistic multi-step cooking & dining sequence:
 * 1. Fridge (open door & grab ingredients)
 * 2. Counter (prep ingredients, if counter/island exists)
 * 3. Stove (cook real sizzling dish, if hot dish & stove exists)
 * 4. Dining Table (carry plate & set dish onto table)
 * 5. Eat seated at the table with plate!
 */
export function buildCookAndEatActions(
  house: HouseLayout,
  recipe: MealRecipeDef,
  options?: {
    preferredFridgeId?: string;
    preferredStoveId?: string;
    preferredDiningId?: string;
    /** Things of one's own that go into the dish (pantry.ts) */
    own?: string[];
  }
): SimAction[] {
  const chainId = `meal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const own = options?.own?.length ? options.own : undefined;
  const cost = dishCost(recipe, own ?? []);
  const fridge =
    (options?.preferredFridgeId
      ? house.furniture.find((f) => f.instanceId === options.preferredFridgeId)
      : undefined) ?? house.furniture.find((f) => CATALOG_MAP[f.catalogId]?.isFridge);
  const counter =
    house.furniture.find((f) => f.catalogId === 'kitchen_counter' || f.catalogId === 'kitchen_island') ??
    house.furniture.find((f) => f.catalogId === 'kitchen_corner');
  const stove =
    (options?.preferredStoveId
      ? house.furniture.find((f) => f.instanceId === options.preferredStoveId)
      : undefined) ?? house.furniture.find((f) => CATALOG_MAP[f.catalogId]?.isStove);
  const dining =
    (options?.preferredDiningId
      ? house.furniture.find((f) => f.instanceId === options.preferredDiningId)
      : undefined) ??
    mealTable(house) ??
    counter;
  const fallbackSeat = house.furniture.find(
    (f) => f.catalogId === 'sofa_modern' || f.catalogId === 'sofa_lshape' || f.catalogId === 'armchair_fjord'
  );

  const actions: SimAction[] = [];

  if (fridge) {
    const spot = findWalkableInteractionSpot(house, fridge);
    actions.push({
      id: `${chainId}_1_fridge`,
      chainId,
      label: `Холодильник: взяти продукти (${recipe.label})`,
      furnitureId: fridge.instanceId,
      targetX: spot.x,
      targetZ: spot.z,
      durationSec: 2.6,
      elapsedSec: 0,
      needEffects: {},
      moneyDelta: cost > 0 ? -cost : undefined,
      own,
      animation: 'cook',
      hobbyKind: 'cook_fridge',
      recipeId: recipe.id,
      carryColor: recipe.dishColor,
    });
  }

  if (counter) {
    const spot = findWalkableInteractionSpot(house, counter);
    actions.push({
      id: `${chainId}_2_prep`,
      chainId,
      label: recipe.isBirthdayCake ? `Замісити тісто: ${recipe.label}` : `Підготувати продукти: ${recipe.label}`,
      furnitureId: counter.instanceId,
      targetX: spot.x,
      targetZ: spot.z,
      durationSec: 3.0,
      elapsedSec: 0,
      needEffects: { fun: 4 },
      skillGain: recipe.needsStove ? undefined : { skill: 'cooking', xp: recipe.xpReward },
      animation: 'cook',
      hobbyKind: 'cook_prep',
      recipeId: recipe.id,
      carryProp: 'ingredients',
      carryColor: recipe.dishColor,
    });
  }

  if (recipe.needsStove && stove) {
    const spot = findWalkableInteractionSpot(house, stove);
    actions.push({
      id: `${chainId}_3_stove`,
      chainId,
      label: recipe.isBirthdayCake ? `Випекти в духовці: ${recipe.label}` : `Готувати на плиті: ${recipe.label}`,
      furnitureId: stove.instanceId,
      targetX: spot.x,
      targetZ: spot.z,
      durationSec: 4.5,
      elapsedSec: 0,
      needEffects: { fun: 8, energy: -3 },
      skillGain: { skill: 'cooking', xp: recipe.xpReward },
      statKey: 'mealsCooked',
      animation: 'cook',
      hobbyKind: 'cook_stove',
      recipeId: recipe.id,
      carryProp: 'ingredients',
      carryColor: recipe.dishColor,
    });
  }

  const serveTarget = dining;
  if (serveTarget) {
    const spot = findWalkableInteractionSpot(house, serveTarget);
    actions.push({
      id: `${chainId}_4_serve`,
      chainId,
      label: recipe.isBirthdayCake ? `Поставити торт зі свічками на стіл` : `Поставити на стіл: ${recipe.label}`,
      furnitureId: serveTarget.instanceId,
      targetX: spot.x,
      targetZ: spot.z,
      durationSec: 1.5,
      elapsedSec: 0,
      needEffects: {},
      animation: 'cook',
      hobbyKind: 'serve_meal',
      recipeId: recipe.id,
      own,
      carryProp: 'plate',
      carryColor: recipe.dishColor,
    });
  }

  // Birthday cake stays intact on the table with lit candles until a Sim blows them out!
  if (!recipe.isBirthdayCake) {
    const eatTarget = dining ?? fallbackSeat ?? fridge;
    if (eatTarget) {
      const spot = findWalkableInteractionSpot(house, eatTarget);
      actions.push({
        id: `${chainId}_5_eat`,
        chainId,
        label: `Їсти страву: ${recipe.label}`,
        furnitureId: eatTarget.instanceId,
        targetX: spot.x,
        targetZ: spot.z,
        durationSec: 5.0,
        elapsedSec: 0,
        needEffects: {
          hunger: recipe.hungerRestore,
          fun: recipe.funBonus,
          comfort: 18,
        },
        animation: 'eat',
        hobbyKind: 'eat_meal',
        recipeId: recipe.id,
        carryProp: 'plate',
        carryColor: recipe.dishColor,
      });
    }
  }

  // Cooking + eating always takes MEAL_TOTAL_MINUTES game minutes and gives +60 hunger
  return fitMealChain(actions);
}

export function getAllScenarios(state: GameState): GameScenario[] {
  return [...BUILTIN_SCENARIOS, ...state.customScenarios];
}

export function getActiveScenario(state: GameState): GameScenario | null {
  if (!state.activeScenarioId) return null;
  return getAllScenarios(state).find((s) => s.id === state.activeScenarioId) ?? null;
}

/** Furniture the player bought for the home, without fences, gates, bins and other yard structures. */
export function countInteriorFurniture(house: HouseLayout): number {
  return house.furniture.filter((f) => !CATALOG_MAP[f.catalogId]?.isYardStructure).length;
}

export function getScenarioGoalProgress(state: GameState, goal: ScenarioGoal): number {
  switch (goal.type) {
    case 'money':
      return state.money;
    case 'furnitureCount':
      return countInteriorFurniture(state.house);
    case 'mealsCooked':
      return state.stats.mealsCooked - (state.scenarioPurse?.meals ?? 0);
    case 'paintingsCreated':
      return state.stats.paintingsCreated - (state.scenarioPurse?.paintings ?? 0);
    case 'friendshipCount':
      return state.friends.filter((f) => f.friendship >= 70).length;
    case 'skillLevel': {
      const key = goal.skillKey ?? 'cooking';
      return Math.max(1, ...state.sims.filter((s) => !s.isVisitor).map((s) => s.skills[key].level));
    }
    default:
      return 0;
  }
}

export function getAchievementMetricValue(state: GameState, metric: AchievementDef['metric']): number {
  const household = state.sims.filter((s) => !s.isVisitor);
  switch (metric) {
    case 'furnitureCount':
      return countInteriorFurniture(state.house);
    case 'furnitureBought':
      return state.stats.furnitureBought;
    case 'mealsCooked':
      return state.stats.mealsCooked;
    case 'paintingsCreated':
      return state.stats.paintingsCreated;
    case 'workoutsDone':
      return state.stats.workoutsDone;
    case 'socialChats':
      return state.stats.socialChats;
    case 'plantsTended':
      return state.stats.plantsTended;
    case 'maxSkillLevel': {
      let max = 1;
      for (const s of household) {
        for (const k of Object.keys(s.skills) as SkillKey[]) {
          if (s.skills[k].level > max) max = s.skills[k].level;
        }
      }
      return max;
    }
    case 'friendsMaxed':
      return (
        state.friends.filter((f) => f.friendship >= 80).length +
        state.relationships.filter((r) => r.friendship >= 80).length
      );
    case 'moneyEarned':
      return state.stats.moneyEarned;
    case 'householdSize':
      return household.length;
    case 'packsInstalled':
      return state.installedPackIds.length;
    case 'scenariosCompleted':
      return state.completedScenarioIds.length;
    case 'partiesHosted':
      return state.stats.partiesHosted;
    case 'visitsMade':
      return state.stats.visitsMade;
    case 'daysPlayed':
      return state.day;
    case 'maxGeneration':
      return cachedMaxGeneration(state);
    case 'schoolProjectsCompleted':
      return household.reduce((acc, s) => acc + (s.school?.projectCompletedCount ?? 0), 0);
    case 'honorStudents':
      return household.filter((s) => s.school?.grade === 'A' || s.school?.honorRollEarned).length;
    case 'eldersHonored':
      return (state.deceasedSims ?? []).length;
    default:
      return 0;
  }
}

export interface SimulationStepResult {
  state: GameState;
  events: Array<{ title: string; subtitle?: string; kind: 'info' | 'success' | 'reward' | 'warning' }>;
  feedbacks: FloatingFeedback[];
  celebrated: boolean;
}

/** Room for more than one at a time */
export const SHARED_SEATS = /bed_double|bed_queen|sofa|tv_|outdoor_pool|venue_lake|table|rug|fireplace|speaker|desk_double/;
/** Cribs and children's beds are not for grown-ups */
export const fitsAge = (catalogId: string, stage: string): boolean =>
  catalogId === 'baby_bassinet'
    ? false
    : catalogId.startsWith('baby_') || catalogId === 'potty_chair'
    ? stage === 'toddler'
    : catalogId === 'bed_child'
    ? stage === 'toddler'
    : catalogId.startsWith('bed_')
    ? stage !== 'toddler'
    : true;

function awardSkillXp(
  sim: SimCharacter,
  skills: SimCharacter['skills'],
  skill: SkillKey,
  rawXp: number,
  xpMult: number,
  stats: GameState['stats'],
  events: SimulationStepResult['events'],
  feedbacks: FloatingFeedback[]
): boolean {
  const totalXp = rawXp * xpMult;
  const prog = skills[skill];
  let leveled = false;
  if (prog.level < 10) {
    prog.xp += totalXp;
    while (prog.xp >= 100 - 1e-6 && prog.level < 10) {
      prog.xp = Math.max(0, prog.xp - 100);
      prog.level += 1;
      stats.skillsLeveled += 1;
      leveled = true;
      events.push({
        title: `${sim.name.split(' ')[0]}: ${SKILL_META[skill].label}, рівень ${prog.level}`,
        subtitle: SKILL_GUIDE[skill].unlocks.find((u) => u.level === prog.level)?.text ?? 'Навичка росте',
        kind: 'reward',
      });
      feedbacks.push(floatingText('lvl', sim.x, 2.25, sim.z, `★ Рівень ${prog.level}!`, '#fbbf24'));
    }
  }
  return leveled;
}

/** On fast forward people hurry, but nobody shoots across the lot like an arrow */
const RUSH: Record<number, number> = { 2: 0.85, 3: 0.6 };

export function stepSimulation(prev: GameState, realDtSec: number): SimulationStepResult {
  const minutes = gameMinutesFor(realDtSec, prev.speed);
  if (prev.venue) return townFeastStep(prev, neighboursStep(prev, holidaysStep(prev, venueStep(prev, minutes, (s) => stepPlace(s, realDtSec)), minutes), minutes));
  const res = townFeastStep(prev, neighboursStep(prev, holidaysStep(prev, stepPlace(prev, realDtSec), minutes), minutes));
  // Somebody from the street may have become an acquaintance
  const events = [...res.events];
  const met = onlineFriends(prev, res.state, gameMinutesFor(realDtSec, prev.speed), events);
  const state = met.visitingFriendId ? met : exchangeNumbers(met, events);
  return state === res.state ? res : { ...res, state, events };
}

function stepPlace(input: GameState, realDtSec: number): SimulationStepResult {
  if (input.speed === 0 || realDtSec <= 0) return stepWorld(input, realDtSec);
  const prev = outOfWater(gatherToddlers(input), gameMinutesFor(realDtSec, input.speed));
  const res = toddlersSpeak(prev, stepWorld(prev, realDtSec));
  if (res.state === prev) return res;
  const dt = gameMinutesFor(realDtSec, prev.speed);
  const out = privacyStep(prev, businessStep(prev, bedStep(prev, weatherStep(prev, snowStep(prev, lakeStep(prev, findsStep(prev, foodStep(prev, healthStep(prev, adoptionStep(prev, petsStep(prev, partyStep(prev, teenStep(prev, townLifeStep(prev, dailyLifeStep(prev, skillsStep(prev, habitsStep(prev, characterStep(prev, homeCareStep(prev, res, dt), dt), dt), dt), dt), dt), dt), dt), dt)), dt), dt), dt), dt), dt), dt)), dt));
  const old = new Map(prev.sims.map((x) => [x.id, x]));
  // What burnt down or was stolen takes along what stood on it
  const house = out.state.house.furniture === prev.house.furniture ? out.state.house : withDecor(out.state.house);
  const spread = crowdStep(getActiveHouse(out.state), out.state);
  return { ...out, state: { ...spread, house, sims: spread.sims.map((x) => genderSim(x, old.get(x.id))) } };
}

function stepWorld(prev: GameState, realDtSec: number): SimulationStepResult {
  if (prev.speed === 0) return { state: prev, events: [], feedbacks: [], celebrated: false };
  // Single source of truth: dt is GAME MINUTES (1 real second = 1 game minute at 1x)
  const dt = gameMinutesFor(realDtSec, prev.speed);
  if (dt <= 0) return { state: prev, events: [], feedbacks: [], celebrated: false };
  const activeScenario = getActiveScenario(prev);
  const decayMult = activeScenario?.rules.fastDecay ? 1.55 : 1.0;
  const incomeMult = activeScenario?.rules.bonusIncome ? 1.35 : 1.0;

  const events: SimulationStepResult['events'] = [];
  const feedbacks: FloatingFeedback[] = [];
  let celebrated = false;
  let housingChoice = prev.housingChoice;

  // Advance clock & dynamic daily weather
  const clock = advanceClock(prev.day, prev.timeOfDay, dt);
  const timeOfDay = clock.timeOfDay;
  const day = clock.day;
  /** Needs only change when a whole game minute switches over */
  const minutesTicked = clock.minutesTicked;
  let weather: WeatherType = prev.weather ?? 'sunny';
  if (clock.newDay) {
    weather = prev.weatherNext ?? rollWeather(day);
  }
  const weatherNext = clock.newDay ? rollWeather(day + 1) : prev.weatherNext;
  const currentDayTime = day * 24 + timeOfDay;

  let money = prev.money;
  const stats = { ...prev.stats };
  let relationships = [...prev.relationships];
  let friends = [...prev.friends];

  // Clone active furniture array so progressive paintings, coding projects, cooking states & growing garden plants update cleanly
  const isVisiting = Boolean(prev.visitingFriendId);
  const activeHouse = getActiveHouse(prev);
  let houseFurniture: PlacedFurniture[] = prev.house.furniture.map((f) => ({
    ...f,
    isOpen: false,
    activeCookingColor: undefined as string | undefined,
    easelState: f.easelState ? { ...f.easelState } : undefined,
    gardenState: f.gardenState ? { ...f.gardenState } : undefined,
    computerState: f.computerState ? { ...f.computerState } : undefined,
    servedMeal: f.servedMeal ? { ...f.servedMeal } : undefined,
  }));

  // Passive natural growth of planted crops in player's house (rain waters crops automatically!)
  if (!isVisiting) {
    for (const pf of houseFurniture) {
      if (pf.gardenState && pf.gardenState.progress < 100) {
        if (weather === 'rain') pf.gardenState.watered = true;
        const rate =
          (pf.gardenState.watered ? CROP_PROGRESS_PER_MINUTE.watered : CROP_PROGRESS_PER_MINUTE.dry) * CROP_SEASON[seasonOf(day)];
        const prevProg = pf.gardenState.progress;
        pf.gardenState.progress = Math.min(100, pf.gardenState.progress + dt * rate);
        if (prevProg < 100 && pf.gardenState.progress >= 100) {
          events.push({
            title: `Врожай дозрів: ${pf.gardenState.cropName}!`,
            subtitle: PRODUCE_MAP[pf.gardenState.crop]
              ? `Для своєї кухні або на продаж за §${pf.gardenState.value}`
              : `Можна зібрати та продати за §${pf.gardenState.value}`,
            kind: 'success',
          });
          const fc = getFurnitureCenterWorld(pf);
          feedbacks.push(
            floatingText('crop', fc.x, 1.3, fc.z, `Врожай готовий! §${pf.gardenState.value}`, '#84cc16')
          );
        }
      }
    }
  }

  // Track Sims currently being targeted by another Sim's social action so they turn to face each other
  const socialPartnerAngles = new Map<string, number>();
  // Track new pregnancies triggered during this tick (carrierId -> pregnancy)
  // Romantic moments of this tick, for partners who may have seen them
  const flirts: Array<{ actorId: string; targetId: string }> = [];
  const quarrels: Array<{ actorId: string; targetId: string }> = [];
  const newlyPregnant = new Map<string, { pregnancy: PregnancyState; partnerName: string }>();
  // Track newborn/infant/toddler care need restorations applied to target baby Sims
  const babyCareDeltas = new Map<string, Partial<SimNeeds>>();
  // Track toddler skill XP gains (solo practice or parent teaching)
  const toddlerSkillXpDeltas = new Map<string, Array<{ skill: ToddlerSkillKey; xp: number }>>();
  // Track infant development milestones unlocked during this tick
  const infantMilestoneUnlocks = new Map<string, InfantMilestoneId[]>();
  // Track students whose daily homework was helped by an adult/elder
  const homeworkHelped = new Map<string, { helperName: string }>();

  const sims = prev.sims.map((sim) => {
    let {
      x,
      z,
      rotationY,
      targetX,
      targetZ,
      currentAction,
      careerLevel,
      careerTitle,
      lastWorkedDay,
      school,
      partTimeJobId,
      partTimeLevel,
      lastPartTimeDay,
    } = sim;
    let path = Array.isArray(sim.path) ? [...sim.path] : [];
    let actionQueue = Array.isArray(sim.actionQueue) ? [...sim.actionQueue] : [];
    let carryingProp = sim.carryingProp ?? null;
    let carryingColor = sim.carryingColor;
    let careerPerformance = sim.careerPerformance ?? 25;
    let careerShiftsAtLevel = sim.careerShiftsAtLevel ?? 0;
    let careerWarning = Boolean(sim.careerWarning);
    let careerProbation = Boolean(sim.careerProbation);
    let { careerTaskProgress, careerDaily, careerVacationDays, careerDaysOff } = sim;
    // What this Sim does during the step, for career tasks (the shared counters are compared at the end)
    const activity: TaskActivity = { counts: {} };
    const countsBefore = {
      meal: stats.mealsCooked,
      painting: stats.paintingsCreated,
      garden: stats.plantsTended,
      chat: stats.socialChats,
      workout: stats.workoutsDone,
      book: stats.booksRead,
      money: stats.moneyEarned,
      skill: stats.skillsLeveled,
    };
    let moodlets = (sim.moodlets ?? []).filter((m) => m.expiresAtDayTime > currentDayTime);
    let memories = sim.memories ?? [];
    const needs = { ...sim.needs, bladder: sim.needs.bladder ?? 85 };
    const skills = copySkills(sim.skills);

    const currentEmotion = getSimEmotion({ ...sim, needs, moodlets }, currentDayTime);

    const simStage = getSimAgeGroup(sim);
    const isElder = simStage === 'elder';
    const isPregnant = Boolean(sim.pregnancy);
    const canWalkFreely = AGE_STAGE_META[simStage].canWalkFreely;

    // Passive need decay: per whole game minute, rates per game hour live in engine/gameTime.ts.
    // A need that the running action is refilling (sleep -> energy, meal -> hunger) does not drop meanwhile.
    const running = isActionRunning(currentAction) ? currentAction : null;
    const atWork =
      running?.hobbyKind === 'work_shift' ||
      running?.hobbyKind === 'outing' ||
      running?.hobbyKind === 'school_day' ||
      running?.hobbyKind === 'daycare' ||
      running?.hobbyKind === 'part_time_shift';
    const asleep = running?.animation === 'sleep';
    const bought = perkDecay(sim);
    for (const [k, v] of Object.entries(traitDecay(sim, timeOfDay))) bought[k as keyof SimNeeds] = (bought[k as keyof SimNeeds] ?? 1) * v;
    for (const [k, v] of Object.entries(illDecay(sim))) bought[k as keyof SimNeeds] = (bought[k as keyof SimNeeds] ?? 1) * v;
    Object.assign(
      needs,
      decayNeeds(needs, minutesTicked, {
        global: decayMult,
        perNeed: {

          ...bought,
          energy: (bought.energy ?? 1) * tiredness(skills.fitness.level) * (isElder ? 1.22 : 1) * (isPregnant ? 1.22 : 1),
          hunger: (bought.hunger ?? 1) * (isPregnant ? 1.35 : 1),
          bladder: (bought.bladder ?? 1) * (isPregnant ? 1.45 : 1),
          hygiene: bought.hygiene ?? 1,
          ...(asleep ? SLEEP_DECAY : {}),
          ...(atWork ? AT_WORK_DECAY : {}),
          // Daycare looks after everything
          ...(running?.hobbyKind === 'daycare'
            ? { hunger: 0, bladder: 0, energy: 0, hygiene: 0, social: 0, fun: 0, comfort: 0 }
            : {}),
        },
        paused: running ? needsRestoredBy(running) : undefined,
      })
    );

    const navHouse: HouseLayout = isVisiting
      ? activeHouse
      : { ...prev.house, furniture: houseFurniture };
    const currentFurnList = navHouse.furniture;

    // Helper to promote next queued action smoothly with fresh A* pathfinding
    const advanceToNextQueued = () => {
      while (actionQueue.length > 0) {
        const next = actionQueue.shift()!;
        if (next.furnitureId && !currentFurnList.some((f) => f.instanceId === next.furnitureId)) {
          continue;
        }
        const prepared = prepareActionStart({ ...sim, x, z }, next, navHouse, prev.sims);
        currentAction = prepared.action;
        targetX = prepared.targetX;
        targetZ = prepared.targetZ;
        path = prepared.path;
        if (next.carryProp) {
          carryingProp = next.carryProp;
          carryingColor = next.carryColor;
        }
        return;
      }
      currentAction = null;
      carryingProp = null;
    };

    // Cancel stale furniture action if furniture was deleted
    if (currentAction?.furnitureId) {
      const stillExists = currentFurnList.some((f) => f.instanceId === currentAction!.furnitureId);
      if (!stillExists) {
        advanceToNextQueued();
      }
    }

    // Track moving target Sim if socializing
    if (currentAction?.socialPayload) {
      const partner = prev.sims.find((other) => other.id === currentAction!.socialPayload!.targetSimId);
      if (!partner || (currentAction.elapsedSec === 0 && inTheWay(prev, navHouse, { ...sim, x, z }, partner))) {
        advanceToNextQueued();
      } else {
        // Somebody on the way is met where they are going
        const goal = partner.path?.length ? { x: partner.targetX, z: partner.targetZ } : partner;
        if (!together(navHouse, path.length ? { x: targetX, z: targetZ } : { x, z }, goal)) {
          // Left the room in the middle of it: the conversation is over. Before it began one goes after them
          const over = currentAction.elapsedSec > 0 && !sameRoom(navHouse, { x, z }, partner);
          const at = over ? null : talkSpot(navHouse, { ...sim, x, z, path }, partner, prev.sims);
          if (at) {
            targetX = at.x;
            targetZ = at.z;
            path = findPathWorld(navHouse, x, z, targetX, targetZ);
          } else advanceToNextQueued();
        }
      }
    }

    // Walking practice: to and fro, the place follows from how long it has been going on
    if (gaitOf(currentAction)) {
      path = [];
      targetX = x;
      targetZ = z;
    }

    // Ensure a valid A* path exists if Sim still needs to travel to target
    const distToGoal = Math.hypot(targetX - x, targetZ - z);
    if (distToGoal > 0.14 && path.length === 0) {
      path = findPathWorld(navHouse, x, z, targetX, targetZ);
    }

    // Follow collision-free A* waypoints smoothly!
    let isWalkingNow = false;
    if ((sim.climbs ?? 0) > 0) {
      // First back to the edge and over it, then on
      isWalkingNow = true;
    } else if (path.length > 0) {
      const simWalkStage = getSimAgeGroup(sim);
      const walkSpeed =
        simWalkStage === 'toddler'
          ? toddlerPace(sim)
          : simWalkStage === 'elder'
          ? 1.6
          : 1.95;
      let remainingStep = walkSpeed * (simWalkStage === 'toddler' ? 1 : paceOf(sim, currentEmotion.id)) * dt * (RUSH[prev.speed] ?? 1);
      while (path.length > 0 && remainingStep > 0.0001) {
        const wp = path[0];
        const wdx = wp.x - x;
        const wdz = wp.z - z;
        const wdist = Math.hypot(wdx, wdz);
        if (Math.abs(wdx) > UP_DX / 2) {
          // The head of the stairs: the same place, counted as the other floor from here on
          x = wp.x;
          z = wp.z;
          path.shift();
          continue;
        }
        if (wdist <= remainingStep + 0.04) {
          x = wp.x;
          z = wp.z;
          remainingStep = Math.max(0, remainingStep - wdist);
          path.shift();
          if (wdist > 0.02) {
            const desiredRot = Math.atan2(wdx, wdz);
            let diff = desiredRot - rotationY;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            rotationY += diff * Math.min(1, dt * 14);
          }
        } else {
          x += (wdx / wdist) * remainingStep;
          z += (wdz / wdist) * remainingStep;
          const desiredRot = Math.atan2(wdx, wdz);
          let diff = desiredRot - rotationY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          rotationY += diff * Math.min(1, dt * 12);
          remainingStep = 0;
          isWalkingNow = true;
        }
      }
      if (path.length === 0) {
        targetX = x;
        targetZ = z;
      } else {
        isWalkingNow = true;
      }
    }

    if (!isWalkingNow && currentAction) {
      // Walk-only queued command finishes immediately upon arrival!
      if (sim.waitsFor === currentAction.id) {
        // engine/privacy.ts lets them go on
      } else if (currentAction.isWalkOnly) {
        advanceToNextQueued();
      } else if (currentAction.elapsedSec === 0 && currentAction.socialPayload && prev.sims.some((o) => o.id === currentAction!.socialPayload!.targetSimId && o.path?.length)) {
        // They are just coming: nobody talks to somebody who walks past
      } else if (waitsForOther(sim, currentAction, prev.sims)) {
        if (currentAction.lookAt) rotationY = Math.atan2(currentAction.lookAt.x - x, currentAction.lookAt.z - z);
      } else {
      const gait = gaitOf(currentAction);
      if (gait) {
        const at = gaitPlace(currentAction, gait);
        x = at.x;
        z = at.z;
        rotationY = at.rot;
        // A target just ahead keeps the legs going
        targetX = x + (gait.dir ? Math.sin(at.rot) * 0.2 : 0);
        targetZ = z + (gait.dir ? Math.cos(at.rot) * 0.2 : 0);
      }
      // Face target furniture (or looked-at TV) or partner Sim
      else
      if (currentAction.lookAt) {
        rotationY = Math.atan2(currentAction.lookAt.x - x, currentAction.lookAt.z - z);
      } else if (currentAction.lookAtFurnitureId || currentAction.furnitureId) {
        const lookId = currentAction.lookAtFurnitureId ?? currentAction.furnitureId;
        const lookFurn = currentFurnList.find((f) => f.instanceId === lookId);
        const furn = currentAction.furnitureId
          ? currentFurnList.find((f) => f.instanceId === currentAction!.furnitureId)
          : undefined;
        if (lookFurn) {
          const fc = getFurnitureCenterWorld(lookFurn);
          const fdx = fc.x - x;
          const fdz = fc.z - z;
          if (Math.hypot(fdx, fdz) > 0.05) {
            rotationY = Math.atan2(fdx, fdz);
          }
        }
        if (furn) {
          // Drive live 3D appliance visuals (open fridge door, sizzling stove pan)
          if (!isVisiting) {
            if (currentAction.hobbyKind === 'cook_fridge') {
              furn.isOpen = true;
            } else if (currentAction.hobbyKind === 'cook_stove') {
              furn.activeCookingColor = currentAction.carryColor ?? '#f97316';
            }
          }
        }
      } else if (currentAction.socialPayload) {
        const partner = prev.sims.find((other) => other.id === currentAction!.socialPayload!.targetSimId);
        if (partner) {
          const fdx = partner.x - x;
          const fdz = partner.z - z;
          if (Math.hypot(fdx, fdz) > 0.05) {
            rotationY = Math.atan2(fdx, fdz);
            socialPartnerAngles.set(partner.id, Math.atan2(-fdx, -fdz));
          }
        }
      }

      // Toddlers learn minute by minute too, best with a grown-up
      const little = currentAction.toddlerSkill;
      if (minutesTicked > 0 && little && currentAction.hobbyKind !== 'toddler_lesson') {
        const teaching = currentAction.hobbyKind === 'teach_toddler';
        const pupil = teaching ? prev.sims.find((s) => s.id === currentAction!.targetSimId) : sim;
        if (pupil) {
          const how = teaching ? 1.5 * (skills.parenting.level >= 5 ? 1.3 : 1) : currentAction.auto ? 0.15 : 0.5;
          const toy = currentAction.lookAtFurnitureId || currentAction.furnitureId ? 1.2 : 1;
          const xp = toddlerXpForMinutes(getToddlerSkillLevel(pupil, little), minutesTicked, how * toy);
          toddlerSkillXpDeltas.set(pupil.id, [...(toddlerSkillXpDeltas.get(pupil.id) ?? []), { skill: little, xp }]);
        }
      }

      // Skills grow with practice time: every game minute of a running activity adds XP,
      // and each level needs longer practice (see practiceHoursForLevel in engine/gameTime.ts)
      if (minutesTicked > 0 && !sim.isVisitor) {
        const working = currentAction.hobbyKind === 'work_shift';
        const schooling = currentAction.hobbyKind === 'school_day';
        const partTiming = currentAction.hobbyKind === 'part_time_shift';
        const partTimeDef = partTiming ? getPartTimeJobDef(partTimeJobId) : undefined;
        const practiced = working
          ? getCareerDef(sim.careerId).primarySkill
          : schooling
          ? 'logic'
          : partTimeDef
          ? partTimeDef.skill
          : practicedSkill(currentAction);
        if (practiced && !working && !schooling && !partTiming) {
          activity.practice = { skill: practiced, minutes: minutesTicked };
        }
        if (practiced) {
          const efficiency = working || schooling || partTiming ? WORK_PRACTICE_EFFICIENCY : 1;
          const pace =
            learningPace({ ...sim, needs, skills }, practiced, {
              emotion: currentEmotion.id,
              sims: prev.sims,
              doubleXp: activeScenario?.rules.doubleXp,
            }).mult *
            studyPace(sim, currentAction, prev.sims) *
            (working || schooling || partTiming ? 1 : speedOf(ratingsOf(houseFurniture.find((f) => f.instanceId === (currentAction!.lookAtFurnitureId ?? currentAction!.furnitureId))).skill));
          for (let m = 0; m < minutesTicked; m++) {
            const gain = xpPerPracticeMinute(skills[practiced].level) * efficiency;
            if (awardSkillXp(sim, skills, practiced, gain, pace, stats, events, feedbacks)) celebrated = true;
          }
        }
      }

      // A work shift lasts until the level's closing hour, however late the Sim arrived
      if (currentAction.hobbyKind === 'work_shift' && currentAction.elapsedSec === 0) {
        const lvl = careerLevelDef({ careerId: sim.careerId, careerLevel });
        currentAction = { ...currentAction, durationSec: Math.max(30, Math.round((lvl.shiftEnd - timeOfDay) * 60)) };
      }

      // Classes end on schedule too, whenever the pupil arrived
      if (currentAction.hobbyKind === 'school_day' && currentAction.elapsedSec === 0) {
        const end = schoolSchedule(sim).endHour;
        currentAction = { ...currentAction, durationSec: Math.max(30, Math.round((end - timeOfDay) * 60)) };
      }

      const things = isVisiting
        ? []
        : houseFurniture.filter((f) => f.instanceId === currentAction!.furnitureId || f.instanceId === currentAction!.lookAtFurnitureId);
      const step = dt * workPace(currentAction, things[0]);
      const nextElapsed = currentAction.elapsedSec + step;
      const frac = Math.min(step, currentAction.durationSec - currentAction.elapsedSec) / currentAction.durationSec;

      // Apply continuous need effects
      const comfort = comfortOf(things.find((f) => f.instanceId === currentAction!.furnitureId));
      const cosy = isVisiting ? 1 : cosyAround({ x, z }, houseFurniture);
      for (const [k, delta] of Object.entries(currentAction.needEffects)) {
        const key = k as keyof typeof needs;
        if (typeof delta === 'number') {
          let adjusted = delta;
          if (key === 'hunger' && delta > 0 && skills.cooking.level >= 5) adjusted *= 1.3;
          if (delta > 0) adjusted *= comfort * needPace(key, currentAction, things) * (key === 'comfort' || key === 'fun' ? cosy : 1);
          needs[key] = Math.max(0, Math.min(100, needs[key] + adjusted * frac));
        }
      }

      // LIVE progressive Easel Painting advancement!
      if (!isVisiting && currentAction.hobbyKind === 'paint_easel' && currentAction.furnitureId) {
        const easel = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
        if (easel) {
          const level = skills.creativity.level;
          if (!easel.easelState) {
            const choice = choosePainting(currentAction, level);
            const seed = Math.floor(Math.random() * 9999) + 1;
            const titles = (PAINTING_STYLES.find((p) => p.id === choice.style) ?? PAINTING_STYLES[0]).titles;
            easel.easelState = {
              ...choice,
              title: titles[seed % titles.length],
              progress: 5,
              skillLevel: level,
              quality: 'nice',
              value: 0,
              painterName: sim.name,
              seed,
            };
          }
          const progressPerSec = 100 / Math.max(3, currentAction.durationSec);
          // Finished, judged and priced only when the painter puts the brush down
          easel.easelState.progress = Math.min(99, easel.easelState.progress + dt * progressPerSec);
          easel.easelState.skillLevel = level;
        }
      }

      // LIVE progressive Computer Programming Project advancement!
      if (!isVisiting && currentAction.hobbyKind === 'code_project' && currentAction.furnitureId) {
        const desk = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
        if (desk) {
          const pType: ProgrammingProjectTypeId =
            currentAction.projectType ?? desk.computerState?.projectType ?? 'landing_page';
          const details = calculateComputerProjectDetails(pType, skills.programming.level);
          if (!desk.computerState) {
            desk.computerState = {
              projectType: pType,
              title: details.title,
              progress: 4,
              skillLevel: skills.programming.level,
              quality: details.quality,
              value: details.value,
              developerName: sim.name,
            };
          }
          const progressPerSec = 100 / Math.max(3, currentAction.durationSec);
          desk.computerState.progress = Math.min(100, desk.computerState.progress + dt * progressPerSec);
          desk.computerState.skillLevel = skills.programming.level;
          desk.computerState.quality = details.quality;
          desk.computerState.value = details.value;
        }
      }

      if (nextElapsed >= currentAction.durationSec) {
        // Complete action!
        if (!sim.isVisitor || sim.isNanny || (isGuest(sim) && currentAction.socialPayload)) {
          // 0. Career Work Shift completion & promotions!
          if (currentAction.hobbyKind === 'work_shift') {
            const career = getCareerDef(sim.careerId);
            const tier = getCareerLevelDef(sim.careerId, careerLevel);
            const fullMin = shiftHours(tier) * 60;
            const payFrac = Math.min(1, currentAction.durationSec / fullMin);
            const late = currentAction.durationSec < fullMin - LATE_AFTER_H * 60 + 1;
            const salary = Math.round(tier.salary * incomeMult * payFrac);
            money += salary;
            stats.moneyEarned += salary;
            lastWorkedDay = day;

            const goodMood = ['confident', 'excited', 'happy'].includes(currentEmotion.id);
            const badMood =
              ['sad', 'stressed', 'angry', 'lonely'].includes(currentEmotion.id) ||
              Object.values(needs).some((v) => v < 20);
            const delta = shiftPerformanceDelta({ goodMood, badMood, late }) + (hasPerk(sim, 'favourite') ? 4 : 0) + (has(sim, 'ambitious') ? 3 : 0);
            const perfBefore = careerPerformance;
            careerPerformance = Math.max(0, Math.min(100, careerPerformance + delta));
            careerShiftsAtLevel += 1;
            if (careerProbation && careerShiftsAtLevel >= PROBATION_SHIFTS) careerProbation = false;
            if (careerWarning && careerPerformance >= PERF.afterDemotion) careerWarning = false;

            const sign = delta >= 0 ? '+' : '−';
            events.push({
              title: `${sim.name.split(' ')[0]} завершив(ла) зміну: +§${salary}`,
              subtitle: `${tier.title} · продуктивність ${sign}${Math.abs(delta)}%${late ? ' (запізнення)' : ''}`,
              kind: 'success',
            });
            feedbacks.push(floatingText('work', x, 2.15, z, `+§${salary} (${tier.title})`, '#34d399'));

            // Promotion: performance, enough shifts at this level and the primary skill, all at once
            const check = promotionCheck(
              { ...sim, careerLevel, careerPerformance, careerShiftsAtLevel, skills },
              prev.lifespan ?? DEFAULT_LIFESPAN
            );
            if (check?.ready) {
              const nextTier = check.next;
              careerLevel += 1;
              careerTitle = nextTier.title;
              careerPerformance = PERF.afterPromotion;
              careerShiftsAtLevel = 0;
              careerTaskProgress = 0;
              const refit = refitDaysOff({ ...sim, careerLevel });
              careerDaysOff = refit.careerDaysOff;
              careerVacationDays = Math.min(VACATION.max, vacationLeft(refit) + VACATION.perPromotion);
              careerWarning = false;
              careerProbation = false;
              const bonus = 150 * nextTier.level;
              money += bonus;
              stats.moneyEarned += bonus;
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'confident', `Підвищення: ${nextTier.title}`, currentDayTime, 8);
              memories = appendMemory(memories, day, `Отримав(ла) підвищення: ${nextTier.title}`, 'confident');
              events.push({
                title: `Підвищення: ${nextTier.title}!`,
                subtitle: `Премія +§${bonus} · §${nextTier.salary}/зміна · ${formatDays(nextTier.workDays)} ${pad2(nextTier.shiftStart)}–${pad2(nextTier.shiftEnd)} · +${VACATION.perPromotion} дні відпустки`,
                kind: 'reward',
              });
              feedbacks.push(floatingText('promo', x, 2.45, z, `★ Підвищення! +§${bonus}`, '#fbbf24'));
            } else if (check && check.perfOk && perfBefore < PERF.promoteAt) {
              const missing = [
                !check.shiftsOk ? `ще ${check.shiftsNeeded - check.shiftsDone} змін` : '',
                !check.skillOk ? `навичка ${check.next.reqSkillLevel}` : '',
                !check.taskOk && check.task ? careerTaskLabel(check.task).toLowerCase() : '',
              ].filter(Boolean);
              events.push({
                title: `Майже підвищення (${check.next.title})`,
                subtitle: `Потрібно: ${missing.join(', ')}`,
                kind: 'info',
              });
            }
          }

          // 1B. Elementary & High School Day Completion (Grades F..A, Homework & Project Turn-in)
          // (rewarded once per game day; the UI also refuses a second visit)
          else if (currentAction.hobbyKind === 'school_day' && school?.attendedDay !== day) {
            const curSchool = ensureSchoolProgress({ ...sim, school });
            const schedule = simStage === 'teen' ? SCHOOL_SCHEDULES.teen : SCHOOL_SCHEDULES.child;
            const goodMood = ['happy', 'confident', 'excited'].includes(currentEmotion.id);
            const badMood = ['sad', 'stressed', 'angry', 'lonely'].includes(currentEmotion.id);
            const late =
              currentAction.durationSec < (schedule.endHour - schedule.startHour - SCHOOL_LATE_AFTER_H) * 60 + 1;
            const hwHandedIn = Boolean(curSchool.homeworkReady);
            const hwMissing = !hwHandedIn && Boolean(curSchool.attendedDay);
            let workingSchool = { ...curSchool };
            let turnedInProjectLabel: string | null = null;
            if (workingSchool.projectProgress >= 100 && workingSchool.projectKind) {
              const pDef = SCHOOL_PROJECTS.find((p) => p.id === workingSchool.projectKind);
              turnedInProjectLabel = pDef?.label ?? 'Шкільний проєкт';
              workingSchool = {
                ...workingSchool,
                projectKind: undefined,
                projectProgress: 0,
                projectCompletedCount: workingSchool.projectCompletedCount + 1,
              };
            }
            const points = schoolPoints(
              schoolDayPoints(curSchool, { goodMood, badMood, late, project: turnedInProjectLabel !== null }),
              prev.lifespan ?? DEFAULT_LIFESPAN
            );
            const res = advanceSchoolGrade(workingSchool, points);
            school = { ...res.school, attendedDay: day, homeworkReady: false, missedInRow: 0 };

            const firstName = sim.name.split(' ')[0];
            if (turnedInProjectLabel) {
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'confident', `Захист проєкту «${turnedInProjectLabel}»`, currentDayTime, 6);
              events.push({
                title: `${firstName} захистив(ла) проєкт «${turnedInProjectLabel}»!`,
                subtitle: `Успішність значно зросла · Оцінка: ${school.grade}`,
                kind: 'reward',
              });
            }

            if (res.gradeImproved) {
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'excited', `Нова оцінка: ${school.grade}!`, currentDayTime, 6);
              if (school.grade === 'A') {
                const scholarship = Math.round(120 * incomeMult);
                money += scholarship;
                stats.moneyEarned += scholarship;
                memories = appendMemory(memories, day, `Став(ла) відмінником(цею) у ${schedule.title.toLowerCase()}`, 'excited');
                events.push({
                  title: `${firstName} — відмінник(ця) (A)!`,
                  subtitle: `Шкільна стипендія +§${scholarship} · ${simStage === 'teen' ? 'Кар’єра дорослого стартує з 2-го рівня!' : 'Чудова підготовка до старшої школи!'}`,
                  kind: 'reward',
                });
              } else {
                events.push({
                  title: `${firstName} підвищив(ла) оцінку до ${school.grade}!`,
                  subtitle: `${schedule.title} · ${getSchoolGradeLabel(school.grade)}`,
                  kind: 'reward',
                });
              }
            } else {
              events.push({
                title: `${firstName} повернувся(лась) зі школи`,
                subtitle: `${schedule.title} · Оцінка ${school.grade} (${points >= 0 ? '+' : '−'}${Math.abs(points)}%)${hwHandedIn ? ' · домашнє зараховано' : hwMissing ? ' · без домашнього' : ''}${late ? ' · запізнення' : ''}`,
                kind: res.gradeDropped ? 'warning' : 'success',
              });
            }
            feedbacks.push(
              floatingText('school', x, 2.15, z, res.gradeImproved ? `★ Оцінка ${school.grade}!` : `🎓 Школа: ${school.grade}`, res.gradeImproved ? '#fbbf24' : '#38bdf8')
            );
          }

          // 1B2. A day at daycare: fed, washed and a little cleverer
          else if (currentAction.hobbyKind === 'daycare') {
            needs.hunger = Math.max(needs.hunger, 80);
            needs.bladder = Math.max(needs.bladder, 85);
            needs.hygiene = Math.max(needs.hygiene, 75);
            needs.social = 95;
            needs.fun = 90;
            const known = ensureToddlerSkills(sim);
            const weakest = (Object.keys(known) as ToddlerSkillKey[])
              .sort((a, b) => known[a].level - known[b].level || known[a].xp - known[b].xp)
              .slice(0, 2);
            toddlerSkillXpDeltas.set(
              sim.id,
              weakest.map((skill) => ({ skill, xp: toddlerXpForMinutes(known[skill].level, 60) }))
            );
            moodlets = appendMoodlet(moodlets, 'happy', 'День у садочку', currentDayTime, 5);
            events.push({
              title: `${sim.name.split(' ')[0]} повернувся(лась) із садочка`,
              subtitle: `Навчався(лась): ${weakest.map((k) => TODDLER_SKILL_META[k].label.toLowerCase()).join(', ')}`,
              kind: 'success',
            });
          }

          // 1C. Teen Part-Time Job Shift Completion (15:00–19:00)
          else if (currentAction.hobbyKind === 'part_time_shift' && lastPartTimeDay !== day) {
            const job = getPartTimeJobDef(partTimeJobId);
            if (job) {
              const curLvl = Math.min(3, Math.max(1, partTimeLevel ?? 1));
              const pay = Math.round(job.salaries[curLvl - 1] * incomeMult);
              money += pay;
              stats.moneyEarned += pay;
              lastPartTimeDay = day;

              const title = job.titles[curLvl - 1];
              const firstName = sim.name.split(' ')[0];
              events.push({
                title: `${firstName} завершив(ла) підробіток: +§${pay}`,
                subtitle: `${job.name} · ${title}`,
                kind: 'success',
              });
              feedbacks.push(floatingText('pt', x, 2.15, z, `+§${pay} (${title})`, '#34d399'));
              moodlets = appendMoodlet(moodlets, 'confident', `Власний заробіток: §${pay}`, currentDayTime, 5);

              // Auto-promotion across teen part-time levels (1 -> 2 -> 3) based on skill level
              const reqSkillForNext = curLvl === 1 ? 2 : 4;
              if (curLvl < 3 && skills[job.skill].level >= reqSkillForNext) {
                partTimeLevel = curLvl + 1;
                const nextTitle = job.titles[partTimeLevel - 1];
                const bonus = Math.round(60 * partTimeLevel * incomeMult);
                money += bonus;
                stats.moneyEarned += bonus;
                celebrated = true;
                events.push({
                  title: `Підвищення на підробітку: ${nextTitle}!`,
                  subtitle: `Премія +§${bonus} · Нова оплата §${job.salaries[partTimeLevel - 1]}/зміна`,
                  kind: 'reward',
                });
              }
            }
          }

          // 1D. Daily Homework Completion
          else if (currentAction.hobbyKind === 'do_homework' && !school?.homeworkReady) {
            const curSchool = ensureSchoolProgress({ ...sim, school });
            const res = advanceSchoolGrade(
              { ...curSchool, homeworkDoneDay: day, homeworkReady: true },
              schoolPoints(SCHOOL_POINTS.homeworkDone, prev.lifespan ?? DEFAULT_LIFESPAN)
            );
            school = res.school;
            // Logic XP was already earned per minute of homework (practicedSkill -> 'logic').
            moodlets = appendMoodlet(moodlets, 'confident', 'Домашнє завдання виконано', currentDayTime, 5);
            feedbacks.push(
              floatingText('hw', x, 2.05, z, res.gradeImproved ? `★ Оцінка ${school.grade}!` : '📘 ДЗ виконано!', '#38bdf8')
            );
            events.push({
              title: `${sim.name.split(' ')[0]} виконав(ла) домашнє завдання`,
              subtitle: `Здасть на наступному уроці · Оцінка ${school.grade} (${Math.round(school.performance)}%)`,
              kind: 'success',
            });
          }

          // 1E. School Project Work Completion (+50% per session; 100% ready for turn-in!)
          else if (currentAction.hobbyKind === 'school_project') {
            const curSchool = ensureSchoolProgress({ ...sim, school });
            const kind = currentAction.schoolProjectKind ?? curSchool.projectKind ?? 'solar_system';
            const projDef = SCHOOL_PROJECTS.find((p) => p.id === kind) ?? SCHOOL_PROJECTS[0];
            const prevProg = curSchool.projectKind === kind ? curSchool.projectProgress : 0;
            const nextProg = Math.min(100, prevProg + 50);
            const res = advanceSchoolGrade(
              { ...curSchool, projectKind: kind, projectProgress: nextProg },
              prevProg >= 100
                ? 0
                : schoolPoints(
                    nextProg >= 100 ? SCHOOL_POINTS.projectReady : SCHOOL_POINTS.projectStep,
                    prev.lifespan ?? DEFAULT_LIFESPAN
                  )
            );
            school = res.school;
            // The project's skill XP was already earned per minute of work (action.skillGain).

            if (nextProg >= 100) {
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'excited', `Проєкт «${projDef.label}» готовий!`, currentDayTime, 6);
              events.push({
                title: `Шкільний проєкт «${projDef.label}» готовий!`,
                subtitle: 'Віднесіть його на наступний урок у школі для великого бонусу до оцінки',
                kind: 'reward',
              });
              feedbacks.push(floatingText('proj', x, 2.15, z, `🧪 Проєкт 100%!`, '#a78bfa'));
            } else {
              feedbacks.push(floatingText('proj', x, 2.05, z, `🧪 ${projDef.label}: ${nextProg}%`, '#a78bfa'));
            }
          }

          // 1F. Parent / Elder Helping Student with Homework
          else if (currentAction.hobbyKind === 'help_homework' && currentAction.targetSimId) {
            const student = prev.sims.find((s) => s.id === currentAction!.targetSimId);
            homeworkHelped.set(currentAction.targetSimId, { helperName: sim.name.split(' ')[0] });
            if (student) {
              const existingRel = getRelationship(relationships, sim.id, student.id);
              const updatedRel: SimRelationship = {
                ...existingRel,
                friendship: Math.min(100, existingRel.friendship + 10),
                trust: Math.min(100, (existingRel.trust ?? 70) + 6),
                lastInteractionLabel: 'Допомога з уроками',
                updatedAt: Date.now(),
              };
              const rIdx = relationships.findIndex((r) => r.pairKey === existingRel.pairKey);
              if (rIdx >= 0) relationships[rIdx] = updatedRel;
              else relationships.push(updatedRel);
            }
            moodlets = appendMoodlet(moodlets, 'happy', 'Допомога з домашнім завданням', currentDayTime, 4);
          }

          // 1. Progressive Easel Painting completion
          else if (!isVisiting && currentAction.hobbyKind === 'paint_easel' && currentAction.furnitureId) {
            const easel = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            if (easel && easel.easelState) {
              easel.easelState.progress = 100;
              const level = skills.creativity.level;
              const quality = rollQuality(level, currentEmotion.id === 'excited');
              const value = paintingPrice(easel.easelState, level, quality, 0.8 + Math.random() * 0.4);
              const best = quality === 'masterpiece';
              easel.easelState.skillLevel = level;
              easel.easelState.quality = quality;
              easel.easelState.value = value;
              stats.paintingsCreated += 1;
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'excited', best ? 'Створено шедевр!' : 'Натхнення від картини', currentDayTime, best ? 24 : 5);
              if (best) {
                memories = appendMemory(memories, day, `Намальовано шедевр «${easel.easelState.title}»`, 'excited');
              }
              events.push({
                title: `${best ? 'Це шедевр' : 'Картину завершено'}: «${easel.easelState.title}»`,
                subtitle: `${QUALITY_LABEL[quality]} · Торкніться мольберта, щоб продати за §${value}`,
                kind: 'reward',
              });
              const fc = getFurnitureCenterWorld(easel);
              feedbacks.push(
                floatingText('art', fc.x, 1.9, fc.z, `${best ? '★ Шедевр!' : 'Готово!'} §${value}`, best ? '#fbbf24' : '#c084fc')
              );
            }
          }

          // 2. Progressive Gardening: Plant / Tend / Harvest
          else if (!isVisiting && currentAction.hobbyKind === 'plant_garden' && currentAction.furnitureId) {
            const bed = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            if (bed) {
              const crop: CropTypeId = currentAction.cropType ?? 'strawberries';
              const details = calculateCropDetails(crop, skills.gardening.level);
              bed.gardenState = {
                crop,
                cropName: details.cropName,
                progress: 14,
                watered: true,
                skillLevel: skills.gardening.level,
                quality: details.quality,
                value: details.value,
              };
              stats.plantsTended += 1;
              const fc = getFurnitureCenterWorld(bed);
              feedbacks.push(
                floatingText('plt', fc.x, 1.2, fc.z, `Посаджено: ${details.cropName}`, '#84cc16')
              );
            }
          } else if (!isVisiting && currentAction.hobbyKind === 'tend_garden' && currentAction.furnitureId) {
            const bed = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            if (bed && bed.gardenState) {
              const details = calculateCropDetails(bed.gardenState.crop, skills.gardening.level);
              bed.gardenState.progress = Math.min(100, bed.gardenState.progress + 38);
              bed.gardenState.watered = true;
              bed.gardenState.skillLevel = skills.gardening.level;
              bed.gardenState.quality = details.quality;
              bed.gardenState.value = details.value;
              stats.plantsTended += 1;
              const fc = getFurnitureCenterWorld(bed);
              feedbacks.push({
                id: `fb_tend_${Date.now()}`,
                worldX: fc.x,
                worldY: 1.25,
                worldZ: fc.z,
                text:
                  bed.gardenState.progress >= 100
                    ? `Врожай дозрів! §${details.value}`
                    : `Ріст ${Math.round(bed.gardenState.progress)}% (+Садівництво)`,
                color: '#84cc16',
                createdAt: performance.now(),
              });
            }
          } else if (!isVisiting && currentAction.hobbyKind === 'harvest_garden' && currentAction.furnitureId) {
            const bed = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            if (bed && bed.gardenState) {
              const details = calculateCropDetails(bed.gardenState.crop, skills.gardening.level);
              const kept = currentAction.keepCrop ? PRODUCE_MAP[bed.gardenState.crop] : undefined;
              const salePrice = kept ? 0 : Math.round(details.value * incomeMult * (holidayOn(day)?.id === 'harvest' ? 2 : 1));
              money += salePrice;
              stats.moneyEarned += salePrice;
              stats.plantsTended += 1;
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'happy', 'Щедрий врожай', currentDayTime, 4);
              // What is kept goes into the bag: engine/food.ts
              if (!kept) events.push({
                title: `Врожай продано: +§${salePrice}`,
                subtitle: `${details.cropName} (${details.qualityLabel}) · Грядка готова до нової посадки`,
                kind: 'reward',
              });
              const fc = getFurnitureCenterWorld(bed);
              feedbacks.push(
                floatingText('harv', fc.x, 1.35, fc.z, kept ? `+${BASKET} ${kept.icon}` : `+§${salePrice} (${details.qualityLabel})`, '#34d399')
              );
              bed.gardenState = undefined;
            }
          }

          // 2B. Progressive Computer Programming Project completion!
          else if (!isVisiting && currentAction.hobbyKind === 'code_project' && currentAction.furnitureId) {
            const desk = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            if (desk && desk.computerState) {
              desk.computerState.progress = 100;
              activity.counts.project = 1;
              const details = calculateComputerProjectDetails(
                desk.computerState.projectType,
                skills.programming.level
              );
              const updatedDetails = calculateComputerProjectDetails(
                desk.computerState.projectType,
                skills.programming.level
              );
              desk.computerState.skillLevel = skills.programming.level;
              desk.computerState.quality = updatedDetails.quality;
              desk.computerState.value = updatedDetails.value;
              celebrated = true;
              moodlets = appendMoodlet(moodlets, 'confident', `Проєкт «${desk.computerState.title}» готовий`, currentDayTime, 5);
              if (updatedDetails.quality === 'hit') {
                memories = appendMemory(memories, day, `Створено ІТ-хіт «${desk.computerState.title}»`, 'excited');
              }
              events.push({
                title: `ІТ-проєкт завершено: «${desk.computerState.title}»`,
                subtitle: `${updatedDetails.qualityLabel} · Торкніться ПК, щоб продати за §${updatedDetails.value}`,
                kind: 'reward',
              });
              const fc = getFurnitureCenterWorld(desk);
              feedbacks.push(
                floatingText('code', fc.x, 1.85, fc.z, `100% Готово! §${updatedDetails.value}`, '#06b6d4')
              );
            }
          }

          // 2C. Multi-Step Realistic Cooking & Dining Chain!
          else if (!isVisiting && currentAction.hobbyKind === 'cook_fridge') {
            const recipe = MEAL_RECIPES.find((r) => r.id === currentAction!.recipeId) ?? MEAL_RECIPES[0];
            if (currentAction.moneyDelta && currentAction.moneyDelta < 0) {
              money = Math.max(0, money + currentAction.moneyDelta);
            }
            carryingProp = 'ingredients';
            carryingColor = recipe.dishColor;
            feedbacks.push(floatingText('fr', x, 2.0, z, `Продукти взято`, '#38bdf8'));
          } else if (!isVisiting && currentAction.hobbyKind === 'cook_prep') {
            const recipe = MEAL_RECIPES.find((r) => r.id === currentAction!.recipeId) ?? MEAL_RECIPES[0];
            if (!recipe.needsStove) {
              // Cold dish like salad is ready right after counter prep!
              stats.mealsCooked += 1;
              carryingProp = 'plate';
              carryingColor = recipe.dishColor;
            } else {
              carryingProp = 'ingredients';
              carryingColor = recipe.dishColor;
            }
          } else if (!isVisiting && currentAction.hobbyKind === 'cook_stove') {
            const recipe = MEAL_RECIPES.find((r) => r.id === currentAction!.recipeId) ?? MEAL_RECIPES[0];
            stats.mealsCooked += 1;
            carryingProp = 'plate';
            carryingColor = recipe.dishColor;
            feedbacks.push(floatingText('st', x, 2.05, z, `Готово: ${recipe.label}!`, '#f59e0b'));
          } else if (!isVisiting && currentAction.hobbyKind === 'serve_meal' && currentAction.furnitureId) {
            const table = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
            const recipe = MEAL_RECIPES.find((r) => r.id === currentAction!.recipeId) ?? MEAL_RECIPES[0];
            if (table) {
              const mealQuality: 'home' | 'tasty' | 'chef' =
                skills.cooking.level >= 7 ? 'chef' : skills.cooking.level >= 4 ? 'tasty' : 'home';
              // What was still standing there goes into the fridge
              if (table.servedMeal && !table.servedMeal.isBirthdayCake) {
                const kept = storeMeal(houseFurniture, table.servedMeal);
                if (kept.stored) kept.furniture.forEach((f, i) => f.leftovers !== houseFurniture[i].leftovers && (houseFurniture[i].leftovers = f.leftovers));
              }
              table.servedMeal = {
                cookedAt: currentDayTime,
                recipeId: recipe.id,
                dishName: recipe.label,
                color: recipe.dishColor,
                servingsLeft: recipe.servings,
                quality: mealQuality,
                hungerRestore:
                  mealQuality === 'chef'
                    ? Math.min(100, recipe.hungerRestore + 18)
                    : mealQuality === 'tasty'
                    ? Math.min(100, recipe.hungerRestore + 10)
                    : recipe.hungerRestore,
                isBirthdayCake: recipe.isBirthdayCake ? true : undefined,
                candlesLit: recipe.isBirthdayCake ? true : undefined,
              };
              const fc = getFurnitureCenterWorld(table);
              if (recipe.isBirthdayCake) {
                events.push({
                  title: 'Святковий торт готовий!',
                  subtitle: 'Натисніть на торт на столі, щоб задути свічки на день народження',
                  kind: 'reward',
                });
              }
              feedbacks.push(
                floatingText('srv', fc.x, 1.5, fc.z, recipe.isBirthdayCake ? '🎂 Торт зі свічками готовий!' : `Подано на стіл (${recipe.servings} порц.)`, '#fbbf24')
              );
            }
            carryingProp = null;
          } else if (currentAction.hobbyKind === 'eat_meal') {
            if (!isVisiting && currentAction.furnitureId && !currentAction.leftover) {
              const table = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
              if (table?.servedMeal) {
                const nextServings = table.servedMeal.servingsLeft - 1;
                table.servedMeal =
                  nextServings > 0 ? { ...table.servedMeal, servingsLeft: nextServings } : undefined;
              }
            }
            carryingProp = null;
            // How it tasted: engine/food.ts
            if (isVisiting) moodlets = appendMoodlet(moodlets, 'happy', 'Смачний домашній обід', currentDayTime, 4);
            feedbacks.push(floatingText('eat', x, 2.0, z, `Смачно! +Ситість`, '#34d399'));
          }

          // 2D. A finished phone call (the other side may be anywhere)
          else if (currentAction.hobbyKind === 'phone_call' && currentAction.targetSimId) {
            const contact = getContact({ ...prev, relationships, friends }, sim, currentAction.targetSimId, (a, b) => getRelationship(relationships, a, b));
            if (contact) {
              const res = applyRemote('phone_call', contact.rel, sim, contact.sim, {
                day,
                dayTime: currentDayTime,
                lifespan: prev.lifespan ?? DEFAULT_LIFESPAN,
              });
              const rel: SimRelationship = { ...res.rel, lastInteractionLabel: 'Телефонна розмова', updatedAt: Date.now() };
              const at = relationships.findIndex((r) => r.pairKey === rel.pairKey);
              if (at >= 0) relationships[at] = rel;
              else relationships.push(rel);
              if (contact.friend) friends = syncFriend(friends, contact.friend.id, relationships);
              stats.socialChats += 1;
              events.push({
                title: `${contact.sim.name.split(' ')[0]}: «${newsOf(contact.sim, day)}»`,
                subtitle: res.note ?? (res.friendship > 0 ? `Гарна розмова · дружба +${String(res.friendship).replace('.', ',')}` : 'Сьогодні вже наговорилися'),
                kind: 'info',
              });
            }
          }

          // 3. Sim-to-Sim Social Interaction Completion (Friendship, Romance, Trust, Dating, Marriage, Breakup)
          else if (currentAction.socialPayload) {
            const payload = currentAction.socialPayload;
            const { targetSimId, tone, triggersEmotion } = payload;
            const partner = prev.sims.find((other) => other.id === targetSimId);
            if (partner && !awayPlace(partner)) {
              const existingRel = getRelationship(relationships, sim.id, partner.id);
              const oldStatus = getRelationshipStatus(existingRel.friendship, existingRel.romance);
              const romanceAllowed = canSimsRomance(sim, partner, existingRel);
              const act: SocialAct = {
                id: payload.defId ?? 'chat',
                tone,
                friendshipDelta: payload.friendshipDelta,
                romanceDelta: romanceAllowed ? payload.romanceDelta : 0,
                trustDelta: payload.trustDelta,
                topic: payload.topic,
                isBreakup: payload.isBreakup,
                setsFamilyRole: payload.setsFamilyRole,
              };
              const outcome = applySocial(existingRel, sim, partner, act, {
                day,
                dayTime: currentDayTime,
                lifespan: prev.lifespan ?? DEFAULT_LIFESPAN,
                actorMood: currentEmotion.id,
                targetMood: getSimEmotion(partner, currentDayTime).id,
                charisma: skills.charisma.level,
                roll: Math.random(),
              });
              const accepted = outcome.result === 'ok';
              const setsFamilyRole = accepted ? payload.setsFamilyRole : undefined;
              const isBreakup = payload.isBreakup;
              const fDelta = outcome.friendship;
              const rDelta = outcome.romance;
              const nextFriendship = Math.round(outcome.rel.friendship);
              const nextRomance = Math.round(outcome.rel.romance);
              const nextTrust = outcome.rel.trust ?? 50;
              const newStatus = getRelationshipStatus(outcome.rel.friendship, outcome.rel.romance);
              if (accepted && payload.cost) money = Math.max(0, money - payload.cost);

              const show = (v: number) => `${v > 0 ? '+' : ''}${String(v).replace('.', ',')}`;
              const parts: string[] = [];
              if (outcome.note) parts.push(outcome.note);
              if (fDelta !== 0) parts.push(`${show(fDelta)} дружба`);
              if (rDelta !== 0) parts.push(`${show(rDelta)} ♥`);
              if (parts.length === 0) parts.push('На сьогодні досить');
              const deltaText = parts.join(' · ');

              const updatedRel: SimRelationship = {
                ...outcome.rel,
                lastInteractionLabel: currentAction.label,
                lastDeltaText: deltaText,
                updatedAt: Date.now(),
              };

              if (tone === 'romantic' && !payload.isBellyTalk && accepted) {
                flirts.push({ actorId: sim.id, targetId: partner.id });
              }

              const idx = relationships.findIndex((r) => r.pairKey === existingRel.pairKey);
              if (idx >= 0) {
                relationships[idx] = updatedRel;
              } else {
                relationships.push(updatedRel);
              }

              const neighbour = partner.visitorFriendId ?? sim.visitorFriendId;
              if (neighbour) {
                friends = syncFriend(friends, neighbour, relationships);
              }

              // Apply triggered emotion moodlet
              if (tone === 'conflict' && fDelta < 0) quarrels.push({ actorId: sim.id, targetId: partner.id });
              if (existingRel.quarrelAt !== undefined && outcome.rel.quarrelAt === undefined && fDelta > 0) {
                events.push({
                  title: `${sim.name.split(' ')[0]} і ${partner.name.split(' ')[0]} помирилися`,
                  subtitle: deltaText,
                  kind: 'success',
                });
              }
              if (outcome.result === 'refused') {
                moodlets = appendMoodlet(moodlets, 'sad', 'Відмова', currentDayTime, 3);
                events.push({
                  title: `${partner.name.split(' ')[0]} відмовляє`,
                  subtitle: `${outcome.note} · спробуйте завтра`,
                  kind: 'warning',
                });
              }
              if (triggersEmotion && accepted) {
                moodlets = appendMoodlet(moodlets, triggersEmotion, currentAction.label, currentDayTime, 4.5);
              }

              // Record major relationship milestones in memories & notifications
              const partnerFirst = partner.name.split(' ')[0];
              if (setsFamilyRole === 'spouse') {
                // Only worth asking when a neighbour is involved or other adults share the home
                if (
                  sim.isVisitor || partner.isVisitor ||
                  prev.sims.some((s) => !s.isVisitor && s.id !== sim.id && s.id !== partner.id && isGrownUp(s))
                )
                  housingChoice = { simId: sim.id, partnerId: partner.id, wedding: true };
                celebrated = true;
                memories = appendMemory(memories, day, `Весілля з ${partner.name}!`, 'romantic');
                events.push({
                  title: `Весілля: ${sim.name.split(' ')[0]} і ${partnerFirst} одружилися!`,
                  subtitle: 'Створено нову сім’ю у «Дім Мрій»',
                  kind: 'reward',
                });
              } else if (setsFamilyRole === 'fiance') {
                celebrated = true;
                memories = appendMemory(memories, day, `Заручини з ${partner.name}`, 'romantic');
                events.push({
                  title: `Заручини: ${sim.name.split(' ')[0]} і ${partnerFirst}!`,
                  subtitle: 'Весілля з гостями плануйте в телефоні: «Організувати подію»',
                  kind: 'reward',
                });
              } else if (setsFamilyRole === 'partner') {
                celebrated = true;
                memories = appendMemory(memories, day, `Почали зустрічатися з ${partner.name}`, 'romantic');
                events.push({
                  title: `${sim.name.split(' ')[0]} і ${partnerFirst} тепер пара!`,
                  subtitle: 'Стосунки перейшли на новий рівень',
                  kind: 'reward',
                });
              } else if (isBreakup) {
                memories = appendMemory(memories, day, `Розставання з ${partner.name}`, 'sad');
                events.push({
                  title: `${sim.name.split(' ')[0]} і ${partnerFirst} розсталися`,
                  subtitle: 'Романтичні стосунки завершено',
                  kind: 'warning',
                });
              }

              // Romantic "Try for Baby" conception
              if (currentAction.socialPayload.triggersPregnancy && accepted) {
                const householdCount = prev.sims.filter((s) => !s.isVisitor).length;
                const check = canTryForBaby(sim, partner, updatedRel, householdCount);
                if (check.allowed) {
                  const carrier = pickCarrierForBaby(sim, partner);
                  const otherParent = carrier.id === sim.id ? partner : sim;
                  const curLifespan = prev.lifespan ?? DEFAULT_LIFESPAN;
                  const preg = {
                    ...createPregnancyState(otherParent, currentDayTime, curLifespan),
                    babies: expectsTwins(householdCount) ? 2 : undefined,
                  };
                  newlyPregnant.set(carrier.id, { pregnancy: preg, partnerName: otherParent.name });
                  celebrated = true;
                  moodlets = appendMoodlet(moodlets, 'excited', 'Очікування малюка!', currentDayTime, 12);
                  memories = appendMemory(
                    memories,
                    day,
                    `Чудова новина: чекаємо на дитину (${partner.name})`,
                    'excited'
                  );
                  events.push({
                    title: `Чудова новина: ${carrier.name.split(' ')[0]} вагітна!`,
                    subtitle: `Малюк з’явиться приблизно через ${String(preg.durationDays).replace('.', ',')} дн.`,
                    kind: 'reward',
                  });
                  feedbacks.push(
                    floatingText('preg', carrier.x, 2.35, carrier.z, '👶 Чекаємо малюка!', '#f9a8d4')
                  );
                }
              }

              if (currentAction.socialPayload.isBellyTalk) {
                moodlets = appendMoodlet(moodlets, 'happy', 'Теплі миті з малюком', currentDayTime, 5);
                feedbacks.push(
                  floatingText('belly', partner.x, 2.2, partner.z, '💛 Малюк штовхається!', '#fbcfe8')
                );
              }

              const midX = (x + partner.x) / 2;
              const midZ = (z + partner.z) / 2;
              feedbacks.push({
                id: `fb_soc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                worldX: midX,
                worldY: 2.15,
                worldZ: midZ,
                text: deltaText || currentAction.label,
                color:
                  tone === 'romantic'
                    ? '#fb7185'
                    : tone === 'conflict'
                    ? '#f97316'
                    : '#34d399',
                createdAt: performance.now(),
              });

              if (newStatus.label !== oldStatus.label && !(tone === 'conflict' && fDelta < 0)) {
                celebrated = celebrated || fDelta > 0;
                if (newStatus.label === 'Найкращі друзі') {
                  memories = appendMemory(memories, day, `Стали найкращими друзями з ${partnerFirst}`, 'happy');
                }
                events.push({
                  title: `${sim.name.split(' ')[0]} і ${partnerFirst}: тепер «${newStatus.label}»!`,
                  subtitle: `Дружба ${nextFriendship}% · Довіра ${nextTrust}%`,
                  kind: fDelta > 0 ? 'reward' : 'warning',
                });
              } else if (newStatus.romanceLabel && rDelta > 0 && newStatus.romanceLabel !== oldStatus.romanceLabel) {
                celebrated = true;
                events.push({
                  title: `♥ ${sim.name.split(' ')[0]} і ${partnerFirst}: «${newStatus.romanceLabel}»!`,
                  subtitle: `Романтика ${nextRomance}%`,
                  kind: 'reward',
                });
              }

              stats.socialChats += 1;
            }
          }

          // 4. Standard Furniture & Solo Self-Interaction Completion
          else {
            if (currentAction.selfMoodlet) {
              moodlets = appendMoodlet(
                moodlets,
                currentAction.selfMoodlet.emotion,
                currentAction.selfMoodlet.label,
                currentDayTime,
                currentAction.selfMoodlet.durationHours
              );
              feedbacks.push(floatingText('self', x, 2.15, z, currentAction.selfMoodlet.label, '#34d399'));
            }

            if (currentAction.animation === 'dance' || currentAction.animation === 'swim') {
              moodlets = appendMoodlet(moodlets, 'excited', currentAction.label, currentDayTime, 3.5);
            } else if (currentAction.animation === 'wash' && (currentAction.needEffects.comfort ?? 0) >= 25) {
              moodlets = appendMoodlet(moodlets, 'happy', 'Розслаблення після спа', currentDayTime, 3.5);
            }

            if (currentAction.moneyDelta) {
              let amount = currentAction.moneyDelta;
              if (amount > 0) {
                if (currentAction.skillGain?.skill === 'creativity' && skills.creativity.level >= 5) amount *= 1.5;
                if (currentAction.skillGain?.skill === 'logic' && skills.logic.level >= 5) amount *= 1.4;
                if (currentAction.skillGain?.skill === 'programming' && skills.programming.level >= 4) amount *= 1.45;
                if (currentAction.skillGain?.skill === 'music') amount *= musicPay(skills.music.level);
                if (currentAction.skillGain?.skill === 'gardening' && skills.gardening.level >= 5) amount += 100;
                amount = Math.round(amount * incomeMult);
                stats.moneyEarned += amount;
              }
              money = Math.max(0, money + amount);
              if (amount > 0) {
                events.push({
                  title: `+§${amount} отримано`,
                  subtitle: currentAction.label,
                  kind: 'success',
                });
                feedbacks.push(floatingText('mon', x, 2.1, z, `+§${amount}`, '#34d399'));
              }
            }

            if (currentAction.statKey) {
              stats[currentAction.statKey] += 1;
            }

            // Mailbox: collect today's mail
            if (currentAction.id.startsWith('collect_mail_') && currentAction.furnitureId) {
              const box = isVisiting
                ? undefined
                : houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
              if (!box) {
                events.push({ title: 'Це чужа скринька', subtitle: 'Пошту можна забирати лише вдома', kind: 'info' });
              } else if (!hasMailWaiting(box.lastMailDay, day, timeOfDay)) {
                events.push({
                  title: 'Пошти ще немає',
                  subtitle: `Нова пошта щодня о ${MAIL_ARRIVAL_HOUR}:00`,
                  kind: 'info',
                });
              } else {
                box.lastMailDay = day;
                const roll = Math.random();
                if (roll < 0.3) {
                  events.push({ title: 'Реклама в скриньці', subtitle: 'Знижки на меблі, піца, йога для котів', kind: 'info' });
                } else if (roll < 0.55) {
                  const gift = Math.round((60 + Math.random() * 160) * incomeMult);
                  money += gift;
                  stats.moneyEarned += gift;
                  events.push({ title: `Чек у листі: +§${gift}`, subtitle: 'Приємний сюрприз у пошті', kind: 'success' });
                  feedbacks.push(floatingText('mail', x, 2.1, z, `+§${gift}`, '#34d399'));
                } else if (roll < 0.8) {
                  needs.social = Math.min(100, needs.social + 12);
                  moodlets = appendMoodlet(moodlets, 'happy', 'Лист від друга', currentDayTime, 4);
                  events.push({ title: 'Лист від друга', subtitle: `${sim.name.split(' ')[0]} усміхається`, kind: 'info' });
                } else {
                  events.push({ title: 'Рекламні листівки', subtitle: 'Нічого цікавого сьогодні', kind: 'info' });
                }
              }
            }

            // Elder overexertion check on intense workouts
            if (isElder && currentAction.animation === 'workout' && needs.energy < 28) {
              moodlets = appendMoodlet(moodlets, 'stressed', 'Перевтома — потрібен відпочинок', currentDayTime, 4);
              events.push({
                title: `${sim.name.split(' ')[0]} перевтомився(лась)`,
                subtitle: 'У літньому віці краще берегти сили та відпочивати',
                kind: 'warning',
              });
            }

            // Memorial urn reflection
            if (
              (currentAction.id.startsWith('mourn_memorial_') ||
                currentAction.id.startsWith('recall_memories_')) &&
              currentAction.furnitureId
            ) {
              const urn = currentFurnList.find((f) => f.instanceId === currentAction!.furnitureId);
              const who = urn?.memorialSimName ? ` ${urn.memorialSimName}` : '';
              const isWarm = currentAction.id.startsWith('recall_memories_');
              moodlets = appendMoodlet(
                moodlets,
                isWarm ? 'happy' : 'sad',
                isWarm ? `Теплі спогади${who ? `: ${who.trim()}` : ''}` : `Пам’ять про близьких`,
                currentDayTime,
                4
              );
              if (urn?.memorialEpitaph) {
                events.push({
                  title: urn.memorialSimName ?? 'Пам’ятна урна',
                  subtitle: urn.memorialEpitaph,
                  kind: 'info',
                });
              }
            }

            // Birthday cake candles: extinguishes candles on the table & triggers celebratory stage advancement!
            if (currentAction.hobbyKind === 'blow_candles' || currentAction.id.startsWith('blow_candles_')) {
              if (!isVisiting && currentAction.furnitureId) {
                const cakeTable = houseFurniture.find((f) => f.instanceId === currentAction!.furnitureId);
                if (cakeTable?.servedMeal?.isBirthdayCake) {
                  cakeTable.servedMeal = { ...cakeTable.servedMeal, candlesLit: false };
                }
              }
              const curLifespan = prev.lifespan ?? DEFAULT_LIFESPAN;
              // A cake only ages a Sim up when their birthday is near; otherwise it is just a party
              const birthdayNear = isBirthdayNear(sim, curLifespan);
              const grown = birthdayNear && transitionSimToNextStage(
                { ...sim, careerLevel, careerTitle, skills, moodlets, memories },
                curLifespan
              );
              if (grown) {
                sim = { ...sim, ...grown.updated };
                // The Sim is written back with the local `skills` clone, so carry over any stage bonus
                for (const [k, v] of Object.entries(grown.updated.skills ?? {})) {
                  skills[k as SkillKey] = { ...v };
                }
                careerLevel = grown.updated.careerLevel ?? careerLevel;
                careerTitle = grown.updated.careerTitle;
                school = grown.updated.school;
                partTimeJobId = grown.updated.partTimeJobId;
                partTimeLevel = grown.updated.partTimeLevel;
                celebrated = true;
                moodlets = appendMoodlet(moodlets, 'excited', 'Святковий день народження!', currentDayTime, 8);
                memories = appendMemory(
                  memories,
                  day,
                  `День народження: новий етап «${AGE_STAGE_META[grown.toStage].label}»`,
                  'excited'
                );
                events.push({ title: grown.headline, subtitle: grown.detail, kind: 'reward' });
                feedbacks.push(
                  floatingText('bday', x, 2.3, z, `★ ${AGE_STAGE_META[grown.toStage].label}!`, '#fbbf24')
                );
              } else {
                celebrated = true;
                const isElder = getSimAgeGroup(sim) === 'elder';
                moodlets = appendMoodlet(moodlets, 'happy', isElder ? 'Золотий ювілей!' : 'Святкова вечірка', currentDayTime, 8);
                events.push({
                  title: isElder ? `${sim.name.split(' ')[0]} святкує ювілей!` : `${sim.name.split(' ')[0]} задуває свічки`,
                  subtitle: isElder
                    ? 'Свічки задуто з теплим побажанням для всієї родини'
                    : 'Чудове свято! Новий вік прийде, коли наблизиться день народження',
                  kind: 'reward',
                });
              }
            }

            // Newborn & Infant care completion (feed, diaper, rock, crib_rock, smile, coo, tummy_time, first_food)
            if (currentAction.hobbyKind === 'baby_care' && currentAction.targetSimId) {
              const baby = prev.sims.find((s) => s.id === currentAction!.targetSimId);
              const kind = currentAction.babyCareKind ?? 'coo';
              const delta: Partial<SimNeeds> =
                kind === 'feed'
                  ? { hunger: 65, social: 18, comfort: 12 }
                  : kind === 'first_food'
                  ? { hunger: 85, social: 20, fun: 16, comfort: 14 }
                  : kind === 'tummy_time'
                  ? { fun: 34, social: 26, comfort: 12, energy: -8 }
                  : kind === 'diaper'
                  ? { hygiene: 85, bladder: 82, comfort: 22 }
                  : kind === 'rock'
                  ? { energy: 55, social: 22, comfort: 26, fun: 16 }
                  : kind === 'crib_rock'
                  ? { energy: 46, comfort: 24, social: 16, fun: 10 }
                  : kind === 'smile'
                  ? { social: 32, fun: 30, comfort: 12 }
                  : { social: 44, fun: 34, comfort: 14 };
              const prevDelta = babyCareDeltas.get(currentAction.targetSimId) ?? {};
              const merged: Partial<SimNeeds> = { ...prevDelta };
              (Object.keys(delta) as Array<keyof SimNeeds>).forEach((k) => {
                merged[k] = (merged[k] ?? 0) + (delta[k] ?? 0) * ((delta[k] ?? 0) > 0 && skills.parenting.level >= 3 ? 1.2 : 1);
              });
              babyCareDeltas.set(currentAction.targetSimId, merged);

              if (baby && !sim.isNanny) {
                const existingRel = getRelationship(relationships, sim.id, baby.id);
                const updatedRel: SimRelationship = {
                  ...existingRel,
                  friendship: Math.min(100, existingRel.friendship + 8),
                  trust: Math.min(100, (existingRel.trust ?? 70) + 5),
                  lastInteractionLabel: currentAction.label,
                  updatedAt: Date.now(),
                };
                const rIdx = relationships.findIndex((r) => r.pairKey === existingRel.pairKey);
                if (rIdx >= 0) relationships[rIdx] = updatedRel;
                else relationships.push(updatedRel);

                // Unlock Infant development milestones!
                if (getSimAgeGroup(baby) === 'infant') {
                  if (kind === 'tummy_time') {
                    const nextMs = getNextMotorMilestone(baby);
                    if (nextMs) {
                      const list = infantMilestoneUnlocks.get(baby.id) ?? [];
                      list.push(nextMs);
                      infantMilestoneUnlocks.set(baby.id, list);
                    }
                  } else if (kind === 'first_food') {
                    const list = infantMilestoneUnlocks.get(baby.id) ?? [];
                    list.push('first_puree');
                    infantMilestoneUnlocks.set(baby.id, list);
                  }
                }

                const careMsg =
                  kind === 'feed'
                    ? '🍼 Малюк ситий!'
                    : kind === 'first_food'
                    ? '🥣 Смачне перше пюре!'
                    : kind === 'tummy_time'
                    ? '🤸 Вправа на животику!'
                    : kind === 'diaper'
                    ? '🧷 Підгузок чистий!'
                    : kind === 'rock'
                    ? '🤱 Заколисано на руках!'
                    : kind === 'crib_rock'
                    ? '🛏️ Заколисано в ліжечку!'
                    : kind === 'smile'
                    ? '😊 Тепла усмішка малюку!'
                    : '💛 Малюк усміхається!';
                feedbacks.push(floatingText('care', baby.x, 1.35, baby.z, careMsg, '#f9a8d4'));
              }
              moodlets = appendMoodlet(moodlets, 'happy', 'Турбота про малюка', currentDayTime, 4);
            }

            // Parent teaching a Toddler (walking, talking, potty, thinking, imagination)
            if (
              currentAction.hobbyKind === 'teach_toddler' &&
              currentAction.targetSimId &&
              currentAction.toddlerSkill
            ) {
              const toddler = prev.sims.find((s) => s.id === currentAction!.targetSimId);
              const tSkill = currentAction.toddlerSkill;
              const teachNeedDelta: Partial<SimNeeds> =
                tSkill === 'potty'
                  ? { bladder: 90, hygiene: 28, social: 14, comfort: 16 }
                  : tSkill === 'walking'
                  ? { fun: 26, social: 28, comfort: 10 }
                  : tSkill === 'talking'
                  ? { social: 36, fun: 22, comfort: 12 }
                  : { fun: 32, social: 24, comfort: 16 };
              const prevDelta = babyCareDeltas.get(currentAction.targetSimId) ?? {};
              const merged: Partial<SimNeeds> = { ...prevDelta };
              (Object.keys(teachNeedDelta) as Array<keyof SimNeeds>).forEach((k) => {
                merged[k] = (merged[k] ?? 0) + (teachNeedDelta[k] ?? 0);
              });
              babyCareDeltas.set(currentAction.targetSimId, merged);

              if (toddler) {
                const existingRel = getRelationship(relationships, sim.id, toddler.id);
                const updatedRel: SimRelationship = {
                  ...existingRel,
                  friendship: Math.min(100, existingRel.friendship + 10),
                  trust: Math.min(100, (existingRel.trust ?? 72) + 6),
                  lastInteractionLabel: currentAction.label,
                  updatedAt: Date.now(),
                };
                const rIdx = relationships.findIndex((r) => r.pairKey === existingRel.pairKey);
                if (rIdx >= 0) relationships[rIdx] = updatedRel;
                else relationships.push(updatedRel);

                feedbacks.push(
                  floatingText('teach', toddler.x, 1.65, toddler.z, `+${TODDLER_SKILL_META[tSkill].label}`, TODDLER_SKILL_META[tSkill].color)
                );
              }
              moodlets = appendMoodlet(moodlets, 'happy', 'Виховання малюка', currentDayTime, 4);
            }

            // Solo Toddler skill practice (potty, blocks, solo walking/talking/imagination)
            if (currentAction.hobbyKind === 'toddler_practice' && currentAction.toddlerSkill) {
              const tSkill = currentAction.toddlerSkill;
              feedbacks.push(
                floatingText('tprac', x, 1.5, z, `+${TODDLER_SKILL_META[tSkill].label}`, TODDLER_SKILL_META[tSkill].color)
              );
            }
          }
        }
        // Automatically promote next action in the Sim's Action Queue!
        advanceToNextQueued();
      } else {
        currentAction = { ...currentAction, elapsedSec: nextElapsed };
      }
      }
    } else if (!isWalkingNow && !currentAction && actionQueue.length > 0) {
      advanceToNextQueued();
    } else if (!isWalkingNow && !currentAction && canWalkFreely && !sim.isNanny && !sim.isDaycareTeacher && !sim.isDoctor && !sim.isBurglar && !sim.customer && sim.venueRole !== 'staff' && !prev.sims.some((o) => o.currentAction?.elapsedSec && o.currentAction.socialPayload?.targetSimId === sim.id)) {
      // (Whoever is being talked to stays and listens)
      const inOrder = isVisiting ? navHouse : usableHouse(prev, navHouse);
      // Without stairs the other floor might as well not exist
      let within: HouseLayout | undefined;
      const usable = (): HouseLayout => {
        if (within) return within;
        const open = reachableFrom(navHouse, x, z);
        return (within = { ...inOrder, furniture: inOrder.furniture.filter((f) => reachesFurniture(navHouse, f, open)) });
      };
      // Emotion- & need-aware autonomy (only when completely idle with empty queue!)
      const lowestNeed = (Object.entries(needs) as Array<[keyof typeof needs, number]>).sort((a, b) => a[1] - b[1])[0];
      // Before going out they eat and freshen up even when it is not urgent yet; late at night they go to bed
      const leavesSoon = !sim.isVisitor && leavesWithin(sim, day, timeOfDay, 2.5);
      const night = timeOfDay >= 22 || timeOfDay < 5;
      const evening = timeOfDay >= 16 && timeOfDay < 22;
      const pressing = pressingNeed(needs, { night, evening, leavesSoon, awake: has(sim, 'owl') && (timeOfDay >= 21 || timeOfDay < 1.5) });
      const approachSomebody = () => {
        const act = chooseSocial({ ...sim, x, z, needs, moodlets }, prev.sims.filter((o) => !undisturbed(navHouse, o)), {
          day,
          dayTime: currentDayTime,
          moodOf: (s) => getSimEmotion(s, currentDayTime).id,
          relOf: (p, q) => getRelationship(relationships, p, q),
          relationships,
          random: Math.random,
        });
        if (!act) return;
        const other = act.target;
        const pdx = x - other.x;
        const pdz = z - other.z;
        const pdist = Math.hypot(pdx, pdz) || 1;
        const quarrel = act.id === 'auto_quarrel';
        const chatAct: SimAction = {
          id: `${act.id}_${Date.now()}`,
          label: `${act.label} (${other.name.split(' ')[0]})`,
          targetSimId: other.id,
          targetX: clampLotX(other.x + (pdx / pdist) * 0.85, 0.7),
          targetZ: clampLotZ(other.z + (pdz / pdist) * 0.85, 0.7),
          durationSec: 4,
          elapsedSec: 0,
          needEffects: quarrel ? { social: 8, fun: -8 } : { social: 32, fun: 12 },
          skillGain: { skill: 'charisma', xp: 16 },
          statKey: 'socialChats',
          animation: act.animation,
          socialPayload: {
            targetSimId: other.id,
            defId: act.id,
            topic: act.topic,
            friendshipDelta: act.friendship,
            romanceDelta: act.romance,
            tone: act.tone,
            triggersEmotion: act.mood,
          },
        };
        const prep = prepareActionStart({ ...sim, x, z }, chatAct, navHouse, prev.sims);
        if (prep.action.id.startsWith('unreachable_')) return;
        currentAction = prep.action;
        targetX = prep.targetX;
        targetZ = prep.targetZ;
        path = prep.path;
      };
      // Sims talk because they feel like it, not only when they are desperate; guests came for it
      const chatty = sim.venueRole ? 0.03 : timeOfDay >= 7 && timeOfDay < 23 && (!isVisiting || prev.venue) ? (isGuest(sim) ? 0.07 : 0.022 * (has(sim, 'loner') ? 0.2 : has(sim, 'friendly') ? 2 : has(sim, 'mischief') || has(sim, 'family') ? 1.5 : 1)) : 0;
      if (chatty > 0 && lowestNeed[1] >= 32 && Math.random() < dt * chatty) approachSomebody();
      /** A toddler left alone plays with blocks, makes something up or babbles away */
      const playAlone = () => {
        const blocks = usable().furniture.find(
          (f) => f.catalogId === 'toddler_blocks' && !prev.sims.some((o) => o.id !== sim.id && o.currentAction?.furnitureId === f.instanceId)
        );
        const skill = blocks && Math.random() < 0.6 ? 'thinking' : Math.random() < 0.5 ? 'imagination' : 'talking';
        const prep = prepareActionStart(
          { ...sim, x, z },
          {
            id: `${skill === 'thinking' ? 'toddler_blocks' : skill === 'talking' ? 'toddler_talk' : 'toddler_imagine'}_${Date.now()}`,
            label: skill === 'thinking' ? 'Складає кубики' : skill === 'talking' ? 'Лепече' : 'Уявна гра',
            furnitureId: skill === 'thinking' ? blocks!.instanceId : undefined,
            targetX: x,
            targetZ: z,
            durationSec: 15,
            elapsedSec: 0,
            needEffects: { fun: 14 },
            animation: 'play',
            hobbyKind: 'toddler_practice',
            toddlerSkill: skill,
            auto: true,
          },
          navHouse,
          prev.sims
        );
        currentAction = prep.action;
        targetX = prep.targetX;
        targetZ = prep.targetZ;
        path = prep.path;
      };
      // Free time: what this character likes
      const likesToDo = () => {
        if (simStage === 'toddler') return playAlone();
        const free = pastime({ ...sim, x, z, needs }, prev, usable(), (c) => fitsAge(c, simStage));
        if (!free) return;
        let act: SimAction;
        if ('act' in free) act = { ...free.act, auto: true };
        else {
          const seat = findBestSeatFor(navHouse, free.f, prev.sims, sim.id);
          const at = seat ?? free.f;
          const spot = findWalkableInteractionSpot(navHouse, at, x, z);
          const { it } = free;
          act = {
            id: `${it.id}_${Date.now()}`,
            label: it.label,
            furnitureId: at.instanceId,
            lookAtFurnitureId: seat ? free.f.instanceId : undefined,
            targetX: spot.x,
            targetZ: spot.z,
            durationSec: it.durationSec,
            elapsedSec: 0,
            needEffects: it.needEffects,
            skillGain: it.skillGain,
            // Playing about teaches less than real practice
            pace: 0.4,
            statKey: it.statKey,
            animation: seat ? 'sit' : it.animation,
            auto: true,
          };
        }
        const prep = prepareActionStart({ ...sim, x, z }, act, navHouse, prev.sims);
        if (prep.action.id.startsWith('unreachable')) return;
        currentAction = prep.action;
        targetX = prep.targetX;
        targetZ = prep.targetZ;
        path = prep.path;
      };
      const cookFor = (who: SimCharacter) => {
        const dish = pickDish(who, prev.sims, money, timeOfDay, isVisiting ? undefined : prev.bag);
        return buildCookAndEatActions(usable(), dish, { own: isVisiting ? undefined : ownFor(dish, prev.bag, true) });
      };
      if (currentAction) {
        // on the way to somebody
      } else if (sim.venueRole === 'patron') {
        // engine/venue.ts decides
      } else if (!sim.isVisitor && pressing && Math.random() < dt * 0.34) {
        // Hungry Sim autonomously cooks real food (fridge -> prep -> stove -> table -> eat) or eats served meal!
        if (pressing === 'hunger' && !prev.venue) {
          const servedTable = usable().furniture.find(
            (f) => f.servedMeal && !f.servedMeal.candlesLit && freePlates(f, prev.sims, sim.id) > 0
          );
          if (servedTable && servedTable.servedMeal && (simStage !== 'toddler' || toddlerMay(sim, 'dining_table'))) {
            const eatAct = eatServedAction(navHouse, servedTable, { ...sim, x, z }, true);
            const prep = prepareActionStart({ ...sim, x, z }, eatAct, navHouse, prev.sims);
            currentAction = prep.action;
            targetX = prep.targetX;
            targetZ = prep.targetZ;
            path = prep.path;
          } else if (getSimAgeGroup(sim) !== 'toddler') {
            // Leftovers first, then something freshly cooked
            const old = isVisiting ? null : oldestLeftover(usable());
            const chain =
              old && Math.random() < 0.8
                ? leftoverActions(usable(), old.fridge, old.meal, { ...sim, x, z })
                : cookFor({ ...sim, skills });
            if (chain.length > 0) {
              const [first, ...rest] = chain;
              const prep = prepareActionStart({ ...sim, x, z }, first, navHouse, prev.sims);
              currentAction = prep.action;
              targetX = prep.targetX;
              targetZ = prep.targetZ;
              path = prep.path;
              actionQueue = rest;
            }
          }
        }
        // A lonely Sim looks for company
        if (!currentAction && pressing === 'social') approachSomebody();
        if (!currentAction) {
          const suits = (cid: string, ia: { id: string; needEffects: Partial<SimNeeds> }) =>
            (ia.needEffects[pressing] ?? 0) > 15 && !(simStage === 'toddler' && pressing === 'hunger') && ageAllows(sim, cid, ia.id, true) && offeredNow(cid, ia.id, prev.day);
          const candidates = usable().furniture
            .map((pf) => ({ pf, item: CATALOG_MAP[pf.catalogId] }))
            .filter(
              (entry) =>
                entry.item &&
                !entry.item.isEasel &&
                !entry.item.isGardenBed &&
                entry.item.interactions.some((ia) => suits(entry.pf.catalogId, ia)) &&
                fitsAge(entry.pf.catalogId, simStage) &&
                !(pressing === 'energy' && bedFull(sim, entry.pf, navHouse, prev.sims)) &&
                !bathroomTaken(prev, navHouse, sim, entry.pf) &&
                (SHARED_SEATS.test(entry.pf.catalogId) ||
                  !prev.sims.some((o) => o.id !== sim.id && o.currentAction?.furnitureId === entry.pf.instanceId))
            );
          // Somebody tired wants a bed, not a coffee
          const beds = pressing === 'energy' ? candidates.filter((c) => /^(bed_|baby_crib)/.test(c.pf.catalogId)) : [];
          if (beds.length > 0) candidates.splice(0, candidates.length, ...bestBeds(sim, beds));
          if (candidates.length > 0) {
            const chosen = pickBetter(candidates, ratingForNeed(pressing));
            const interaction = chosen.item!.interactions.find((ia) => suits(chosen.pf.catalogId, ia))!;
            const tvSeat = findBestSeatFor(navHouse, chosen.pf, prev.sims, sim.id);
            const mountFurn = tvSeat ?? chosen.pf;
            const spot = findWalkableInteractionSpot(navHouse, mountFurn, x, z);
            const autoAct: SimAction = {
              id: `${interaction.id}_${Date.now()}`,
              label: interaction.label,
              furnitureId: mountFurn.instanceId,
              lookAtFurnitureId: tvSeat ? chosen.pf.instanceId : undefined,
              targetX: spot.x,
              targetZ: spot.z,
              durationSec: interaction.durationSec,
              elapsedSec: 0,
              needEffects: interaction.needEffects,
              skillGain: interaction.skillGain,
              moneyDelta: interaction.moneyDelta,
              statKey: interaction.statKey,
              animation: tvSeat ? 'sit' : interaction.animation,
            };
            const prep = prepareActionStart({ ...sim, x, z }, autoAct, navHouse, prev.sims);
            currentAction = prep.action;
            targetX = prep.targetX;
            targetZ = prep.targetZ;
            path = prep.path;
          }
        }
      } else if (!sim.isVisitor && !isVisiting && !night && !leavesSoon && Math.random() < dt * 0.03) {
        likesToDo();
      } else if (Math.random() < dt * 0.05) {
        // Collision-free random wander to a guaranteed walkable cell!
        const wanderPt = pickRandomWalkablePoint(navHouse, x, z);
        if (wanderPt) {
          const wanderPath = findPathWorld(navHouse, x, z, wanderPt.x, wanderPt.z);
          if (wanderPath.length > 0) {
            path = wanderPath;
            targetX = wanderPath[wanderPath.length - 1].x;
            targetZ = wanderPath[wanderPath.length - 1].z;
          }
        }
      }
    }

    // Career tasks: the promotion task of this level and the small daily one
    if (hasActiveJob(sim, AGE_STAGE_META[simStage].canWorkFullTime) && !sim.careerOnLeave) {
      activity.counts.meal = stats.mealsCooked - countsBefore.meal;
      activity.counts.painting = stats.paintingsCreated - countsBefore.painting;
      activity.counts.garden = stats.plantsTended - countsBefore.garden;
      activity.counts.chat = stats.socialChats - countsBefore.chat;
      const first = sim.name.split(' ')[0];

      const lvlTask = careerLevel === sim.careerLevel ? levelTask(sim) : null;
      const gain = lvlTask ? taskGain(lvlTask, activity) : 0;
      if (lvlTask && gain > 0) {
        const before = careerTaskProgress ?? 0;
        careerTaskProgress = Math.min(lvlTask.target, before + gain);
        if (before < lvlTask.target && careerTaskProgress >= lvlTask.target) {
          events.push({
            title: `${first}: завдання для підвищення виконано`,
            subtitle: careerTaskLabel(lvlTask),
            kind: 'reward',
          });
        }
      }

      if (careerDaily?.day !== day) careerDaily = { day, progress: 0, done: false };
      const daily = dailyTask(sim, day);
      const dailyGain = careerDaily.done ? 0 : taskGain(daily, activity);
      if (dailyGain > 0) {
        const progress = Math.min(daily.target, careerDaily.progress + dailyGain);
        const done = progress >= daily.target;
        careerDaily = { day, progress, done };
        if (done) {
          careerPerformance = Math.min(100, careerPerformance + PERF.daily);
          events.push({
            title: `${first}: завдання дня виконано`,
            subtitle: `${careerTaskLabel(daily)} · продуктивність +${PERF.daily}%`,
            kind: 'success',
          });
        }
      }
    }

    return {
      ...sim,
      tally: sim.isVisitor
        ? sim.tally
        : addTally(sim, {
            meal: stats.mealsCooked - countsBefore.meal,
            painting: stats.paintingsCreated - countsBefore.painting,
            garden: stats.plantsTended - countsBefore.garden,
            chat: stats.socialChats - countsBefore.chat,
            workout: stats.workoutsDone - countsBefore.workout,
            book: stats.booksRead - countsBefore.book,
            money: stats.moneyEarned - countsBefore.money,
            skill: stats.skillsLeveled - countsBefore.skill,
          }),
      x,
      z,
      rotationY,
      targetX,
      targetZ,
      path,
      carryingProp,
      carryingColor,
      needs,
      skills,
      currentAction,
      actionQueue,
      careerLevel,
      careerTitle,
      careerPerformance,
      lastWorkedDay,
      careerShiftsAtLevel,
      careerWarning,
      careerProbation,
      careerTaskProgress,
      careerDaily,
      careerVacationDays,
      careerDaysOff,
      school,
      partTimeJobId,
      partTimeLevel,
      lastPartTimeDay,
      moodlets,
      memories,
    };
  });

  // Apply partner facing & social need bump to Sims currently engaged in conversation
  let finalSims: SimCharacter[] = sims.map((s) => {
    const faceAngle = socialPartnerAngles.get(s.id);
    if (faceAngle !== undefined && !s.currentAction) {
      return {
        ...s,
        rotationY: faceAngle,
        targetX: s.x,
        targetZ: s.z,
        needs: {
          ...s.needs,
          social: Math.min(100, s.needs.social + dt * 5),
        },
      };
    }
    return s;
  });

  // Daily retirement pension payout at 09:00 for retired elders
  finalSims = finalSims.map((s) => {
    if (!s.isVisitor && s.isRetired && timeOfDay >= 9 && s.lastPensionDay !== day) {
      const tier = getCareerLevelDef(s.careerId, s.careerLevel);
      const payout = Math.round(calculateDailyPension(s, tier.salary) * incomeMult);
      money += payout;
      stats.moneyEarned += payout;
      events.push({
        title: `Пенсія: +§${payout}`,
        subtitle: `${s.name.split(' ')[0]} отримав(ла) щоденну пенсію`,
        kind: 'success',
      });
      feedbacks.push(floatingText('pen', s.x, 2.1, s.z, `+§${payout} пенсія`, '#c4b5fd'));
      return { ...s, lastPensionDay: day, pensionAmount: calculateDailyPension(s, tier.salary) };
    }
    return s;
  });

  // What others in the room make of it: jealousy over a flirt, taking sides in a quarrel
  if ((flirts.length > 0 || quarrels.length > 0) && !isVisiting) {
    const rooms = computeRoomIds(prev.house.walls, prev.house.floorTiles);
    const roomOf = (s: SimCharacter) =>
      roomIdAt(rooms, s.x, s.z);
    const seesPlace = (w: SimCharacter, at: SimCharacter) =>
      !awayPlace(w) && w.currentAction?.animation !== 'sleep' && roomOf(w) === roomOf(at) && Math.hypot(w.x - at.x, w.z - at.z) <= 9;
    for (const q of quarrels) {
      const a = finalSims.find((s) => s.id === q.actorId);
      const b = finalSims.find((s) => s.id === q.targetId);
      if (!a || !b) continue;
      const helpers = defenders(a, b, finalSims, (p, r) => getRelationship(relationships, p, r), (w) => seesPlace(w, b));
      for (const h of helpers) {
        const rel = getRelationship(relationships, h.id, a.id);
        const cooler = { ...rel, friendship: Math.max(-100, rel.friendship + TAKES_SIDES), updatedAt: Date.now() };
        relationships = [...relationships.filter((r) => r.pairKey !== rel.pairKey), cooler];
      }
      // The one who was shouted at is upset too, and so is the family around
      finalSims = finalSims.map((s) =>
        s.id === b.id
          ? { ...s, moodlets: appendMoodlet(s.moodlets, 'angry', `Сварка: ${a.name.split(' ')[0]}`, currentDayTime, 4) }
          : s.id !== a.id && !s.isVisitor && seesPlace(s, b)
          ? { ...s, moodlets: appendMoodlet(s.moodlets, 'stressed', 'Сварка поруч', currentDayTime, 2) }
          : s
      );
      events.push({
        title: `${a.name.split(' ')[0]} і ${b.name.split(' ')[0]} посварилися`,
        subtitle:
          helpers.length > 0
            ? `${helpers.map((h) => h.name.split(' ')[0]).join(', ')} на боці: ${b.name.split(' ')[0]}`
            : `Причина: ${quarrelReason(a, b)}`,
        kind: 'warning',
      });
    }
    for (const flirt of flirts) {
      const a = finalSims.find((s) => s.id === flirt.actorId);
      const b = finalSims.find((s) => s.id === flirt.targetId);
      if (!a || !b) continue;
      const seen = jealousWitnesses(a, b, finalSims, relationships, (w) => seesPlace(w, b));
      for (const { witness, cheater } of seen) {
        const rel = getRelationship(relationships, witness.id, cheater.id);
        const hurts = has(witness, 'jealous') ? 2 : 1;
        const hurt: SimRelationship = {
          ...rel,
          friendship: Math.max(-100, rel.friendship + JEALOUSY.friendship * hurts),
          romance: Math.max(0, rel.romance + JEALOUSY.romance * hurts),
          trust: Math.max(0, (rel.trust ?? 50) + JEALOUSY.trust * hurts),
          lastInteractionLabel: 'Ревнощі',
          updatedAt: Date.now(),
        };
        relationships = relationships.map((r) => (r.pairKey === rel.pairKey ? hurt : r));
        finalSims = finalSims.map((s) =>
          s.id === witness.id
            ? {
                ...s,
                moodlets: appendMoodlet(s.moodlets, 'angry', `Ревнощі: ${cheater.name.split(' ')[0]}`, currentDayTime, 8),
                memories: appendMemory(s.memories, day, `Побачив(ла) флірт: ${cheater.name.split(' ')[0]} і ${(cheater.id === a.id ? b : a).name.split(' ')[0]}`, 'angry'),
              }
            : s
        );
        const other = cheater.id === a.id ? b : a;
        events.push({
          title: `${witness.name.split(' ')[0]} ревнує!`,
          subtitle: `Побачив(ла) флірт: ${cheater.name.split(' ')[0]} і ${other.name.split(' ')[0]} · ♥ ${JEALOUSY.romance * hurts}`,
          kind: 'warning',
        });
      }
    }
  }

  // Apply newly conceived pregnancies, newborn care need boosts, and advance pregnancy trimesters
  finalSims = finalSims.map((s) => {
    let nextSim = s;
    const conceived = newlyPregnant.get(s.id);
    if (conceived && !nextSim.pregnancy) {
      nextSim = {
        ...nextSim,
        pregnancy: conceived.pregnancy,
        moodlets: appendMoodlet(nextSim.moodlets, 'excited', 'Очікування малюка!', currentDayTime, 12),
        memories: appendMemory(
          nextSim.memories,
          day,
          `Чудова новина: очікуємо на малюка (${conceived.partnerName})`,
          'excited'
        ),
      };
    }

    const careBoost = babyCareDeltas.get(s.id);
    if (careBoost) {
      const updatedNeeds = { ...nextSim.needs };
      (Object.keys(careBoost) as Array<keyof SimNeeds>).forEach((k) => {
        updatedNeeds[k] = Math.min(100, Math.max(0, (updatedNeeds[k] ?? 80) + (careBoost[k] ?? 0)));
      });
      nextSim = { ...nextSim, needs: updatedNeeds };
    }

    // Apply toddler skill XP gains (walking, talking, potty, thinking, imagination)
    const tXpList = toddlerSkillXpDeltas.get(s.id);
    if (tXpList && tXpList.length > 0) {
      for (const entry of tXpList) {
        const res = addToddlerSkillXp(nextSim, entry.skill, entry.xp);
        nextSim = { ...nextSim, toddlerSkills: res.toddlerSkills };
        if (res.leveledUp) {
          celebrated = true;
          const meta = TODDLER_SKILL_META[entry.skill];
          const firstName = nextSim.name.split(' ')[0];
          const extraNote =
            entry.skill === 'potty' && res.newLevel === 2
              ? 'Тепер малюк може ходити на горщик самостійно!'
              : res.newLevel === 5 && !LEVEL_NOTE[entry.skill]
              ? `Навичку «${meta.label}» повністю опановано!`
              : LEVEL_NOTE[entry.skill]?.[res.newLevel - 1] ?? meta.summary;
          events.push({
            title: `${firstName}: ${meta.label} — рівень ${res.newLevel}/5!`,
            subtitle: extraNote,
            kind: 'reward',
          });
          feedbacks.push(
            floatingText('tslvl', nextSim.x, 1.9, nextSim.z, `${meta.label} р.${res.newLevel}!`, meta.color)
          );
          if (res.newLevel === 5) {
            nextSim = {
              ...nextSim,
              memories: appendMemory(
                nextSim.memories,
                day,
                `Опанував(ла) навичку малюка: ${meta.label}`,
                'excited'
              ),
            };
          }
        }
      }
    }

    // Apply parent/elder homework help to student Sims
    const helpedBy = homeworkHelped.get(s.id);
    if (helpedBy && !nextSim.school?.homeworkReady) {
      const curSchool = ensureSchoolProgress(nextSim);
      // Learning together sticks a little better than alone
      const res = advanceSchoolGrade(
        { ...curSchool, homeworkDoneDay: day, homeworkReady: true },
        schoolPoints(SCHOOL_POINTS.homeworkDone + 3, prev.lifespan ?? DEFAULT_LIFESPAN)
      );
      nextSim = {
        ...nextSim,
        school: res.school,
        moodlets: appendMoodlet(nextSim.moodlets, 'confident', `Уроки з ${helpedBy.helperName}`, currentDayTime, 5),
      };
      feedbacks.push(
        floatingText('hwhelp', nextSim.x, 2.05, nextSim.z, res.gradeImproved ? `★ Оцінка ${res.school.grade}!` : '📚 ДЗ виконано разом!', '#38bdf8')
      );
      events.push({
        title: `${helpedBy.helperName} допоміг(ла) ${nextSim.name.split(' ')[0]} з уроками!`,
        subtitle: `Домашнє завдання готове · Оцінка ${res.school.grade} (${Math.round(res.school.performance)}%)`,
        kind: 'reward',
      });
    }

    // Apply unlocked Infant development milestones
    const msUnlocks = infantMilestoneUnlocks.get(s.id);
    if (msUnlocks && msUnlocks.length > 0) {
      for (const msId of msUnlocks) {
        const res = unlockInfantMilestone(nextSim, msId);
        if (res.unlockedNow) {
          celebrated = true;
          const meta = INFANT_MILESTONE_META[msId];
          const firstName = nextSim.name.split(' ')[0];
          nextSim = {
            ...nextSim,
            infantMilestones: res.infantMilestones,
            moodlets: appendMoodlet(nextSim.moodlets, 'excited', `Етап: ${meta.label}`, currentDayTime, 6),
            memories: appendMemory(nextSim.memories, day, `Перший етап розвитку: ${meta.label}`, 'excited'),
          };
          events.push({
            title: `${firstName}: новий етап — «${meta.label}»!`,
            subtitle: meta.hint,
            kind: 'reward',
          });
          feedbacks.push(floatingText('ms', nextSim.x, 1.85, nextSim.z, `★ ${meta.label}!`, meta.color));
        }
      }
    }

    // Gentle toddler diaper mishap if bladder hits 0 before potty level 4
    if (
      !nextSim.isVisitor &&
      getSimAgeGroup(nextSim) === 'toddler' &&
      nextSim.needs.bladder <= 2 &&
      getToddlerSkillLevel(nextSim, 'potty') < 4
    ) {
      nextSim = {
        ...nextSim,
        needs: {
          ...nextSim.needs,
          bladder: 48,
          hygiene: Math.max(0, nextSim.needs.hygiene - 18),
        },
      };
      events.push({
        title: `${nextSim.name.split(' ')[0]} потребує горщика!`,
        subtitle: 'Час змінити підгузок або привчити малюка до горщика',
        kind: 'warning',
      });
    }

    if (nextSim.pregnancy && !nextSim.isVisitor) {
      const prog = getPregnancyProgress(nextSim, currentDayTime);
      if (prog) {
        const firstName = nextSim.name.split(' ')[0];
        let preg = nextSim.pregnancy;
        let nextMoodlets = nextSim.moodlets;
        if (prog.trimester >= 2 && preg.trimesterNotified < 2) {
          preg = { ...preg, trimesterNotified: 2 };
          nextMoodlets = appendMoodlet(nextMoodlets, 'happy', '2-й триместр вагітності', currentDayTime, 8);
          events.push({
            title: preg.babies === 2 ? `${firstName} чекає на двійню!` : `${firstName}: 2-й триместр вагітності`,
            subtitle: preg.babies === 2 ? 'Лікарка почула два серденька — буде двійня!' : 'Животик помітно підріс — час підготувати дитячу колиску!',
            kind: 'info',
          });
        }
        if (prog.trimester >= 3 && preg.trimesterNotified < 3) {
          preg = { ...preg, trimesterNotified: 3 };
          nextMoodlets = appendMoodlet(nextMoodlets, 'excited', '3-й триместр — скоро пологи!', currentDayTime, 10);
          events.push({
            title: `${firstName}: 3-й триместр!`,
            subtitle: 'Малюк з’явиться зовсім скоро — менше доби до народження',
            kind: 'reward',
          });
        }
        if (prog.isReadyForBirth && !preg.readyForBirth) {
          preg = { ...preg, readyForBirth: true };
          celebrated = true;
          events.push({
            title: `Час народжувати: ${firstName}!`,
            subtitle: preg.babies === 2 ? 'Зустріньте двох малюків!' : 'Зустріньте нового члена родини!',
            kind: 'reward',
          });
        }
        if (preg !== nextSim.pregnancy || nextMoodlets !== nextSim.moodlets) {
          nextSim = { ...nextSim, pregnancy: preg, moodlets: nextMoodlets };
        }
      }
    }
    return nextSim;
  });

  // Lifecycle aging, automatic birthdays & natural passing at end of Elder stage
  const agingEnabled = prev.agingEnabled ?? DEFAULT_AGING_ENABLED;
  const lifespan = prev.lifespan ?? DEFAULT_LIFESPAN;
  let deceasedSims = prev.deceasedSims ?? []; // replaced (not mutated) when someone passes away
  let selectedSimId = prev.selectedSimId;
  const passedIds = new Set<string>();
  const passedNames: string[] = [];

  if (agingEnabled) {
    const ageDeltaDays = dt / MINUTES_PER_DAY;
    finalSims = finalSims.map((s) => {
      if (s.isVisitor) return s;
      const stage = getSimAgeGroup(s);
      const duration = getStageDurationDays(stage, lifespan, s);
      const nextAgeDays = (s.ageDays ?? 0) + ageDeltaDays;
      const remaining = duration - nextAgeDays;
      const warnThreshold = duration <= 1 ? 0.25 : 1;

      let birthdayWarnedStage = s.birthdayWarnedStage;
      if (remaining > 0 && remaining <= warnThreshold && birthdayWarnedStage !== stage) {
        birthdayWarnedStage = stage;
        const firstName = s.name.split(' ')[0];
        const nextSt = getNextAgeStage(stage);
        if (nextSt) {
          events.push({
            title: `Скоро день народження: ${firstName}`,
            subtitle: `Незабаром перехід на етап «${AGE_STAGE_META[nextSt].label}»`,
            kind: 'info',
          });
        } else {
          events.push({
            title: `${firstName}: завершення життєвого шляху`,
            subtitle: 'Залишився приблизно 1 день — проведіть час із близькими',
            kind: 'warning',
          });
        }
      }

      if (nextAgeDays >= duration) {
        const grown = transitionSimToNextStage({ ...s, ageDays: nextAgeDays }, lifespan);
        if (grown) {
          celebrated = true;
          const nextMoodlets = appendMoodlet(
            grown.updated.moodlets,
            'excited',
            'День народження!',
            currentDayTime,
            8
          );
          const nextMemories = appendMemory(
            grown.updated.memories,
            day,
            `День народження: етап «${AGE_STAGE_META[grown.toStage].label}»`,
            'excited'
          );
          events.push({ title: grown.headline, subtitle: grown.detail, kind: 'reward' });
          feedbacks.push(
            floatingText('age', s.x, 2.35, s.z, `★ ${AGE_STAGE_META[grown.toStage].label}!`, '#fbbf24')
          );
          return { ...grown.updated, moodlets: nextMoodlets, memories: nextMemories };
        }

        // Elder reached the natural end of their lifespan
        passedIds.add(s.id);
        passedNames.push(s.name);
        const inheritance = Math.round(calculateElderInheritance(s) * incomeMult);
        money += inheritance;
        stats.moneyEarned += inheritance;
        deceasedSims = [
          buildDeceasedRecord(s, { ...prev, day, sims: finalSims, relationships, deceasedSims }),
          ...deceasedSims,
        ].slice(0, 40);
        events.push({
          title: `Світла пам’ять: ${s.name}`,
          subtitle: `Завершив(ла) життєвий шлях на ${day}-й день. Спадок родині: +§${inheritance}. Встановлено пам’ятну урну.`,
          kind: 'warning',
        });

        // Place a memorial urn on the home lot in a free spot
        if (!isVisiting) {
          const tempHouse: HouseLayout = { ...prev.house, furniture: houseFurniture };
          const candidates: Array<[number, number]> = [
            [Math.round(s.x), Math.round(s.z)],
            [2, 10],
            [3, 10],
            [4, 10],
            [8, 10],
            [9, 10],
            [1, 10],
            [10, 9],
          ];
          let placedUrn = false;
          for (const [gx, gz] of candidates) {
            if (canPlaceFurniture(tempHouse, 'memorial_urn', gx, gz, 0)) {
              houseFurniture.push({
                instanceId: `urn_${s.id}_${day}`,
                catalogId: 'memorial_urn',
                gridX: gx,
                gridZ: gz,
                rotation: 0,
                color: '#cbd5e1',
                memorialSimName: s.name,
                memorialEpitaph: `Світла пам’ять · Дні ${s.bornOnDay ?? 1}–${day} · ${s.aspiration}`,
              });
              placedUrn = true;
              break;
            }
          }
          if (!placedUrn) {
            // Fallback scan across the yard perimeter
            outer: for (let gz = LOT.maxZ - 1; gz >= LOT.minZ; gz--) {
              for (let gx = LOT.minX; gx < LOT.maxX; gx++) {
                if (canPlaceFurniture(tempHouse, 'memorial_urn', gx, gz, 0)) {
                  houseFurniture.push({
                    instanceId: `urn_${s.id}_${day}`,
                    catalogId: 'memorial_urn',
                    gridX: gx,
                    gridZ: gz,
                    rotation: 0,
                    color: '#cbd5e1',
                    memorialSimName: s.name,
                    memorialEpitaph: `Світла пам’ять · Дні ${s.bornOnDay ?? 1}–${day} · ${s.aspiration}`,
                  });
                  break outer;
                }
              }
            }
          }
        }
        return s;
      }

      return { ...s, ageDays: nextAgeDays, birthdayWarnedStage };
    });

    if (passedIds.size > 0) {
      const survivors = finalSims.filter((s) => !passedIds.has(s.id));
      const joinedNames = passedNames.map((n) => n.split(' ')[0]).join(', ');
      finalSims = survivors.map((s) =>
        s.isVisitor
          ? s
          : {
              ...s,
              moodlets: appendMoodlet(s.moodlets, 'sad', `Світла пам’ять: ${joinedNames}`, currentDayTime, 24),
              memories: appendMemory(s.memories, day, `Прощання з ${joinedNames}`, 'sad'),
            }
      );
      if (passedIds.has(selectedSimId)) {
        selectedSimId =
          finalSims.find((s) => !s.isVisitor)?.id ?? finalSims[0]?.id ?? '';
      }
      if (finalSims.filter((s) => !s.isVisitor).length === 0) {
        events.push({
          title: 'Оселя чекає на нове покоління',
          subtitle: 'Відкрийте «Персонажі», щоб оселити нового мешканця у родинному домі',
          kind: 'info',
        });
      }
    }
  }

  // Work schedule: a reminder an hour before the shift, the Sim heads out on their own a quarter
  // of an hour before it, and not being gone two hours after the start is a missed shift.
  if (!isVisiting) {
    const navHouseNow: HouseLayout = { ...prev.house, furniture: houseFurniture };
    finalSims = finalSims.map((orig) => {
      let s = orig;
      if (!hasActiveJob(s, AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime)) {
        return s.careerOnLeave ? { ...s, careerOnLeave: false } : s;
      }
      const lvl = careerLevelDef(s);
      const first = s.name.split(' ')[0];

      // Parental leave: half pay for every working day; the post and the performance are kept
      const leave = parentalLeave(s, finalSims, currentDayTime, lifespan);
      if (leave) {
        if (!s.careerOnLeave) {
          // Booked days off are not needed now and go back to the allowance
          const paidBack = (s.careerDaysOff ?? []).filter((d) => d.paid).length;
          s = {
            ...s,
            careerOnLeave: true,
            careerDaysOff: [],
            careerVacationDays: vacationLeft(s) + paidBack,
            actionQueue: (s.actionQueue ?? []).filter((a) => a.hobbyKind !== 'work_shift'),
          };
          events.push({
            title: `${first} іде в декрет`,
            subtitle: 'Половина зарплати за кожен робочий день, посада зберігається',
            kind: 'info',
          });
        }
        if (
          isWorkDay(lvl, day) &&
          timeOfDay >= lvl.shiftStart &&
          s.careerLeavePaidDay !== day &&
          s.lastWorkedDay !== day &&
          s.careerDayOffDay !== day &&
          s.careerMissedDay !== day &&
          s.currentAction?.hobbyKind !== 'work_shift'
        ) {
          const pay = Math.round(lvl.salary * incomeMult * LEAVE_PAY);
          money += pay;
          stats.moneyEarned += pay;
          s = { ...s, careerLeavePaidDay: day };
          events.push({ title: `${first}: декретні +§${pay}`, subtitle: lvl.title, kind: 'success' });
        }
        if (leave.baby && agingEnabled && (leave.daysLeft ?? 9) <= 1 && s.careerLeaveEndingFor !== leave.baby.id) {
          s = { ...s, careerLeaveEndingFor: leave.baby.id };
          events.push({
            title: `${first}: декрет закінчується за день`,
            subtitle: `${leave.baby.name.split(' ')[0]} підростає · далі робота ${formatDays(lvl.workDays)} о ${pad2(lvl.shiftStart)}`,
            kind: 'info',
          });
        }
        return s;
      }
      if (s.careerOnLeave) {
        s = { ...s, careerOnLeave: false };
        const today = isWorkDay(lvl, day) && timeOfDay < lvl.shiftStart;
        events.push({
          title: `${first}: декрет закінчився`,
          subtitle: `Наступна зміна ${today ? 'сьогодні' : nextDayPhrase(day, lvl.workDays)} о ${pad2(lvl.shiftStart)} · ${lvl.title}`,
          kind: 'info',
        });
      }

      // Booked days off are settled when that day's shift would have started
      const due = (s.careerDaysOff ?? []).filter((d) => d.day < day || (d.day === day && timeOfDay >= lvl.shiftStart));
      for (const d of due) {
        if (d.paid) {
          const pay = Math.round(lvl.salary * incomeMult);
          money += pay;
          stats.moneyEarned += pay;
          events.push({ title: `${first}: день відпустки, +§${pay}`, subtitle: 'Оплачено, продуктивність не змінилася', kind: 'success' });
        } else {
          s = { ...s, careerPerformance: Math.max(0, (s.careerPerformance ?? 0) + PERF.unpaidDayOff) };
          events.push({ title: `${first}: вихідний без оплати`, subtitle: `Продуктивність ${PERF.unpaidDayOff}%`, kind: 'info' });
        }
        s = { ...s, careerDayOffDay: d.day, careerDaysOff: (s.careerDaysOff ?? []).filter((o) => o.day !== d.day) };
      }

      if (!isWorkDay(lvl, day) || isDayOff(s, day) || s.lastWorkedDay === day) return s;
      const onShift = s.currentAction?.hobbyKind === 'work_shift';
      const queued = (s.actionQueue ?? []).some((a) => a.hobbyKind === 'work_shift');
      const start = lvl.shiftStart;

      if (timeOfDay >= start + MISSED_AFTER_H) {
        // Only a shift the game announced counts: loading a save mid-day never costs a miss
        const announced = s.careerReminderDay === day || s.careerDepartDay === day;
        if (onShift || !announced || s.careerMissedDay === day) return s;
        const { sim: after, outcome } = applyMissedShift(s);
        const career = getCareerDef(s.careerId);
        if (outcome === 'fired') {
          events.push({ title: `${first} звільнили з роботи`, subtitle: `${career.name}: прогул після попередження · знайдіть нову роботу`, kind: 'warning' });
        } else if (outcome === 'demoted') {
          events.push({ title: `${first}: пониження до «${after.careerTitle}»`, subtitle: 'Прогул після попередження · ще два прогули — звільнення', kind: 'warning' });
        } else if (outcome === 'warning') {
          events.push({
            title: `${first}: попередження на роботі`,
            subtitle: s.careerProbation ? 'Ще один прогул — звільнення' : 'Ще один прогул — пониження',
            kind: 'warning',
          });
        } else {
          events.push({ title: `${first} пропустив(ла) зміну`, subtitle: `Продуктивність ${PERF.missed}%`, kind: 'warning' });
        }
        return {
          ...after,
          careerMissedDay: day,
          actionQueue: (after.actionQueue ?? []).filter((a) => a.hobbyKind !== 'work_shift'),
        };
      }

      if (timeOfDay >= start - DEPART_BEFORE_H) {
        if (s.careerDepartDay === day || onShift || queued) return s;
        // Drops whatever the Sim was doing (and the rest of a cooking chain) and walks to the gate
        const chain = s.currentAction?.chainId;
        const rest = (s.actionQueue ?? []).filter((a) => !chain || a.chainId !== chain);
        const late = timeOfDay > start + LATE_AFTER_H;
        const work: SimAction = {
          id: `work_${day}_${s.id}`,
          label: `Робота: ${lvl.title}`,
          targetX: LOT_GATE_CELL.x + 0.5,
          targetZ: LOT_GATE_CELL.z + 0.5,
          durationSec: Math.max(30, Math.round((lvl.shiftEnd - timeOfDay) * 60)),
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
          hobbyKind: 'work_shift',
        };
        const prepared = prepareActionStart({ ...s, carryingProp: null }, work, navHouseNow, finalSims);
        events.push({
          title: `${first} вирушає на роботу`,
          subtitle: `${lvl.car ? 'Службова машина їде до хвіртки' : lvl.title} · ${pad2(start)}–${pad2(lvl.shiftEnd)}${late ? ' · із запізненням' : ''}`,
          kind: 'info',
        });
        return {
          ...s,
          carryingProp: null,
          currentAction: prepared.action,
          targetX: prepared.targetX,
          targetZ: prepared.targetZ,
          path: prepared.path,
          actionQueue: rest,
          careerDepartDay: day,
        };
      }

      if (timeOfDay >= start - REMIND_BEFORE_H && s.careerReminderDay !== day) {
        events.push({
          title: `${first}: о ${pad2(start)} на роботу`,
          subtitle: `${lvl.title} · вихід за 15 хв до початку`,
          kind: 'info',
        });
        return { ...s, careerReminderDay: day };
      }
      return s;
    });
  }

  // School runs like work: a reminder an hour before, pupils leave on their own a quarter of an hour
  // before classes, and not being gone two hours after the start is a missed day.
  if (!isVisiting && isSchoolDay(day)) {
    const schoolHouse: HouseLayout = { ...prev.house, furniture: houseFurniture };
    const calledParents = new Set<string>();
    finalSims = finalSims.map((s) => {
      if (!isPupil(s) || s.school?.attendedDay === day || s.sickDay === day) return s;
      const sched = schoolSchedule(s);
      const start = sched.startHour;
      const first = s.name.split(' ')[0];
      const onWay = s.currentAction?.hobbyKind === 'school_day';
      const queued = (s.actionQueue ?? []).some((a) => a.hobbyKind === 'school_day');

      if (timeOfDay >= start + SCHOOL_MISSED_AFTER_H) {
        // Only announced classes count: loading a save mid-day never costs a miss
        const announced = s.schoolRemindedDay === day || s.schoolDepartDay === day;
        if (onWay || !announced || s.schoolMissedDay === day) return s;
        const cur = ensureSchoolProgress(s);
        const points = schoolPoints(SCHOOL_POINTS.missed, lifespan);
        const res = advanceSchoolGrade(cur, points);
        const missedInRow = (cur.missedInRow ?? 0) + 1;
        if (missedInRow >= 2) (s.parentIds ?? []).forEach((id) => calledParents.add(id));
        events.push({
          title: missedInRow >= 2 ? `Дзвінок зі школи: ${first}` : `${first} пропустив(ла) школу`,
          subtitle: `${missedInRow >= 2 ? `Прогулів поспіль: ${missedInRow} · ` : ''}Успішність −${Math.abs(points)}%${res.gradeDropped ? ` · оцінка впала до ${res.school.grade}` : ''}`,
          kind: 'warning',
        });
        return {
          ...s,
          schoolMissedDay: day,
          school: { ...res.school, missedInRow },
          actionQueue: (s.actionQueue ?? []).filter((a) => a.hobbyKind !== 'school_day'),
        };
      }

      if (timeOfDay >= start - SCHOOL_DEPART_BEFORE_H) {
        if (s.schoolDepartDay === day || onWay || queued) return s;
        const chain = s.currentAction?.chainId;
        const rest = (s.actionQueue ?? []).filter((a) => !chain || a.chainId !== chain);
        const lesson: SimAction = {
          id: `school_${day}_${s.id}`,
          label: sched.title,
          targetX: LOT_GATE_CELL.x + 0.5,
          targetZ: LOT_GATE_CELL.z + 0.5,
          durationSec: Math.max(30, Math.round((sched.endHour - timeOfDay) * 60)),
          elapsedSec: 0,
          needEffects: { social: 14, fun: -8 },
          animation: 'idle',
          hobbyKind: 'school_day',
        };
        const prepared = prepareActionStart({ ...s, carryingProp: null }, lesson, schoolHouse, finalSims);
        events.push({
          title: `${first} вирушає до школи`,
          subtitle: `Шкільний автобус їде до хвіртки · уроки до ${pad2(sched.endHour)}`,
          kind: 'info',
        });
        return {
          ...s,
          carryingProp: null,
          currentAction: prepared.action,
          targetX: prepared.targetX,
          targetZ: prepared.targetZ,
          path: prepared.path,
          actionQueue: rest,
          schoolDepartDay: day,
        };
      }

      if (timeOfDay >= start - SCHOOL_REMIND_BEFORE_H && s.schoolRemindedDay !== day) {
        const homework = s.school?.homeworkReady ? 'Домашнє готове' : s.school?.attendedDay ? 'Домашнє ще не зроблено' : 'Перший шкільний день';
        events.push({ title: `${first}: о ${pad2(start)} до школи`, subtitle: homework, kind: 'info' });
        return { ...s, schoolRemindedDay: day };
      }
      return s;
    });
    if (calledParents.size > 0) {
      finalSims = finalSims.map((s) =>
        calledParents.has(s.id)
          ? { ...s, moodlets: appendMoodlet(s.moodlets, 'stressed', 'Дзвінок зі школи', currentDayTime, 6) }
          : s
      );
    }
  }

  // Silent days cool a friendship down a little
  if (clock.newDay) {
    relationships = relationships.map((r) => coolDown(r, day, prev.lifespan ?? DEFAULT_LIFESPAN));
    friends = friends.map((f) => syncFriend([f], f.id, relationships)[0]);
  }

  // Letters are answered after a while
  let phone = prev.phone;
  const answered = (phone?.pending ?? []).filter((p) => currentDayTime >= p.at);
  if (phone && answered.length > 0) {
    let messages = phone.messages;
    for (const p of answered) {
      const writer = finalSims.find((s) => s.id === p.simId);
      const contact = writer && getContact({ ...prev, sims: finalSims, relationships, friends }, writer, p.contactId, (a, b) => getRelationship(relationships, a, b));
      if (!writer || !contact) continue;
      const res = applyRemote('letter', contact.rel, writer, contact.sim, { day, dayTime: currentDayTime, lifespan: prev.lifespan ?? DEFAULT_LIFESPAN });
      const rel: SimRelationship = { ...res.rel, updatedAt: Date.now() };
      relationships = [...relationships.filter((r) => r.pairKey !== rel.pairKey), rel];
      if (contact.friend) friends = syncFriend(friends, contact.friend.id, relationships);
      messages = answerLetter({ messages }, p, contact.sim, rel, day, currentDayTime);
      events.push({ title: `Лист від: ${contact.sim.name.split(' ')[0]}`, subtitle: messages[messages.length - 1].text, kind: 'info' });
    }
    phone = { ...phone, messages, pending: phone.pending.filter((p) => !answered.includes(p)) };
  }

  // Friends think of the family too: once a day somebody may write or announce a visit
  if (!isVisiting && timeOfDay >= 10 && phone?.ideaDay !== day) {
    const base = phone ?? { messages: [], pending: [] };
    phone = { ...base, ideaDay: day };
    const idea = timeOfDay < 14 ? friendIdea({ ...prev, day, timeOfDay, sims: finalSims, plannedEvent: prev.plannedEvent }, friends, Math.random) : null;
    // They write to whoever in the family they like best
    const who = idea && finalSims
      .filter((s) => !s.isVisitor && AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime)
      .map((s) => ({ s, f: getRelationship(relationships, s.id, visitorIdOf(idea.friend.id)).friendship }))
      .sort((p, q) => q.f - p.f)[0]?.s;
    if (idea && who) {
      const first = idea.friend.name.split(' ')[0];
      const contactId = visitorIdOf(idea.friend.id);
      const text =
        idea.kind === 'visit'
          ? `Привіт! Зазирну до вас сьогодні о ${pad2(idea.at % 24)}?`
          : `Привіт! ${newsOf(neighbourSim(idea.friend), day).replace(/^./, (c) => c.toUpperCase())}. А ти як?`;
      phone = {
        ...phone,
        visit: idea.kind === 'visit' ? { friendId: idea.friend.id, simId: who.id, at: idea.at } : phone.visit,
        messages: [...phone.messages, incomingLetter(who.id, contactId, text, currentDayTime, idea.kind === 'visit')].slice(-60),
      };
      events.push({ title: `${first} пише: ${who.name.split(' ')[0]}`, subtitle: text, kind: 'info' });
    }
  }
  if (phone?.visit && currentDayTime >= phone.visit.at) {
    const visit = phone.visit;
    phone = { ...phone, visit: null };
    const friend = friends.find((f) => f.id === visit.friendId);
    const someoneHome = finalSims.some((s) => !s.isVisitor && canPickUpBaby(s) && !awayPlace(s));
    if (friend && !isVisiting && !finalSims.some((s) => s.visitorFriendId === friend.id)) {
      const first = friend.name.split(' ')[0];
      if (someoneHome) {
        const guest = welcomeGuest(friend, currentDayTime + guestStay(friend), { ...prev.house, furniture: houseFurniture }, finalSims);
        for (const s of finalSims) {
          if (s.isVisitor || relationships.some((r) => r.pairKey === makePairKey(s.id, guest.id))) continue;
          relationships.push({ ...getRelationship(relationships, s.id, guest.id), friendship: friend.friendship, lastDay: day });
        }
        finalSims = [...finalSims, guest];
        events.push({ title: `${first} прийшов(ла) в гості`, subtitle: 'Як і обіцяв(ла)', kind: 'success' });
      } else {
        events.push({ title: `${first} нікого не застав(ла) вдома`, subtitle: 'Зазирне іншим разом', kind: 'info' });
      }
    }
  }

  // A planned get-together begins: the invited guests come through the gate
  let plannedEvent = prev.plannedEvent ?? null;
  if (plannedEvent && currentDayTime >= plannedEvent.at && !isVisiting) {
    const plan = plannedEvent;
    const kind = EVENT_KINDS[plan.kind];
    const partyHouse: HouseLayout = { ...prev.house, furniture: houseFurniture };
    const coming = plan.guestIds
      .map((id) => friends.find((f) => f.id === id))
      .filter((f): f is FriendProfile => Boolean(f));
    coming.forEach((friend, i) => {
      const until = plan.at + kind.hours;
      const here = finalSims.find((s) => s.visitorFriendId === friend.id);
      if (here) {
        finalSims = finalSims.map((s) => (s.id === here.id ? { ...s, visitUntil: Math.max(s.visitUntil ?? 0, until) } : s));
        return;
      }
      const guest = welcomeGuest(friend, until, partyHouse, finalSims, i);
      for (const s of finalSims) {
        if (s.isVisitor || relationships.some((r) => r.pairKey === makePairKey(s.id, guest.id))) continue;
        relationships.push({ ...getRelationship(relationships, s.id, guest.id), friendship: friend.friendship, lastDay: day });
      }
      finalSims = [...finalSims, guest];
    });
    const mood = plan.kind === 'date' ? 'romantic' : 'excited';
    finalSims = finalSims.map((s) => {
      const joins = plan.kind === 'date' ? s.id === plan.hostId || plan.guestIds.includes(s.visitorFriendId ?? '') : true;
      return joins ? { ...s, moodlets: appendMoodlet(s.moodlets, mood, kind.label, currentDayTime, kind.hours) } : s;
    });
    if (plan.kind !== 'date') stats.partiesHosted += 1;
    events.push({
      title: `${kind.icon} ${kind.label} починається!`,
      subtitle: `Приходять: ${coming.map((f) => f.name.split(' ')[0]).join(', ')}`,
      kind: 'reward',
    });
    plannedEvent = null;
  }

  // Guests have a life of their own: after a while they say goodbye and walk home
  if (!isVisiting && finalSims.some(isGuest)) {
    const door = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };
    const guestHouse: HouseLayout = { ...prev.house, furniture: houseFurniture };
    const gone = new Set<string>();
    finalSims = finalSims.map((s) => {
      if (!isGuest(s)) return s;
      const first = s.name.split(' ')[0];
      // Guests from older saves get an hour more
      if (s.visitUntil === undefined) return { ...s, visitUntil: currentDayTime + 1 };
      const why = guestWantsHome(s, currentDayTime, timeOfDay);
      if (!why) return s;
      if (s.currentAction?.id.startsWith('guest_home')) return s;
      if (Math.hypot(s.x - door.x, s.z - door.z) < 0.8) {
        gone.add(s.id);
        return s;
      }
      // Lets a conversation finish first, but not forever
      const talking = finalSims.some((o) => o.currentAction?.socialPayload?.targetSimId === s.id && o.currentAction.elapsedSec > 0);
      if (talking && currentDayTime < s.visitUntil + 1) return s;
      const walk: SimAction = {
        id: `guest_home_${s.id}`,
        label: 'Іде додому',
        targetX: door.x,
        targetZ: door.z,
        durationSec: 0.25,
        elapsedSec: 0,
        needEffects: {},
        animation: 'idle',
        isWalkOnly: true,
      };
      const prepared = prepareActionStart({ ...s, carryingProp: null }, walk, guestHouse, finalSims);
      events.push({
        title: `${first} прощається`,
        subtitle: why === 'night' ? 'Вже пізно, час додому' : why === 'tired' ? 'Втомився(лась), час додому' : 'Дякую за гостину, мені час!',
        kind: 'info',
      });
      return {
        ...s,
        visitUntil: Math.min(s.visitUntil, currentDayTime),
        carryingProp: null,
        currentAction: prepared.action,
        targetX: prepared.targetX,
        targetZ: prepared.targetZ,
        path: prepared.path,
        actionQueue: [],
      };
    });
    if (gone.size > 0) finalSims = finalSims.filter((s) => !gone.has(s.id));
  }
  const invitedFriendId = finalSims.some((s) => s.visitorFriendId === prev.invitedFriendId) ? prev.invitedFriendId : null;

  // Daycare for toddlers on weekdays, and a nanny for whoever would be left at home alone
  let childcare = prev.childcare;
  if (!isVisiting) {
    const careHouse: HouseLayout = { ...prev.house, furniture: houseFurniture };
    const gate = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };

    const trips = updateDaycareTrips(finalSims, {
      day,
      timeOfDay,
      nannyOn: Boolean(childcare?.nannyOn),
      gate,
      teacher: (id) => createHelper('teacher', id, gate.x, gate.z, currentDayTime),
      begin: (s, action) => {
        const prepared = prepareActionStart({ ...s, carryingProp: null }, action, careHouse, finalSims);
        return {
          ...s,
          carryingProp: null,
          currentAction: prepared.action,
          targetX: prepared.targetX,
          targetZ: prepared.targetZ,
          path: prepared.path,
        };
      },
    });
    finalSims = trips.sims;
    money = Math.max(0, money - trips.fees);
    for (const t of trips.left) {
      events.push({
        title: `${t.name} у садочку`,
        subtitle: `${t.by ? `Відвів(ла): ${t.by} · ` : ''}до ${pad2(DAYCARE.end)} · −§${DAYCARE.price}`,
        kind: 'info',
      });
    }

    const kidsHome = littleOnesHome(finalSims);
    const alone = kidsHome.length > 0 && !carerAtHome(finalSims);
    const nanny = finalSims.find((s) => s.isNanny);
    const kidNames = kidsHome.map((s) => s.name.split(' ')[0]).join(', ');

    if (alone && childcare?.nannyOn) {
      if (!nanny) {
        finalSims = [...finalSims, createHelper('nanny', NANNY_ID, gate.x, gate.z, currentDayTime)];
        events.push({ title: 'Прийшла няня', subtitle: `Догляне: ${kidNames} · §${NANNY_PER_HOUR} за годину`, kind: 'info' });
      } else {
        finalSims = finalSims.map((s) => {
          if (!s.isNanny) return s;
          const rested = { ...s, needs: { ...s.needs, energy: 90, hunger: 90, bladder: 90, fun: 90, social: 90, hygiene: 90, comfort: 90 } };
          if (s.currentAction?.isWalkOnly) return { ...rested, currentAction: null, path: [], targetX: s.x, targetZ: s.z };
          if (s.currentAction) return rested;
          const care = nextCare(finalSims);
          if (!care) return rested;
          const act = careAction(s, care, houseFurniture, finalSims);
          const prepared = prepareActionStart(rested, act, careHouse, finalSims);
          return {
            ...rested,
            currentAction: prepared.action,
            targetX: prepared.targetX,
            targetZ: prepared.targetZ,
            path: prepared.path,
          };
        });
      }
    } else if (nanny) {
      // Somebody is back (or the nanny was called off): she gets paid at the gate and leaves
      const atGate = Math.hypot(nanny.x - gate.x, nanny.z - gate.z) < 0.6;
      if (atGate) {
        const hours = Math.max(1, Math.round(currentDayTime - (nanny.nannySince ?? currentDayTime)));
        const fee = hours * NANNY_PER_HOUR;
        money = Math.max(0, money - fee);
        finalSims = finalSims.filter((s) => !s.isNanny);
        events.push({ title: `Няня пішла: −§${fee}`, subtitle: `Доглядала ${hours} год`, kind: 'info' });
      } else if (!nanny.currentAction?.isWalkOnly) {
        const walk: SimAction = {
          id: `nanny_home_${day}`,
          label: 'Іде додому',
          targetX: gate.x,
          targetZ: gate.z,
          durationSec: 0.25,
          elapsedSec: 0,
          needEffects: {},
          animation: 'idle',
          isWalkOnly: true,
        };
        const prepared = prepareActionStart(nanny, walk, careHouse, finalSims);
        finalSims = finalSims.map((s) =>
          s.isNanny
            ? { ...s, currentAction: prepared.action, targetX: prepared.targetX, targetZ: prepared.targetZ, path: prepared.path, actionQueue: [] }
            : s
        );
      }
    } else if (alone && childcare?.aloneDay !== day) {
      childcare = { ...childcare, aloneDay: day };
      events.push({
        title: `${kidNames}: удома без нагляду!`,
        subtitle: 'Увімкніть няню у вкладці «Догляд»',
        kind: 'warning',
      });
      const parents = new Set(kidsHome.flatMap((k) => k.parentIds ?? []));
      finalSims = finalSims.map((s) =>
        parents.has(s.id)
          ? { ...s, moodlets: appendMoodlet(s.moodlets, 'stressed', 'Малюк удома без нагляду', currentDayTime, 4) }
          : s
      );
    }

    // The family hears a crying little one without being told
    if (!nanny && kidsHome.length > 0) {
      const looked = new Set(
        finalSims.flatMap((s) =>
          [s.currentAction, ...(s.actionQueue ?? [])].flatMap((a) => (a?.hobbyKind === 'baby_care' && a.targetSimId ? [a.targetSimId] : []))
        )
      );
      const care = nextCare(
        finalSims.filter((s) => !looked.has(s.id)),
        FAMILY_LIMITS
      );
      const carer = care && freeCarer(finalSims, care.score < -22);
      if (care && carer) {
        const awake = { ...carer, currentAction: null };
        finalSims = finalSims.map((s) =>
          s.id === carer.id ? enqueueSimActions(awake, [careAction(carer, care, houseFurniture, finalSims)], careHouse, finalSims) : s
        );
      }
    }

    // A word of warning an hour and a half before it happens
    if (!childcare?.nannyOn && !alone && childcare?.warnedDay !== day && kidsHome.length > 0) {
      const hour = nextAloneHour(finalSims, day, timeOfDay);
      if (hour !== null && hour - timeOfDay <= 1.5) {
        childcare = { ...childcare, warnedDay: day };
        events.push({
          title: `О ${pad2(hour)} нікому буде доглянути: ${kidNames}`,
          subtitle: 'Няня або садочок — у вкладці «Догляд» малюка',
          kind: 'warning',
        });
      }
    }
  }

  let nextState: GameState = {
    ...prev,
    childcare,
    invitedFriendId,
    phone,
    plannedEvent,
    housingChoice,
    money,
    day,
    timeOfDay,
    weather,
    weatherNext,
    selectedSimId,
    sims: finalSims,
    relationships,
    friends,
    house: isVisiting ? prev.house : { ...prev.house, furniture: houseFurniture },
    stats,
    deceasedSims,
  };

  // Check achievements
  const newlyUnlocked = [...nextState.unlockedAchievementIds];
  for (const ach of ACHIEVEMENTS) {
    if (newlyUnlocked.includes(ach.id)) continue;
    const val = getAchievementMetricValue(nextState, ach.metric);
    if (val >= ach.target) {
      newlyUnlocked.push(ach.id);
      nextState = {
        ...nextState,
        money: nextState.money + ach.rewardMoney,
        unlockedAchievementIds: newlyUnlocked,
      };
      celebrated = true;
      events.push({
        title: `Досягнення: ${ach.title}`,
        subtitle: `Нагорода +§${ach.rewardMoney}`,
        kind: 'reward',
      });
    }
  }

  // Check active scenario completion
  if (activeScenario && nextState.activeScenarioId === activeScenario.id) {
    const allMet = activeScenario.goals.every(
      (g) => getScenarioGoalProgress(nextState, g) >= g.target
    );
    if (allMet) {
      // The bonus is paid once; after that a scenario can be replayed for fun
      const first = !nextState.completedScenarioIds.includes(activeScenario.id);
      const settled = endScenario(nextState);
      nextState = {
        ...settled,
        completedScenarioIds: first ? [...settled.completedScenarioIds, activeScenario.id] : settled.completedScenarioIds,
        stats: {
          ...settled.stats,
          scenariosCompleted: settled.stats.scenariosCompleted + (first ? 1 : 0),
        },
        money: settled.money + (first ? SCENARIO_BONUS : 0),
      };
      celebrated = true;
      events.push({
        title: `Сценарій завершено: ${activeScenario.title}!`,
        subtitle: first ? 'Бонус +§1 000 · заощадження повернулися' : 'Заощадження повернулися',
        kind: 'reward',
      });
    } else if (scenarioExpired(nextState, activeScenario)) {
      nextState = endScenario(nextState);
      events.push({
        title: `Час вийшов: ${activeScenario.title}`,
        subtitle: 'Заощадження повернулися. Можна спробувати ще раз',
        kind: 'warning',
      });
    }
  }

  return { state: nextState, events, feedbacks, celebrated };
}

/** What a house code holds: everything built, but nothing that happens to the things in it */
export function encodeHouseBlueprint(house: HouseLayout): string {
  const { walls, floorTiles, wallStyleId, wallColor, doorColor, windowColor, roofStyle, roofColor, roofSections } = house;
  const list = house.furniture.filter((x) => !x.memorialSimName);
  const payload = {
    n: house.name,
    h: { walls, floorTiles, wallStyleId, wallColor, doorColor, windowColor, roofStyle, roofColor, roofSections },
    f: list.map((x) => [
      x.variant ?? x.catalogId,
      x.gridX,
      x.gridZ,
      x.rotation,
      x.color,
      x.materialFinish ?? 'default',
      ...(x.pool ? [x.pool] : x.on ? [null, [list.findIndex((o) => o.instanceId === x.on!.id), x.on.x, x.on.z]] : x.off ? [null, null, [x.off.x, x.off.z]] : []),
    ]),
  };
  return 'DM2:' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

type BlueprintItem = [string, number, number, 0 | 1 | 2 | 3, string, MaterialFinishId?, unknown?, ([number, number, number] | null)?, [number, number]?];

/** Codes come from other people: anything that does not look like a house is refused */
export function decodeHouseBlueprint(code: string): HouseLayout | null {
  try {
    const trimmed = code.trim();
    if (!/^DM[12]:/.test(trimmed) || trimmed.length > 400_000) return null;
    const data = JSON.parse(decodeURIComponent(escape(atob(trimmed.slice(4))))) as {
      n: string;
      w?: string;
      wc?: string;
      h?: Partial<HouseLayout>;
      f: BlueprintItem[];
    };
    const cell = (v: unknown) => Number.isInteger(v) && Math.abs(v as number) <= 64;
    const colour = (v: unknown, fallback?: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
    if (!Array.isArray(data.f) || data.f.length > 600) return null;
    const base = createInitialGameState().house;
    const stamp = Date.now();
    const furniture: PlacedFurniture[] = data.f
      .map((it, i) => [Array.isArray(it) && (it[0] as string) === 'counter_diag' ? ([CORNER_ID, ...it.slice(1)] as unknown as BlueprintItem) : it, i] as const)
      .filter(([it]) => Array.isArray(it) && Boolean(CATALOG_MAP[it[0]]) && cell(it[1]) && cell(it[2]) && it[0] !== 'memorial_urn')
      .map(([[cid, gx, gz, rot, col, mf, pool, on, off], i]) => ({
        instanceId: `imp_${stamp}_${i}`,
        ...placedAs(cid),
        gridX: Math.round(clampLotX(gx + 0.5, 0.5) - 0.5),
        gridZ: Math.max(LOT.minZ, Math.min(LOT.maxZ - 1, gz)),
        rotation: ([0, 1, 2, 3] as const).find((r) => r === rot) ?? 0,
        color: colour(col, CATALOG_MAP[cid].defaultColor)!,
        materialFinish: mf && mf !== 'default' ? mf : undefined,
        ...(cid === POOL_ID && pool ? { pool: readShape(pool) } : {}),
        ...(isSmallDecor(cid) && Array.isArray(on) && on.every((v) => Number.isFinite(v) && Math.abs(v) < 600) ? { on: { id: `imp_${stamp}_${on[0]}`, x: on[1], z: on[2] } } : {}),
        ...(isFine(cid) && Array.isArray(off) && off.length === 2 && off.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.5) ? { off: { x: off[0], z: off[1] } } : {}),
      }));
    const name = String(data.n || 'Імпортований дім').slice(0, 40);
    const h = data.h;
    // The first codes had furniture only; it was made for the starter home
    if (!h) return withDecor({ ...base, name, wallStyleId: data.w || 'cream', wallColor: colour(data.wc), furniture });
    if (!Array.isArray(h.walls) || h.walls.length > 2000) return null;
    const walls = h.walls.filter((w) => w && cell(w.x) && cell(w.z) && (w.orientation === 'h' || w.orientation === 'v'));
    const floorTiles = Object.fromEntries(
      Object.entries(h.floorTiles ?? {}).filter(([k, v]) => /^-?\d+,-?\d+$/.test(k) && typeof v === 'string')
    );
    const roofSections = Array.isArray(h.roofSections)
      ? h.roofSections.filter((r) => r && [r.minX, r.minZ, r.maxX, r.maxZ].every(cell)).slice(0, 60)
      : undefined;
    return withDecor({
      ...base,
      name,
      walls,
      floorTiles,
      furniture,
      wallStyleId: String(h.wallStyleId || 'cream'),
      wallColor: colour(h.wallColor),
      doorColor: colour(h.doorColor),
      windowColor: colour(h.windowColor),
      roofStyle: (['gable', 'hip', 'flat', 'none'] as const).find((r) => r === h.roofStyle),
      roofColor: colour(h.roofColor),
      roofSections,
    });
  } catch {
    return null;
  }
}
