/**
 * Decor does not have to keep to the big cells. Rugs, lamps on the ceiling and whatever hangs on a wall move by a
 * quarter of a cell and may lie across two of them; plants, floor lamps and vases find their place inside a cell.
 * What stands in the way is then judged by the real size of things (data/extents.ts).
 */
import { CATALOG_MAP, baseOf } from '../data/catalog';
import { EXTENT, type Extent } from '../data/extents';
import { SIZE } from '../data/sizes';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { turnCorner } from './corners';
import { isPoolThing, POOL_ID, shapeOf, shapeSize, snapToPool } from './pool';
import { aimed, facesTaken, hasWall, layerOf } from './layers';

type Turn = 0 | 1 | 2 | 3;
export type Off = NonNullable<PlacedFurniture['off']>;
export type FineSpot = Pick<PlacedFurniture, 'catalogId' | 'gridX' | 'gridZ' | 'rotation' | 'variant' | 'off'>;
export interface Aim {
  x: number;
  z: number;
  rotation: Turn;
  off?: Off;
}
type Fits = (x: number, z: number, r: Turn, off?: Off) => boolean;

const STEP = 0.25;
/** Touching is not overlapping */
const SLACK = 0.03;

const extentOf = (f: Pick<FineSpot, 'catalogId' | 'variant'>): Extent | undefined => EXTENT[f.variant ?? f.catalogId] ?? EXTENT[f.catalogId];
/** Things that need not stand in the middle of their cells */
export const isFine = (id: string): boolean => id in EXTENT;
const isFloorFine = (id: string) => isFine(id) && layerOf(baseOf(id)) === 'floor';
const sizeOf = (id: string, r: Turn): [number, number] => {
  const it = CATALOG_MAP[id];
  return r % 2 ? [it?.depth ?? 1, it?.width ?? 1] : [it?.width ?? 1, it?.depth ?? 1];
};

const middle = (f: PlacedFurniture) => {
  const [w, d] = sizeOf(f.catalogId, f.rotation);
  return { x: f.gridX + w / 2 + (f.off?.x ?? 0), z: f.gridZ + d / 2 + (f.off?.z ?? 0) };
};

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const turned = ([x0, x1, z0, z1]: Extent, r: Turn): Rect =>
  r === 0 ? { x0, x1, z0, z1 } : r === 1 ? { x0: z0, x1: z1, z0: -x1, z1: -x0 } : r === 2 ? { x0: -x1, x1: -x0, z0: -z1, z1: -z0 } : { x0: -z1, x1: -z0, z0: x0, z1: x1 };

/** The place it really takes on the plan */
function rectOf(f: FineSpot): Rect | undefined {
  const e = extentOf(f);
  return e && rectWith(f, e);
}
export function rectWith(f: FineSpot, e: Extent): Rect {
  const [w, d] = sizeOf(f.catalogId, f.rotation);
  const [cx, cz] = [f.gridX + w / 2 + (f.off?.x ?? 0), f.gridZ + d / 2 + (f.off?.z ?? 0)];
  const t = turned(e, f.rotation);
  return { x0: cx + t.x0, x1: cx + t.x1, z0: cz + t.z0, z1: cz + t.z1 };
}

/** The cells a shifted thing lies across; undefined for one that keeps to its own */
export function shiftedCells(f: FineSpot): Array<{ x: number; z: number }> | undefined {
  if (!f.off || layerOf(f.catalogId) === 'floor') return undefined;
  const r = rectOf(f);
  if (!r) return undefined;
  // On a wall it moves along the wall only
  if (layerOf(f.catalogId) === 'wall') {
    if (f.rotation % 2) [r.x0, r.x1] = [f.gridX, f.gridX + 1];
    else [r.z0, r.z1] = [f.gridZ, f.gridZ + 1];
  }
  const out: Array<{ x: number; z: number }> = [];
  for (let x = Math.floor(r.x0 + SLACK); x < r.x1 - SLACK; x++) for (let z = Math.floor(r.z0 + SLACK); z < r.z1 - SLACK; z++) out.push({ x, z });
  return out;
}

/** Doors and drawers need some room in front of furniture that is used */
const FRONT = 0.25;
/**
 * A plant or a basket beside a narrow cupboard, in the part of its cell that it leaves free. Not at seats (legs go
 * there), nor at anything that reaches over its own cells.
 */
