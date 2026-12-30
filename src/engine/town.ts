import { ASPIRATIONS, CATALOG_MAP, itemOf, WALL_STYLES } from '../data/catalog';
import { createInitialGameState } from '../data/content';
import { buildLotYard } from '../data/yard';
import { BOARDS, buildEmptyLot, buildReadyHome } from '../data/homes';
import { DEFAULT_TOWN_DECOR, FIRST_LOT_ID, TOWN_DECOR_LIMIT, TOWN_LOTS, TOWN_NAME, TownHouseLook, TownLotDef, NEW_FAMILY_MONEY } from '../data/town';
import {
  FamilyRoleId,
  FriendLink,
  GameState,
  Household,
  HouseLayout,
  ParkedFamily,
  PlacedFurniture,
  SimCharacter,
  SimRelationship,
  TownDecor,
  TownState,
} from '../types/game';
import { neighbourSim, visitorIdOf } from './contacts';
import { canPlaceFurniture, getEnclosedIndoorCells } from './gameLogic';
import { awayPlace } from './gameTime';
import { getSimAgeGroup } from './lifecycle';
import { hasUpper, isUp } from './levels';
import { LOT_GATE_CELL } from './lot';
import { reachableFrom } from './pathfinding';
import { mendHouse } from './placement';

/**
 * The town keeps every family of the player. The one being played lives in the top level of
 * GameState, exactly as before the town existed; all others are parked here, frozen at the moment
 * they were left. Whatever is not listed as shared below travels with the family.
 */
const SHARED_KEYS = [
  'version',
  'speed',
  'house',
  'friends',
  'town',
  'installedPackIds',
  'customScenarios',
  'agingEnabled',
  'lifespan',
  'visitingFriendId',
  'townsfolk',
  'lastSavedAt',
] as const satisfies ReadonlyArray<keyof GameState>;

const FIRST_FAMILY_ID = 'family_1';

export function familyNameOf(sims: SimCharacter[]): string {
  const first = sims.find((s) => !s.isVisitor) ?? sims[0];
  const words = (first?.name ?? '').trim().split(/\s+/).filter(Boolean);
  return words[words.length - 1] ?? 'Нова сім’я';
}

export function createTown(sims: SimCharacter[]): TownState {
  return {
    name: TOWN_NAME,
    activeId: FIRST_FAMILY_ID,
    households: [{ id: FIRST_FAMILY_ID, name: familyNameOf(sims), lotId: FIRST_LOT_ID, parked: null }],
  };
}

function isParkedFamily(p: unknown): p is ParkedFamily {
  const c = p as Partial<ParkedFamily> | null;
  return Boolean(c && typeof c === 'object' && Array.isArray(c.sims));
}

/**
 * The saved town, or a new one around the family of a save from before the town. Exactly one
 * household is active and unparked, and no two families share a lot.
 */
export function repairTown(saved: TownState | undefined, sims: SimCharacter[]): TownState {
  if (!saved || !Array.isArray(saved.households)) return createTown(sims);
  const active = saved.households.find((h) => h.id === saved.activeId);
  const seen = new Set<string>(active ? [active.id] : []);
  const taken = new Set<string>(active?.lotId ? [active.lotId] : []);
  const others = saved.households.filter((h) => {
    if (h === active || !h?.id || seen.has(h.id) || !isParkedFamily(h.parked)) return false;
    seen.add(h.id);
    return true;
  });
  const households = others.map((h) => {
    const clash = !h.lotId || taken.has(h.lotId);
    if (h.lotId) taken.add(h.lotId);
    return clash && h.lotId ? { ...h, lotId: null } : h;
  });
  const current: Household = active
    ? { ...active, parked: null }
    : { id: newHouseholdId(households), name: familyNameOf(sims), lotId: taken.has(FIRST_LOT_ID) ? null : FIRST_LOT_ID, parked: null };
  // Families keep their order in the list, whichever of them is played
  const kept = active
    ? saved.households.flatMap((h) => (h === active ? [current] : households.filter((o) => o.id === h?.id && others.includes(h))))
    : [current, ...households];
  const decor = Array.isArray(saved.decor)
    ? saved.decor.filter((d) => d?.id && Number.isFinite(d.x) && Number.isFinite(d.z)).slice(0, TOWN_DECOR_LIMIT)
    : undefined;
  const homes = Object.entries(saved.vacant ?? {}).filter(
    ([lotId, h]) => !taken.has(lotId) && lotId !== current.lotId && TOWN_LOTS.some((l) => l.id === lotId) && Array.isArray(h?.walls)
  );
  return {
    name: saved.name || TOWN_NAME,
    activeId: current.id,
    households: kept,
    ...(decor ? { decor } : {}),
    ...(homes.length ? { vacant: Object.fromEntries(homes) } : {}),
  };
}

