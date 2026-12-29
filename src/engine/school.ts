/**
 * School rules, built like the career ones: classes start on schedule, pupils leave on their own,
 * and attendance, homework and projects move the grade. Pure helpers for the game tick and the UI.
 */
import { isPublicHoliday } from './seasons';
import { LifespanMode, SchoolGrade, SchoolProgress, SimCharacter } from '../types/game';
import { ensureSchoolProgress, getSimAgeGroup, SCHOOL_SCHEDULES, SchoolScheduleDef } from './lifecycle';
import { getWeekday, SCHOOL_DAYS } from './weekdays';

export const GRADES: readonly SchoolGrade[] = ['F', 'D', 'C', 'B', 'A'];

/** Points of a grade (100 = the next letter). */
export const SCHOOL_POINTS = {
  attend: 8,
  homeworkHandedIn: 8,
  homeworkDone: 6,
  noHomework: -8,
  goodMood: 4,
  badMood: -4,
  late: -6,
  projectStep: 4,
  projectReady: 8,
  projectHandedIn: 20,
  missed: -25,
} as const;

/** Childhood is shorter or longer with the lifespan setting, so grades move faster or slower. */
const PACE: Record<LifespanMode, number> = { short: 1.8, normal: 1, long: 0.35 };

export function schoolPoints(points: number, lifespan: LifespanMode = 'normal'): number {
  const p = points * PACE[lifespan];
  return p > 0 ? Math.max(1, Math.round(p)) : Math.min(-1, Math.round(p));
}

export const SCHOOL_REMIND_BEFORE_H = 1;
export const SCHOOL_DEPART_BEFORE_H = 0.25;
export const SCHOOL_LATE_AFTER_H = 1;
export const SCHOOL_MISSED_AFTER_H = 2;

export function isPupil(sim: SimCharacter): boolean {
  if (sim.isVisitor) return false;
  const stage = getSimAgeGroup(sim);
  return stage === 'child' || stage === 'teen';
}

export function schoolSchedule(sim: SimCharacter): SchoolScheduleDef {
  return getSimAgeGroup(sim) === 'teen' ? SCHOOL_SCHEDULES.teen : SCHOOL_SCHEDULES.child;
}

export function isSchoolDay(day: number): boolean {
  return SCHOOL_DAYS.includes(getWeekday(day)) && !isPublicHoliday(day);
}

const headingToSchool = (sim: SimCharacter) =>
  sim.currentAction?.hobbyKind === 'school_day' || (sim.actionQueue ?? []).some((a) => a.hobbyKind === 'school_day');

/** none: nothing to do now · ready: may leave for school · late: classes run without them */
export function getSchoolCall(sim: SimCharacter, day: number, timeOfDay: number): 'none' | 'ready' | 'late' {
  if (!isPupil(sim) || !isSchoolDay(day) || sim.school?.attendedDay === day || sim.sickDay === day || headingToSchool(sim)) return 'none';
  const start = schoolSchedule(sim).startHour;
  if (timeOfDay < start - SCHOOL_REMIND_BEFORE_H || timeOfDay >= start + SCHOOL_MISSED_AFTER_H) return 'none';
  return timeOfDay >= start ? 'late' : 'ready';
}

/** Hours until the next classes the pupil can still make. */
export function hoursToNextClasses(sim: SimCharacter, day: number, timeOfDay: number): number {
  const start = schoolSchedule(sim).startHour;
  for (let i = 0; i <= 7; i++) {
    if (!isSchoolDay(day + i)) continue;
    if (i === 0 && (sim.school?.attendedDay === day || sim.sickDay === day || timeOfDay >= start + SCHOOL_MISSED_AFTER_H)) continue;
    return Math.max(0, i * 24 + start - timeOfDay);
  }
  return 0;
}

/** Points for a finished school day, before the lifespan pace. */
export function schoolDayPoints(
  school: SchoolProgress,
  opts: { goodMood: boolean; badMood: boolean; late: boolean; project: boolean }
): number {
  const P = SCHOOL_POINTS;
  // Nobody can bring homework to their very first class
  const homework = school.homeworkReady ? P.homeworkHandedIn : school.attendedDay ? P.noHomework : 0;
  return (
    P.attend +
    homework +
    (opts.goodMood ? P.goodMood : 0) +
    (opts.badMood ? P.badMood : 0) +
    (opts.late ? P.late : 0) +
    (opts.project ? P.projectHandedIn : 0)
  );
}

/** 0..100 across all five grades, for the banded scale in the panel. */
export function overallSchoolProgress(sim: SimCharacter): number {
  const s = ensureSchoolProgress(sim);
  return (Math.max(0, GRADES.indexOf(s.grade)) * 100 + s.performance) / GRADES.length;
}