export function fillsGap(a: FineSpot, b: FineSpot): boolean {
  const [small, big] = isFloorFine(a.variant ?? a.catalogId) ? [a, b] : [b, a];
  const e = extentOf(small);
  const s = SIZE[big.variant ?? big.catalogId];
  const it = CATALOG_MAP[big.catalogId];
  if (!e || !s || !it || layerOf(small.catalogId) !== 'floor') return false;
  const [w, d] = [it.width / 2, it.depth / 2];
  if (s[0] < -w - SLACK || s[1] > w + SLACK || s[2] < -d - SLACK || s[3] > d + SLACK) return false;
  if (it.interactions.some((i) => i.animation === 'sit' || i.animation === 'sleep')) return false;
  const [r, q] = [rectWith(small, e), rectWith(big, it.interactions.length ? [s[0], s[1], s[2], s[3] + FRONT, s[4], s[5]] : s)];
  return r.x0 >= q.x1 - 0.01 || q.x0 >= r.x1 - 0.01 || r.z0 >= q.z1 - 0.01 || q.z0 >= r.z1 - 0.01;
}

/** Two things of one kind (two pictures, two rugs, two plants), at least one of them shifted: do they really meet? */
export function realClash(a: FineSpot, b: FineSpot): boolean | undefined {
  if (!a.off && !b.off) return undefined;
  const layer = layerOf(a.catalogId);
  if (layer !== layerOf(b.catalogId) || (layer === 'wall' && a.rotation !== b.rotation)) return undefined;
  const [ra, rb, ea, eb] = [rectOf(a), rectOf(b), extentOf(a), extentOf(b)];
  if (!ra || !rb || !ea || !eb) return undefined;
  const x = ra.x0 < rb.x1 - SLACK && rb.x0 < ra.x1 - SLACK;
  const z = ra.z0 < rb.z1 - SLACK && rb.z0 < ra.z1 - SLACK;
  if (layer !== 'wall') return x && z;
  // On one line of walls side by side, or one above the other
  const sameLine = a.rotation % 2 ? a.gridX === b.gridX : a.gridZ === b.gridZ;
  return sameLine && (a.rotation % 2 ? z : x) && ea[4] < eb[5] - 0.02 && eb[4] < ea[5] - 0.02;
}

const round = (v: number) => +v.toFixed(3);
/** Cell and shift for a corner that lies between the lines of the grid */
function split(x: number, z: number, rotation: Turn): Aim {
  const [gx, gz] = [Math.round(x), Math.round(z)];
  const off = { x: round(x - gx), z: round(z - gz) };
  return { x: gx, z: gz, rotation, ...(off.x || off.z ? { off } : {}) };
}
const quarter = (v: number) => Math.round(v / STEP) * STEP;

/** A plant stays inside its cell, but anywhere in it */
function inCell(id: string, x: number, z: number, r: Turn, wx: number, wz: number): Aim {
  const t = turned(EXTENT[id], r);
  const lim = (v: number, lo: number, hi: number) => {
    const [a, b] = [-0.5 - lo + 0.01, 0.5 - hi - 0.01];
    return a > b ? 0 : round(Math.max(a, Math.min(b, quarter(v))));
  };
  const off = { x: lim(wx - x - 0.5, t.x0, t.x1), z: lim(wz - z - 0.5, t.z0, t.z1) };
  return { x, z, rotation: r, ...(off.x || off.z ? { off } : {}) };
}

/** A rug wants the middle of the table it lies under, and a chandelier the middle of the one it hangs over */
const CENTRES = /table|desk|bed_|sofa|loveseat|island|piano|kids_play/;
function magnet(house: HouseLayout, wx: number, wz: number, ignoreId?: string): [number, number] {
  let best: [number, number] = [wx, wz];
  let near = 0.36;
  for (const f of house.furniture) {
    if (f.instanceId === aimed.over && f.instanceId !== ignoreId && CENTRES.test(f.catalogId)) {
      const c = middle(f);
      return [c.x, c.z];
    }
    if (f.instanceId === ignoreId || f.on || layerOf(f.catalogId) !== 'floor' || !CENTRES.test(f.catalogId)) continue;
    const c = middle(f);
    const d = Math.hypot(c.x - wx, c.z - wz);
    if (d < near) [near, best] = [d, [c.x, c.z]];
  }
  return best;
}

