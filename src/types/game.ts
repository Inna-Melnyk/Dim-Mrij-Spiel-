export type NeedKey = 'energy' | 'hunger' | 'bladder' | 'fun' | 'social' | 'hygiene' | 'comfort';

export type SkillKey =
  | 'cooking'
  | 'creativity'
  | 'fitness'
  | 'logic'
  | 'charisma'
  | 'gardening'
  | 'programming'
  | 'music'
  | 'handiness'
  | 'writing'
  | 'parenting';

export type ToddlerSkillKey = 'walking' | 'talking' | 'potty' | 'thinking' | 'imagination';

export type InfantMilestoneId = 'hold_head' | 'roll_over' | 'crawl' | 'first_puree';

export type IllnessId = 'cold' | 'flu' | 'tummy';

export type SimEmotionId =
  | 'happy'
  | 'excited'
  | 'confident'
  | 'romantic'
  | 'bored'
  | 'lonely'
  | 'sad'
  | 'stressed'
  | 'angry';

export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'snow';

export type TraitId =
  | 'creative'
  | 'foodie'
  | 'active'
  | 'genius'
  | 'friendly'
  | 'neat'
  | 'gardener'
  | 'cheerful'
  | 'gloomy'
  | 'hothead'
  | 'lazy'
  | 'clumsy'
  | 'ambitious'
  | 'thrifty'
  | 'owl'
  | 'loner'
  | 'romantic'
  | 'jealous'
  | 'family'
  | 'mischief'
  | 'bookworm'
  | 'animals'
  | 'messy';

export type GenderId = 'female' | 'male' | 'neutral';
export type AgeGroupId =
  | 'newborn'
  | 'infant'
  | 'toddler'
  | 'child'
  | 'teen'
  | 'young_adult'
  | 'adult'
  | 'elder';
export type LifespanMode = 'short' | 'normal' | 'long';
export type BodyBuildId = 'slim' | 'average' | 'athletic' | 'curvy';
export type FaceShapeId = 'oval' | 'round' | 'angular' | 'heart';
export type EyebrowStyleId = 'natural' | 'arched' | 'thick';
export type FacialHairId = 'none' | 'stubble' | 'beard' | 'moustache' | 'goatee' | 'fullbeard';

export type HairStyleId =
  | 'short'
  | 'bob'
  | 'ponytail'
  | 'curly'
  | 'long'
  | 'mohawk'
  | 'wavy'
  | 'bun'
  | 'bald'
  | 'buzz'
  | 'sidepart'
  | 'quiff'
  | 'pixie'
  | 'lob'
  | 'fringe'
  | 'halfup'
  | 'braid'
  | 'twinbraids'
  | 'pigtails'
  | 'topknot'
  | 'afro';

export type OutfitStyleId =
  | 'casual'
  | 'cozy'
  | 'sporty'
  | 'formal'
  | 'dress'
  | 'streetwear'
  | 'shorts'
  | 'sweater'
  | 'overalls'
  | 'skirt'
  | 'sundress'
  | 'tank'
  | 'tracksuit'
  | 'suit'
  | 'gown'
  | 'pajama'
  | 'nightgown'
  | 'coat'
  | 'puffer';

export type HatId = 'none' | 'hat' | 'cap' | 'beanie' | 'veil';
export type GlassesId = 'none' | 'glasses' | 'round' | 'sun';
export type PatternId = 'none' | 'stripes' | 'dots' | 'check' | 'flowers';
export type DetailId = 'earrings' | 'necklace' | 'flower' | 'freckles' | 'blush' | 'mole' | 'sick';

/** What a person puts on for an occasion; the everyday clothes lie in the appearance itself */
export type OutfitSlot = 'sleep' | 'sport' | 'party' | 'wedding' | 'winter';
export interface Outfit {
  outfitStyle: OutfitStyleId;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  pattern?: PatternId;
  hat?: HatId;
}

/** Sliders of face and body, each -1..1 with 0 in the middle */
export type ShapeKey =
  | 'height'
  | 'shoulders'
  | 'chest'
  | 'belly'
  | 'waist'
  | 'hips'
  | 'arms'
  | 'legs'
  | 'faceWidth'
  | 'cheeks'
  | 'jaw'
  | 'chin'
  | 'eyes'
  | 'eyeGap'
  | 'brows'
  | 'nose'
  | 'noseWidth'
  | 'mouth'
  | 'lips'
  | 'ears';

export type AccessoryId = 'none' | 'glasses' | 'hat';

export type WallDisplayMode = 'cutaway' | 'low' | 'full' | 'roof';

export type CameraPreset = 'isometric' | 'closeup' | 'topdown' | 'garden';

export type GameMode = 'live' | 'build';

export type ActiveDrawer =
  | null
  | 'cas'
  | 'skills'
  | 'career'
  | 'family'
  | 'phone'
  | 'bag'
  | 'business'
  | 'scenarios'
  | 'settings';

export type BuildCategory =
  | 'living'
  | 'bedroom'
  | 'kitchen'
  | 'bath'
  | 'skills'
  | 'garden'
  | 'floors'
  | 'walls';

export type MaterialFinishId = 'default' | 'matte' | 'wood' | 'velvet' | 'leather' | 'glossy' | 'metal';

export interface SimNeeds {
  energy: number;
  hunger: number;
  bladder: number;
  fun: number;
  social: number;
  hygiene: number;
  comfort: number;
}

export interface SkillProgress {
  level: number; // 1..10
  xp: number; // 0..100
}

export type SimSkills = Record<SkillKey, SkillProgress>;
export type ToddlerSkills = Record<ToddlerSkillKey, SkillProgress>;

export interface SimAppearance {
  gender?: GenderId;
  ageGroup?: AgeGroupId;
  bodyBuild?: BodyBuildId;
  faceShape?: FaceShapeId;
  eyeColor?: string;
  eyebrowStyle?: EyebrowStyleId;
  lipColor?: string;
  facialHair?: FacialHairId;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  outfitStyle: OutfitStyleId;
  /** Older saves: glasses or a hat; `glasses` and `hat` come first */
  accessory: AccessoryId;
  glasses?: GlassesId;
  hat?: HatId;
  pattern?: PatternId;
  details?: DetailId[];
  shape?: Partial<Record<ShapeKey, number>>;
  outfits?: Partial<Record<OutfitSlot, Outfit>>;
}

