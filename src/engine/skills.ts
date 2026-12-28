import { CAREERS, CATALOG_MAP, SKILL_META } from '../data/catalog';
import { TRAITS } from '../data/traits';
import { SKILL_GUIDE, WRITING_MAP, WRITING_SITTING, WritingKind } from '../data/skills';
import type { GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter, SimEmotionId, SimSkills, SkillKey } from '../types/game';
import { canLearn } from './ageRules';
import { addTally, finishedAction, hasPerk, withMood } from './dailyLife';
import { getRelationship } from './gameLogic';
import type { SimulationStepResult } from './gameLogic';
import { awayPlace, isActionRunning, practicedSkill } from './gameTime';
import { ensureToddlerSkills, getSimAgeGroup, TODDLER_MAX_LEVEL, TODDLER_SKILL_META } from './lifecycle';
import { findWalkableInteractionSpot } from './pathfinding';

// --- Looking a skill up: the one way in for careers, relationships and anything else -----------------

export const SKILL_KEYS = Object.keys(SKILL_META) as SkillKey[];
export const MAX_SKILL = 10;

type HasSkills = { skills?: Partial<SimSkills> };
export const skillLevel = (sim: HasSkills, skill: SkillKey): number => sim.skills?.[skill]?.level ?? 1;
export const hasSkill = (sim: HasSkills, need: { skill: SkillKey; level: number }): boolean => skillLevel(sim, need.skill) >= need.level;
/** Why something is not possible yet, e.g. "Харизма 5", or null */
export const skillLock = (sim: HasSkills, need?: { skill: SkillKey; level: number }): string | null =>
  !need || hasSkill(sim, need) ? null : `${SKILL_META[need.skill].label} ${need.level}`;

/** A full set, also for families saved before a skill existed */
export const copySkills = (skills?: Partial<SimSkills>): SimSkills =>
  Object.fromEntries(SKILL_KEYS.map((k) => [k, { ...(skills?.[k] ?? { level: 1, xp: 0 }) }])) as SimSkills;

/** The value for the highest step reached, e.g. byLevel(lvl, { 3: 1.1, 5: 1.2 }) */
export const byLevel = (level: number, steps: Record<number, number>, base = 1): number =>
  Object.entries(steps).reduce((out, [at, v]) => (level >= Number(at) ? v : out), base);

export const socialBoost = (charisma: number) => byLevel(charisma, { 3: 1.1, 5: 1.2, 7: 1.3, 10: 1.4 });
export const tiredness = (fitness: number) => byLevel(fitness, { 3: 0.92, 5: 0.85, 7: 0.78, 10: 0.7 });
export const musicPay = (music: number) => byLevel(music, { 3: 1.25, 5: 1.5, 7: 1.8, 10: 2 });
export const repairMinutes = (sim: SimCharacter) =>
  Math.round((hasPerk(sim, 'golden_hands') ? 20 : 45) * byLevel(skillLevel(sim, 'handiness'), { 3: 0.8, 7: 0.5 }));

// --- How fast a Sim learns -----------------------------------------------------------------------------

export interface PacePart {
  label: string;
  /** Percent, positive or negative */
  pct: number;
}

const GOOD: SimEmotionId[] = ['excited', 'confident'];
const BAD: SimEmotionId[] = ['angry', 'stressed'];
const isPupilAge = (s: SimCharacter) => ['child', 'teen'].includes(getSimAgeGroup(s));

