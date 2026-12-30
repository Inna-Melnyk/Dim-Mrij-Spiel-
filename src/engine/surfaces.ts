/**
 * Small decor that stands on furniture: a vase on the nightstand, candles on the mantelpiece. Such a piece
 * keeps its place in the frame of what carries it (`on`), so it travels and turns with it, takes no cell of the
 * floor, and is sold together with it.
 */
import { EXTENT } from '../data/extents';
import { stepsOver } from './byStairs';
import type { HouseLayout, PlacedFurniture } from '../types/game';

/** Small enough for a table; half its width */
const SMALL: Record<string, number> = {
  vase_flowers: 0.12,
  table_lamp: 0.17,
  lamp_mushroom: 0.17,
  lamp_linen: 0.17,
  lamp_pleated: 0.17,
  fruit_bowl: 0.16,
  teddy_bear: 0.14,
  decor_candles: 0.13,
  decor_frame: 0.11,
  decor_clock: 0.12,
  decor_books: 0.13,
  decor_cactus: 0.09,
  decor_ivy: 0.14,
  decor_cat: 0.09,
  decor_jewels: 0.12,
  decor_radio: 0.16,
  decor_tea: 0.17,
  decor_fish: 0.14,
  decor_ship: 0.16,
  decor_jug_tall: 0.13,
  decor_jug_small: 0.1,
  decor_pot_wide: 0.14,
  decor_bowl_clay: 0.16,
  decor_bowls: 0.12,
  decor_boards: 0.12,
  decor_spoons: 0.12,
  decor_pot_lid: 0.11,
  decor_pot_white: 0.11,
  decor_cup: 0.07,
  decor_mugs: 0.12,
  decor_fruit_basket: 0.16,
  decor_blender: 0.1,
  decor_kettle: 0.13,
  decor_espresso: 0.15,
  decor_toaster: 0.15,
  decor_microwave: 0.2,
  decor_laptop: 0.18,
  decor_computer: 0.24,
  computer_candy: 0.24,
  computer_player: 0.24,
  decor_wheat: 0.13,
  decor_geranium: 0.13,
  decor_trailing: 0.14,
  decor_sansevieria: 0.1,
  decor_vases_clay: 0.12,
  decor_sheaf: 0.13,
  decor_candle_clay: 0.13,
  decor_triitsia: 0.13,
  decor_easter: 0.14,
  decor_willow: 0.13,
  toy_animals: 0.14,
  toy_rainbow: 0.14,
  toy_castle: 0.14,
  toy_dolls: 0.13,
  toy_cart: 0.11,
  books_kids: 0.14,
};
/** Cushions lie on what is soft, and on the floor; half the width of a set on a sofa */
const CUSHIONS: Record<string, number> = { cushions_ethno: 0.27, cushions_stitch: 0.27, cushions_tassel: 0.27 };
export const isCushion = (id: string) => id in CUSHIONS;
/** Can be put on other furniture */
export const isSmallDecor = (id: string) => id in SMALL || isCushion(id);
const radiusOf = (id: string) => SMALL[id] ?? CUSHIONS[id] ?? 0.12;