export interface SimMemory {
  id: string;
  day: number;
  text: string;
  emotion: SimEmotionId;
}

export interface SimMoodlet {
  id: string;
  emotion: SimEmotionId;
  label: string;
  expiresAtDayTime: number; // day * 24 + timeOfDay
}

export type CareerId =
  | 'doctor'
  | 'teacher'
  | 'chef'
  | 'artist'
  | 'programmer'
  | 'business'
  | 'scientist'
  | 'musician'
  | 'designer';

export type SchoolGrade = 'F' | 'D' | 'C' | 'B' | 'A';

export type SchoolProjectKind = 'solar_system' | 'volcano' | 'robot_model' | 'bridge_design';

export type PartTimeJobId = 'barista' | 'courier' | 'tutor' | 'shop_clerk';

export interface SchoolProgress {
  grade: SchoolGrade;
  performance: number; // 0..100
  homeworkDoneDay?: number;
  attendedDay?: number;
  /** Homework is done and waits to be handed in at the next class. */
  homeworkReady?: boolean;
  /** School days missed in a row. */
  missedInRow?: number;
  projectKind?: SchoolProjectKind;
  projectProgress: number; // 0..100
  projectCompletedCount: number;
  honorRollEarned?: boolean;
}

export interface CareerLevelDef {
  level: number;
  title: string;
  /** Pay for one full shift. */
  salary: number;
  /** Primary-skill level needed to be promoted INTO this level. */
  reqSkillLevel: number;
  /** Working weekdays at this level, 0 = Monday … 6 = Sunday. */
  workDays: number[];
  shiftStart: number;
  shiftEnd: number;
  /** Shifts to work at this level before the next promotion (normal lifespan; 0 at the top). */
  minShifts: number;
  /** A company car picks the Sim up (senior posts). */
  car?: boolean;
}

export interface CareerDef {
  id: CareerId;
  name: string;
  description: string;
  primarySkill: SkillKey;
  shiftStart: number; // hour 0..23
  shiftEnd: number;
  /** Working weekdays, 0 = Monday … 6 = Sunday. */
  workDays: number[];
  levels: CareerLevelDef[];
}

export type PaintingStyleId =
  | 'landscape'
  | 'floral'
  | 'abstract'
  | 'sunset'
  | 'masterpiece'
  | 'fruit'
  | 'cat'
  | 'field'
  | 'winter'
  | 'lighthouse'
  | 'forest'
  | 'city'
  | 'portrait'
  | 'castle'
  | 'planets';
export type PaintingTechniqueId =
  | 'oil'
  | 'watercolor'
  | 'pencil'
  | 'pastel'
  | 'popart'
  | 'ink'
  | 'minimal'
  | 'impression'
  | 'stained'
  | 'cubism'
  | 'mosaic'
  | 'neon';
export type PaintingSizeId = 'small' | 'medium' | 'large';

export interface EaselPaintingState {
  style: PaintingStyleId;
  /** Oil when left out */
  technique?: PaintingTechniqueId;
  /** Medium when left out */
  size?: PaintingSizeId;
  title: string;
  progress: number; // 0..100
  skillLevel: number; // 1..10
  quality: 'sketch' | 'nice' | 'great' | 'masterpiece';
  value: number;
  painterName: string;
  seed: number;
}

export type CropTypeId = 'strawberries' | 'sunflowers' | 'tomatoes' | 'lavender' | 'golden_roses' | 'potatoes' | 'beets' | 'cabbage';

export interface GardenPlantState {
  crop: CropTypeId;
  cropName: string;
  progress: number; // 0..100
  watered: boolean;
  skillLevel: number; // 1..10
  quality: 'common' | 'fresh' | 'organic' | 'premium';
  value: number;
}

export type ProgrammingProjectTypeId =
  | 'landing_page'
  | 'mobile_app'
  | 'indie_game'
  | 'ai_assistant'
  | 'tech_startup';

export interface ComputerProjectState {
  projectType: ProgrammingProjectTypeId;
  title: string;
  progress: number; // 0..100
  skillLevel: number; // 1..10
  quality: 'prototype' | 'beta' | 'release' | 'hit';
  value: number;
  developerName: string;
}

export type MealRecipeId =
  | 'fresh_salad'
  | 'veggie_omelette'
  | 'pasta_bolognese'
  | 'borscht'
  | 'grilled_salmon'
  | 'berry_cake'
  | 'sandwiches'
  | 'chicken_soup'
  | 'mushroom_soup'
  | 'oatmeal'
  | 'syrnyky'
  | 'pancakes'
  | 'shakshuka'
  | 'deruny'
  | 'varenyky'
  | 'holubtsi'
  | 'pizza'
  | 'pilaf'
  | 'lasagna'
  | 'chicken_kyiv'
  | 'beef_steak'
  | 'cookies'
  | 'apple_pie'
  | 'honey_cake'
  | 'fish_soup'
  | 'fried_fish'
  | 'birthday_cake';

export interface ServedMealState {
  recipeId: MealRecipeId;
  dishName: string;
  color: string;
  servingsLeft: number;
  quality: 'home' | 'tasty' | 'chef';
  hungerRestore: number;
  isBirthdayCake?: boolean;
  candlesLit?: boolean;
  /** Hours since the start of the game */
  cookedAt?: number;
  spoiled?: boolean;
  /** From one's own garden or the lake */
  own?: string[];
}

export type SocialTone = 'friendly' | 'funny' | 'romantic' | 'conflict';

export type FamilyRoleId = 'none' | 'partner' | 'fiance' | 'spouse' | 'parent' | 'child' | 'sibling';

/** What Sims like (or cannot stand) to talk about. */
export type TopicId = 'art' | 'sport' | 'food' | 'tech' | 'nature' | 'music' | 'books' | 'fashion';

