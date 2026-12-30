/**
 * A bathroom belongs to whoever is using it: the others wait at the door until it is free. Husband and
 * wife may come in to each other, and little ones are never left alone.
 */
import { CATALOG_MAP } from '../data/catalog';
import type { GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { getActiveHouse, getFurnitureCenterWorld, getRelationship, prepareActionStart, type SimulationStepResult } from './gameLogic';
import { getSimAgeGroup } from './lifecycle';
import { buildNavGrid, findPathWorld, isCellWalkable } from './pathfinding';
import { isUp } from './levels';
import { computeRoomIds, roomIdAt } from './rooms';

const PRIVATE = /^(toilet_|shower_|bathtub_)/;
/** Work on the thing itself needs no closed door */
const CHORE = /^(clean_|repair_|craft_|unreachable_)/;
/** With one of these in it a room is no bathroom that could be shut */
const LIVED_IN = /^(bed_|sofa_|loveseat|fridge|stove|baby_crib)/;
/** Whoever has to leave for work, school or the daycare is not held up */
const URGENT = new Set(['work_shift', 'part_time_shift', 'school_day', 'daycare', 'escort', 'escorted']);
/** How far from the door the first one waits, and how much room each further one takes */
const QUEUE_AT = 1.5;
const QUEUE_GAP = 0.7;

type Point = { x: number; z: number };

let known: { walls: HouseLayout['walls']; tiles: HouseLayout['floorTiles']; ids: Uint8Array } | null = null;
function roomsOf(house: HouseLayout): Uint8Array {
  if (known?.walls !== house.walls || known.tiles !== house.floorTiles) known = { walls: house.walls, tiles: house.floorTiles, ids: computeRoomIds(house.walls, house.floorTiles) };
  return known.ids;
}

const roomOf = (ids: Uint8Array, f: PlacedFurniture) => {
  const at = getFurnitureCenterWorld(f);
  return roomIdAt(ids, at.x, at.z);
};

/** The bathroom in which this action needs to be undisturbed, or 0 */
function privateRoom(house: HouseLayout, ids: Uint8Array, a: SimAction | null | undefined): number {
  if (!a?.furnitureId || CHORE.test(a.id)) return 0;
  const f = house.furniture.find((o) => o.instanceId === a.furnitureId);
  if (!f || !PRIVATE.test(f.catalogId)) return 0;
  const room = roomOf(ids, f);
  if (!room || house.furniture.some((o) => LIVED_IN.test(o.catalogId) && roomOf(ids, o) === room)) return 0;
  return room;
}

/** Nobody starts a chat with somebody in the bath */
export const undisturbed = (house: HouseLayout, s: SimCharacter): boolean => privateRoom(house, roomsOf(house), s.currentAction) > 0;

const little = (s: SimCharacter) => ['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
const carried = (s: SimCharacter) => ['newborn', 'infant'].includes(getSimAgeGroup(s));

/** May `s` be in the room while `user` is using it? */
function welcome(g: Pick<GameState, 'relationships'>, s: SimCharacter, user: SimCharacter): boolean {
  return s.id === user.id || little(user) || carried(s) || !!s.isBurglar || getRelationship(g.relationships, s.id, user.id).familyRole === 'spouse';
}

/** Does `s` stand in the bathroom that `user` is coming to? Waiting there for a chat they would keep each other from everything */
export function inTheWay(g: Pick<GameState, 'relationships'>, house: HouseLayout, s: SimCharacter, user: SimCharacter): boolean {
  const ids = roomsOf(house);
  const room = privateRoom(house, ids, user.currentAction);
  return room > 0 && roomIdAt(ids, s.x, s.z) === room && !welcome(g, s, user);
}

/** Is somebody using the bathroom this thing stands in? Then a Sim who may choose goes elsewhere */
export function bathroomTaken(g: Pick<GameState, 'relationships' | 'sims'>, house: HouseLayout, s: SimCharacter, f: PlacedFurniture): boolean {
  if (CATALOG_MAP[f.catalogId]?.category !== 'bath') return false;
  const ids = roomsOf(house);
  const room = roomOf(ids, f);
  return room > 0 && g.sims.some((o) => privateRoom(house, ids, o.currentAction) === room && !welcome(g, s, o));
}

/** How far along its way a Sim comes to that room, or null when the way does not lead there */
function wayInto(ids: Uint8Array, s: SimCharacter, room: number): number | null {
  let [x, z, gone] = [s.x, s.z, 0];
  for (const p of s.path ?? []) {
    const len = Math.hypot(p.x - x, p.z - z);
    // The head of the stairs is the same place on another floor
    if (isUp(p.x) === isUp(x)) {
      for (let d = 0.2; d < len; d += 0.2) if (roomIdAt(ids, x + ((p.x - x) * d) / len, z + ((p.z - z) * d) / len) === room) return gone + d;
      gone += len;
    }
    if (roomIdAt(ids, p.x, p.z) === room) return gone;
    [x, z] = [p.x, p.z];
  }
  return null;
}

/** To a place outside, a few steps from the door, where nobody stands */
function wayOut(house: HouseLayout, ids: Uint8Array, s: SimCharacter, room: number, sims: Iterable<SimCharacter>): Point[] | null {
  const people = [...sims].filter((o) => o.id !== s.id).map((o) => ({ x: o.targetX, z: o.targetZ }));
  const nav = buildNavGrid(house);
  const doors = house.walls.filter((w) => w.opening === 'door').map((w) => ({ x: w.x + (w.orientation === 'h' ? 0.5 : 0), z: w.z + (w.orientation === 'h' ? 0 : 0.5) }));
  const spots: Array<Point & { d: number }> = [];
  for (let dx = -6; dx <= 6; dx++)
    for (let dz = -6; dz <= 6; dz++) {
      const [x, z] = [Math.floor(s.x) + dx, Math.floor(s.z) + dz];
      const at = { x: x + 0.5, z: z + 0.5 };
      if (isUp(x) !== isUp(s.x) || roomIdAt(ids, at.x, at.z) === room || !isCellWalkable(nav, x, z)) continue;
      if (doors.some((d) => Math.hypot(d.x - at.x, d.z - at.z) < 1.4) || people.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < 0.6)) continue;
      spots.push({ ...at, d: Math.hypot(dx, dz) });
    }
  spots.sort((a, b) => a.d - b.d);
  let best: { path: Point[]; len: number } | null = null;
  for (const p of spots.slice(0, 8)) {
    const path = findPathWorld(house, s.x, s.z, p.x, p.z);
    const end = path[path.length - 1];
    if (!end || Math.hypot(end.x - p.x, end.z - p.z) > 0.3) continue;
    let [len, at] = [0, { x: s.x, z: s.z } as Point];
    for (const q of path) [len, at] = [len + Math.hypot(q.x - at.x, q.z - at.z), q];
    if (!best || len < best.len) best = { path, len };
  }
  return best?.path ?? null;
}

const stop = (s: SimCharacter, at: Point): SimCharacter => ({ ...s, x: at.x, z: at.z, targetX: at.x, targetZ: at.z, path: [] });

export function privacyStep(prev: GameState, res: SimulationStepResult): SimulationStepResult {
  const g = res.state;
  if (g.venue) return res;
  const house = getActiveHouse(g);
  const ids = roomsOf(house);
  const wants = new Map<string, number>();
  if (!g.fire)
    for (const s of g.sims) {
      const room = privateRoom(house, ids, s.currentAction);
      if (room) wants.set(s.id, room);
    }
  if (!wants.size && !g.sims.some((s) => s.waitsFor || s.waitsRoom)) return res;

  const sims = new Map(g.sims.map((s) => [s.id, s]));
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const roomAt = (s: Point) => roomIdAt(ids, s.x, s.z);
  // A Sim that stepped over the threshold just now has not really gone in yet
  const inside = (s: SimCharacter, room: number) => roomAt(s) === room && roomAt(before.get(s.id) ?? s) === room;

  for (const room of new Set(wants.values())) {
    const users = g.sims.filter((s) => wants.get(s.id) === room && inside(s, room)).sort((a, b) => b.currentAction!.elapsedSec - a.currentAction!.elapsedSec);
    const holders: SimCharacter[] = [];
    const leave = (s: SimCharacter) => {
      const path = wayOut(house, ids, s, room, sims.values());
      if (!path) return;
      const end = path[path.length - 1];
      // What they came for is done later; a chat is over
      const again = s.currentAction?.furnitureId && !s.currentAction.auto && !s.currentAction.id.startsWith('unreachable_') ? [{ ...s.currentAction, elapsedSec: 0 }] : [];
      sims.set(s.id, { ...s, currentAction: null, waitsFor: undefined, actionQueue: [...again, ...(s.actionQueue ?? [])].slice(0, 8), path, targetX: end.x, targetZ: end.z });
    };
    for (const u of users) {
      if (holders.every((h) => welcome(g, u, h))) holders.push(u);
      else leave(u);
    }
    // Whoever is still about in there goes out
    const leaves = (s: SimCharacter) => {
      const end = s.path?.[s.path.length - 1];
      return !!end && roomAt(end) !== room;
    };
    const others = g.sims.filter((s) => inside(s, room) && wants.get(s.id) !== room);
    for (const s of others) if (!leaves(s) && holders.some((h) => !welcome(g, s, h))) leave(s);

    // Those on their way in: whose turn it is, then those at the door, then the nearest
    const rank = (c: { s: SimCharacter; waits: boolean }) => (c.waits ? 1 : c.s.waitsRoom === room ? 0 : 2);
    const coming = g.sims
      .filter((s) => !inside(s, room) && !URGENT.has(s.currentAction?.hobbyKind ?? '') && !s.isBurglar && !s.customer)
      .map((s) => {
        if (s.waitsFor && s.waitsFor === s.currentAction?.id) return { s, d: s.waitsRoom === room ? QUEUE_AT : null, waits: true };
        // Whose turn has come keeps it on the way in
        const turn = s.waitsRoom === room && wants.get(s.id) === room;
        return { s, d: turn || roomAt(s) === room ? 0 : wayInto(ids, s, room), waits: false };
      })
      .filter((c): c is { s: SimCharacter; d: number; waits: boolean } => c.d !== null)
      .sort((a, b) => rank(a) - rank(b) || (a.s.waitsSince ?? 0) - (b.s.waitsSince ?? 0) || a.d - b.d);
    let queue = 0;
    for (const { s, d, waits } of coming) {
      if (!waits && d > QUEUE_AT + queue * QUEUE_GAP) continue;
      const forSelf = wants.get(s.id) === room;
      const disturbs = forSelf ? g.sims.filter((o) => roomAt(o) === room && wants.get(o.id) !== room && !welcome(g, o, s)) : [];
      // Whoever only wants to look in lets those go first who need the room
      const first = forSelf ? holders : g.sims.filter((o) => wants.get(o.id) === room);
      const shut = first.some((h) => !welcome(g, s, h)) || disturbs.length > 0;
      if (!shut) {
        if (forSelf) holders.push(s);
        if (waits) sims.set(s.id, { ...goOn(s, house, g.sims), waitsRoom: forSelf ? room : undefined, waitsSince: forSelf ? s.waitsSince : undefined });
        continue;
      }
      // Idlers in there make room for the one at the door
      for (const o of disturbs) if (!o.currentAction && !o.path?.length) leave(o);
      queue++;
      if (waits) continue;
      const at = roomAt(s) === room ? (before.get(s.id) ?? s) : s;
      const a = s.currentAction;
      // What was only an idea of their own is dropped, and nobody just strolls in
      const still = stop(s, at);
      if (!a || a.auto) {
        sims.set(s.id, { ...still, currentAction: null });
        continue;
      }
      const waiting: SimCharacter = { ...still, currentAction: { ...a, elapsedSec: 0 }, waitsFor: a.id, waitsRoom: room, waitsSince: g.day * 24 + g.timeOfDay };
      // Not in the same place as the one who waits already
      const crowded = [...sims.values()].some((o) => o.id !== s.id && o.waitsFor && Math.hypot(o.targetX - at.x, o.targetZ - at.z) < 0.6);
      const path = crowded ? wayOut(house, ids, still, room, sims.values()) : null;
      const end = path?.[path.length - 1];
      sims.set(s.id, end ? { ...waiting, path: path!, targetX: end.x, targetZ: end.z } : waiting);
    }
  }
  // Waiting for a room that nobody claims any more, or for something that was called off
  for (const s of sims.values())
    if (s.waitsRoom && !s.waitsFor ? wants.get(s.id) !== s.waitsRoom : s.waitsFor && (s.waitsFor !== s.currentAction?.id || ![...wants.values()].includes(s.waitsRoom ?? 0))) sims.set(s.id, goOn(s, house, g.sims));

  const list = g.sims.map((s) => sims.get(s.id)!);
  return list.some((s, i) => s !== g.sims[i]) ? { ...res, state: { ...g, sims: list } } : res;
}

function goOn(s: SimCharacter, house: HouseLayout, sims: SimCharacter[]): SimCharacter {
  const free: SimCharacter = { ...s, waitsFor: undefined, waitsRoom: undefined, waitsSince: undefined };
  if (!s.currentAction || s.waitsFor !== s.currentAction.id) return free;
  const go = prepareActionStart(free, s.currentAction, house, sims);
  return { ...free, currentAction: go.action, targetX: go.targetX, targetZ: go.targetZ, path: go.path };
}
