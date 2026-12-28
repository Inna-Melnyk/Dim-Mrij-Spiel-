/**
 * Celebrations as real evenings: hired things are set up, guests dance, eat and talk, there are goals
 * and small scenes everybody takes part in (wedding ceremony, first dance, cake, toast).
 */
import { isPartyThing, PARTY_GOALS, PARTY_GRADES, PARTY_THINGS, TOASTS, type PartyGoalId, type PartySceneId } from '../data/party';
import { CATALOG_MAP } from '../data/catalog';
import type { GameState, HouseLayout, LiveParty, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { isLeavingOrAway } from './childcare';
import { EVENT_KINDS, visitorIdOf } from './contacts';
import { finishedAction, withMood } from './dailyLife';
import {
  appendMemory,
  canPlaceFurniture,
  enqueueSimActions,
  getFurnitureFootprint,
  getRelationship,
  syncFriend,
  type SimulationStepResult,
} from './gameLogic';
import { getSimAgeGroup, isBirthdayNear } from './lifecycle';
import { LOT_GATE_CELL } from './lot';
import { buildNavGrid, canCrossOrthogonal, isCellWalkable } from './pathfinding';
import { computeRoomIds, roomIdAt } from './rooms';
import { seasonOf } from './seasons';
import { isGuest } from './social';

type Spot = { x: number; z: number };
type Rel = GameState['relationships'][number];

const first = (s: { name: string }) => s.name.split(' ')[0];
const oneOf = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const key = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;
const MIN = 1 / 60;

const walks = (s: SimCharacter) => !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
const asleep = (s: SimCharacter) => s.currentAction?.animation === 'sleep' && !s.path?.length;
/** At home, awake and able to join in */
const joins = (s: SimCharacter) =>
  walks(s) && (!s.isVisitor || isGuest(s)) && !isLeavingOrAway(s) && !asleep(s) && !s.currentAction?.id.startsWith('guest_home');

/** The person this Sim is engaged to, at home or among the neighbours */
export function fianceIdOf(relationships: Rel[], simId: string): string | null {
  const r = relationships.find((x) => x.familyRole === 'fiance' && (x.simAId === simId || x.simBId === simId));
  return r ? (r.simAId === simId ? r.simBId : r.simAId) : null;
}

// --- Room for it all ---------------------------------------------------------------------------------------

/** Every cell of the ground floor one can walk to from the gate */
function reachable(house: HouseLayout): Set<string> {
  const nav = buildNavGrid(house);
  const seen = new Set<string>([key(LOT_GATE_CELL.x, LOT_GATE_CELL.z)]);
  const todo: Array<[number, number]> = [[LOT_GATE_CELL.x, LOT_GATE_CELL.z]];
  while (todo.length) {
    const [x, z] = todo.pop()!;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      if (seen.has(key(nx, nz)) || nx > LOT_GATE_CELL.x + 20 || !isCellWalkable(nav, nx, nz) || !canCrossOrthogonal(nav, x, z, nx, nz)) continue;
      seen.add(key(nx, nz));
      todo.push([nx, nz]);
    }
  }
  return seen;
}

const cellOf = (k: string): Spot => {
  const [x, z] = k.split(',').map(Number);
  return { x: x + 0.5, z: z + 0.5 };
};
const FORWARD: Spot[] = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }];
const away = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

interface Setup {
  house: HouseLayout;
  floor: Spot;
  altar?: LiveParty['altar'];
}