export interface SocialInteractionDef {
  id: string;
  label: string;
  tone: SocialTone;
  durationSec: number;
  friendshipDelta: number;
  romanceDelta: number;
  trustDelta?: number;
  needEffects: Partial<SimNeeds>;
  charismaXp: number;
  animation: SimAction['animation'];
  minFriendship?: number;
  minRomance?: number;
  maxFriendship?: number;
  setsFamilyRole?: FamilyRoleId;
  isBreakup?: boolean;
  triggersEmotion?: SimEmotionId;
  triggersPregnancy?: boolean;
  isBellyTalk?: boolean;
  topic?: TopicId;
  cost?: number;
  /** Only for those who are good enough at it */
  needsSkill?: { skill: SkillKey; level: number };
  /** Only said in this mood, or by such a character */
  needsMood?: SimEmotionId;
  needsTrait?: TraitId;
}

export interface SimRelationship {
  pairKey: string; // sorted `${idA}::${idB}`
  simAId: string;
  simBId: string;
  friendship: number; // -100..100
  romance: number; // 0..100
  trust?: number; // 0..100
  familyRole?: FamilyRoleId;
  /** Conversations so far; after a few the two know how well they match */
  talks?: number;
  /** Last game day they spoke, and what that day already brought */
  lastDay?: number;
  today?: { day: number; friendship: number; romance: number; used: Record<string, number> };
  dates?: number;
  lastDateDay?: number;
  lastGiftDay?: number;
  /** Day they became a couple, got engaged or married */
  roleSinceDay?: number;
  /** Hours since day 0 of a quarrel that has not been made up yet */
  quarrelAt?: number;
  /** The step that was turned down, and when */
  refused?: { id: string; day: number };
  lastInteractionLabel?: string;
  lastDeltaText?: string;
  updatedAt: number;
}

export interface FloatingFeedback {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  color: string;
  createdAt: number;
}

/** Something lying on the lawn, waiting to be picked up */
export interface Find {
  id: string;
  /** data/finds.ts */
  item: string;
  at: 'home' | 'park' | 'lake';
  x: number;
  z: number;
  /** Hours since the start of the game */
  until: number;
}

export interface SimAction {
  /** Picked up (with id) or given away (engine/finds.ts) */
  find?: { id?: string; item: string };
  /** The dirt this action cleans up */
  messId?: string;
  /** Chosen by the Sim for fun: a wish of the player comes first */
  auto?: boolean;
  id: string;
  label: string;
  furnitureId?: string;
  lookAtFurnitureId?: string;
  /** Something else to look at, e.g. a picture on a wall */
  lookAt?: { x: number; z: number };
  targetSimId?: string;
  targetX: number;
  targetZ: number;
  durationSec: number;
  elapsedSec: number;
  needEffects: Partial<SimNeeds>;
  skillGain?: { skill: SkillKey; xp: number };
  moneyDelta?: number;
  statKey?: 'mealsCooked' | 'paintingsCreated' | 'workoutsDone' | 'socialChats' | 'plantsTended' | 'booksRead';
  animation:
    | 'idle'
    | 'walk'
    | 'sit'
    | 'sleep'
    | 'cook'
    | 'eat'
    | 'type'
    | 'paint'
    | 'workout'
    | 'talk'
    | 'wash'
    | 'garden'
    | 'play'
    | 'hug'
    | 'flirt'
    | 'argue'
    | 'dance'
    | 'swim'
    | 'meditate'
    | 'stargaze';
  selfMoodlet?: {
    emotion: SimEmotionId;
    label: string;
    durationHours: number;
  };
  hobbyKind?:
    | 'paint_easel'
    | 'plant_garden'
    | 'tend_garden'
    | 'harvest_garden'
    | 'code_project'
    | 'cook_fridge'
    | 'cook_prep'
    | 'cook_stove'
    | 'serve_meal'
    | 'eat_meal'
    | 'work_shift'
    | 'outing'
    | 'change_look'
    | 'blow_candles'
    | 'baby_care'
    | 'teach_toddler'
    | 'toddler_practice'
    | 'toddler_lesson'
    | 'school_day'
    | 'daycare'
    | 'escort'
    | 'phone_call'
    | 'escorted'
    | 'part_time_shift'
    | 'do_homework'
    | 'school_project'
    | 'help_homework'
    | 'writing'
    | 'mentor'
    | 'pupil';
  writingKind?: import('../data/skills').WritingKind;
  craft?: import('../engine/skills').CraftKind;
  /** Goods made for the shop at home (engine/business.ts) */
  biz?: string;
  /** How much a minute of it teaches compared with plain practice */
  pace?: number;
  /** Something done with a pet */
  pet?: { id: string; care: 'stroke' | 'play' | 'feed' | 'train' | 'show' | 'walk' };
  /** A trip to a place in town, with whom */
  /** A teenager out with friends */
  teenTrip?: { id: import('../data/teen').TeenTripId; sneaky?: boolean; friendId?: string };
  outing?: { place: import('../data/outings').OutingId; withIds: string[]; friendId?: string };
  paintingStyle?: PaintingStyleId;
  paintingTechnique?: PaintingTechniqueId;
  paintingSize?: PaintingSizeId;
  cropType?: CropTypeId;
  /** The harvest goes into the bag and is not sold */
  keepCrop?: boolean;
  /** The snowman or the angel being made (engine/snow.ts) */
  snow?: { x: number; z: number; rot?: number };
  /** Things from the bag that go into the dish */
  own?: string[];
  projectType?: ProgrammingProjectTypeId;
  recipeId?: MealRecipeId;
  /** The portion comes from the fridge */
  leftover?: ServedMealState;
  babyCareKind?: BabyCareKind;
  toddlerSkill?: ToddlerSkillKey;
  toddlerSkillXp?: number;
  /** What a chat with a toddler is about (engine/toddler.ts) */
  toddlerTopic?: string;
  /** The toddler has been called for it already */
  called?: boolean;
  schoolProjectKind?: SchoolProjectKind;
  chainId?: string;
  carryProp?: 'ingredients' | 'plate';
  carryColor?: string;
  isWalkOnly?: boolean;
  socialPayload?: {
    defId?: string;
    topic?: TopicId;
    cost?: number;
    targetSimId: string;
    friendshipDelta: number;
    romanceDelta: number;
    trustDelta?: number;
    tone: SocialTone;
    setsFamilyRole?: FamilyRoleId;
    isBreakup?: boolean;
    triggersEmotion?: SimEmotionId;
    triggersPregnancy?: boolean;
    isBellyTalk?: boolean;
  };
}

