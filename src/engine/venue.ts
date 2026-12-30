/** Being out at a place in town: who is there, what they do, orders at the counter and the way home */
import { CATALOG_MAP } from '../data/catalog';
import { buildReadyHome } from '../data/homes';
import { OUTING_MAP } from '../data/outings';
import { VENUES, venueHouse, venueKey, type VenueDef, type VenueId, type VenueJob, type VenueOrder } from '../data/venues';
import type { FriendProfile, GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { neighbourSim, visitorIdOf } from './contacts';
import { finishedAction, leavesWithin, withMood } from './dailyLife';
import { enqueueSimActions, getRelationship, syncFriend, welcomeGuest, type SimulationStepResult } from './gameLogic';
import { getSimAgeGroup } from './lifecycle';
import { offeredNow } from './lake';
import { LOT_GATE_CELL } from './lot';
import { createNewSim, randomLook } from './newSim';
import { findWalkableInteractionSpot } from './pathfinding';
import { LAKE_ID } from './pool';
import { amuse } from './party';
import { holidayOn, seasonOf } from './seasons';
import { FRIEND_STAGE, GUEST, isGuest } from './social';

const GATE = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };
const FOLK = 11;
export const MAX_FRIENDS = 12;
/** So many more come on a holiday */
const FEAST_CROWD = 3;
const BOND_AFTER_MIN = 40;

const first = (s: { name: string }) => s.name.split(' ')[0];
const isKid = (s: SimCharacter) => getSimAgeGroup(s) === 'child';
const family = (sims: SimCharacter[]) => sims.filter((s) => !s.isVisitor);
const nowOf = (g: GameState) => g.day * 24 + g.timeOfDay;
let serial = 0;
const stamp = () => `${Date.now()}${serial++ % 1000}`;

// --- People ----------------------------------------------------------------------------------

type Townie = NonNullable<GameState['townsfolk']>[number];

function newTownie(n: number): Townie {
  const base = createNewSim([], 'none');
  const ageGroup = n % 4 === 3 ? 'child' : n % 5 === 0 ? 'elder' : n % 3 === 0 ? 'young_adult' : 'adult';
  return { id: `town_${stamp()}_${n}`, name: base.name, appearance: randomLook({ ...base.appearance, ageGroup }) };
}

/** People of the town the family has not got to know yet; whoever became a friend is replaced */
export function townsfolk(state: GameState): Townie[] {
  const folk = state.townsfolk ?? [];
  return folk.length >= FOLK
    ? folk
    : [...folk, ...Array.from({ length: FOLK - folk.length }, (_, i) => newTownie(folk.length + i))];
}

export const townieSim = (t: Townie): SimCharacter =>
  neighbourSim({
    id: t.id,
    name: t.name,
    appearance: t.appearance,
    tagline: '',
    friendship: 0,
    giftsSent: 0,
    house: { name: '' } as HouseLayout,
  });

