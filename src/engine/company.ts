/**
 * Who stands where among other people: two who talk are in the same room and next to each other, with no wall
 * between them, and nobody stands in somebody else.
 */
import type { GameState, HouseLayout, SimCharacter } from '../types/game';
import { getSimAgeGroup } from './lifecycle';
import { isUp } from './levels';
import { buildNavGrid, findPathWorld, isCellWalkable, type NavGrid } from './pathfinding';
import { computeRoomIds, roomIdAt } from './rooms';

type Point = { x: number; z: number };
/** Closer than this two bodies are in each other */
export const BODY_GAP = 0.6;
/** Farther than this nobody talks */
const HEARS = 1.65;

let known: { walls: HouseLayout['walls']; tiles: HouseLayout['floorTiles']; ids: Uint8Array } | null = null;
function roomsOf(house: HouseLayout): Uint8Array {
  if (known?.walls !== house.walls || known.tiles !== house.floorTiles) known = { walls: house.walls, tiles: house.floorTiles, ids: computeRoomIds(house.walls, house.floorTiles) };
  return known.ids;
}

/** No wall, window or doorway on the straight line between two places */
export function openBetween(house: Pick<HouseLayout, 'walls'>, a: Point, b: Point): boolean {
  for (const w of house.walls) {
    const [pa, pb, qa, qb, at, from] = w.orientation === 'h' ? [a.z, b.z, a.x, b.x, w.z, w.x] : [a.x, b.x, a.z, b.z, w.x, w.z];
    if (pa < at === pb < at) continue;
    const q = qa + ((qb - qa) * (at - pa)) / (pb - pa);
    if (q >= from - 0.02 && q <= from + 1.02) return false;
  }
  return true;
}

export const sameRoom = (house: HouseLayout, a: Point, b: Point): boolean => {
  const ids = roomsOf(house);
  return isUp(a.x) === isUp(b.x) && roomIdAt(ids, a.x, a.z) === roomIdAt(ids, b.x, b.z);
};

/** Near enough to talk, and in the same room */
export const together = (house: HouseLayout, a: Point, b: Point): boolean =>
  Math.hypot(a.x - b.x, a.z - b.z) <= HEARS && sameRoom(house, a, b) && openBetween(house, a, b);

/** Where somebody is, or is about to stand */
const standing = (s: SimCharacter): Point => (s.path?.length ? { x: s.targetX, z: s.targetZ } : s);

function freePlace(house: HouseLayout, nav: NavGrid, me: SimCharacter, around: Point, rings: number[], others: Point[], first: number): Point | null {
  const list: Array<Point & { cost: number }> = [];
  rings.forEach((r, ring) => {
    for (let i = 0; i < 16; i++) {
      const a = first + (i * Math.PI) / 8;
      const p = { x: around.x + Math.cos(a) * r, z: around.z + Math.sin(a) * r };
      if (!isCellWalkable(nav, Math.floor(p.x), Math.floor(p.z)) || !sameRoom(house, p, around) || !openBetween(house, p, around)) continue;
      // Not with a shoulder in the wall either
      if ([[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].some(([dx, dz]) => !openBetween(house, p, { x: p.x + dx, z: p.z + dz }))) continue;
      if (others.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < BODY_GAP + 0.08)) continue;
      list.push({ ...p, cost: Math.hypot(p.x - me.x, p.z - me.z) + ring * 0.6 });
    }
  });
  list.sort((a, b) => a.cost - b.cost);
  let tries = 0;
  for (const p of list) {
    if (Math.hypot(p.x - me.x, p.z - me.z) < 0.05) return p;
    const path = findPathWorld(house, me.x, me.z, p.x, p.z);
    const end = path[path.length - 1];
    if (end && Math.hypot(end.x - p.x, end.z - p.z) < 0.25) return p;
    if (++tries > 5) return null;
  }
  return null;
}

/** Where to stand to talk to somebody: beside them in the same room, where nobody else is. Null: no way there */
export function talkSpot(house: HouseLayout, me: SimCharacter, partner: SimCharacter, sims: SimCharacter[]): Point | null {
  const others = sims.filter((o) => o.id !== me.id && o.id !== partner.id && !carried(o)).map(standing);
  const at = standing(partner);
  if (together(house, me, at) && !me.path?.length) {
    const d = Math.hypot(me.x - at.x, me.z - at.z);
    if (d > 0.72 && d < 1.25 && others.every((o) => Math.hypot(o.x - me.x, o.z - me.z) > BODY_GAP)) return { x: me.x, z: me.z };
  }
  return freePlace(house, buildNavGrid(house), me, at, [0.88, 1.15, 1.45], others, Math.atan2(me.z - at.z, me.x - at.x));
}

const carried = (s: SimCharacter) => ['newborn', 'infant'].includes(getSimAgeGroup(s));
const away = (s: SimCharacter) => /^(work_shift|part_time_shift|school_day|daycare|outing)$/.test(s.currentAction?.hobbyKind ?? '') && s.currentAction!.elapsedSec > 0;

/** Whoever stands about with nothing to do steps aside when somebody else is on the same spot */
export function crowdStep(house: HouseLayout, state: GameState): GameState {
  const here = state.sims.filter((s) => !carried(s) && !away(s));
  let moved: Map<string, SimCharacter> | null = null;
  let nav: NavGrid | null = null;
  for (let i = 0; i < here.length; i++) {
    const s = here[i];
    if (s.path?.length || s.currentAction || s.actionQueue?.length || s.waitsFor || s.isBurglar || s.customer || s.venueRole === 'staff') continue;
    const now = (o: SimCharacter) => standing(moved?.get(o.id) ?? o);
    const inMe = here.some((o, k) => {
      if (o === s || o.path?.length) return false;
      const at = now(o);
      // Of two idle ones the later goes
      return Math.hypot(at.x - s.x, at.z - s.z) < BODY_GAP && (o.currentAction || k < i);
    });
    if (!inMe) continue;
    nav ??= buildNavGrid(house);
    const p = freePlace(house, nav, s, s, [0.75, 1.1, 1.6], here.filter((o) => o !== s).map(now), i * 2.4);
    if (!p) continue;
    const path = findPathWorld(house, s.x, s.z, p.x, p.z);
    if (path.length) (moved ??= new Map()).set(s.id, { ...s, path, targetX: path[path.length - 1].x, targetZ: path[path.length - 1].z });
  }
  return moved ? { ...state, sims: state.sims.map((s) => moved!.get(s.id) ?? s) } : state;
}
