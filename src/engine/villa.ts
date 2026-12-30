/** The villa on the waterfront was sold low and plain in older versions: those houses get the second floor, the wood, the wide windows and the porch the map shows */
import { BOARDS, buildReadyHome } from '../data/homes';
import { CATALOG_MAP } from '../data/catalog';
import type { HouseLayout, PlacedFurniture, RoofSection, WallSideCoating } from '../types/game';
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

const standsWhole = (house: HouseLayout, ids: string[]) => {
  const walls = new Set(house.walls.map((w) => w.id));
  return ids.every((id) => walls.has(id));
};
const isLowVilla = (house: HouseLayout) => !hasUpper(house) && !house.furniture.some((f) => isStairs(f.catalogId)) && standsWhole(house, SHELL);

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

function raiseVilla(house: HouseLayout): HouseLayout {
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

/** For a house whose walls were moved about: the walls of the plan, and everything the family owns goes back in */
function rebuild(house: HouseLayout): HouseLayout {
  const plan = buildReadyHome('lot_quay_3')!;
  const was = getEnclosedIndoorCells(house);
  const rooms = getEnclosedIndoorCells(plan);
  const inShell = (k: string) => {
    const [x, z] = k.split(',').map(Number);
    return x >= 0 && x < W && z >= 0 && z < D;
  };
  const yard = Object.entries(house.floorTiles).filter(([k]) => !inShell(k) && !was.has(k) && !isUp(parseInt(k, 10)));
  const ids = new Set(plan.walls.map((w) => w.id));
  let next: HouseLayout = {
    ...house,
    raised: true,
    floorTiles: { ...Object.fromEntries(yard), ...Object.fromEntries(Object.entries(plan.floorTiles).filter(([k]) => rooms.has(k))) },
    walls: plan.walls,
    furniture: plan.furniture.filter((f) => isStairs(f.catalogId)).map((f) => ({ ...f, instanceId: 'villa_stairs' })),
    roofSections: undefined,
    pictures: house.pictures?.map((p) => (p.wallId && !ids.has(p.wallId) ? { id: p.id, art: p.art } : p)),
  };
  for (const c of stairsOf(next)[0].cells) delete next.floorTiles[`${c.x + UP_DX},${c.z}`];
  const mine = house.furniture.filter((f) => !isStairs(f.catalogId));
  // Garden things belong outside; the rest goes where it was, also when that room had a hole in its wall
  const inside = (f: PlacedFurniture) => {
    const k = `${f.gridX},${f.gridZ}`;
    return CATALOG_MAP[f.catalogId]?.category !== 'garden' ? was.has(k) || rooms.has(k) : was.has(k);
  };
  const homeless: PlacedFurniture[] = [];
  for (const f of mine) {
    if (f.on || (inside(f) === rooms.has(`${f.gridX},${f.gridZ}`) && canPlaceFurniture(next, f.catalogId, f.gridX, f.gridZ, f.rotation))) next = { ...next, furniture: [...next.furniture, f] };
    else homeless.push(f);
  }
  for (const f of homeless) {
    const indoors = inside(f);
    const at =
      freePlaceFor(next, f.catalogId, { x: f.gridX, z: f.gridZ }, indoors) ??
      (indoors ? freePlaceFor(next, f.catalogId, { x: UP_DX + 4, z: 5 }, true) : null) ??
      freePlaceFor(next, f.catalogId, { x: 6, z: 13 }, false);
    if (at) next = { ...next, furniture: [...next.furniture, { ...f, gridX: at.x, gridZ: at.z, rotation: at.rotation }] };
  }
  for (const f of plan.furniture)
    if (isUp(f.gridX) && canPlaceFurniture(next, f.catalogId, f.gridX, f.gridZ, f.rotation)) next = { ...next, furniture: [...next.furniture, { ...f, instanceId: `villa_${f.instanceId}` }] };
  return next;
}

/** The widest porch over the front door whose posts stand in nobody's way */
function withPorch(house: HouseLayout, plan: HouseLayout): { house: HouseLayout; roof: RoofSection } | null {
  const post = plan.furniture.find((f) => f.catalogId === 'column_wood')!;
  const door = house.walls.find((w) => w.orientation === 'h' && w.z === D && w.opening === 'door')?.x ?? 4;
  const open = (h: HouseLayout) => reachableFrom(h, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5).size;
  const before = open(house);
  for (let wide = 8; wide >= 4; wide--)
    for (const x of Array.from({ length: W - wide + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3))) {
      if (door < x || door >= x + wide) continue;
      const furniture = [...house.furniture];
      const ok = [x, x + wide - 1].every((px, i) => {
        if (!canPlaceFurniture({ ...house, furniture }, post.catalogId, px, D + 1, 0)) return false;
        furniture.push({ ...post, instanceId: `villa_post_${i}`, gridX: px, gridZ: D + 1 });
        return true;
      });
      if (!ok || open({ ...house, furniture }) !== before - 2) continue;
      const floorTiles = { ...house.floorTiles };
      for (let i = x; i < x + wide; i++) for (const z of [D, D + 1]) floorTiles[`${i},${z}`] ??= 'garden_deck';
      return { house: { ...house, furniture, floorTiles }, roof: { ...plan.roofSections!.find((r) => r.minZ === D)!, minX: x, maxX: x + wide } };
    }
  return null;
}

/** Outside like the house on the map; the rooms stay as the family furnished them */
function restyle(house: HouseLayout): HouseLayout {
  const plan = buildReadyHome('lot_quay_3')!;
  const should = new Map(plan.walls.map((w) => [w.id, w]));
  const rooms = getEnclosedIndoorCells(house);
  const hung = new Set(house.pictures?.map((p) => p.wallId));
  const stairs = stairsOf(house).flatMap((s) => s.cells.map((c) => `h_${c.x}_${D}`));
  const walls = house.walls.map((w) => {
    const [before, behind] = [w.orientation === 'h' ? `${w.x},${w.z - 1}` : `${w.x - 1},${w.z}`, `${w.x},${w.z}`].map((k) => rooms.has(k));
    const to = should.get(w.id);
    if (before === behind || !to) return w;
    const face = before ? 'coatB' : 'coatA';
    const next = { ...w, [face]: { ...(isUp(w.x) ? BOARDS : { styleId: plan.wallStyleId, color: plan.wallColor }) } };
    if (w.opening === 'door') return { ...next, openingColor: plan.doorColor };
    const opening = to.opening === 'window' && !hung.has(w.id) && !stairs.includes(w.id) ? ('window' as const) : w.opening;
    return { ...next, opening, openingColor: opening === 'window' ? plan.windowColor : w.openingColor };
  });
  let base: HouseLayout = { ...house, walls, windowColor: plan.windowColor, roofStyle: plan.roofStyle, roofColor: plan.roofColor };
  // No trees right in front of the porch
  for (const t of house.furniture.filter((f) => f.catalogId === 'garden_tree' && f.gridX >= 0 && f.gridX < W && f.gridZ >= D && f.gridZ < D + 5)) {
    const rest = { ...base, furniture: base.furniture.filter((f) => f !== t) };
    const at = freePlaceFor(rest, t.catalogId, { x: t.gridX < 6 ? 0 : 11, z: 16 }, false);
    if (at) base = { ...rest, furniture: [...rest.furniture, { ...t, gridX: at.x, gridZ: at.z }] };
  }
  const porch = withPorch(base, plan);
  const roofs = plan.roofSections!.filter((r) => r.minZ < D);
  return { ...(porch?.house ?? base), roofSections: porch ? [...roofs, porch.roof] : roofs, villa: 2 };
}

/** Once for every villa from an older version */
export function renewVilla(house: HouseLayout, lotId: string | null | undefined): HouseLayout {
  if (lotId !== 'lot_quay_3' || house.villa === 2 || !house.walls.length) return house;
  let next = raiseVilla(house);
  // A house of their own making on this lot is not the villa any more
  if (!hasUpper(next) && !house.furniture.some((f) => /^home_\d+_/.test(f.instanceId))) return { ...house, villa: 2 };
  if (!hasUpper(next)) next = rebuild(house);
  // Somebody who built an upper floor to their own plan keeps it
  const top = buildReadyHome('lot_quay_3')!.walls.filter((w) => isUp(w.x) && (w.coatA || w.coatB)).map((w) => w.id);
  return standsWhole(next, [...SHELL, ...top]) ? restyle(next) : next;
}