const JOBS: Record<VenueJob, { name: string; title: string; look: SimCharacter['appearance'] }> = {
  barista: {
    name: 'Тарас',
    title: 'Бариста',
    look: {
      gender: 'male',
      ageGroup: 'young_adult',
      bodyBuild: 'slim',
      faceShape: 'oval',
      skinTone: '#eec3a0',
      hairStyle: 'topknot',
      hairColor: '#4a3222',
      facialHair: 'goatee',
      eyeColor: '#5b7a4a',
      topColor: '#f1f5f9',
      bottomColor: '#2f6f5e',
      shoeColor: '#1e293b',
      outfitStyle: 'overalls',
      accessory: 'none',
    },
  },
  vendor: {
    name: 'Зоя',
    title: 'Продає морозиво',
    look: {
      gender: 'female',
      ageGroup: 'adult',
      bodyBuild: 'curvy',
      faceShape: 'round',
      skinTone: '#f1c9a5',
      hairStyle: 'bun',
      hairColor: '#9e3525',
      facialHair: 'none',
      eyeColor: '#4a7ba6',
      topColor: '#7fc8c2',
      bottomColor: '#f8fafc',
      shoeColor: '#f8fafc',
      outfitStyle: 'dress',
      pattern: 'stripes',
      accessory: 'none',
    },
  },
  beachbar: {
    name: 'Марко',
    title: 'Пляжний бар',
    look: {
      gender: 'male',
      ageGroup: 'young_adult',
      bodyBuild: 'average',
      faceShape: 'round',
      skinTone: '#c98a5e',
      hairStyle: 'curly',
      hairColor: '#2b1d14',
      facialHair: 'none',
      eyeColor: '#3d2a1c',
      topColor: '#f2b632',
      bottomColor: '#f8fafc',
      shoeColor: '#c79a66',
      outfitStyle: 'casual',
      pattern: 'flowers',
      accessory: 'none',
    },
  },
  lifeguard: {
    name: 'Дарина',
    title: 'Рятувальниця',
    look: {
      gender: 'female',
      ageGroup: 'young_adult',
      bodyBuild: 'athletic',
      faceShape: 'oval',
      skinTone: '#e0ac82',
      hairStyle: 'ponytail',
      hairColor: '#d8b26a',
      facialHair: 'none',
      eyeColor: '#4a7ba6',
      topColor: '#e2553d',
      bottomColor: '#e2553d',
      shoeColor: '#f8fafc',
      outfitStyle: 'sporty',
      hat: 'cap',
      accessory: 'none',
    },
  },
  busker: {
    name: 'Левко',
    title: 'Вуличний музикант',
    look: {
      gender: 'male',
      ageGroup: 'adult',
      bodyBuild: 'average',
      faceShape: 'angular',
      skinTone: '#d3956b',
      hairStyle: 'wavy',
      hairColor: '#231f20',
      facialHair: 'stubble',
      eyeColor: '#6b4a2f',
      topColor: '#7c3f23',
      bottomColor: '#334155',
      shoeColor: '#7c5a3a',
      outfitStyle: 'cozy',
      accessory: 'none',
    },
  },
};
export const jobTitle = (job: VenueJob) => JOBS[job].title;

function staffSim(p: VenueDef['staff'][number]): SimCharacter {
  const who = JOBS[p.job];
  const base = neighbourSim({
    id: `staff_${p.job}`,
    name: who.name,
    appearance: who.look,
    tagline: '',
    friendship: 0,
    giftsSent: 0,
    house: { name: '' } as HouseLayout,
  });
  return {
    ...base,
    visitorFriendId: undefined,
    venueRole: 'staff',
    venueJob: p.job,
    careerTitle: who.title,
    x: p.x,
    z: p.z,
    targetX: p.x,
    targetZ: p.z,
    rotationY: p.rot,
    currentAction: p.job === 'busker' ? busking(p) : null,
  };
}

const busking = (p: { x: number; z: number }): SimAction => ({
  id: 'play_guitar_busker',
  label: 'Грає на гітарі',
  targetX: p.x,
  targetZ: p.z,
  durationSec: 100000,
  elapsedSec: 1,
  needEffects: {},
  animation: 'play',
});

// --- What there is to do ---------------------------------------------------------------------

/** Places to sit down with a cup or a plate */
const TABLES: Record<string, number> = { cafe_set: 2, patio_table: 4, picnic_table: 4 };

interface Pastime {
  thing: string;
  /** Interaction of the catalogue */
  act: string;
  seats: number;
  who?: 'kid' | 'grown';
}
const PASTIMES: Record<VenueId, Pastime[]> = {
  cafe: [
    { thing: 'loveseat', act: 'phone_sofa', seats: 2 },
    { thing: 'armchair_classic', act: 'sit_classic', seats: 1 },
    { thing: 'chess_table', act: 'play_chess', seats: 2 },
    { thing: 'outdoor_bench', act: 'sit_bench', seats: 2 },
    { thing: 'cafe_set', act: 'cafe_sit', seats: 2 },
    { thing: 'bookshelf_tall', act: 'read_novel', seats: 1, who: 'grown' },
  ],
  park: [
    { thing: 'outdoor_bench', act: 'sit_bench', seats: 2, who: 'grown' },
    { thing: 'outdoor_bench', act: 'feed_birds', seats: 2, who: 'grown' },
    { thing: 'venue_pond', act: 'feed_ducks', seats: 3 },
    { thing: 'venue_pond', act: 'watch_pond', seats: 3, who: 'grown' },
    { thing: 'garden_fountain', act: 'toss_coin', seats: 2 },
    { thing: 'chess_table', act: 'play_chess', seats: 2, who: 'grown' },
    { thing: 'picnic_table', act: 'picnic_chat', seats: 4 },
    { thing: 'yoga_mat', act: 'do_yoga', seats: 1, who: 'grown' },
    { thing: 'play_swing', act: 'swing_ride', seats: 2, who: 'kid' },
    { thing: 'kids_slide', act: 'slide_kids', seats: 2, who: 'kid' },
    { thing: 'sandbox', act: 'play_sand', seats: 2, who: 'kid' },
  ],
  lake: [
    { thing: LAKE_ID, act: 'swim_laps', seats: 3, who: 'grown' },
    { thing: LAKE_ID, act: 'pool_tread', seats: 4 },
    { thing: LAKE_ID, act: 'pool_jump', seats: 4 },
    { thing: LAKE_ID, act: 'float_pool', seats: 4, who: 'grown' },
    { thing: LAKE_ID, act: 'pool_edge', seats: 5 },
    { thing: LAKE_ID, act: 'skate_lake', seats: 9 },
    { thing: LAKE_ID, act: 'watch_lake', seats: 2, who: 'grown' },
    { thing: 'sun_lounger', act: 'sunbathe', seats: 1, who: 'grown' },
    { thing: 'beach_towel', act: 'sunbathe', seats: 1, who: 'grown' },
    { thing: 'fishing_spot', act: 'fish_rod', seats: 1, who: 'grown' },
    { thing: 'beach_castle', act: 'play_sand', seats: 2, who: 'kid' },
    { thing: 'camp_fire', act: 'roast_marsh', seats: 2 },
    { thing: 'camp_log', act: 'sit_log', seats: 2 },
    { thing: 'picnic_table', act: 'picnic_chat', seats: 4 },
  ],
};