type Box = [number, number, number, number];
interface Surface {
  /** Height of the top */
  y: number;
  /** From x, to x, from z, to z when it is not turned; for a round one: its radius */
  box?: Box;
  /** The other arm of a corner unit */
  arm?: Box;
  r?: number;
}
const box = (y: number, x: number, z: number): Surface => ({ y, box: [-x, x, -z, z] });
/** Empty writing desks */
const DESK_1: Surface = { y: 0.761, box: [-0.46, 0.46, -0.45, 0.13] };
const DESK_2: Surface = { y: 0.761, box: [-0.93, 0.93, -0.45, 0.19] };
const SURFACES: Record<string, Surface> = {
  desk_open: DESK_1,
  desk_nord: DESK_1,
  desk_folk: DESK_1,
  desk_glass: DESK_1,
  desk_wide: DESK_2,
  desk_loft: DESK_2,
  desk_marble: DESK_2,
  desk_cabinet: DESK_2,
  desk_neon: DESK_2,
  desk_round: { y: 0.761, box: [-0.86, 0.86, -0.45, 0.19] },
  coffee_table: box(0.412, 0.41, 0.33),
  coffee_glass: { y: 0.412, r: 0.39 },
  coffee_stump: { y: 0.415, r: 0.35 },
  coffee_marble: box(0.411, 0.44, 0.36),
  coffee_mosaic: { y: 0.411, r: 0.42 },
  coffee_round: { y: 0.412, r: 0.42 },
  coffee_kidney: box(0.412, 0.36, 0.2),
  trunk_iron: box(0.522, 0.42, 0.25),
  sideboard_carved: box(0.801, 0.82, 0.22),
  kitchen_corner: { y: 0.915, box: [-0.9, 0.95, -0.9, -0.1], arm: [-0.9, -0.1, -0.9, 0.95] },
  corner_stone: { y: 0.915, box: [-0.9, 0.95, -0.9, -0.1], arm: [-0.9, -0.1, -0.9, 0.95] },
  kitchen_sink_corner: { y: 0.915, box: [0.15, 0.95, -0.9, -0.1], arm: [-0.9, -0.1, 0.15, 0.95] },
  counter_stone: box(0.915, 0.48, 0.43),
  counter_corner: { y: 0.915, box: [-0.42, 0.46, -0.42, 0.46] },
  counter_corner_stone: { y: 0.915, box: [-0.42, 0.46, -0.42, 0.46] },
  counter_corner_white: { y: 0.915, box: [-0.42, 0.46, -0.42, 0.46] },
  island_marble: { y: 0.929, box: [-0.92, 0.92, -0.46, 0.36] },
  table_slab: box(0.772, 1.38, 0.44),
  console_ethno: { y: 0.821, box: [-0.74, 0.74, -0.4, 0.04] },
  night_carved: box(0.536, 0.25, 0.21),
  night_carved2: box(0.536, 0.25, 0.21),
  counter_ethno: box(0.915, 0.48, 0.43),
  island_ethno: { y: 0.929, box: [-0.92, 0.92, -0.46, 0.36] },
  table_trestle: box(0.771, 0.92, 0.45),
  side_table: { y: 0.541, r: 0.26 },
  nightstand_simple: box(0.541, 0.24, 0.21),
  nightstand_lamp: { y: 0.561, box: [0, 0.27, -0.24, 0.24] },
  night_scandi: box(0.535, 0.24, 0.21),
  night_soft: box(0.541, 0.2, 0.19),
  desk_hutch: { y: 0.761, box: [-0.45, 0.45, -0.28, 0.1] },
  desk_cork: { y: 0.761, box: [-0.45, 0.45, -0.25, 0.1] },
  desk_shelves: { y: 0.761, box: [-0.45, 0.45, -0.2, 0.1] },
  desk_peg: { y: 0.761, box: [-0.46, 0.46, -0.3, 0.1] },
  desk_double: { y: 0.761, box: [-0.93, 0.93, -0.46, 0.1] },
  desk_corner: { y: 0.762, box: [-0.9, 0.9, -0.9, -0.42], arm: [-0.9, -0.42, -0.9, 0.55] },
  toy_chest: box(0.463, 0.39, 0.22),
  night_round: { y: 0.531, r: 0.25 },
  dresser_vanity: { y: 0.776, box: [-0.75, 0.75, -0.28, 0.18] },
  dresser_chest: box(0.921, 0.47, 0.25),
  chest_retro: box(0.901, 0.48, 0.24),
  fireplace_hygge: box(1.361, 0.89, 0.32),
  living_fireplace: box(1.391, 0.92, 0.33),
  wall_shelf_books: box(1.101, 0.42, 0.17),
  piano_grand: { y: 1.241, box: [-0.84, 0.84, -0.44, 0.3] },
  kitchen_counter: { y: 0.914, box: [-0.08, 0.46, -0.4, 0.42] },
  kitchen_island: { y: 0.929, box: [-0.92, 0.92, -0.46, 0.36] },
  kitchen_dishwasher: box(0.901, 0.45, 0.42),
  desk_simple: { y: 0.761, box: [-0.45, 0.45, -0.46, 0.1] },
  desk_computer: { y: 0.776, box: [0.42, 0.84, -0.42, 0.32] },
  cafe_table: { y: 0.761, r: 0.42 },
  dining_table: { y: 0.781, box: [-0.8, 0.8, -0.47, 0.23] },
  dining_table_long: box(0.776, 0.9, 0.43),
  table_square: box(0.771, 0.45, 0.45),
  table_round: { y: 0.772, r: 0.46 },
  table_glass: { y: 0.773, r: 0.47 },
  table_round_big: { y: 0.784, r: 0.9 },
  table_rect: box(0.771, 0.92, 0.45),
  table_marble: box(0.774, 0.92, 0.45),
  table_rect_long: box(0.774, 1.42, 0.44),
  picnic_table: box(0.741, 0.85, 0.27),
};
/** Seats and beds: height, from x, to x, and the line cushions lean against (the back, or the pillows) */
const soft = (y: number, x0: number, x1: number, z: number): Surface => ({ y, box: [x0, x1, z, z] });
const BED_2 = soft(0.53, -0.72, 0.72, -0.44);
const BED_1 = soft(0.5, -0.2, 0.2, -0.44);
const SOFT: Record<string, Surface> = {
  sofa_modern: soft(0.47, -0.62, 0.62, -0.1),
  sofa_plain: soft(0.46, -0.76, 0.76, -0.21),
  sofa_scandi: soft(0.47, -0.72, 0.72, -0.18),
  sofa_chester: soft(0.47, -0.66, 0.66, -0.24),
  sofa_cloud: soft(0.47, -0.7, 0.7, -0.17),
  sofa_oak: soft(0.47, -0.72, 0.72, -0.18),
  sofa_lshape: soft(0.47, -0.68, 0.68, -0.7),
  sofa_module: soft(0.47, -0.8, 0.8, -0.66),
  loveseat: soft(0.46, -0.68, 0.68, -0.21),
  loveseat_rattan: soft(0.46, -0.62, 0.62, -0.33),
  loveseat_velvet: soft(0.46, -0.58, 0.58, -0.24),
  armchair_fjord: soft(0.45, -0.28, 0.28, -0.17),
  armchair_classic: soft(0.5, -0.27, 0.27, -0.23),
  arm_wicker: soft(0.5, -0.27, 0.27, -0.29),
  arm_wave: soft(0.51, -0.27, 0.27, -0.2),
  arm_boucle: soft(0.5, -0.2, 0.2, -0.14),
  bed_double: BED_2,
  bed_queen: BED_2,
  bed_single: BED_1,
  bed_child: { ...BED_1, y: 0.4 },
};
/** What `id` can stand on here: a table top for a vase, a sofa for cushions */
export const topFor = (id: string, f: Pick<PlacedFurniture, 'catalogId' | 'variant'>): Surface | undefined =>
  isCushion(id) ? (SOFT[lookOf(f)] ?? SOFT[f.catalogId]) : SURFACES[lookOf(f)];
