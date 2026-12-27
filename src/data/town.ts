import type { TownDecor, TownDecorKind } from '../types/game';

export type TownLotKind = 'neighbour' | 'house' | 'empty';

/** What a home looks like from the map: colours and size, not a copy of its rooms */
export interface TownHouseLook {
  size: 's' | 'm' | 'l';
  shape: 'gable' | 'cross' | 'hip' | 'flat';
  wall: string;
  roof: string;
  accent?: string;
  solar?: boolean;
}

export interface TownLotDef {
  id: string;
  name: string;
  kind: TownLotKind;
  /** Centre of the lot on the map; `turn` = quarter turns, so the home faces its street */
  x: number;
  z: number;
  turn: 0 | 1;
  /** What a family pays to move in; neighbours' homes are not for sale */
  price?: number;
  /** What the bare ground is worth, where the price includes a furnished house */
  land?: number;
  about?: string;
  friendId?: string;
  /** Homes that stand here before anyone moves in */
  look?: TownHouseLook;
}

export const TOWN_NAME = 'Мрієво';

/** Money a newly created family starts with */
export const NEW_FAMILY_MONEY = 15000;

/** The lot of the first family: the home every game starts in */
export const FIRST_LOT_ID = 'lot_quay_2';

/** Half the side of a lot on the map */
export const TOWN_LOT_HALF = 5.8;

export const TOWN_LOTS: TownLotDef[] = [
  { id: 'lot_quay_1', name: 'Ділянка біля озера', kind: 'empty', price: 4500, x: -20.2, z: 24.2, turn: 0 },
  { id: 'lot_quay_4', name: 'Дім Олени', kind: 'neighbour', land: 5000, friendId: 'friend_olena', x: -7, z: 24.2, turn: 0 },
  { id: FIRST_LOT_ID, name: 'Ділянка на набережній', kind: 'empty', price: 4500, x: 6.2, z: 24.2, turn: 0 },
  {
    id: 'lot_quay_3',
    name: 'Вілла на набережній',
    kind: 'house',
    price: 31500,
    land: 22000,
    about: 'Простора вілла з басейном',
    x: 19.4,
    z: 24.2,
    turn: 0,
    look: { size: 'l', shape: 'flat', wall: '#f4f1ea', roof: '#3d434c' },
  },
  {
    id: 'lot_park_1',
    name: 'Дім біля парку',
    kind: 'house',
    price: 14200,
    land: 7500,
    about: 'Дім для родини, парк через дорогу',
    x: 24.2,
    z: 6.4,
    turn: 1,
    look: { size: 'm', shape: 'cross', wall: '#f1ebdf', roof: '#454b55' },
  },
  { id: 'lot_park_2', name: 'Дім Максима', kind: 'neighbour', land: 5000, friendId: 'friend_maksym', x: 24.2, z: -6.4, turn: 1 },
  { id: 'lot_field_1', name: 'Дім Софії', kind: 'neighbour', land: 5000, friendId: 'friend_sofiia', x: 42.4, z: 6.4, turn: 1 },
  { id: 'lot_field_2', name: 'Ділянка на околиці', kind: 'empty', price: 2000, x: 42.4, z: 24.2, turn: 1 },
  { id: 'lot_field_3', name: 'Ділянка біля поля', kind: 'empty', price: 1500, x: 42.4, z: -6.4, turn: 1 },
  {
    id: 'lot_river_1',
    name: 'Будиночок за річкою',
    kind: 'house',
    price: 9800,
    land: 5500,
    about: 'Невеликий затишний дім',
    x: -45,
    z: 0.4,
    turn: 1,
    look: { size: 's', shape: 'gable', wall: '#efe3c8', roof: '#8a4a38' },
  },
  { id: 'lot_river_2', name: 'Дім Дмитра', kind: 'neighbour', land: 5000, friendId: 'friend_dmytro', x: -58, z: 8.4, turn: 1 },
];

// --- Map layout shared by the drawing and by the rules for placing things

export const TOWN_ROAD_WIDTH = 4.4;

/** Streets: centre x, centre z, length, direction */
export const TOWN_STREETS: Array<[number, number, number, 'x' | 'z']> = [
  [2, 15.5, 176, 'x'],
  [2, -15.5, 176, 'x'],
  [-15.5, -20, 71, 'z'],
  [15.5, -20, 71, 'z'],
  [33, -19, 100, 'z'],
  [-51.5, 0, 90, 'z'],
];

/** Middle of the river at a given z */
export const riverX = (z: number): number => -34 - Math.max(0, -z - 20) * 0.34 + Math.sin(z * 0.045) * 2.2;