/** A toddler's way to daycare and back; `by` is the grown-up holding their hand. */
export interface DaycareTrip {
  phase: 'fetch' | 'toGate' | 'there' | 'toHome';
  by?: string;
  /** Where the toddler was picked up and is brought back to */
  homeX: number;
  homeZ: number;
  since: number;
}

export type BabyCareKind = 'feed' | 'diaper' | 'rock' | 'coo' | 'tummy_time' | 'first_food' | 'crib_rock' | 'smile';

export interface PregnancyState {
  partnerId: string;
  partnerName: string;
  startedAtDayTime: number;
  durationDays: number;
  trimesterNotified: 1 | 2 | 3;
  readyForBirth?: boolean;
  /** Two when twins are on the way */
  babies?: number;
}

/** A teenager's own affairs */
export interface TeenLife {
  /** Hour to be home by */
  curfew?: number;
  /** Day-times: allowed out until, not allowed out until */
  lateUntil?: number;
  groundedUntil?: number;
  club?: { id: import('../data/teen').TeenClubId; visits: number };
  /** The profession after school */
  dream?: CareerId;
  /** Days: asked for something, asked to stay out late, was not let out */
  askDay?: number;
  askedDay?: number;
  deniedDay?: number;
  lastAsk?: import('../data/teen').TeenAskId;
  /** Was asked to the leavers' ball */
  prom?: boolean;
}

export interface SimCharacter {
  /** Lifetime counters, wishes of the moment, points earned with them and what was bought for these */
  tally?: Partial<Record<import('../data/wishes').TallyKey, number>>;
  wishes?: import('../data/wishes').Wish[];
  /** Just come true: shown in the list until a new wish takes the place */
  wishesDone?: Array<{ id: string; icon: string; label: string; points: number }>;
  /** Day-time a new wish may come up */
  nextWishAt?: number;
  lifePoints?: number;
  /** The text being written */
  writing?: { kind: import('../data/skills').WritingKind; title: string; progress: number };
  /** Books that still sell */
  royalties?: Array<{ title: string; perDay: number; left: number }>;
  perks?: import('../data/wishes').PerkId[];
  /** Finished chapters of the lifelong dream, per dream */
  goalStages?: Record<string, number>;
  /** Day-time since when the Sim has had nothing to eat */
  starvingSince?: number;
  id: string;
  name: string;
  aspiration: string;
  traits: TraitId[];
  /** Feelings from the character that already came today */
  felt?: { day: number; ids: string[] };
  /** Habits of the character that were already seen today (engine/habits.ts) */
  ways?: { day: number; ids: string[] };
  appearance: SimAppearance;
  /** 0 dry .. 100 soaked, and -100 frozen .. 100 overheated (engine/weather.ts) */
  wet?: number;
  warm?: number;
  /** Clothes the player asked for, until the next night; otherwise people dress for the occasion */
  wears?: OutfitSlot | 'day';
  needs: SimNeeds;
  skills: SimSkills;
  x: number;
  z: number;
  rotationY: number;
  targetX: number;
  targetZ: number;
  path?: Array<{ x: number; z: number }>;
  currentAction: SimAction | null;
  /** Stands at the door of a bathroom somebody is using: the action that has to wait, the room and since when */
  /** In the pool or the lake just now (engine/swimming.ts) */
  inWater?: boolean;
  /** Game minutes until they are out of the water and may walk on */
  climbs?: number;
  waitsFor?: string;
  waitsRoom?: number;
  waitsSince?: number;
  actionQueue?: SimAction[];
  carryingProp?: 'ingredients' | 'plate' | null;
  carryingColor?: string;
  careerId?: CareerId;
  careerLevel: number;
  careerTitle: string;
  careerPerformance?: number; // 0..100
  lastWorkedDay?: number;
  /** Shifts worked since the last promotion or demotion. */
  careerShiftsAtLevel?: number;
  /** The boss has issued a warning: the next missed shift costs a level (or the job on probation). */
  careerWarning?: boolean;
  /** Recently demoted: two missed shifts here mean dismissal. */
  careerProbation?: boolean;
  /** Fired: no job until the player picks a new career. */
  isUnemployed?: boolean;
  /** Day the shift reminder / departure / missed-shift check last ran (one each per day). */
  careerReminderDay?: number;
  careerDepartDay?: number;
  careerMissedDay?: number;
  /** Progress of the current level's promotion task (minutes or times). */
  careerTaskProgress?: number;
  /** Today's small task; starts over every day. */
  careerDaily?: { day: number; progress: number; done: boolean };
  /** Paid days off still available (undefined = the starting allowance). */
  careerVacationDays?: number;
  /** Working days the player has booked off. */
  careerDaysOff?: { day: number; paid: boolean }[];
  /** Last day that was taken off. */
  careerDayOffDay?: number;
  /** On parental leave (kept up to date by the game tick). */
  careerOnLeave?: boolean;
  /** Last day parental-leave pay was settled. */
  careerLeavePaidDay?: number;
  /** The baby whose leave is about to end was already announced. */
  careerLeaveEndingFor?: string;
  /** The player ended the leave for this baby early. */
  careerLeaveEndedFor?: string;
  moodlets?: SimMoodlet[];
  memories?: SimMemory[];
  isVisitor?: boolean;
  visitorFriendId?: string;
  /** A guest goes home at this day-time (hours since day 0). */
  visitUntil?: number;
  /** The hired nanny (always a visitor as well) and the day-time she arrived. */
  isNanny?: boolean;
  /** Somebody met at a place in town: works there, or is there for the day */
  venueRole?: 'staff' | 'patron' | 'company';
  venueJob?: import('../data/venues').VenueJob;
  nannySince?: number;
  /** A daycare teacher who has come to fetch a toddler (a visitor as well). */
  isDaycareTeacher?: boolean;
  /** Called for somebody who is ill (a visitor as well) */
  isDoctor?: boolean;
  /** Came to the shop at home: what they are up to, since when, and what they want */
  customer?: { phase: 'in' | 'look' | 'wait' | 'out'; since: number; want?: string; n?: number; x?: number; z?: number };
  /** Uninvited visitor at night */
  isBurglar?: boolean;
  /** Toddler goes to daycare on weekdays; last day they left for it. */
  daycare?: boolean;
  daycareDay?: number;
  daycareTrip?: DaycareTrip;
  /** Fractional in-game days lived in the current life stage (0 .. stageDuration). */
  ageDays?: number;
  /** Bonus longevity days earned during Elder stage from Fitness / Active trait. */
  elderExtraDays?: number;
  /** Stage id for which the 1-day-left birthday/passing warning was already shown. */
  birthdayWarnedStage?: AgeGroupId;
  /** Original hair color stored before natural graying in Elder stage. */
  naturalHairColor?: string;
  /** Retired elder receiving daily pension instead of working shifts. */
  isRetired?: boolean;
  pensionAmount?: number;
  lastPensionDay?: number;
  /** In-game day the Sim was born (or joined). */
  bornOnDay?: number;
  /** Parent Sim IDs for family tree lineage. */
  parentIds?: string[];
  /** Not well: until when (it gets shorter with care), and the last tea and medicine */
  ill?: { id: IllnessId; since: number; until: number; teaAt?: number; medicineAt?: number };
  /** Day-time until which nothing new is caught */
  healthyUntil?: number;
  /** Kept at home from school on this day */
  sickDay?: number;
  adopted?: boolean;
  /** The dish eaten last, and how often in a row */
  lastMeal?: { id: MealRecipeId; times: number };
  /** Their favourite dish has been found out */
  knowsDish?: boolean;
  /** Active pregnancy state until birth of a newborn. */
  pregnancy?: PregnancyState;
  /** Toddler development skills (1..5): walking, talking, potty, thinking, imagination. */
  toddlerSkills?: ToddlerSkills;
  /** Unlocked Infant development milestones (hold head, roll over, crawl, first puree). */
  infantMilestones?: InfantMilestoneId[];
  /** Elementary / High School attendance, grades, daily homework & school projects. */
  school?: SchoolProgress;
  teen?: TeenLife;
  /** Teen part-time job id (available during Teen stage). */
  partTimeJobId?: PartTimeJobId;
  /** Teen part-time job level (1..3). */
  partTimeLevel?: number;
  /** Last in-game day teen completed a part-time shift. */
  lastPartTimeDay?: number;
  /** Last in-game day morning school reminder was sent. */
  schoolRemindedDay?: number;
  /** Days the pupil left for school / the missed classes were noted. */
  schoolDepartDay?: number;
  schoolMissedDay?: number;
  /** Generational rank within the household dynasty (1 = founder, 2 = child, 3 = grandchild...). */
  generation?: number;
}