const lookOf = (f: Pick<PlacedFurniture, 'catalogId' | 'variant'>) => f.variant ?? f.catalogId;
export const surfaceOf = (f: Pick<PlacedFurniture, 'catalogId' | 'variant'>): Surface | undefined => SURFACES[lookOf(f)];
export const isSurface = (id: string) => id in SURFACES;

type Seen = { byId: Map<string, PlacedFurniture>; riders: Map<string, PlacedFurniture[]> };
const seen = new WeakMap<PlacedFurniture[], Seen>();
function look(furniture: PlacedFurniture[]): Seen {
  let s = seen.get(furniture);
  if (!s) {
    s = { byId: new Map(), riders: new Map() };
    for (const f of furniture) {
      s.byId.set(f.instanceId, f);
      if (f.on) s.riders.set(f.on.id, [...(s.riders.get(f.on.id) ?? []), f]);
    }
    seen.set(furniture, s);
  }
  return s;
}
export const carrierOf = (furniture: PlacedFurniture[], f: PlacedFurniture) => (f.on ? look(furniture).byId.get(f.on.id) : undefined);
export const ridersOf = (furniture: PlacedFurniture[], id: string): PlacedFurniture[] => look(furniture).riders.get(id) ?? [];

/** The nearest free place on the top for something this wide, or null when it is full */
function nearestFree(s: Surface, r: number, x: number, z: number, others: Array<{ x: number; z: number; r: number }>): { x: number; z: number } | null {
  const a = nearestOn(s, r, x, z, others);
  const b = s.arm ? nearestOn({ y: s.y, box: s.arm }, r, x, z, others) : null;
  return a && b ? (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a) : (a ?? b);
}
function nearestOn(s: Surface, r: number, x: number, z: number, others: Array<{ x: number; z: number; r: number }>): { x: number; z: number } | null {
  const inset = r * 0.8;
  const [x0, x1, z0, z1] = s.box ?? [-s.r!, s.r!, -s.r!, s.r!];
  // On a top narrower than the thing itself it stands in the middle
  const lim = (v: number, a: number, b: number) => (b - a <= 2 * inset ? (a + b) / 2 : Math.max(a + inset, Math.min(b - inset, v)));
  const fit = (px: number, pz: number) => {
    if (!s.r) return { x: lim(px, x0, x1), z: lim(pz, z0, z1) };
    const d = Math.hypot(px, pz);
    const most = Math.max(0, s.r - inset);
    return d > most ? { x: (px / d) * most, z: (pz / d) * most } : { x: px, z: pz };
  };
  const free = (p: { x: number; z: number }) => others.every((o) => Math.hypot(o.x - p.x, o.z - p.z) >= (o.r + r) * 0.85);
  const first = fit(x, z);
  if (free(first)) return first;
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (let px = x0; px <= x1 + 0.01; px += 0.05)
    for (let pz = z0; pz <= z1 + 0.01; pz += 0.05) {
      const p = fit(px, pz);
      const d = Math.hypot(p.x - first.x, p.z - first.z);
      if (d < bestD && free(p)) {
        bestD = d;
        best = p;
      }
    }
  return best;
}
const around = (furniture: PlacedFurniture[], carrierId: string, ignoreId?: string) =>
  ridersOf(furniture, carrierId)
    .filter((f) => f.instanceId !== ignoreId)
    .map((f) => ({ x: f.on!.x, z: f.on!.z, r: radiusOf(f.catalogId) }));

