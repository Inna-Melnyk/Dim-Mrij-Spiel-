/** The villa on the waterfront was sold with one floor in older versions: those houses get the second one too */
import { buildReadyHome } from '../data/homes';
import { CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture, WallSideCoating } from '../types/game';
import { freePlaceFor } from './beds';
import { canPlaceFurniture, getEnclosedIndoorCells } from './gameLogic';
import { LOT_GATE_CELL } from './lot';
import { reachableFrom, reachesFurniture } from './pathfinding';
import { hasUpper, isStairs, isUp, stairsFrom, stairsOf, stairsProblem, UP_DX } from './levels';
import { cellsOf } from './pool';

const W = 12;
const D = 9;
const SHELL = [
  ...Array.from({ length: W }, (_, x) => [`h_${x}_0`, `h_${x}_${D}`]).flat(),
  ...Array.from({ length: D }, (_, z) => [`v_0_${z}`, `v_${W}_${z}`]).flat(),
];

function isLowVilla(house: HouseLayout): boolean {
  if (house.raised || hasUpper(house) || house.furniture.some((f) => isStairs(f.catalogId))) return false;
  const walls = new Set(house.walls.map((w) => w.id));
  return house.furniture.some((f) => /^home_\d+_/.test(f.instanceId)) && SHELL.every((id) => walls.has(id));
}

/** Puts the stairs in; whatever stands in the way moves to the nearest free place, or nothing changes */
function withStairs(house: HouseLayout, stairs: PlacedFurniture): HouseLayout | null {
  if (stairsProblem(house, stairs.gridX, stairs.gridZ, stairs.rotation)) return null;
  const s = stairsFrom(stairs);
  const own = new Set([...s.cells, s.bottom].map((c) => `${c.x},${c.z}`));
  const inWay = (f: PlacedFurniture) => !CATALOG_MAP[f.catalogId]?.isCeiling && !CATALOG_MAP[f.catalogId]?.isWalkable && cellsOf(f).some((c) => own.has(`${c.x},${c.z}`));
  const moving = house.furniture.filter(inWay);
  let next: HouseLayout = { ...house, furniture: house.furniture.filter((f) => !moving.includes(f)) };
  if (!canPlaceFurniture(next, stairs.catalogId, stairs.gridX, stairs.gridZ, stairs.rotation)) return null;
  const floorTiles = { ...next.floorTiles };
  for (const c of s.cells) delete floorTiles[`${c.x + UP_DX},${c.z}`];
  next = { ...next, floorTiles, furniture: [...next.furniture, stairs] };
  const rooms = getEnclosedIndoorCells(next);
  for (const f of moving) {
    const at = freePlaceFor(next, f.catalogId, { x: f.gridX, z: f.gridZ }, true);
    if (!at || !rooms.has(`${at.x},${at.z}`)) return null;
    next = { ...next, furniture: [...next.furniture, { ...f, gridX: at.x, gridZ: at.z, rotation: at.rotation }] };
  }
  return next;
}

export function raiseVilla(house: HouseLayout): HouseLayout {
  if (!isLowVilla(house)) return house;
  const plan = buildReadyHome('lot_quay_3')!;
  // The new outside walls are painted like those below
  const inside = getEnclosedIndoorCells(house);
  const outer = new Map<string, WallSideCoating | undefined>();
  for (const w of house.walls)
    if (SHELL.includes(w.id)) outer.set(w.id, inside.has(w.orientation === 'h' ? `${w.x},${w.z - 1}` : `${w.x - 1},${w.z}`) ? w.coatB : w.coatA);
  const usual = outer.get(`h_1_${D}`);
  const upstairs = getEnclosedIndoorCells(plan);
  const walls = plan.walls
    .filter((w) => isUp(w.x))
    .map((w) => {
      const [before, behind] = [w.orientation === 'h' ? `${w.x},${w.z - 1}` : `${w.x - 1},${w.z}`, `${w.x},${w.z}`].map((k) => upstairs.has(k));
      const under = `${w.orientation}_${w.x - UP_DX}_${w.z}`;
      const coat = before === behind ? undefined : outer.has(under) ? outer.get(under) : usual;
      return coat ? { ...w, [before ? 'coatB' : 'coatA']: { ...coat } } : w;
    });
  const s0 = stairsOf(plan)[0];
  const stairs = plan.furniture.find((f) => f.instanceId === s0.id)!;
  const tiles = Object.entries(plan.floorTiles).filter(([k]) => isUp(Number(k.split(',')[0])));
  const color = house.roofSections?.find((r) => r.color)?.color ?? house.roofColor;
  const base: HouseLayout = {
    ...house,
    raised: true,
    // The hole over the planned stairs is closed until it is known where they go
    floorTiles: { ...house.floorTiles, ...Object.fromEntries(tiles), ...Object.fromEntries(s0.cells.map((c) => [`${c.x + UP_DX},${c.z}`, 'herringbone'])) },
    walls: [...house.walls, ...walls],
    roofSections: undefined,
    ...(color ? { roofColor: color } : {}),
  };
  const spots = [stairs];
  for (let z = 4; z < D; z++) for (let x = 3; x < 8; x++) for (const rotation of [1, 3, 0, 2] as const) spots.push({ ...stairs, gridX: x, gridZ: z, rotation });
  const barred = (h: HouseLayout) => {
    const open = reachableFrom(h, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5);
    return h.furniture.filter((f) => CATALOG_MAP[f.catalogId]?.interactions.length && !reachesFurniture(h, f, open)).length;
  };
  const before = barred(house);
  let best: { house: HouseLayout; worse: number } | null = null;
  for (const [i, spot] of spots.entries()) {
    let next = withStairs(base, { ...spot, instanceId: 'villa_stairs' });
    if (!next) continue;
    if (i === 0) next = { ...next, walls: next.walls.map((w) => (w.id === `h_6_${D}` && w.opening === 'window' ? { ...w, opening: 'none' as const } : w)) };
    for (const f of plan.furniture)
      if (isUp(f.gridX) && canPlaceFurniture(next, f.catalogId, f.gridX, f.gridZ, f.rotation)) next = { ...next, furniture: [...next.furniture, { ...f, instanceId: `villa_${f.instanceId}` }] };
    const worse = barred(next) - before;
    if (!best || worse < best.worse) best = { house: next, worse };
    if (worse <= 0) break;
  }
  return best?.house ?? house;
}