export function learningPace(
  sim: SimCharacter,
  skill: SkillKey,
  ctx: { emotion: SimEmotionId; sims: SimCharacter[]; doubleXp?: boolean }
): { mult: number; parts: PacePart[] } {
  const parts: PacePart[] = [];
  const add = (label: string, pct: number) => pct && parts.push({ label, pct });
  if (GOOD.includes(ctx.emotion)) add('Гарний настрій', 20);
  else if (BAD.includes(ctx.emotion)) add('Стрес', -25);
  else if (ctx.emotion === 'sad' || ctx.emotion === 'lonely' || ctx.emotion === 'bored') add('Поганий настрій', -10);
  if (sim.needs.energy < 25) add('Втома', -25);
  else if (sim.needs.energy >= 75) add('Бадьорість', 10);
  if (sim.needs.hunger < 25) add('Голод', -25);
  add(
    'Характер',
    (sim.traits.includes('gloomy') && ctx.emotion === 'sad' && /^(creativity|writing|music)$/.test(skill) ? 40 : 0) +
      sim.traits.reduce((n, t) => n + (TRAITS[t]?.skills?.[skill] ?? 0), 0)
  );
  if (hasPerk(sim, 'quick_mind')) add('Нагорода «Світла голова»', 25);
  if (skill !== 'logic' && skillLevel(sim, 'logic') >= 10) add('Логіка 10', 10);
  if (isPupilAge(sim) && ctx.sims.some((s) => s !== sim && !s.isVisitor && skillLevel(s, 'parenting') >= 10)) add('Мудрі батьки', 20);
  if (sim.teen?.dream && getSimAgeGroup(sim) === 'teen' && CAREERS.find((c) => c.id === sim.teen!.dream)?.primarySkill === skill) add('Мрія про професію', 25);
  if (ctx.doubleXp) add('Сценарій', 100);
  return { mult: Math.max(0.4, 1 + parts.reduce((n, p) => n + p.pct, 0) / 100), parts };
}

/** What a Sim is getting better at right now, for the bar above the head */
export interface Practising {
  simId: string;
  label: string;
  color: string;
  level: number;
  /** Percent of the way to the next level */
  pct: number;
}

export function practising(sim: SimCharacter, sims: SimCharacter[]): Practising | null {
  const a = sim.currentAction;
  if (sim.isVisitor || !isActionRunning(a) || awayPlace(sim)) return null;
  if (getSimAgeGroup(sim) === 'toddler') {
    if (!a.toddlerSkill) return null;
    const { level, xp } = ensureToddlerSkills(sim)[a.toddlerSkill];
    if (level >= TODDLER_MAX_LEVEL) return null;
    const { label, color } = TODDLER_SKILL_META[a.toddlerSkill];
    return { simId: sim.id, label, color, level, pct: Math.min(100, xp) };
  }
  const skill = practicedSkill(a);
  if (!skill || studyPace(sim, a, sims) <= 0) return null;
  const level = skillLevel(sim, skill);
  if (level >= MAX_SKILL) return null;
  const { label, color } = SKILL_META[skill];
  return { simId: sim.id, label, color, level, pct: Math.max(0, Math.min(100, sim.skills[skill]?.xp ?? 0)) };
}

// --- Books, courses and teachers -------------------------------------------------------------------------

export const COURSE_MINUTES = 90;
export const BOOK_MINUTES = 60;
export const LESSON_MINUTES = 60;
/** A teacher has to be this far ahead */
export const MENTOR_LEAD = 2;
export const coursePrice = (level: number) => 30 + level * 15;
/** A textbook takes a beginner as far as practice; past level 5 it only helps a little */
export const bookPace = (sim: SimCharacter, skill: SkillKey) =>
  (skillLevel(sim, skill) < 5 ? 1 : 0.6) * byLevel(skillLevel(sim, 'logic'), { 3: 1.1, 5: 1.2, 7: 1.3 });
export const COURSE_PACE = 1.5;

const lessonOf = (mentor?: SimCharacter, pupilId?: string): SimAction | null => {
  const a = mentor?.currentAction;
  return a?.hobbyKind === 'mentor' && a.targetSimId === pupilId ? a : null;
};

/** How much one minute of this action counts compared with plain practice */
export function studyPace(sim: SimCharacter, action: SimAction, sims: SimCharacter[]): number {
  if (action.hobbyKind === 'pupil') {
    const mentor = sims.find((s) => s.id === action.targetSimId);
    if (!isActionRunning(lessonOf(mentor, sim.id))) return 0;
    return isPupilAge(sim) && skillLevel(mentor!, 'parenting') >= 7 ? 2 : 1.5;
  }
  return action.pace ?? 1;
}

/** Skills the mentor can pass on, the widest gap first */
export const teachable = (mentor: SimCharacter, pupil: SimCharacter): SkillKey[] =>
  SKILL_KEYS.filter((k) => canLearn(pupil, k) && skillLevel(mentor, k) >= skillLevel(pupil, k) + MENTOR_LEAD).sort(
    (a, b) => skillLevel(mentor, b) - skillLevel(pupil, b) - (skillLevel(mentor, a) - skillLevel(pupil, a))
  );