/** Buildings and park fixtures nothing can stand on: x, z, half width, half depth */
const BLOCKED: Array<[number, number, number, number]> = [
  [0.2, -23, 13.6, 3],
  [-23, 0.2, 3, 13],
  [24, -23.6, 6.2, 4],
  [0, 0, 2.9, 2.9],
  [7.2, -6.8, 3.7, 2.8],
  [-6.8, -7, 2.8, 2.8],
  [-6.6, 6.6, 3.1, 3.1],
  [4.4, 10, 1.2, 1.2],
  [10, 5.6, 1.2, 1.2],
];

const EDITABLE = { minX: -65, maxX: 60, minZ: -30, maxZ: 33 };

/** Whether something of the player's can stand at this point of the map */
export function isTownSpotFree(x: number, z: number, decor: TownDecor[] = [], ignoreId?: string): boolean {
  if (x < EDITABLE.minX || x > EDITABLE.maxX || z < EDITABLE.minZ || z > EDITABLE.maxZ) return false;
  if (Math.abs(x - riverX(z)) < 7) return false;
  if (TOWN_LOTS.some((l) => Math.abs(x - l.x) < TOWN_LOT_HALF + 0.3 && Math.abs(z - l.z) < TOWN_LOT_HALF + 0.3)) return false;
  const half = TOWN_ROAD_WIDTH / 2 + 0.3;
  for (const [sx, sz, len, along] of TOWN_STREETS) {
    const across = along === 'x' ? z - sz : x - sx;
    const down = along === 'x' ? x - sx : z - sz;
    if (Math.abs(across) < half && Math.abs(down) < len / 2) return false;
  }
  if (BLOCKED.some(([bx, bz, w, d]) => Math.abs(x - bx) < w && Math.abs(z - bz) < d)) return false;
  return !decor.some((o) => o.id !== ignoreId && Math.hypot(o.x - x, o.z - z) < 0.9);
}

export const TOWN_DECOR_LIMIT = 300;

export const TOWN_DECOR_KINDS: Array<{ id: TownDecorKind; label: string; turns?: boolean }> = [
  { id: 'tree', label: 'Дерево' },
  { id: 'autumn', label: 'Клен' },
  { id: 'pine', label: 'Ялинка' },
  { id: 'bush', label: 'Кущ' },
  { id: 'flowers', label: 'Квіти' },
  { id: 'bench', label: 'Лавка', turns: true },
  { id: 'lamp', label: 'Ліхтар' },
];

/** Greenery, benches and lamps the town starts with; the player can move or remove any of them */
export const DEFAULT_TOWN_DECOR: TownDecor[] = (() => {
  const out: TownDecor[] = [];
  const put = (kind: TownDecorKind, x: number, z: number, more: Partial<TownDecor> = {}) =>
    out.push({ id: `d${out.length}`, kind, x, z, ...more });
  const trees: Array<[number, number, number]> = [
    [-10.4, -10.6, 0.8],
    [10.6, -10.4, 0.8],
    [10.4, 10.4, 0.85],
    [-10.6, 10.4, 0.8],
    [-10.6, -3.4, 0.7],
    [3.2, -10.6, 0.75],
    [-2.8, -10.4, 0.65],
    [10.6, -2.8, 0.65],
    [2.6, 7, 0.6],
    [6.6, 6.4, 0.7],
    [-3.2, 10.6, 0.65],
    [-10.6, 3.2, 0.65],
    [7, 10.6, 0.55],
    [-27.6, 27, 0.7],
    [28, 21, 0.8],
    [36.8, 19.4, 0.8],
    [49.5, 21, 0.9],
    [36.5, -13, 0.7],
    [50, 0, 0.9],
    [18.6, -13, 0.6],
    [30.2, 0, 0.62],
    [-43, -9, 0.85],
    [-43, 24, 0.9],
    [-13.5, -28.6, 1],
    [2, -28.8, 1],
    [9, -29, 0.9],
    [36.9, -20, 0.9],
    [-3, -28, 0.8],
    [-9, -28, 0.85],
  ];
  trees.forEach(([x, z, size]) => put('tree', x, z, { size }));
  const maples: Array<[number, number, number]> = [
    [30.5, 28.5, 0.75],
    [-43, 9.6, 0.8],
    [18.8, -28.4, 0.9],
    [51.5, 11, 0.9],
  ];
  maples.forEach(([x, z, size]) => put('autumn', x, z, { size }));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    put('bench', Math.cos(a) * 4.4, Math.sin(a) * 4.4, { angle: -a - Math.PI / 2 });
  }
  put('bench', 3.4, 8.4, { angle: Math.PI });
  put('bench', 8.6, 3.2, { angle: -Math.PI / 2 });
  put('bench', -8.4, 2.2, { angle: 0 });
  for (let x = -44; x < 50; x += 9) {
    if (Math.abs(x - riverX(15)) < 9 || TOWN_STREETS.some(([sx, , , along]) => along === 'z' && Math.abs(x - sx) < 5)) continue;
    put('lamp', x, 18.2);
    put('lamp', x, -18.6);
  }
  return out;
})();