const takenBy = (f: PlacedFurniture, sims: SimCharacter[], but: string) =>
  sims.filter(
    (o) =>
      o.id !== but &&
      (o.currentAction?.furnitureId === f.instanceId || o.actionQueue?.some((a) => a.furnitureId === f.instanceId))
  );

const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

/** Nobody goes swimming in autumn, in the rain or at night, and nobody lies in the sun then */
const forNow = (act: string, thing: string, g: GameState): boolean => {
  if (!offeredNow(thing, act, g.day)) return false;
  const bad = g.weather === 'rain' || g.weather === 'snow' || g.timeOfDay >= 20 || g.timeOfDay < 8;
  if (act === 'sunbathe' || (thing === 'beach_castle' && act === 'play_sand')) return !bad && seasonOf(g.day) !== 'winter';
  return thing !== LAKE_ID || !/^(swim|pool|float)/.test(act) || (!bad && seasonOf(g.day) !== 'autumn');
};

function pastimeAt(venue: VenueId, sim: SimCharacter, house: HouseLayout, g: GameState): SimAction | null {
  const kid = isKid(sim);
  const { sims } = g;
  const options = PASTIMES[venue].flatMap((p) =>
    p.who === (kid ? 'grown' : 'kid') || !forNow(p.act, p.thing, g)
      ? []
      : house.furniture.filter((f) => f.catalogId === p.thing && takenBy(f, sims, sim.id).length < p.seats).map((f) => ({ p, f }))
  );
  const chosen =
    pick(kid && venue === 'park' && Math.random() < 0.7 ? options.filter((o) => o.p.who === 'kid') : options) ?? pick(options);
  const it = chosen && CATALOG_MAP[chosen.f.catalogId]?.interactions.find((i) => i.id === chosen.p.act);
  if (!chosen || !it) return null;
  const spot = findWalkableInteractionSpot(house, chosen.f, sim.x, sim.z);
  return {
    id: `${it.id}_${stamp()}`,
    label: it.label,
    furnitureId: chosen.f.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: it.durationSec,
    elapsedSec: 0,
    needEffects: it.needEffects,
    animation: it.animation,
    auto: true,
  };
}

/** A seat for whoever has just ordered: next to their company if there is room */
function seatFor(sim: SimCharacter, house: HouseLayout, sims: SimCharacter[]): PlacedFurniture | undefined {
  const mine = (o: SimCharacter) =>
    sim.isVisitor ? o.venueRole === 'patron' && Math.random() < 0.2 : !o.isVisitor || o.venueRole === 'company';
  return house.furniture
    .filter((f) => TABLES[f.catalogId])
    .map((f) => ({ f, at: takenBy(f, sims, sim.id) }))
    .filter((t) => t.at.length < TABLES[t.f.catalogId])
    .map((t) => ({
      f: t.f,
      score:
        Math.hypot(t.f.gridX - sim.x, t.f.gridZ - sim.z) +
        (t.at.length === 0 ? 0 : t.at.some(mine) ? -30 : 30) +
        (sim.isVisitor ? Math.random() * 14 : 0),
    }))
    .sort((a, b) => a.score - b.score)[0]?.f;
}