/** Finds the best place for the evening and carries the hired things there */
function setUp(state: GameState, kind: LiveParty['kind'], id: string): Setup {
  let house: HouseLayout = { ...state.house, furniture: state.house.furniture.filter((f) => !isPartyThing(f.catalogId)) };
  const rooms = computeRoomIds(house.walls, house.floorTiles);
  const zone = (p: Spot) => roomIdAt(rooms, p.x, p.z);
  let free = reachable(house);
  const nice = seasonOf(state.day) !== 'winter' && !['rain', 'snow'].includes(state.weather ?? 'sunny');
  const gate = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };

  // The dance floor: as much open space around it as possible
  let floor = gate;
  let best = -Infinity;
  for (const k of free) {
    const p = cellOf(k);
    const inside = zone(p) > 0;
    let room = 0;
    for (const o of free) {
      const q = cellOf(o);
      if (away(p, q) < 2.9 && zone(q) === zone(p)) room++;
    }
    const score = Math.min(room, 21) + (inside ? (nice ? (kind === 'wedding' ? -7 : 2) : 14) : 0) - Math.max(0, 5 - away(p, gate)) * 2;
    if (score > best) {
      best = score;
      floor = p;
    }
  }

  let n = 0;
  /** Puts a thing down when nobody is cut off by it */
  const place = (catalogId: string, x: number, z: number, rotation: 0 | 1 | 2 | 3): boolean => {
    if (!canPlaceFurniture(house, catalogId, x, z, rotation)) return false;
    const { cells } = getFurnitureFootprint(catalogId, x, z, rotation);
    if (cells.some((c) => !free.has(key(c.x, c.z)) || away({ x: c.x + 0.5, z: c.z + 0.5 }, gate) < 1.6)) return false;
    const thing: PlacedFurniture = { instanceId: `${id}_${n}`, catalogId, gridX: x, gridZ: z, rotation, color: CATALOG_MAP[catalogId].defaultColor };
    const next = { ...house, furniture: [...house.furniture, thing] };
    const left = reachable(next);
    if (left.size < free.size - cells.length) return false;
    house = next;
    free = left;
    n++;
    return true;
  };

  let altar: Setup['altar'];
  for (const catalogId of PARTY_THINGS[kind]) {
    if (catalogId === 'party_speaker' && house.furniture.some((f) => f.catalogId === 'music_speaker')) continue;
    const same = (p: Spot) => zone(p) === zone(floor);
    const spots = [...free].map(cellOf).filter((p) => catalogId !== 'wedding_arch' || same(p));
    if (catalogId === 'wedding_arch') {
      // Two in front of the arch, rows of guests behind them
      const tries: Array<{ x: number; z: number; r: 0 | 1 | 2 | 3; open: number }> = [];
      for (const p of spots)
        for (const r of [0, 1, 2, 3] as const) {
          const [x, z] = [Math.floor(p.x), Math.floor(p.z)];
          if (!canPlaceFurniture(house, catalogId, x, z, r)) continue;
          const f = FORWARD[r];
          const { w, d } = getFurnitureFootprint(catalogId, x, z, r);
          const mid = { x: x + w / 2, z: z + d / 2 };
          let open = 0;
          for (let row = 1; row <= 4; row++)
            for (const side of [-1.5, -0.5, 0.5, 1.5]) {
              const q = { x: mid.x + f.x * row + f.z * side, z: mid.z + f.z * row + f.x * side };
              if (free.has(key(q.x, q.z)) && zone(q) === zone(floor)) open += row === 1 && Math.abs(side) < 1 ? 3 : 1;
            }
          open -= Math.max(0, 4 - away(mid, gate)) * 2;
          if (open >= 9) tries.push({ x, z, r, open });
        }
      const at = tries.sort((a, b) => b.open - a.open).slice(0, 60).find((t) => place(catalogId, t.x, t.z, t.r));
      if (at) {
        const f = FORWARD[at.r];
        const { w, d } = getFurnitureFootprint(catalogId, at.x, at.z, at.r);
        altar = { x: at.x + w / 2 + f.x, z: at.z + d / 2 + f.z, fx: f.x, fz: f.z };
      }
      continue;
    }
    // Everything else stands around the dance floor, out of the way of the ceremony
    const clear = (p: Spot) => {
      if (!altar) return 9;
      const [dx, dz] = [p.x - altar.x, p.z - altar.z];
      const ahead = dx * altar.fx + dz * altar.fz;
      return ahead > -0.8 && ahead < 3.4 && Math.abs(dx * altar.fz - dz * altar.fx) < 2 ? 0 : 9;
    };
    // (in a small room there may be no space left: then next door)
    const cost = (p: Spot) => Math.abs(away(p, floor) - 2.6) - clear(p) + (same(p) ? 0 : 4);
    spots.sort((a, b) => cost(a) - cost(b));
    for (const p of spots) {
      if (away(p, floor) < 1.5) continue;
      const towards = Math.abs(floor.x - p.x) > Math.abs(floor.z - p.z) ? (floor.x > p.x ? 1 : 3) : floor.z > p.z ? 0 : 2;
      if (place(catalogId, Math.floor(p.x), Math.floor(p.z), towards)) break;
    }
  }
  return { house, floor, altar };
}

