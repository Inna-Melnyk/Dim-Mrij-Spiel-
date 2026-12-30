/** A little shop at home: what can be sold, what it takes to make it and how a business grows */
import type { SimAction, SkillKey } from '../types/game';

export type BizKind = 'bakery' | 'gallery' | 'garden' | 'workshop';
export type BizPrice = 'low' | 'normal' | 'high';

export const COUNTER_ID = 'biz_counter';
export const SHELF_ID = 'biz_shelf';
export const SIGN_ID = 'biz_sign';

export interface BizProduct {
  id: string;
  name: string;
  icon: string;
  price: number;
  /** Materials for the whole batch */
  cost: number;
  batch: number;
  minutes: number;
  minSkill: number;
}

export interface BizKindDef {
  name: string;
  icon: string;
  about: string;
  skill: SkillKey;
  /** Where the goods are made; the counter will do if there is none */
  station?: RegExp;
  /** Cannot be made anywhere else */
  stationName?: string;
  verb: string;
  animation: SimAction['animation'];
  colors: string[];
  products: BizProduct[];
}

const p = (id: string, name: string, icon: string, minSkill: number, price: number, batch: number, minutes: number): BizProduct => ({
  id, name, icon, minSkill, price, batch, minutes, cost: Math.round(price * batch * 0.3),
});

export const BIZ_KINDS: Record<BizKind, BizKindDef> = {
  bakery: {
    name: 'Пекарня', icon: '🥐', about: 'Свіжа випічка з вашої плити.', skill: 'cooking', station: /stove/, stationName: 'плита', verb: 'Пече', animation: 'cook',
    colors: ['#d99a4e', '#e9c48a', '#b86b3a', '#f3dfb8'],
    products: [
      p('buns', 'Булочки', '🥐', 1, 9, 8, 50),
      p('cookies', 'Печиво', '🍪', 3, 14, 8, 55),
      p('pies', 'Пироги', '🥧', 5, 24, 6, 60),
      p('cakes', 'Торти', '🎂', 8, 58, 3, 75),
    ],
  },
  gallery: {
    name: 'Мистецька крамниця', icon: '🎨', about: 'Листівки, плакати й ваші картини.', skill: 'creativity', station: /easel/, verb: 'Малює', animation: 'paint',
    colors: ['#e2553d', '#5b8db8', '#facc15', '#7cb36b'],
    products: [
      p('cards', 'Листівки', '💌', 1, 9, 8, 50),
      p('posters', 'Плакати', '🖼️', 3, 15, 7, 55),
      p('mugs', 'Розписані чашки', '☕', 5, 25, 6, 60),
      p('minis', 'Мініатюри', '🎨', 8, 60, 3, 75),
    ],
  },
  garden: {
    name: 'Садова крамниця', icon: '💐', about: 'Букети, розсада й урожай із грядок.', skill: 'gardening', verb: 'Складає', animation: 'garden',
    colors: ['#fda4af', '#7fb356', '#facc15', '#c4b5fd'],
    products: [
      p('posies', 'Букетики', '💐', 1, 9, 8, 45),
      p('seedlings', 'Розсада', '🌱', 3, 15, 7, 50),
      p('teas', 'Трав’яні чаї', '🍵', 5, 24, 6, 60),
      p('bonsai', 'Бонсай', '🌳', 8, 62, 3, 80),
    ],
  },
  workshop: {
    name: 'Майстерня', icon: '🪵', about: 'Речі з дерева, зроблені своїми руками.', skill: 'handiness', verb: 'Майструє', animation: 'garden',
    colors: ['#b8844c', '#8a5a34', '#5b8db8', '#e2553d'],
    products: [
      p('toys', 'Дерев’яні іграшки', '🧸', 1, 10, 8, 55),
      p('boxes', 'Скриньки', '📦', 3, 16, 7, 60),
      p('lamps', 'Лампи', '💡', 5, 27, 6, 65),
      p('clocks', 'Годинники', '🕰️', 8, 64, 3, 85),
    ],
  },
};
export const BIZ_IDS = Object.keys(BIZ_KINDS) as BizKind[];

export const BIZ_PRICES: Record<BizPrice, { label: string; mult: number; buys: number; stars: number }> = {
  low: { label: 'Дешево', mult: 0.8, buys: 0.96, stars: 0.5 },
  normal: { label: 'Звичайно', mult: 1, buys: 0.82, stars: 0 },
  high: { label: 'Дорого', mult: 1.35, buys: 0.52, stars: -0.7 },
};

/** Things sold in all until the level is reached, and what it brings */
export const BIZ_LEVELS = [
  { sold: 0, perk: 'Перші покупці: до двох одразу' },
  { sold: 25, perk: 'До трьох покупців одразу' },
  { sold: 80, perk: 'Усе на 10% дорожче, і це нікого не лякає' },
  { sold: 180, perk: 'Про вас знають: покупців на чверть більше, до чотирьох одразу' },
  { sold: 350, perk: 'Відома марка: усе на 25% дорожче' },
] as const;

export const BIZ_OPENS = 8;
export const BIZ_CLOSES = 20;
export const AUTO_OPENS = 10;
export const ROOM = 24;
export const SHELF_ROOM = 16;