/** To the counter, and then to a table (or on with an ice cream in the hand) */
export function orderActions(
  venueId: VenueId,
  order: VenueOrder,
  sim: SimCharacter,
  house: HouseLayout,
  sims: SimCharacter[]
): SimAction[] {
  const counter = house.furniture.find((f) => f.catalogId === VENUES[venueId].counter);
  if (!counter) return [];
  const at = findWalkableInteractionSpot(house, counter, sim.x, sim.z);
  const id = stamp();
  const pay: SimAction = {
    id: `venue_order_${id}`,
    label: `Замовити: ${order.label.toLowerCase()}`,
    furnitureId: counter.instanceId,
    targetX: at.x,
    targetZ: at.z,
    durationSec: 3,
    elapsedSec: 0,
    needEffects: {},
    animation: 'talk',
    moneyDelta: sim.isVisitor ? undefined : -order.price,
  };
  const table = order.kind === 'cone' ? undefined : seatFor(sim, house, sims);
  const to = table
    ? findWalkableInteractionSpot(house, table, at.x, at.z)
    : { x: at.x + (Math.random() < 0.5 ? -1.4 : 1.6), z: at.z + 1.1 };
  return [
    pay,
    {
      id: `venue_${order.kind}_${id}`,
      label: order.label,
      furnitureId: table?.instanceId,
      targetX: to.x,
      targetZ: to.z,
      durationSec: order.minutes,
      elapsedSec: 0,
      needEffects: order.needs,
      animation: order.kind === 'eat' ? 'eat' : 'sit',
      ...(order.kind === 'eat' ? { carryProp: 'plate' as const, carryColor: order.color } : {}),
    },
  ];
}

/** Standing next to the musician */
export function buskerAction(kind: 'tip' | 'listen', busker: SimCharacter): SimAction {
  const tip = kind === 'tip';
  return {
    id: `venue_${kind}_${stamp()}`,
    label: tip ? 'Кинути монету музикантові' : 'Слухати музику',
    targetX: busker.x + Math.sin(busker.rotationY) * 1.3,
    targetZ: busker.z + Math.cos(busker.rotationY) * 1.3,
    durationSec: tip ? 2 : 20,
    elapsedSec: 0,
    needEffects: tip ? { fun: 8, social: 6 } : { fun: 32, comfort: 6 },
    moneyDelta: tip ? -5 : undefined,
    animation: 'idle',
    ...(tip ? {} : { skillGain: { skill: 'music' as const, xp: 8 } }),
  };
}

export const TREAT_PRICE: Record<VenueId, number> = { cafe: 16, park: 12, lake: 12 };
export const treatAction = (to: SimCharacter, venueId: VenueId): SimAction => ({
  id: `soc_treat_${stamp()}`,
  label: `Пригостити (${first(to)})`,
  targetSimId: to.id,
  targetX: to.x,
  targetZ: to.z,
  durationSec: 10,
  elapsedSec: 0,
  needEffects: { social: 24, fun: 10 },
  animation: 'talk',
  skillGain: { skill: 'charisma', xp: 14 },
  statKey: 'socialChats',
  socialPayload: {
    targetSimId: to.id,
    defId: 'treat',
    topic: 'food',
    cost: TREAT_PRICE[venueId],
    friendshipDelta: 8,
    romanceDelta: 0,
    trustDelta: 3,
    tone: 'friendly',
  },
});

// --- Coming and going ------------------------------------------------------------------------

/** Strangers and neighbours for this place who are not there yet */
function whoComes(state: GameState, here: SimCharacter[]): { state: GameState; sim: SimCharacter } | null {
  const folk = townsfolk(state);
  const busy = new Set([...here, ...(state.venue?.home ?? [])].map((s) => s.id));
  const friends = state.friends.map((f) => neighbourSim(f)).filter((s) => !busy.has(s.id));
  const strangers = folk.map(townieSim).filter((s) => !busy.has(s.id));
  const sim = Math.random() < 0.3 ? (pick(friends) ?? pick(strangers)) : pick(strangers);
  if (!sim) return null;
  return {
    state: folk === state.townsfolk ? state : { ...state, townsfolk: folk },
    sim: { ...sim, venueRole: 'patron', wears: holidayOn(state.day) && Math.random() < 0.6 ? 'party' : undefined, visitUntil: nowOf(state) + 0.7 + Math.random() * 1.5 },
  };
}

