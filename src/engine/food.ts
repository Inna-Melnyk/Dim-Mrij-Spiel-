/** What is eaten: choice of dishes, favourites, food left on the table and in the fridge. */
import { mealTable } from './tables';
import { freshHours } from '../data/quality';
import { CATALOG_MAP } from '../data/catalog';
import { MEAL_RECIPES, recipeOf, type MealRecipeDef } from '../data/recipes';
import type { GameState, HouseLayout, MealRecipeId, PlacedFurniture, ServedMealState, SimAction, SimCharacter } from '../types/game';
import { BASKET, PRODUCE_MAP } from '../data/produce';
import { finishedAction, withMood } from './dailyLife';
import { enqueueSimActions, type SimulationStepResult } from './gameLogic';
import { awayPlace } from './gameTime';
import { getSimAgeGroup } from './lifecycle';
import { without } from './finds';
import { dishCost, foodName, ownFor } from './pantry';
import { findWalkableInteractionSpot } from './pathfinding';

/** Hours food keeps on the table and in the fridge */
export const TABLE_H = 8;
const CAKE_H = 24;
/** `cold`: how many hours this fridge keeps food (data/quality.ts) */
export const FRIDGE_H = 72;
/** Dishes one fridge holds */
export const FRIDGE_DISHES = 6;
/** Nobody hurries to clear a table where people may still sit down */
const TIDY_AFTER_H = 0.8;

const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const first = (s: { name: string }) => s.name.split(' ')[0];
const isFridge = (f: PlacedFurniture) => !!CATALOG_MAP[f.catalogId]?.isFridge;
const minds = (s: SimCharacter) => ['teen', 'young_adult', 'adult', 'elder'].includes(getSimAgeGroup(s));
export const portions = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'порція' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'порції' : 'порцій'}`;

export const isEdible = (m: ServedMealState | undefined): m is ServedMealState => !!m && m.servingsLeft > 0 && !m.spoiled;

// --- Taste ------------------------------------------------------------------------------------------------

/** Everybody has one dish they like best, for life */
export function favoriteDish(s: { id: string }): MealRecipeId {
  let h = 7;
  for (const c of s.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const list = MEAL_RECIPES.filter((r) => !r.isBirthdayCake && !r.late);
  return list[h % list.length].id;
}

/** Why this dish cannot be cooked by this person, or null. Children keep away from the stove */
export function cookLock(s: SimCharacter, r: MealRecipeDef): string | null {
  if (getSimAgeGroup(s) === 'child' && r.needsStove) return 'Рано до плити';
  return s.skills.cooking.level < r.minSkill ? `Кулінарія ${r.minSkill}` : null;
}

/** What somebody cooks of their own accord: fits the hour, not the same as last time, now and then a favourite of the family */
export function pickDish(s: SimCharacter, sims: SimCharacter[], money: number, hour: number, bag?: GameState['bag']): MealRecipeDef {
  const family = new Set(sims.filter((o) => !o.isVisitor && o.knowsDish).map(favoriteDish));
  const own = new Map(MEAL_RECIPES.map((r) => [r.id, ownFor(r, bag, true)]));
  const list = MEAL_RECIPES.filter((r) => {
    const cost = dishCost(r, own.get(r.id)!);
    return !r.isBirthdayCake && !cookLock(s, r) && cost <= money && (cost <= 12 || money > cost * 12);
  });
  const weight = (r: MealRecipeDef) =>
    (r.id === s.lastMeal?.id ? 0.1 : 1) *
    (hour >= 5 && hour < 11 ? (r.kind === 'breakfast' ? 5 : 0.4) : r.kind === 'breakfast' ? 0.3 : 1) *
    (r.kind === 'sweet' ? 0.25 : r.kind === 'festive' ? (hour >= 17 && hour < 22 ? 1 : 0.2) : 1) *
    (family.has(r.id) ? 2 : 1) *
    (own.get(r.id)!.length ? 2 : 1);
  let roll = Math.random() * list.reduce((n, r) => n + weight(r), 0);
  for (const r of list) if ((roll -= weight(r)) <= 0) return r;
  return MEAL_RECIPES[0];
}

// --- Leftovers ---------------------------------------------------------------------------------------------

/** Puts a dish into a fridge; the oldest one makes room */
export function storeMeal(furniture: PlacedFurniture[], meal: ServedMealState): { furniture: PlacedFurniture[]; stored: boolean } {
  const fridge = furniture.find((f) => isFridge(f) && !f.broken) ?? furniture.find(isFridge);
  if (!fridge || !isEdible(meal)) return { furniture, stored: false };
  const kept = [...(fridge.leftovers ?? []), { ...meal, candlesLit: undefined }];
  kept.sort((a, b) => (a.cookedAt ?? 0) - (b.cookedAt ?? 0));
  const next = { ...fridge, leftovers: kept.slice(-FRIDGE_DISHES) };
  return { furniture: furniture.map((f) => (f === fridge ? next : f)), stored: true };
}

export const mealKey = (m: ServedMealState) => `${m.recipeId}@${Math.round((m.cookedAt ?? 0) * 100)}`;

/** Hours until a dish in the fridge goes off */
export const keepsFor = (m: ServedMealState, now: number, cold = FRIDGE_H) => Math.max(0, (m.cookedAt ?? now) + cold - now);
export const keepsLabel = (h: number) => (h >= 24 ? `ще ${Math.floor(h / 24)} дн.` : `ще ${Math.max(1, Math.ceil(h))} год`);

/** Takes a portion out of the fridge, warms it up and sits down to eat */
export function leftoverActions(house: HouseLayout, fridge: PlacedFurniture, meal: ServedMealState, s: SimCharacter): SimAction[] {
  const chainId = `leftover_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const at = findWalkableInteractionSpot(house, fridge, s.x, s.z);
  const table =
    mealTable(house) ??
    house.furniture.find((f) => /^(kitchen_counter|kitchen_island|sofa_|armchair)/.test(f.catalogId));
  const seat = table ? findWalkableInteractionSpot(house, table, s.x, s.z) : at;
  const base = { chainId, elapsedSec: 0, recipeId: meal.recipeId, carryProp: 'plate' as const, carryColor: meal.color, leftover: { ...meal, servingsLeft: 1 } };
  return [
    {
      ...base,
      id: `leftover_take_${chainId}`,
      label: `Розігріти: ${meal.dishName}`,
      furnitureId: fridge.instanceId,
      targetX: at.x,
      targetZ: at.z,
      durationSec: 5,
      needEffects: {},
      animation: 'cook',
    },
    {
      ...base,
      id: `leftover_eat_${chainId}`,
      label: `Поїсти: ${meal.dishName}`,
      furnitureId: (table ?? fridge).instanceId,
      targetX: seat.x,
      targetZ: seat.z,
      durationSec: 12,
      needEffects: { hunger: 60, comfort: 14, fun: Math.round(recipeOf(meal.recipeId).funBonus * 0.6) },
      animation: 'eat',
      hobbyKind: 'eat_meal',
    },
  ];
}