function newHouseholdId(existing: Household[]): string {
  let n = existing.length + 1;
  while (existing.some((h) => h.id === `family_${n}`)) n++;
  return `family_${n}`;
}

/** The family being played, packed the way it is kept while another one is played */
export function parkFamily(state: GameState): ParkedFamily {
  const own: Partial<GameState> = { ...state };
  for (const key of SHARED_KEYS) delete own[key];
  const friendLinks: Record<string, FriendLink> = {};
  for (const f of state.friends)
    friendLinks[f.id] = { friendship: f.friendship, giftsSent: f.giftsSent, lastVisitDay: f.lastVisitDay };
  return { ...(own as Omit<ParkedFamily, 'house' | 'friendLinks'>), house: state.house, friendLinks };
}

/** Puts a parked family back into play; `house` stands in for a family without a home */
export function unparkFamily(shared: GameState, parked: ParkedFamily, house: HouseLayout): GameState {
  const { friendLinks, house: ownHouse, ...own } = parked;
  const common: Partial<GameState> = {};
  for (const key of SHARED_KEYS) Object.assign(common, { [key]: shared[key] });
  return {
    ...(common as GameState),
    ...own,
    house: ownHouse ?? house,
    visitingFriendId: null,
    friends: shared.friends.map((f) => {
      const link = friendLinks?.[f.id];
      return { ...f, friendship: link?.friendship ?? 0, giftsSent: link?.giftsSent ?? 0, lastVisitDay: link?.lastVisitDay };
    }),
  };
}

/** Leaves the current family where it is and continues another one from where it was left */
export function switchHousehold(state: GameState, householdId: string): GameState {
  const town = state.town;
  const target = town?.households.find((h) => h.id === householdId);
  if (!town || !target?.parked?.house || !target.lotId || state.visitingFriendId) return state;
  return makeActive(state, target);
}

function makeActive(state: GameState, target: Household): GameState {
  const town = state.town!;
  const parked = target.parked!;
  const households = town.households.map((h) =>
    h.id === town.activeId ? { ...h, parked: parkFamily(state) } : h === target ? { ...h, parked: null } : h
  );
  return {
    ...unparkFamily(state, parked, parked.house ?? buildEmptyLot('Без дому')),
    speed: 1,
    town: { ...town, activeId: target.id, households },
  };
}

/** Adds a family to the reserve: it exists, but has no home yet */
export function addHousehold(state: GameState, family: ParkedFamily, name = familyNameOf(family.sims)): GameState {
  const town = state.town ?? createTown(state.sims);
  const added: Household = { id: newHouseholdId(town.households), name, lotId: null, parked: { ...family, house: null } };
  return { ...state, town: { ...town, households: [...town.households, added] } };
}

export function lotOwner(town: TownState, lotId: string): Household | undefined {
  return town.households.find((h) => h.lotId === lotId);
}

// --- Homes: what they cost, moving in and out

const SECOND_HAND = 0.75;

const worth = (items: PlacedFurniture[]) =>
  items.reduce((sum, f) => sum + (itemOf(f)?.price ?? 0) * SECOND_HAND, 0);

/** What a home brings when it is sold: the ground and everything standing on it, second-hand */
export function homeValue(lot: TownLotDef, house: HouseLayout): number {
  // Fence, mailbox and trees come with every lot, so the ground price covers them
  return Math.max(0, Math.round((lot.land ?? lot.price ?? 0) + worth(house.furniture) - worth(buildLotYard('lot'))));
}

export interface HomeOffer {
  price: number;
  /** null = bare ground */
  house: HouseLayout | null;
}

