/**
 * Who looks after the little ones while the adults are out: daycare for toddlers on weekdays and
 * a nanny who comes when nobody at home can care for a baby. Pure helpers for the tick and the UI.
 */
import { BabyCareKind, SimCharacter } from '../types/game';
import { careerLevelDef, hasActiveJob, isDayOff, isWorkDay } from './career';
import { awayPlace } from './gameTime';
import { AGE_STAGE_META, canPickUpBaby, getSimAgeGroup } from './lifecycle';
import { isSchoolDay, schoolSchedule } from './school';

export const DAYCARE = { start: 8, end: 17, departBefore: 0.25, lastCall: 10, price: 40 } as const;
export const NANNY_PER_HOUR = 12;
export const NANNY_ID = 'nanny';

export function isLittleOne(sim: SimCharacter): boolean {
  if (sim.isVisitor) return false;
  const st = getSimAgeGroup(sim);
  return st === 'newborn' || st === 'infant' || st === 'toddler';
}

const OUTINGS = ['outing', 'work_shift', 'school_day', 'part_time_shift', 'daycare'];
/** Gone, or already walking to the gate */
export function isLeavingOrAway(sim: SimCharacter): boolean {
  return awayPlace(sim) !== null || OUTINGS.includes(sim.currentAction?.hobbyKind ?? '');
}

const isCarer = (sim: SimCharacter) => !sim.isVisitor && canPickUpBaby(sim);

export function littleOnesHome(sims: SimCharacter[]): SimCharacter[] {
  return sims.filter((s) => isLittleOne(s) && !isLeavingOrAway(s) && s.currentAction?.hobbyKind !== 'escorted');
}

/** The teen or adult of the household who is at home now, if any. */
export function carerAtHome(sims: SimCharacter[]): SimCharacter | undefined {
  return sims.find((s) => isCarer(s) && !isLeavingOrAway(s));
}

function plannedAway(sim: SimCharacter, day: number, hour: number): boolean {
  if (getSimAgeGroup(sim) === 'teen') {
    const sched = schoolSchedule(sim);
    return isSchoolDay(day) && sim.sickDay !== day && hour >= sched.startHour - 0.25 && hour < sched.endHour;
  }
  if (!hasActiveJob(sim, AGE_STAGE_META[getSimAgeGroup(sim)].canWorkFullTime) || sim.careerOnLeave) return false;
  const lvl = careerLevelDef(sim);
  if (!isWorkDay(lvl, day) || isDayOff(sim, day)) return false;
  return hour >= lvl.shiftStart - 0.25 && hour < lvl.shiftEnd;
}

/** From the morning on: daycare keeps a toddler until somebody is home */
const inDaycareAt = (sim: SimCharacter, day: number, hour: number) =>
  Boolean(sim.daycare) &&
  !sim.ill &&
  getSimAgeGroup(sim) === 'toddler' &&
  isSchoolDay(day) &&
  hour >= DAYCARE.start - DAYCARE.departBefore;

/** The first hour today, from `from` on, when a little one would be at home with nobody to care for them. */
export function nextAloneHour(sims: SimCharacter[], day: number, from: number): number | null {
  const kids = sims.filter(isLittleOne);
  const carers = sims.filter(isCarer);
  if (kids.length === 0) return null;
  for (let h = Math.ceil(from * 4) / 4; h < 24; h += 0.25) {
    if (kids.some((k) => !inDaycareAt(k, day, h)) && carers.every((c) => plannedAway(c, day, h))) return h;
  }
  return null;
}

interface CareLimits {
  feed: number;
  feedAsleep: number;
  diaper: number;
  rock: number;
  coo: number;
}
const NANNY_LIMITS: CareLimits = { feed: 60, feedAsleep: 25, diaper: 55, rock: 45, coo: 65 };
/** The family steps in a little later than the nanny, so that the player can be first */
export const FAMILY_LIMITS: CareLimits = { feed: 48, feedAsleep: 24, diaper: 42, rock: 32, coo: 42 };

/** What a little one needs next, most urgent first (the lower the score, the more urgent); null when all are content. */
export function nextCare(
  sims: SimCharacter[],
  limits: CareLimits = NANNY_LIMITS
): { baby: SimCharacter; kind: BabyCareKind; score: number } | null {
  let best: { baby: SimCharacter; kind: BabyCareKind; score: number } | null = null;
  const consider = (baby: SimCharacter, kind: BabyCareKind, need: number, limit: number) => {
    const score = need - limit;
    if (score < 0 && (!best || score < best.score)) best = { baby, kind, score };
  };
  for (const baby of littleOnesHome(sims)) {
    // Let them sleep unless they are really hungry
    const asleep = baby.currentAction?.animation === 'sleep' && baby.currentAction.elapsedSec > 0;
    const n = baby.needs;
    consider(baby, 'feed', n.hunger, asleep ? limits.feedAsleep : limits.feed);
    if (asleep) continue;
    consider(baby, 'diaper', Math.min(n.hygiene, n.bladder ?? 85), limits.diaper);
    if (getSimAgeGroup(baby) !== 'toddler') consider(baby, 'rock', n.energy, limits.rock);
    consider(baby, 'coo', Math.min(n.social, n.fun), limits.coo);
  }
  return best;
}

/** Somebody at home who can see to a crying little one now; a sleeper only gets up when it is urgent. */
export function freeCarer(sims: SimCharacter[], urgent: boolean): SimCharacter | undefined {
  const fit = sims.filter(
    (s) =>
      isCarer(s) &&
      !isLeavingOrAway(s) &&
      !s.actionQueue?.length &&
      (s.needs.bladder ?? 85) > 12 &&
      s.needs.hunger > 8 &&
      s.needs.energy > 8
  );
  return (
    fit.find((s) => !s.currentAction && !(s.path?.length ?? 0)) ??
    (urgent ? fit.find((s) => s.currentAction?.animation === 'sleep') : undefined)
  );
}

export const CARE_LABEL: Record<BabyCareKind, string> = {
  feed: 'Нагодувати',
  first_food: 'Дати пюре',
  tummy_time: 'Вправа на животику',
  diaper: 'Переодягнути',
  rock: 'Поколисати',
  crib_rock: 'Поколисати в ліжечку',
  smile: 'Посміхнутися',
  coo: 'Погратися',
};
