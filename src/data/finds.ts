import type { SeasonId } from '../engine/seasons';
import type { TopicId } from '../types/game';

export type CollectionId = 'stones' | 'butterflies' | 'forest' | 'relics' | 'lake' | 'fish';
/** How the model is built (three/finds.ts) */
export type FindShape =
  | 'stone' | 'geode' | 'amber' | 'butterfly' | 'mushroom' | 'cone' | 'acorn' | 'leaf' | 'flower' | 'berries'
  | 'coin' | 'key' | 'button' | 'horseshoe' | 'watch' | 'jug' | 'shell' | 'snail' | 'feather' | 'pearl' | 'bottle' | 'driftwood' | 'fish';

export interface FindDef {
  id: string;
  name: string;
  set: CollectionId;
  /** 1 often, 2 now and then, 3 rarely */
  rarity: 1 | 2 | 3;
  value: number;
  shape: FindShape;
  color: string;
  color2: string;
  seasons?: SeasonId[];
}

export interface CollectionDef {
  id: CollectionId;
  name: string;
  icon: string;
  where: string;
  reward: number;
  /** Who is glad to get one as a present */
  topic: TopicId;
}

export const COLLECTIONS: CollectionDef[] = [
  { id: 'stones', name: 'Камінці', icon: '🪨', where: 'Копайте горбочки землі на подвір’ї та в парку', reward: 250, topic: 'nature' },
  { id: 'butterflies', name: 'Метелики', icon: '🦋', where: 'Літають удень у теплу пору без дощу', reward: 300, topic: 'nature' },
  { id: 'forest', name: 'Лісові дари', icon: '🍄', where: 'Лежать на траві, кожної пори року інші', reward: 250, topic: 'nature' },
  { id: 'relics', name: 'Старожитності', icon: '🗝️', where: 'Заховані в горбочках землі', reward: 500, topic: 'art' },
  { id: 'lake', name: 'Скарби озера', icon: '🐚', where: 'Лежать на піску біля озера', reward: 300, topic: 'nature' },
  { id: 'fish', name: 'Риби озера', icon: '🐟', where: 'Ловіть вудкою з причалу; найкраще клює зранку, ввечері та в дощ', reward: 600, topic: 'food' },
];

const f = (id: string, name: string, set: CollectionId, rarity: 1 | 2 | 3, value: number, shape: FindShape, color: string, color2: string, seasons?: SeasonId[]): FindDef => ({
  id, name, set, rarity, value, shape, color, color2, seasons,
});

export const FINDS: FindDef[] = [
  f('granite', 'Граніт', 'stones', 1, 8, 'stone', '#9a8f8a', '#d8cfc9'),
  f('flint', 'Кремінь', 'stones', 1, 10, 'stone', '#4b5563', '#e7e1d4'),
  f('rose_quartz', 'Рожевий кварц', 'stones', 2, 35, 'geode', '#8b7f78', '#f3a9bf'),
  f('amethyst', 'Аметист', 'stones', 2, 45, 'geode', '#7b736e', '#9a6bd6'),
  f('citrine', 'Цитрин', 'stones', 3, 90, 'geode', '#8b8078', '#f2b632'),
  f('amber', 'Бурштин', 'stones', 3, 120, 'amber', '#e08a1e', '#5b2f0d'),

  f('cabbage_white', 'Білан', 'butterflies', 1, 10, 'butterfly', '#f6f4ea', '#3f3f46'),
  f('brimstone', 'Лимонниця', 'butterflies', 1, 12, 'butterfly', '#f4dc4e', '#e58a2b', ['spring', 'summer']),
  f('peacock', 'Павичеве око', 'butterflies', 2, 35, 'butterfly', '#b8432f', '#3b6fb0'),
  f('holly_blue', 'Синявець', 'butterflies', 2, 40, 'butterfly', '#6f9be0', '#eef4ff', ['summer', 'autumn']),
  f('admiral', 'Адмірал', 'butterflies', 2, 45, 'butterfly', '#2b2320', '#e2512f', ['summer', 'autumn']),
  f('swallowtail', 'Махаон', 'butterflies', 3, 110, 'butterfly', '#f1d36b', '#1f2937', ['spring', 'summer']),

  f('cone', 'Соснова шишка', 'forest', 1, 6, 'cone', '#7a4d2b', '#a87547'),
  f('acorn', 'Жолудь', 'forest', 1, 8, 'acorn', '#b9813f', '#6b4423', ['autumn', 'winter']),
  f('snowdrop', 'Пролісок', 'forest', 1, 14, 'flower', '#f8fafc', '#8fae5d', ['spring', 'winter']),
  f('maple_leaf', 'Кленовий листок', 'forest', 2, 20, 'leaf', '#d9531e', '#f2a33a', ['autumn']),
  f('wild_berries', 'Суниці', 'forest', 2, 28, 'berries', '#d7263d', '#4d7c3a', ['spring', 'summer']),
  f('porcini', 'Білий гриб', 'forest', 3, 75, 'mushroom', '#8a5427', '#f0e2c8', ['summer', 'autumn']),

  f('old_button', 'Старовинний ґудзик', 'relics', 1, 12, 'button', '#b08d57', '#6b4f2a'),
  f('horseshoe', 'Підкова на щастя', 'relics', 1, 18, 'horseshoe', '#6b7280', '#3f4650'),
  f('copper_coin', 'Мідна монета', 'relics', 2, 45, 'coin', '#b87345', '#7a4526'),
  f('clay_jug', 'Глиняний глечик', 'relics', 2, 60, 'jug', '#b5693f', '#f0e2c8'),
  f('iron_key', 'Ключ від невідомих дверей', 'relics', 2, 55, 'key', '#8a7a58', '#5a4c32'),
  f('pocket_watch', 'Кишеньковий годинник', 'relics', 3, 180, 'watch', '#d6ab47', '#fbf7ea'),

  f('river_shell', 'Річкова мушля', 'lake', 1, 10, 'shell', '#d9c3a3', '#8c6f53'),
  f('pond_snail', 'Равликова хатка', 'lake', 1, 12, 'snail', '#c79a63', '#7a5330'),
  f('heron_feather', 'Перо чаплі', 'lake', 2, 30, 'feather', '#a9b4c2', '#4b5563'),
  f('driftwood', 'Корінь із озера', 'lake', 2, 38, 'driftwood', '#b09a80', '#8a745c'),
  f('bottle_letter', 'Пляшка з листом', 'lake', 3, 95, 'bottle', '#7fb9a4', '#f3e3bd'),
  f('pearl', 'Перлина', 'lake', 3, 160, 'pearl', '#f7f1ea', '#d9c3a3'),

  f('crucian', 'Карась', 'fish', 1, 14, 'fish', '#d1a24a', '#8d6a2c'),
  f('perch', 'Окунь', 'fish', 1, 18, 'fish', '#8a9a4b', '#d8452e'),
  f('bream', 'Лящ', 'fish', 2, 28, 'fish', '#b9b7a6', '#6f6c60'),
  f('carp', 'Короп', 'fish', 2, 38, 'fish', '#a8792f', '#6b4a1e'),
  f('pike', 'Щука', 'fish', 3, 70, 'fish', '#5f7f45', '#d9dc9c'),
  f('catfish', 'Сом', 'fish', 3, 115, 'fish', '#4a5058', '#a9a69a'),
];

export const FIND_MAP: Record<string, FindDef> = Object.fromEntries(FINDS.map((d) => [d.id, d]));
export const RARITY = { 1: 'Звичайна', 2: 'Рідкісна', 3: 'Дуже рідкісна' } as const;
