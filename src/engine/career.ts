/**
 * Career rules: shift schedule per level, performance, missed shifts, warnings, demotion, dismissal
 * and promotion requirements. Pure helpers; the game tick and the UI both use them.
 */
import { CAREERS } from '../data/catalog';
import { CareerDef, CareerLevelDef, LifespanMode, SimCharacter } from '../types/game';
import { getWeekday } from './weekdays';

/** Performance changes, in percentage points. */
export const PERF = {
  shift: 8,
  goodMood: 4,
  badMood: -4,
  late: -5,
  missed: -20,
  /** Needed (with the other requirements) for a promotion. */
  promoteAt: 90,
  afterPromotion: 30,
  afterDemotion: 30,
  start: 15,
} as const;

/** The reminder comes this many hours before the shift; the Sim heads out this many before it. */
export const REMIND_BEFORE_H = 1;
export const DEPART_BEFORE_H = 0.25;
/** Leaving later than this after the start counts as being late. */
export const LATE_AFTER_H = 1;
/** Not gone by this long after the start: the shift is missed. */
export const MISSED_AFTER_H = 2;
/** Shifts worked without a miss that end probation after a demotion. */
export const PROBATION_SHIFTS = 5;

const LIFESPAN_SCALE: Record<LifespanMode, number> = { short: 0.5, normal: 1, long: 3 };

function careerDef(id: SimCharacter['careerId']): CareerDef {
  return CAREERS.find((c) => c.id === id) ?? CAREERS[CAREERS.length - 1];
}

export function careerLevelDef(sim: Pick<SimCharacter, 'careerId' | 'careerLevel'>): CareerLevelDef {
  const c = careerDef(sim.careerId);
  return c.levels[Math.max(1, Math.min(c.levels.length, sim.careerLevel)) - 1];
}

export function nextCareerLevelDef(sim: Pick<SimCharacter, 'careerId' | 'careerLevel'>): CareerLevelDef | null {
  const c = careerDef(sim.careerId);
  return c.levels[sim.careerLevel] ?? null;
}

/** Shifts needed at the current level before a promotion, scaled to the lifespan setting. */
export function minShiftsForPromotion(level: CareerLevelDef, lifespan: LifespanMode = 'normal'): number {
  if (level.minShifts <= 0) return 0;
  return Math.max(1, Math.round(level.minShifts * LIFESPAN_SCALE[lifespan]));
}

export function isWorkDay(level: CareerLevelDef, day: number): boolean {
  return level.workDays.includes(getWeekday(day));
}

export function shiftHours(level: CareerLevelDef): number {
  return level.shiftEnd - level.shiftStart;
}

/** Adult with a job who is expected at work (not retired, not fired, old enough). */
export function hasActiveJob(sim: SimCharacter, canWorkFullTime: boolean): boolean {
  return canWorkFullTime && !sim.isVisitor && !sim.isRetired && !sim.isUnemployed && Boolean(sim.careerId);
}

export interface PromotionCheck {
  next: CareerLevelDef;
  perfOk: boolean;
  shiftsDone: number;
  shiftsNeeded: number;
  shiftsOk: boolean;
  skillNow: number;
  skillOk: boolean;
  ready: boolean;
}

export function promotionCheck(sim: SimCharacter, lifespan: LifespanMode = 'normal'): PromotionCheck | null {
  const next = nextCareerLevelDef(sim);
  if (!next) return null;
  const cur = careerLevelDef(sim);
  const c = careerDef(sim.careerId);
  const perfOk = (sim.careerPerformance ?? 0) >= PERF.promoteAt;
  const shiftsDone = sim.careerShiftsAtLevel ?? 0;
  const shiftsNeeded = minShiftsForPromotion(cur, lifespan);
  const shiftsOk = shiftsDone >= shiftsNeeded;
  const skillNow = sim.skills[c.primarySkill]?.level ?? 1;
  const skillOk = skillNow >= next.reqSkillLevel;
  return { next, perfOk, shiftsDone, shiftsNeeded, shiftsOk, skillNow, skillOk, ready: perfOk && shiftsOk && skillOk };
}

