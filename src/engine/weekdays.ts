/**
 * Days of the week. Day 1 of a save is a Monday; Saturday and Sunday are the weekend.
 * Weekday indices are 0 = Monday … 6 = Sunday.
 */

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Lang = 'uk' | 'en';

const NAMES: Record<Lang, { full: string[]; short: string[] }> = {
  uk: {
    full: ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота', 'Неділя'],
    short: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  },
  en: {
    full: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    short: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
};

export const MON_FRI: readonly WeekdayIndex[] = [0, 1, 2, 3, 4];

/** School runs Monday to Friday. */
export const SCHOOL_DAYS = MON_FRI;
/** Teen part-time shifts: every day but Sunday. */
export const PART_TIME_DAYS: readonly WeekdayIndex[] = [0, 1, 2, 3, 4, 5];

export function getWeekday(day: number): WeekdayIndex {
  return ((((Math.floor(day) - 1) % 7) + 7) % 7) as WeekdayIndex;
}

export function isWeekend(day: number): boolean {
  return getWeekday(day) >= 5;
}

export function isWeekendIndex(wd: number): boolean {
  return wd >= 5;
}

export function weekdayName(day: number, lang: Lang = 'uk', short = false): string {
  const n = NAMES[lang] ?? NAMES.uk;
  return (short ? n.short : n.full)[getWeekday(day)];
}

export function weekdayShortByIndex(wd: number, lang: Lang = 'uk'): string {
  return (NAMES[lang] ?? NAMES.uk).short[wd];
}

/** "Пн–Пт", "Вт–Сб", "Чт–Пн", or a comma list when the days are not one run. */
export function formatDays(days: readonly number[], lang: Lang = 'uk'): string {
  const set = new Set(days);
  if (set.size === 0) return '';
  if (set.size === 7) return lang === 'en' ? 'Daily' : 'Щодня';
  // Find a single circular run
  for (let start = 0; start < 7; start++) {
    if (!set.has(start) || set.has((start + 6) % 7)) continue;
    let len = 0;
    while (len < 7 && set.has((start + len) % 7)) len++;
    if (len === set.size) {
      const end = (start + len - 1) % 7;
      return len === 1
        ? weekdayShortByIndex(start, lang)
        : `${weekdayShortByIndex(start, lang)}–${weekdayShortByIndex(end, lang)}`;
    }
  }
  return [...set].sort((a, b) => a - b).map((d) => weekdayShortByIndex(d, lang)).join(', ');
}

/** Next day number (after `day`) that falls on one of `days`. */
export function nextDayOn(day: number, days: readonly number[]): number {
  for (let i = 1; i <= 7; i++) if (days.includes(getWeekday(day + i))) return day + i;
  return day + 1;
}

/** "у понеділок" / "on Monday" for the next matching day. */
export function nextDayPhrase(day: number, days: readonly number[], lang: Lang = 'uk'): string {
  const next = nextDayOn(day, days);
  if (next === day + 1) return lang === 'en' ? 'tomorrow' : 'завтра';
  const wd = getWeekday(next);
  if (lang === 'en') return `on ${NAMES.en.full[wd]}`;
  const acc = ['у понеділок', 'у вівторок', 'у середу', 'у четвер', 'у п’ятницю', 'у суботу', 'у неділю'];
  return acc[wd];
}
