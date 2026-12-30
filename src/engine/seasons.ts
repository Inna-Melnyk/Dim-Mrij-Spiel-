import { WeatherType } from '../types/game';
import type { OwnHoliday, TraditionId } from '../data/holidays';
import { getWeekday } from './weekdays';

/** The year in Mriievo: four seasons, a week each, and one holiday in every season */
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export const SEASON_DAYS = 7;
const ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export interface HolidayDef {
  id: string;
  season: SeasonId;
  name: string;
  nameEn: string;
  /** 0 = Monday */
  weekday: number;
  /** No work and no classes */
  dayOff: boolean;
  about: string;
  icon: string;
  traditions: TraditionId[];
}

export const HOLIDAYS: HolidayDef[] = [
  { id: 'bloom', season: 'spring', name: 'День цвітіння', nameEn: 'Blossom Day', weekday: 6, dayOff: false, icon: '🌸', about: 'Уся родина стає трохи ближчою', traditions: ['garden', 'dinner', 'talk'] },
  { id: 'lake', season: 'summer', name: 'Свято озера', nameEn: 'Lake Day', weekday: 3, dayOff: true, icon: '🎆', about: 'Вихідний для всіх, парк і озеро приносять більше радості', traditions: ['trip', 'music', 'fire'] },
  { id: 'harvest', season: 'autumn', name: 'Свято врожаю', nameEn: 'Harvest Day', weekday: 6, dayOff: false, icon: '🌾', about: 'Урожай купують удвічі дорожче', traditions: ['decor', 'bake', 'dinner'] },
  { id: 'lights', season: 'winter', name: 'Ніч вогників', nameEn: 'Night of Lights', weekday: 3, dayOff: true, icon: '✨', about: 'Вихідний для всіх і подарунки зранку', traditions: ['decor', 'gifts', 'dinner'] },
];

export const SEASON_META: Record<SeasonId, { name: string; nameEn: string; icon: string; color: string }> = {
  spring: { name: 'Весна', nameEn: 'Spring', icon: '🌱', color: '#86efac' },
  summer: { name: 'Літо', nameEn: 'Summer', icon: '☀️', color: '#fde047' },
  autumn: { name: 'Осінь', nameEn: 'Autumn', icon: '🍂', color: '#fdba74' },
  winter: { name: 'Зима', nameEn: 'Winter', icon: '❄️', color: '#bae6fd' },
};

export function seasonOf(day: number): SeasonId {
  return ORDER[Math.floor((Math.max(1, Math.floor(day)) - 1) / SEASON_DAYS) % ORDER.length];
}

export function holidayOn(day: number): HolidayDef | null {
  const season = seasonOf(day);
  const wd = getWeekday(day);
  return HOLIDAYS.find((h) => h.season === season && h.weekday === wd) ?? null;
}

/** The town's holiday or the family's own one */
export function familyHolidayOn(day: number, own: OwnHoliday[] = []): HolidayDef | OwnHoliday | null {
  const [season, weekday] = [seasonOf(day), getWeekday(day)];
  return holidayOn(day) ?? own.find((h) => h.season === season && h.weekday === weekday) ?? null;
}

/** Everybody stays at home today */
export const isPublicHoliday = (day: number): boolean => holidayOn(day)?.dayOff ?? false;

/** The next holiday, today's included */
export function nextHoliday(day: number, own?: OwnHoliday[]): { holiday: HolidayDef | OwnHoliday; day: number } {
  for (let d = day; ; d++) {
    const holiday = familyHolidayOn(d, own);
    if (holiday) return { holiday, day: d };
  }
}

/** Chances of sun, clouds and rain; the rest is snow */
const SKY: Record<SeasonId, [number, number, number]> = {
  spring: [0.52, 0.26, 0.22],
  summer: [0.74, 0.16, 0.1],
  autumn: [0.36, 0.34, 0.3],
  winter: [0.32, 0.28, 0],
};

export function rollWeather(day: number, random = Math.random()): WeatherType {
  const [sun, cloud, rain] = SKY[seasonOf(day)];
  if (random < sun) return 'sunny';
  if (random < sun + cloud) return 'cloudy';
  return random < sun + cloud + rain ? 'rain' : 'snow';
}

/** How fast garden beds grow */
export const CROP_SEASON: Record<SeasonId, number> = { spring: 1.15, summer: 1.25, autumn: 1, winter: 0.4 };

/** The colour everything green takes on */
export const SEASON_TINT: Record<SeasonId, { grass: string; leaves: string; leafMix: number }> = {
  spring: { grass: '#ffffff', leaves: '#9fd65c', leafMix: 0.28 },
  summer: { grass: '#e6f2c8', leaves: '#2f7d3b', leafMix: 0.35 },
  autumn: { grass: '#f3dfa6', leaves: '#d9742b', leafMix: 0.6 },
  winter: { grass: '#e4ecf2', leaves: '#eef3f7', leafMix: 0.78 },
};
