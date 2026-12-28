import { computeRoomIds, roomIdAt } from './rooms';
import { isUp, UP_DX, upperFloor } from './levels';
import type { HouseLayout } from '../types/game';

/** Furniture that can hold up a roof corner (garden pavilions and the like) */
export const ROOF_POST_RE = /column|pillar|post|pergola/;

/**
 * A roof section must stand on something: every cell is inside the house or right next to a wall
 * (a small overhang or porch), or else all four corners rest on walls or posts (a pavilion).
 * A roof floating over the garden is refused.
 */
export function isRoofRectSupported(
  house: Pick<HouseLayout, 'walls' | 'floorTiles' | 'furniture'>,
  rect: { minX: number; minZ: number; maxX: number; maxZ: number }
): boolean {
  const ids = computeRoomIds(house.walls, house.floorTiles);
  const roomAt = (x: number, z: number) => roomIdAt(ids, x, z);
  // Under the second floor there is no sky for a roof
  const upper = upperFloor(house);
  if (upper.size && !isUp(rect.minX))
    for (let x = rect.minX; x < rect.maxX; x++)
      for (let z = rect.minZ; z < rect.maxZ; z++) if (upper.has(`${x + UP_DX},${z}`)) return false;
  const edges = new Set(house.walls.map((w) => `${w.orientation},${w.x},${w.z}`));
  const touchesWall = (x: number, z: number) =>
    edges.has(`h,${x},${z}`) || edges.has(`h,${x},${z + 1}`) || edges.has(`v,${x},${z}`) || edges.has(`v,${x + 1},${z}`);
  const posts = new Set(
    house.furniture.filter((f) => ROOF_POST_RE.test(f.catalogId)).map((f) => `${f.gridX},${f.gridZ}`)
  );

  let allSupported = true;
  for (let x = rect.minX; x < rect.maxX && allSupported; x++) {
    for (let z = rect.minZ; z < rect.maxZ; z++) {
      if (roomAt(x, z) === 0 && !touchesWall(x, z)) {
        allSupported = false;
        break;
      }
    }
  }
  if (allSupported) return true;

  const corners: Array<[number, number]> = [
    [rect.minX, rect.minZ],
    [rect.maxX - 1, rect.minZ],
    [rect.minX, rect.maxZ - 1],
    [rect.maxX - 1, rect.maxZ - 1],
  ];
  return corners.every(([x, z]) => touchesWall(x, z) || posts.has(`${x},${z}`));
}

/**
 * Would taking this post away (or moving it to `to`) leave a roof section hanging in the air?
 * Only sections that stand properly now are checked, so older saves are never locked.
 */
export function postHoldsRoof(house: HouseLayout, instanceId: string, to?: { gridX: number; gridZ: number }): boolean {
  const post = house.furniture.find((f) => f.instanceId === instanceId);
  if (!post || !ROOF_POST_RE.test(post.catalogId) || house.roofStyle === 'none') return false;
  const after = {
    ...house,
    furniture: to
      ? house.furniture.map((f) => (f.instanceId === instanceId ? { ...f, ...to } : f))
      : house.furniture.filter((f) => f.instanceId !== instanceId),
  };
  return (house.roofSections ?? []).some((s) => isRoofRectSupported(house, s) && !isRoofRectSupported(after, s));
}

/** True when at least one room lies under the section (a pavilion on posts has none). */
export function roofCoversRoom(
  house: Pick<HouseLayout, 'walls' | 'floorTiles'>,
  rect: { minX: number; minZ: number; maxX: number; maxZ: number },
  ids = computeRoomIds(house.walls, house.floorTiles)
): boolean {
  for (let x = rect.minX; x < rect.maxX; x++)
    for (let z = rect.minZ; z < rect.maxZ; z++) if (roomIdAt(ids, x, z) !== 0) return true;
  return false;
}