/** Nobody starts as a friend: strangers know nothing of each other */
export function introduce(state: GameState): GameState {
  const known = new Set(state.relationships.map((r) => r.pairKey));
  const fresh = family(state.sims).flatMap((s) =>
    state.sims
      .filter((v) => v.isVisitor && v.venueRole !== 'staff')
      .map((v) => ({
        ...getRelationship([], s.id, v.id),
        friendship: state.friends.find((f) => f.id === v.visitorFriendId)?.friendship ?? 0,
        lastDay: state.day,
      }))
      .filter((r) => !known.has(r.pairKey))
  );
  return fresh.length ? { ...state, relationships: [...state.relationships, ...fresh] } : state;
}

const homeAgain = (s: SimCharacter, i: number): SimCharacter => ({
  ...s,
  x: 3.6 + (i % 4) * 0.7,
  z: 16.4 - Math.floor(i / 4) * 0.8,
  targetX: 3.6 + (i % 4) * 0.7,
  targetZ: 16.4 - Math.floor(i / 4) * 0.8,
  path: [],
  currentAction: null,
  actionQueue: [],
  carryingProp: null,
});

export function enterVenue(state: GameState, id: VenueId, simIds: string[], friendId?: string): GameState {
  const go = state.sims.filter((s) => simIds.includes(s.id) && !s.isVisitor);
  if (go.length === 0 || state.visitingFriendId) return state;
  const guestOf = (s: SimCharacter) => Boolean(s.isVisitor) && s.visitorFriendId === friendId;
  const stay = state.sims.filter((s) => !go.includes(s) && !(friendId && guestOf(s)));
  // Guests do not sit in an empty house
  const home = family(stay).length ? stay : [];
  const place = (s: SimCharacter, i: number): SimCharacter => ({ ...homeAgain(s, i), rotationY: Math.PI });
  const friend = state.friends.find((f) => f.id === friendId);
  const company = friend ? [{ ...place(neighbourSim(friend), go.length), venueRole: 'company' as const }] : [];
  const def = VENUES[id];
  const holiday = holidayOn(state.day);
  let next: GameState = {
    ...state,
    visitingFriendId: venueKey(id),
    invitedFriendId: null,
    venue: { id, since: nowOf(state), home, friendId: friend?.id },
    selectedSimId: go.some((s) => s.id === state.selectedSimId) ? state.selectedSimId : go[0].id,
    sims: [...go.map(place).map((s) => (holiday ? withMood(s, 'excited', 'Свято в місті', nowOf(state), 6) : s)), ...company, ...def.staff.map(staffSim)],
  };
  // Some people are there already
  const house = venueHouse(id, Boolean(holiday));
  for (let i = 0; i < Math.ceil((def.crowd + (holiday ? FEAST_CROWD : 0)) * (holiday ? 0.8 : 0.6)); i++) {
    const come = whoComes(next, next.sims);
    if (!come) break;
    next = come.state;
    const act = pastimeAt(id, come.sim, house, next);
    const at = act ? { x: act.targetX, z: act.targetZ, targetX: act.targetX, targetZ: act.targetZ } : {};
    const sim = { ...come.sim, ...at };
    next = { ...next, sims: [...next.sims, act ? enqueueSimActions(sim, [act], house, next.sims) : sim] };
  }
  return introduce(next);
}

/** Home again: everybody, or only some of them */
export function leaveVenue(state: GameState, ids?: string[]): GameState {
  const venue = state.venue;
  if (!venue) return state;
  const here = family(state.sims);
  const going = ids ? here.filter((s) => ids.includes(s.id)) : here;
  if (going.length < here.length && here.some((s) => !going.includes(s) && !isKid(s))) {
    const sims = state.sims.filter((s) => !going.includes(s));
    return {
      ...state,
      sims,
      venue: { ...venue, home: [...venue.home, ...going.map(homeAgain)] },
      selectedSimId: going.some((s) => s.id === state.selectedSimId) ? family(sims)[0].id : state.selectedSimId,
    };
  }
  let next: GameState = { ...state, venue: undefined, visitingFriendId: null, sims: [...here.map(homeAgain), ...venue.home] };
  // Time spent together brings people closer
  const def = OUTING_MAP[venue.id];
  if ((nowOf(state) - venue.since) * 60 >= BOND_AFTER_MIN) {
    let rels = state.relationships;
    const pairs = here.flatMap((a, i) =>
      [...here.slice(i + 1).map((b) => b.id), ...(venue.friendId ? [visitorIdOf(venue.friendId)] : [])].map((b) => [a.id, b])
    );
    for (const [a, b] of pairs) {
      const rel = getRelationship(rels, a, b);
      rels = [
        ...rels.filter((r) => r.pairKey !== rel.pairKey),
        { ...rel, friendship: Math.min(100, rel.friendship + def.bond), updatedAt: Date.now() },
      ];
    }
    next = {
      ...next,
      relationships: rels,
      friends: venue.friendId ? syncFriend(next.friends, venue.friendId, rels) : next.friends,
      sims: next.sims.map((s) => (here.some((h) => h.id === s.id) ? withMood(s, 'happy', def.name, nowOf(state), 6) : s)),
    };
  }
  return next;
}

