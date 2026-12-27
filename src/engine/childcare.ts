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
    return isSchoolDay(day) && hour >= sched.startHour - 0.25 && hour < sched.endHour;
  }
  if (!hasActiveJob(sim, AGE_STAGE_META[getSimAgeGroup(sim)].canWorkFullTime) || sim.careerOnLeave) return false;
  const lvl = careerLevelDef(sim);
  if (!isWorkDay(lvl, day) || isDayOff(sim, day)) return false;
  return hour >= lvl.shiftStart - 0.25 && hour < lvl.shiftEnd;
}

/** From the morning on: daycare keeps a toddler until somebody is home */
const inDaycareAt = (sim: SimCharacter, day: number, hour: number) =>
  Boolean(sim.daycare) &&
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

/** What the nanny should do next, most urgent first; null when every little one is content. */
export function nannyNextCare(sims: SimCharacter[]): { baby: SimCharacter; kind: BabyCareKind } | null {
  let best: { baby: SimCharacter; kind: BabyCareKind; score: number } | null = null;
  const consider = (baby: SimCharacter, kind: BabyCareKind, need: number, limit: number) => {
    const score = need - limit;
    if (score < 0 && (!best || score < best.score)) best = { baby, kind, score };
  };
  for (const baby of littleOnesHome(sims)) {
    // Let them sleep unless they are really hungry
    const asleep = baby.currentAction?.animation === 'sleep' && baby.currentAction.elapsedSec > 0;
    const n = baby.needs;
    consider(baby, 'feed', n.hunger, asleep ? 25 : 60);
    if (asleep) continue;
    consider(baby, 'diaper', Math.min(n.hygiene, n.bladder ?? 85), 55);
    if (getSimAgeGroup(baby) !== 'toddler') consider(baby, 'rock', n.energy, 45);
    consider(baby, 'coo', Math.min(n.social, n.fun), 65);
  }
  return best;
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
