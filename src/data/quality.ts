import type { FurnitureCatalogItem, PlacedFurniture, SimAction, SimNeeds } from '../types/game';
import { CATALOG_MAP } from './catalog';
import { VARIANTS } from './variants';

/**
 * How good a thing is at what it is for, 1..10. Five is ordinary: a bed with 10 gives the same rest in
 * two thirds of the night, one with 3 needs a long morning.
 */
export type RatingId = 'sleep' | 'comfort' | 'fun' | 'hygiene' | 'toilet' | 'cook' | 'fresh' | 'hunger' | 'energy' | 'social' | 'skill' | 'decor';
export type Ratings = Partial<Record<RatingId, number>>;

export const RATING_META: Record<RatingId, { label: string; icon: string; hint: string }> = {
  sleep: { label: 'Сон', icon: '🌙', hint: 'Швидше висипаються' },
  comfort: { label: 'Комфорт', icon: '🛋️', hint: 'Швидше відпочивають' },
  fun: { label: 'Розваги', icon: '🎉', hint: 'Швидше веселішають' },
  hygiene: { label: 'Гігієна', icon: '🫧', hint: 'Швидше стають чистими' },
  toilet: { label: 'Зручність', icon: '🚽', hint: 'Справи робляться швидше' },
  cook: { label: 'Готування', icon: '🍳', hint: 'Готується швидше, рідше горить' },
  fresh: { label: 'Свіжість', icon: '❄️', hint: 'Залишки довше не псуються' },
  hunger: { label: 'Ситість', icon: '🍽️', hint: 'Швидше наїдаються' },
  energy: { label: 'Бадьорість', icon: '⚡', hint: 'Більше сил' },
  social: { label: 'Спілкування', icon: '💬', hint: 'Приємніше разом' },
  skill: { label: 'Навичка', icon: '🎓', hint: 'Швидше вчаться' },
  decor: { label: 'Затишок', icon: '✨', hint: 'Поруч приємніше відпочивати' },
};

