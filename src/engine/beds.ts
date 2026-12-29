/** Who sleeps where: every bed has its places, small beds are for toddlers, the others from school age on. */
import { CATALOG_MAP } from '../data/catalog';
import type { GameState, HouseLayout, PlacedFurniture, SimCharacter } from '../types/game';
import { cotOf } from './babies';
import { cancelSimCurrentAction, canPlaceFurniture, findPathOrStay, getEnclosedIndoorCells, getFurnitureFootprint, type SimulationStepResult } from './gameLogic';
import { isUp, UP_DX } from './levels';
import { getSimAgeGroup } from './lifecycle';
import { LOT, LOT_GATE_CELL } from './lot';
import { reachableFrom, reachesFurniture } from './pathfinding';
import { cellsOf } from './pool';

const SMALL = /^(bed_child|baby_crib)$/;
const BED = /^(bed_|baby_crib)/;
/** Good for a nap, but whoever lies there takes all of it */
const COUCH = /^(sofa_|loveseat)/;
export const isSmallBed = (catalogId: string) => SMALL.test(catalogId);
const placesIn = (catalogId: string) => (catalogId === 'bed_double' || catalogId === 'bed_queen' ? 2 : 1);

/** Is this bed made for somebody of this age? */
export function bedFits(sim: SimCharacter, catalogId: string): boolean {
  if (!BED.test(catalogId)) return true;
  return isSmallBed(catalogId) === (getSimAgeGroup(sim) === 'toddler');
}

const sleepsIn = (s: SimCharacter, bedId: string) => s.currentAction?.animation === 'sleep' && s.currentAction.furnitureId === bedId;

/** Has the bed no place left for `sim`? The baby whose crib it is counts too */
export function bedFull(sim: SimCharacter, bed: PlacedFurniture, house: HouseLayout, sims: SimCharacter[]): boolean {
  if (COUCH.test(bed.catalogId)) return sims.some((s) => s.id !== sim.id && s.currentAction?.furnitureId === bed.instanceId);
  if (!BED.test(bed.catalogId)) return false;
  const baby =
    bed.catalogId === 'baby_crib' &&
    sims.some((s) => !s.isVisitor && ['newborn', 'infant'].includes(getSimAgeGroup(s)) && cotOf(house.furniture, sims, s)?.instanceId === bed.instanceId);
  return baby || sims.filter((s) => s.id !== sim.id && sleepsIn(s, bed.instanceId)).length >= placesIn(bed.catalogId);
}

/** Children like a bed of their own, grown-ups leave it to them */
export function bestBeds<T extends { pf: PlacedFurniture }>(sim: SimCharacter, beds: T[]): T[] {
  const young = ['child', 'teen'].includes(getSimAgeGroup(sim));
  const own = beds.filter((b) => (placesIn(b.pf.catalogId) === 1) === young);
  return own.length ? own : beds;
}

/** The free place nearest to `near` where something new blocks nobody's way; what belongs indoors stays there */
export function freePlaceFor(house: HouseLayout, catalogId: string, near: { x: number; z: number }, indoors: boolean) {
  const inside = getEnclosedIndoorCells(house);
  const gate = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };
  const before = reachableFrom(house, gate.x, gate.z).size;
  const spots: Array<{ x: number; z: number; rotation: 0 | 1; d: number }> = [];
  // On the same floor
  const x0 = isUp(near.x) ? UP_DX : 0;
  const [minX, maxX, minZ, maxZ] = indoors ? [x0, x0 + house.gridSize, 0, house.gridSize] : [LOT.minX + 1, LOT.maxX - 1, LOT.minZ + 1, LOT.maxZ - 1];
  // Outside, things go onto the grass, and a tree not right in front of the windows
  const tree = catalogId === 'garden_tree';
  const awkward = (x: number, z: number) => {
    if (indoors) return 0;
    const close = tree && [-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dz) => inside.has(`${x + dx},${z + dz}`)));
    return (house.floorTiles[`${x},${z}`] ? 20 : 0) + (close ? 20 : 0);
  };
  for (let x = minX; x < maxX; x++)
    for (let z = minZ; z < maxZ; z++)
      for (const rotation of [0, 1] as const)
        if (canPlaceFurniture(house, catalogId, x, z, rotation) && getFurnitureFootprint(catalogId, x, z, rotation).cells.every((c) => inside.has(`${c.x},${c.z}`) === indoors))
          spots.push({ x, z, rotation, d: Math.hypot(x - near.x, z - near.z) + awkward(x, z) });
  spots.sort((a, b) => a.d - b.d);
  for (const s of spots) {
    const thing: PlacedFurniture = { instanceId: 'try', catalogId, gridX: s.x, gridZ: s.z, rotation: s.rotation, color: '#fff' };
    const after = reachableFrom({ ...house, furniture: [...house.furniture, thing] }, gate.x, gate.z);
    if (after.size === before - cellsOf(thing).length && reachesFurniture(house, thing, after)) return s;
  }
  return null;
}

