import { TRAIT_IDS, TRAITS } from '../data/traits';
import {
  AgeGroupId,
  DeceasedSimRecord,
  FamilyRoleId,
  GameState,
  InfantMilestoneId,
  LifespanMode,
  NeedKey,
  PartTimeJobId,
  PregnancyState,
  SchoolGrade,
  SchoolProgress,
  SchoolProjectKind,
  ShapeKey,
  SimAppearance,
  SimCharacter,
  SimMemory,
  SimRelationship,
  SkillKey,
  ToddlerSkillKey,
  ToddlerSkills,
  TraitId,
} from '../types/game';
import { CAREERS } from '../data/catalog';

/** Ordered sequence of all 8 life stages (matches Sims lifecycle reference). */
export const AGE_STAGE_ORDER: readonly AgeGroupId[] = [
  'newborn',
  'infant',
  'toddler',
  'child',
  'teen',
  'young_adult',
  'adult',
  'elder',
] as const;

export interface AgeStageDef {
  id: AgeGroupId;
  label: string;
  shortLabel: string;
  labelEn: string;
  /** Base stage duration in game days for each lifespan preset. */
  durations: Record<LifespanMode, number>;
  /** True for elder stage where healthy Sims earn extra longevity days ("7+", "14+", "56+"). */
  hasBonusDays?: boolean;
  /** Active needs relevant at this life stage. */
  activeNeeds: NeedKey[];
  summary: string;
  accentColor: string;
  /** Whether the Sim can take a full-time adult career. */
  canWorkFullTime: boolean;
  /** Whether the Sim attends school (elementary or high school). */
  attendsSchool: boolean;
  /** Whether the Sim can take a teen part-time job. */
  canPartTimeJob: boolean;
  /** Whether romantic interactions are unlocked. */
  canRomance: boolean;
  /** Whether the Sim can walk freely on the lot. */
  canWalkFreely: boolean;
}

