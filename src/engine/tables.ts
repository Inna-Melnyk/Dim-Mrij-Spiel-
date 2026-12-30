/**
 * Tables with loose chairs around them. A chair that stands beside a table and looks at it is moved up
 * to its edge; at a round table it also turns to the middle.
 */
import { baseOf, CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { cellsOf } from './pool';

type Turn = 0 | 1 | 2 | 3;
/** Half width and half depth of the top; one number: a round top */
const TOPS: Record<string, [number, number] | [number]> = {
  table_square: [0.45, 0.45],
  table_round: [0.47],
  table_glass: [0.47],
  cafe_table: [0.42],
  table_round_big: [0.92],
  table_rect: [0.92, 0.45],
  table_marble: [0.92, 0.45],
  table_rect_long: [1.42, 0.45],
  dining_table_long: [0.9, 0.43],
};
export const isTable = (id: string) => id in TOPS;
/** They have their own chairs or stools */
const OWN_SEATS = /^(dining_table|patio_table|picnic_table|cafe_set|kitchen_island)$/;
const CHAIR = /^(dining_chair|bar_stool)$/;
/** From the middle of the seat to the edge of the table */
const GAP = 0.26;
const FRONT: Array<[number, number]> = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export interface Tuck {
  x: number;
  z: number;
  rot: number;
}
let seenFor: PlacedFurniture[] | undefined;
let tucks = new Map<string, Tuck>();
let tables = new Map<string, string[]>();

function look(furniture: PlacedFurniture[]) {
  if (seenFor === furniture) return;
  seenFor = furniture;
  tucks = new Map();
  tables = new Map();
  const at = new Map<string, PlacedFurniture>();
  for (const f of furniture) if (isTable(f.catalogId)) for (const c of cellsOf(f)) at.set(`${c.x},${c.z}`, f);
  if (!at.size) return;
  for (const f of furniture) {
    if (!CHAIR.test(f.catalogId)) continue;
    const [dx, dz] = FRONT[f.rotation];
    const t = at.get(`${f.gridX + dx},${f.gridZ + dz}`);
    if (!t) continue;
    tables.set(t.instanceId, [...(tables.get(t.instanceId) ?? []), f.instanceId]);
    const item = CATALOG_MAP[t.catalogId];
    const odd = t.rotation % 2 === 1;
    const cx = t.gridX + (odd ? item.depth : item.width) / 2;
    const cz = t.gridZ + (odd ? item.width : item.depth) / 2;
    const px = f.gridX + 0.5 - cx;
    const pz = f.gridZ + 0.5 - cz;
    const top = TOPS[t.catalogId];
    if (top.length === 1) {
      const r = (top[0] + GAP) / Math.hypot(px, pz);
      const want = Math.atan2(-px, -pz) - (f.rotation * Math.PI) / 2;
      tucks.set(f.instanceId, { x: px * r - px, z: pz * r - pz, rot: Math.atan2(Math.sin(want), Math.cos(want)) });
    } else {
      const half = dx ? (odd ? top[1] : top[0]) : odd ? top[0] : top[1];
      const move = Math.abs(dx ? px : pz) - half - GAP;
      tucks.set(f.instanceId, { x: dx * move, z: dz * move, rot: 0 });
    }
  }
}

/** How far a chair is moved up to its table */
export function tuckOf(furniture: PlacedFurniture[], f: PlacedFurniture): Tuck | undefined {
  if (!CHAIR.test(f.catalogId)) return undefined;
  look(furniture);
  return tucks.get(f.instanceId);
}
export function chairsAt(furniture: PlacedFurniture[], tableId: string): string[] {
  look(furniture);
  return tables.get(tableId) ?? [];
}

/** Where a meal goes: a table where one can sit, the more places the better */
export function mealTable(house: HouseLayout): PlacedFurniture | undefined {
  let best: PlacedFurniture | undefined;
  let most = -1;
  for (const f of house.furniture) {
    if (!CATALOG_MAP[f.catalogId]?.isDiningSurface) continue;
    const garden = CATALOG_MAP[f.catalogId].category === 'garden';
    const seats = (OWN_SEATS.test(f.catalogId) ? 4 : chairsAt(house.furniture, f.instanceId).length) - (garden ? 3.5 : 0);
    if (seats > most) {
      most = seats;
      best = f;
    }
  }
  return best ?? house.furniture.find((f) => CATALOG_MAP[f.catalogId]?.isDiningSurface);
}

/** A chair put down beside a table looks at it */
export function faceTable(house: HouseLayout, id: string, x: number, z: number, rotation: Turn): Turn {
  if (!CHAIR.test(baseOf(id))) return rotation;
  const at = new Set(house.furniture.filter((f) => isTable(f.catalogId)).flatMap((f) => cellsOf(f).map((c) => `${c.x},${c.z}`)));
  const looks = (r: Turn) => at.has(`${x + FRONT[r][0]},${z + FRONT[r][1]}`);
  return looks(rotation) ? rotation : (([0, 1, 2, 3] as Turn[]).find(looks) ?? rotation);
}