const ready = new Map<string, HouseLayout | null>();
/** The home a lot is sold with. Always the same object: it is copied when somebody moves in */
function readyHome(lotId: string): HouseLayout | null {
  if (!ready.has(lotId)) {
    const home = buildReadyHome(lotId);
    ready.set(lotId, home && mendHouse(home));
  }
  return ready.get(lotId)!;
}

/** What is for sale on a lot, or null when somebody lives there */
export function homeOffer(town: TownState, lot: TownLotDef): HomeOffer | null {
  if (lotOwner(town, lot.id)) return null;
  const left = town.vacant?.[lot.id];
  if (left) return { price: homeValue(lot, left), house: left };
  if (lot.kind === 'neighbour') return null;
  return { price: lot.price ?? 0, house: readyHome(lot.id) };
}

/** Money a family has, and gets for the home it lives in now */
export function familyFunds(state: GameState, h: Household): { cash: number; home: number } {
  const house = householdHouse(state, h);
  const lot = TOWN_LOTS.find((l) => l.id === h.lotId);
  return { cash: h.parked?.money ?? state.money, home: house && lot ? homeValue(lot, house) : 0 };
}

/** Everybody by the gate of the home they come to; who is at work or at school comes back there */
function arriveAtGate(sims: SimCharacter[], withGuests = false): SimCharacter[] {
  return sims
    .filter((s) => withGuests || !s.isVisitor)
    .map((s, i) => {
      const x = LOT_GATE_CELL.x - 0.7 + (i % 3) * 1.2;
      const z = LOT_GATE_CELL.z - 5.2 - Math.floor(i / 3) * 1.1;
      const away = awayPlace(s);
      const trip = away === 'daycare' && s.daycareTrip ? { ...s.daycareTrip, homeX: x, homeZ: z } : undefined;
      return {
        ...s,
        x,
        z,
        targetX: x,
        targetZ: z,
        path: undefined,
        currentAction: away ? s.currentAction : null,
        actionQueue: [],
        carryingProp: null,
        daycareTrip: trip,
      };
    });
}

/** Going to see somebody, and coming home again: on foot from the gate, only babies are carried inside */
export function comeToHouse(sims: SimCharacter[], house: HouseLayout): SimCharacter[] {
  const open = reachableFrom(house, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5);
  const inside = [...getEnclosedIndoorCells(house)]
    .filter((k) => open.has(k) && !isUp(parseInt(k, 10)))
    .map((k) => k.split(',').map(Number))
    .sort((a, b) => Math.hypot(a[0] - 4, a[1] - 6) - Math.hypot(b[0] - 4, b[1] - 6));
  return arriveAtGate(sims, true).map((s) => {
    const at = ['newborn', 'infant'].includes(getSimAgeGroup(s)) && !awayPlace(s) ? inside.shift() : undefined;
    return at ? { ...s, x: at[0] + 0.5, z: at[1] + 0.5, targetX: at[0] + 0.5, targetZ: at[1] + 0.5 } : s;
  });
}

/** Urns of family members and own paintings move along; everything else is sold with the home */
function takeKeepsakes(from: HouseLayout | null, home: HouseLayout): HouseLayout {
  // Unpacked from the storeroom in the new home
  const to = { ...home, pictures: from?.pictures?.map(({ id, art }) => ({ id, art })) };
  const urns = from?.furniture.filter((f) => f.memorialSimName) ?? [];
  if (urns.length === 0) return to;
  const spots: Array<[number, number]> = [];
  for (let z = 16; z >= 13; z--) for (let x = 8; x <= 12; x++) if (canPlaceFurniture(to, 'memorial_urn', x, z, 0)) spots.push([x, z]);
  const placed = urns.slice(0, spots.length).map((u, i) => ({ ...u, gridX: spots[i][0], gridZ: spots[i][1] }));
  return { ...to, furniture: [...to.furniture, ...placed] };
}

/**
 * Moves a family into a free home, or to the reserve when `lotId` is null. The old home is sold on
 * the way and stays on the map. Returns the same state when the move is not possible.
 */
