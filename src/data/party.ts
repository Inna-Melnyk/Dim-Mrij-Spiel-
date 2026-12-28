import type { PlannedEventKind } from '../types/game';

/** What the player can start during a celebration */
export type PartySceneId = 'ceremony' | 'waltz' | 'cake' | 'candles' | 'toast';
export type PartyGoalId = PartySceneId | 'dance' | 'snack' | 'talk' | 'flirt' | 'kiss';

export interface PartyGoal {
  id: PartyGoalId;
  icon: string;
  label: string;
  /** How often it has to happen */
  need: number;
  /** Started from the card; everything else happens by itself or from the menus */
  scene?: PartySceneId;
}

const TOAST: PartyGoal = { id: 'toast', icon: '🥂', label: 'Виголосити тост', need: 1, scene: 'toast' };

export const PARTY_GOALS: Record<PlannedEventKind, PartyGoal[]> = {
  party: [
    { id: 'dance', icon: '🕺', label: 'Потанцювати разом', need: 10 },
    { id: 'snack', icon: '🍢', label: 'Скуштувати частування', need: 5 },
    { id: 'talk', icon: '💬', label: 'Поговорити з гостями', need: 4 },
    TOAST,
  ],
  birthday: [
    { id: 'candles', icon: '🎂', label: 'Задути свічки', need: 1, scene: 'candles' },
    { id: 'dance', icon: '🕺', label: 'Потанцювати разом', need: 8 },
    { id: 'snack', icon: '🍢', label: 'Скуштувати частування', need: 4 },
    TOAST,
  ],
  date: [
    { id: 'talk', icon: '💬', label: 'Поговорити', need: 2 },
    { id: 'flirt', icon: '🌹', label: 'Романтичні слова', need: 2 },
    { id: 'waltz', icon: '🎶', label: 'Повільний танець', need: 1, scene: 'waltz' },
    { id: 'kiss', icon: '💋', label: 'Поцілунок', need: 1 },
  ],
  wedding: [
    { id: 'ceremony', icon: '💍', label: 'Церемонія', need: 1, scene: 'ceremony' },
    { id: 'waltz', icon: '🎶', label: 'Перший танець', need: 1, scene: 'waltz' },
    { id: 'cake', icon: '🍰', label: 'Розрізати торт', need: 1, scene: 'cake' },
    { id: 'dance', icon: '🕺', label: 'Танці з гостями', need: 10 },
    TOAST,
  ],
};

/** How the evening went, by the share of its goals */
export const PARTY_GRADES = [
  { from: 1, stars: 3, title: 'Незабутнє свято!', friendship: 6, points: 60 },
  { from: 0.6, stars: 2, title: 'Гарне свято', friendship: 4, points: 30 },
  { from: 0.3, stars: 1, title: 'Затишне свято', friendship: 2, points: 10 },
  { from: 0, stars: 0, title: 'Тихе свято', friendship: 0, points: 0 },
] as const;

/** Hired for the evening: carried in before the guests come and out again afterwards */
export const PARTY_THINGS: Record<PlannedEventKind, string[]> = {
  party: ['party_buffet', 'party_speaker', 'party_balloons'],
  birthday: ['party_cake', 'party_buffet', 'party_speaker', 'party_balloons'],
  date: ['party_speaker'],
  wedding: ['wedding_arch', 'wedding_cake', 'party_buffet', 'party_speaker', 'party_balloons'],
};
export const isPartyThing = (catalogId: string) => /^(party|wedding)_/.test(catalogId);

export const TOASTS: Record<PlannedEventKind, string[]> = {
  party: ['За друзів, які завжди поруч!', 'За цей вечір і за всіх нас!'],
  birthday: ['За щастя й здоров’я іменинника!', 'Хай кожен рік буде яскравішим!'],
  date: ['За нас!'],
  wedding: ['За молодят! Любові на все життя!', 'Хай у вашому домі завжди лунає сміх!'],
};