export const AGE_STAGE_META: Record<AgeGroupId, AgeStageDef> = {
  newborn: {
    id: 'newborn',
    label: 'Новонароджений',
    shortLabel: 'Новонар.',
    labelEn: 'Newborn',
    durations: { short: 0.5, normal: 1, long: 4 },
    activeNeeds: ['hunger', 'hygiene', 'energy', 'social'],
    summary: 'Прив’язаний до колиски; повністю залежить від дорослих.',
    accentColor: '#f9a8d4',
    canWorkFullTime: false,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: false,
    canWalkFreely: false,
  },
  infant: {
    id: 'infant',
    label: 'Немовля',
    shortLabel: 'Немовля',
    labelEn: 'Infant',
    durations: { short: 2.5, normal: 5, long: 20 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social'],
    summary: 'Починає повзати, пробує першу їжу, спить у ліжечку.',
    accentColor: '#fbcfe8',
    canWorkFullTime: false,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: false,
    canWalkFreely: false,
  },
  toddler: {
    id: 'toddler',
    label: 'Малюк',
    shortLabel: 'Малюк',
    labelEn: 'Toddler',
    durations: { short: 3.5, normal: 7, long: 28 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun'],
    summary: 'Вчиться ходити, говорити й користуватися горщиком.',
    accentColor: '#fde68a',
    canWorkFullTime: false,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: false,
    canWalkFreely: true,
  },
  child: {
    id: 'child',
    label: 'Дитина',
    shortLabel: 'Дитина',
    labelEn: 'Child',
    durations: { short: 7, normal: 14, long: 56 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun', 'comfort'],
    summary: 'Ходить до молодшої школи, виконує домашні завдання й проєкти.',
    accentColor: '#86efac',
    canWorkFullTime: false,
    attendsSchool: true,
    canPartTimeJob: false,
    canRomance: false,
    canWalkFreely: true,
  },
  teen: {
    id: 'teen',
    label: 'Підліток',
    shortLabel: 'Підліток',
    labelEn: 'Teen',
    durations: { short: 10.5, normal: 21, long: 84 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun', 'comfort'],
    summary: 'Старша школа, підробітки, перше кохання та дорослі навички.',
    accentColor: '#7dd3fc',
    canWorkFullTime: false,
    attendsSchool: true,
    canPartTimeJob: true,
    canRomance: true,
    canWalkFreely: true,
  },
  young_adult: {
    id: 'young_adult',
    label: 'Молодий дорослий',
    shortLabel: 'Молодий',
    labelEn: 'Young Adult',
    durations: { short: 14, normal: 28, long: 112 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun', 'comfort'],
    summary: 'Пік активності: кар’єра, кохання, шлюб, діти й повна свобода.',
    accentColor: '#34d399',
    canWorkFullTime: true,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: true,
    canWalkFreely: true,
  },
  adult: {
    id: 'adult',
    label: 'Дорослий',
    shortLabel: 'Дорослий',
    labelEn: 'Adult',
    durations: { short: 21, normal: 42, long: 168 },
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun', 'comfort'],
    summary: 'Кар’єрні вершини, виховання дітей, зрілість та досвід.',
    accentColor: '#60a5fa',
    canWorkFullTime: true,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: true,
    canWalkFreely: true,
  },
  elder: {
    id: 'elder',
    label: 'Літній вік',
    shortLabel: 'Літній',
    labelEn: 'Elder',
    durations: { short: 7, normal: 14, long: 56 },
    hasBonusDays: true,
    activeNeeds: ['hunger', 'bladder', 'energy', 'hygiene', 'social', 'fun', 'comfort'],
    summary: 'Пенсія, сповільнений темп, мудрість і природне завершення шляху.',
    accentColor: '#c4b5fd',
    canWorkFullTime: true,
    attendsSchool: false,
    canPartTimeJob: false,
    canRomance: true,
    canWalkFreely: true,
  },
};

export interface LifespanPresetDef {
  id: LifespanMode;
  label: string;
  labelEn: string;
  totalDaysLabel: string;
  scaleFromNormal: number;
}

export const LIFESPAN_PRESETS: readonly LifespanPresetDef[] = [
  { id: 'short', label: 'Коротка', labelEn: 'Short', totalDaysLabel: '~66 дн.', scaleFromNormal: 0.5 },
  { id: 'normal', label: 'Звичайна', labelEn: 'Normal', totalDaysLabel: '~132 дн.', scaleFromNormal: 1 },
  { id: 'long', label: 'Довга', labelEn: 'Long', totalDaysLabel: '~528 дн.', scaleFromNormal: 4 },
] as const;

export function getSimAgeGroup(sim: SimCharacter): AgeGroupId {
  return sim.appearance.ageGroup ?? 'young_adult';
}

/** Teenagers and older (старша школа+) may pick up babies to rock, feed, and change diapers. */
export function canPickUpBaby(sim: SimCharacter): boolean {
  const stage = getSimAgeGroup(sim);
  return stage === 'teen' || stage === 'young_adult' || stage === 'adult' || stage === 'elder';
}

/** Elementary-school children and older may rock a baby in the crib, smile, and talk without lifting. */
export function canComfortBabyInCrib(sim: SimCharacter): boolean {
  return getSimAgeGroup(sim) === 'child' || canPickUpBaby(sim);
}

export function getNextAgeStage(stage: AgeGroupId): AgeGroupId | null {
  const idx = AGE_STAGE_ORDER.indexOf(stage);
  if (idx < 0 || idx >= AGE_STAGE_ORDER.length - 1) return null;
  return AGE_STAGE_ORDER[idx + 1];
}

/** Calculates longevity bonus days for elders based on Fitness skill and Active trait. */
export function computeElderBonusDays(sim: SimCharacter, lifespan: LifespanMode): number {
  const fitnessLvl = sim.skills?.fitness?.level ?? 1;
  const activeBonus = sim.traits?.includes('active') ? 3 : 0;
  const normalBonus = Math.round((fitnessLvl - 1) * 0.75 + activeBonus);
  const scale = lifespan === 'short' ? 0.5 : lifespan === 'long' ? 4 : 1;
  return Math.max(0, Math.round(normalBonus * scale));
}

/** Total days for the Sim's current stage under the active lifespan preset. */
export function getStageDurationDays(
  stage: AgeGroupId,
  lifespan: LifespanMode,
  sim?: SimCharacter
): number {
  const base = AGE_STAGE_META[stage].durations[lifespan];
  if (stage === 'elder' && sim) {
    const bonus = sim.elderExtraDays ?? computeElderBonusDays(sim, lifespan);
    return base + bonus;
  }
  return base;
}

export function getSimLifeProgress(
  sim: SimCharacter,
  lifespan: LifespanMode
): {
  stage: AgeGroupId;
  meta: AgeStageDef;
  ageDays: number;
  totalDays: number;
  remainingDays: number;
  percent: number;
  nextStage: AgeGroupId | null;
  isFinalDays: boolean;
} {
  const stage = getSimAgeGroup(sim);
  const meta = AGE_STAGE_META[stage];
  const ageDays = Math.max(0, sim.ageDays ?? 0);
  const totalDays = Math.max(0.5, getStageDurationDays(stage, lifespan, sim));
  const remainingDays = Math.max(0, totalDays - ageDays);
  const percent = Math.min(100, Math.max(0, (ageDays / totalDays) * 100));
  const nextStage = getNextAgeStage(stage);
  const isFinalDays = remainingDays <= (totalDays <= 1 ? 0.25 : 1);
  return { stage, meta, ageDays, totalDays, remainingDays, percent, nextStage, isFinalDays };
}

/**
 * The birthday is close enough for a cake to celebrate it: the last quarter of the stage
 * (at least the last game day). Blowing candles any earlier is just a party, not an age-up.
 */
export function isBirthdayNear(sim: SimCharacter, lifespan: LifespanMode): boolean {
  const p = getSimLifeProgress(sim, lifespan);
  if (!p.nextStage) return false;
  return p.remainingDays <= Math.max(1, p.totalDays * 0.25);
}

/** Formats remaining days cleanly for UI (supports 0.5-day newborn & sub-day countdowns). */
export function formatDaysLeft(days: number, lang: 'uk' | 'en' = 'uk'): string {
  if (days <= 0.04) return lang === 'en' ? 'Today' : 'Сьогодні';
  if (days < 1) {
    const hours = Math.max(1, Math.round(days * 24));
    return lang === 'en' ? `${hours}h` : `${hours} год`;
  }
  const rounded = days < 5 ? Math.round(days * 2) / 2 : Math.ceil(days);
  if (lang === 'en') return `${rounded}d`;
  const txt = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  return `${txt} дн.`;
}

/** Calculates daily retirement pension based on career level and past salary. */
export function calculateDailyPension(sim: SimCharacter, currentSalary: number): number {
  if (sim.pensionAmount && sim.pensionAmount > 0) return sim.pensionAmount;
  const levelBonus = (sim.careerLevel ?? 1) * 35;
  return Math.max(110, Math.round(currentSalary * 0.42 + levelBonus));
}

/** Natural silver/gray hair color chosen when a Sim transitions into Elder stage. */
const ELDER_GRAY_PALETTE = ['#cbd5e1', '#94a3b8', '#e2e8f0', '#b8c0cc'];

export function pickElderHairColor(simId: string): string {
  let hash = 0;
  for (let i = 0; i < simId.length; i++) hash = (hash * 31 + simId.charCodeAt(i)) | 0;
  return ELDER_GRAY_PALETTE[Math.abs(hash) % ELDER_GRAY_PALETTE.length];
}

/**
 * Transitions a Sim to the next life stage, updating appearance (natural graying for elders),
 * career eligibility, ageDays counter, and returning a human-readable Ukrainian milestone summary.
 */
export function transitionSimToNextStage(
  sim: SimCharacter,
  lifespan: LifespanMode
): {
  updated: SimCharacter;
  fromStage: AgeGroupId;
  toStage: AgeGroupId;
  headline: string;
  detail: string;
} | null {
  const fromStage = getSimAgeGroup(sim);
  const toStage = getNextAgeStage(fromStage);
  if (!toStage) return null;

  const toMeta = AGE_STAGE_META[toStage];
  const naturalHairColor = sim.naturalHairColor ?? sim.appearance.hairColor;
  const nextHairColor =
    toStage === 'elder' ? pickElderHairColor(sim.id) : sim.appearance.hairColor;

  let nextCareerTitle = sim.careerTitle;
  if (toStage === 'infant') nextCareerTitle = 'Немовля';
  else if (toStage === 'toddler') nextCareerTitle = 'Малюк';
  else if (toStage === 'child') nextCareerTitle = 'Молодший школяр';
  else if (toStage === 'teen') nextCareerTitle = 'Старшокласник';

  const elderExtraDays =
    toStage === 'elder' ? computeElderBonusDays(sim, lifespan) : sim.elderExtraDays;

  // Initialize Infant milestones, Toddler skills, School progress & Graduation bonuses cleanly
  let nextInfantMilestones = sim.infantMilestones;
  let nextToddlerSkills = sim.toddlerSkills;
  let nextSkills = sim.skills;
  let nextSchool = sim.school;
  let nextCareerLevel = sim.careerLevel;
  let nextPartTimeJobId = sim.partTimeJobId;
  let nextPartTimeLevel = sim.partTimeLevel;
  let toddlerMasteryBonus = false;
  let honorGradBonus = false;
  let dream: (typeof CAREERS)[number] | undefined;

  if (toStage === 'infant') {
    nextInfantMilestones = sim.infantMilestones ? [...sim.infantMilestones] : [];
  } else if (toStage === 'toddler') {
    const base = ensureToddlerSkills(sim);
    const ms = new Set(sim.infantMilestones ?? []);
    if (ms.has('crawl')) {
      base.walking = { level: Math.max(base.walking.level, 1), xp: Math.max(base.walking.xp, 45) };
    }
    if (ms.has('first_puree')) {
      base.thinking = { level: Math.max(base.thinking.level, 1), xp: Math.max(base.thinking.xp, 35) };
    }
    nextToddlerSkills = base;
  } else if (toStage === 'child') {
    nextSchool = createDefaultSchoolProgress();
    if (fromStage === 'toddler') {
      const ts = ensureToddlerSkills(sim);
      const mastered = (Object.keys(ts) as ToddlerSkillKey[]).filter((k) => ts[k].level >= 3).length;
      if (mastered >= 2) {
        toddlerMasteryBonus = true;
        nextSkills = { ...sim.skills };
        const bonusMap: Array<[ToddlerSkillKey, SkillKey]> = [
          ['walking', 'fitness'],
          ['talking', 'charisma'],
          ['thinking', 'logic'],
          ['imagination', 'creativity'],
        ];
        for (const [tk, sk] of bonusMap) {
          if (ts[tk].level >= 3 && nextSkills[sk]) {
            const bonusLvl = ts[tk].level >= 5 ? 3 : 2;
            nextSkills[sk] = {
              level: Math.max(nextSkills[sk].level, bonusLvl),
              xp: nextSkills[sk].xp,
            };
          }
        }
      }
    }
  } else if (toStage === 'teen') {
    const prevSchool = sim.school;
    nextSchool = {
      ...createDefaultSchoolProgress(),
      grade: prevSchool?.grade === 'A' ? 'B' : prevSchool?.grade ?? 'C',
      performance: prevSchool?.grade === 'A' ? 55 : 30,
      projectCompletedCount: prevSchool?.projectCompletedCount ?? 0,
    };
  } else if (toStage === 'young_adult') {
    if (fromStage === 'teen' && (sim.school?.grade === 'A' || sim.school?.honorRollEarned)) {
      honorGradBonus = true;
      nextCareerLevel = Math.max(sim.careerLevel, 2);
    }
    // Straight into the profession chosen at school; who has already learnt for it starts higher
    if (fromStage === 'teen' && sim.teen?.dream) {
      dream = CAREERS.find((c) => c.id === sim.teen!.dream);
      if (dream && sim.skills[dream.primarySkill].level >= 4) nextCareerLevel = Math.min(3, Math.max(1, nextCareerLevel) + 1);
    }
    nextPartTimeJobId = undefined;
    nextPartTimeLevel = undefined;
  }

  const updated: SimCharacter = {
    ...sim,
    ageDays: 0,
    birthdayWarnedStage: undefined,
    teen: toStage === 'teen' ? sim.teen : undefined,
    ...(dream ? { careerId: dream.id, isUnemployed: false } : {}),
    naturalHairColor,
    elderExtraDays,
    careerLevel: nextCareerLevel,
    // A graduate gets the title of their career level instead of the old school title
    careerTitle:
      toStage === 'young_adult' && (fromStage === 'teen' || fromStage === 'child')
        ? (dream ?? CAREERS.find((c) => c.id === sim.careerId))?.levels[Math.max(1, nextCareerLevel ?? 1) - 1]?.title ??
          'Початківець'
        : nextCareerTitle,
    skills: nextSkills,
    infantMilestones: nextInfantMilestones,
    toddlerSkills: nextToddlerSkills,
    school: nextSchool,
    partTimeJobId: nextPartTimeJobId,
    partTimeLevel: nextPartTimeLevel,
    appearance: {
      ...sim.appearance,
      ageGroup: toStage,
      hairColor: nextHairColor,
    },
  };

  const firstName = sim.name.split(' ')[0];
  let detail = toMeta.summary;
  if (toStage === 'infant') {
    detail = 'Час перших етапів розвитку: тримати голівку, перевертатися, повзати й куштувати перше пюре!';
  } else if (toStage === 'toddler') {
    detail = 'Починається навчання ходьби, мовлення, горщика, мислення та уяви!';
  } else if (toStage === 'elder') {
    detail = 'Тепер доступна пенсія та передача досвіду молодшому поколінню.';
  } else if (toStage === 'young_adult') {
    detail = honorGradBonus
      ? `Атестат ${sim.school?.grade ?? 'A'}. ${dream ? `Перша робота: ${dream.name.toLowerCase()}, рівень ${nextCareerLevel}` : 'Кар’єра стартує одразу з 2-го рівня'}, відкрито шлюб і сім’ю.`
      : dream
      ? `Атестат ${sim.school?.grade ?? 'C'}. Перша робота: ${dream.name.toLowerCase()}, рівень ${nextCareerLevel}.`
      : 'Відкрито всі дорослі кар’єри, шлюб і створення сім’ї.';
  } else if (toStage === 'adult') {
    detail = 'Зрілий вік: розквіт кар’єри й сімейного життя.';
  } else if (toStage === 'teen') {
    detail = 'Старша школа (08:00–12:30): менше уроків, доступні підробітки після обіду й підліткова романтика!';
  } else if (toStage === 'child') {
    detail = toddlerMasteryBonus
      ? 'Бонус «Щасливий малюк»! Персонаж іде до молодшої школи з чудовим стартом навичок.'
      : 'Персонаж іде до молодшої школи (08:00–14:00): уроки, ДЗ та шкільні проєкти!';
  }

  return {
    updated,
    fromStage,
    toStage,
    headline: `День народження: ${firstName} — тепер ${toMeta.label.toLowerCase()}!`,
    detail,
  };
}

/** Computes family inheritance left by a passing Elder based on their career, skills, and generation. */
export function calculateElderInheritance(sim: SimCharacter): number {
  const topSkill = Math.max(
    1,
    ...(Object.values(sim.skills) as Array<{ level: number }>).map((s) => s.level)
  );
  const gen = Math.max(1, sim.generation ?? 1);
  return Math.max(400, 350 * Math.max(1, sim.careerLevel) + 120 * topSkill + 200 * (gen - 1));
}

/** Builds a DeceasedSimRecord when an Elder naturally completes their lifespan. */
export function buildDeceasedRecord(sim: SimCharacter, state: GameState): DeceasedSimRecord {
  const topSkillEntry = (Object.entries(sim.skills) as Array<[string, { level: number }]>)
    .sort((a, b) => b[1].level - a[1].level)[0];

  // Record spouse/partner reference so the Family Tree keeps marital bonds across generations
  let spouseId: string | undefined;
  let spouseName: string | undefined;
  const spouseRel = state.relationships.find(
    (r) =>
      (r.simAId === sim.id || r.simBId === sim.id) &&
      (r.familyRole === 'spouse' || r.familyRole === 'fiance' || r.familyRole === 'partner')
  );
  if (spouseRel) {
    const otherId = spouseRel.simAId === sim.id ? spouseRel.simBId : spouseRel.simAId;
    const livingSpouse = state.sims.find((s) => s.id === otherId);
    const passedSpouse = (state.deceasedSims ?? []).find((d) => d.id === otherId);
    spouseId = otherId;
    spouseName = livingSpouse?.name ?? passedSpouse?.name;
  }

  return {
    id: sim.id,
    name: sim.name,
    aspiration: sim.aspiration,
    diedOnDay: state.day,
    bornOnDay: sim.bornOnDay ?? 1,
    careerTitle: sim.isRetired ? `Пенсіонер (${sim.careerTitle})` : sim.careerTitle,
    topSkillLevel: topSkillEntry ? topSkillEntry[1].level : 1,
    appearance: { ...sim.appearance },
    parentIds: sim.parentIds ? [...sim.parentIds] : undefined,
    generation: sim.generation ?? 1,
    traits: [...sim.traits],
    spouseId,
    spouseName,
    memories: (sim.memories ?? []).slice(0, 6),
  };
}

/** Rescales a Sim's ageDays proportionally when the player changes lifespan length so progress % stays intact. */
export function rescaleSimsForLifespanChange(
  sims: SimCharacter[],
  oldLifespan: LifespanMode,
  newLifespan: LifespanMode
): SimCharacter[] {
  if (oldLifespan === newLifespan) return sims;
  return sims.map((s) => {
    if (s.isVisitor) return s;
    const stage = getSimAgeGroup(s);
    const oldDur = Math.max(0.5, getStageDurationDays(stage, oldLifespan, s));
    const ratio = Math.min(0.99, Math.max(0, (s.ageDays ?? 0) / oldDur));
    const nextExtra = stage === 'elder' ? computeElderBonusDays(s, newLifespan) : s.elderExtraDays;
    const nextSim = { ...s, elderExtraDays: nextExtra };
    const newDur = Math.max(0.5, getStageDurationDays(stage, newLifespan, nextSim));
    return {
      ...nextSim,
      ageDays: Math.round(ratio * newDur * 100) / 100,
    };
  });
}

/** Default aging settings for new or migrated states. */
export const DEFAULT_AGING_ENABLED = true;
export const DEFAULT_LIFESPAN: LifespanMode = 'normal';

// ---------------------------------------------------------------------------
// Stage 2: Romance, Pregnancy (2-3 game days), Genetics & Family Lineage
// ---------------------------------------------------------------------------

export const SUGGESTED_BOY_NAMES: readonly string[] = [
  'Матвій',
  'Тимофій',
  'Данило',
  'Артем',
  'Лука',
  'Марко',
  'Остап',
  'Лев',
  'Захар',
  'Максим',
];

export const SUGGESTED_GIRL_NAMES: readonly string[] = [
  'Софія',
  'Мілана',
  'Соломія',
  'Злата',
  'Емілія',
  'Вероніка',
  'Поліна',
  'Аліса',
  'Єва',
  'Дарина',
];

export function pickRandomBabyName(gender: 'male' | 'female', exclude?: string): string {
  const list = gender === 'male' ? SUGGESTED_BOY_NAMES : SUGGESTED_GIRL_NAMES;
  const filtered = exclude ? list.filter((n) => n !== exclude) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function extractFamilySurname(parentA: SimCharacter, parentB?: SimCharacter): string {
  const aParts = parentA.name.trim().split(/\s+/);
  if (aParts.length > 1) return aParts[aParts.length - 1];
  const bParts = parentB?.name.trim().split(/\s+/) ?? [];
  if (bParts.length > 1) return bParts[bParts.length - 1];
  return 'Мрій';
}

/** Pregnancy lasts ~2.5 game days on Normal lifespan (1.5 short, 3.5 long). */
export function getPregnancyDurationDays(lifespan: LifespanMode): number {
  return lifespan === 'short' ? 1.5 : lifespan === 'long' ? 3.5 : 2.5;
}

export interface PregnancyProgress {
  trimester: 1 | 2 | 3;
  percent: number;
  elapsedHours: number;
  totalHours: number;
  remainingHours: number;
  remainingDays: number;
  isReadyForBirth: boolean;
}

export function getPregnancyProgress(
  sim: SimCharacter,
  currentDayTime: number
): PregnancyProgress | null {
  const preg = sim.pregnancy;
  if (!preg) return null;
  const totalHours = Math.max(12, preg.durationDays * 24);
  const elapsedHours = Math.max(0, currentDayTime - preg.startedAtDayTime);
  const percent = Math.min(100, (elapsedHours / totalHours) * 100);
  const remainingHours = Math.max(0, totalHours - elapsedHours);
  const remainingDays = remainingHours / 24;
  const trimester: 1 | 2 | 3 = percent >= 66 ? 3 : percent >= 33 ? 2 : 1;
  const isReadyForBirth = Boolean(preg.readyForBirth) || percent >= 100;
  return {
    trimester,
    percent,
    elapsedHours,
    totalHours,
    remainingHours,
    remainingDays,
    isReadyForBirth,
  };
}

/** Checks whether two Sims are blood relatives (parent-child or siblings) to block romance. */
export function areBloodRelatives(a: SimCharacter, b: SimCharacter, rel?: SimRelationship): boolean {
  if (rel && (rel.familyRole === 'parent' || rel.familyRole === 'child' || rel.familyRole === 'sibling')) {
    return true;
  }
  if (a.parentIds?.includes(b.id) || b.parentIds?.includes(a.id)) return true;
  if (a.parentIds && b.parentIds && a.parentIds.length > 0 && b.parentIds.length > 0) {
    if (a.parentIds.some((pid) => b.parentIds!.includes(pid))) return true;
  }
  return false;
}

/** Directional human-readable Ukrainian family label from viewer's perspective ("Мама", "Тато", "Син", "Донька", "Сестра", "Брат"). */
export function getDirectionalFamilyLabel(
  viewer: SimCharacter,
  other: SimCharacter,
  rel?: SimRelationship
): string | null {
  if (viewer.parentIds?.includes(other.id)) {
    return other.appearance.gender === 'male' ? 'Тато' : 'Мама';
  }
  if (other.parentIds?.includes(viewer.id)) {
    return other.appearance.gender === 'male' ? 'Син' : 'Донька';
  }
  if (
    viewer.parentIds?.length &&
    other.parentIds?.length &&
    viewer.parentIds.some((pid) => other.parentIds!.includes(pid))
  ) {
    return other.appearance.gender === 'male' ? 'Брат' : 'Сестра';
  }
  if (!rel?.familyRole || rel.familyRole === 'none') return null;
  if (rel.familyRole === 'spouse') return other.appearance.gender === 'male' ? 'Чоловік' : 'Дружина';
  if (rel.familyRole === 'fiance') return other.appearance.gender === 'male' ? 'Наречений' : 'Наречена';
  if (rel.familyRole === 'partner') return 'Пара';
  if (rel.familyRole === 'parent') return other.appearance.gender === 'male' ? 'Тато' : 'Мама';
  if (rel.familyRole === 'child') return other.appearance.gender === 'male' ? 'Син' : 'Донька';
  if (rel.familyRole === 'sibling') return other.appearance.gender === 'male' ? 'Брат' : 'Сестра';
  return null;
}

/** Checks eligibility for «Зачати дитину» between two Sims. */
export function canTryForBaby(
  actor: SimCharacter,
  target: SimCharacter,
  rel: SimRelationship,
  householdCount: number
): { allowed: boolean; reason?: string } {
  if (householdCount >= 6) return { allowed: false, reason: 'Макс. 6 сімів' };
  const actorStage = getSimAgeGroup(actor);
  const targetStage = getSimAgeGroup(target);
  const fertileStages: AgeGroupId[] = ['young_adult', 'adult'];
  if (!fertileStages.includes(actorStage) || !fertileStages.includes(targetStage)) {
    return { allowed: false, reason: 'Тільки дорослі' };
  }
  if (areBloodRelatives(actor, target, rel)) {
    return { allowed: false, reason: 'Близькі родичі' };
  }
  if (actor.pregnancy || target.pregnancy) {
    return { allowed: false, reason: 'Вже очікує малюка' };
  }
  const couple = rel.familyRole === 'spouse' || rel.familyRole === 'fiance' || rel.familyRole === 'partner';
  if (!couple) return { allowed: false, reason: 'Лише для пари' };
  if (rel.romance < 80) return { allowed: false, reason: '♥ 80' };
  return { allowed: true };
}

/** Picks which household Sim carries the pregnancy (prefers female household partner when present). */
export function pickCarrierForBaby(actor: SimCharacter, target: SimCharacter): SimCharacter {
  if (!actor.isVisitor && actor.appearance.gender === 'female') return actor;
  if (!target.isVisitor && target.appearance.gender === 'female') return target;
  if (!actor.isVisitor) return actor;
  return target;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [232, 184, 150];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function blendHexColor(hexA: string, hexB: string, t = 0.5): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

function seededPick<T>(seed: number, a: T, b: T): T {
  return Math.abs(seed) % 2 === 0 ? a : b;
}

const BABY_ONESIE_BOY = ['#93c5fd', '#86efac', '#fde68a', '#a5b4fc'];
const BABY_ONESIE_GIRL = ['#fbcfe8', '#fde68a', '#ddd6fe', '#fed7aa'];

/** Generates a newborn SimAppearance inheriting real genetics (skin, natural hair, eyes, face shape) from both parents. */
export function generateBabyAppearance(
  mother: SimCharacter,
  partner: SimCharacter | undefined,
  gender: 'male' | 'female',
  seed: number
): SimAppearance {
  const dad = partner ?? mother;
  const momHair = mother.naturalHairColor ?? mother.appearance.hairColor;
  const dadHair = dad.naturalHairColor ?? dad.appearance.hairColor;

  // Skin tone blends smoothly between Mom and Dad (0.25..0.75 blend ratio)
  const blendT = 0.25 + ((Math.abs(seed * 7) % 11) / 10) * 0.5;
  const skinTone = blendHexColor(mother.appearance.skinTone, dad.appearance.skinTone, blendT);
  const hairColor = seededPick(seed + 1, momHair, dadHair);
  const eyeColor = seededPick(seed + 2, mother.appearance.eyeColor ?? '#3b82f6', dad.appearance.eyeColor ?? '#3b82f6');
  const faceShape = seededPick(seed + 3, mother.appearance.faceShape ?? 'oval', dad.appearance.faceShape ?? 'oval');
  const eyebrowStyle = seededPick(
    seed + 4,
    mother.appearance.eyebrowStyle ?? 'natural',
    dad.appearance.eyebrowStyle ?? 'natural'
  );
  const palette = gender === 'male' ? BABY_ONESIE_BOY : BABY_ONESIE_GIRL;
  const onesie = palette[Math.abs(seed) % palette.length];

  // Every feature comes from one parent or lies between both
  const keys = new Set([...Object.keys(mother.appearance.shape ?? {}), ...Object.keys(dad.appearance.shape ?? {})]) as Set<ShapeKey>;
  const shape = Object.fromEntries(
    [...keys].map((k, i) => {
      const m = mother.appearance.shape?.[k] ?? 0;
      const d = dad.appearance.shape?.[k] ?? 0;
      return [k, seededPick(seed + 11 + i * 7, m, d) * 0.7 + (m + d) * 0.15];
    })
  );

  return {
    gender,
    ageGroup: 'newborn',
    shape,
    bodyBuild: 'average',
    faceShape,
    eyeColor,
    eyebrowStyle,
    lipColor: '#d98a82',
    facialHair: 'none',
    skinTone,
    hairColor,
    hairStyle: gender === 'female' ? 'bob' : 'short',
    topColor: onesie,
    bottomColor: onesie,
    shoeColor: '#f8fafc',
    outfitStyle: 'casual',
    accessory: 'none',
  };
}

/** Creates a brand-new Newborn SimCharacter with inherited genetics, traits, and parent lineage. */
export function createNewbornSim(params: {
  firstName: string;
  gender: 'male' | 'female';
  mother: SimCharacter;
  partner?: SimCharacter;
  day: number;
  spawnX: number;
  spawnZ: number;
  seed: number;
  emptySkills: SimCharacter['skills'];
}): SimCharacter {
  const { firstName, gender, mother, partner, day, spawnX, spawnZ, seed, emptySkills } = params;
  const surname = extractFamilySurname(mother, partner);
  const cleanFirst = firstName.trim() || pickRandomBabyName(gender);
  const fullName = cleanFirst.includes(' ') ? cleanFirst : `${cleanFirst} ${surname}`;
  const appearance = generateBabyAppearance(mother, partner, gender, seed);

  // Inherit 1 trait from parents + 1 complementary personality trait
  const parentTraits = [...(mother.traits ?? []), ...(partner?.traits ?? [])];
  const inheritedTrait: TraitId =
    parentTraits.length > 0 ? parentTraits[Math.abs(seed) % parentTraits.length] : 'friendly';
  const freshPool = TRAIT_IDS.filter((t) => t !== inheritedTrait && !TRAITS[t].against?.includes(inheritedTrait));
  const secondTrait = freshPool[Math.abs(seed + 3) % freshPool.length] ?? 'friendly';

  const parentIds = partner && partner.id !== mother.id ? [mother.id, partner.id] : [mother.id];

  return {
    id: `sim_baby_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: fullName,
    aspiration: 'Щасливе дитинство',
    traits: [inheritedTrait, secondTrait],
    appearance,
    needs: {
      hunger: 88,
      energy: 92,
      fun: 86,
      hygiene: 95,
      social: 90,
      comfort: 92,
      bladder: 94,
    },
    skills: emptySkills,
    x: spawnX,
    z: spawnZ,
    rotationY: 0,
    targetX: spawnX,
    targetZ: spawnZ,
    path: [],
    currentAction: null,
    actionQueue: [],
    carryingProp: null,
    careerId: undefined,
    careerLevel: 1,
    careerTitle: 'Новонароджений',
    careerPerformance: 0,
    moodlets: [],
    memories: [
      {
        id: `mem_born_${Date.now()}`,
        day,
        text: `Народження в родині (${mother.name.split(' ')[0]}${partner ? ` і ${partner.name.split(' ')[0]}` : ''})`,
        emotion: 'happy',
      },
    ],
    ageDays: 0,
    bornOnDay: day,
    naturalHairColor: appearance.hairColor,
    parentIds,
    generation: Math.max(mother.generation ?? 1, partner?.generation ?? 1) + 1,
  };
}

/** Creates automatic parent-child and sibling SimRelationship entries for a newborn. */
export function buildNewbornRelationships(
  newborn: SimCharacter,
  mother: SimCharacter,
  partner: SimCharacter | undefined,
  existingSims: SimCharacter[],
  existingRels: SimRelationship[]
): SimRelationship[] {
  const next = [...existingRels];
  const upsert = (otherId: string, role: FamilyRoleId, friendship: number, trust: number, label: string) => {
    const [a, b] = [newborn.id, otherId].sort();
    const pairKey = `${a}::${b}`;
    const entry: SimRelationship = {
      pairKey,
      simAId: a,
      simBId: b,
      friendship,
      romance: 0,
      trust,
      familyRole: role,
      lastInteractionLabel: label,
      updatedAt: Date.now(),
    };
    const idx = next.findIndex((r) => r.pairKey === pairKey);
    if (idx >= 0) next[idx] = entry;
    else next.push(entry);
  };

  upsert(mother.id, 'parent', 68, 88, 'Народження малюка');
  if (partner && partner.id !== mother.id) {
    upsert(partner.id, 'parent', 64, 84, 'Народження малюка');
  }

  // Automatically link siblings who share at least one parent!
  const nbParents = new Set(newborn.parentIds ?? []);
  for (const s of existingSims) {
    if (s.id === newborn.id || s.id === mother.id || s.id === partner?.id || s.isVisitor) continue;
    if (s.parentIds?.some((pid) => nbParents.has(pid))) {
      upsert(s.id, 'sibling', 48, 70, 'Новий братик / сестричка');
    }
  }

  return next;
}

export function createPregnancyState(
  partner: SimCharacter,
  currentDayTime: number,
  lifespan: LifespanMode
): PregnancyState {
  return {
    partnerId: partner.id,
    partnerName: partner.name,
    startedAtDayTime: currentDayTime,
    durationDays: getPregnancyDurationDays(lifespan),
    trimesterNotified: 1,
    readyForBirth: false,
  };
}

// ---------------------------------------------------------------------------
// Stage 3: Infant Development Milestones & Toddler Skills (1..5)
// ---------------------------------------------------------------------------

export const TODDLER_MAX_LEVEL = 5;

export interface ToddlerSkillMeta {
  key: ToddlerSkillKey;
  label: string;
  color: string;
  summary: string;
}

export const TODDLER_SKILL_META: Record<ToddlerSkillKey, ToddlerSkillMeta> = {
  walking: {
    key: 'walking',
    label: 'Ходьба',
    color: '#34d399',
    summary: 'Впевнені кроки, рівновага та швидший рух по дому.',
  },
  talking: {
    key: 'talking',
    label: 'Мовлення',
    color: '#38bdf8',
    summary: 'Перші слова, речення та легше спілкування з батьками.',
  },
  potty: {
    key: 'potty',
    label: 'Горщик',
    color: '#fbbf24',
    summary: 'З 2-го рівня малюк ходить на горщик самостійно!',
  },
  thinking: {
    key: 'thinking',
    label: 'Мислення',
    color: '#a78bfa',
    summary: 'Кубики, сортування форм і допитливість.',
  },
  imagination: {
    key: 'imagination',
    label: 'Уява',
    color: '#f472b6',
    summary: 'Казки на ніч, уявні пригоди та творчий старт.',
  },
};

export interface InfantMilestoneMeta {
  id: InfantMilestoneId;
  label: string;
  hint: string;
  color: string;
}

export const INFANT_MILESTONE_META: Record<InfantMilestoneId, InfantMilestoneMeta> = {
  hold_head: {
    id: 'hold_head',
    label: 'Тримає голівку',
    hint: 'Вправа на животику',
    color: '#38bdf8',
  },
  roll_over: {
    id: 'roll_over',
    label: 'Перевертається',
    hint: 'Вправа на животику',
    color: '#a78bfa',
  },
  crawl: {
    id: 'crawl',
    label: 'Повзає',
    hint: 'Дає старт для ходьби малюка',
    color: '#34d399',
  },
  first_puree: {
    id: 'first_puree',
    label: 'Перше пюре',
    hint: 'Годування першим прикормом',
    color: '#fbbf24',
  },
};

export const INFANT_MILESTONE_ORDER: readonly InfantMilestoneId[] = [
  'hold_head',
  'roll_over',
  'crawl',
  'first_puree',
];

export function createEmptyToddlerSkills(): ToddlerSkills {
  return {
    walking: { level: 1, xp: 0 },
    talking: { level: 1, xp: 0 },
    potty: { level: 1, xp: 0 },
    thinking: { level: 1, xp: 0 },
    imagination: { level: 1, xp: 0 },
  };
}

export function ensureToddlerSkills(sim: SimCharacter): ToddlerSkills {
  const base = createEmptyToddlerSkills();
  if (!sim.toddlerSkills) return base;
  return {
    walking: sim.toddlerSkills.walking ?? base.walking,
    talking: sim.toddlerSkills.talking ?? base.talking,
    potty: sim.toddlerSkills.potty ?? base.potty,
    thinking: sim.toddlerSkills.thinking ?? base.thinking,
    imagination: sim.toddlerSkills.imagination ?? base.imagination,
  };
}

export function getToddlerSkillLevel(sim: SimCharacter, skill: ToddlerSkillKey): number {
  return sim.toddlerSkills?.[skill]?.level ?? 1;
}

export function addToddlerSkillXp(
  sim: SimCharacter,
  skill: ToddlerSkillKey,
  xpGain: number
): {
  toddlerSkills: ToddlerSkills;
  leveledUp: boolean;
  newLevel: number;
} {
  const skills = ensureToddlerSkills(sim);
  const cur = skills[skill];
  if (cur.level >= TODDLER_MAX_LEVEL) {
    return {
      toddlerSkills: { ...skills, [skill]: { level: TODDLER_MAX_LEVEL, xp: 100 } },
      leveledUp: false,
      newLevel: TODDLER_MAX_LEVEL,
    };
  }
  let level = cur.level;
  let xp = cur.xp + xpGain;
  let leveledUp = false;
  while (xp >= 100 && level < TODDLER_MAX_LEVEL) {
    xp -= 100;
    level += 1;
    leveledUp = true;
  }
  if (level >= TODDLER_MAX_LEVEL) xp = 100;
  return {
    toddlerSkills: { ...skills, [skill]: { level, xp } },
    leveledUp,
    newLevel: level,
  };
}

export function getNextMotorMilestone(sim: SimCharacter): InfantMilestoneId | null {
  const owned = new Set(sim.infantMilestones ?? []);
  const motorSeq: InfantMilestoneId[] = ['hold_head', 'roll_over', 'crawl'];
  return motorSeq.find((m) => !owned.has(m)) ?? null;
}

export function unlockInfantMilestone(
  sim: SimCharacter,
  id: InfantMilestoneId
): { infantMilestones: InfantMilestoneId[]; unlockedNow: boolean } {
  const cur = sim.infantMilestones ?? [];
  if (cur.includes(id)) return { infantMilestones: cur, unlockedNow: false };
  return { infantMilestones: [...cur, id], unlockedNow: true };
}

// ---------------------------------------------------------------------------
// Stage 4: Elementary & High School, Projects, Teen Part-Time Jobs & Romance
// ---------------------------------------------------------------------------

export interface SchoolScheduleDef {
  title: string;
  startHour: number;
  endHour: number; // fractional (e.g. 12.5 = 12:30)
  durationMinutes: number;
  scheduleLabel: string;
}

export const SCHOOL_SCHEDULES: Record<'child' | 'teen', SchoolScheduleDef> = {
  child: {
    title: 'Молодша школа',
    startHour: 8,
    endHour: 14,
    durationMinutes: 360, // 6 game hours
    scheduleLabel: '08:00–14:00',
  },
  teen: {
    title: 'Старша школа',
    startHour: 8,
    endHour: 12.5,
    durationMinutes: 270, // 4.5 game hours (shorter so teens can work part-time!)
    scheduleLabel: '08:00–12:30',
  },
};

export interface SchoolProjectDef {
  id: SchoolProjectKind;
  label: string;
  icon: string;
  skill: SkillKey;
  summary: string;
}

export const SCHOOL_PROJECTS: readonly SchoolProjectDef[] = [
  {
    id: 'solar_system',
    label: 'Макет Сонячної системи',
    icon: '🪐',
    skill: 'logic',
    summary: 'Астрономічний макет планет (+Логіка, +Оцінка).',
  },
  {
    id: 'volcano',
    label: 'Модель вулкана',
    icon: '🌋',
    skill: 'creativity',
    summary: 'Яскравий хімічний експеримент (+Творчість, +Оцінка).',
  },
  {
    id: 'robot_model',
    label: 'Міні-робот',
    icon: '🤖',
    skill: 'programming',
    summary: 'Програмований робот для виставки (+Програмування, +Оцінка).',
  },
  {
    id: 'bridge_design',
    label: 'Інженерний міст',
    icon: '🌉',
    skill: 'logic',
    summary: 'Міцна конструкція з дерева (+Логіка, +Оцінка).',
  },
];

export interface PartTimeJobDef {
  id: PartTimeJobId;
  name: string;
  titles: [string, string, string];
  salaries: [number, number, number];
  skill: SkillKey;
  shiftLabel: string;
  description: string;
}

export const TEEN_PART_TIME_JOBS: readonly PartTimeJobDef[] = [
  {
    id: 'barista',
    name: 'Бариста в кав’ярні',
    titles: ['Помічник баристи', 'Бариста', 'Старший бариста'],
    salaries: [95, 135, 180],
    skill: 'cooking',
    shiftLabel: '15:00–19:00',
    description: 'Ароматна кава й тістечка після старшої школи.',
  },
  {
    id: 'courier',
    name: 'Велокур’єр',
    titles: ['Кур’єр-новачок', 'Швидкий кур’єр', 'Кур’єр-експрес'],
    salaries: [85, 125, 170],
    skill: 'fitness',
    shiftLabel: '15:00–19:00',
    description: 'Активна доставка по місту на свіжому повітрі.',
  },
  {
    id: 'tutor',
    name: 'Репетитор для молодших',
    titles: ['Помічник репетитора', 'Шкільний репетитор', 'Наставник'],
    salaries: [105, 150, 200],
    skill: 'logic',
    shiftLabel: '15:00–19:00',
    description: 'Допомога молодшим учням із математикою та задачами.',
  },
  {
    id: 'shop_clerk',
    name: 'Консультант у крамниці',
    titles: ['Стажер-продавець', 'Консультант', 'Старший консультант'],
    salaries: [90, 130, 175],
    skill: 'charisma',
    shiftLabel: '15:00–19:00',
    description: 'Спілкування з покупцями й перші кишенькові гроші.',
  },
];

export const PART_TIME_SHIFT_MINUTES = 240; // 4 game hours

export function getPartTimeJobDef(id?: PartTimeJobId): PartTimeJobDef | null {
  if (!id) return null;
  return TEEN_PART_TIME_JOBS.find((j) => j.id === id) ?? null;
}

export function createDefaultSchoolProgress(): SchoolProgress {
  return {
    grade: 'C',
    performance: 30,
    projectProgress: 0,
    projectCompletedCount: 0,
  };
}

export function ensureSchoolProgress(sim: SimCharacter): SchoolProgress {
  if (!sim.school) return createDefaultSchoolProgress();
  return {
    grade: sim.school.grade ?? 'C',
    performance: sim.school.performance ?? 30,
    homeworkDoneDay: sim.school.homeworkDoneDay,
    attendedDay: sim.school.attendedDay,
    homeworkReady: sim.school.homeworkReady,
    missedInRow: sim.school.missedInRow,
    projectKind: sim.school.projectKind,
    projectProgress: sim.school.projectProgress ?? 0,
    projectCompletedCount: sim.school.projectCompletedCount ?? 0,
    honorRollEarned: sim.school.honorRollEarned,
  };
}

const GRADE_ORDER: readonly SchoolGrade[] = ['F', 'D', 'C', 'B', 'A'];

export function getSchoolGradeLabel(grade: SchoolGrade): string {
  switch (grade) {
    case 'A':
      return 'A · Відмінно';
    case 'B':
      return 'B · Добре';
    case 'C':
      return 'C · Задовільно';
    case 'D':
      return 'D · Потрібна увага';
    case 'F':
      return 'F · Незадовільно';
  }
}

export function getSchoolGradeColor(grade: SchoolGrade): string {
  switch (grade) {
    case 'A':
      return '#34d399';
    case 'B':
      return '#38bdf8';
    case 'C':
      return '#fbbf24';
    case 'D':
      return '#fb923c';
    case 'F':
      return '#f87171';
  }
}

export function advanceSchoolGrade(
  school: SchoolProgress,
  perfDelta: number
): { school: SchoolProgress; gradeImproved: boolean; gradeDropped: boolean } {
  let idx = Math.max(0, GRADE_ORDER.indexOf(school.grade));
  let perf = school.performance + perfDelta;
  let gradeImproved = false;
  let gradeDropped = false;

  while (perf >= 100 && idx < GRADE_ORDER.length - 1) {
    perf -= 100;
    idx += 1;
    gradeImproved = true;
  }
  while (perf < 0 && idx > 0) {
    perf += 100;
    idx -= 1;
    gradeDropped = true;
  }
  perf = Math.max(0, Math.min(100, Math.round(perf)));
  const nextGrade = GRADE_ORDER[idx];
  return {
    school: {
      ...school,
      grade: nextGrade,
      performance: perf,
      honorRollEarned: school.honorRollEarned || nextGrade === 'A',
    },
    gradeImproved,
    gradeDropped,
  };
}

/**
 * Age-appropriate romance eligibility:
 * - Never between blood relatives.
 * - Teens may romance other Teens (teen romance).
 * - Young Adults / Adults / Elders may romance other Young Adults / Adults / Elders.
 */
export function canSimsRomance(a: SimCharacter, b: SimCharacter, rel?: SimRelationship): boolean {
  if (areBloodRelatives(a, b, rel)) return false;
  const stA = getSimAgeGroup(a);
  const stB = getSimAgeGroup(b);
  if (!AGE_STAGE_META[stA].canRomance || !AGE_STAGE_META[stB].canRomance) return false;
  const isTeenA = stA === 'teen';
  const isTeenB = stB === 'teen';
  return isTeenA === isTeenB;
}

// ---------------------------------------------------------------------------
// Stage 5: Interactive Family Tree & Generational Dynasty Builder
// ---------------------------------------------------------------------------

export interface FamilyTreeNode {
  id: string;
  name: string;
  isDeceased: boolean;
  generation: number;
  stage?: AgeGroupId;
  stageLabel: string;
  accentColor: string;
  appearance: SimAppearance;
  aspiration: string;
  careerOrSchool: string;
  bornOnDay: number;
  diedOnDay?: number;
  parentIds: string[];
  childrenIds: string[];
  spouseId?: string;
  spouseName?: string;
  partnerKind?: 'spouse' | 'partner';
  traits: TraitId[];
  memories: SimMemory[];
}

export interface FamilyTreeGeneration {
  generation: number;
  label: string;
  members: FamilyTreeNode[];
}

export interface FamilyTreeData {
  generations: FamilyTreeGeneration[];
  nodeMap: Record<string, FamilyTreeNode>;
  maxGeneration: number;
  livingCount: number;
  ancestorsCount: number;
  dynastyTitle: string;
}

/**
 * Unifies living household Sims and passed ancestors into an ordered generational
 * Family Tree with parent-child links, partner bonds, and dynasty statistics.
 */
export function buildFamilyTreeData(
  sims: SimCharacter[],
  deceasedSims: DeceasedSimRecord[] = [],
  relationships: SimRelationship[] = []
): FamilyTreeData {
  const living = sims.filter((s) => !s.isVisitor);
  const rawNodes = new Map<string, FamilyTreeNode>();

  for (const s of living) {
    const stage = getSimAgeGroup(s);
    const meta = AGE_STAGE_META[stage];
    const careerOrSchool =
      stage === 'child'
        ? `Молодша школа · Оцінка ${ensureSchoolProgress(s).grade}`
        : stage === 'teen'
        ? `Старша школа · Оцінка ${ensureSchoolProgress(s).grade}`
        : stage === 'newborn' || stage === 'infant' || stage === 'toddler'
        ? meta.label
        : s.isRetired
        ? `На пенсії (${s.careerTitle})`
        : s.careerTitle;

    rawNodes.set(s.id, {
      id: s.id,
      name: s.name,
      isDeceased: false,
      generation: s.generation ?? 0,
      stage,
      stageLabel: meta.label,
      accentColor: meta.accentColor,
      appearance: s.appearance,
      aspiration: s.aspiration,
      careerOrSchool,
      bornOnDay: s.bornOnDay ?? 1,
      parentIds: s.parentIds ? [...s.parentIds] : [],
      childrenIds: [],
      traits: [...s.traits],
      memories: [...(s.memories ?? [])].slice(-6).reverse(),
    });
  }

  for (const d of deceasedSims) {
    if (rawNodes.has(d.id)) continue;
    rawNodes.set(d.id, {
      id: d.id,
      name: d.name,
      isDeceased: true,
      generation: d.generation ?? 0,
      stageLabel: `Пам’ять · Дні ${d.bornOnDay}–${d.diedOnDay}`,
      accentColor: '#94a3b8',
      appearance: d.appearance,
      aspiration: d.aspiration,
      careerOrSchool: d.careerTitle,
      bornOnDay: d.bornOnDay,
      diedOnDay: d.diedOnDay,
      parentIds: d.parentIds ? [...d.parentIds] : [],
      childrenIds: [],
      spouseId: d.spouseId,
      spouseName: d.spouseName,
      partnerKind: d.spouseId ? 'spouse' : undefined,
      traits: d.traits ? [...d.traits] : [],
      memories: d.memories ? [...d.memories] : [],
    });
  }

  // Resolve generations recursively from parentIds with cycle protection
  const resolveGen = (id: string, visiting = new Set<string>()): number => {
    const node = rawNodes.get(id);
    if (!node) return 1;
    if (node.generation > 0) return node.generation;
    if (visiting.has(id)) return 1;
    visiting.add(id);
    const knownParents = node.parentIds.filter((pid) => rawNodes.has(pid));
    if (knownParents.length === 0) {
      node.generation = 1;
      return 1;
    }
    const maxParentGen = Math.max(...knownParents.map((pid) => resolveGen(pid, visiting)));
    node.generation = maxParentGen + 1;
    return node.generation;
  };
  for (const id of rawNodes.keys()) resolveGen(id);

  // Wire spouse / partner bonds from live relationships & match spouse generations if one married in
  for (const rel of relationships) {
    if (rel.familyRole !== 'spouse' && rel.familyRole !== 'fiance' && rel.familyRole !== 'partner') continue;
    const bond = rel.familyRole === 'spouse' ? 'spouse' : 'partner';
    const a = rawNodes.get(rel.simAId);
    const b = rawNodes.get(rel.simBId);
    if (!a || !b) continue;
    a.spouseId = b.id;
    a.spouseName = b.name;
    a.partnerKind = bond;
    b.spouseId = a.id;
    b.spouseName = a.name;
    b.partnerKind = bond;
    // If one spouse has no recorded parents (married into the family), align them with their partner's generation
    if (a.parentIds.length === 0 && b.parentIds.length > 0) a.generation = b.generation;
    else if (b.parentIds.length === 0 && a.parentIds.length > 0) b.generation = a.generation;
  }

  // Wire childrenIds
  for (const node of rawNodes.values()) {
    for (const pid of node.parentIds) {
      const parent = rawNodes.get(pid);
      if (parent && !parent.childrenIds.includes(node.id)) {
        parent.childrenIds.push(node.id);
      }
    }
  }

  // Group into ordered generations, placing spouses/partners side by side
  const byGen = new Map<number, FamilyTreeNode[]>();
  for (const node of rawNodes.values()) {
    const g = Math.max(1, node.generation);
    const list = byGen.get(g) ?? [];
    list.push(node);
    byGen.set(g, list);
  }

  const sortedGenNums = [...byGen.keys()].sort((a, b) => a - b);
  const generations: FamilyTreeGeneration[] = sortedGenNums.map((gen) => {
    const rawList = byGen.get(gen) ?? [];
    const ordered: FamilyTreeNode[] = [];
    const seen = new Set<string>();
    for (const m of rawList) {
      if (seen.has(m.id)) continue;
      ordered.push(m);
      seen.add(m.id);
      if (m.spouseId && !seen.has(m.spouseId)) {
        const sp = rawList.find((x) => x.id === m.spouseId);
        if (sp) {
          ordered.push(sp);
          seen.add(sp.id);
        }
      }
    }
    return {
      generation: gen,
      label: gen === 1 ? 'Покоління 1 · Засновники' : `Покоління ${gen}`,
      members: ordered,
    };
  });

  const maxGeneration = sortedGenNums.length > 0 ? sortedGenNums[sortedGenNums.length - 1] : 1;
  const dynastyTitle =
    maxGeneration >= 4
      ? `Велика династія (${maxGeneration} покоління)`
      : maxGeneration === 3
      ? 'Славний рід (3 покоління)'
      : maxGeneration === 2
      ? 'Спадкоємці дому (2 покоління)'
      : 'Засновники роду (1 покоління)';

  const nodeMap: Record<string, FamilyTreeNode> = {};
  for (const [k, v] of rawNodes.entries()) nodeMap[k] = v;

  return {
    generations,
    nodeMap,
    maxGeneration,
    livingCount: living.length,
    ancestorsCount: deceasedSims.length,
    dynastyTitle,
  };
}



