import type { SeasonId } from '../engine/seasons';

/** What a family can do together on its holiday */
export type TraditionId = 'decor' | 'dinner' | 'bake' | 'gifts' | 'movie' | 'games' | 'music' | 'fire' | 'talk' | 'garden' | 'swim' | 'trip';

export interface TraditionDef {
  id: TraditionId;
  icon: string;
  label: string;
  /** How many times, or how many different people */
  need: number;
  /** Counted by people: with a small family fewer are enough */
  people?: boolean;
  /** Furniture actions that belong to it */
  does?: RegExp;
  /** The one everybody starts when called together */
  start?: RegExp;
  /** Shown instead of a button when the player starts it elsewhere */
  hint?: string;
}

export const TRADITIONS: TraditionDef[] = [
  { id: 'decor', icon: '🎏', label: 'Прикрасити дім', need: 1 },
  { id: 'dinner', icon: '🍽️', label: 'Спільна вечеря', need: 4, people: true },
  { id: 'bake', icon: '🥧', label: 'Приготувати страву', need: 1, hint: 'Холодильник або плита' },
  { id: 'gifts', icon: '🎁', label: 'Подарунки', need: 2 },
  { id: 'movie', icon: '📺', label: 'Кіно разом', need: 3, people: true, does: /^watch_(movie|cartoons|cooking|sport)$/, start: /^watch_movie$/ },
  { id: 'games', icon: '🎲', label: 'Настільні ігри', need: 2, people: true, does: /^(board_game|play_chess|play_solitaire|do_puzzles)$/, start: /^(board_game|play_chess|play_solitaire)$/ },
  { id: 'music', icon: '🎶', label: 'Музика й танці', need: 3, people: true, does: /^(dance_stereo|karaoke|play_piano|play_guitar|play_drums|self_dance|self_sing|party_dance)/, start: /^(dance_stereo|play_piano|play_guitar)$/ },
  { id: 'fire', icon: '🔥', label: 'Посидіти біля вогню', need: 3, people: true, does: /^(warm_up|warm_fireplace|warm_fire|roast_marsh)$/, start: /^(warm_up|warm_fireplace|warm_fire)$/ },
  { id: 'talk', icon: '💬', label: 'Теплі розмови', need: 4, hint: 'Торкніться рідних' },
  { id: 'garden', icon: '🌷', label: 'Подбати про рослини', need: 2, does: /^(water_plant|talk_plant|smell_flowers)$/, start: /^water_plant$/ },
  { id: 'swim', icon: '🏊', label: 'Купання', need: 2, people: true, does: /^(swim_|pool_|float_pool|dive_board|ride_slide|ride_ring|lie_mattress)/, start: /^(pool_tread|swim_laps)$/ },
  { id: 'trip', icon: '🧺', label: 'Вийти в місто', need: 1, hint: 'Телефон → Вийти в місто' },
];
export const TRADITION_MAP = Object.fromEntries(TRADITIONS.map((t) => [t.id, t])) as Record<TraditionId, TraditionDef>;

export const MAX_TRADITIONS = 3;
export const MAX_OWN_HOLIDAYS = 4;
export const GIFT_PRICE = 25;

/** Made up by the family */
export interface OwnHoliday {
  id: string;
  name: string;
  icon: string;
  season: SeasonId;
  /** 0 = Monday */
  weekday: number;
  dayOff: boolean;
  traditions: TraditionId[];
}

/** The holiday that is going on today */
export interface Festival {
  day: number;
  id: string;
  name: string;
  icon: string;
  traditions: TraditionId[];
  done: Partial<Record<TraditionId, number>>;
  /** Who has already taken part */
  who: Partial<Record<TraditionId, string[]>>;
  greeted?: boolean;
  /** Garlands hang in the rooms */
  decor?: boolean;
  /** The evening is over and the stars are given out */
  stars?: number;
}

export const HOLIDAY_ICONS = ['🎈', '🌟', '💛', '🏡', '🧁', '🎁', '🎶', '🌻', '🍁', '⛄', '🐾', '🕯️'];
export const HOLIDAY_IDEAS = ['День родини', 'День млинців', 'День нашого дому', 'Вечір історій', 'День лінощів', 'День бабусі й дідуся'];

/** How the day went, by the share of its traditions */
export const FEST_GRADES = [
  { from: 1, stars: 3, title: 'День, який запам’ятають', friendship: 5, points: 40 },
  { from: 0.6, stars: 2, title: 'Чудове свято', friendship: 3, points: 20 },
  { from: 0.3, stars: 1, title: 'Тепле свято', friendship: 1, points: 10 },
  { from: 0, stars: 0, title: 'Свято минуло тихо', friendship: 0, points: 0 },
] as const;
