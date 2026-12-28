/**
 * The second floor. Its cells are ordinary grid cells that lie UP_DX to the east of the ones they
 * stand on: walls, furniture, rooms and Sims up there use the same code as everything else, and only
 * the picture (three/) lifts them back over the house. The one way between the two is the stairs.
 */
import type { HouseLayout, PlacedFurniture, RoofSection } from '../types/game';
import { LOT, UP_DX } from './lot';

export { UP_DX };
/** Height of the second floor over the first */
export const UP_Y = 2.6;
/** What a new second floor costs: per cell of floor and per piece of wall */
export const UP_FLOOR_PRICE = 45;
export const UP_WALL_PRICE = 30;

const BORDER = (LOT.maxX + LOT.minX + UP_DX) / 2;
export const isUp = (x: number): boolean => x >= BORDER;
/** The same place on the ground plan */
export const flat = (x: number): number => (isUp(x) ? x - UP_DX : x);
export const lotAt = (up: boolean) =>
  up ? { ...LOT, minX: LOT.minX + UP_DX, maxX: LOT.maxX + UP_DX } : { ...LOT };

type Cell = { x: number; z: number };
const at = (key: string): Cell => {
  const [x, z] = key.split(',').map(Number);
  return { x, z };
};

const upCells = new WeakMap<HouseLayout['floorTiles'], Set<string>>();
/** Cells of the second floor that have a floor */
export function upperFloor(house: Pick<HouseLayout, 'floorTiles'>): Set<string> {
  let cells = upCells.get(house.floorTiles);
  if (!cells) {
    cells = new Set(Object.keys(house.floorTiles).filter((k) => isUp(at(k).x)));
    upCells.set(house.floorTiles, cells);
  }
  return cells;
}
export const hasUpper = (house: Pick<HouseLayout, 'floorTiles'>): boolean => upperFloor(house).size > 0;

export const isStairs = (catalogId: string): boolean => catalogId.startsWith('stairs_');
export const STAIRS_LENGTH = 3;

const FRONT: Array<[number, number]> = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

export interface Stairs {
  id: string;
  /** Cells the steps stand on */
  cells: Cell[];
  /** From the top to the bottom */
  dir: [number, number];
  /** Where they are entered below, and where they end above */
  bottom: Cell;
  top: Cell;
  /** Middle of the lowest and of the highest step edge, both on the ground plan */
  foot: Cell;
  head: Cell;
}

export function stairsFrom(f: Pick<PlacedFurniture, 'instanceId' | 'gridX' | 'gridZ' | 'rotation'>): Stairs {
  const dir = FRONT[f.rotation];
  const along = f.rotation % 2 === 0;
  const cells = Array.from({ length: STAIRS_LENGTH }, (_, i) => ({ x: f.gridX + (along ? 0 : i), z: f.gridZ + (along ? i : 0) }));
  if (dir[0] + dir[1] < 0) cells.reverse();
  // cells[0] is the highest step now
  const first = cells[0];
  const last = cells[STAIRS_LENGTH - 1];
  return {
    id: f.instanceId,
    cells,
    dir,
    bottom: { x: last.x + dir[0], z: last.z + dir[1] },
    top: { x: first.x - dir[0] + UP_DX, z: first.z - dir[1] },
    foot: { x: last.x + 0.5 + dir[0] / 2, z: last.z + 0.5 + dir[1] / 2 },
    head: { x: first.x + 0.5 - dir[0] / 2, z: first.z + 0.5 - dir[1] / 2 },
  };
}

const stairsMemo = new WeakMap<PlacedFurniture[], Stairs[]>();
export function stairsOf(house: Pick<HouseLayout, 'furniture'>): Stairs[] {
  let list = stairsMemo.get(house.furniture);
  if (!list) {
    list = house.furniture.filter((f) => isStairs(f.catalogId) && !isUp(f.gridX)).map(stairsFrom);
    stairsMemo.set(house.furniture, list);
  }
  return list;
}

/** The stairs somebody is on, and how far up (0 at the foot, 1 at the head) */
export function onStairs(house: Pick<HouseLayout, 'furniture'>, x: number, z: number): { stairs: Stairs; t: number } | null {
  if (isUp(x)) return null;
  for (const s of stairsOf(house)) {
    if (!s.cells.some((c) => x >= c.x - 0.01 && x <= c.x + 1.01 && z >= c.z - 0.01 && z <= c.z + 1.01)) continue;
    const t = ((s.foot.x - x) * s.dir[0] + (s.foot.z - z) * s.dir[1]) / STAIRS_LENGTH;
    return { stairs: s, t: Math.max(0, Math.min(1, t)) };
  }
  return null;
}