export function moveHousehold(state: GameState, householdId: string, lotId: string | null): GameState {
  const town = state.town;
  const h = town?.households.find((x) => x.id === householdId);
  if (!town || !h || h.lotId === lotId || state.visitingFriendId) return state;
  const lot = lotId ? TOWN_LOTS.find((l) => l.id === lotId) : undefined;
  const offer = lot ? homeOffer(town, lot) : null;
  if (lotId && !offer) return state;
  const old = householdHouse(state, h);
  const { cash, home } = familyFunds(state, h);
  const money = cash + home - (offer?.price ?? 0);
  if (money < 0) return state;

  const sims = arriveAtGate(h.parked?.sims ?? state.sims);
  // Urns wait with the family while it has no home
  const keepsakes = old ?? h.parked?.house ?? (h.parked ? null : state.house);
  const house = takeKeepsakes(keepsakes, structuredClone(offer?.house ?? buildEmptyLot(lot?.name ?? 'Без дому')));
  const vacant = { ...town.vacant };
  if (lotId) delete vacant[lotId];
  if (h.lotId && old && old.walls.length > 0)
    vacant[h.lotId] = { ...old, pictures: undefined, furniture: old.furniture.filter((f) => !f.memorialSimName) };
  const moved: Household = { ...h, lotId, parked: h.parked ? { ...h.parked, sims, money, house } : null };
  const next: GameState = {
    ...state,
    town: { ...town, households: town.households.map((x) => (x === h ? moved : x)), vacant },
  };
  return h.parked ? next : { ...next, sims, money, house };
}

/** Puts another house on the family's own lot; what it is worth more has to be paid. Null when there is not enough money. */
export function rebuildHome(state: GameState, house: HouseLayout): GameState | null {
  const lot = TOWN_LOTS.find((l) => l.id === state.town?.households.find((h) => h.id === state.town!.activeId)?.lotId);
  const money = lot ? state.money + homeValue(lot, state.house) - homeValue(lot, house) : state.money;
  if (money < 0) return null;
  return {
    ...state,
    money,
    house: takeKeepsakes(state.house, house),
    sims: [...arriveAtGate(state.sims), ...state.sims.filter((s) => s.isVisitor)],
    visitingFriendId: null,
  };
}

/** Tears down what a family has left behind on a lot, so that the bare ground is for sale */
export function clearLot(state: GameState, lotId: string): GameState {
  const town = state.town;
  const lot = TOWN_LOTS.find((l) => l.id === lotId);
  if (!town?.vacant?.[lotId] || lot?.kind !== 'empty') return state;
  const vacant = { ...town.vacant };
  delete vacant[lotId];
  return { ...state, town: { ...town, vacant } };
}

// --- Families: creating, editing, removing

export const MAX_FAMILY = 6;

export function memberRelationship(anchorId: string, newId: string, role: FamilyRoleId): SimRelationship {
  const [simAId, simBId] = anchorId < newId ? [anchorId, newId] : [newId, anchorId];
  return {
    pairKey: `${simAId}::${simBId}`,
    simAId,
    simBId,
    friendship: 65,
    romance: role === 'spouse' ? 85 : role === 'partner' ? 65 : 0,
    trust: 80,
    familyRole: role,
    updatedAt: Date.now(),
  };
}

/** Only bonds between people who are still there */
const bondsOf = (relationships: SimRelationship[], sims: SimCharacter[]) => {
  const ids = new Set(sims.map((s) => s.id));
  return relationships.filter((r) => ids.has(r.simAId) && ids.has(r.simBId));
};

/** A new family in the reserve, with its starting money and a life that begins on a Monday morning */
export function createFamily(state: GameState, name: string, sims: SimCharacter[], relationships: SimRelationship[]): GameState {
  const family: GameState = {
    ...createInitialGameState(),
    town: undefined,
    timeOfDay: 8,
    money: NEW_FAMILY_MONEY,
    sims: arriveAtGate(sims),
    relationships: bondsOf(relationships, sims),
    selectedSimId: sims[0].id,
  };
  const parked = parkFamily(family);
  for (const link of Object.values(parked.friendLinks)) link.friendship = 10;
  return addHousehold(state, parked, name.trim() || familyNameOf(sims));
}