/** Free cells around a place, the nearest first */
function spotsAround(house: HouseLayout, at: Spot, taken: Spot[]): Spot[] {
  const rooms = computeRoomIds(house.walls, house.floorTiles);
  const home = roomIdAt(rooms, at.x, at.z);
  return [...reachable(house)]
    .map(cellOf)
    .filter((p) => roomIdAt(rooms, p.x, p.z) === home && taken.every((t) => away(t, p) > 0.75))
    .sort((a, b) => away(a, at) - away(b, at));
}

// --- What people do ----------------------------------------------------------------------------------------

let count = 0;
const act = (id: string, label: string, at: Spot, minutes: number, animation: SimAction['animation'], extra: Partial<SimAction> = {}): SimAction => ({
  id: `party_${id}_${Date.now()}${count++}`,
  label,
  targetX: at.x,
  targetZ: at.z,
  durationSec: minutes,
  elapsedSec: 0,
  needEffects: {},
  animation,
  ...extra,
});

/** Drops everything and goes there */
function send(state: GameState, s: SimCharacter, a: SimAction): SimCharacter {
  const idle = { ...s, currentAction: null, actionQueue: [], path: [], targetX: s.x, targetZ: s.z, carryingProp: null };
  return enqueueSimActions(idle, [a], state.house, state.sims);
}
/** Does it right where they stand */
const hold = (s: SimCharacter, a: SimAction): SimCharacter => ({
  ...s,
  currentAction: { ...a, targetX: s.x, targetZ: s.z },
  actionQueue: [],
  path: [],
  targetX: s.x,
  targetZ: s.z,
});
const doing = (s: SimCharacter | undefined, id: string) => Boolean(s?.currentAction?.id.startsWith(`party_${id}_`));
const arrived = (s: SimCharacter | undefined) => doing(s, 'go') && !s!.path?.length && s!.currentAction!.elapsedSec > 0;

const thing = (house: HouseLayout, id: string): Spot | null => {
  const f = house.furniture.find((x) => x.catalogId === id);
  if (!f) return null;
  const { w, d } = getFurnitureFootprint(f.catalogId, f.gridX, f.gridZ, f.rotation);
  return { x: f.gridX + w / 2, z: f.gridZ + d / 2 };
};
export const musicAt = (house: HouseLayout): Spot | null => thing(house, 'music_speaker') ?? thing(house, 'party_speaker');

/** What somebody without a plan does at a party */
function amuse(state: GameState, party: LiveParty, s: SimCharacter): SimCharacter {
  const taken = state.sims.filter((o) => o.id !== s.id && !isLeavingOrAway(o)).map((o) => ({ x: o.targetX, z: o.targetZ }));
  const buffet = thing(state.house, 'party_buffet');
  if (buffet && Math.random() < 0.42) {
    const at = spotsAround(state.house, buffet, taken)[0];
    if (at && away(at, buffet) < 2.2) {
      const drink = Math.random() < 0.4;
      return send(state, s, act(drink ? 'punch' : 'snack', drink ? 'П’є пунш' : 'Смакує частуванням', at, 9, 'eat', {
        needEffects: drink ? { hunger: 6, fun: 12, bladder: -6 } : { hunger: 26, fun: 8 },
        lookAt: buffet,
        auto: true,
      }));
    }
  }
  const at = spotsAround(state.house, party.floor, taken)[Math.floor(Math.random() * 4)];
  if (!at || away(at, party.floor) > 3.4) return s;
  return send(state, s, act('dance', 'Танцює', at, 18 + Math.random() * 12, 'dance', {
    needEffects: { fun: 34, energy: -4, social: 14 },
    lookAt: party.floor,
    auto: true,
  }));
}

// --- Scenes ------------------------------------------------------------------------------------------------

/** Who carries the scene: the two, the one with the cake, the one with the toast */
function leadsOf(state: GameState, party: LiveParty, id: PartySceneId, byId = state.selectedSimId): SimCharacter[] {
  const find = (x?: string) => state.sims.find((s) => s.id === x);
  if (id === 'toast') {
    const by = find(byId);
    return by && !by.isVisitor ? [by] : [];
  }
  if (id === 'candles') return [find(party.birthdayId)].filter((s): s is SimCharacter => Boolean(s));
  return (party.couple ?? []).map(find).filter((s): s is SimCharacter => Boolean(s));
}

