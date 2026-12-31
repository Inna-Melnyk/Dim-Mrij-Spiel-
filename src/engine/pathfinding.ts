import { isTv } from './layers';
import { workSpot } from '../data/workSpots';
import { hasBack } from './finePlace';
import { workPlace } from './standing';
import { snowmenOf } from './snowmen';
import { chairsAt, isTable, underDesk } from './tables';
import { CATALOG_MAP } from '../data/catalog';
import { HouseLayout, PlacedFurniture } from '../types/game';
import { flat, hasUpper, isUp, lotAt, onStairs, stairsOf, UP_DX, upperFloor, type Stairs } from './levels';
import { LOT, LOT_GATE_CELL } from './lot';
import { cellsOf, gapsOf, isWater, poolOf, POOL_FLOAT_IDS, shapeOf, shapeSize } from './pool';

export interface GridPoint {
  x: number;
  z: number;
}

export interface NavGrid {
  minX: number;
  minZ: number;
  w: number; // cells along X
  d: number; // cells along Z
  blocked: boolean[]; // [(z - minZ) * w + (x - minX)]
  hWalls: Set<string>; // solid horizontal wall at "x,z" (blocks (x,z-1) <-> (x,z))
  vWalls: Set<string>; // solid vertical wall at "x,z" (blocks (x-1,z) <-> (x,z))
  hDoors: Set<string>; // doorways in the same places as the walls above
  vDoors: Set<string>;
  /** Stairs by the cells they are entered from */
  stairs: Map<number, Array<{ to: number; stairs: Stairs; up: boolean }>>;
  /** Beside the second floor there is nothing to stand on, not even to squeeze past */
  air: Set<number>;
}

function getFootprint(placed: PlacedFurniture): { w: number; d: number } {
  if (isWater(placed.catalogId)) return shapeSize(shapeOf(placed));
  const item = CATALOG_MAP[placed.catalogId];
  const baseW = item ? item.width : 1;
  const baseD = item ? item.depth : 1;
  const w = placed.rotation % 2 === 0 ? baseW : baseD;
  const d = placed.rotation % 2 === 0 ? baseD : baseW;
  return { w, d };
}

export function buildNavGrid(house: HouseLayout, ignoreFurnitureId?: string): NavGrid {
  const minX = LOT.minX;
  const minZ = LOT.minZ;
  const twoFloors = hasUpper(house);
  const w = LOT.maxX - LOT.minX + (twoFloors ? UP_DX : 0);
  const d = LOT.maxZ - LOT.minZ;
  const blocked = new Array<boolean>(w * d).fill(false);
  const air = new Set<number>();
  if (twoFloors) {
    const floor = upperFloor(house);
    for (let x = LOT.maxX; x < minX + w; x++)
      for (let z = minZ; z < minZ + d; z++) if (!floor.has(`${x},${z}`)) {
        blocked[(z - minZ) * w + (x - minX)] = true;
        air.add((z - minZ) * w + (x - minX));
      }
  }

  for (const pf of house.furniture) {
    if (pf.instanceId === ignoreFurnitureId) continue;
    const item = CATALOG_MAP[pf.catalogId];
    if (item?.isWalkable) continue;
    // Pushed under a desk, a chair leaves its cell free
    if (underDesk(house.furniture, pf)) continue;
    for (const { x: cx, z: cz } of cellsOf(pf)) {
      if (cx >= minX && cx < minX + w && cz >= minZ && cz < minZ + d) {
        blocked[(cz - minZ) * w + (cx - minX)] = true;
      }
    }
  }

  for (const m of snowmenOf(house)) blocked[(Math.floor(m.z) - minZ) * w + (Math.floor(m.x) - minX)] = true;

  const hWalls = new Set<string>();
  const vWalls = new Set<string>();
  const hDoors = new Set<string>();
  const vDoors = new Set<string>();
  for (const seg of house.walls) {
    if (seg.opening === 'door') {
      // Doors are passable!
      (seg.orientation === 'h' ? hDoors : vDoors).add(`${seg.x},${seg.z}`);
      continue;
    }
    if (seg.orientation === 'h') {
      hWalls.add(`${seg.x},${seg.z}`);
    } else {
      vWalls.add(`${seg.x},${seg.z}`);
    }
  }

  const nav: NavGrid = { minX, minZ, w, d, blocked, hWalls, vWalls, hDoors, vDoors, stairs: new Map(), air };
  if (twoFloors)
    for (const s of stairsOf(house)) {
      if (!isCellWalkable(nav, s.bottom.x, s.bottom.z) || !isCellWalkable(nav, s.top.x, s.top.z)) continue;
      const [a, b] = [navIdx(nav, s.bottom.x, s.bottom.z), navIdx(nav, s.top.x, s.top.z)];
      nav.stairs.set(a, [...(nav.stairs.get(a) ?? []), { to: b, stairs: s, up: true }]);
      nav.stairs.set(b, [...(nav.stairs.get(b) ?? []), { to: a, stairs: s, up: false }]);
    }
  return nav;
}