/** Free for a lesson: idle or at some pastime that can wait */
export const canStopFor = (s: SimCharacter): boolean => {
  const a = s.currentAction;
  return !s.isVisitor && (!a || (!a.hobbyKind && !a.socialPayload && a.animation !== 'sleep' && !a.id.startsWith('collapse_')));
};

export function lessonActions(mentor: SimCharacter, pupil: SimCharacter, skill: SkillKey, at: { x: number; z: number }) {
  const first = (s: SimCharacter) => s.name.split(' ')[0];
  const stamp = Date.now();
  const label = SKILL_META[skill].label;
  const teach: SimAction = {
    id: `mentor_${stamp}`,
    label: `Урок: ${label} (${first(pupil)})`,
    targetSimId: pupil.id,
    targetX: at.x,
    targetZ: at.z,
    durationSec: LESSON_MINUTES,
    elapsedSec: 0,
    needEffects: { social: 20, fun: 6, energy: -4 },
    // Explaining trains the teacher as well
    skillGain: { skill: isPupilAge(pupil) ? 'parenting' : 'charisma', xp: 0 },
    pace: 0.6,
    animation: 'talk',
    hobbyKind: 'mentor',
  };
  const learn: SimAction = {
    id: `pupil_${stamp}`,
    label: `Вчиться: ${label} (${first(mentor)})`,
    targetSimId: mentor.id,
    targetX: pupil.x,
    targetZ: pupil.z,
    // Ends together with the lesson
    durationSec: 240,
    elapsedSec: 0,
    needEffects: { social: 40 },
    skillGain: { skill, xp: 0 },
    animation: 'talk',
    hobbyKind: 'pupil',
  };
  return { teach, learn };
}

// --- Handiness: looking after things and making them better ----------------------------------------------

export type CraftKind = 'upkeep' | 'sturdy' | 'comfy' | 'perfect';
export const UPKEEP_DAYS = 5;

export const CRAFTS: Record<CraftKind, { label: string; icon: string; minSkill: number; minutes: number }> = {
  upkeep: { label: 'Змастити', icon: '🧰', minSkill: 1, minutes: 30 },
  sturdy: { label: 'Міцніше', icon: '🔩', minSkill: 3, minutes: 60 },
  comfy: { label: 'Зручніше', icon: '✨', minSkill: 5, minutes: 75 },
  perfect: { label: 'Ідеально', icon: '🏆', minSkill: 10, minutes: 120 },
};

const BREAKABLE =
  /toilet|shower|bathtub|vanity_sink|kitchen_sink|dishwasher|stove|fridge|tv_|computer|speaker|coffee_bar|treadmill|washing|laptop|console/;
const COMFORTABLE = /^bed_|sofa|loveseat|armchair|chair|pouf|bathtub|shower|tv_|computer|speaker|piano|treadmill|lounger|swing|fireplace/;

export const craftPrice = (kind: CraftKind, f: PlacedFurniture): number => {
  const price = CATALOG_MAP[f.catalogId]?.price ?? 0;
  const share = { upkeep: 0, sturdy: 0.1, comfy: 0.15, perfect: 0.2 }[kind];
  return kind === 'upkeep' ? 0 : 20 + Math.round((price * share) / 5) * 5;
};

/** What can still be done to this thing */
export function craftsFor(f: PlacedFurniture): CraftKind[] {
  const out: CraftKind[] = [];
  if (BREAKABLE.test(f.catalogId)) {
    out.push('upkeep');
    if (!f.sturdy) out.push('sturdy');
  }
  if (COMFORTABLE.test(f.catalogId)) {
    if (!f.comfy) out.push('comfy');
    if (f.comfy !== 2) out.push('perfect');
  }
  return out;
}

export const comfortOf = (f?: PlacedFurniture): number => (f?.comfy === 2 ? 1.5 : f?.comfy === 1 ? 1.25 : 1);

export function craftAction(kind: CraftKind, house: HouseLayout, f: PlacedFurniture, sim: SimCharacter): SimAction {
  const spot = findWalkableInteractionSpot(house, f, sim.x, sim.z);
  return {
    id: `craft_${Date.now()}`,
    label: `${CRAFTS[kind].label}: ${CATALOG_MAP[f.catalogId]?.name ?? 'річ'}`,
    furnitureId: f.instanceId,
    craft: kind,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: CRAFTS[kind].minutes,
    elapsedSec: 0,
    needEffects: { fun: 6, hygiene: -8, energy: -4 },
    skillGain: { skill: 'handiness', xp: 0 },
    animation: 'garden',
  };
}

