import { isWallThing, snapToWall } from './layers';
import { faceTable } from './tables';
import { CATALOG_MAP, itemOf } from '../data/catalog';
import { HouseLayout, PlacedFurniture, PoolShape } from '../types/game';

/**
 * A pool is one piece of furniture whose shape the player draws: a set of water cells counted from
 * its corner (gridX, gridZ). Ladders, boards and slides stand on its edge, rings and mattresses float in it.
 */
export const POOL_ID = 'outdoor_pool';
/** The lake in town (data/venues.ts) is a very big one */
export const LAKE_ID = 'venue_lake';
export const isWater = (catalogId: string) => catalogId === POOL_ID || catalogId === LAKE_ID;
export const POOL_CELL_PRICE = 70;
/** Stand on dry ground with the front towards the water */
export const POOL_EDGE_IDS = new Set(['pool_ladder', 'pool_board', 'pool_slide']);
/** Only float in a pool */
export const POOL_FLOAT_IDS = new Set(['pool_ring', 'pool_mattress', 'pool_ball']);
export const isPoolThing = (id: string) => POOL_EDGE_IDS.has(id) || POOL_FLOAT_IDS.has(id);

type Cell = { x: number; z: number };
type Rot = 0 | 1 | 2 | 3;
export const cellKey = (x: number, z: number) => `${x},${z}`;
const parse = (key: string): Cell => {
  const [x, z] = key.split(',').map(Number);
  return { x, z };
};
const FRONT: Record<Rot, [number, number]> = { 0: [0, 1], 1: [1, 0], 2: [0, -1], 3: [-1, 0] };
export const NEIGHBOURS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const box = (w: number, d: number): PoolShape => {
  const out: PoolShape = {};
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) out[cellKey(x, z)] = 's';
  return out;
};
/** Pools from before they could be drawn */
const OLD = [box(3, 2), box(2, 3)];

export const shapeOf = (pf: Pick<PlacedFurniture, 'pool' | 'rotation'>): PoolShape => pf.pool ?? OLD[pf.rotation % 2];

export function shapeSize(shape: PoolShape): { w: number; d: number } {
  let w = 0;
  let d = 0;
  for (const key in shape) {
    const c = parse(key);
    w = Math.max(w, c.x + 1);
    d = Math.max(d, c.z + 1);
  }
  return { w, d };
}

/** The cells a placed thing covers, whatever its shape */
export function cellsOf(pf: PlacedFurniture): Cell[] {
  // What stands on a table takes no floor
  if (pf.on) return [];
  if (isWater(pf.catalogId))
    return Object.keys(shapeOf(pf)).map((k) => {
      const c = parse(k);
      return { x: c.x + pf.gridX, z: c.z + pf.gridZ };
    });
  return boxCells(pf.catalogId, pf.gridX, pf.gridZ, pf.rotation);
}

/** The free cells of a corner unit where it stands */
export function gapsOf(catalogId: string, gridX: number, gridZ: number, rotation: Rot): Cell[] {
  const item = CATALOG_MAP[catalogId];
  if (!item?.gaps) return [];
  const [w, d] = rotation % 2 ? [item.depth, item.width] : [item.width, item.depth];
  return item.gaps.map(([gx, gz]) => {
    let [x, z] = [gx + 0.5 - item.width / 2, gz + 0.5 - item.depth / 2];
    for (let i = 0; i < rotation; i++) [x, z] = [z, -x];
    return { x: gridX + Math.floor(x + w / 2), z: gridZ + Math.floor(z + d / 2) };
  });
}

export function boxCells(catalogId: string, gridX: number, gridZ: number, rotation: Rot): Cell[] {
  const item = CATALOG_MAP[catalogId];
  const [w, d] = rotation % 2 ? [item?.depth ?? 1, item?.width ?? 1] : [item?.width ?? 1, item?.depth ?? 1];
  const out: Cell[] = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) out.push({ x: gridX + x, z: gridZ + z });
  if (!item?.gaps) return out;
  const free = gapsOf(catalogId, gridX, gridZ, rotation);
  return out.filter((c) => !free.some((g) => g.x === c.x && g.z === c.z));
}