/** Why this cannot start now, or null */
export function sceneLock(state: GameState, id: PartySceneId): string | null {
  const party = state.party;
  if (!party || state.visitingFriendId) return 'Свята немає';
  if (party.scene) return 'Зачекайте';
  if (id !== 'toast' && (party.done[id] ?? 0) > 0) return 'Уже було';
  const leads = leadsOf(state, party, id);
  if (id === 'candles' && leads[0] && !walks(leads[0])) return 'Замалий для свічок';
  if (leads.length < (id === 'toast' || id === 'candles' ? 1 : 2)) return 'Когось бракує';
  const busy = leads.find((s) => !joins(s));
  if (busy) return `${first(busy)}: ${asleep(busy) ? 'спить' : isLeavingOrAway(busy) ? 'не вдома' : 'не може'}`;
  if (id === 'toast' && (party.done.toast ?? 0) > 0) return 'Уже було';
  if ((id === 'waltz' || id === 'cake') && party.kind === 'wedding' && !party.done.ceremony) return 'Після церемонії';
  return null;
}

const SCENE_CALL: Record<PartySceneId, string> = {
  ceremony: 'Іде на церемонію',
  waltz: 'Збирається до танцю',
  cake: 'Іде до торта',
  candles: 'Іде до торта',
  toast: 'Слухає тост',
};

/** Where to look during the celebration */
export const partyView = (party: LiveParty): Spot =>
  party.altar && !party.done.ceremony ? { x: party.altar.x + party.altar.fx, z: party.altar.z + party.altar.fz } : party.floor;

export function startScene(state: GameState, id: PartySceneId): GameState {
  const party = state.party;
  if (!party || sceneLock(state, id)) return state;
  const leads = leadsOf(state, party, id);
  const cake = thing(state.house, party.kind === 'wedding' ? 'wedding_cake' : 'party_cake') ?? thing(state.house, 'party_buffet');
  const { altar, floor } = party;

  // Where the action is, and from where the others watch
  let centre: Spot = floor;
  let leadSpots: Spot[] = [floor];
  if (id === 'ceremony' && altar) {
    centre = altar;
    // The two face each other in front of the arch
    leadSpots = [-0.42, 0.42].map((k) => ({ x: altar.x + altar.fz * k, z: altar.z + altar.fx * k }));
  } else if (id === 'ceremony' || id === 'waltz') {
    if (party.kind === 'date') centre = spotsAround(state.house, { x: leads[0].x, z: leads[0].z }, [])[0] ?? floor;
    leadSpots = [-0.4, 0.4].map((k) => ({ x: centre.x + k, z: centre.z }));
  } else if (id !== 'toast' && cake) {
    centre = cake;
    leadSpots = [];
    const near = spotsAround(state.house, cake, []);
    for (const p of near) if (leadSpots.length < leads.length && leadSpots.every((q) => away(p, q) > 0.75)) leadSpots.push(p);
  }

  const taken = [...leadSpots];
  const seat = new Map<string, { at: Spot; look: Spot }>();
  leads.forEach((s, i) => seat.set(s.id, { at: leadSpots[i] ?? floor, look: leads.length > 1 && id !== 'cake' ? leadSpots[1 - i] : id === 'toast' ? { x: floor.x, z: floor.z + 2 } : centre }));
  const others = state.sims.filter((s) => joins(s) && !seat.has(s.id));
  const free = spotsAround(state.house, centre, []);
  const rows = altar && id === 'ceremony' ? [2, 3, 4].flatMap((row) => [-0.55, 0.55, -1.5, 1.5].map((side) => ({ x: altar.x + altar.fx * row + altar.fz * side, z: altar.z + altar.fz * row + altar.fx * side }))) : [];
  const open = new Set(free.map((p) => key(p.x, p.z)));
  for (const s of others) {
    const at =
      rows.find((p) => open.has(key(p.x, p.z)) && taken.every((t) => away(t, p) > 0.8)) ??
      free.find((p) => away(p, centre) > 1.5 && taken.every((t) => away(t, p) > 0.8));
    if (!at) continue;
    taken.push(at);
    seat.set(s.id, { at, look: centre });
  }
  const label = SCENE_CALL[id];
  return {
    ...state,
    party: { ...party, scene: { id, phase: 'gather', since: nowOf(state), leads: leads.map((s) => s.id) } },
    sims: state.sims.map((s) => {
      const p = seat.get(s.id);
      return p ? send(state, s, act('go', label, p.at, 240, 'idle', { lookAt: p.look })) : s;
    }),
  };
}