/** Cells of the lower floor that are enclosed by walls (the house, not the yard) */
function groundRooms(house: Pick<HouseLayout, 'walls'>): Set<string> {
  const walls = new Set(house.walls.map((w) => `${w.orientation},${w.x},${w.z}`));
  const out = new Set<string>();
  const queue: Cell[] = [{ x: LOT.minX - 1, z: LOT.minZ - 1 }];
  out.add(`${LOT.minX - 1},${LOT.minZ - 1}`);
  while (queue.length) {
    const { x, z } = queue.pop()!;
    const go = (nx: number, nz: number, wall: string) => {
      const k = `${nx},${nz}`;
      if (nx < LOT.minX - 1 || nz < LOT.minZ - 1 || nx > LOT.maxX || nz > LOT.maxZ || out.has(k) || walls.has(wall)) return;
      out.add(k);
      queue.push({ x: nx, z: nz });
    };
    go(x + 1, z, `v,${x + 1},${z}`);
    go(x - 1, z, `v,${x},${z}`);
    go(x, z + 1, `h,${x},${z + 1}`);
    go(x, z - 1, `h,${x},${z}`);
  }
  const rooms = new Set<string>();
  for (let x = LOT.minX; x < LOT.maxX; x++)
    for (let z = LOT.minZ; z < LOT.maxZ; z++) if (!out.has(`${x},${z}`)) rooms.add(`${x},${z}`);
  return rooms;
}

/** Where the second floor may have a floor: over rooms, and one step out from them (a balcony) */
export function upperGround(house: Pick<HouseLayout, 'walls' | 'furniture'>): Set<string> {
  const rooms = groundRooms(house);
  const open = new Set(stairsOf(house).flatMap((s) => s.cells.map((c) => `${c.x},${c.z}`)));
  const ok = new Set<string>();
  for (const k of rooms) {
    const { x, z } = at(k);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const [cx, cz] = [x + dx, z + dz];
        if (cx < LOT.minX || cz < LOT.minZ || cx >= LOT.maxX || cz >= LOT.maxZ || open.has(`${cx},${cz}`)) continue;
        ok.add(`${cx + UP_DX},${cz}`);
      }
  }
  return ok;
}

/** Everything that does not hold together, by what it is about */
function faults(house: HouseLayout): Map<string, string> {
  const bad = new Map<string, string>();
  const floor = upperFloor(house);
  const stairs = stairsOf(house);
  const upWalls = house.walls.filter((w) => isUp(w.x));
  const upThings = house.furniture.filter((f) => isUp(f.gridX));
  if (!floor.size && !stairs.length && !upWalls.length && !upThings.length) return bad;
  const ground = upperGround(house);
  for (const k of floor) if (!ground.has(k)) bad.set(`f${k}`, 'Другому поверху тут нема на що спертися: під ним мають бути кімнати');
  const open = new Set(stairs.flatMap((s) => s.cells.map((c) => `${c.x + UP_DX},${c.z}`)));
  for (const w of upWalls) {
    const a = w.orientation === 'h' ? `${w.x},${w.z - 1}` : `${w.x - 1},${w.z}`;
    const b = `${w.x},${w.z}`;
    if (!floor.has(a) && !floor.has(b) && !open.has(a) && !open.has(b)) bad.set(w.id, 'Стіна другого поверху має стояти на його підлозі');
    if (open.has(a) && open.has(b)) bad.set(`o${w.id}`, 'Тут прохід сходів');
  }
  for (const f of upThings) if (!floor.has(`${f.gridX},${f.gridZ}`)) bad.set(`u${f.instanceId}`, 'Спершу приберіть звідси меблі');
  const walls = new Map(house.walls.map((w) => [w.id, w]));
  const wallBetween = (a: Cell, b: Cell) =>
    walls.get(a.x === b.x ? `h_${a.x}_${Math.max(a.z, b.z)}` : `v_${Math.max(a.x, b.x)}_${a.z}`);
  for (const s of stairs) {
    if (!floor.has(`${s.top.x},${s.top.z}`)) bad.set(`t${s.id}`, 'Сходи мають виходити на підлогу другого поверху');
    const last = { x: s.cells[0].x + UP_DX, z: s.cells[0].z };
    if (wallBetween(last, s.top) || wallBetween(s.cells[STAIRS_LENGTH - 1], s.bottom)) bad.set(`w${s.id}`, 'Тут прохід сходів');
  }
  return bad;
}