/** Every water cell of the lot and the pool it belongs to */
export function waterCells(house: Pick<HouseLayout, 'furniture'>, ignoreId?: string): Map<string, PlacedFurniture> {
  const out = new Map<string, PlacedFurniture>();
  for (const pf of house.furniture) {
    if (!isWater(pf.catalogId) || pf.instanceId === ignoreId) continue;
    for (const c of cellsOf(pf)) out.set(cellKey(c.x, c.z), pf);
  }
  return out;
}

/** The pool a ladder, a board, a ring... belongs to; undefined when it stands at none */
export function poolAt(
  water: Map<string, PlacedFurniture>,
  catalogId: string,
  gridX: number,
  gridZ: number,
  rotation: Rot
): PlacedFurniture | undefined {
  const cells = boxCells(catalogId, gridX, gridZ, rotation);
  if (POOL_FLOAT_IDS.has(catalogId)) {
    const pool = water.get(cellKey(cells[0].x, cells[0].z));
    return cells.every((c) => water.get(cellKey(c.x, c.z)) === pool) ? pool : undefined;
  }
  if (cells.some((c) => water.has(cellKey(c.x, c.z)))) return undefined;
  const [fx, fz] = FRONT[rotation];
  for (const c of cells) {
    const pool = water.get(cellKey(c.x + fx, c.z + fz));
    if (pool) return pool;
  }
  return undefined;
}

export function poolOf(house: Pick<HouseLayout, 'furniture'>, pf: PlacedFurniture): PlacedFurniture | undefined {
  if (isWater(pf.catalogId)) return pf;
  return isPoolThing(pf.catalogId) ? poolAt(waterCells(house), pf.catalogId, pf.gridX, pf.gridZ, pf.rotation) : undefined;
}

/** Boards and the like turn to the nearest edge by themselves: where one would stand if the player taps here */
export function snapToPool(
  house: HouseLayout,
  catalogId: string,
  gridX: number,
  gridZ: number,
  rotation: Rot,
  fits: (x: number, z: number, r: Rot) => boolean
): { x: number; z: number; rotation: Rot } {
  if (isWallThing(catalogId)) return snapToWall(house, catalogId, gridX, gridZ, rotation, fits) ?? { x: gridX, z: gridZ, rotation };
  const asked = { x: gridX, z: gridZ, rotation: faceTable(house, catalogId, gridX, gridZ, rotation) };
  if (!POOL_EDGE_IDS.has(catalogId)) return asked.rotation !== rotation && !fits(gridX, gridZ, asked.rotation) ? { ...asked, rotation } : asked;
  const water = waterCells(house);
  const long = CATALOG_MAP[catalogId]?.depth ?? 1;
  let best = asked;
  let bestScore = Infinity;
  for (const key of water.keys()) {
    const w = parse(key);
    if (Math.abs(w.x - gridX) > 3 || Math.abs(w.z - gridZ) > 3) continue;
    for (const r of [0, 1, 2, 3] as Rot[]) {
      const [fx, fz] = FRONT[r];
      const dx = w.x - fx;
      const dz = w.z - fz;
      if (water.has(cellKey(dx, dz))) continue;
      const x = Math.min(dx, dx - fx * (long - 1));
      const z = Math.min(dz, dz - fz * (long - 1));
      const score = Math.hypot(dx - gridX, dz - gridZ) + (r === rotation ? 0 : 0.2);
      if (score < bestScore && fits(x, z, r)) {
        bestScore = score;
        best = { x, z, rotation: r };
      }
    }
  }
  return best;
}