/** Where a fine thing goes when the player points at (wx, wz): there, or at the nearest place that is free */
export function aimFine(house: HouseLayout, id: string, wx: number, wz: number, rotation: Turn, fits: Fits, ignoreId?: string): Aim {
  const base = baseOf(id);
  const layer = layerOf(base);
  const ok = (a: Aim) => fits(a.x, a.z, a.rotation, a.off);
  if (layer === 'floor') {
    const at = inCell(id, Math.floor(wx), Math.floor(wz), rotation, wx, wz);
    if (ok(at)) return at;
    // Wherever else in this cell there is room, as near to the finger as possible
    const [fx, fz] = [Math.floor(wx) + 0.5, Math.floor(wz) + 0.5];
    const seen = [-2, -1, 0, 1, 2]
      .flatMap((i) => [-2, -1, 0, 1, 2].map((j) => inCell(id, at.x, at.z, rotation, fx + i * STEP, fz + j * STEP)))
      .map((a) => ({ a, d: Math.hypot(fx + (a.off?.x ?? 0) - wx, fz + (a.off?.z ?? 0) - wz) }))
      .sort((p, q) => p.d - q.d);
    return seen.find(({ a }) => ok(a))?.a ?? at;
  }
  if (layer === 'wall') return onWall(house, base, id, wx, wz, rotation, fits) ?? { x: Math.floor(wx), z: Math.floor(wz), rotation };
  const [w, d] = sizeOf(base, rotation);
  const [cx, cz] = magnet(house, wx, wz, ignoreId);
  const [x, z] = [quarter(cx - w / 2), quarter(cz - d / 2)];
  const first = split(x, z, rotation);
  if (ok(first)) return first;
  const tries: Array<[number, number, number]> = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) tries.push([Math.hypot(i, j), x + i * STEP, z + j * STEP]);
  tries.sort((a, b) => a[0] - b[0]);
  for (const [, tx, tz] of tries) {
    const a = split(tx, tz, rotation);
    if (ok(a)) return a;
  }
  return first;
}

/** Any thing: `at` is the exact point under the finger, without it the thing takes the cell */
export function aimAt(
  house: HouseLayout,
  id: string,
  cell: { x: number; z: number },
  at: { x: number; z: number } | undefined,
  rotation: Turn,
  fits: Fits,
  ignoreId?: string,
  /** Turned by the player: it stays turned like that */
  asIs?: boolean
): Aim {
  if (at && isFine(id)) return aimFine(house, id, at.x, at.z, rotation, fits, ignoreId);
  const inCells = (x: number, z: number): Aim => asIs && !isPoolThing(id) ? { x, z, rotation } : snapToPool(house, id, x, z, turnCorner(house, id, x, z, rotation, ignoreId), fits);
  if (!at || isPoolThing(id)) return inCells(cell.x, cell.z);
  // Its middle under the finger, not its corner
  const [w, d] = bulk(house, id, rotation, ignoreId);
  const [x, z] = [Math.round(at.x - w / 2), Math.round(at.z - d / 2)];
  const first = inCells(x, z);
  if (fits(first.x, first.z, first.rotation)) return first;
  // Something in the way: a step aside if there is room
  const aside = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => ({ x: x + i, z: z + j, d: Math.hypot(x + i + w / 2 - at.x, z + j + d / 2 - at.z) })));
  aside.sort((a, b) => a.d - b.d);
  for (const s of aside) {
    if (s.d > 1.25) break;
    const a = inCells(s.x, s.z);
    if (fits(a.x, a.z, a.rotation)) return a;
  }
  return first;
}

/** Cells it takes; a pool has the shape it was drawn in */
function bulk(house: HouseLayout, id: string, r: Turn, movedId?: string): [number, number] {
  const pool = id === POOL_ID && house.furniture.find((f) => f.instanceId === movedId);
  if (!pool) return sizeOf(id, r);
  const { w, d } = shapeSize(shapeOf(pool));
  return [w, d];
}

/** Belongs with its back to a wall */
const HAS_BACK = /^(sofa_|loveseat|armchair|bed_|baby_crib|wardrobe|kids_wardrobe|dresser|bookshelf|office_shelf|kitchen_(counter|sink|stove|tall|dishwasher)|fridge|microwave_cabinet|coffee_bar|toilet|vanity|double_sink|bath_mirror|tv_console|console_|sideboard|trunk_|living_fireplace|fireplace_hygge|nightstand|desk_|piano_grand|mirror_floor|toy_box|outdoor_bench)/;
const NO_BACK = /corner|lshape/;
export const hasBack = (id: string): boolean => HAS_BACK.test(id);

/** Is there a wall (or a window, but no door) all along the back? */
export function backAtWall(house: HouseLayout, id: string, a: Aim): boolean {
  const [w, d] = sizeOf(id, a.rotation);
  const wall = (o: 'h' | 'v', x: number, z: number) => house.walls.some((s) => s.orientation === o && s.x === x && s.z === z && s.opening !== 'door');
  const along = (n: number, at: (i: number) => boolean) => [...Array(n).keys()].every(at);
  if (a.rotation === 0) return along(w, (i) => wall('h', a.x + i, a.z));
  if (a.rotation === 2) return along(w, (i) => wall('h', a.x + i, a.z + d));
  return along(d, (i) => wall('v', a.rotation === 1 ? a.x : a.x + w, a.z + i));
}

