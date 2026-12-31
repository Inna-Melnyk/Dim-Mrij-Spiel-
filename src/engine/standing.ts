/** Where somebody stands who uses a thing: right in front of it, but never inside the bench beside it */
import { CATALOG_MAP } from '../data/catalog';
import { EXTENT } from '../data/extents';
import { SIZE } from '../data/sizes';
import type { HouseLayout, PlacedFurniture } from '../types/game';
import { rectWith, type Rect } from './finePlace';
import { layerOf } from './layers';
import { underDesk } from './tables';

/** Half a body, as seen from above */
const BODY = 0.13;
const WALL = 0.2;

const solids = new WeakMap<HouseLayout, Array<{ id: string; r: Rect }>>();
function solidsOf(house: HouseLayout) {
  let list = solids.get(house);
  if (!list) {
    list = [];
    for (const f of house.furniture) {
      const id = f.variant ?? f.catalogId;
      const size = SIZE[id] ?? EXTENT[id] ?? SIZE[f.catalogId] ?? EXTENT[f.catalogId];
      if (!size || f.on || CATALOG_MAP[f.catalogId]?.isWalkable || layerOf(f.catalogId) !== 'floor' || underDesk(house.furniture, f)) continue;
      list.push({ id: f.instanceId, r: rectWith(f, size) });
    }
    solids.set(house, list);
  }
  return list;
}

/** Room for a body here? */
export function roomToStand(house: HouseLayout, x: number, z: number, usedId?: string): boolean {
  if (solidsOf(house).some(({ id, r }) => id !== usedId && x > r.x0 - BODY && x < r.x1 + BODY && z > r.z0 - BODY && z < r.z1 + BODY)) return false;
  return !house.walls.some((w) => {
    if (w.opening === 'door') return false;
    const [along, across] = w.orientation === 'h' ? [x - w.x, z - w.z] : [z - w.z, x - w.x];
    return along > -0.05 && along < 1.05 && Math.abs(across) < WALL;
  });
}

/**
 * The place in the frame of the thing, facing it: on the side the Sim has come to, else round the corner on the other
 * side that is turned to them. Nothing free there: null, they reach over from where they are.
 */
export function workPlace(house: HouseLayout, f: PlacedFurniture, size: { w: number; d: number }, sim: { x: number; z: number }, gap: number): { lx: number; lz: number; face: number; side: boolean } | null {
  const [cx, cz] = [f.gridX + size.w / 2 + (f.off?.x ?? 0), f.gridZ + size.d / 2 + (f.off?.z ?? 0)];
  const [cos, sin] = [Math.cos((f.rotation * Math.PI) / 2), Math.sin((f.rotation * Math.PI) / 2)];
  const [ox, oz] = [sim.x - cx, sim.z - cz];
  const [ax, az] = [ox * cos - oz * sin, ox * sin + oz * cos];
  const [hw, hd] = f.rotation % 2 ? [size.d / 2, size.w / 2] : [size.w / 2, size.d / 2];
  const along = (v: number, h: number) => (h <= 0.5 ? 0 : Math.max(-h + 0.4, Math.min(h - 0.4, v)));
  const bySide = { lx: (ax > 0 ? 1 : -1) * (hw + gap), lz: along(az, hd), face: ax > 0 ? -Math.PI / 2 : Math.PI / 2, side: true };
  const byFront = { lx: along(ax, hw), lz: (az >= 0 ? 1 : -1) * (hd + gap), face: az >= 0 ? Math.PI : 0, side: false };
  const sideOn = Math.abs(ax) > hw && Math.abs(az) <= hd + 0.02;
  const free = (p: { lx: number; lz: number }) => roomToStand(house, cx + p.lx * cos + p.lz * sin, cz - p.lx * sin + p.lz * cos, f.instanceId);
  const [first, second] = sideOn ? [bySide, byFront] : [byFront, bySide];
  if (free(first)) return first;
  // Round the corner only for somebody who already stands at the corner
  const corner = Math.abs(ax) > hw - 0.05 && Math.abs(az) > hd - 0.05;
  return corner && free(second) ? second : null;
}