/** Turned a quarter around its own corner */
export function turnShape(shape: PoolShape, delta: -1 | 1): PoolShape {
  const { w, d } = shapeSize(shape);
  const out: PoolShape = {};
  for (const key in shape) {
    const c = parse(key);
    out[delta === 1 ? cellKey(d - 1 - c.z, c.x) : cellKey(c.z, w - 1 - c.x)] = shape[key];
  }
  return out;
}

export function priceOf(pf: PlacedFurniture): number {
  if (pf.catalogId === POOL_ID && pf.pool) return Object.keys(pf.pool).length * POOL_CELL_PRICE;
  return itemOf(pf)?.price ?? 0;
}
export const refundOf = (pf: PlacedFurniture) => (CATALOG_MAP[pf.catalogId] ? Math.round(priceOf(pf) * 0.75) : 50);

export type PoolStroke = 'rect' | 'oval' | 'brush' | 'erase';

/** The cells between two corners; an oval leaves out what lies outside the ellipse */
export function strokeCells(mode: PoolStroke, ax: number, az: number, bx: number, bz: number): Cell[] {
  const x0 = Math.min(ax, bx);
  const x1 = Math.max(ax, bx);
  const z0 = Math.min(az, bz);
  const z1 = Math.max(az, bz);
  const rx = (x1 - x0 + 1) / 2;
  const rz = (z1 - z0 + 1) / 2;
  const out: Cell[] = [];
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      const u = (x + 0.5 - x0 - rx) / rx;
      const v = (z + 0.5 - z0 - rz) / rz;
      if (mode !== 'oval' || u * u + v * v <= 1.02) out.push({ x, z });
    }
  return out;
}

/** Cells that hang together, each group a pool of its own */
function groups(cells: Map<string, 's' | 'r'>): Array<Map<string, 's' | 'r'>> {
  const left = new Map(cells);
  const out: Array<Map<string, 's' | 'r'>> = [];
  for (const start of cells.keys()) {
    if (!left.has(start)) continue;
    const group = new Map<string, 's' | 'r'>();
    const queue = [start];
    group.set(start, left.get(start)!);
    left.delete(start);
    while (queue.length) {
      const c = parse(queue.pop()!);
      for (const [dx, dz] of NEIGHBOURS) {
        const k = cellKey(c.x + dx, c.z + dz);
        const kind = left.get(k);
        if (!kind) continue;
        left.delete(k);
        group.set(k, kind);
        queue.push(k);
      }
    }
    out.push(group);
  }
  return out;
}

const place = (cells: Map<string, 's' | 'r'>): { gridX: number; gridZ: number; pool: PoolShape } => {
  const at = [...cells.keys()].map(parse);
  const gridX = Math.min(...at.map((c) => c.x));
  const gridZ = Math.min(...at.map((c) => c.z));
  const pool: PoolShape = {};
  for (const [k, kind] of cells) {
    const c = parse(k);
    pool[cellKey(c.x - gridX, c.z - gridZ)] = kind;
  }
  return { gridX, gridZ, pool };
};

/** Digs new cells; a pool that touches them grows, two of them run together */
export function digPool(
  furniture: PlacedFurniture[],
  cells: Cell[],
  kind: 's' | 'r',
  color: string,
  newId: string
): PlacedFurniture[] {
  const next = new Map(cells.map((c) => [cellKey(c.x, c.z), kind] as const));
  const near = new Set(cells.flatMap((c) => [cellKey(c.x, c.z), ...NEIGHBOURS.map(([dx, dz]) => cellKey(c.x + dx, c.z + dz))]));
  const joined = furniture.filter((f) => f.catalogId === POOL_ID && cellsOf(f).some((c) => near.has(cellKey(c.x, c.z))));
  for (const f of joined)
    for (const [k, was] of Object.entries(shapeOf(f))) {
      const c = parse(k);
      next.set(cellKey(c.x + f.gridX, c.z + f.gridZ), was);
    }
  const main = joined[0];
  const pool: PlacedFurniture = {
    ...(main ?? { instanceId: newId, catalogId: POOL_ID }),
    color,
    rotation: 0,
    ...place(next),
  };
  return [...furniture.filter((f) => !joined.includes(f)), pool];
}