/** How long each part of a scene takes, in game minutes */
const PHASES: Record<PartySceneId, Array<[string, number]>> = {
  ceremony: [['vow', 14], ['ring', 6], ['kiss', 5], ['cheer', 7]],
  waltz: [['waltz', 22], ['clap', 4]],
  cake: [['cut', 7], ['clap', 4]],
  candles: [['blow', 9], ['clap', 5]],
  toast: [['toast', 9], ['cheer', 6]],
};

/** The parts for the ones in the middle and for everybody else */
const PARTS: Record<string, { lead: [string, string, SimAction['animation']]; rest: [string, string] }> = {
  vow: { lead: ['vow', 'Обітниці', 'talk'], rest: ['watch', 'Слухає обітниці'] },
  ring: { lead: ['ring', 'Обмін обручками', 'talk'], rest: ['watch', 'Дивиться, як міняються обручками'] },
  kiss: { lead: ['kiss', 'Поцілунок', 'hug'], rest: ['clap', 'Аплодує'] },
  waltz: { lead: ['waltz', 'Повільний танець', 'dance'], rest: ['watch', 'Милується танцем'] },
  cut: { lead: ['cut', 'Розрізає торт', 'cook'], rest: ['watch', 'Чекає на торт'] },
  blow: { lead: ['blow', 'Задуває свічки', 'idle'], rest: ['clap', 'Співає «Многая літа»'] },
  toast: { lead: ['toast', 'Виголошує тост', 'talk'], rest: ['watch', 'Слухає тост'] },
  clap: { lead: ['clap', 'Усміхається гостям', 'idle'], rest: ['clap', 'Аплодує'] },
  cheer: { lead: ['cheer', 'Піднімає келих', 'idle'], rest: ['cheer', 'Піднімає келих'] },
};

type Events = SimulationStepResult['events'];

/** The two are married now */
function wed(state: GameState, party: LiveParty, events: Events): GameState {
  const [a, b] = party.couple!.map((id) => state.sims.find((s) => s.id === id)!);
  const now = nowOf(state);
  const old = getRelationship(state.relationships, a.id, b.id);
  const rel: Rel = {
    ...old,
    familyRole: 'spouse',
    roleSinceDay: old.familyRole === 'spouse' ? old.roleSinceDay : state.day,
    friendship: Math.min(100, old.friendship + 6),
    romance: Math.min(100, old.romance + 8),
    lastDay: state.day,
  };
  const relationships = [...state.relationships.filter((r) => r.pairKey !== old.pairKey), rel];
  events.push({ title: `💍 ${first(a)} і ${first(b)} одружилися!`, subtitle: 'Гості аплодують стоячи', kind: 'reward' });
  const grown = state.sims.filter((s) => !s.isVisitor && s.id !== a.id && s.id !== b.id && ['young_adult', 'adult', 'elder'].includes(getSimAgeGroup(s)));
  const friendId = a.visitorFriendId ?? b.visitorFriendId;
  return {
    ...state,
    relationships,
    friends: friendId ? syncFriend(state.friends, friendId, relationships) : state.friends,
    party: {
      ...party,
      // Where to live is asked when the guests have gone
      housing: old.familyRole !== 'spouse' && (friendId || grown.length) ? { simId: a.id, partnerId: b.id, wedding: true } : undefined,
    },
    sims: state.sims.map((s) => {
      if (s.id !== a.id && s.id !== b.id) return s;
      const other = s.id === a.id ? b : a;
      return { ...withMood(s, 'romantic', 'Щойно одружені', now, 24), memories: appendMemory(s.memories ?? [], state.day, `Весілля з ${other.name}!`, 'romantic') };
    }),
  };
}

