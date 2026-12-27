/**
 * Career rules: shift schedule per level, performance, missed shifts, warnings, demotion, dismissal
 * and promotion requirements. Pure helpers; the game tick and the UI both use them.
 */
import { isPublicHoliday } from './seasons';
import { CAREERS } from '../data/catalog';
import { CareerTaskDef, CareerTaskKind, DAILY_TASKS, LEVEL_TASKS } from '../data/careerTasks';
import { CareerDef, CareerLevelDef, LifespanMode, SimCharacter, SkillKey } from '../types/game';
import { getPregnancyProgress, getSimLifeProgress, getStageDurationDays } from './lifecycle';
import { getWeekday } from './weekdays';

/** Performance changes, in percentage points. */
export const PERF = {
  shift: 8,
  goodMood: 4,
  badMood: -4,
  late: -5,
  missed: -20,
  daily: 4,
  unpaidDayOff: -5,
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

export const VACATION = { start: 2, perPromotion: 2, max: 10 } as const;

const LIFESPAN_SCALE: Record<LifespanMode, number> = { short: 0.5, normal: 1, long: 3 };

export function careerDef(id: SimCharacter['careerId']): CareerDef {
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
  return level.workDays.includes(getWeekday(day)) && !isPublicHoliday(day);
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
  task: CareerTaskDef | null;
  taskProgress: number;
  taskOk: boolean;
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
  const task = levelTask(sim);
  const taskProgress = sim.careerTaskProgress ?? 0;
  const taskOk = !task || taskProgress >= task.target;
  const ready = perfOk && shiftsOk && skillOk && taskOk;
  return { next, perfOk, shiftsDone, shiftsNeeded, shiftsOk, skillNow, skillOk, task, taskProgress, taskOk, ready };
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
      sim: { ...base, isUnemployed: true, careerWarning: false, careerProbation: false, careerShiftsAtLevel: 0, careerTaskProgress: 0, careerDaysOff: [] },
      outcome: 'fired',
    };
  }
  if (sim.careerWarning) {
    if (sim.careerLevel <= 1) {
      return {
        sim: { ...base, isUnemployed: true, careerWarning: false, careerProbation: false, careerShiftsAtLevel: 0, careerTaskProgress: 0, careerDaysOff: [] },
        outcome: 'fired',
      };
    }
    const level = sim.careerLevel - 1;
    const def = careerLevelDef({ careerId: sim.careerId, careerLevel: level });
    return {
      sim: {
        ...refitDaysOff({ ...base, careerLevel: level }),
        careerTitle: def.title,
        careerPerformance: PERF.afterDemotion,
        careerShiftsAtLevel: 0,
        careerTaskProgress: 0,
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
  for (let i = 0; i <= 14; i++) {
    if (!isWorkDay(lvl, day + i) || isDayOff(sim, day + i)) continue;
    if (i === 0 && (sim.lastWorkedDay === day || timeOfDay >= lvl.shiftStart + MISSED_AFTER_H)) continue;
    return Math.max(0, i * 24 + lvl.shiftStart - timeOfDay);
  }
  return 0;
}

/** none: nothing to do now · ready: may leave for work · late: the shift is running without them */
export type WorkCall = 'none' | 'ready' | 'late';

export function getWorkCall(sim: SimCharacter, canWorkFullTime: boolean, day: number, timeOfDay: number): WorkCall {
  if (!hasActiveJob(sim, canWorkFullTime) || sim.careerOnLeave) return 'none';
  const lvl = careerLevelDef(sim);
  if (!isWorkDay(lvl, day) || isDayOff(sim, day) || sim.lastWorkedDay === day) return 'none';
  if (sim.currentAction?.hobbyKind === 'work_shift') return 'none';
  if ((sim.actionQueue ?? []).some((a) => a.hobbyKind === 'work_shift')) return 'none';
  if (timeOfDay < lvl.shiftStart - REMIND_BEFORE_H || timeOfDay >= lvl.shiftStart + MISSED_AFTER_H) return 'none';
  return timeOfDay >= lvl.shiftStart ? 'late' : 'ready';
}

// --- Tasks -------------------------------------------------------------------------------------

/** The one-time task of the Sim's current level (none at the top of the ladder). */
export function levelTask(sim: Pick<SimCharacter, 'careerId' | 'careerLevel'>): CareerTaskDef | null {
  return LEVEL_TASKS[careerDef(sim.careerId).id][sim.careerLevel - 1] ?? null;
}

export function dailyTask(sim: Pick<SimCharacter, 'id' | 'careerId'>, day: number): CareerTaskDef {
  const pool = DAILY_TASKS[careerDef(sim.careerId).id];
  let seed = day;
  for (let i = 0; i < sim.id.length; i++) seed += sim.id.charCodeAt(i);
  return pool[seed % pool.length];
}

/** What a Sim did during one simulation step, outside work. */
export interface TaskActivity {
  practice?: { skill: SkillKey; minutes: number };
  counts: Partial<Record<Exclude<CareerTaskKind, 'practice'>, number>>;
}

export function taskGain(task: CareerTaskDef, act: TaskActivity): number {
  if (task.kind === 'practice') return act.practice?.skill === task.skill ? act.practice!.minutes : 0;
  return act.counts[task.kind] ?? 0;
}

// --- Days off ----------------------------------------------------------------------------------

export function vacationLeft(sim: SimCharacter): number {
  return sim.careerVacationDays ?? VACATION.start;
}

export function isDayOff(sim: SimCharacter, day: number): boolean {
  return sim.careerDayOffDay === day || (sim.careerDaysOff ?? []).some((d) => d.day === day);
}

/** The next working day within a week that can still be booked off, or null. */
export function nextBookableDay(sim: SimCharacter, day: number, timeOfDay: number): number | null {
  const lvl = careerLevelDef(sim);
  const leaving =
    sim.currentAction?.hobbyKind === 'work_shift' || (sim.actionQueue ?? []).some((a) => a.hobbyKind === 'work_shift');
  for (let d = day; d < day + 7; d++) {
    if (!isWorkDay(lvl, d) || isDayOff(sim, d)) continue;
    if (d === day && (timeOfDay >= lvl.shiftStart || leaving || sim.lastWorkedDay === day)) continue;
    return d;
  }
  return null;
}

/** Books the next free working day: a paid vacation day while there are any, otherwise unpaid. */
export function bookDayOff(sim: SimCharacter, day: number, timeOfDay: number): SimCharacter {
  const d = nextBookableDay(sim, day, timeOfDay);
  if (d === null) return sim;
  const left = vacationLeft(sim);
  return {
    ...sim,
    careerVacationDays: Math.max(0, left - 1),
    careerDaysOff: [...(sim.careerDaysOff ?? []), { day: d, paid: left > 0 }],
  };
}

/** Cancels the latest booked day and returns it to the allowance. */
export function cancelDayOff(sim: SimCharacter): SimCharacter {
  const list = [...(sim.careerDaysOff ?? [])].sort((a, b) => a.day - b.day);
  const last = list.pop();
  if (!last) return sim;
  return { ...sim, careerDaysOff: list, careerVacationDays: vacationLeft(sim) + (last.paid ? 1 : 0) };
}

/** After a change of level: booked days that are no longer working days go back to the allowance. */
export function refitDaysOff<T extends SimCharacter>(sim: T): T {
  const lvl = careerLevelDef(sim);
  const list = sim.careerDaysOff ?? [];
  const keep = list.filter((d) => isWorkDay(lvl, d.day));
  if (keep.length === list.length) return sim;
  const back = list.filter((d) => d.paid && !isWorkDay(lvl, d.day)).length;
  return { ...sim, careerDaysOff: keep, careerVacationDays: vacationLeft(sim) + back };
}

// --- Parental leave ----------------------------------------------------------------------------

/** Share of the salary paid for every working day on parental leave. */
export const LEAVE_PAY = 0.5;
/** Paid days off the other parent gets when a baby is born. */
export const PARTNER_BIRTH_DAYS = 2;

export interface ParentalLeave {
  reason: 'pregnancy' | 'baby';
  /** Days until the youngest baby is a toddler; null while still expecting. */
  daysLeft: number | null;
  baby: SimCharacter | null;
}

/**
 * Leave starts with the third trimester and lasts until the youngest baby becomes a toddler.
 * It belongs to the parent who carried the baby (the first of the baby's parentIds).
 */
export function parentalLeave(
  sim: SimCharacter,
  sims: SimCharacter[],
  dayTime: number,
  lifespan: LifespanMode = 'normal'
): ParentalLeave | null {
  const preg = getPregnancyProgress(sim, dayTime);
  if (preg && preg.trimester === 3) return { reason: 'pregnancy', daysLeft: null, baby: null };
  let best: ParentalLeave | null = null;
  for (const kid of sims) {
    if (kid.isVisitor || kid.parentIds?.[0] !== sim.id || sim.careerLeaveEndedFor === kid.id) continue;
    const life = getSimLifeProgress(kid, lifespan);
    if (life.stage !== 'newborn' && life.stage !== 'infant') continue;
    const daysLeft = life.remainingDays + (life.stage === 'newborn' ? getStageDurationDays('infant', lifespan) : 0);
    if (!best || daysLeft > (best.daysLeft ?? 0)) best = { reason: 'baby', daysLeft, baby: kid };
  }
  return best;
}