/** Applies the family editor to a family, wherever it is kept */
export function updateFamily(
  state: GameState,
  householdId: string,
  name: string,
  members: SimCharacter[],
  bonds: SimRelationship[]
): GameState {
  const town = state.town;
  const h = town?.households.find((x) => x.id === householdId);
  if (!town || !h || members.length === 0) return state;
  const before = h.parked ?? state;
  const known = new Set(before.sims.map((s) => s.id));
  const joined = arriveAtGate(members.filter((s) => !known.has(s.id)));
  const visitors = before.sims.filter((s) => s.isVisitor);
  const sims = [...members.map((m) => joined.find((j) => j.id === m.id) ?? m), ...visitors];
  const gone = new Set(before.sims.filter((s) => !sims.some((x) => x.id === s.id)).map((s) => s.id));
  const own = new Set(members.map((s) => s.id));
  // Bonds with neighbours stay; the editor only knows those inside the family
  const relationships = [
    ...bonds.filter((r) => own.has(r.simAId) && own.has(r.simBId)),
    ...before.relationships.filter(
      (r) => !(own.has(r.simAId) && own.has(r.simBId)) && !gone.has(r.simAId) && !gone.has(r.simBId)
    ),
  ];
  const selectedSimId = own.has(before.selectedSimId) ? before.selectedSimId : members[0].id;
  const changed: Household = {
    ...h,
    name: name.trim() || familyNameOf(members),
    parked: h.parked ? { ...h.parked, sims, relationships, selectedSimId } : null,
  };
  const next = { ...state, town: { ...town, households: town.households.map((x) => (x === h ? changed : x)) } };
  return h.parked ? next : { ...next, sims, relationships, selectedSimId };
}

/** Removes a family for good and sells its home; the last family always stays */
export function removeHousehold(state: GameState, householdId: string): GameState {
  const town = state.town;
  const h = town?.households.find((x) => x.id === householdId);
  if (!town || !h || town.households.length < 2 || state.visitingFriendId) return state;
  // The family being played steps back first, so that there is always one in play
  const heir = town.households.find((x) => x !== h && x.lotId) ?? town.households.find((x) => x !== h)!;
  const ready = h.parked ? state : makeActive(state, heir);
  const sold = h.lotId ? moveHousehold(ready, householdId, null) : ready;
  return { ...sold, town: { ...sold.town!, households: sold.town!.households.filter((x) => x.id !== householdId) } };
}

/**
 * Days lived by all families together. Unlike the day of the family on screen it never drops when
 * another family is played, so it can tell which of two saves is further along.
 */
export function townDays(state: GameState): number {
  return (state.town?.households ?? []).reduce((sum, h) => sum + (h.parked?.day ?? 0), state.day);
}

export function townDecor(state: GameState): TownDecor[] {
  return state.town?.decor ?? DEFAULT_TOWN_DECOR;
}

export function setTownDecor(state: GameState, decor: TownDecor[]): GameState {
  const town = state.town ?? createTown(state.sims);
  return { ...state, town: { ...town, decor: decor.slice(0, TOWN_DECOR_LIMIT) } };
}

/** The home of a family wherever it is kept right now */
export function householdHouse(state: GameState, h: Household): HouseLayout | null {
  if (!h.lotId) return null;
  return h.parked ? h.parked.house : state.house;
}

/** People of a family without guests and hired help */
export function householdSims(state: GameState, h: Household): SimCharacter[] {
  return (h.parked?.sims ?? state.sims).filter((s) => !s.isVisitor);
}

let emptyLot: HouseLayout | undefined;
/** What stands on a lot right now, for the map */
export function houseOnLot(state: GameState, lot: TownLotDef): HouseLayout {
  const town = state.town ?? createTown(state.sims);
  const owner = lotOwner(town, lot.id);
  const friend = lot.friendId ? state.friends.find((f) => f.id === lot.friendId) : undefined;
  return (owner ? householdHouse(state, owner) : (friend?.house ?? homeOffer(town, lot)?.house)) ?? (emptyLot ??= buildEmptyLot(''));
}