/** Is this cell needed to get on or off the stairs? */
export function isLanding(house: Pick<HouseLayout, 'furniture'>, x: number, z: number, ignoreId?: string): boolean {
  return stairsOf(house).some(
    (s) => s.id !== ignoreId && ((s.top.x === x && s.top.z === z) || (s.bottom.x === x && s.bottom.z === z))
  );
}

/**
 * After every change of the house: opens the floor over new stairs, closes it where stairs went, and
 * says why the change cannot stay if something would now hang in the air.
 */
export function settleLevels(before: HouseLayout, after: HouseLayout): { house: HouseLayout; problem?: string } {
  if (before === after) return { house: after };
  const old = stairsOf(before);
  const now = stairsOf(after);
  if (!hasUpper(before) && !hasUpper(after) && !now.length && !after.walls.some((w) => isUp(w.x))) return { house: after };
  let house = after;
  const floor = upperFloor(after);
  const open = new Set(now.flatMap((s) => s.cells.map((c) => `${c.x + UP_DX},${c.z}`)));
  const closed = old.flatMap((s) => s.cells.map((c) => `${c.x + UP_DX},${c.z}`)).filter((k) => !open.has(k) && !floor.has(k));
  if (floor.size && (closed.length || [...open].some((k) => floor.has(k)))) {
    const tiles = { ...after.floorTiles };
    const patch = old.map((s) => after.floorTiles[`${s.top.x},${s.top.z}`]).find(Boolean) ?? tiles[[...floor][0]];
    const kept = old.every((s) => now.some((n) => n.id === s.id)) || now.length <= old.length;
    if (kept) for (const k of closed) tiles[k] = patch;
    for (const k of open) delete tiles[k];
    house = { ...after, floorTiles: tiles };
  }
  const was = faults(before);
  for (const [key, why] of faults(house)) if (!was.has(key)) return { house: before, problem: why };
  return { house };
}

/** Why stairs cannot stand here (nothing when they can) */
export function stairsProblem(
  house: HouseLayout,
  gridX: number,
  gridZ: number,
  rotation: 0 | 1 | 2 | 3,
  ignoreId?: string
): string | undefined {
  if (isUp(gridX)) return 'Сходи ставлять на першому поверсі';
  const floor = upperFloor(house);
  if (!floor.size) return 'Спершу додайте другий поверх';
  const s = stairsFrom({ instanceId: '_', gridX, gridZ, rotation });
  const holes = new Set(
    stairsOf(house)
      .filter((o) => o.id === ignoreId)
      .flatMap((o) => o.cells.map((c) => `${c.x + UP_DX},${c.z}`))
  );
  const there = (c: Cell) => floor.has(`${c.x},${c.z}`) || holes.has(`${c.x},${c.z}`);
  if (!there(s.top) || !s.cells.every((c) => there({ x: c.x + UP_DX, z: c.z }))) return 'Сходи мають виходити на підлогу другого поверху';
  const walls = new Set(house.walls.map((w) => w.id));
  const between = (a: Cell, b: Cell) => walls.has(a.x === b.x ? `h_${a.x}_${Math.max(a.z, b.z)}` : `v_${Math.max(a.x, b.x)}_${a.z}`);
  const above = s.cells.map((c) => ({ x: c.x + UP_DX, z: c.z }));
  if (above.some((c, i) => between(c, i === 0 ? s.top : above[i - 1])) || between(s.cells[STAIRS_LENGTH - 1], s.bottom))
    return 'Стіна закриває прохід до сходів';
  return undefined;
}

const outerEdges = (cells: Set<string>) => {
  const edges: Array<{ id: string; x: number; z: number; orientation: 'h' | 'v' }> = [];
  for (const k of cells) {
    const { x, z } = at(k);
    const add = (orientation: 'h' | 'v', ex: number, ez: number) => edges.push({ id: `${orientation}_${ex}_${ez}`, x: ex, z: ez, orientation });
    if (!cells.has(`${x},${z - 1}`)) add('h', x, z);
    if (!cells.has(`${x},${z + 1}`)) add('h', x, z + 1);
    if (!cells.has(`${x - 1},${z}`)) add('v', x, z);
    if (!cells.has(`${x + 1},${z}`)) add('v', x + 1, z);
  }
  return edges;
};