/** Something new in hand: until the player turns it, it puts its own back to the wall beside it */
export function aimNew(house: HouseLayout, id: string, at: { x: number; z: number }, rotation: Turn, turnedByHand: boolean | undefined, fits: Fits): Aim {
  const cell = { x: Math.floor(at.x), z: Math.floor(at.z) };
  const plain = aimAt(house, id, cell, at, rotation, fits, undefined, turnedByHand);
  const base = baseOf(id);
  if (turnedByHand || !HAS_BACK.test(base) || NO_BACK.test(base) || backAtWall(house, base, plain)) return plain;
  const far = (a: Aim) => {
    const [w, d] = sizeOf(id, a.rotation);
    return Math.hypot(a.x + w / 2 - at.x, a.z + d / 2 - at.z);
  };
  const others = ([1, 2, 3] as const)
    .map((k) => aimAt(house, id, cell, at, ((rotation + k) % 4) as Turn, fits))
    .filter((a) => fits(a.x, a.z, a.rotation, a.off) && backAtWall(house, base, a) && far(a) < 0.95)
    .sort((a, b) => far(a) - far(b));
  return others[0] ?? plain;
}

/** The nearest free place around a point, for a thing that has just been picked in the catalog */
export function freeNear(house: HouseLayout, id: string, at: { x: number; z: number }, rotation: Turn, turnedByHand: boolean | undefined, fits: Fits): { x: number; z: number } | null {
  const rings: Array<[number, number, number]> = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) rings.push([Math.hypot(i, j), i, j]);
  // On a wall it looks three cells around by itself
  const step = layerOf(baseOf(id)) === 'wall' ? 3 : 1;
  rings.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of rings) {
    if (i % step || j % step) continue;
    const p = { x: at.x + i, z: at.z + j };
    const a = aimNew(house, id, p, rotation, turnedByHand, fits);
    if (fits(a.x, a.z, a.rotation, a.off)) return p;
  }
  return null;
}

function onWall(house: HouseLayout, base: string, id: string, wx: number, wz: number, rotation: Turn, fits: Fits): Aim | null {
  const spots: Array<Aim & { d: number }> = [];
  const [gx, gz] = [Math.floor(wx), Math.floor(wz)];
  // A corner cupboard belongs into its corner
  // Never through to the other side of the wall the finger is on: nobody sees it there
  const [o, wallX, wallZ] = aimed.face.split('|')[0].split('_');
  const behind = !aimed.face ? -1 : o === 'h' ? (gz === +wallZ ? 2 : 0) : gx === +wallX ? 3 : 1;
  const steps = base.startsWith('cab_corner') ? [0] : [0, STEP, -STEP, 2 * STEP];
  for (const r of [0, 1, 2, 3] as Turn[]) {
    const [w, d] = sizeOf(base, r);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (const s of steps) {
          const [x, z] = [gx + i, gz + j];
          const off = s ? (r % 2 ? { x: 0, z: s } : { x: s, z: 0 }) : undefined;
          const spot = { catalogId: base, variant: id === base ? undefined : id, gridX: x, gridZ: z, rotation: r, off };
          if (!hasWall(house, spot)) continue;
          const [along, across] = r % 2 ? [z + d / 2 + s - wz, x + w / 2 - wx] : [x + w / 2 + s - wx, z + d / 2 - wz];
          const own = aimed.face && facesTaken([{ ...spot, instanceId: '', color: '' }]).has(aimed.face);
          spots.push({ x, z, rotation: r, off, d: Math.hypot(along, Math.max(0, Math.abs(across) - 0.5)) + (own ? -1 : 0) + (r === behind ? 3 : 0) + (r === rotation ? 0 : 0.3) + (s ? 0.02 : 0) });
        }
  }
  spots.sort((a, b) => a.d - b.d);
  const at = spots.find((s) => fits(s.x, s.z, s.rotation, s.off));
  return at ? { x: at.x, z: at.z, rotation: at.rotation, off: at.off } : null;
}

/** Turned round its own middle */
export function turnedFine(f: PlacedFurniture, r: Turn): Aim | undefined {
  const id = f.variant ?? f.catalogId;
  const layer = layerOf(f.catalogId);
  if (!isFine(id) || layer === 'wall') return undefined;
  const c = middle(f);
  if (layer === 'floor') return inCell(id, f.gridX, f.gridZ, r, c.x, c.z);
  const [w, d] = sizeOf(f.catalogId, r);
  return split(c.x - w / 2, c.z - d / 2, r);
}