/** Ratings of the furniture in the catalog; variants bring their own (data/variants.ts) */
export const RATINGS: Record<string, Ratings> = {
  // Beds
  bed_single: { sleep: 4, comfort: 4 },
  bed_double: { sleep: 6, comfort: 6 },
  bed_queen: { sleep: 8, comfort: 8 },
  bed_child: { sleep: 6, comfort: 5 },
  baby_crib: { sleep: 5, comfort: 5 },
  baby_bassinet: { sleep: 5, comfort: 5 },
  // Seats
  sofa_modern: { comfort: 5, sleep: 3 },
  sofa_lshape: { comfort: 8, sleep: 5 },
  loveseat: { comfort: 4, sleep: 2 },
  armchair_fjord: { comfort: 5 },
  armchair_classic: { comfort: 4 },
  pouf_round: { comfort: 2 },
  dining_chair: { comfort: 3 },
  bar_stool: { comfort: 2 },
  outdoor_bench: { comfort: 4 },
  sun_lounger: { comfort: 7, fun: 4 },
  garden_swing: { comfort: 6, fun: 5 },
  camp_log: { comfort: 2 },
  beach_towel: { comfort: 3, fun: 3 },
  // Tables
  dining_table: { comfort: 5, social: 5 },
  dining_table_long: { comfort: 5, social: 6 },
  cafe_table: { comfort: 4, social: 4 },
  cafe_set: { comfort: 4, social: 5 },
  table_round: { comfort: 5, social: 6 },
  table_round_big: { comfort: 6, social: 9 },
  table_square: { comfort: 4, social: 5 },
  table_rect: { comfort: 5, social: 6 },
  table_rect_long: { comfort: 6, social: 8 },
  table_marble: { comfort: 8, social: 8, decor: 4 },
  table_glass: { comfort: 6, social: 6, decor: 3 },
  picnic_table: { comfort: 3, social: 5 },
  patio_table: { comfort: 6, social: 6 },
  // Kitchen
  kitchen_stove: { cook: 6 },
  bbq_grill: { cook: 5, fun: 5 },
  microwave_cabinet: { hunger: 4 },
  fridge_smart: { fresh: 6, hunger: 5 },
  coffee_bar: { energy: 6, fun: 4 },
  kitchen_sink: { hygiene: 3 },
  kitchen_dishwasher: { comfort: 6 },
  kitchen_island: { cook: 6 },
  fruit_bowl: { hunger: 3, decor: 2 },
  // Bathroom
  bathtub_spa: { hygiene: 7, comfort: 8 },
  shower_cabin: { hygiene: 6 },
  vanity_sink: { hygiene: 4 },
  double_sink: { hygiene: 6 },
  bath_mirror: { hygiene: 4, decor: 2 },
  towel_rack: { hygiene: 3, decor: 1 },
  toilet_classic: { toilet: 4 },
  toilet_modern: { toilet: 7 },
  toddler_potty: { toilet: 4 },
  // Fun
  tv_console: { fun: 6 },
  tv_wall: { fun: 8, decor: 2 },
  music_speaker: { fun: 6 },
  desk_computer: { fun: 6, skill: 6 },
  wardrobe_oak: { comfort: 4 },
  kids_wardrobe: { comfort: 4 },
  kitchen_counter: { cook: 4 },
  garden_planter: { skill: 5 },
  pet_bed: { comfort: 5 },
  cat_tree: { fun: 6 },
  desk_simple: { skill: 4 },
  school_desk: { skill: 5 },
  bookshelf_tall: { fun: 5, skill: 6 },
  wall_shelf_books: { fun: 4, skill: 4, decor: 2 },
  office_shelf: { skill: 5, decor: 3 },
  globe_stand: { skill: 4, decor: 3 },
  easel_art: { skill: 5, fun: 5 },
  guitar_stand: { skill: 5, fun: 6 },
  piano_grand: { skill: 8, fun: 7, decor: 3 },
  drum_kit: { skill: 6, fun: 8 },
  chess_table: { skill: 6, fun: 5 },
  yoga_mat: { skill: 4, comfort: 4 },
  dumbbell_rack: { skill: 5 },
  treadmill_pro: { skill: 8 },
  toy_box: { fun: 5 },
  doll_house: { fun: 7, decor: 3 },
  toy_animals: { decor: 3 },
  toy_rainbow: { decor: 3 },
  toy_castle: { decor: 2 },
  toy_dolls: { decor: 4 },
  toy_cart: { decor: 2 },
  books_kids: { decor: 2 },
  desk_double: { skill: 6, decor: 2 },
  desk_open: { skill: 4, decor: 2 },
  desk_wide: { skill: 6, decor: 3 },
  decor_computer: { fun: 6, skill: 6 },
  desk_corner: { skill: 7, decor: 3 },
  rocking_horse: { fun: 6 },
  kids_play_table: { fun: 6, skill: 5 },
  toddler_blocks: { fun: 5, skill: 5 },
  play_swing: { fun: 6 },
  kids_slide: { fun: 8 },
  sandbox: { fun: 5 },
  pool_board: { fun: 7 },
  pool_slide: { fun: 9 },
  pool_ring: { fun: 5 },
  pool_mattress: { fun: 4, comfort: 6 },
  pool_ball: { fun: 5 },
  // Warmth and looks
  living_fireplace: { comfort: 6, decor: 4 },
  fireplace_hygge: { comfort: 7, decor: 5 },
  camp_fire: { comfort: 4, fun: 5 },
  vase_flowers: { decor: 3 },
  teddy_bear: { decor: 2, comfort: 3 },
  decor_candles: { decor: 3 },
  decor_frame: { decor: 2 },
  decor_clock: { decor: 3 },
  decor_books: { fun: 2, decor: 2 },
  decor_cactus: { decor: 1 },
  decor_ivy: { decor: 3 },
  decor_cat: { decor: 4 },
  decor_jewels: { decor: 5 },
  decor_radio: { fun: 4, decor: 3 },
  decor_tea: { comfort: 3, decor: 3 },
  decor_fish: { fun: 3, decor: 6 },
  decor_ship: { decor: 7 },
  art_stand: { decor: 5, fun: 3 },
  rug_woven: { skill: 5, comfort: 4 },
  rug_cozy: { decor: 3, comfort: 3 },
  rug_ethno: { decor: 7, comfort: 4 },
  rug_runner: { decor: 4, comfort: 3 },
  console_ethno: { decor: 5 },
  basket_wicker: { decor: 2 },
  cushions_ethno: { decor: 3, comfort: 3 },
  plant_hang_ivy: { decor: 4 },
  plant_hang_white: { decor: 4 },
  trunk_iron: { decor: 4 },
  sideboard_carved: { decor: 7 },
  fireplace_round: { comfort: 8, decor: 6 },
  kitchen_corner: { cook: 5, decor: 3 },
  counter_corner: { decor: 2 },
  kitchen_sink_corner: { hygiene: 6, decor: 4 },
  cab_corner: { decor: 3 },
  cab_corner_glass: { decor: 5 },
  cab_end: { decor: 2 },
  cab_arch: { decor: 3 },
  rug_waves: { decor: 8, comfort: 4 },
  rug_throw: { decor: 4, comfort: 2 },
  cushions_stitch: { decor: 4 },
  cushions_tassel: { decor: 3 },
  hang_pavuk: { decor: 5 },
  wall_clock_folk: { decor: 5 },
  wall_cutouts: { decor: 5 },
  wall_prints: { decor: 5 },
  wall_landscape: { decor: 8 },
  wall_rushnyk: { decor: 6 },
  decor_triitsia: { decor: 4 },
  decor_easter: { decor: 5 },
  decor_willow: { decor: 4 },
  cab_doors: { decor: 2 },
  cab_open: { decor: 3 },
  cab_jugs: { decor: 4 },
  cab_glass: { decor: 4 },
  sconce_brass: { decor: 3 },
  wall_kilim: { decor: 7 },
  wall_kilim_small: { decor: 4 },
  wall_kilim_tri: { decor: 5 },
  wall_mirror_sun: { decor: 6 },
  wall_mirror_arch: { decor: 6 },
  wall_clock_clay: { decor: 4 },
  wall_plates: { decor: 5 },
  wall_wreath: { decor: 4 },
  wall_wreath_small: { decor: 3 },
  wall_wheat: { decor: 3 },
  shelf_wall_vases: { decor: 5 },
  shelf_wall_candles: { decor: 4 },
  shelf_wall_books: { decor: 5 },
  curtain_linen: { decor: 4 },
  decor_jug_tall: { decor: 4 },
  decor_jug_small: { decor: 2 },
  decor_pot_wide: { decor: 3 },
  decor_bowl_clay: { decor: 2 },
  decor_bowls: { decor: 2 },
  decor_boards: { decor: 2 },
  decor_spoons: { decor: 3 },
  decor_pot_lid: { decor: 2 },
  decor_pot_white: { decor: 3 },
  decor_cup: { decor: 1 },
  decor_mugs: { decor: 2 },
  decor_fruit_basket: { decor: 3 },
  decor_blender: { decor: 1 },
  decor_kettle: { decor: 2 },
  decor_espresso: { decor: 3 },
  decor_toaster: { decor: 1 },
  decor_microwave: { decor: 1 },
  decor_laptop: { fun: 5, skill: 5, decor: 2 },
  decor_wheat: { decor: 4 },
  decor_geranium: { decor: 3 },
  decor_trailing: { decor: 3 },
  decor_sansevieria: { decor: 3 },
  decor_vases_clay: { decor: 3 },
  decor_sheaf: { decor: 3 },
  decor_candle_clay: { decor: 4 },
  plant_monstera: { decor: 4 },
  festive_tree: { decor: 7, fun: 4 },
  golden_trophy: { decor: 8 },
  garden_pot_herb: { decor: 2 },
  coffee_table: { decor: 2 },
  side_table: { decor: 1 },
  nightstand_simple: { decor: 1 },
  nightstand_lamp: { decor: 2 },
  dresser_vanity: { comfort: 4, decor: 3 },
  mirror_floor: { decor: 2 },
  floor_lamp: { decor: 2 },
  floor_lamp_arc: { decor: 4 },
  floor_lamp_tripod: { decor: 3 },
  lamp_globe: { decor: 2 },
  table_lamp: { decor: 1 },
  lamp_mushroom: { decor: 2 },
  ceiling_flush: { decor: 1 },
  ceiling_pendant: { decor: 2 },
  ceiling_globes: { decor: 4 },
  ceiling_chandelier: { decor: 6 },
  garden_fountain: { decor: 8, fun: 4 },
  garden_arch: { decor: 6 },
  flower_bed: { decor: 3 },
  garden_gnome: { decor: 2 },
  birdhouse: { decor: 2, fun: 3 },
  garden_tree: { decor: 4 },
  garden_hedge: { decor: 2 },
  find_case: { decor: 5 },
};