const VITAL = /^(bed_|baby_|toilet_|fridge|shower|bathtub|vanity)/;
const FIXED = /stairs|pool|fence|gate|mailbox|trash|tree_/;

const barredIn = (house: HouseLayout) => {
  const open = reachableFrom(house, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5);
  return house.furniture.filter((f) => CATALOG_MAP[f.catalogId]?.interactions.length && !reachesFurniture(house, f, open));
};

/** Moves the one thing that shuts the family out of a room, if there is such a thing */
function clearWay(house: HouseLayout, barred: PlacedFurniture[]): { house: HouseLayout; name: string } | null {
  const vital = (list: PlacedFurniture[]) => list.filter((f) => VITAL.test(f.catalogId)).length;
  let best: { f: PlacedFurniture; left: number } | null = null;
  for (const f of house.furniture) {
    if (FIXED.test(f.catalogId) || CATALOG_MAP[f.catalogId]?.isWalkable) continue;
    const left = vital(barredIn({ ...house, furniture: house.furniture.filter((o) => o !== f) }));
    const size = cellsOf(f).length;
    if (left < vital(barred.filter((o) => o !== f)) && (!best || left < best.left || (left === best.left && size < cellsOf(best.f).length))) best = { f, left };
  }
  if (!best) return null;
  const { f } = best;
  const rest = { ...house, furniture: house.furniture.filter((o) => o !== f) };
  const at = freePlaceFor(rest, f.catalogId, { x: f.gridX, z: f.gridZ }, getEnclosedIndoorCells(house).has(`${f.gridX},${f.gridZ}`));
  if (!at || (at.x === f.gridX && at.z === f.gridZ)) return null;
  const furniture = house.furniture.map((o) => (o === f ? { ...f, gridX: at.x, gridZ: at.z, rotation: at.rotation } : o));
  return { house: { ...house, furniture }, name: CATALOG_MAP[f.catalogId]?.name ?? '' };
}

