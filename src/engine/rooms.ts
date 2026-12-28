import type { HouseLayout } from '../types/game';
import { LOT, UP_DX } from './lot';

const W = LOT.maxX - LOT.minX;
const D = LOT.maxZ - LOT.minZ;

/** Cells of the ground floor; the second floor follows in the same order */
export const ROOM_CELLS = W * D;

/** Room at a place of either floor, out of what computeRoomIds gave */
export function roomIdAt(ids: Uint8Array, x: number, z: number): number {
  const up = x >= (LOT.minX + LOT.maxX + UP_DX) / 2;
  const cx = Math.floor(up ? x - UP_DX : x) - LOT.minX;
  const cz = Math.floor(z) - LOT.minZ;
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return 0;
  return ids[(up ? ROOM_CELLS : 0) + cz * W + cx] ?? 0;
}

/** Room id per cell of both floors: 0 for the yard and anything open to it, 1.. for enclosed rooms. */
export function computeRoomIds(walls: HouseLayout['walls'], floorTiles: HouseLayout['floorTiles'] = {}): Uint8Array {
  const out = new Uint8Array(ROOM_CELLS * 2);
  const next = fillRooms(walls, floorTiles, 0, out.subarray(0, ROOM_CELLS), 1);
  if (walls.some((w) => w.x > LOT.maxX)) fillRooms(walls, floorTiles, UP_DX, out.subarray(ROOM_CELLS), next);
  return out;
}

function fillRooms(
  walls: HouseLayout['walls'],
  floorTiles: HouseLayout['floorTiles'],
  dx: number,
  out: Uint8Array,
  nextId: number
): number {
  const hBounds = new Set<string>();
  const vBounds = new Set<string>();
  for (const w of walls) {
    if (w.orientation === 'h') hBounds.add(`${w.x - dx},${w.z}`);
    else vBounds.add(`${w.x - dx},${w.z}`);
  }
  const ids = new Int32Array(W * D).fill(-1);
  const idx = (x: number, z: number) => (z - LOT.minZ) * W + (x - LOT.minX);
  for (let sz = LOT.minZ; sz < LOT.maxZ; sz++) {
    for (let sx = LOT.minX; sx < LOT.maxX; sx++) {
      if (ids[idx(sx, sz)] !== -1) continue;
      const comp: number[] = [];
      let touchesEdge = false;
      const queue: Array<[number, number]> = [[sx, sz]];
      ids[idx(sx, sz)] = 0;
      while (queue.length > 0) {
        const [cx, cz] = queue.pop()!;
        comp.push(idx(cx, cz));
        if (cx === LOT.minX || cz === LOT.minZ || cx === LOT.maxX - 1 || cz === LOT.maxZ - 1) touchesEdge = true;
        const tryGo = (nx: number, nz: number, blocked: boolean) => {
          if (blocked || nx < LOT.minX || nz < LOT.minZ || nx >= LOT.maxX || nz >= LOT.maxZ) return;
          const k = idx(nx, nz);
          if (ids[k] !== -1) return;
          ids[k] = 0;
          queue.push([nx, nz]);
        };
        tryGo(cx, cz + 1, hBounds.has(`${cx},${cz + 1}`));
        tryGo(cx, cz - 1, hBounds.has(`${cx},${cz}`));
        tryGo(cx + 1, cz, vBounds.has(`${cx + 1},${cz}`));
        tryGo(cx - 1, cz, vBounds.has(`${cx},${cz}`));
      }
      const id = touchesEdge ? 0 : Math.min(255, nextId++);
      for (const k of comp) out[k] = id;
    }
  }

  // A room with a gap in its walls is still a room: floored areas open to the yard whose border is
  // mostly walls get their own id. Paths and patios (floor with few walls around) stay yard.
  const seen = new Uint8Array(W * D);
  const floored = (x: number, z: number) =>
    x >= LOT.minX && z >= LOT.minZ && x < LOT.maxX && z < LOT.maxZ && !!floorTiles[`${x + dx},${z}`];
  for (let sz = LOT.minZ; sz < LOT.maxZ; sz++) {
    for (let sx = LOT.minX; sx < LOT.maxX; sx++) {
      const k0 = idx(sx, sz);
      if (seen[k0] || out[k0] !== 0 || !floored(sx, sz)) continue;
      const comp: number[] = [];
      let border = 0;
      let walled = 0;
      const queue: Array<[number, number]> = [[sx, sz]];
      seen[k0] = 1;
      while (queue.length > 0) {
        const [cx, cz] = queue.pop()!;
        comp.push(idx(cx, cz));
        const tryGo = (nx: number, nz: number, blocked: boolean) => {
          if (blocked) {
            border++;
            walled++;
            return;
          }
          if (!floored(nx, nz) || out[idx(nx, nz)] !== 0) {
            border++;
            return;
          }
          const k = idx(nx, nz);
          if (seen[k]) return;
          seen[k] = 1;
          queue.push([nx, nz]);
        };
        tryGo(cx, cz + 1, hBounds.has(`${cx},${cz + 1}`));
        tryGo(cx, cz - 1, hBounds.has(`${cx},${cz}`));
        tryGo(cx + 1, cz, vBounds.has(`${cx + 1},${cz}`));
        tryGo(cx - 1, cz, vBounds.has(`${cx},${cz}`));
      }
      if (comp.length >= 2 && walled >= border * 0.6) {
        const id = Math.min(255, nextId++);
        for (const k of comp) out[k] = id;
      }
    }
  }
  return nextId;
}