/** Where `id` would stand on this piece when the player points at (x, z) of its top */
export function placeOn(furniture: PlacedFurniture[], carrier: PlacedFurniture, id: string, x: number, z: number, ignoreId?: string): PlacedFurniture['on'] | null {
  const s = topFor(id, carrier);
  if (!s || !isSmallDecor(id) || carrier.instanceId === ignoreId) return null;
  const p = nearestFree(s, radiusOf(id), x, z, around(furniture, carrier.instanceId, ignoreId));
  // Under the stairs a tall vase would reach into the steps
  const over = p && stepsOver(furniture, carrier);
  if (p && over && Math.min(over(p.x - radiusOf(id), p.z), over(p.x + radiusOf(id), p.z)) - 0.06 < s.y + (EXTENT[id]?.[5] ?? 0.3)) return null;
  return p && { id: carrier.instanceId, x: +p.x.toFixed(3), z: +p.z.toFixed(3) };
}

/** Room for something that is not furniture (a notebook) near (x, z), and the height of the top */
export function roomOn(furniture: PlacedFurniture[], carrier: PlacedFurniture, r: number, x: number, z: number, more: Array<{ x: number; z: number; r: number }>): { x: number; y: number; z: number } | null {
  const s = surfaceOf(carrier) ?? (carrier.catalogId === 'school_desk' ? { y: 0.763, box: [-0.45, 0.45, -0.1, 0.3] as Box } : undefined);
  // Not on the keyboard and the mouse
  const things = around(furniture, carrier.instanceId).map((o) => (o.r === SMALL.decor_computer ? { ...o, r: 0.34 } : o));
  const p = s && nearestFree(s, r, x, z, [...things, ...more]);
  return p ? { ...p, y: s.y } : null;
}

const TURN: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Middle, height and turn of a carried thing on the lot. `carrierMid`: the middle of what carries it */
export function standsAt(furniture: PlacedFurniture[], f: PlacedFurniture, carrierMid: { x: number; z: number }): { x: number; y: number; z: number; rot: number } | undefined {
  const c = carrierOf(furniture, f);
  const s = c && topFor(f.catalogId, c);
  if (!f.on || !c || !s) return undefined;
  let { x, z } = f.on;
  // A served meal takes the middle of the table: the vase makes room
  if (c.servedMeal && c.servedMeal.servingsLeft > 0) {
    const i = ridersOf(furniture, c.instanceId).indexOf(f);
    const sx = i % 2 ? -1 : 1;
    const sz = i % 4 < 2 ? -1 : 1;
    x = s.r ? sx * (s.r - 0.1) * 0.71 : sx > 0 ? s.box![1] - 0.11 : s.box![0] + 0.11;
    z = s.r ? sz * (s.r - 0.1) * 0.71 : sz > 0 ? s.box![3] - 0.11 : s.box![2] + 0.11;
  }
  const [cos, sin] = TURN[c.rotation];
  return { x: carrierMid.x + x * cos + z * sin, y: s.y, z: carrierMid.z - x * sin + z * cos, rot: ((c.rotation + f.rotation) * Math.PI) / 2 };
}

/**
 * After furniture changed: what stands on something follows it, and what has lost its table is gone with it.
 * `mid`: the middle of a placed piece
 */
export function settleDecor(house: HouseLayout, mid: (f: PlacedFurniture) => { x: number; z: number }): { house: HouseLayout; lost: PlacedFurniture[] } {
  const list = house.furniture;
  if (!list.some((f) => f.on)) return { house, lost: [] };
  const lost: PlacedFurniture[] = [];
  let changed = false;
  const furniture = list.filter((f) => {
    if (!f.on) return true;
    const c = carrierOf(list, f);
    if (c && topFor(f.catalogId, c)) return true;
    lost.push(f);
    return false;
  }).map((f) => {
    if (!f.on) return f;
    const c = carrierOf(list, f)!;
    const at = standsAt(list, f, mid(c))!;
    const gridX = Math.floor(at.x);
    const gridZ = Math.floor(at.z);
    if (gridX === f.gridX && gridZ === f.gridZ) return f;
    changed = true;
    return { ...f, gridX, gridZ };
  });
  return changed || lost.length ? { house: { ...house, furniture }, lost } : { house, lost };
}