/** A second floor over all rooms, with the same outside walls and windows as below */
export function buildSecondFloor(house: HouseLayout): { house: HouseLayout; cost: number } | null {
  const rooms = groundRooms(house);
  if (rooms.size < 6 || hasUpper(house)) return null;
  const cells = new Set([...rooms].map((k) => `${at(k).x + UP_DX},${at(k).z}`));
  const count = new Map<string, number>();
  for (const k of rooms) {
    const tile = house.floorTiles[k];
    if (tile) count.set(tile, (count.get(tile) ?? 0) + 1);
  }
  const tile = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'oak';
  const below = new Map(house.walls.map((w) => [w.id, w]));
  const walls: HouseLayout['walls'] = outerEdges(cells).map((e, i) => {
    const under = below.get(`${e.orientation}_${e.x - UP_DX}_${e.z}`);
    const windowed = under?.opening === 'window' || (under?.opening === 'door' && i % 2 === 0);
    return {
      ...e,
      opening: windowed ? 'window' : 'none',
      ...(under?.opening === 'window' && under.openingColor ? { openingColor: under.openingColor } : {}),
      ...(under?.coatA ? { coatA: under.coatA } : {}),
      ...(under?.coatB ? { coatB: under.coatB } : {}),
    };
  });
  // The roof goes up with the walls
  const over = (r: RoofSection) => {
    let n = 0;
    for (let x = r.minX; x < r.maxX; x++) for (let z = r.minZ; z < r.maxZ; z++) if (rooms.has(`${x},${z}`)) n++;
    return n > 0;
  };
  const roofSections = house.roofSections?.map((r) => (over(r) ? { ...r, minX: r.minX + UP_DX, maxX: r.maxX + UP_DX } : r));
  return {
    house: {
      ...house,
      floorTiles: { ...house.floorTiles, ...Object.fromEntries([...cells].map((k) => [k, tile])) },
      walls: [...house.walls, ...walls],
      ...(roofSections ? { roofSections } : {}),
    },
    cost: cells.size * UP_FLOOR_PRICE + walls.length * UP_WALL_PRICE,
  };
}

/** Takes the whole second floor away; what stood there is returned to be sold */
export function removeSecondFloor(house: HouseLayout): { house: HouseLayout; things: PlacedFurniture[]; refund: number } {
  const things = house.furniture.filter((f) => isUp(f.gridX) || isStairs(f.catalogId));
  const gone = new Set(things.map((f) => f.instanceId));
  const upWalls = house.walls.filter((w) => isUp(w.x));
  const roofSections = house.roofSections?.map((r) => (isUp(r.minX) ? { ...r, minX: r.minX - UP_DX, maxX: r.maxX - UP_DX } : r));
  const lost = new Set(upWalls.map((w) => w.id));
  return {
    house: {
      ...house,
      floorTiles: Object.fromEntries(Object.entries(house.floorTiles).filter(([k]) => !isUp(at(k).x))),
      walls: house.walls.filter((w) => !lost.has(w.id)),
      furniture: house.furniture.filter((f) => !gone.has(f.instanceId)),
      ...(roofSections ? { roofSections } : {}),
    },
    things,
    refund: Math.round((upperFloor(house).size * UP_FLOOR_PRICE + upWalls.length * UP_WALL_PRICE) / 2),
  };
}

/** Edges of the second floor where somebody could fall: they get a railing by themselves */
export function openEdges(house: HouseLayout): Array<{ x: number; z: number; orientation: 'h' | 'v' }> {
  const floor = upperFloor(house);
  if (!floor.size) return [];
  const walls = new Set(house.walls.map((w) => w.id));
  const ways = new Set(
    stairsOf(house).map((s) => {
      const c = { x: s.cells[0].x + UP_DX, z: s.cells[0].z };
      return c.x === s.top.x ? `h_${c.x}_${Math.max(c.z, s.top.z)}` : `v_${Math.max(c.x, s.top.x)}_${c.z}`;
    })
  );
  return outerEdges(floor).filter((e) => !walls.has(e.id) && !ways.has(e.id));
}