for (const x of VARIANTS) RATINGS[x.id] = x.ratings;

const EMPTY: Ratings = {};
export const ratingsOf = (f?: Pick<PlacedFurniture, 'catalogId' | 'variant'>): Ratings => (f && (RATINGS[f.variant ?? f.catalogId] ?? RATINGS[f.catalogId])) || EMPTY;

/** 3 → ×0.86, 5 → ×1, 8 → ×1.21, 10 → ×1.35 */
export const speedOf = (rating?: number): number => (rating ? 0.65 + 0.07 * rating : 1);

/** Which rating speeds up which need */
const FOR_NEED: Partial<Record<keyof SimNeeds, RatingId>> = {
  comfort: 'comfort',
  fun: 'fun',
  hygiene: 'hygiene',
  social: 'social',
  hunger: 'hunger',
  energy: 'energy',
};

/** How much faster this need fills up on these things (the TV and the sofa in front of it) */
export function needPace(need: keyof SimNeeds, action: SimAction, things: PlacedFurniture[]): number {
  // A bed's rest is counted when the night is planned (engine/gameTime.ts), a cooked meal feeds by its recipe
  if ((need === 'energy' && action.animation === 'sleep') || (need === 'hunger' && action.hobbyKind)) return 1;
  const id = FOR_NEED[need];
  if (!id) return 1;
  let best: number | undefined;
  for (const f of things) {
    const r = ratingsOf(f)[id];
    if (r && (best === undefined || r > best)) best = r;
  }
  return speedOf(best);
}

