import type { CropTypeId, MealRecipeId } from '../types/game';

/** Crops, finds, or any fish from the lake */
export type Ingredient = CropTypeId | 'porcini' | 'wild_berries' | 'fish';

export type DishKind = 'breakfast' | 'light' | 'main' | 'festive' | 'sweet';
/** What stands on the table (three/dishes.ts) */
export type DishLook = 'plate' | 'pot' | 'stack' | 'pie' | 'pile' | 'cake';

export interface MealRecipeDef {
  id: MealRecipeId;
  label: string;
  minSkill: number;
  cost: number;
  hungerRestore: number;
  funBonus: number;
  xpReward: number;
  needsStove: boolean;
  dishColor: string;
  /** Second colour: sauce, berries, greens */
  topping?: string;
  servings: number;
  kind: DishKind;
  look: DishLook;
  isBirthdayCake?: boolean;
  /** What may come from the garden, the wood and the lake */
  uses?: Ingredient[];
  /** Came later: nobody's favourite, or the favourites of old saves would change */
  late?: boolean;
}

export const DISH_KINDS: Record<DishKind, { label: string; icon: string }> = {
  breakfast: { label: 'Сніданок…', icon: '🥞' },
  light: { label: 'Легке й супи…', icon: '🥗' },
  main: { label: 'Основне…', icon: '🍲' },
  festive: { label: 'Особливе…', icon: '🍽️' },
  sweet: { label: 'Солодке…', icon: '🍰' },
};

const dish = (
  id: MealRecipeId,
  label: string,
  kind: DishKind,
  minSkill: number,
  cost: number,
  servings: number,
  look: DishLook,
  dishColor: string,
  topping: string,
  more: Partial<MealRecipeDef> = {}
): MealRecipeDef => ({
  id,
  label,
  kind,
  minSkill,
  cost,
  servings,
  look,
  dishColor,
  topping,
  hungerRestore: 60,
  funBonus: 8 + minSkill * 3 + (kind === 'sweet' ? 8 : 0),
  xpReward: 24 + minSkill * 8,
  needsStove: true,
  ...more,
});

/** The first one costs nothing and needs no stove: nobody has to go hungry */
export const MEAL_RECIPES: MealRecipeDef[] = [
  dish('fresh_salad', 'Свіжий грецький салат', 'light', 1, 0, 2, 'plate', '#65a30d', '#ef4444', { needsStove: false, uses: ['tomatoes'] }),
  dish('sandwiches', 'Бутерброди', 'light', 1, 5, 3, 'pile', '#d9a566', '#84cc16', { needsStove: false, uses: ['tomatoes'] }),
  dish('chicken_soup', 'Курячий бульйон', 'light', 2, 10, 4, 'pot', '#eab84a', '#65a30d', { uses: ['potatoes'] }),
  dish('borscht', 'Борщ', 'light', 3, 18, 5, 'pot', '#b91c1c', '#ffffff', { uses: ['beets', 'cabbage', 'potatoes'] }),
  dish('mushroom_soup', 'Грибний крем-суп', 'light', 4, 16, 4, 'pot', '#c8ad86', '#7c5335', { uses: ['porcini', 'potatoes'] }),
  dish('fish_soup', 'Юшка', 'light', 2, 16, 4, 'pot', '#d9c07a', '#65a30d', { uses: ['fish', 'potatoes'], late: true }),

  dish('oatmeal', 'Вівсянка з ягодами', 'breakfast', 1, 4, 2, 'plate', '#ead9b8', '#7c3aed', { uses: ['wild_berries'] }),
  dish('veggie_omelette', 'Омлет із сиром', 'breakfast', 1, 8, 2, 'plate', '#facc15', '#4d7c0f'),
  dish('syrnyky', 'Сирники', 'breakfast', 2, 10, 3, 'pile', '#e8b765', '#ffffff', { uses: ['strawberries'] }),
  dish('pancakes', 'Млинці', 'breakfast', 2, 9, 4, 'stack', '#e3ae62', '#b91c1c', { uses: ['strawberries'] }),
  dish('shakshuka', 'Шакшука', 'breakfast', 3, 12, 2, 'plate', '#d9381e', '#fde047', { uses: ['tomatoes'] }),

  dish('deruny', 'Деруни', 'main', 2, 9, 3, 'pile', '#c98a3a', '#ffffff', { uses: ['potatoes'] }),
  dish('pasta_bolognese', 'Паста болоньєзе', 'main', 2, 14, 3, 'plate', '#ecc878', '#c2261d', { uses: ['tomatoes'] }),
  dish('fried_fish', 'Смажена рибка', 'main', 2, 14, 2, 'plate', '#cf9a4a', '#facc15', { uses: ['fish'], late: true }),
  dish('varenyky', 'Вареники', 'main', 3, 12, 4, 'pile', '#f3e6cc', '#c98a3a', { uses: ['potatoes'] }),
  dish('holubtsi', 'Голубці', 'main', 4, 18, 5, 'pile', '#9db45a', '#e2583e', { uses: ['cabbage', 'tomatoes'] }),
  dish('pizza', 'Домашня піца', 'main', 4, 20, 4, 'pie', '#f0b13c', '#c2261d', { uses: ['tomatoes'] }),
  dish('pilaf', 'Плов', 'main', 5, 22, 6, 'pot', '#e0a33a', '#7c3f16'),

  dish('grilled_salmon', 'Лосось з овочами', 'festive', 5, 28, 3, 'plate', '#fb8a72', '#65a30d', { uses: ['tomatoes'] }),
  dish('lasagna', 'Лазанья', 'festive', 6, 30, 5, 'pie', '#d9772e', '#fde68a', { uses: ['tomatoes'] }),
  dish('chicken_kyiv', 'Котлети по-київськи', 'festive', 7, 34, 3, 'pile', '#cf8a34', '#fde047'),
  dish('beef_steak', 'Стейк із травами', 'festive', 8, 45, 2, 'plate', '#6b3423', '#4d7c0f'),

  dish('cookies', 'Печиво', 'sweet', 2, 8, 6, 'pile', '#cf9a56', '#5b3218'),
  dish('apple_pie', 'Яблучний пиріг', 'sweet', 4, 16, 6, 'pie', '#d99a4a', '#f5d08a'),
  dish('berry_cake', 'Ягідний торт', 'sweet', 6, 35, 6, 'cake', '#f472b6', '#be123c', { uses: ['strawberries'] }),
  dish('honey_cake', 'Медівник', 'sweet', 8, 38, 8, 'cake', '#c98132', '#fff3d6'),

  dish('birthday_cake', 'Святковий торт (День народження)', 'sweet', 1, 25, 6, 'cake', '#fda4af', '#ffffff', { isBirthdayCake: true, hungerRestore: 44, funBonus: 28, xpReward: 42 }),
];

export const recipeOf = (id: MealRecipeId | undefined): MealRecipeDef => MEAL_RECIPES.find((r) => r.id === id) ?? MEAL_RECIPES[0];
