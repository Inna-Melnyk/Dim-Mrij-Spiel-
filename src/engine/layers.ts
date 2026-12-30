/**
 * What may share a cell. Furniture stands on the floor, lamps hang from the ceiling, shelves and mirrors
 * hang on a wall, and a rug lies under all of them.
 */
import { CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { cellsOf, isPoolThing, isWater } from './pool';

type Turn = 0 | 1 | 2 | 3;
type Spot = Pick<PlacedFurniture, 'catalogId' | 'gridX' | 'gridZ' | 'rotation' | 'variant'>;
type Layer = 'floor' | 'ceiling' | 'wall' | 'rug';

export const layerOf = (id: string): Layer => {
  const it = CATALOG_MAP[id];
  return it?.isCeiling ? 'ceiling' : it?.layer ?? 'floor';
};
export const isWallThing = (id: string) => layerOf(id) === 'wall';

export const isTv = (id: string) => id.startsWith('tv_');
const HIGH = /fireplace|piano_grand|wall_shelf_books/;
/** A TV on the wall hangs at the eyes of somebody on a sofa, and higher above a mantelpiece */
export function hangsHigher(furniture: PlacedFurniture[], f: Spot): number {
  if (f.catalogId !== 'tv_wall') return 0;
  const own = new Set(cellsOf({ ...f, instanceId: '', color: '' }).map((c) => `${c.x},${c.z}`));
  return furniture.some((o) => HIGH.test(o.catalogId) && cellsOf(o).some((c) => own.has(`${c.x},${c.z}`))) ? 0.42 : 0;
}

/** Too tall to hang something above */
const TALL = /wardrobe|fridge|bookshelf|office_shelf|shower|bath_mirror|mirror_floor|vanity_sink|double_sink|dresser_vanity|tall_cabinet|fireplace_round|coffee_bar|biz_shelf|find_case|stairs_|cat_tree|column_|festive_tree|desk_shelves|shelf_kids/;
/** Reach far into the room: two of them cannot meet in a corner */
const DEEP = /^(cab_|shelf_wall)/;
/** Hang on two walls at once: the one behind them and the one on their left */
const CORNER = /^cab_corner/;

/** May these two stand in the same cell? */
export function shareCell(a: Spot, b: Spot): boolean {
  const [la, lb] = [layerOf(a.catalogId), layerOf(b.catalogId)];
  if (la === lb) return la === 'wall' && a.rotation !== b.rotation && !CORNER.test(a.catalogId) && !CORNER.test(b.catalogId) && !(DEEP.test(a.catalogId) && DEEP.test(b.catalogId));
  if (la === 'ceiling' || lb === 'ceiling') return true;
  const piece = la === 'rug' || la === 'wall' ? b : a;
  const other = piece.catalogId;
  // One screen in front of another
  if (isTv(a.catalogId) && isTv(b.catalogId)) return false;
  if (la === 'wall' || lb === 'wall') return !TALL.test(other) && !TALL.test(piece.variant ?? '');
  return !isWater(other) && !isPoolThing(other) && !other.startsWith('stairs_');
}

const BACK: Array<(x: number, z: number) => string> = [
  (x, z) => `h_${x}_${z}`,
  (x, z) => `v_${x}_${z}`,
  (x, z) => `h_${x}_${z + 1}`,
  (x, z) => `v_${x + 1}_${z}`,
];
/** The wall behind each cell of a piece, by the id a wall there would have */
const faces = (f: Spot): Array<{ id: string; turn: number }> =>
  cellsOf({ ...f, instanceId: '', color: '' }).flatMap((c) =>
    (CORNER.test(f.catalogId) ? [f.rotation, (f.rotation + 1) % 4] : [f.rotation]).map((turn) => ({ id: BACK[turn](c.x, c.z), turn }))
  );
const backs = (f: Spot) => faces(f).map((x) => x.id);
export const wallBehind = (f: Spot) => backs(f)[0];

const known = new WeakMap<HouseLayout['walls'], Map<string, string>>();
function openings(walls: HouseLayout['walls']): Map<string, string> {
  let m = known.get(walls);
  if (!m) {
    m = new Map(walls.map((w) => [`${w.orientation}_${w.x}_${w.z}`, w.opening ?? 'none']));
    known.set(walls, m);
  }
  return m;
}
const isCurtain = (id: string) => id.startsWith('curtain');
/** A solid wall behind all of it; a curtain hangs at a window too */
export function hasWall(house: Pick<HouseLayout, 'walls'>, f: Spot): boolean {
  const m = openings(house.walls);
  return backs(f).every((id) => {
    const o = m.get(id);
    return o === 'none' || (o === 'window' && isCurtain(f.catalogId));
  });
}

/** Faces of walls that are taken, named like the ones pictures hang on */
export function facesTaken(furniture: PlacedFurniture[]): Set<string> {
  const out = new Set<string>();
  for (const f of furniture) if (isWallThing(f.catalogId)) for (const { id, turn } of faces(f)) out.add(`${id}|${turn < 2 ? 'B' : 'A'}`);
  return out;
}

/** The face of a wall under the finger right now, '' when it points elsewhere */
export const aimed = { face: '' };
/** The nearest place on a wall for something that hangs, near where the player points */
export function snapToWall(
  house: HouseLayout,
  catalogId: string,
  gridX: number,
  gridZ: number,
  rotation: Turn,
  fits: (x: number, z: number, r: Turn) => boolean
): { x: number; z: number; rotation: Turn } | null {
  const spots: Array<{ x: number; z: number; rotation: Turn; d: number }> = [];
  const it = CATALOG_MAP[catalogId];
  for (const r of [0, 1, 2, 3] as Turn[]) {
    const [w, d] = r % 2 ? [it.depth, it.width] : [it.width, it.depth];
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const [x, z] = [gridX + dx, gridZ + dz];
        if (!hasWall(house, { catalogId, gridX: x, gridZ: z, rotation: r })) continue;
        // From the pointed cell to the nearest cell of the piece
        const far = Math.hypot(Math.max(0, dx, -dx - w + 1), Math.max(0, dz, -dz - d + 1));
        const own = aimed.face && facesTaken([{ catalogId, gridX: x, gridZ: z, rotation: r, instanceId: '', color: '' }]).has(aimed.face);
        spots.push({ x, z, rotation: r, d: far + (own ? -1 : 0) + (r === rotation ? 0 : 0.3) + 0.01 * (Math.abs(dx) + Math.abs(dz)) });
      }
  }
  spots.sort((a, b) => a.d - b.d);
  return spots.find((s) => fits(s.x, s.z, s.rotation)) ?? null;
}

/** What has lost the wall it hung on */
export const fallen = (house: HouseLayout): PlacedFurniture[] => house.furniture.filter((f) => isWallThing(f.catalogId) && !hasWall(house, f));
