/**
 * The room around the stairs. They take three cells on the plan, but not the space under the steps nor the wall
 * above them: a bench, a basket or a picture fits there as long as it touches neither the steps nor a head.
 */
import { CATALOG_MAP } from '../data/catalog';
import { EXTENT } from '../data/extents';
import { SIZE } from '../data/sizes';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { rectWith } from './finePlace';
import { isStairs, isUp, STAIRS_LENGTH, stairsFrom, UP_Y } from './levels';

type Spot = Pick<PlacedFurniture, 'catalogId' | 'gridX' | 'gridZ' | 'rotation' | 'variant' | 'off'>;

/** Half the width with and without the beams that carry the steps */
const HALF = 0.47;
const INNER = 0.41;
const WALL_TOP = 2.38;
/** Room somebody needs who sits there */
const HEAD = 1.2;
const isSeat = (id: string) => (CATALOG_MAP[id]?.interactions ?? []).some((i) => i.animation === 'sit' || i.animation === 'sleep');

/** How much higher (or lower) something has to hang to clear these stairs, 0 when it is not in their way; null: no room */
export function clearOfStairs(stairs: Spot, f: Spot): number | null {
  const id = f.variant ?? f.catalogId;
  const size = EXTENT[id] ?? SIZE[id] ?? EXTENT[f.catalogId] ?? SIZE[f.catalogId];
  if (!size) return null;
  const s = stairsFrom({ instanceId: '', ...stairs });
  const r = rectWith(f, size);
  const [dx, dz] = s.dir;
  // Along the way up (0 at the foot, 1 at the head) and across it
  const t = (x: number, z: number) => ((s.foot.x - x) * dx + (s.foot.z - z) * dz) / STAIRS_LENGTH;
  const [ta, tb] = [t(r.x0, r.z0), t(r.x1, r.z1)];
  const [low, high] = [Math.max(0, Math.min(ta, tb)), Math.min(1, Math.max(ta, tb))];
  const [a0, a1] = dx ? [r.z0 - s.foot.z, r.z1 - s.foot.z] : [r.x0 - s.foot.x, r.x1 - s.foot.x];
  if (low >= high - 0.005 || a0 >= HALF || a1 <= -HALF) return 0;
  const [y0, y1] = [size[4], size[5]];
  const between = a0 > -INNER && a1 < INNER;
  const under = low * UP_Y - (between ? 0.06 : stairs.catalogId === 'stairs_modern' ? 0.17 : 0.25);
  if (CATALOG_MAP[f.catalogId]?.layer !== 'wall') {
    if (y1 > under) return null;
    // On a yoga mat somebody stands
    const it = CATALOG_MAP[f.catalogId];
    if (it?.isWalkable && it.interactions.length && low * UP_Y < 1.9) return null;
    return isSeat(f.catalogId) && (low + 0.117) * UP_Y - 0.06 < HEAD ? null : 0;
  }
  const down = Math.min(0, under - 0.04 - y1);
  const up = Math.max(0, high * UP_Y + 0.27 - y0);
  if (down === 0) return 0;
  // Better above the steps, where it is seen. Nobody bumps into a picture on the way up, but into a shelf
  if (y1 + up <= WALL_TOP && size[3] - size[2] < 0.14) return up;
  return (y0 + y1) / 2 + down >= 0.6 ? down : null;
}

/** The same for whatever stairs there are */
export function stairsShift(furniture: PlacedFurniture[], f: Spot): number {
  if (CATALOG_MAP[f.catalogId]?.layer !== 'wall') return 0;
  for (const s of furniture) {
    if (!isStairs(s.catalogId)) continue;
    const by = clearOfStairs(s, f);
    if (by) return by;
  }
  return 0;
}

const beside = new WeakMap<PlacedFurniture, { walls: HouseLayout['walls']; at: string[] }>();
/** Sides of the stairs (seen from their foot: -1 left, 1 right) that stand at a wall, for each step cell from the foot up */
export function wallsBeside(house: Pick<HouseLayout, 'walls'>, stairs: PlacedFurniture): string[] {
  const known = beside.get(stairs);
  if (known?.walls === house.walls) return known.at;
  if (isUp(stairs.gridX)) return [];
  const walls = new Set(house.walls.map((w) => `${w.orientation}_${w.x}_${w.z}`));
  const s = stairsFrom(stairs);
  const along = s.dir[0] !== 0;
  const at = [...s.cells].reverse().flatMap((c, i) =>
    [1, -1].filter((side) => {
      // The right of the model as it is built looks along +x; it turns with the piece
      const [ox, oz] = [s.dir[1] * side, -s.dir[0] * side];
      return walls.has(along ? `h_${c.x}_${oz > 0 ? c.z + 1 : c.z}` : `v_${ox > 0 ? c.x + 1 : c.x}_${c.z}`);
    }).map((side) => `${side}:${i}`)
  );
  beside.set(stairs, { walls: house.walls, at });
  return at;
}

const TURN: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Height of the steps over a point of this piece (in its own frame), or null when no stairs are near it */
export function stepsOver(furniture: PlacedFurniture[], f: PlacedFurniture): ((x: number, z: number) => number) | null {
  const it = CATALOG_MAP[f.catalogId];
  const stairs = furniture.filter((s) => isStairs(s.catalogId)).map(stairsFrom);
  if (!it || !stairs.length || isUp(f.gridX)) return null;
  const [w, d] = f.rotation % 2 ? [it.depth, it.width] : [it.width, it.depth];
  if (!stairs.some((s) => s.cells.some((c) => c.x >= f.gridX && c.x < f.gridX + w && c.z >= f.gridZ && c.z < f.gridZ + d))) return null;
  const [cos, sin] = TURN[f.rotation];
  return (x, z) => {
    const [wx, wz] = [f.gridX + w / 2 + (f.off?.x ?? 0) + x * cos + z * sin, f.gridZ + d / 2 + (f.off?.z ?? 0) - x * sin + z * cos];
    const s = stairs.find((q) => q.cells.some((c) => c.x === Math.floor(wx) && c.z === Math.floor(wz)));
    return s ? (((s.foot.x - wx) * s.dir[0] + (s.foot.z - wz) * s.dir[1]) / STAIRS_LENGTH) * UP_Y : 9;
  };
}

/** Seats under the steps: the one with the most room over the head first, and the low ones moved a little out from under them */
export function seatsUnder<S extends { x: number; z: number }>(furniture: PlacedFurniture[], f: PlacedFurniture, seats: S[]): S[] {
  const room = stepsOver(furniture, f);
  if (!room) return seats;
  return seats
    .map((s) => ({ s, h: room(s.x, s.z) }))
    .sort((a, b) => b.h - a.h)
    .map(({ s, h }) => (h > 1.5 ? s : [0.12, -0.12].map((by) => ({ ...s, x: s.x + by })).sort((a, b) => room(b.x, b.z) - room(a.x, a.z))[0]));
}