/** How a home the player built looks from the map: its outer wall colour, roof and size */
export function houseLook(house: HouseLayout): TownHouseLook | null {
  const cells = Object.keys(house.floorTiles).filter((k) => !isUp(parseInt(k, 10)) && !/deck|stone|path/.test(house.floorTiles[k])).length;
  if (house.walls.length < 4) return null;
  const has = (x: number, z: number) => `${x},${z}` in house.floorTiles;
  // Below and upstairs
  const votes = [new Map<string, number>(), new Map<string, number>()];
  const plain = house.wallColor ?? WALL_STYLES.find((w) => w.id === house.wallStyleId)?.color ?? '#e9e2d3';
  for (const w of house.walls) {
    // coatA faces the cell before the wall, coatB the cell behind it
    const before = w.orientation === 'h' ? has(w.x, w.z - 1) : has(w.x - 1, w.z);
    const behind = has(w.x, w.z);
    if (before === behind) continue;
    const coat = before ? w.coatB : w.coatA;
    const color = coat ? (coat.color ?? WALL_STYLES.find((s) => s.id === coat.styleId)?.color ?? plain) : plain;
    const of = votes[isUp(w.x) ? 1 : 0];
    of.set(color, (of.get(color) ?? 0) + 1);
  }
  const most = (v: Map<string, number>) => [...v].sort((a, b) => b[1] - a[1])[0]?.[0];
  const wall = most(votes[0]) ?? plain;
  const accent = most(votes[1]);
  const pool = house.furniture.find((f) => /pool/.test(f.catalogId));
  const style = house.roofStyle ?? 'gable';
  return {
    size: cells < 45 ? 's' : cells < 95 ? 'm' : 'l',
    // A wing with a roof of its own
    shape: style === 'none' ? 'flat' : style === 'gable' && house.roofSections?.some((r) => r.shape === 'gable' && r.gable && r.orientation === 'z') ? 'cross' : style,
    wall,
    roof: house.roofColor ?? '#475569',
    // The usual boards have their colour on the map already
    ...(accent && accent !== wall && accent !== BOARDS.color ? { accent } : {}),
    ...(hasUpper(house) ? { upper: true } : {}),
    ...(pool ? { pool: pool.gridX > 5 ? ('right' as const) : ('left' as const) } : {}),
  };
}

// --- Living together and moving apart

export const isGrownUp = (s: SimCharacter) => ['young_adult', 'adult', 'elder'].includes(getSimAgeGroup(s));

/** Savings a neighbour brings along when moving in */
export const NEIGHBOUR_SAVINGS = 2500;

/**
 * A neighbour becomes a member of the family being played and leaves the neighbourhood: their home
 * goes on sale, and every bond, message and child keeps pointing at the same person.
 */
export function adoptNeighbour(state: GameState, friendId: string, limit = MAX_FAMILY): GameState {
  const friend = state.friends.find((f) => f.id === friendId);
  const town = state.town;
  const guestId = visitorIdOf(friendId);
  if (!friend || !town || state.visitingFriendId || state.sims.filter((s) => !s.isVisitor).length >= limit) return state;
  const guest = state.sims.find((s) => s.id === guestId);
  const base = guest ?? { ...neighbourSim(friend), x: 4.5, z: 15.5, targetX: 4.5, targetZ: 15.5 };
  // The id without its "visitor" part keeps tastes and views, which are derived from it
  const rename = (id: string) => (id === guestId ? friendId : id);
  const member: SimCharacter = {
    ...base,
    id: friendId,
    aspiration: ASPIRATIONS[friend.name.length % ASPIRATIONS.length],
    isVisitor: undefined,
    visitorFriendId: undefined,
    visitUntil: undefined,
    customer: undefined,
    currentAction: null,
    actionQueue: [],
    path: undefined,
    appearance: { ageGroup: 'adult', ...friend.appearance },
    careerId: 'designer',
    careerLevel: 1,
    careerTitle: 'Без роботи',
    isUnemployed: true,
    ageDays: 0,
    bornOnDay: state.day,
    memories: [{ id: `mem_in_${state.day}`, day: state.day, text: 'Нова сторінка: спільний дім', emotion: 'happy' }],
  };
  const lot = TOWN_LOTS.find((l) => l.friendId === friendId);
  return {
    ...state,
    money: state.money + NEIGHBOUR_SAVINGS,
    sims: [...state.sims.filter((s) => s.id !== guestId), member].map((s) => ({
      ...s,
      parentIds: s.parentIds?.map(rename),
      pregnancy: s.pregnancy && { ...s.pregnancy, partnerId: rename(s.pregnancy.partnerId) },
      // Whoever was busy with the guest finishes that conversation
      currentAction: s.currentAction?.targetSimId === guestId ? null : s.currentAction,
      actionQueue: s.actionQueue?.filter((a) => a.targetSimId !== guestId),
    })),
    relationships: state.relationships.map((r) => {
      if (r.simAId !== guestId && r.simBId !== guestId) return r;
      const [simAId, simBId] = [rename(r.simAId), rename(r.simBId)].sort();
      return { ...r, simAId, simBId, pairKey: `${simAId}::${simBId}` };
    }),
    friends: state.friends.filter((f) => f.id !== friendId),
    phone: state.phone && {
      ...state.phone,
      visit: state.phone.visit?.friendId === friendId ? null : state.phone.visit,
      messages: state.phone.messages.filter((m) => m.contactId !== guestId),
      pending: state.phone.pending.filter((m) => m.contactId !== guestId),
    },
    invitedFriendId: state.invitedFriendId === friendId ? null : state.invitedFriendId,
    plannedEvent:
      state.plannedEvent && { ...state.plannedEvent, guestIds: state.plannedEvent.guestIds.filter((id) => id !== friendId) },
    town: lot ? { ...town, vacant: { ...town.vacant, [lot.id]: friend.house } } : town,
  };
}