export interface DeceasedSimRecord {
  id: string;
  name: string;
  aspiration: string;
  diedOnDay: number;
  bornOnDay: number;
  careerTitle: string;
  topSkillLevel: number;
  appearance: SimAppearance;
  parentIds?: string[];
  generation?: number;
  traits?: TraitId[];
  spouseId?: string;
  spouseName?: string;
  memories?: SimMemory[];
}

export interface FurnitureInteraction {
  id: string;
  label: string;
  durationSec: number;
  needEffects: Partial<SimNeeds>;
  skillGain?: { skill: SkillKey; xp: number };
  moneyDelta?: number;
  statKey?: SimAction['statKey'];
  animation: SimAction['animation'];
}

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: Exclude<BuildCategory, 'floors' | 'walls'>;
  price: number;
  width: number; // grid cells (X)
  depth: number; // grid cells (Z)
  defaultColor: string;
  swatches: string[];
  description: string;
  interactions: FurnitureInteraction[];
  packId?: string;
  eventRewardId?: string;
  /** Another model of this piece (data/variants.ts) */
  variantOf?: string;
  isEasel?: boolean;
  isGardenBed?: boolean;
  isComputer?: boolean;
  isFridge?: boolean;
  isStove?: boolean;
  isDiningSurface?: boolean;
  isWalkable?: boolean;
  /**
   * Hangs from the ceiling: Sims walk under it and other furniture can stand beneath it; only
   * another ceiling item can share its cell.
   */
  isCeiling?: boolean;
  /** Cells inside its rectangle that stay free (corner units), counted from the back left */
  gaps?: Array<[number, number]>;
  /** 'wall': hangs on a wall over what stands there; 'rug': lies under other furniture (engine/layers.ts) */
  layer?: 'wall' | 'rug';
  /** Fences, gates, mailbox, bins, yard trees: part of the lot, not counted as interior furniture. */
  isYardStructure?: boolean;
  isMailbox?: boolean;
}

export type PetKind = 'cat' | 'dog';

export interface Pet {
  id: string;
  kind: PetKind;
  name: string;
  coat: string;
  mark: string;
  needs: { food: number; fun: number; love: number; rest: number };
  /** How attached it is to each Sim, 0–100 */
  bond: Record<string, number>;
  /** Tricks learnt; the fraction is progress to the next one */
  tricks: number;
  x: number;
  z: number;
  rot: number;
  path: Array<{ x: number; z: number }>;
  /** `until` in absolute game hours */
  act: { id: 'sit' | 'sleep' | 'eat' | 'play' | 'trick'; until: number; furnitureId?: string } | null;
  /** Out for a walk */
  away?: boolean;
  hungrySince?: number;
}

/** Water cells "dx,dz" of a pool; 'r' cells have rounded corners */
export type PoolShape = Record<string, 's' | 'r'>;

