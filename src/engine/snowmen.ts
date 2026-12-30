/** Snowmen on the lawn. Apart from snow.ts, because the search for a way asks for them too */
import type { HouseLayout, Snowman } from '../types/game';
import { cellsOf } from './pool';

const NONE: Snowman[] = [];
const memo = new WeakMap<object, { furniture: object; tiles: object; list: Snowman[] }>();

/** Those still standing: whatever is built on the same place takes it over */
export function snowmenOf(house: HouseLayout): Snowman[] {
  const all = house.snowmen;
  if (!all?.length) return NONE;
  const was = memo.get(all);
  if (was && was.furniture === house.furniture && was.tiles === house.floorTiles) return was.list;
  const taken = new Set(house.furniture.flatMap((f) => (f.on ? [] : cellsOf(f).map((c) => `${c.x},${c.z}`))));
  const list = all.filter((m) => {
    const cell = `${Math.floor(m.x)},${Math.floor(m.z)}`;
    return !taken.has(cell) && !house.floorTiles[cell];
  });
  memo.set(all, { furniture: house.furniture, tiles: house.floorTiles, list });
  return list;
}