/** A good stove or toilet simply takes less time */
export function workPace(action: SimAction, f?: PlacedFurniture): number {
  if (!f) return 1;
  if (action.hobbyKind === 'cook_stove') return speedOf(ratingsOf(f).cook);
  if ((action.needEffects.bladder ?? 0) > 0) return speedOf(ratingsOf(f).toilet);
  return 1;
}

/** Hours the leftovers keep: 72 in an ordinary good fridge, five days in the best */
export const freshHours = (f?: Pick<PlacedFurniture, 'catalogId' | 'variant'>): number => 12 * (ratingsOf(f).fresh ?? 6);

const NEAR = 4;
const MOST = 25;
/** Pretty things around make resting nicer, up to a quarter */
export function cosyAround(at: { x: number; z: number }, furniture: PlacedFurniture[]): number {
  let sum = 0;
  for (const f of furniture) {
    const d = ratingsOf(f).decor;
    if (d && Math.abs(f.gridX + 0.5 - at.x) <= NEAR && Math.abs(f.gridZ + 0.5 - at.z) <= NEAR) sum += d;
    if (sum >= MOST) return 1.25;
  }
  return 1 + sum / 100;
}

/** What the shop card says about it, the best side first */
export function ratingList(item: FurnitureCatalogItem): Array<{ id: RatingId; value: number; label: string; icon: string; hint: string }> {
  const r = RATINGS[item.id] ?? EMPTY;
  return (Object.keys(r) as RatingId[]).map((id) => ({ id, value: r[id]!, ...RATING_META[id] }));
}

/** Good things are chosen more often */
export function pickBetter<T extends { pf: PlacedFurniture }>(list: T[], id: RatingId | undefined): T {
  const weight = (e: T) => ((id && ratingsOf(e.pf)[id]) || 4) ** 2;
  let left = Math.random() * list.reduce((s, e) => s + weight(e), 0);
  return list.find((e) => (left -= weight(e)) <= 0) ?? list[list.length - 1];
}
export const ratingForNeed = (need: string): RatingId | undefined =>
  need === 'energy' ? 'sleep' : need === 'bladder' ? 'toilet' : FOR_NEED[need as keyof SimNeeds];

/** Things in the catalog that nobody rated (checked by tests) */
export const unrated = () => Object.keys(CATALOG_MAP).filter((id) => !RATINGS[id]);