function playScene(state: GameState, events: Events, onAgeUp: () => void): GameState {
  let party = state.party!;
  const scene = party.scene!;
  const now = nowOf(state);
  const leads = scene.leads.map((id) => state.sims.find((s) => s.id === id));
  const gone = leads.some((s) => !s || !joins(s));
  const passed = (now - scene.since) / MIN;
  const stop = (sims = state.sims): GameState => ({
    ...state,
    party: { ...party, scene: undefined },
    sims: sims.map((s) => (/^party_(go|watch|clap|cheer|vow|ring|waltz|toast|cut)_/.test(s.currentAction?.id ?? '') ? { ...s, currentAction: null, path: [], targetX: s.x, targetZ: s.z } : s)),
  });
  if (gone) return stop();
  if (scene.phase === 'gather') {
    const there = leads.every(arrived);
    const waiting = state.sims.filter((s) => doing(s, 'go') && !arrived(s)).length;
    // Somebody was called away by the player
    if (leads.some((s) => !doing(s, 'go')) || (!there && passed > 60)) {
      events.push({ title: 'Не всі зібралися', subtitle: 'Спробуйте ще раз трохи згодом', kind: 'info' });
      return stop();
    }
    if (!there || (waiting > 0 && passed < 25)) return state;
  }
  const phases = PHASES[scene.id];
  const at = phases.findIndex(([p]) => p === scene.phase);
  if (at >= 0 && passed < phases[at][1]) return state;
  const next = phases[at + 1];

  if (!next) {
    const done = { ...party.done, [scene.id]: 1 };
    party = { ...party, done };
    const out = stop();
    const cake = scene.id === 'cake' || scene.id === 'candles' ? thing(state.house, scene.id === 'cake' ? 'wedding_cake' : 'party_cake') : null;
    if (!cake) return out;
    // A slice for everybody
    return { ...out, sims: out.sims.map((s) => (joins(s) && !s.currentAction ? hold(s, act('slice', 'Їсть торт', s, 10, 'eat', { needEffects: { hunger: 24, fun: 14 }, lookAt: cake })) : s)) };
  }

  let out: GameState = state;
  const [phase, minutes] = next;
  if (phase === 'kiss') {
    out = wed(state, party, events);
    party = out.party!;
  }
  if (phase === 'kiss' || (phase === 'clap' && scene.id !== 'waltz')) party = { ...party, confetti: now };
  if (phase === 'toast') events.push({ title: `🥂 ${first(leads[0]!)}: тост`, subtitle: `«${oneOf(TOASTS[party.kind])}»`, kind: 'info' });
  if (scene.id === 'candles' && phase === 'clap') onAgeUp();
  const part = PARTS[phase];
  return {
    ...out,
    party: { ...party, scene: { ...scene, phase, since: now } },
    sims: out.sims.map((s) => {
      const lead = scene.leads.indexOf(s.id);
      const look = s.currentAction?.lookAt;
      if (lead >= 0) {
        const other = scene.leads[1 - lead];
        const [id, label, animation] = part.lead;
        return hold(s, act(id, label, s, minutes + 30, animation, { lookAt: look, targetSimId: scene.leads.length > 1 && scene.id !== 'cake' ? other : undefined }));
      }
      if (!s.currentAction?.id.startsWith('party_') || s.path?.length) return s;
      if (doing(s, 'dance') || doing(s, 'snack') || doing(s, 'punch') || doing(s, 'slice')) return s;
      return hold(s, act(part.rest[0], part.rest[1], s, minutes + 30, 'idle', { lookAt: look, needEffects: { fun: 10, social: 10 } }));
    }),
  };
}

// --- The evening -------------------------------------------------------------------------------------------

function begin(prev: GameState, state: GameState, events: Events): GameState {
  const plan = prev.plannedEvent!;
  const now = nowOf(state);
  const kind = EVENT_KINDS[plan.kind];
  const host = state.sims.find((s) => s.id === plan.hostId);
  let couple: [string, string] | undefined;
  if (plan.kind === 'wedding') {
    const mate = plan.partnerId;
    const rel = mate ? getRelationship(state.relationships, plan.hostId, mate) : null;
    if (host && mate && state.sims.some((s) => s.id === mate) && (rel?.familyRole === 'fiance' || rel?.familyRole === 'spouse')) couple = [plan.hostId, mate];
    else events.push({ title: 'Церемонії не буде', subtitle: 'Наречених немає разом, але гості вже тут', kind: 'warning' });
  } else if (plan.kind === 'date') {
    const guest = state.sims.find((s) => s.visitorFriendId === plan.guestIds[0]);
    if (guest && host) couple = [plan.hostId, guest.id];
  }
  const id = `party_${Math.round(now * 100)}`;
  const { house, floor, altar } = setUp(state, plan.kind, id);
  const birthday = plan.kind === 'birthday' ? state.sims.filter((s) => !s.isVisitor && getSimAgeGroup(s) !== 'newborn' && isBirthdayNear(s, state.lifespan ?? 'normal')) : [];
  return {
    ...state,
    house,
    party: {
      id,
      kind: plan.kind,
      hostId: plan.hostId,
      guestIds: plan.guestIds.map(visitorIdOf),
      couple,
      birthdayId: birthday[0]?.id,
      birthdayStage: birthday[0] && getSimAgeGroup(birthday[0]),
      start: now,
      end: Math.min(now + kind.hours, state.day * 24 + 22),
      floor,
      altar,
      done: {},
    },
    // Guests come rested, and the two are dressed for the day
    sims: state.sims.map((x) => {
      const s = isGuest(x) ? { ...x, needs: { ...x.needs, energy: Math.max(95, x.needs.energy), hygiene: 90, bladder: 90 } } : x;
      return plan.kind === 'wedding' && couple?.includes(s.id) ? withMood(s, 'romantic', WEDDING_DAY, now, kind.hours) : s;
    }),
  };
}
export const WEDDING_DAY = 'День весілля';