function inNav(nav: NavGrid, cx: number, cz: number): boolean {
  return cx >= nav.minX && cz >= nav.minZ && cx < nav.minX + nav.w && cz < nav.minZ + nav.d;
}

function navIdx(nav: NavGrid, cx: number, cz: number): number {
  return (cz - nav.minZ) * nav.w + (cx - nav.minX);
}

function navCellX(nav: NavGrid, idx: number): number {
  return (idx % nav.w) + nav.minX;
}

function navCellZ(nav: NavGrid, idx: number): number {
  return Math.floor(idx / nav.w) + nav.minZ;
}

export function isCellWalkable(nav: NavGrid, cx: number, cz: number): boolean {
  if (!inNav(nav, cx, cz)) return false;
  return !nav.blocked[navIdx(nav, cx, cz)];
}

export function canCrossOrthogonal(
  nav: NavGrid,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): boolean {
  if (x2 === x1 && z2 === z1 + 1) {
    return !nav.hWalls.has(`${x1},${z2}`);
  }
  if (x2 === x1 && z2 === z1 - 1) {
    return !nav.hWalls.has(`${x1},${z1}`);
  }
  if (x2 === x1 + 1 && z2 === z1) {
    return !nav.vWalls.has(`${x2},${z1}`);
  }
  if (x2 === x1 - 1 && z2 === z1) {
    return !nav.vWalls.has(`${x1},${z1}`);
  }
  return false;
}

function canStep(nav: NavGrid, x1: number, z1: number, x2: number, z2: number): boolean {
  if (!isCellWalkable(nav, x2, z2)) return false;
  const dx = x2 - x1;
  const dz = z2 - z1;
  if (Math.abs(dx) + Math.abs(dz) === 1) {
    return canCrossOrthogonal(nav, x1, z1, x2, z2);
  }
  if (Math.abs(dx) === 1 && Math.abs(dz) === 1) {
    // Prevent corner cutting through furniture or solid walls!
    const sideAOk =
      isCellWalkable(nav, x1 + dx, z1) &&
      canCrossOrthogonal(nav, x1, z1, x1 + dx, z1) &&
      canCrossOrthogonal(nav, x1 + dx, z1, x2, z2);
    const sideBOk =
      isCellWalkable(nav, x1, z1 + dz) &&
      canCrossOrthogonal(nav, x1, z1, x1, z1 + dz) &&
      canCrossOrthogonal(nav, x1, z1 + dz, x2, z2);
    return sideAOk && sideBOk;
  }
  return false;
}