/** Clears the table: good food goes to the fridge, bad food into the bin */
export function clearTableActions(house: HouseLayout, table: PlacedFurniture, s: SimCharacter): SimAction[] {
  const meal = table.servedMeal;
  if (!meal) return [];
  const chainId = `tidymeal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const at = findWalkableInteractionSpot(house, table, s.x, s.z);
  const fridge = isEdible(meal) ? house.furniture.find(isFridge) : undefined;
  const base = { chainId, elapsedSec: 0, needEffects: {}, animation: 'cook' as const };
  const list: SimAction[] = [
    {
      ...base,
      id: `tidymeal_table_${chainId}`,
      label: fridge ? `Сховати в холодильник: ${meal.dishName}` : 'Викинути їжу',
      furnitureId: table.instanceId,
      targetX: at.x,
      targetZ: at.z,
      durationSec: 3,
    },
  ];
  if (fridge) {
    const to = findWalkableInteractionSpot(house, fridge, at.x, at.z);
    list.push({ ...base, id: `tidymeal_fridge_${chainId}`, label: 'Поставити в холодильник', furnitureId: fridge.instanceId, targetX: to.x, targetZ: to.z, durationSec: 2, carryProp: 'plate', carryColor: meal.color });
  }
  return list;
}

/** A plate from what stands on the table */
export function eatServedAction(house: HouseLayout, table: PlacedFurniture, s: SimCharacter, auto = false): SimAction {
  const meal = table.servedMeal!;
  const spot = findWalkableInteractionSpot(house, table, s.x, s.z);
  return {
    id: `${auto ? 'auto_eat' : 'eat_served'}_${Date.now()}`,
    label: meal.isBirthdayCake ? 'З’їсти шматочок торта' : `Поїсти: ${meal.dishName}`,
    furnitureId: table.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: 5.5,
    elapsedSec: 0,
    needEffects: { hunger: meal.hungerRestore, comfort: 14, fun: Math.round(recipeOf(meal.recipeId).funBonus * 0.8) },
    animation: 'eat',
    hobbyKind: 'eat_meal',
    recipeId: meal.recipeId,
    carryProp: 'plate',
    carryColor: meal.color,
  };
}

const eatsAt = (s: SimCharacter, tableId: string) => [s.currentAction, ...(s.actionQueue ?? [])].some((a) => a?.hobbyKind === 'eat_meal' && !a.leftover && a.furnitureId === tableId);
/** Plates nobody has claimed yet */
export const freePlates = (table: PlacedFurniture, sims: SimCharacter[], but?: string) =>
  (isEdible(table.servedMeal) ? table.servedMeal.servingsLeft : 0) - sims.filter((s) => s.id !== but && eatsAt(s, table.instanceId)).length;

/** Who would come when called to the table */
export function hungryOnes(state: GameState, table: PlacedFurniture): SimCharacter[] {
  return state.sims
    .filter(
      (s) =>
        !awayPlace(s) &&
        !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s)) &&
        !s.isDoctor &&
        !s.isNanny &&
        !s.isBurglar &&
        !s.customer &&
        s.needs.hunger < 85 &&
        s.currentAction?.animation !== 'sleep' &&
        !eatsAt(s, table.instanceId)
    )
    .sort((a, b) => a.needs.hunger - b.needs.hunger)
    .slice(0, Math.max(0, freePlates(table, state.sims)));
}

/** The leftovers that should go first */
export function oldestLeftover(house: HouseLayout): { fridge: PlacedFurniture; meal: ServedMealState } | null {
  let best: { fridge: PlacedFurniture; meal: ServedMealState } | null = null;
  for (const fridge of house.furniture)
    for (const meal of fridge.leftovers ?? [])
      if (isEdible(meal) && (!best || (meal.cookedAt ?? 0) < (best.meal.cookedAt ?? 0))) best = { fridge, meal };
  return best;
}

// --- Minute by minute ----------------------------------------------------------------------------------------

export function foodStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  if (res.state.visitingFriendId || res.state.venue) return res;
  let state = res.state;
  const { events } = res;
  const now = nowOf(state);
  const minutes = Math.floor(now * 60) - Math.floor(nowOf(prev) * 60);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  let { sims, house, bag, money } = state;
  const put = (s: SimCharacter) => (sims = sims.map((o) => (o.id === s.id ? s : o)));
  const change = (id: string, patch: Partial<PlacedFurniture>) =>
    (house = { ...house, furniture: house.furniture.map((f) => (f.instanceId === id ? { ...f, ...patch } : f)) });

  for (const s0 of state.sims) {
    const done = finishedAction(before.get(s0.id), s0, dt);
    if (!done) continue;
    let s = sims.find((o) => o.id === s0.id)!;
    const f = house.furniture.find((o) => o.instanceId === done.furnitureId);

    if (done.id.startsWith('leftover_take_') && done.leftover) {
      const key = mealKey(done.leftover);
      const meal = f?.leftovers?.find((m) => mealKey(m) === key);
      if (f && meal) {
        const left = meal.servingsLeft - 1;
        change(f.instanceId, { leftovers: f.leftovers!.flatMap((m) => (m !== meal ? [m] : left > 0 ? [{ ...m, servingsLeft: left }] : [])) });
      } else {
        // Somebody was quicker
        const mine = (a?: SimAction | null) => a?.chainId === done.chainId;
        s = { ...s, carryingProp: null, currentAction: mine(s.currentAction) ? null : s.currentAction, actionQueue: s.actionQueue?.filter((a) => !mine(a)), ...(mine(s.currentAction) ? { path: [], targetX: s.x, targetZ: s.z } : {}) };
        put(s);
      }
    } else if (done.hobbyKind === 'harvest_garden' && done.keepCrop) {
      const crop = prev.house.furniture.find((o) => o.instanceId === done.furnitureId)?.gardenState;
      const def = crop && PRODUCE_MAP[crop.crop];
      if (!def || crop.progress < 100) continue;
      bag = { ...bag, [def.id]: (bag?.[def.id] ?? 0) + BASKET };
      events.push({ title: `${def.icon} ${def.name}: +${BASKET}`, subtitle: 'Свій урожай у сумці: страви з ним дешевші й смачніші', kind: 'reward' });
    } else if (done.hobbyKind === 'cook_fridge' && done.own?.length && done.recipeId) {
      // Somebody else may have used it up in the meantime: then it has to be bought after all
      const recipe = recipeOf(done.recipeId);
      const own = done.own.filter((i) => (bag?.[i] ?? 0) > 0);
      for (const i of own) bag = without(bag, i);
      if (own.length < done.own.length) {
        money = Math.max(0, money - dishCost(recipe, own) + dishCost(recipe, done.own));
        const fix = (a: SimAction) => (a.chainId === done.chainId ? { ...a, own } : a);
        put({ ...s, currentAction: s.currentAction && fix(s.currentAction), actionQueue: s.actionQueue?.map(fix) });
      }
    } else if (done.hobbyKind === 'serve_meal' && done.own?.length && f?.servedMeal) {
      const { servedMeal } = f;
      change(f.instanceId, {
        servedMeal: {
          ...servedMeal,
          own: done.own,
          quality: servedMeal.quality === 'home' ? 'tasty' : 'chef',
          hungerRestore: Math.min(100, servedMeal.hungerRestore + 8),
        },
      });
      events.push({ title: `${servedMeal.dishName}: зі свого!`, subtitle: `${done.own.map(foodName).join(', ')} — смачніше за куплене`, kind: 'success' });
    } else if (done.id.startsWith('tidymeal_table_') && f?.servedMeal) {
      const { servedMeal } = f;
      change(f.instanceId, { servedMeal: undefined });
      const kept = storeMeal(house.furniture, servedMeal);
      if (kept.stored) house = { ...house, furniture: kept.furniture };
    } else if (done.hobbyKind === 'eat_meal' && !s.isVisitor) {
      const meal = done.leftover ?? prev.house.furniture.find((o) => o.instanceId === done.furnitureId)?.servedMeal;
      const id = done.recipeId ?? meal?.recipeId;
      if (!id) continue;
      const recipe = recipeOf(id);
      const again = s.lastMeal?.id === id ? s.lastMeal.times + 1 : 1;
      s = { ...s, lastMeal: { id, times: again } };
      if (favoriteDish(s) === id) {
        if (!s.knowsDish) events.push({ title: `${first(s)}: улюблена страва!`, subtitle: `${recipe.label} — тепер ви це знаєте`, kind: 'reward' });
        s = withMood({ ...s, knowsDish: true, needs: { ...s.needs, fun: Math.min(100, s.needs.fun + 15) } }, 'happy', 'Улюблена страва', now, 8);
      } else if (again < 3)
        s = withMood(s, 'happy', meal?.own?.length ? 'Страва зі свого врожаю' : meal?.quality === 'chef' ? 'Обід, як у ресторані' : done.leftover ? 'Ситий обід' : 'Смачний домашній обід', now, meal?.own?.length ? 8 : meal?.quality === 'chef' ? 7 : meal?.quality === 'tasty' ? 5 : 3);
      put(s);
    }
  }

  if (minutes > 0) {
    // --- Food goes off: on the table soon, in the fridge after three days, sooner without power ---
    const warm = (f: PlacedFurniture) => f.broken || !!state.bills?.powerOff;
    const gone: string[] = [];
    let changed = false;
    const furniture = house.furniture.map((f) => {
      let next = f;
      const m = f.servedMeal;
      if (m && m.cookedAt === undefined) next = { ...next, servedMeal: { ...m, cookedAt: now } };
      else if (m && !m.spoiled && !m.candlesLit && now - m.cookedAt! > (m.isBirthdayCake ? CAKE_H : TABLE_H)) {
        next = { ...next, servedMeal: { ...m, spoiled: true } };
        events.push({ title: `Зіпсувалося: ${m.dishName}`, subtitle: 'Залишки краще ховати в холодильник', kind: 'warning' });
      }
      if (f.leftovers?.length) {
        let list = f.leftovers;
        if (warm(f)) list = list.map((o) => ({ ...o, cookedAt: (o.cookedAt ?? now) - (minutes / 60) * 5 }));
        const good = list.filter((o) => keepsFor(o, now, freshHours(f)) > 0);
        list.forEach((o) => !good.includes(o) && gone.push(o.dishName));
        if (warm(f) || good.length !== list.length) next = { ...next, leftovers: good };
      }
      if (next !== f) changed = true;
      return next;
    });
    if (changed) house = { ...house, furniture };
    if (gone.length) events.push({ title: 'Залишки зіпсувалися', subtitle: `Викинуто: ${gone.join(', ')}`, kind: 'info' });

    // --- Somebody clears the table without being told ---
    const table = house.furniture.find((f) => {
      const m = f.servedMeal;
      if (!m || m.candlesLit || m.cookedAt === undefined || sims.some((s) => eatsAt(s, f.instanceId))) return false;
      return m.spoiled || (now - m.cookedAt > TIDY_AFTER_H && house.furniture.some(isFridge));
    });
    if (table && !sims.some((s) => [s.currentAction, ...(s.actionQueue ?? [])].some((a) => a?.id.startsWith('tidymeal_')))) {
      const free = sims.filter((s) => !s.isVisitor && minds(s) && !s.currentAction && !s.actionQueue?.length && !s.path?.length && !awayPlace(s) && s.needs.energy > 15 && s.needs.bladder > 20);
      const who = free[Math.floor(Math.random() * free.length)];
      if (who && Math.random() < 0.15) put(enqueueSimActions(who, clearTableActions(house, table, who).map((a) => ({ ...a, auto: true })), house, sims));
    }
  }

  if (sims !== state.sims || house !== state.house || bag !== state.bag || money !== state.money) state = { ...state, sims, house, bag, money };
  return state === res.state ? res : { ...res, state };
}