export interface Business {
  kind: import('../data/business').BizKind;
  open: boolean;
  /** Opens by itself every morning */
  auto?: boolean;
  sellerId?: string;
  price: import('../data/business').BizPrice;
  /** Goods by product, `crop_…` for the harvest */
  stock: Record<string, number>;
  /** Own paintings for sale */
  art?: HungPicture[];
  /** 1 to 5 stars */
  rating: number;
  /** Things sold in all */
  sold: number;
  earned: number;
  today: { day: number; sold: number; income: number; lost: number };
  /** The last days it was open, newest first */
  past?: Array<{ day: number; sold: number; income: number; lost: number }>;
}

export interface PlacedFurniture {
  /** Pools: the shape the player drew */
  pool?: PoolShape;
  /** Portions left in a pet's bowl */
  petFood?: number;
  /** Out of order until somebody mends it */
  broken?: boolean;
  /** Somebody got it ready to surprise the next one */
  prankBy?: string;
  /** Made by hand: never breaks */
  sturdy?: boolean;
  /** Made better by hand: 1 good, 2 perfect */
  comfy?: 1 | 2;
  /** Day of the last upkeep */
  serviced?: number;
  instanceId: string;
  catalogId: string;
  /** Which model of `catalogId` it is (data/variants.ts); the plain one if missing */
  variant?: string;
  /** Stands on another piece: its id and the place on its top, counted from its middle before it is turned */
  on?: { id: string; x: number; z: number };
  /** Shifted from the middle of its cells by a part of a cell (engine/finePlace.ts) */
  off?: { x: number; z: number };
  gridX: number; // integer cell 0..11
  gridZ: number; // integer cell 0..11
  rotation: 0 | 1 | 2 | 3; // multiples of 90 deg
  color: string;
  materialFinish?: MaterialFinishId;
  easelState?: EaselPaintingState;
  gardenState?: GardenPlantState;
  computerState?: ComputerProjectState;
  servedMeal?: ServedMealState;
  /** Fridge: dishes put away */
  leftovers?: ServedMealState[];
  isOpen?: boolean;
  activeCookingColor?: string;
  /** Mailbox: last in-game day the mail was collected. */
  lastMailDay?: number;
  /** Memorial urn / tombstone inscription for a passed household member. */
  memorialSimName?: string;
  memorialEpitaph?: string;
  /** Lamps: automatic (on when an awake Sim is in the room after dark), or switched on/off by hand. */
  lightMode?: 'auto' | 'on' | 'off';
}

export type FloorPattern =
  | 'wood'
  | 'herringbone'
  | 'tile'
  | 'checker'
  | 'carpet'
  | 'stone'
  | 'terracotta'
  | 'deck'
  | 'parquet'
  | 'plank'
  | 'hexclay'
  | 'terrazzo'
  | 'cement'
  | 'ethnotile'
  | 'rush'
  | 'chevron'
  | 'diagonal'
  | 'claytile'
  | 'folktile'
  | 'medallion'
  | 'hemp'
  | 'linen'
  | 'cork'
  | 'inlay'
  | 'pebble';

export interface FloorStyle {
  id: string;
  name: string;
  color: string;
  accentColor: string;
  pattern: FloorPattern;
  price: number;
  packId?: string;
}

export type WallPattern =
  | 'plaster'
  | 'brick'
  | 'panel'
  | 'wood'
  | 'stripes'
  | 'botanical'
  | 'subway'
  | 'stonewall'
  | 'clay'
  | 'slats'
  | 'arches'
  | 'flutes'
  | 'relief'
  | 'wainscot'
  | 'claybrick'
  | 'h_carved'
  | 'h_stitch'
  | 'h_two'
  | 'h_ceramic'
  | 'h_three'
  | 'h_inlay'
  | 'h_vytynanka'
  | 'h_terra'
  | 'h_frames'
  | 'v_carved'
  | 'v_stitch'
  | 'v_two'
  | 'v_ceramic'
  | 'v_three'
  | 'v_inlay'
  | 'v_vytynanka'
  | 'v_terra'
  | 'carvedslats'
  | 'lozenges'
  | 'linenpanel'
  | 'whitebrick'
  | 'rosettes'
  | 'painted'
  | 'reed'
  | 'mural'
  | 'shingles'
  | 'stitchpaper';

export interface WallStyle {
  id: string;
  name: string;
  color: string;
  trimColor: string;
  pattern: WallPattern;
  price: number;
  packId?: string;
}

export interface WallSideCoating {
  styleId: string;
  color?: string;
}

export interface WallSegment {
  id: string;
  x: number;
  z: number;
  orientation: 'h' | 'v';
  opening?: 'none' | 'window' | 'door';
  openingColor?: string;
  /** Coating on North (-Z for 'h') or West (-X for 'v') wall face */
  coatA?: WallSideCoating;
  /** Coating on South (+Z for 'h') or East (+X for 'v') wall face */
  coatB?: WallSideCoating;
}

export type RoofShapeId = 'gable' | 'hip' | 'flat' | 'none';

export interface RoofSection {
  id: string;
  minX: number; // inclusive grid cell X
  minZ: number; // inclusive grid cell Z
  maxX: number; // exclusive grid bound X (width = maxX - minX >= 1)
  maxZ: number; // exclusive grid bound Z (depth = maxZ - minZ >= 1)
  shape?: Exclude<RoofShapeId, 'none'>;
  orientation?: 'x' | 'z';
  color?: string;
  /** Wooden boards of this colour under the ends of a gable */
  gable?: string;
}

export interface HungPicture {
  id: string;
  art: EaselPaintingState;
  /** Where it hangs; in the storeroom when left out */
  wallId?: string;
  side?: 'A' | 'B';
}

export interface HomeMess {
  id: string;
  kind: 'dirt' | 'crumbs' | 'puddle' | 'ash';
  x: number;
  z: number;
}

export interface Snowman {
  id: string;
  x: number;
  z: number;
  /** Which hat and scarf */
  look: number;
}
/** The picture a body leaves in the snow */
export interface SnowAngel {
  x: number;
  z: number;
  rot: number;
  size: number;
  /** Hour of the game */
  at: number;
}