const tidy = (house: HouseLayout): HouseLayout =>
  house.furniture.some((f) => isPartyThing(f.catalogId)) ? { ...house, furniture: house.furniture.filter((f) => !isPartyThing(f.catalogId)) } : house;

/** 0..1: how much of the evening's goals is done */
export function partyShare(party: LiveParty): number {
  const goals = PARTY_GOALS[party.kind];
  return goals.reduce((n, g) => n + Math.min(1, (party.done[g.id] ?? 0) / g.need), 0) / goals.length;
}
export const partyGrade = (party: LiveParty) => PARTY_GRADES.find((g) => partyShare(party) >= g.from - 1e-6)!;

function finish(state: GameState, events: Events): GameState {
  const party = state.party!;
  const now = nowOf(state);
  const grade = partyGrade(party);
  let relationships = state.relationships;
  let friends = state.friends;
  if (grade.friendship)
    for (const guest of party.guestIds) {
      if (!state.friends.some((f) => visitorIdOf(f.id) === guest)) continue;
      for (const s of state.sims) {
        if (s.isVisitor || !walks(s)) continue;
        const old = getRelationship(relationships, s.id, guest);
        relationships = [...relationships.filter((r) => r.pairKey !== old.pairKey), { ...old, friendship: Math.min(100, old.friendship + grade.friendship), lastDay: state.day }];
      }
      friends = syncFriend(friends, guest.replace(/^visitor_/, ''), relationships);
    }
  const stars = '★'.repeat(grade.stars) + '☆'.repeat(3 - grade.stars);
  events.push({
    title: `${EVENT_KINDS[party.kind].icon} ${grade.title} ${stars}`,
    subtitle: grade.points ? `Дружба з гостями +${grade.friendship} · +${grade.points} ★ господарям` : 'Наступного разу спробуйте більше завдань свята',
    kind: grade.stars >= 2 ? 'reward' : 'info',
  });
  const both = party.housing && [party.housing.simId, party.housing.partnerId].every((id) => state.sims.some((s) => s.id === id));
  return {
    ...state,
    relationships,
    friends,
    house: tidy(state.house),
    party: undefined,
    housingChoice: both ? party.housing : state.housingChoice,
    sims: state.sims.map((s) => {
      // The new wife or husband stays until it is settled where the two will live
      if (both && s.isVisitor && (s.id === party.housing!.simId || s.id === party.housing!.partnerId)) return { ...s, visitUntil: now + 4, currentAction: null, actionQueue: [], path: [], targetX: s.x, targetZ: s.z };
      const out = s.currentAction?.id.startsWith('party_') ? { ...s, currentAction: null, path: [], targetX: s.x, targetZ: s.z } : s;
      if (s.isVisitor || !walks(s) || !grade.stars) return out;
      const host = s.id === party.hostId || party.couple?.includes(s.id);
      return { ...withMood(out, 'happy', grade.title.replace('!', ''), now, 6 + grade.stars * 4), lifePoints: (s.lifePoints ?? 0) + (host ? grade.points : 0) };
    }),
  };
}