/** Every cell that can be walked to from here without touching furniture or walls ("x,z") */
function floodFrom(nav: NavGrid, cell: { x: number; z: number }): Set<string> {
  const seen = new Set([`${cell.x},${cell.z}`]);
  const queue = [cell];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    const next = (nav.stairs.get(navIdx(nav, c.x, c.z)) ?? []).map((l) => ({ x: navCellX(nav, l.to), z: navCellZ(nav, l.to) }));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (canStep(nav, c.x, c.z, c.x + dx, c.z + dz)) next.push({ x: c.x + dx, z: c.z + dz });
    for (const n of next) {
      const key = `${n.x},${n.z}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(n);
    }
  }
  return seen;
}

export function reachableFrom(house: HouseLayout, x: number, z: number): Set<string> {
  const nav = buildNavGrid(house);
  return floodFrom(nav, findNearestWalkableCell(nav, x, z));
}

/** Can somebody who gets to these cells use this piece of furniture? */
export function reachesFurniture(house: HouseLayout, placed: PlacedFurniture, cells: Set<string>): boolean {
  const carrier = placed.on && house.furniture.find((f) => f.instanceId === placed.on!.id);
  if (carrier) return reachesFurniture(house, carrier, cells);
  if (CATALOG_MAP[placed.catalogId]?.isWalkable && !isTv(placed.catalogId)) return cellsOf(placed).some((c) => cells.has(`${c.x},${c.z}`));
  const at = findWalkableInteractionSpot(house, placed, undefined, undefined, cells);
  if (cells.has(`${Math.floor(at.x)},${Math.floor(at.z)}`)) return true;
  // Chairs all around a table: whoever gets to a chair gets to the table
  const chairs = isTable(placed.catalogId) ? chairsAt(house.furniture, placed.instanceId) : [];
  return chairs.some((id) => reachesFurniture(house, house.furniture.find((f) => f.instanceId === id)!, cells));
}

/** The nearest free cell that can be reached from `from` without crossing a wall or leaving through a door. */
function nearestInRoom(nav: NavGrid, from: Array<[number, number]>, x: number, z: number): { x: number; z: number } | null {
  const seen = new Set(from.map(([cx, cz]) => navIdx(nav, cx, cz)));
  let ring = from;
  for (let step = 0; step < 6 && ring.length > 0; step++) {
    const next: Array<[number, number]> = [];
    let best: { x: number; z: number } | null = null;
    let bestDist = Infinity;
    for (const [cx, cz] of ring) {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (!inNav(nav, nx, nz) || seen.has(navIdx(nav, nx, nz))) continue;
        if (!canCrossOrthogonal(nav, cx, cz, nx, nz) || crossesDoor(nav, cx, cz, nx, nz)) continue;
        seen.add(navIdx(nav, nx, nz));
        next.push([nx, nz]);
        const dist = Math.hypot(nx + 0.5 - x, nz + 0.5 - z);
        if (isCellWalkable(nav, nx, nz) && dist < bestDist) {
          bestDist = dist;
          best = { x: nx, z: nz };
        }
      }
    }
    if (best) return best;
    ring = next;
  }
  return null;
}

/** Is there a doorway between two neighbouring cells? */
function crossesDoor(nav: NavGrid, x1: number, z1: number, x2: number, z2: number): boolean {
  return x1 === x2 ? nav.hDoors.has(`${x1},${Math.max(z1, z2)}`) : nav.vDoors.has(`${Math.max(x1, x2)},${z1}`);
}

export function findNearestWalkableCell(
  nav: NavGrid,
  startX: number,
  startZ: number
): { x: number; z: number } {
  const sx = Math.max(nav.minX, Math.min(nav.minX + nav.w - 1, Math.floor(startX)));
  const sz = Math.max(nav.minZ, Math.min(nav.minZ + nav.d - 1, Math.floor(startZ)));
  if (isCellWalkable(nav, sx, sz)) return { x: sx, z: sz };

  // Look around without passing a wall first, so nobody ends up on the other side of the house
  const inRoom = nearestInRoom(nav, [[sx, sz]], startX, startZ);
  if (inRoom) return inRoom;

  let best: { x: number; z: number } | null = null;
  let bestDist = Infinity;
  for (let r = 1; r <= 4; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const cx = sx + dx;
        const cz = sz + dz;
        if (!isCellWalkable(nav, cx, cz)) continue;
        const dist = Math.hypot(cx + 0.5 - startX, cz + 0.5 - startZ);
        if (dist < bestDist) {
          bestDist = dist;
          best = { x: cx, z: cz };
        }
      }
    }
    if (best) return best;
  }
  return { x: sx, z: sz };
}

const DIRS: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

/**
 * Computes a collision-free A* path around all furniture footprints and solid walls.
 * Returns world coordinates [{x, z}, ...] to follow cleanly.
 */
export function findPathWorld(
  house: HouseLayout,
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  ignoreFurnitureId?: string,
  /** Only a free way counts; otherwise somebody shut in by furniture may squeeze out past it */
  strict = false
): GridPoint[] {
  // Turning round halfway up: on to the end of the stairs that lies nearer to the goal
  const climbing = onStairs(house, fromX, fromZ);
  if (climbing && hasUpper(house)) {
    const { foot, head, top, bottom } = climbing.stairs;
    const end = isUp(toX) ? top : bottom;
    const start = isUp(toX) ? [head, { x: head.x + UP_DX, z: head.z }] : [foot];
    return [...start, ...findPathWorld(house, end.x + 0.5, end.z + 0.5, toX, toZ, ignoreFurnitureId, strict)];
  }
  const nav = buildNavGrid(house, ignoreFurnitureId);
  /** Straight-line guess; the other floor is at least one flight of stairs away */
  const guess = (cx: number, cz: number) =>
    Math.hypot(flat(goalCell.x) - flat(cx), goalCell.z - cz) + (isUp(goalCell.x) === isUp(cx) ? 0 : 3);
  const startCell = findNearestWalkableCell(nav, fromX, fromZ);
  const goalCell = findNearestWalkableCell(nav, toX, toZ);

  if (startCell.x === goalCell.x && startCell.z === goalCell.z) {
    const targetX = isCellWalkable(nav, Math.floor(toX), Math.floor(toZ))
      ? Math.max(nav.minX + 0.35, Math.min(nav.minX + nav.w - 0.35, toX))
      : goalCell.x + 0.5;
    const targetZ = isCellWalkable(nav, Math.floor(toX), Math.floor(toZ))
      ? Math.max(nav.minZ + 0.35, Math.min(nav.minZ + nav.d - 0.35, toZ))
      : goalCell.z + 0.5;
    return [{ x: targetX, z: targetZ }];
  }

  const total = nav.w * nav.d;
  const startIdx = navIdx(nav, startCell.x, startCell.z);
  const goalIdx = navIdx(nav, goalCell.x, goalCell.z);
  let found = false;
  let closestIdx = startIdx;
  let cameFrom = new Int32Array(0);

  // Only out of a corner with no way to the gate, never into one
  const shutIn = () => {
    const gate = findNearestWalkableCell(nav, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5);
    return !floodFrom(nav, startCell).has(`${gate.x},${gate.z}`);
  };
  for (const squeeze of [false, true]) {
    if (squeeze && (strict || !shutIn())) break;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const openList: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = guess(startCell.x, startCell.z);
  inOpen[startIdx] = 1;

  closestIdx = startIdx;
  let closestH = fScore[startIdx];

  while (openList.length > 0) {
    // Pick lowest fScore node in openList (the lot grid is only a few hundred nodes -> fast)
    let bestPos = 0;
    let cur = openList[0];
    let bestF = fScore[cur];
    for (let i = 1; i < openList.length; i++) {
      const idx = openList[i];
      if (fScore[idx] < bestF) {
        bestF = fScore[idx];
        cur = idx;
        bestPos = i;
      }
    }

    if (cur === goalIdx) {
      found = true;
      break;
    }

    openList.splice(bestPos, 1);
    inOpen[cur] = 0;
    closed[cur] = 1;

    const cx = navCellX(nav, cur);
    const cz = navCellZ(nav, cur);
    const curH = guess(cx, cz);
    if (curH < closestH) {
      closestH = curH;
      closestIdx = cur;
    }

    for (const link of nav.stairs.get(cur) ?? []) {
      if (closed[link.to]) continue;
      const g = gScore[cur] + 7;
      if (g >= gScore[link.to]) continue;
      cameFrom[link.to] = cur;
      gScore[link.to] = g;
      fScore[link.to] = g + guess(navCellX(nav, link.to), navCellZ(nav, link.to));
      if (!inOpen[link.to]) {
        openList.push(link.to);
        inOpen[link.to] = 1;
      }
    }

    for (const [dx, dz, cost] of DIRS) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inNav(nav, nx, nz)) continue;
      const nIdx = navIdx(nav, nx, nz);
      if (closed[nIdx]) continue;
      const free = canStep(nav, cx, cz, nx, nz);
      if (!free && !(squeeze && cost === 1 && !nav.air.has(nIdx) && canCrossOrthogonal(nav, cx, cz, nx, nz))) continue;

      const tentativeG = gScore[cur] + (free ? cost : cost + 9);
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + guess(nx, nz);
        if (!inOpen[nIdx]) {
          openList.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

    if (found) break;
  }

  const endIdx = found ? goalIdx : closestIdx;
  const cells: Array<{ x: number; z: number }> = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    cells.push({ x: navCellX(nav, trace), z: navCellZ(nav, trace) });
    trace = cameFrom[trace];
  }
  cells.reverse();

  if (cells.length === 0) {
    return [{ x: startCell.x + 0.5, z: startCell.z + 0.5 }];
  }

  // Track door edges so we always preserve entry/exit waypoints centered on every doorway
  const doorH = new Set<string>();
  const doorV = new Set<string>();
  for (const w of house.walls) {
    if (w.opening === 'door') {
      if (w.orientation === 'h') doorH.add(`${w.x},${w.z}`);
      else doorV.add(`${w.x},${w.z}`);
    }
  }
  const throughDoor = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
    if (a.x === b.x && b.z === a.z + 1) return doorH.has(`${a.x},${b.z}`);
    if (a.x === b.x && b.z === a.z - 1) return doorH.has(`${a.x},${a.z}`);
    if (a.z === b.z && b.x === a.x + 1) return doorV.has(`${b.x},${a.z}`);
    if (a.z === b.z && b.x === a.x - 1) return doorV.has(`${a.x},${a.z}`);
    return false;
  };

  // Convert cells to world centers; simplify collinear intermediate waypoints except around doorways
  const rawPts: GridPoint[] = cells.map((c) => ({ x: c.x + 0.5, z: c.z + 0.5 }));
  if (found && isCellWalkable(nav, Math.floor(toX), Math.floor(toZ))) {
    // Clamp final point slightly within the goal cell so Sim doesn't clip edges
    const lastCell = cells[cells.length - 1];
    const cx = Math.max(lastCell.x + 0.25, Math.min(lastCell.x + 0.75, toX));
    const cz = Math.max(lastCell.z + 0.25, Math.min(lastCell.z + 0.75, toZ));
    rawPts[rawPts.length - 1] = { x: cx, z: cz };
  }

  /** Steps from the cell before this one, when they lie on the stairs */
  const climb = (i: number): GridPoint[] => {
    const a = i === 0 ? startCell : cells[i - 1];
    if (!cells[i] || isUp(a.x) === isUp(cells[i].x)) return [];
    const link = nav.stairs.get(navIdx(nav, a.x, a.z))?.find((l) => l.to === navIdx(nav, cells[i].x, cells[i].z));
    if (!link) return [];
    const { foot, head } = link.stairs;
    const above = { x: head.x + UP_DX, z: head.z };
    const steps = link.up ? [foot, head, above] : [above, head, foot];
    return i === 0 ? [{ x: a.x + 0.5, z: a.z + 0.5 }, ...steps] : steps;
  };
  const simplified: GridPoint[] = [];
  for (let i = 0; i < rawPts.length; i++) {
    const steps = climb(i);
    if (steps.length || climb(i + 1).length) {
      simplified.push(...steps, rawPts[i]);
      continue;
    }
    if (i === 0 || i === rawPts.length - 1) {
      simplified.push(rawPts[i]);
      continue;
    }
    const nearDoor =
      throughDoor(cells[i - 1], cells[i]) || throughDoor(cells[i], cells[i + 1]);
    if (nearDoor) {
      simplified.push(rawPts[i]);
      continue;
    }
    const prev = rawPts[i - 1];
    const curr = rawPts[i];
    const next = rawPts[i + 1];
    const dx1 = Math.sign(curr.x - prev.x);
    const dz1 = Math.sign(curr.z - prev.z);
    const dx2 = Math.sign(next.x - curr.x);
    const dz2 = Math.sign(next.z - curr.z);
    if (dx1 !== dx2 || dz1 !== dz2) {
      simplified.push(curr);
    }
  }

  return simplified;
}

/** The middles of the two yoga mats that lie side by side */
export function yogaMats(placed: PlacedFurniture): [GridPoint, GridPoint] {
  const [x, z] = [placed.gridX + 1, placed.gridZ + 1];
  return placed.rotation % 2 ? [{ x, z: z - 0.47 }, { x, z: z + 0.47 }] : [{ x: x - 0.47, z }, { x: x + 0.47, z }];
}

/**
 * Finds the best unblocked walkable cell right next to a furniture item (preferring its front side),
 * guaranteeing Sims never stand inside walls or neighboring furniture.
 */
export function findWalkableInteractionSpot(
  house: HouseLayout,
  placed: PlacedFurniture,
  fromX?: number,
  fromZ?: number,
  /** Only these cells count, if there are any beside it */
  within?: Set<string>,
  /** What is used stands on this cell of a long top */
  by?: { x: number; z: number }
): GridPoint {
  // A vase on a table is reached where the table is
  const carrier = placed.on && house.furniture.find((f) => f.instanceId === placed.on!.id);
  if (carrier) return findWalkableInteractionSpot(house, carrier, fromX, fromZ, within, { x: placed.gridX, z: placed.gridZ });
  // Whatever floats in the water is reached from the edge of its pool
  if (POOL_FLOAT_IDS.has(placed.catalogId)) {
    const pool = poolOf(house, placed);
    if (pool) return findWalkableInteractionSpot(house, pool, fromX, fromZ, within);
  }
  const isPool = isWater(placed.catalogId);
  const item = CATALOG_MAP[placed.catalogId];
  const { w, d } = getFootprint(placed);

  // Walkable items (rugs, yoga mats) can be stood directly on top of!
  if (item?.isWalkable && !isTv(placed.catalogId)) {
    if (placed.catalogId === 'rug_woven') {
      const [a, b] = yogaMats(placed);
      return Math.hypot(a.x - (fromX ?? a.x), a.z - (fromZ ?? a.z)) <= Math.hypot(b.x - (fromX ?? a.x), b.z - (fromZ ?? a.z)) ? a : b;
    }
    return { x: placed.gridX + w / 2 + (placed.off?.x ?? 0), z: placed.gridZ + d / 2 + (placed.off?.z ?? 0) };
  }

  const nav = buildNavGrid(house);

  // Front direction vector based on rotation: 0->(0,+1), 1->(+1,0), 2->(0,-1), 3->(-1,0)
  const frontDir: [number, number] =
    placed.rotation === 0
      ? [0, 1]
      : placed.rotation === 1
      ? [1, 0]
      : placed.rotation === 2
      ? [0, -1]
      : [-1, 0];

  interface Candidate {
    cx: number;
    cz: number;
    fx: number; // adjacent furniture cell x
    fz: number; // adjacent furniture cell z
    isFront: boolean;
    /** Something beside it reaches into the place where one would stand */
    crowded: boolean;
    /** Behind a doorway: outside the room the furniture stands in */
    away: boolean;
    dist: number;
  }

  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  // At a corner unit one stands in its corner
  const { gap } = workSpot(placed.catalogId);
  const backed = hasBack(placed.catalogId);
  const inside = gapsOf(placed.catalogId, placed.gridX, placed.gridZ, placed.rotation);

  {
    for (const { x: fx, z: fz } of cellsOf(placed)) {
      const neighbors: Array<[number, number]> = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ];
      for (const [nx, nz] of neighbors) {
        const cx = fx + nx;
        const cz = fz + nz;
        if (!isCellWalkable(nav, cx, cz)) continue;
        // Must NOT be separated from the furniture by a solid wall!
        if (!canCrossOrthogonal(nav, fx, fz, cx, cz)) continue;
        const key = `${cx},${cz}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const isFront = inside.length ? inside.some((c) => c.x === cx && c.z === cz) : !isPool && nx === frontDir[0] && nz === frontDir[1];
        const refX = fromX ?? placed.gridX + w / 2;
        const refZ = fromZ ?? placed.gridZ + d / 2;
        const dist = Math.hypot(cx + 0.5 - refX, cz + 0.5 - refZ);
        const crowded = !isPool && !inside.length && !workPlace(house, placed, { w, d }, { x: cx + 0.5 - nx * 0.14, z: cz + 0.5 - nz * 0.14 }, gap);
        candidates.push({ cx, cz, fx, fz, isFront, crowded, away: crossesDoor(nav, fx, fz, cx, cz), dist });
      }
    }
  }

  if (candidates.length > 0) {
    // Stay in the room first, then prefer front-facing walkable cells, then the nearest to the Sim
    candidates.sort((a, b) => {
      if (a.away !== b.away) return a.away ? 1 : -1;
      // What has a front is used from there; a flower pot from wherever there is room
      if (!backed && a.crowded !== b.crowded) return a.crowded ? 1 : -1;
      if (a.isFront !== b.isFront) return a.isFront ? -1 : 1;
      if (a.crowded !== b.crowded) return a.crowded ? 1 : -1;
      const [na, nb] = [a, b].map((c) => !!by && c.fx === by.x && c.fz === by.z);
      if (na !== nb) return na ? -1 : 1;
      return a.dist - b.dist;
    });

    // If Sim position provided, verify reachability for the top candidates
    let chosen = candidates[0];
    if (fromX !== undefined && fromZ !== undefined) {
      within ??= floodFrom(nav, findNearestWalkableCell(nav, fromX, fromZ));
    }
    if (within) chosen = candidates.find((c) => within!.has(`${c.cx},${c.cz}`)) ?? chosen;

    // Nobody watches TV with the nose at the screen: a step back if there is room
    if (isTv(placed.catalogId)) {
      const bx = chosen.cx + (chosen.cx - chosen.fx);
      const bz = chosen.cz + (chosen.cz - chosen.fz);
      if ((!within || within.has(`${bx},${bz}`)) && isCellWalkable(nav, bx, bz) && canCrossOrthogonal(nav, chosen.cx, chosen.cz, bx, bz) && !crossesDoor(nav, chosen.cx, chosen.cz, bx, bz)) {
        return { x: bx + 0.5, z: bz + 0.5 };
      }
    }

    // Pull slightly (0.14m) toward the furniture face while staying well outside its footprint
    const pullX = (chosen.fx - chosen.cx) * 0.14;
    const pullZ = (chosen.fz - chosen.cz) * 0.14;
    return {
      x: chosen.cx + 0.5 + pullX,
      z: chosen.cz + 0.5 + pullZ,
    };
  }

  // Fallback: the nearest free cell of the same room, only then anywhere around
  const centerX = placed.gridX + w / 2;
  const centerZ = placed.gridZ + d / 2;
  const own: Array<[number, number]> = [];
  for (const c of cellsOf(placed)) own.push([c.x, c.z]);
  const near = nearestInRoom(nav, own.filter(([x, z]) => inNav(nav, x, z)), centerX, centerZ) ?? findNearestWalkableCell(nav, centerX, centerZ);
  return { x: near.x + 0.5, z: near.z + 0.5 };
}