export interface HouseLayout {
  /** Dirt waiting to be cleaned */
  mess?: HomeMess[];
  /** Saves from before there could be several */
  snowman?: { x: number; z: number };
  /** Built in winter, melt in spring (engine/snow.ts) */
  snowmen?: Snowman[];
  snowAngels?: SnowAngel[];
  name: string;
  gridSize: number; // 12
  floorTiles: Record<string, string>; // "x,z" -> "styleId" or "styleId|#rrggbb"
  wallStyleId: string;
  wallColor?: string; // optional custom color override for walls
  doorColor?: string; // default color for doors
  windowColor?: string; // default color for windows
  roofStyle?: RoofShapeId; // default 'gable'
  roofColor?: string; // default '#475569'
  roofSections?: RoofSection[]; // optional custom roof sections; when undefined/empty, auto-roof covers enclosed rooms
  walls: WallSegment[];
  furniture: PlacedFurniture[];
  /** The family's own paintings, on the walls and in the storeroom */
  pictures?: HungPicture[];
  /** Has, or once had, the second floor it was sold with (engine/villa.ts) */
  raised?: boolean;
  /** 2 = the waterfront villa already looks as on the map (engine/villa.ts) */
  villa?: number;
  /** Version of the yard layout (fence, mailbox, bin) seeded into this lot. */
  lotVersion?: number;
}

export interface ContentPack {
  id: string;
  title: string;
  version: string;
  releaseDate: string;
  sizeLabel: string;
  summary: string;
  highlights: string[];
  accentColor: string;
}

export interface EventTask {
  id: string;
  label: string;
  target: number;
  statType:
    | 'furnitureBought'
    | 'mealsCooked'
    | 'paintingsCreated'
    | 'socialChats'
    | 'plantsTended'
    | 'workoutsDone'
    | 'skillsLeveled';
}

export interface GameEvent {
  id: string;
  title: string;
  seasonLabel: string;
  daysLeft: number;
  description: string;
  rewardMoney: number;
  rewardItemId?: string;
  rewardItemLabel?: string;
  tasks: EventTask[];
}

export interface AchievementDef {
  id: string;
  title: string;
  category: 'Будівництво' | 'Навички' | 'Життя' | 'Соціум' | 'Сценарії';
  description: string;
  rewardMoney: number;
  target: number;
  metric:
    | 'furnitureCount'
    | 'furnitureBought'
    | 'mealsCooked'
    | 'paintingsCreated'
    | 'workoutsDone'
    | 'socialChats'
    | 'plantsTended'
    | 'maxSkillLevel'
    | 'friendsMaxed'
    | 'moneyEarned'
    | 'householdSize'
    | 'packsInstalled'
    | 'scenariosCompleted'
    | 'partiesHosted'
    | 'visitsMade'
    | 'daysPlayed'
    | 'maxGeneration'
    | 'schoolProjectsCompleted'
    | 'honorStudents'
    | 'eldersHonored';
}

export interface FriendProfile {
  id: string;
  name: string;
  tagline: string;
  friendship: number; // 0..100
  appearance: SimAppearance;
  house: HouseLayout;
  giftsSent: number;
  lastVisitDay?: number;
}

export interface ScenarioGoal {
  id: string;
  label: string;
  type: 'money' | 'skillLevel' | 'furnitureCount' | 'mealsCooked' | 'paintingsCreated' | 'friendshipCount';
  target: number;
  skillKey?: SkillKey;
}

export interface ScenarioRule {
  fastDecay?: boolean;
  doubleXp?: boolean;
  bonusIncome?: boolean;
}

export interface GameScenario {
  id: string;
  title: string;
  description: string;
  author: string;
  isCustom?: boolean;
  startingMoney: number;
  dayLimit: number; // 0 = unlimited
  goals: ScenarioGoal[];
  rules: ScenarioRule;
}

export interface GameStats {
  furnitureBought: number;
  mealsCooked: number;
  paintingsCreated: number;
  workoutsDone: number;
  socialChats: number;
  plantsTended: number;
  booksRead: number;
  skillsLeveled: number;
  moneyEarned: number;
  partiesHosted: number;
  visitsMade: number;
  scenariosCompleted: number;
}

export interface NotificationToast {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'info' | 'success' | 'reward' | 'warning';
}

/** Household childcare settings and today's notices. */
export interface ChildcareState {
  /** The nanny comes whenever nobody at home can look after a little one */
  nannyOn?: boolean;
  warnedDay?: number;
  aloneDay?: number;
}

export interface PhoneMessage {
  id: string;
  /** The Sim of the household this conversation belongs to */
  simId: string;
  contactId: string;
  mine: boolean;
  kind?: 'howareyou' | 'thinking' | 'plans';
  text: string;
  /** Hours since day 0 */
  at: number;
  read: boolean;
  /** A friend asks whether they may drop in */
  asksToVisit?: boolean;
}

/** A friend who has announced a visit; the player may still say no. */
export interface AnnouncedVisit {
  friendId: string;
  simId: string;
  at: number;
}

export interface PhoneState {
  visit?: AnnouncedVisit | null;
  /** Last day friends thought about getting in touch */
  ideaDay?: number;
  messages: PhoneMessage[];
  pending: Array<{ simId: string; contactId: string; kind: 'howareyou' | 'thinking' | 'plans'; at: number }>;
}

export type PlannedEventKind = 'party' | 'birthday' | 'date' | 'wedding';
export interface PlannedEvent {
  id: string;
  kind: PlannedEventKind;
  hostId: string;
  guestIds: string[];
  /** Hours since day 0 */
  at: number;
  /** Wedding: the one the host marries */
  partnerId?: string;
}