/** Fills cells in again; what is left may fall into several pools */
export function fillPool(furniture: PlacedFurniture[], cells: Cell[], newId: string): PlacedFurniture[] {
  const gone = new Set(cells.map((c) => cellKey(c.x, c.z)));
  return furniture.flatMap((f) => {
    if (f.catalogId !== POOL_ID) return [f];
    const own = cellsOf(f);
    if (!own.some((c) => gone.has(cellKey(c.x, c.z)))) return [f];
    const shape = shapeOf(f);
    const rest = new Map(
      own
        .filter((c) => !gone.has(cellKey(c.x, c.z)))
        .map((c) => [cellKey(c.x, c.z), shape[cellKey(c.x - f.gridX, c.z - f.gridZ)]] as const)
    );
    return groups(rest).map((g, i) => ({
      ...f,
      instanceId: i ? `${newId}_${i}` : f.instanceId,
      rotation: 0 as const,
      ...place(g),
    }));
  });
}

/**
 * After the pools changed: ladders and rings travel with a pool that was moved, and what has lost its
 * water is taken away and paid back.
 */
export function settlePools(
  before: PlacedFurniture[],
  after: PlacedFurniture[]
): { furniture: PlacedFurniture[]; lost: PlacedFurniture[]; refund: number } {
  if (before === after || !(before.some((f) => f.catalogId === POOL_ID) || after.some((f) => isPoolThing(f.catalogId))))
    return { furniture: after, lost: [], refund: 0 };
  const old = waterCells({ furniture: before });
  const oldById = new Map(before.map((f) => [f.instanceId, f]));
  const nowById = new Map(after.map((f) => [f.instanceId, f]));
  const dry = new Set<string>();
  const moved = after.map((f) => {
    if (!isPoolThing(f.catalogId) || oldById.get(f.instanceId) !== f) return f;
    const was = poolAt(old, f.catalogId, f.gridX, f.gridZ, f.rotation);
    const now = was && nowById.get(was.instanceId);
    if (!was || !now || now.pool !== was.pool || (now.gridX === was.gridX && now.gridZ === was.gridZ)) return f;
    return { ...f, gridX: f.gridX + now.gridX - was.gridX, gridZ: f.gridZ + now.gridZ - was.gridZ };
  });
  const water = waterCells({ furniture: moved });
  const taken = new Set<string>();
  for (const f of moved)
    if (!isPoolThing(f.catalogId) && !CATALOG_MAP[f.catalogId]?.isCeiling && CATALOG_MAP[f.catalogId]?.layer !== 'wall')
      for (const c of cellsOf(f)) if (f.catalogId !== POOL_ID) taken.add(cellKey(c.x, c.z));
  for (const f of moved) {
    if (!isPoolThing(f.catalogId)) continue;
    const cells = cellsOf(f);
    if (!poolAt(water, f.catalogId, f.gridX, f.gridZ, f.rotation) || cells.some((c) => taken.has(cellKey(c.x, c.z))))
      dry.add(f.instanceId);
    else for (const c of cells) taken.add(cellKey(c.x, c.z));
  }
  const lost = moved.filter((f) => dry.has(f.instanceId));
  return {
    furniture: lost.length ? moved.filter((f) => !dry.has(f.instanceId)) : moved,
    lost,
    refund: lost.reduce((n, f) => n + refundOf(f), 0),
  };
}

/** A shape out of somebody's house code */
export function readShape(v: unknown): PoolShape | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const entries = Object.entries(v as Record<string, unknown>).filter(([k]) => /^\d{1,2},\d{1,2}$/.test(k));
  if (!entries.length || entries.length > 400) return undefined;
  return Object.fromEntries(entries.map(([k, kind]) => [k, kind === 'r' ? 'r' : 's']));
}