/** Sends surplus sleepers away, gives toddlers their bed and says when furniture bars the way */
export function bedStep(prev: GameState, res: SimulationStepResult): SimulationStepResult {
  let { state } = res;
  if (state.visitingFriendId || state.venue) return res;
  const events = [...res.events];
  let house = state.house;

  // --- Too many in a bed, or the wrong ones ---
  const taken = new Map<string, number>();
  const order = [...state.sims].filter((s) => s.currentAction?.animation === 'sleep' && s.currentAction.furnitureId);
  const lies = (s: SimCharacter) => (s.path?.length ? 0 : 1);
  order.sort((a, b) => lies(b) - lies(a) || (b.currentAction!.elapsedSec ?? 0) - (a.currentAction!.elapsedSec ?? 0));
  const out = new Set<string>();
  for (const s of order) {
    const bed = house.furniture.find((f) => f.instanceId === s.currentAction!.furnitureId);
    if (!bed || !(BED.test(bed.catalogId) || COUCH.test(bed.catalogId))) continue;
    const n = taken.get(bed.instanceId) ?? 0;
    if (n >= placesIn(bed.catalogId) || !bedFits(s, bed.catalogId) || bedFull({ ...s }, { ...bed }, house, state.sims.filter((o) => !sleepsIn(o, bed.instanceId)))) out.add(s.id);
    else taken.set(bed.instanceId, n + 1);
  }
  if (out.size) state = { ...state, sims: state.sims.map((s) => (out.has(s.id) ? cancelSimCurrentAction(s, house, state.sims) : s)) };

  if (Math.floor(prev.timeOfDay * 6) === Math.floor(state.timeOfDay * 6)) return state === res.state ? res : { ...res, state };

  // --- Things nobody can get to ---
  let barred = barredIn(house);
  const namesOf = (list: PlacedFurniture[]) => [...new Set(list.map((f) => CATALOG_MAP[f.catalogId]!.name))].sort().join(', ');
  // Tried once for every new muddle
  const moved = namesOf(barred) !== (state.barredNote ?? '') && barred.some((f) => VITAL.test(f.catalogId)) ? clearWay(house, barred) : null;
  if (moved) {
    house = moved.house;
    state = { ...state, house };
    barred = barredIn(house);
    events.push({ title: 'Прохід був загороджений', subtitle: `${moved.name}: пересунуто, щоб усі могли пройти`, kind: 'info' });
  }
  const names = namesOf(barred);
  if (names !== (state.barredNote ?? '')) {
    state = { ...state, barredNote: names };
    if (names) events.push({ title: 'Меблі загороджують прохід', subtitle: `Ніхто не дістанеться: ${names}`, kind: 'warning' });
  }

  // --- A small bed for every toddler ---
  const home = state.sims.filter((s) => !s.isVisitor);
  const toddlers = home.filter((s) => getSimAgeGroup(s) === 'toddler');
  if (toddlers.length) {
    const free = house.furniture.filter((f) => isSmallBed(f.catalogId) && !bedFull({ id: '' } as SimCharacter, f, house, home.filter((s) => getSimAgeGroup(s) !== 'toddler')));
    // No room: tried again once the furniture stands differently
    const layout = `${toddlers.length}:${house.furniture.map((f) => `${f.gridX},${f.gridZ}`).join(';')}`;
    if (free.length < toddlers.length && state.bedAskedFor !== layout) {
      const kid = toddlers[free.length];
      const big = house.furniture.find((f) => /^bed_(double|queen)/.test(f.catalogId));
      const near = big ? { x: big.gridX, z: big.gridZ } : kid;
      const roomy = freePlaceFor(house, 'bed_child', near, true);
      const at = roomy ?? freePlaceFor(house, 'baby_crib', near, true);
      const name = kid.name.split(' ')[0];
      if (at) {
        const bed: PlacedFurniture = { instanceId: `kidbed_${Date.now()}`, catalogId: roomy ? 'bed_child' : 'baby_crib', gridX: at.x, gridZ: at.z, rotation: at.rotation, color: roomy ? '#38bdf8' : '#e8d5b7' };
        house = { ...house, furniture: [...house.furniture, bed] };
        state = { ...state, house };
        events.push({ title: `${name}: власне ліжечко`, subtitle: 'Дитяче ліжко вже стоїть. Пересунути його можна в будівництві', kind: 'info' });
      } else {
        state = { ...state, bedAskedFor: layout };
        events.push({ title: `${name} не має ліжечка`, subtitle: 'Звільніть у домі місце для дитячого ліжка (2×1)', kind: 'warning' });
      }
    }
  } else if (state.bedAskedFor) state = { ...state, bedAskedFor: undefined };

  // --- Whoever stands inside a piece of furniture steps out of it ---
  const sims = state.sims.map((s) => (s.currentAction || s.path?.length ? s : findPathOrStay(s, house)));
  if (sims.some((s, i) => s !== state.sims[i])) state = { ...state, sims };
  return { ...res, state, events };
}
