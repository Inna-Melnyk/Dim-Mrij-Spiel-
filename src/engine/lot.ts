/**
 * The household lot: the whole yard around the house, from the back sidewalk to the front road.
 * Cells are integer grid coordinates; a cell (x, z) covers world [x, x+1) × [z, z+1).
 * The house itself still sits on cells 0..11, so old saves keep their coordinates.
 */
export const LOT = {
  minX: -2,
  minZ: -1,
  maxX: 14, // exclusive
  maxZ: 19, // exclusive — the front edge touches the road curb
} as const;

export const LOT_WIDTH = LOT.maxX - LOT.minX;
export const LOT_DEPTH = LOT.maxZ - LOT.minZ;

/** Cell of the front gate (where the walkway meets the road). */
export const LOT_GATE_CELL = { x: 4, z: LOT.maxZ - 1 } as const;

export function isCellInLot(x: number, z: number): boolean {
  return x >= LOT.minX && z >= LOT.minZ && x < LOT.maxX && z < LOT.maxZ;
}

export function clampLotX(x: number, margin = 0.6): number {
  return Math.max(LOT.minX + margin, Math.min(LOT.maxX - margin, x));
}

export function clampLotZ(z: number, margin = 0.6): number {
  return Math.max(LOT.minZ + margin, Math.min(LOT.maxZ - margin, z));
}

/** Mail arrives every morning at this hour. */
export const MAIL_ARRIVAL_HOUR = 8;

export function hasMailWaiting(lastMailDay: number | undefined, day: number, timeOfDay: number): boolean {
  const last = lastMailDay ?? 0;
  if (day > last + 1) return true; // a whole day (or more) of mail is waiting
  return day > last && timeOfDay >= MAIL_ARRIVAL_HOUR;
}