/** A celebration that is going on at home; times are hours since day 0 */
export interface LiveParty {
  id: string;
  kind: PlannedEventKind;
  hostId: string;
  guestIds: string[];
  couple?: [string, string];
  birthdayId?: string;
  birthdayStage?: string;
  start: number;
  end: number;
  /** Middle of the dance floor */
  floor: { x: number; z: number };
  /** Where the two stand, and which way the guests are */
  altar?: { x: number; z: number; fx: number; fz: number };
  /** How often each goal has happened */
  done: Partial<Record<import('../data/party').PartyGoalId, number>>;
  scene?: { id: import('../data/party').PartySceneId; phase: string; since: number; leads: string[] };
  /** When the last confetti flew */
  confetti?: number;
  /** Asked when the guests have gone */
  housing?: { simId: string; partnerId: string; wedding: boolean };
}

/** How close one family is to a neighbour; the neighbours themselves are shared by the whole town */
export interface FriendLink {
  friendship: number;
  giftsSent: number;
  lastVisitDay?: number;
}

/** Everything that belongs to one family, kept while another family is played */
export type ParkedFamily = Omit<
  GameState,
  | 'version'
  | 'speed'
  | 'house'
  | 'friends'
  | 'town'
  | 'installedPackIds'
  | 'customScenarios'
  | 'agingEnabled'
  | 'lifespan'
  | 'visitingFriendId'
  | 'townsfolk'
  | 'lastSavedAt'
> & {
  /** null = in the reserve, without a home */
  house: HouseLayout | null;
  friendLinks: Record<string, FriendLink>;
};

export interface Household {
  id: string;
  name: string;
  /** Where the family lives; null = in the reserve */
  lotId: string | null;
  /** null = the family being played, whose life is in GameState itself */
  parked: ParkedFamily | null;
}

export type TownDecorKind = 'tree' | 'autumn' | 'pine' | 'bush' | 'flowers' | 'bench' | 'lamp';

/** Something the player set out in the town */
export interface TownDecor {
  id: string;
  kind: TownDecorKind;
  x: number;
  z: number;
  size?: number;
  angle?: number;
}

export interface TownState {
  /** Greenery, benches and lamps; undefined = as the town starts out */
  decor?: TownDecor[];
  name: string;
  activeId: string;
  households: Household[];
  /** Homes families have moved out of, by lot: they stay on the map and can be bought again */
  vacant?: Record<string, HouseLayout>;
}

export interface GameState {
  /** All families of the player and where they live */
  town?: TownState;
  phone?: PhoneState;
  plannedEvent?: PlannedEvent | null;
  party?: LiveParty;
  /** Holidays the family made up itself */
  ownHolidays?: import('../data/holidays').OwnHoliday[];
  fest?: import('../data/holidays').Festival;
  /** A neighbour has people over today */
  invite?: import('../engine/neighbours').Invitation;
  /** When the family came to the neighbour it is visiting */
  visitSince?: number;
  /** Stars of the last celebration, by holiday */
  festStars?: Record<string, number>;
  /** The doctor is on the way or here, for whom */
  doctor?: { simId: string; at: number };
  /** A child who moves in on this day-time */
  adoption?: { child: SimCharacter; parentId: string; at: number };
  /** Furniture as it stood when no room for a toddler's bed was found */
  bedAskedFor?: string;
  /** Things nobody can get to, as last told */
  barredNote?: string;
  bills?: { due?: { amount: number; sinceDay: number }; powerOff?: boolean; autopay?: boolean };
  finds?: Find[];
  /** When finds were last laid out, by place */
  findSlot?: Partial<Record<Find['at'], number>>;
  /** What the family has found and still owns */
  bag?: Record<string, number>;
  /** Everything ever found, and the full collections */
  album?: string[];
  albumsDone?: string[];
  /** The heaviest fish so far */
  fishRecord?: { item: string; kg: number; by: string };
  /** Something is burning */
  fire?: { furnitureId: string; x: number; z: number; power: number; since: number; firemenAt?: number; spread?: boolean };
  burglar?: { lastDay: number };
  /** A decision waiting for the player while somebody is at work */
  chance?: { simId: string; cardId: string };
  /** A teenager waits for a yes or a no */
  teenAsk?: { simId: string; id: import('../data/teen').TeenAskId; at: number; arg?: number };
  /** A couple that has just married, or decided to live together, is choosing where */
  housingChoice?: { simId: string; partnerId: string; wedding: boolean };
  childcare?: ChildcareState;
  version: number;
  money: number;
  day: number;
  timeOfDay: number; // 0..24 hours
  weather?: WeatherType;
  /** Tomorrow's sky, as the calendar foretells it */
  weatherNext?: WeatherType;
  /** Day-time the last puddles have dried */
  puddlesUntil?: number;
  /** Last day the young ones went out to play in the snow, the puddles or the heat */
  yardPlayDay?: number;
  /** Animals of the played family */
  pets?: Pet[];
  speed: 0 | 1 | 2 | 3;
  sims: SimCharacter[];
  selectedSimId: string;
  relationships: SimRelationship[];
  house: HouseLayout;
  installedPackIds: string[];
  claimedEventIds: string[];
  unlockedRewardItemIds: string[];
  unlockedAchievementIds: string[];
  friends: FriendProfile[];
  visitingFriendId: string | null;
  /** The family is out at a place in town; `home` = those who stayed, living on out of sight */
  venue?: { id: import('../data/venues').VenueId; since: number; home: SimCharacter[]; friendId?: string };
  /** People of the town nobody knows well yet */
  townsfolk?: Array<Pick<SimCharacter, 'id' | 'name' | 'appearance'>>;
  /** The family's shop at home */
  business?: Business;
  invitedFriendId: string | null;
  customScenarios: GameScenario[];
  activeScenarioId: string | null;
  activeScenarioStartDay: number;
  /** Kept aside while a scenario is played, with the counters its goals start from */
  scenarioPurse?: { savings: number; budget: number; meals: number; paintings: number };
  completedScenarioIds: string[];
  stats: GameStats;
  /** Lifecycle & aging preferences (defaults: agingEnabled = true, lifespan = 'normal'). */
  agingEnabled?: boolean;
  lifespan?: LifespanMode;
  /** Archive of passed elders so family memory and dynasty history persist. */
  deceasedSims?: DeceasedSimRecord[];
  lastSavedAt: number;
}
