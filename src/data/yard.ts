import { LOT, LOT_GATE_CELL } from '../engine/lot';
import type { PlacedFurniture } from '../types/game';

export const LOT_LAYOUT_VERSION = 1;

/**
 * Default yard: a wooden fence around the whole lot with a gate at the walkway,
 * a mailbox and a large trash container by the road, ornamental trees and lamps.
 */
export function buildLotYard(prefix: string): PlacedFurniture[] {
  const items: PlacedFurniture[] = [];
  const add = (catalogId: string, gridX: number, gridZ: number, rotation: 0 | 1 | 2 | 3, color: string) => {
    items.push({ instanceId: `${prefix}_${catalogId}_${gridX}_${gridZ}`, catalogId, gridX, gridZ, rotation, color });
  };
  const fence = '#b79772';
  const { minX, minZ, maxX, maxZ } = LOT;
  const gate = LOT_GATE_CELL;
  for (let x = minX + 1; x < maxX - 1; x++) {
    add('fence_wood', x, minZ, 0, fence);
    if (x === gate.x) add('fence_gate', x, maxZ - 1, 2, '#8e6c4b');
    else add('fence_wood', x, maxZ - 1, 2, fence);
  }
  for (let z = minZ + 1; z < maxZ - 1; z++) {
    add('fence_wood', minX, z, 1, fence);
    add('fence_wood', maxX - 1, z, 3, fence);
  }
  add('fence_corner', minX, minZ, 0, fence);
  add('fence_corner', minX, maxZ - 1, 1, fence);
  add('fence_corner', maxX - 1, maxZ - 1, 2, fence);
  add('fence_corner', maxX - 1, minZ, 3, fence);
  // By the road, next to the gate
  add('mailbox', gate.x + 1, maxZ - 2, 0, '#2563eb');
  add('trash_container', gate.x + 3, maxZ - 2, 0, '#3f6f4a');
  // Ornamental trees and walkway lamps (previously fixed scenery)
  add('garden_tree', -1, 4, 0, '#d98f22');
  add('garden_tree', -1, 8, 0, '#e2a32b');
  add('garden_tree', 12, 4, 0, '#d1841d');
  add('garden_lamp', gate.x - 1, 12, 0, '#1f2937');
  add('garden_lamp', gate.x + 1, 12, 0, '#1f2937');
  return items;
}
