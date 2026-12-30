/**
 * What furniture and walls may not share. A piece may never stand across a wall, and what sticks out
 * of its cells (a chair, the crown of a tree) needs an open side. The same edges answer both
 * questions: may this piece stand here, and may a wall be built here.
 */
import { CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { freePlaceFor } from './beds';
import { CORNER_ID } from './corners';
import { canPlaceFurniture, getEnclosedIndoorCells } from './gameLogic';
import { cellsOf } from './pool';

type Turn = 0 | 1 | 2 | 3;
type Spot = Pick<PlacedFurniture, 'catalogId' | 'gridX' | 'gridZ' | 'rotation' | 'pool' | 'variant' | 'off'>;

/** Sides (front, right, back, left of the piece as it is built) where a model reaches over its cells */
const STICKS_OUT: Record<string, string> = {
  dining_table: 'f',
  kitchen_island: 'f',
  bathtub_spa: 'f',
  desk_computer: 'f',
  piano_grand: 'f',
  school_desk: 'f',
  floor_lamp_arc: 'f',
  chess_table: 'fb',
  bbq_grill: 'r',
  garden_tree: 'frbl',
  beach_parasol: 'frbl',
};

/** Front, right, back and left on the grid for a piece that is not turned */
const SIDES: Array<[string, number, number]> = [
  ['f', 0, 1],
  ['r', 1, 0],
  ['b', 0, -1],
  ['l', -1, 0],
];
const sideOf = (side: string, rotation: Turn): [number, number] => {
  const i = (SIDES.findIndex(([s]) => s === side) + rotation) % 4;
  return [SIDES[i][1], SIDES[i][2]];
};

/** Edge between a cell and its neighbour, named like the wall that would stand there */
const edgeId = (x: number, z: number, dx: number, dz: number) =>
  dz ? `h_${x}_${dz > 0 ? z + 1 : z}` : `v_${dx > 0 ? x + 1 : x}_${z}`;

/** Edges on which no wall can stand together with this piece */
function closedEdges(f: Spot): string[] {
  const cells = cellsOf({ ...f, instanceId: '', color: '' });
  const own = new Set(cells.map((c) => `${c.x},${c.z}`));
  const reach = [...(STICKS_OUT[f.catalogId] ?? '')].map((s) => sideOf(s, f.rotation));
  const out: string[] = [];
  for (const c of cells) {
    for (const [dx, dz] of [[1, 0], [0, 1]]) if (own.has(`${c.x + dx},${c.z + dz}`)) out.push(edgeId(c.x, c.z, dx, dz));
    for (const [dx, dz] of reach) if (!own.has(`${c.x + dx},${c.z + dz}`)) out.push(edgeId(c.x, c.z, dx, dz));
  }
  return out;
}

export function meetsWall(house: Pick<HouseLayout, 'walls'>, f: Spot): boolean {
  const closed = closedEdges(f);
  return closed.length > 0 && house.walls.some((w) => closed.includes(`${w.orientation}_${w.x}_${w.z}`));
}

/** For the wall tool: every edge where a piece of furniture is in the way, with that piece */
export function edgesTaken(house: Pick<HouseLayout, 'furniture'>): Map<string, PlacedFurniture> {
  const taken = new Map<string, PlacedFurniture>();
  for (const f of house.furniture) if (!CATALOG_MAP[f.catalogId]?.isCeiling || f.off) for (const id of closedEdges(f)) taken.set(id, f);
  return taken;
}

/** The house-shaped bed used to be drawn across the cells it was given; now it lies along them */
function turnKidsBeds(house: HouseLayout): HouseLayout {
  if (!house.furniture.some((f) => f.catalogId === 'bed_kids')) return house;
  const walls = new Set(house.walls.map((w) => `${w.orientation}_${w.x}_${w.z}`));
  return {
    ...house,
    furniture: house.furniture.map((f) => {
      if (f.catalogId !== 'bed_kids') return f;
      const turned = ([1, 3] as const).map((by) => ({ ...f, catalogId: 'bed_child', rotation: ((f.rotation + by) % 4) as Turn }));
      // The head goes to a wall if there is one
      const [dx, dz] = sideOf('b', turned[1].rotation);
      return cellsOf(turned[1]).some((c) => walls.has(edgeId(c.x, c.z, dx, dz))) ? turned[1] : turned[0];
    }),
  };
}

/** Puts right what older versions let stand in a wall: turned on the spot, or moved to the nearest free place */
export function mendHouse(from: HouseLayout): HouseLayout {
  let house = turnKidsBeds(from);
  // The yoga mats used to be a rug, and the rugs that look different were kinds of it
  if (house.furniture.some((f) => f.catalogId === 'rug_woven' && f.variant))
    house = { ...house, furniture: house.furniture.map((f) => (f.catalogId === 'rug_woven' && f.variant ? { ...f, catalogId: 'rug_cozy' } : f)) };
  // The corner cupboard with the cut front did not meet its neighbours: it is a plain corner now
  if (house.furniture.some((f) => f.variant === 'counter_diag'))
    house = { ...house, furniture: house.furniture.map((f) => (f.variant === 'counter_diag' ? { ...f, catalogId: CORNER_ID, variant: undefined, servedMeal: undefined } : f)) };
  for (const f of house.furniture) {
    if (CATALOG_MAP[f.catalogId]?.isCeiling || !meetsWall(house, f)) continue;
    const turn = ([2, 1, 3] as const)
      .map((by) => ((f.rotation + by) % 4) as Turn)
      .find((r) => canPlaceFurniture(house, f.catalogId, f.gridX, f.gridZ, r, f.instanceId));
    let to: Pick<PlacedFurniture, 'gridX' | 'gridZ' | 'rotation'> | null = turn === undefined ? null : { gridX: f.gridX, gridZ: f.gridZ, rotation: turn };
    if (!to) {
      const rest = { ...house, furniture: house.furniture.filter((o) => o !== f) };
      const indoors = getEnclosedIndoorCells(house).has(`${f.gridX},${f.gridZ}`);
      const at = freePlaceFor(rest, f.catalogId, { x: f.gridX, z: f.gridZ }, indoors);
      if (at) to = { gridX: at.x, gridZ: at.z, rotation: at.rotation };
    }
    if (to) house = { ...house, furniture: house.furniture.map((o) => (o === f ? { ...o, off: undefined, ...to } : o)) };
  }
  return house;
}