// --- Luck in creative work --------------------------------------------------------------------------------

export type WorkQuality = 'sketch' | 'nice' | 'great' | 'masterpiece';

/** Chance of a masterpiece, 0..1 */
export const masterpieceChance = (level: number, inspired: boolean): number =>
  (0.015 + level * 0.012) * (level >= 7 ? 1.5 : 1) + (inspired ? 0.04 : 0);

export function rollQuality(level: number, inspired: boolean, random = Math.random): WorkQuality {
  if (random() < masterpieceChance(level, inspired)) return 'masterpiece';
  const hand = level + (random() - 0.5) * 4 + (inspired ? 0.6 : 0);
  return hand >= 5 ? 'great' : hand >= 2.4 ? 'nice' : 'sketch';
}

export const QUALITY_PAY: Record<WorkQuality, number> = { sketch: 0.75, nice: 1.1, great: 1.5, masterpiece: 4.5 };

// --- Writing --------------------------------------------------------------------------------------------------

export const writingMinutes = (kind: WritingKind, level: number) => WRITING_MAP[kind].minutes * (level >= 7 ? 0.75 : 1);

export function writingAction(sim: SimCharacter, house: HouseLayout, f: PlacedFurniture, kind: WritingKind): SimAction {
  const spot = findWalkableInteractionSpot(house, f, sim.x, sim.z);
  const def = WRITING_MAP[kind];
  const draft = sim.writing?.kind === kind ? sim.writing : undefined;
  const left = writingMinutes(kind, skillLevel(sim, 'writing')) * (1 - (draft?.progress ?? 0) / 100);
  return {
    id: `writing_${Date.now()}`,
    label: `Писати: ${def.label.toLowerCase()}`,
    furnitureId: f.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: Math.max(5, Math.ceil(Math.min(WRITING_SITTING, left)) + 1),
    elapsedSec: 0,
    needEffects: { fun: 8, energy: -6 },
    skillGain: { skill: 'writing', xp: 0 },
    animation: 'type',
    hobbyKind: 'writing',
    writingKind: kind,
  };
}

const PAY_HOUR = 9;

// --- One step ---------------------------------------------------------------------------------------------------

