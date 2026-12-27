import { WALL_STYLES } from '../data/catalog';
import { DEFAULT_TOWN_DECOR, FIRST_LOT_ID, TOWN_DECOR_LIMIT, TOWN_LOTS, TOWN_NAME, TownHouseLook } from '../data/town';
import { FriendLink, GameState, Household, HouseLayout, ParkedFamily, SimCharacter, TownDecor, TownState } from '../types/game';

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
  return Boolean(c && typeof c === 'object' && Array.isArray(c.sims) && c.sims.length > 0);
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
  return { name: saved.name || TOWN_NAME, activeId: current.id, households: kept, ...(decor ? { decor } : {}) };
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
  if (!town || !target?.parked || !target.parked.house || !target.lotId || state.visitingFriendId) return state;
  const households = town.households.map((h) =>
    h.id === town.activeId ? { ...h, parked: parkFamily(state) } : h.id === householdId ? { ...h, parked: null } : h
  );
  return {
    ...unparkFamily(state, target.parked, target.parked.house),
    speed: 1,
    town: { ...town, activeId: householdId, households },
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

/** Moves a family from the reserve into a free lot */
export function settleHousehold(state: GameState, householdId: string, lotId: string, house: HouseLayout): GameState {
  const town = state.town;
  const family = town?.households.find((h) => h.id === householdId);
  const lot = TOWN_LOTS.find((l) => l.id === lotId);
  if (!town || !family?.parked || family.lotId || !lot || lot.kind === 'neighbour' || lotOwner(town, lotId)) return state;
  const settled: Household = { ...family, lotId, parked: { ...family.parked, house } };
  return { ...state, town: { ...town, households: town.households.map((h) => (h === family ? settled : h)) } };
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
  return h.parked ? h.parked.house : state.house;
}

/** People of a family without guests and hired help */
export function householdSims(state: GameState, h: Household): SimCharacter[] {
  return (h.parked?.sims ?? state.sims).filter((s) => !s.isVisitor);
}

/** How a home the player built looks from the map: its outer wall colour, roof and size */
export function houseLook(house: HouseLayout): TownHouseLook | null {
  const cells = Object.keys(house.floorTiles).length;
  if (house.walls.length < 4) return null;
  const has = (x: number, z: number) => `${x},${z}` in house.floorTiles;
  const votes = new Map<string, number>();
  const plain = house.wallColor ?? WALL_STYLES.find((w) => w.id === house.wallStyleId)?.color ?? '#e9e2d3';
  for (const w of house.walls) {
    // coatA faces the cell before the wall, coatB the cell behind it
    const before = w.orientation === 'h' ? has(w.x, w.z - 1) : has(w.x - 1, w.z);
    const behind = has(w.x, w.z);
    if (before === behind) continue;
    const coat = before ? w.coatB : w.coatA;
    const color = coat ? (coat.color ?? WALL_STYLES.find((s) => s.id === coat.styleId)?.color ?? plain) : plain;
    votes.set(color, (votes.get(color) ?? 0) + 1);
  }
  const wall = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? plain;
  const style = house.roofStyle ?? 'gable';
  return {
    size: cells < 45 ? 's' : cells < 95 ? 'm' : 'l',
    shape: style === 'none' ? 'flat' : style,
    wall,
    roof: house.roofColor ?? '#475569',
  };
}