export function pickRandomWalkablePoint(
  house: HouseLayout,
  fromX: number,
  fromZ: number
): GridPoint | null {
  const nav = buildNavGrid(house);
  const walkable: GridPoint[] = [];
  const open = floodFrom(nav, findNearestWalkableCell(nav, fromX, fromZ));
  for (let x = 1; x <= 9; x++) {
    for (let z = 1; z <= 9; z++) {
      if (isCellWalkable(nav, x, z) && open.has(`${x},${z}`)) {
        walkable.push({ x: x + 0.5, z: z + 0.5 });
      }
    }
  }
  if (walkable.length === 0) return null;
  for (let tries = 0; tries < 6; tries++) {
    const pick = walkable[Math.floor(Math.random() * walkable.length)];
    const d = Math.hypot(pick.x - fromX, pick.z - fromZ);
    if (d > 1.2 && d < 6.5) return pick;
  }
  return walkable[Math.floor(Math.random() * walkable.length)];
}

/**
 * Computes the set of grid cell keys ("x,z") belonging to the same single room as (startX, startZ).
 * Every wall segment (solid wall, window, OR door) acts as a hard room boundary so swipe-painting
 * never bleeds into an adjacent room or outdoors.
 */
export function getRoomCells(
  house: HouseLayout,
  startX: number,
  startZ: number
): Set<string> {
  const LOT = lotAt(isUp(startX));
  const inLot = (x: number, z: number) =>
    x >= LOT.minX && z >= LOT.minZ && x < LOT.maxX && z < LOT.maxZ;
  const result = new Set<string>();
  if (!inLot(startX, startZ)) return result;

  const hBounds = new Set<string>();
  const vBounds = new Set<string>();
  for (const w of house.walls) {
    // Solid walls, windows, AND doors all separate distinct rooms!
    if (w.orientation === 'h') hBounds.add(`${w.x},${w.z}`);
    else vBounds.add(`${w.x},${w.z}`);
  }

  const canCrossRoomEdge = (x1: number, z1: number, x2: number, z2: number): boolean => {
    if (x2 === x1 && z2 === z1 + 1) return !hBounds.has(`${x1},${z2}`);
    if (x2 === x1 && z2 === z1 - 1) return !hBounds.has(`${x1},${z1}`);
    if (x2 === x1 + 1 && z2 === z1) return !vBounds.has(`${x2},${z1}`);
    if (x2 === x1 - 1 && z2 === z1) return !vBounds.has(`${x1},${z1}`);
    return false;
  };

  // First BFS purely bounded by walls/doors/windows
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[startX, startZ]];
  visited.add(`${startX},${startZ}`);
  let touchesOuterBorder = false;

  while (queue.length > 0) {
    const [cx, cz] = queue.shift()!;
    if (cx === LOT.minX || cz === LOT.minZ || cx === LOT.maxX - 1 || cz === LOT.maxZ - 1) {
      touchesOuterBorder = true;
    }
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inLot(nx, nz)) continue;
      const nKey = `${nx},${nz}`;
      if (visited.has(nKey)) continue;
      if (!canCrossRoomEdge(cx, cz, nx, nz)) continue;
      visited.add(nKey);
      queue.push([nx, nz]);
    }
  }

  // If fully enclosed by walls/doors/windows, return every tile inside that room!
  if (!touchesOuterBorder) {
    return visited;
  }

  // Otherwise (outdoor area or unclosed room), constrain to connected cells sharing the same
  // floored vs unfloored zone so outdoor swiping doesn't bleed into open interior floors.
  const startHasFloor = Boolean(house.floorTiles[`${startX},${startZ}`]);
  const zone = new Set<string>();
  const q2: Array<[number, number]> = [[startX, startZ]];
  zone.add(`${startX},${startZ}`);
  while (q2.length > 0) {
    const [cx, cz] = q2.shift()!;
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inLot(nx, nz)) continue;
      const nKey = `${nx},${nz}`;
      if (zone.has(nKey) || !visited.has(nKey)) continue;
      if (Boolean(house.floorTiles[nKey]) !== startHasFloor) continue;
      zone.add(nKey);
      q2.push([nx, nz]);
    }
  }
  return zone;
}