/** Goals that fulfil themselves: what people started or finished doing in this step */
function countGoals(prev: GameState, state: GameState, party: LiveParty, dt: number): LiveParty {
  const goals = new Set<PartyGoalId>(PARTY_GOALS[party.kind].map((g) => g.id));
  const done = { ...party.done };
  let changed = false;
  const add = (id: PartyGoalId) => {
    if (!goals.has(id)) return;
    done[id] = (done[id] ?? 0) + 1;
    changed = true;
  };
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  for (const s of state.sims) {
    const was = before.get(s.id);
    const a = s.currentAction;
    const started = a && a.elapsedSec > 0 && !(was?.currentAction?.id === a.id && was.currentAction.elapsedSec > 0);
    if (started && (/^party_dance_/.test(a.id) || (a.animation === 'dance' && !a.id.startsWith('party_')))) add('dance');
    if (started && (/^party_(snack|punch)_/.test(a.id) || a.hobbyKind === 'eat_meal')) add('snack');
    const social = finishedAction(was, s, dt)?.socialPayload;
    if (!social) continue;
    const other = state.sims.find((o) => o.id === social.targetSimId);
    if (!other || (!isGuest(other) && !isGuest(s))) continue;
    if (/kiss/.test(social.defId ?? '')) add('kiss');
    else if (social.tone === 'romantic') add('flirt');
    else if (social.tone !== 'conflict') add('talk');
  }
  if (goals.has('candles') && !done.candles) {
    const star = state.sims.find((s) => s.id === party.birthdayId);
    if (star && getSimAgeGroup(star) !== party.birthdayStage) add('candles');
  }
  return changed ? { ...party, done } : party;
}

/** The scenes of a wedding come by themselves when the player does not start them: hours after the beginning */
const BY_ITSELF: Partial<Record<LiveParty['kind'], Array<[PartySceneId, number]>>> = {
  wedding: [['ceremony', 0.75], ['waltz', 1.9], ['cake', 3]],
  birthday: [['candles', 1.5]],
};

export function partyStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let { state } = res;
  if (state.visitingFriendId || dt <= 0) return res;
  const events: Events = [];
  let { celebrated } = res;
  if (prev.plannedEvent && !state.plannedEvent && !state.party) state = begin(prev, state, events);
  if (!state.party) {
    const house = tidy(state.house);
    return house === state.house ? res : { ...res, state: { ...state, house } };
  }
  const now = nowOf(state);
  // Somebody who is no longer at home cannot be waited for
  if (now >= state.party.end && !(state.party.scene && now < state.party.end + 1)) {
    const grade = partyGrade(state.party);
    state = finish(state, events);
    return { ...res, state, events: [...res.events, ...events], celebrated: celebrated || grade.stars >= 2 };
  }
  const party = countGoals(prev, state, state.party, dt);
  if (party !== state.party) state = { ...state, party };

  if (party.scene) {
    const phase = party.scene.phase;
    let blown = false;
    state = playScene(state, events, () => (blown = true));
    if (blown) {
      // The candles are out: the cake itself is handled where all birthdays are (engine/gameLogic.ts)
      const id = party.birthdayId!;
      state = {
        ...state,
        sims: state.sims.map((s) => (s.id === id ? hold(s, { ...act('x', 'Задуває свічки', s, 1, 'idle', { hobbyKind: 'blow_candles', lookAt: s.currentAction?.lookAt }), id: `blow_candles_${Date.now()}`, durationSec: 0.5 }) : s)),
      };
    }
    if (state.party?.scene?.phase !== phase && (state.party?.scene?.phase === 'kiss' || blown)) celebrated = true;
  } else {
    const hours = now - party.start;
    const due = BY_ITSELF[party.kind]?.find(([id, h]) => hours >= h && !party.done[id] && !sceneLock(state, id));
    if (due && Math.random() < dt * 0.1) state = startScene(state, due[0]);
    else if (party.kind !== 'date') {
      for (const s of state.sims) {
        if (s.currentAction || s.actionQueue?.length || !joins(s)) continue;
        const low = Math.min(s.needs.energy, s.needs.bladder ?? 80, s.needs.hunger + 15);
        if (!s.isVisitor && low < 25) continue;
        const rate = s.isVisitor ? 0.08 : s.id === state.selectedSimId ? 0.03 : 0.06;
        if (Math.random() < dt * rate) state = { ...state, sims: state.sims.map((o) => (o.id === s.id ? amuse(state, party, s) : o)) };
      }
    }
  }
  return { ...res, state, events: events.length ? [...res.events, ...events] : res.events, celebrated };
}