/** Why a passer-by would not come in right now */
export function passerProblem(state: GameState, townieId: string): string | null {
  const townie = state.townsfolk?.find((t) => t.id === townieId);
  if (!townie) return 'Уже пішов(ла)';
  if (state.timeOfDay < GUEST.opens || state.timeOfDay >= GUEST.lastInvite) return `з ${GUEST.opens}:00 до 20:30`;
  if (guestsHere(state) >= 3) return 'У домі вже багато гостей';
  if (state.friends.length >= MAX_FRIENDS) return 'Записник повний';
  return null;
}
const guestsHere = (state: GameState) => state.sims.filter(isGuest).length;

/** A stranger from the street comes in for an hour and a half; those who get on well leave a phone number */
export function inviteFromStreet(state: GameState, townieId: string): GameState {
  const townie = state.townsfolk?.find((t) => t.id === townieId);
  if (!townie || passerProblem(state, townieId)) return state;
  const friend: FriendProfile = { ...townie, tagline: '', friendship: 0, giftsSent: 0, house: { name: '' } as HouseLayout };
  return { ...state, sims: [...state.sims, welcomeGuest(friend, nowOf(state) + 1.5, state.house, state.sims)] };
}

const HOMES = ['lot_river_1', 'lot_park_1', 'lot_quay_3'];
const asFriend = (t: Townie, n: number, tagline: string): FriendProfile => ({
  ...t,
  tagline,
  friendship: 0,
  house: { ...buildReadyHome(HOMES[n % HOMES.length])!, name: `Дім: ${first(t)}` },
  giftsSent: 0,
});

/** Whoever has become an acquaintance leaves a phone number */
export function exchangeNumbers(state: GameState, events: SimulationStepResult['events']): GameState {
  let next = state;
  for (const s of state.sims) {
    if (!s.isVisitor || (s.venueRole && s.venueRole !== 'patron') || isKid(s) || next.friends.length >= MAX_FRIENDS) continue;
    const townie = next.townsfolk?.find((t) => t.id === s.visitorFriendId);
    if (!townie) continue;
    const met = family(next.sims).find(
      (m) => getRelationship(next.relationships, m.id, s.id).friendship >= FRIEND_STAGE.acquaintance
    );
    if (!met) continue;
    const friend = asFriend(
      townie,
      next.friends.length,
      next.venue ? `Знайомство: ${OUTING_MAP[next.venue.id].name}` : next.visitingFriendId ? 'Знайомство на святі в сусідів' : 'Знайомство на вулиці'
    );
    next = {
      ...next,
      friends: syncFriend([...next.friends, friend], friend.id, next.relationships),
      townsfolk: next.townsfolk!.filter((t) => t.id !== townie.id),
    };
    events.push({
      title: `Нове знайомство: ${townie.name}`,
      subtitle: `${first(met)} має новий номер у телефоні`,
      kind: 'reward',
    });
  }
  return next;
}

/** Somebody of this age gets into the address book, or null when it is full */
export function newFriend(state: GameState, age: 'child' | 'teen', tagline: string): { state: GameState; friend: FriendProfile } | null {
  if (state.friends.length >= MAX_FRIENDS) return null;
  const base = createNewSim([], 'none');
  const peer: Townie = state.townsfolk?.find((t) => t.appearance.ageGroup === age) ?? {
    id: `town_${stamp()}_o`,
    name: base.name,
    appearance: randomLook({ ...base.appearance, ageGroup: age }),
  };
  const friend = asFriend(peer, state.friends.length, tagline);
  return { friend, state: { ...state, friends: [...state.friends, friend], townsfolk: state.townsfolk?.filter((t) => t.id !== peer.id) } };
}

