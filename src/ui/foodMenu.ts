/** Menu entries around food: what to cook, what stands on the table, what is left in the fridge */
import { freshHours } from '../data/quality';
import { DISH_KINDS, MEAL_RECIPES, type DishKind, type MealRecipeDef } from '../data/recipes';
import { cookLock, favoriteDish, hungryOnes, isEdible, keepsFor, keepsLabel, mealKey, portions } from '../engine/food';
import { dishCost, foodName, ownFor } from '../engine/pantry';
import { getMealQualityLabel } from '../engine/gameLogic';
import { MEAL_TOTAL_MINUTES } from '../engine/gameTime';
import type { GameState, PlacedFurniture, ServedMealState, SimCharacter } from '../types/game';
import type { PieNode } from './hud/PieMenu';

export function cookNode(state: GameState, active: SimCharacter, onCook: (r: MealRecipeDef) => void): PieNode {
  const fans = state.sims.filter((s) => !s.isVisitor && s.knowsDish);
  const entry = (r: MealRecipeDef): PieNode => {
    const own = ownFor(r, state.bag);
    const cost = dishCost(r, own);
    const who = fans.filter((s) => favoriteDish(s) === r.id).map((s) => s.name.split(' ')[0]);
    return {
      id: r.id,
      label: r.isBirthdayCake ? 'Святковий торт' : r.label,
      icon: r.isBirthdayCake ? '🎂' : who.length ? '❤️' : own.length ? '🧺' : undefined,
      hint: `${cost ? `§${cost} · ` : ''}${portions(r.servings)}`,
      title: r.isBirthdayCake
        ? 'Спекти й поставити на стіл · задути свічки на день народження'
        : `${MEAL_TOTAL_MINUTES} хв${who.length ? ` · улюблена страва: ${who.join(', ')}` : ''}${own.length ? ` · своє: ${own.map(foodName).join(', ')}` : ''}`,
      locked: cookLock(active, r) ?? (state.money < cost ? 'Бракує грошей' : undefined),
      onSelect: () => onCook(r),
    };
  };
  const cake = MEAL_RECIPES.find((r) => r.isBirthdayCake)!;
  return {
    id: 'cook',
    label: 'Приготувати…',
    icon: '🍳',
    children: [
      ...(Object.keys(DISH_KINDS) as DishKind[]).map((k) => ({
        id: `kind_${k}`,
        ...DISH_KINDS[k],
        children: MEAL_RECIPES.filter((r) => r.kind === k && !r.isBirthdayCake).map(entry),
      })),
      entry(cake),
    ],
  };
}

export function leftoversNode(state: GameState, fridge: PlacedFurniture, onEat: (m: ServedMealState) => void): PieNode | null {
  const now = state.day * 24 + state.timeOfDay;
  const list = (fridge.leftovers ?? []).filter(isEdible);
  if (!list.length) return null;
  return {
    id: 'leftovers',
    label: 'Залишки…',
    icon: '🥡',
    hint: portions(list.reduce((n, m) => n + m.servingsLeft, 0)),
    children: list.map((m) => ({
      id: mealKey(m),
      label: m.dishName,
      hint: `${portions(m.servingsLeft)} · ${keepsLabel(keepsFor(m, now, freshHours(fridge)))}`,
      title: `Якість: ${getMealQualityLabel(m.quality)} · розігріти й поїсти`,
      onSelect: () => onEat(m),
    })),
  };
}

export function servedNodes(
  state: GameState,
  table: PlacedFurniture,
  on: { eat: () => void; call: (who: SimCharacter[]) => void; clear: () => void }
): PieNode[] {
  const meal = table.servedMeal!;
  const hasFridge = state.house.furniture.some((f) => f.catalogId.startsWith('fridge'));
  const clear: PieNode = isEdible(meal) && hasFridge
    ? { id: 'clear_served', label: 'У холодильник', icon: '🥡', title: 'Там їжа зберігається три дні', onSelect: on.clear }
    : { id: 'clear_served', label: 'Викинути', icon: '🗑️', tone: 'danger', onSelect: on.clear };
  if (meal.spoiled) return [clear];
  const guests = hungryOnes(state, table);
  return [
    {
      id: 'eat_served',
      label: meal.isBirthdayCake ? 'Шматочок торта' : `Поїсти: ${meal.dishName}`,
      hint: portions(meal.servingsLeft),
      icon: meal.isBirthdayCake ? '🍰' : '🍽️',
      title: `Якість: ${getMealQualityLabel(meal.quality)}`,
      onSelect: on.eat,
    },
    {
      id: 'call_all',
      title: 'Покликати всіх голодних',
      label: 'До столу!',
      icon: '🔔',
      hint: guests.length ? `${guests.length}` : undefined,
      locked: guests.length ? undefined : 'Ніхто не голодний',
      onSelect: () => on.call(guests),
    },
    clear,
  ];
}