/**
 * Returns all lot cells reachable from (startX, startZ) without crossing any wall, door, or window.
 * Enclosed rooms return strictly their interior cells; exterior cells return the outdoor perimeter
 * (never entering enclosed rooms).
 */
export function getWallZoneCells(
  house: HouseLayout,
  startX: number,
  startZ: number
): { cells: Set<string>; isExterior: boolean } {
  const LOT = lotAt(isUp(startX));
  const inLot = (x: number, z: number) =>
    x >= LOT.minX && z >= LOT.minZ && x < LOT.maxX && z < LOT.maxZ;
  const visited = new Set<string>();
  if (!inLot(startX, startZ)) {
    return { cells: visited, isExterior: true };
  }

  const hBounds = new Set<string>();
  const vBounds = new Set<string>();
  for (const w of house.walls) {
    if (w.orientation === 'h') hBounds.add(`${w.x},${w.z}`);
    else vBounds.add(`${w.x},${w.z}`);
  }

  const canCross = (x1: number, z1: number, x2: number, z2: number): boolean => {
    if (x2 === x1 && z2 === z1 + 1) return !hBounds.has(`${x1},${z2}`);
    if (x2 === x1 && z2 === z1 - 1) return !hBounds.has(`${x1},${z1}`);
    if (x2 === x1 + 1 && z2 === z1) return !vBounds.has(`${x2},${z1}`);
    if (x2 === x1 - 1 && z2 === z1) return !vBounds.has(`${x1},${z1}`);
    return false;
  };

  const queue: Array<[number, number]> = [[startX, startZ]];
  visited.add(`${startX},${startZ}`);
  let touchesOuterBorder = false;

  while (queue.length > 0) {
    const [cx, cz] = queue.shift()!;
    if (cx === LOT.minX || cz === LOT.minZ || cx === LOT.maxX - 1 || cz === LOT.maxZ - 1) {
      touchesOuterBorder = true;
    }
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inLot(nx, nz)) continue;
      const nKey = `${nx},${nz}`;
      if (visited.has(nKey)) continue;
      if (!canCross(cx, cz, nx, nz)) continue;
      visited.add(nKey);
      queue.push([nx, nz]);
    }
  }

  return { cells: visited, isExterior: touchesOuterBorder };
}


const linked = new WeakMap<HouseLayout, boolean>();
/** Can one go from floor to floor (or is there only one)? */
export function floorsLinked(house: HouseLayout): boolean {
  let ok = linked.get(house);
  if (ok === undefined) {
    ok = !hasUpper(house) || buildNavGrid(house).stairs.size > 0;
    linked.set(house, ok);
  }
  return ok;
}