/** New friends found and kept through the computer: pupils write to others of their own age */
export function onlineFriends(before: GameState, state: GameState, dt: number, events: SimulationStepResult['events']): GameState {
  let next = state;
  for (const s of state.sims) {
    const act = s.isVisitor ? undefined : before.sims.find((o) => o.id === s.id)?.currentAction;
    const meets = act?.id.startsWith('meet_peer');
    if (!meets && !act?.id.startsWith('chat_friends')) continue;
    const age = getSimAgeGroup(s);
    if ((age !== 'child' && age !== 'teen') || !finishedAction(before.sims.find((o) => o.id === s.id), s, dt)) continue;
    const bond = (friendId: string, friendship: number) => {
      const rel = { ...getRelationship(next.relationships, s.id, visitorIdOf(friendId)), friendship, updatedAt: Date.now() };
      const relationships = [...next.relationships.filter((r) => r.pairKey !== rel.pairKey), rel];
      next = { ...next, relationships, friends: syncFriend(next.friends, friendId, relationships) };
    };
    if (!meets) {
      // The chat goes on with somebody they know, a little closer each time
      const pals = next.friends.filter((f) => f.appearance.ageGroup === age);
      const pal = pals[Math.floor(Math.random() * pals.length)];
      const had = pal && getRelationship(next.relationships, s.id, visitorIdOf(pal.id)).friendship;
      if (pal && had! >= 0 && had! < 60) bond(pal.id, Math.min(60, had! + 3));
      continue;
    }
    const made = newFriend(next, age, 'Знайомство в мережі');
    if (!made) {
      events.push({ title: 'Записник повний', subtitle: `${first(s)}: немає місця для нового контакту`, kind: 'warning' });
      continue;
    }
    const peer = made.friend;
    next = made.state;
    bond(peer.id, FRIEND_STAGE.acquaintance + 3);
    events.push({ title: `Нове знайомство: ${peer.name}`, subtitle: `${first(s)} має нового друга в чаті`, kind: 'reward' });
  }
  return next;
}

