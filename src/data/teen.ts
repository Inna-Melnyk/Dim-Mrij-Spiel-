/** Life of a teenager: where they go with friends, clubs after school and what they ask at home */
import type { SimEmotionId, SimNeeds, SkillKey } from '../types/game';

export type TeenTripId = 'walk' | 'cafe' | 'skate' | 'movies' | 'party' | 'club' | 'prom';

export interface TeenTrip {
  id: TeenTripId;
  label: string;
  icon: string;
  minutes: number;
  price: number;
  /** Leaves home from … to … */
  from: number;
  to: number;
  needs: Partial<SimNeeds>;
  /** Gain for the friendship with whoever came along */
  bond: number;
  skill?: SkillKey;
  stories: Array<{ text: string; mood?: SimEmotionId }>;
}

export const TEEN_TRIPS: Record<TeenTripId, TeenTrip> = {
  walk: {
    id: 'walk', label: 'Прогулянка', icon: '🚶', minutes: 90, price: 0, from: 9, to: 21.5, bond: 5,
    needs: { fun: 40, social: 50, energy: -6 },
    stories: [
      { text: 'Обійшли пів міста й наговорилися' },
      { text: 'Годували качок біля річки', mood: 'happy' },
      { text: 'Сміялися всю дорогу', mood: 'excited' },
    ],
  },
  cafe: {
    id: 'cafe', label: 'Кав’ярня', icon: '🧋', minutes: 75, price: 18, from: 9, to: 21, bond: 6,
    needs: { fun: 28, social: 50, hunger: 35 },
    stories: [{ text: 'Какао, вафлі й усі новини класу', mood: 'happy' }, { text: 'Просиділи біля вікна до останнього ковтка' }],
  },
  skate: {
    id: 'skate', label: 'Скейтпарк', icon: '🛹', minutes: 90, price: 0, from: 9, to: 20, bond: 5, skill: 'fitness',
    needs: { fun: 50, social: 28, energy: -16, hygiene: -14 },
    stories: [
      { text: 'Новий трюк нарешті вдався!', mood: 'confident' },
      { text: 'Подряпане коліно, зате весело' },
    ],
  },
  movies: {
    id: 'movies', label: 'Кіно', icon: '🍿', minutes: 150, price: 22, from: 11, to: 22, bond: 7,
    needs: { fun: 70, social: 28, hunger: 12 },
    stories: [{ text: 'Фільм обговорювали до самої хвіртки', mood: 'excited' }, { text: 'Попкорн скінчився раніше за фільм' }],
  },
  party: {
    id: 'party', label: 'Вечірка в друзів', icon: '🎉', minutes: 180, price: 0, from: 16, to: 24, bond: 9,
    needs: { fun: 85, social: 80, energy: -14, hunger: 15 },
    stories: [
      { text: 'Танцювали до нестями', mood: 'excited' },
      { text: 'Караоке вийшло голосним', mood: 'happy' },
      { text: 'Хтось розлив лимонад, але всі сміялися' },
    ],
  },
  club: {
    id: 'club', label: 'Гурток', icon: '⭐', minutes: 120, price: 0, from: 14, to: 17, bond: 3,
    needs: { fun: 22, social: 26, energy: -8 },
    stories: [{ text: 'Гарне заняття' }],
  },
  prom: {
    id: 'prom', label: 'Випускний бал', icon: '🎓', minutes: 240, price: 0, from: 17, to: 20, bond: 12,
    needs: { fun: 100, social: 100, energy: -12, hunger: 25 },
    stories: [{ text: 'Останній шкільний танець і обіцянка не губитися', mood: 'excited' }],
  },
};
/** Where one can go on any day */
export const TEEN_PLACES: TeenTripId[] = ['walk', 'cafe', 'skate', 'movies', 'party'];

export type TeenClubId = 'football' | 'band' | 'theatre' | 'robots' | 'press' | 'art';
export interface TeenClub {
  id: TeenClubId;
  label: string;
  icon: string;
  skill: SkillKey;
  ranks: [string, string, string];
  /** The big day that comes with the third rank */
  final: string;
}
export const TEEN_CLUBS: TeenClub[] = [
  { id: 'football', label: 'Футбол', icon: '⚽', skill: 'fitness', ranks: ['Запасні', 'Основний склад', 'Капітанська пов’язка'], final: 'Команда виграла кубок міста' },
  { id: 'band', label: 'Шкільний гурт', icon: '🎸', skill: 'music', ranks: ['Бек-вокал', 'Своя партія', 'Соло'], final: 'Концерт у парку зібрав натовп' },
  { id: 'theatre', label: 'Театр', icon: '🎭', skill: 'charisma', ranks: ['Масовка', 'Друга роль', 'Головна роль'], final: 'Прем’єра під оплески стоячи' },
  { id: 'robots', label: 'Робототехніка', icon: '🤖', skill: 'programming', ranks: ['Паяльник', 'Програма для робота', 'Свій робот'], final: 'Робот переміг на виставці' },
  { id: 'press', label: 'Шкільна газета', icon: '🗞️', skill: 'writing', ranks: ['Замітки', 'Своя рубрика', 'Редакція'], final: 'Статтю передрукувала міська газета' },
  { id: 'art', label: 'Художня студія', icon: '🎨', skill: 'creativity', ranks: ['Начерки', 'Акварелі', 'Своя виставка'], final: 'Першу виставку відкрито' },
];
/** Tuesday and Thursday */
export const CLUB_DAYS = [1, 3];
export const CLUB_HOUR = 15;
/** Visits needed for the second and the third rank */
export const CLUB_STEPS = [3, 7] as const;
export const CLUB_PRIZE = 250;

export const CURFEWS = [20, 21, 22, 23];
export const USUAL_CURFEW = 21;

export type TeenAskId = 'party' | 'money' | 'curfew' | 'hair' | 'talk' | 'prom';
export const HAIR_DYES = [
  { color: '#2f7f86', label: 'бірюзовий' },
  { color: '#c2557f', label: 'рожевий' },
  { color: '#6d4bb0', label: 'фіолетовий' },
  { color: '#b8452f', label: 'мідно-рудий' },
];

/** Teenage weather: comes and goes by itself */
export const SWINGS: Array<{ mood: SimEmotionId; label: string; say: string }> = [
  { mood: 'angry', label: 'Усе дратує', say: 'Дайте спокій!' },
  { mood: 'lonely', label: 'Ніхто не розуміє', say: 'Ви не зрозумієте…' },
  { mood: 'bored', label: 'Усе нудно', say: 'Ну-у-удно…' },
  { mood: 'excited', label: 'Море по коліно', say: 'Я все можу!' },
  { mood: 'happy', label: 'Гарний день без причини', say: 'Ля-ля-ля…' },
];
