/** Food of one's own: the harvest and the catch in the family's bag, and what they do for a dish */
import { FIND_MAP, FINDS } from '../data/finds';
import { BASKET, PRODUCE, PRODUCE_MAP } from '../data/produce';
import type { Ingredient, MealRecipeDef } from '../data/recipes';
import type { CropTypeId, GameState } from '../types/game';
import { calculateCropDetails } from './gameLogic';
import { holidayOn } from './seasons';

type Bag = GameState['bag'];

export const foodName = (id: string) => PRODUCE_MAP[id]?.name ?? FIND_MAP[id]?.name ?? id;
/** Share of the price that a dish saves when everything in it is one's own */
const SAVES = 0.75;

const fishIn = (bag: Bag, least: number) =>
  FINDS.filter((d) => d.set === 'fish' && (bag?.[d.id] ?? 0) >= least).sort((a, b) => a.value - b.value)[0]?.id;

/** What of a dish is in the bag. Nobody takes the last fish or mushroom of a collection without being told */
export function ownFor(r: MealRecipeDef, bag: Bag, auto = false): string[] {
  const has = (i: Ingredient) => {
    const least = auto && !PRODUCE_MAP[i] ? 2 : 1;
    return i === 'fish' ? fishIn(bag, least) : (bag?.[i] ?? 0) >= least ? i : undefined;
  };
  return (r.uses ?? []).flatMap((i) => has(i) ?? []);
}

export const dishCost = (r: MealRecipeDef, own: string[]) =>
  r.uses?.length ? Math.round(r.cost * (1 - (SAVES * Math.min(own.length, r.uses.length)) / r.uses.length)) : r.cost;

export const produceIn = (g: GameState) => PRODUCE.filter((p) => (g.bag?.[p.id] ?? 0) > 0);

/** A piece brings its share of the bed's price: the better the gardener of the family, the more */
export function cropPrice(g: GameState, crop: CropTypeId): number {
  const level = Math.max(1, ...g.sims.filter((s) => !s.isVisitor).map((s) => s.skills.gardening.level));
  return Math.round((calculateCropDetails(crop, level).value / BASKET) * (holidayOn(g.day)?.id === 'harvest' ? 2 : 1));
}

export function sellCrop(g: GameState, crop: CropTypeId): GameState {
  const n = g.bag?.[crop] ?? 0;
  if (!n) return g;
  const sum = n * cropPrice(g, crop);
  const { [crop]: _sold, ...bag } = g.bag!;
  return { ...g, bag, money: g.money + sum, stats: { ...g.stats, moneyEarned: g.stats.moneyEarned + sum } };
}