/** Life at the place itself: the staff, the people passing through */
function venueLife(state: GameState, dt: number): GameState {
  const venue = state.venue!;
  const def = VENUES[venue.id];
  const feast = holidayOn(state.day) ? def.feast : null;
  const house = venueHouse(venue.id, Boolean(feast));
  const now = nowOf(state);
  let next = state;
  const set = (sim: SimCharacter) => (next = { ...next, sims: next.sims.map((s) => (s.id === sim.id ? sim : s)) });
  const waiting = next.sims.some((s) => s.currentAction?.id.startsWith('venue_order') && s.currentAction.elapsedSec > 0);

  for (const s of state.sims) {
    if (s.venueRole === 'staff') {
      const post = def.staff.find((p) => p.job === s.venueJob)!;
      if (s.currentAction || s.path?.length) continue;
      if (post.job === 'busker') set({ ...s, currentAction: busking(post) });
      else if (Math.hypot(s.x - post.x, s.z - post.z) > 0.25) {
        set(
          enqueueSimActions(
            s,
            [
              {
                id: `venue_post_${stamp()}`,
                label: 'За прилавок',
                targetX: post.x,
                targetZ: post.z,
                durationSec: 0.2,
                elapsedSec: 0,
                needEffects: {},
                animation: 'idle',
                isWalkOnly: true,
              },
            ],
            house,
            next.sims
          )
        );
      } else if (post.job === 'barista' && (waiting ? Math.random() < dt * 0.6 : Math.random() < dt * 0.02)) {
        const bar = house.furniture.find((f) => f.catalogId === 'venue_backbar')!;
        set(
          enqueueSimActions(
            s,
            [
              {
                id: `venue_brew_${stamp()}`,
                label: 'Варить каву',
                furnitureId: bar.instanceId,
                targetX: post.x,
                targetZ: post.z,
                durationSec: 4,
                elapsedSec: 0,
                needEffects: {},
                animation: 'cook',
              },
            ],
            house,
            next.sims
          )
        );
      } else if (Math.abs(s.rotationY - post.rot) > 0.01) set({ ...s, rotationY: post.rot });
      continue;
    }
    if (!s.isVisitor || s.currentAction || s.path?.length) continue;
    if (s.venueRole === 'patron' && now >= (s.visitUntil ?? 0)) {
      if (Math.hypot(s.x - GATE.x, s.z - GATE.z) < 0.9) next = { ...next, sims: next.sims.filter((o) => o.id !== s.id) };
      else
        set(
          enqueueSimActions(
            s,
            [
              {
                id: `venue_bye_${stamp()}`,
                label: 'Іде додому',
                targetX: GATE.x,
                targetZ: GATE.z,
                durationSec: 0.2,
                elapsedSec: 0,
                needEffects: {},
                animation: 'idle',
                isWalkOnly: true,
              },
            ],
            house,
            next.sims
          )
        );
      continue;
    }
    // A pause between two things leaves room for a chat
    if (Math.random() > dt * 0.14) continue;
    if (feast && Math.random() < 0.45) {
      set(amuse({ ...next, house }, feast.floor, s));
      continue;
    }
    const treat = Math.random() < (venue.id === 'cafe' ? 0.55 : 0.18) ? pick(def.orders) : undefined;
    const act = treat
      ? orderActions(venue.id, treat, s, house, next.sims)
      : [pastimeAt(venue.id, s, house, next)].filter((a): a is SimAction => a !== null);
    if (act.length) set(enqueueSimActions(s, act, house, next.sims));
  }

  const open = OUTING_MAP[venue.id];
  if (feast)
    // Those who came along feel like dancing too
    for (const s of next.sims) {
      if (s.isVisitor || s.currentAction || s.actionQueue?.length || s.path?.length || ['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s))) continue;
      if (Math.min(s.needs.energy, s.needs.bladder ?? 80, s.needs.hunger + 15) < 25 || Math.random() >= dt * (s.id === next.selectedSimId ? 0.02 : 0.05)) continue;
      set(amuse({ ...next, house }, feast.floor, s));
    }
  const crowd = next.sims.filter((s) => s.venueRole === 'patron').length;
  if (crowd < def.crowd + (feast ? FEAST_CROWD : 0) && state.timeOfDay < open.close - 1 && Math.random() < dt * (feast ? 0.12 : 0.06)) {
    const come = whoComes(next, next.sims);
    if (come) next = introduce({ ...come.state, sims: [...come.state.sims, come.sim] });
  }
  return next;
}

/** One step with the family out: life at home goes on first, then the place in town */
export function venueStep(prev: GameState, dt: number, step: (s: GameState) => SimulationStepResult): SimulationStepResult {
  if (prev.speed === 0 || dt <= 0) return { state: prev, events: [], feedbacks: [], celebrated: false };
  const venue = prev.venue!;
  const events: SimulationStepResult['events'] = [];
  let celebrated = false;
  let base = prev;
  if (family(venue.home).length) {
    const res = step({
      ...prev,
      venue: undefined,
      visitingFriendId: null,
      sims: venue.home,
      selectedSimId: family(venue.home)[0].id,
    });
    events.push(...res.events);
    celebrated = res.celebrated;
    base = {
      ...res.state,
      day: prev.day,
      timeOfDay: prev.timeOfDay,
      weather: prev.weather,
      weatherNext: prev.weatherNext,
      sims: prev.sims,
      selectedSimId: prev.selectedSimId,
      visitingFriendId: prev.visitingFriendId,
      venue: { ...venue, home: res.state.sims },
    };
  }
  const out = step(base);
  events.push(...out.events);
  let state = exchangeNumbers(venueLife(out.state, dt), events);

  // Work, school, a tired head or closing time end the outing
  const due = family(state.sims).flatMap((s) => {
    const why = s.pregnancy?.readyForBirth
      ? 'Час додому: малюк на підході'
      : leavesWithin(s, state.day, state.timeOfDay, 0.6)
        ? isKid(s) || getSimAgeGroup(s) === 'teen'
          ? 'Скоро до школи'
          : 'Скоро на роботу'
        : s.needs.energy < 9
          ? 'Дуже втомився(лась)'
          : null;
    return why ? [{ s, why }] : [];
  });
  const place = OUTING_MAP[venue.id];
  if (state.timeOfDay >= place.close - 0.03 || state.timeOfDay < place.open - 0.03) {
    state = leaveVenue(state);
    events.push({ title: `${place.icon} ${place.name}: зачинено`, subtitle: 'Усі повернулися додому', kind: 'info' });
  } else if (due.length) {
    for (const { s, why } of due) events.push({ title: `${first(s)}: повертається додому`, subtitle: why, kind: 'info' });
    state = leaveVenue(
      state,
      due.map((d) => d.s.id)
    );
  } else if (family(state.sims).length === 0) state = leaveVenue(state);
  return { ...out, state, events, celebrated: celebrated || out.celebrated };
}