export function skillsStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let { state, celebrated } = res;
  const { events, feedbacks } = res;
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const now = state.day * 24 + state.timeOfDay;
  const was = prev.day * 24 + prev.timeOfDay;
  const morning = Math.floor((now - PAY_HOUR) / 24) > Math.floor((was - PAY_HOUR) / 24);
  const first = (s: SimCharacter) => s.name.split(' ')[0];
  let money = state.money;
  let earned = 0;
  let house = state.house;
  let relationships = state.relationships;
  let changed = false;
  const float = (s: SimCharacter, text: string, color: string) =>
    feedbacks.push({
      id: `skill_${s.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      worldX: s.x,
      worldY: 2.2,
      worldZ: s.z,
      text,
      color,
      createdAt: performance.now(),
    });

  const sims = state.sims.map((sim) => {
    if (sim.isVisitor) return sim;
    let s = sim;
    const old = before.get(s.id);
    const done = finishedAction(old, s, dt);
    const running = old?.currentAction;

    // A page after page
    if (running?.hobbyKind === 'writing' && running.writingKind && isActionRunning(running)) {
      const def = WRITING_MAP[running.writingKind];
      const level = skillLevel(s, 'writing');
      const draft =
        s.writing?.kind === def.id ? s.writing : { kind: def.id, title: def.titles[Math.floor(Math.random() * def.titles.length)], progress: 0 };
      const progress = draft.progress + (dt / writingMinutes(def.id, level)) * 100;
      if (progress < 100) s = { ...s, writing: { ...draft, progress } };
      else {
        const inspired = s.moodlets?.some((m) => m.emotion === 'excited' && m.expiresAtDayTime > now) ?? false;
        const quality = rollQuality(level, inspired);
        const pay = Math.max(5, Math.round(def.pay * (1 + level * 0.06) * QUALITY_PAY[quality] * (0.85 + Math.random() * 0.3)));
        const best = quality === 'masterpiece';
        s = { ...s, writing: undefined, currentAction: s.currentAction?.id === running.id ? null : s.currentAction };
        if (def.days) s = { ...s, royalties: [...(s.royalties ?? []), { title: draft.title, perDay: pay, left: def.days }] };
        else {
          money += pay;
          earned += pay;
          s = { ...s, tally: addTally(s, { money: pay }) };
        }
        s = withMood(s, 'excited', best ? 'Написано бестселер' : 'Текст завершено', now, best ? 24 : 5);
        celebrated = true;
        events.push({
          title: `${best ? 'Бестселер' : def.label}: «${draft.title}»`,
          subtitle: def.days ? `§${pay} щоранку, ${def.days} дн.` : `Гонорар §${pay}`,
          kind: 'reward',
        });
        float(s, def.days ? `§${pay} на день` : `+§${pay}`, '#a3e635');
      }
      changed = true;
    }

    if (morning && s.royalties?.length) {
      const sum = s.royalties.reduce((n, r) => n + r.perDay, 0);
      money += sum;
      earned += sum;
      const left = s.royalties.map((r) => ({ ...r, left: r.left - 1 })).filter((r) => r.left > 0);
      s = { ...s, royalties: left.length ? left : undefined, tally: addTally(s, { money: sum }) };
      events.push({ title: `Гонорар за книги: +§${sum}`, subtitle: first(s), kind: 'success' });
      changed = true;
    }

    // Lessons end for both at once
    const a = s.currentAction;
    if (a?.hobbyKind === 'pupil') {
      const mentor = state.sims.find((x) => x.id === a.targetSimId);
      const waiting = lessonOf(mentor, s.id) || mentor?.actionQueue?.some((q) => q.hobbyKind === 'mentor' && q.targetSimId === s.id);
      if (!waiting) {
        s = { ...s, currentAction: null };
        changed = true;
      }
    } else if (a?.hobbyKind === 'mentor') {
      const pupil = state.sims.find((x) => x.id === a.targetSimId);
      const there = [pupil?.currentAction, ...(pupil?.actionQueue ?? [])].some((q) => q?.hobbyKind === 'pupil' && q.targetSimId === s.id);
      if (!there) {
        s = { ...s, currentAction: null };
        changed = true;
      }
    }
    if (done?.hobbyKind === 'mentor' && done.targetSimId) {
      const rel = getRelationship(relationships, s.id, done.targetSimId);
      const next = {
        ...rel,
        friendship: Math.min(100, rel.friendship + 6),
        trust: Math.min(100, (rel.trust ?? 50) + 5),
        lastInteractionLabel: 'Урок',
        updatedAt: Date.now(),
      };
      relationships = [...relationships.filter((r) => r.pairKey !== rel.pairKey), next];
      float(s, '+6 дружба', '#34d399');
      changed = true;
    }

    // Something in the house has been improved
    if (done?.craft && done.furnitureId) {
      const f = house.furniture.find((x) => x.instanceId === done.furnitureId);
      const cost = f ? craftPrice(done.craft, f) : 0;
      if (f && money < cost) events.push({ title: 'Бракує грошей на матеріали', subtitle: `Потрібно §${cost}`, kind: 'warning' });
      else if (f) {
        const better: Partial<PlacedFurniture> =
          done.craft === 'upkeep'
            ? { serviced: state.day }
            : done.craft === 'sturdy'
              ? { sturdy: true }
              : { comfy: done.craft === 'perfect' ? 2 : 1 };
        money -= cost;
        house = { ...house, furniture: house.furniture.map((x) => (x === f ? { ...x, ...better } : x)) };
        events.push({
          title: `${CRAFTS[done.craft].label}: готово`,
          subtitle: `${CATALOG_MAP[f.catalogId]?.name ?? ''}${cost ? ` · матеріали §${cost}` : ''}`,
          kind: 'success',
        });
      }
      changed = true;
    }
    return s;
  });

  if (!changed) return res;
  return {
    ...res,
    celebrated,
    state: { ...state, sims, money, house, relationships, stats: { ...state.stats, moneyEarned: state.stats.moneyEarned + earned } },
  };
}

/** What the next level with something new brings */
export const nextUnlock = (skill: SkillKey, level: number) => SKILL_GUIDE[skill].unlocks.find((u) => u.level > level) ?? null;
