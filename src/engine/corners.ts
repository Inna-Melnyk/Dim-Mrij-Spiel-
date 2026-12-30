/** A cupboard of one cell that joins two rows: its back goes to the walls, its open sides to the neighbours */
import { baseOf } from '../data/catalog';
import type { HouseLayout } from '../types/game';
import { cellsOf } from './pool';

type Turn = 0 | 1 | 2 | 3;
export const CORNER_ID = 'counter_corner';
const ROW = /^(kitchen_(counter|corner|sink|sink_corner|stove|dishwasher|island)|counter_corner|fridge|microwave_cabinet|coffee_bar)/;
/** The two sides with the worktop's neighbours, for every turn */
const OPEN: Record<Turn, Array<[number, number]>> = {
  0: [[1, 0], [0, 1]],
  1: [[0, -1], [1, 0]],
  2: [[-1, 0], [0, -1]],
  3: [[0, 1], [-1, 0]],
};

export function turnCorner(house: HouseLayout, id: string, x: number, z: number, rotation: Turn, ignoreId?: string): Turn {
  if (baseOf(id) !== CORNER_ID) return rotation;
  // Turned by hand on its place: that is how it is wanted
  if (house.furniture.some((f) => f.instanceId === ignoreId && f.gridX === x && f.gridZ === z)) return rotation;
  const walls = new Set(house.walls.map((w) => `${w.orientation}_${w.x}_${w.z}`));
  const row = new Set(house.furniture.filter((f) => ROW.test(f.catalogId) && f.instanceId !== ignoreId).flatMap((f) => cellsOf(f).map((c) => `${c.x},${c.z}`)));
  const wall = (dx: number, dz: number) => walls.has(dz ? `h_${x}_${dz > 0 ? z + 1 : z}` : `v_${dx > 0 ? x + 1 : x}_${z}`);
  const score = (r: Turn) =>
    OPEN[r].reduce((n, [dx, dz]) => n + (wall(-dx, -dz) ? 1 : 0) + (wall(dx, dz) ? -1 : 0) + (row.has(`${x + dx},${z + dz}`) ? 2 : 0), 0);
  return ([0, 1, 2, 3] as Turn[]).reduce((best, r) => (score(r) > score(best) ? r : best), rotation);
}