/** Why these people cannot move out of their family, or null when they can */
export function splitProblem(sims: SimCharacter[], leaving: string[]): string | null {
  const go = sims.filter((s) => leaving.includes(s.id));
  const stay = sims.filter((s) => !leaving.includes(s.id));
  if (go.length === 0) return 'Оберіть, хто переїжджає';
  if (stay.length === 0) return 'Хтось має залишитися вдома';
  if (!go.some(isGrownUp)) return 'Діти не можуть переїхати самі';
  if (!stay.some(isGrownUp)) return 'Вдома має залишитися дорослий';
  return null;
}

/** Part of a family starts a household of its own, with a share of the money, in the reserve */
export function splitFamily(state: GameState, householdId: string, leaving: string[], share: number): GameState {
  const h = state.town?.households.find((x) => x.id === householdId);
  if (!h || state.visitingFriendId) return state;
  const home = h.parked ?? parkFamily(state);
  const members = home.sims.filter((s) => !s.isVisitor);
  if (splitProblem(members, leaving)) return state;
  const go = members.filter((s) => leaving.includes(s.id));
  const money = Math.max(0, Math.min(home.money, Math.round(share)));
  const own = new Set(leaving);
  const links = new Set(state.friends.map((f) => visitorIdOf(f.id)));
  const branch: ParkedFamily = {
    ...home,
    // The paintings stay on the walls they hang on
    house: home.house && { ...home.house, pictures: undefined },
    sims: arriveAtGate(go),
    money,
    selectedSimId: go[0].id,
    // Bonds among themselves and with neighbours
    relationships: home.relationships.filter(
      (r) => (own.has(r.simAId) || links.has(r.simAId)) && (own.has(r.simBId) || links.has(r.simBId))
    ),
    phone: undefined,
    plannedEvent: null,
    party: undefined,
    fest: undefined,
    festStars: undefined,
    doctor: undefined,
    adoption: undefined,
    finds: undefined,
    findSlot: undefined,
    bag: undefined,
    album: undefined,
    albumsDone: undefined,
    fishRecord: undefined,
    bedAskedFor: undefined,
    barredNote: undefined,
    housingChoice: undefined,
    childcare: undefined,
    invitedFriendId: null,
    activeScenarioId: null,
  };
  const left = updateFamily(
    state,
    householdId,
    h.name,
    members.filter((s) => !leaving.includes(s.id)),
    home.relationships
  );
  const poorer = h.parked
    ? {
        ...left,
        town: {
          ...left.town!,
          households: left.town!.households.map((x) =>
            x.id === householdId ? { ...x, parked: { ...x.parked!, money: x.parked!.money - money } } : x
          ),
        },
      }
    : { ...left, money: left.money - money };
  // A second family of the same name would be hard to tell apart: another surname of the couple comes first
  const taken = new Set(state.town!.households.map((x) => x.name));
  const names = go.filter(isGrownUp).map((s) => familyNameOf([s]));
  return addHousehold(poorer, branch, names.find((n) => !taken.has(n)) ?? `${names[0]}-молодші`);
}