export type MissOutcome = 'penalty' | 'warning' | 'demoted' | 'fired';

/**
 * What a missed shift does: −20 % performance; at 0 % the boss warns; a miss after the warning
 * costs a level. After a demotion (probation) one miss brings a warning and the next one dismissal.
 */
export function applyMissedShift(sim: SimCharacter): { sim: SimCharacter; outcome: MissOutcome } {
  const perf = Math.max(0, (sim.careerPerformance ?? 0) + PERF.missed);
  const base = { ...sim, careerPerformance: perf, careerMissedDay: undefined as number | undefined };
  if (sim.careerProbation) {
    if (!sim.careerWarning) return { sim: { ...base, careerWarning: true }, outcome: 'warning' };
    return {
      sim: { ...base, isUnemployed: true, careerWarning: false, careerProbation: false, careerShiftsAtLevel: 0 },
      outcome: 'fired',
    };
  }
  if (sim.careerWarning) {
    if (sim.careerLevel <= 1) {
      return {
        sim: { ...base, isUnemployed: true, careerWarning: false, careerProbation: false, careerShiftsAtLevel: 0 },
        outcome: 'fired',
      };
    }
    const level = sim.careerLevel - 1;
    const def = careerLevelDef({ careerId: sim.careerId, careerLevel: level });
    return {
      sim: {
        ...base,
        careerLevel: level,
        careerTitle: def.title,
        careerPerformance: PERF.afterDemotion,
        careerShiftsAtLevel: 0,
        careerWarning: false,
        careerProbation: true,
      },
      outcome: 'demoted',
    };
  }
  if (perf <= 0) return { sim: { ...base, careerWarning: true }, outcome: 'warning' };
  return { sim: base, outcome: 'penalty' };
}

/** Performance change for a finished shift. */
export function shiftPerformanceDelta(opts: { goodMood: boolean; badMood: boolean; late: boolean }): number {
  return PERF.shift + (opts.goodMood ? PERF.goodMood : 0) + (opts.badMood ? PERF.badMood : 0) + (opts.late ? PERF.late : 0);
}

export const pad2 = (h: number) => {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

/** Hours until the next shift the Sim can still make (0 once today's shift has started). */
export function hoursToNextShift(sim: SimCharacter, day: number, timeOfDay: number): number {
  const lvl = careerLevelDef(sim);
  for (let i = 0; i <= 7; i++) {
    if (!isWorkDay(lvl, day + i)) continue;
    if (i === 0 && (sim.lastWorkedDay === day || timeOfDay >= lvl.shiftStart + MISSED_AFTER_H)) continue;
    return Math.max(0, i * 24 + lvl.shiftStart - timeOfDay);
  }
  return 0;
}

/** none: nothing to do now · ready: may leave for work · late: the shift is running without them */
export type WorkCall = 'none' | 'ready' | 'late';

export function getWorkCall(sim: SimCharacter, canWorkFullTime: boolean, day: number, timeOfDay: number): WorkCall {
  if (!hasActiveJob(sim, canWorkFullTime)) return 'none';
  const lvl = careerLevelDef(sim);
  if (!isWorkDay(lvl, day) || sim.lastWorkedDay === day) return 'none';
  if (sim.currentAction?.hobbyKind === 'work_shift') return 'none';
  if ((sim.actionQueue ?? []).some((a) => a.hobbyKind === 'work_shift')) return 'none';
  if (timeOfDay < lvl.shiftStart - REMIND_BEFORE_H || timeOfDay >= lvl.shiftStart + MISSED_AFTER_H) return 'none';
  return timeOfDay >= lvl.shiftStart ? 'late' : 'ready';
}
