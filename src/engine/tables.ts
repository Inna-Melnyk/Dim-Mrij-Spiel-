/**
 * Tables with loose chairs around them. A chair that stands beside a table and looks at it is moved up
 * to its edge; at a round table it also turns to the middle.
 */
import { baseOf, CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { DESK_FRONT, isComputer, isOpenDesk } from './desks';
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
let under = new Set<string>();
const TURN: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Two chairs at one desk */
const APART = 0.56;

function look(furniture: PlacedFurniture[]) {
  if (seenFor === furniture) return;
  seenFor = furniture;
  tucks = new Map();
  tables = new Map();
  under = new Set();
  const at = new Map<string, PlacedFurniture>();
  for (const f of furniture) if (isTable(f.catalogId) || isOpenDesk(f.catalogId)) for (const c of cellsOf(f)) at.set(`${c.x},${c.z}`, f);
  if (!at.size) return;
  for (const f of furniture) {
    if (!CHAIR.test(f.catalogId)) continue;
    const [dx, dz] = FRONT[f.rotation];
    const t = at.get(`${f.gridX + dx},${f.gridZ + dz}`);
    // One sits at the front of a desk only
    if (!t || (isOpenDesk(t.catalogId) && f.rotation !== (t.rotation + 2) % 4)) continue;
    tables.set(t.instanceId, [...(tables.get(t.instanceId) ?? []), f.instanceId]);
    const item = CATALOG_MAP[t.catalogId];
    const odd = t.rotation % 2 === 1;
    const cx = t.gridX + (odd ? item.depth : item.width) / 2;
    const cz = t.gridZ + (odd ? item.width : item.depth) / 2;
    const px = f.gridX + 0.5 - cx;
    const pz = f.gridZ + 0.5 - cz;
    if (isOpenDesk(t.catalogId)) {
      const move = 1 - DESK_FRONT[t.catalogId] - GAP;
      tucks.set(f.instanceId, { x: dx * move, z: dz * move, rot: 0 });
      under.add(f.instanceId);
      continue;
    }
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
  lineUp(furniture);
}

/** Where a chair stands along its desk, in the frame of the desk */
export function seatX(furniture: PlacedFurniture[], desk: PlacedFurniture, chairId: string): number {
  look(furniture);
  const f = furniture.find((o) => o.instanceId === chairId);
  const { x = 0, z = 0 } = tucks.get(chairId) ?? {};
  if (!f) return 0;
  const odd = desk.rotation % 2 === 1;
  const item = CATALOG_MAP[desk.catalogId];
  const px = f.gridX + 0.5 + x - desk.gridX - (odd ? item.depth : item.width) / 2;
  const pz = f.gridZ + 0.5 + z - desk.gridZ - (odd ? item.width : item.depth) / 2;
  const [cos, sin] = TURN[desk.rotation];
  return px * cos - pz * sin;
}
/** A chair stands right before the computer it is nearest to, as long as it does not get in the way of the next chair */
function lineUp(furniture: PlacedFurniture[]) {
  for (const desk of furniture) {
    const chairs = isOpenDesk(desk.catalogId) && tables.get(desk.instanceId);
    if (!chairs) continue;
    const [cos, sin] = TURN[desk.rotation];
    const xs = new Map(chairs.map((id) => [id, seatX(furniture, desk, id)]));
    for (const pc of furniture) {
      if (pc.on?.id !== desk.instanceId || !isComputer(pc.catalogId)) continue;
      const [id] = [...chairs].sort((a, b) => Math.abs(xs.get(a)! - pc.on!.x) - Math.abs(xs.get(b)! - pc.on!.x));
      const by = pc.on.x - xs.get(id)!;
      if (Math.abs(by) > 0.6 || chairs.some((o) => o !== id && Math.abs(xs.get(o)! - pc.on!.x) < APART)) continue;
      const t = tucks.get(id)!;
      tucks.set(id, { ...t, x: t.x + by * cos, z: t.z - by * sin });
      xs.set(id, pc.on.x);
    }
  }
}
/** Pushed so far under a desk that one can walk where it was put */
export function underDesk(furniture: PlacedFurniture[], f: PlacedFurniture): boolean {
  if (!CHAIR.test(f.catalogId)) return false;
  look(furniture);
  return under.has(f.instanceId);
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
  // At a desk only from its front
  const at = new Map(house.furniture.filter((f) => isTable(f.catalogId) || isOpenDesk(f.catalogId)).flatMap((f) => cellsOf(f).map((c) => [`${c.x},${c.z}`, f] as const)));
  const looks = (r: Turn) => {
    const t = at.get(`${x + FRONT[r][0]},${z + FRONT[r][1]}`);
    return !!t && (!isOpenDesk(t.catalogId) || r === (t.rotation + 2) % 4);
  };
  return looks(rotation) ? rotation : (([0, 1, 2, 3] as Turn[]).find(looks) ?? rotation);
}
