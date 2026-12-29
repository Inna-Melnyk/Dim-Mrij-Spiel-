/** Finds in the yard and in the park, the family's bag and the collections made from them */
import { COLLECTIONS, FIND_MAP, FINDS, type FindDef } from '../data/finds';
import type { Find, GameState, HouseLayout, SimAction, SimCharacter } from '../types/game';
import { finishedAction, withMood } from './dailyLife';
import { giftReaction, giftWait } from './contacts';
import { enqueueSimActions, getActiveHouse, getRelationship, syncFriend, type SimulationStepResult } from './gameLogic';
import { awayPlace } from './gameTime';
import { getSimAgeGroup } from './lifecycle';
import { LOT, LOT_GATE_CELL } from './lot';
import { buildNavGrid, findPathWorld, isCellWalkable } from './pathfinding';
import { seasonOf } from './seasons';
import { openSpot } from './toddler';
import { venueOf } from '../data/venues';

const HOW_MANY: Record<Find['at'], number> = { home: 4, park: 6, lake: 7 };
/** New ones turn up in the morning and in the afternoon */
const slotOf = (day: number, h: number) => day * 2 + (h >= 14 ? 1 : h >= 6 ? 0 : -1);
const BUTTERFLY_H = { from: 8, to: 20 };

const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const first = (s: { name: string }) => s.name.split(' ')[0];
const placeOf = (g: GameState): Find['at'] | null => {
  if (!g.visitingFriendId) return 'home';
  const venue = venueOf(g.visitingFriendId);
  return venue === 'park' || venue === 'lake' ? venue : null;
};

export const mayCollect = (s: SimCharacter) => !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));

/** What lies about where the player is looking now */
let lastList: Find[] | undefined;
let lastPlace: string | null = null;
let lastShown: Find[] = [];
export function findsHere(g: GameState): Find[] {
  const place = placeOf(g);
  if (g.finds !== lastList || place !== lastPlace) {
    lastList = g.finds;
    lastPlace = place;
    lastShown = (g.finds ?? []).filter((x) => x.at === place);
  }
  return lastShown;
}

function choose(g: GameState, sets: string[]): FindDef | null {
  const season = seasonOf(g.day);
  const list = FINDS.filter((d) => sets.includes(d.set) && (!d.seasons || d.seasons.includes(season)));
  const weight = (d: FindDef) => [0, 10, 4, 1.3][d.rarity] * (g.album?.includes(d.id) ? 1 : 1.6);
  let roll = Math.random() * list.reduce((n, d) => n + weight(d), 0);
  return list.find((d) => (roll -= weight(d)) <= 0) ?? list[0] ?? null;
}

/** Free lawn that can be reached from the gate */
function lawnSpots(house: HouseLayout): Array<{ x: number; z: number }> {
  const nav = buildNavGrid(house);
  const out: Array<{ x: number; z: number }> = [];
  for (let x = LOT.minX + 1; x < LOT.maxX - 1; x++)
    for (let z = LOT.minZ + 1; z < LOT.maxZ - 1; z++)
      if (isCellWalkable(nav, x, z) && !house.floorTiles[`${x},${z}`] && Math.abs(x - LOT_GATE_CELL.x) > 1) out.push({ x: x + 0.5, z: z + 0.5 });
  return out;
}

function scatter(g: GameState, place: Find['at'], keep: Find[]): Find[] {
  const house = getActiveHouse(g);
  // At the lake they are washed up on the sand
  const spots = lawnSpots(house).filter((p) => place !== 'lake' || p.z < 12);
  const out = [...keep];
  const now = nowOf(g);
  const warm = seasonOf(g.day) !== 'winter' && g.weather !== 'rain';
  for (let tries = 0; tries < 24 && out.length < HOW_MANY[place] && spots.length; tries++) {
    const p = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    if (out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 2)) continue;
    if (!findPathWorld(house, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5, p.x, p.z).length) continue;
    const r = Math.random();
    const day = g.timeOfDay >= BUTTERFLY_H.from - 2 && g.timeOfDay < BUTTERFLY_H.to - 1;
    const def = place === 'lake' ? choose(g, r < 0.18 ? ['stones', 'relics'] : ['lake']) : r < 0.4 ? choose(g, ['stones', 'relics']) : r < 0.7 && warm && day ? choose(g, ['butterflies']) : choose(g, ['forest']);
    if (!def) continue;
    out.push({
      id: `f${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      item: def.id,
      at: place,
      x: p.x + (Math.random() - 0.5) * 0.4,
      z: p.z + (Math.random() - 0.5) * 0.4,
      until: def.set === 'butterflies' ? g.day * 24 + BUTTERFLY_H.to : now + 40,
    });
  }
  return out;
}

export const isBuried = (item: string) => ['stones', 'relics'].includes(FIND_MAP[item]?.set ?? '');

export function pickUpAction(find: Find): SimAction {
  const wings = FIND_MAP[find.item]?.set === 'butterflies';
  const dig = isBuried(find.item);
  return {
    id: `find_${Date.now()}`,
    label: dig ? 'Копати' : wings ? 'Зловити метелика' : 'Підняти знахідку',
    find: { id: find.id, item: find.item },
    targetX: find.x,
    targetZ: find.z,
    durationSec: dig ? 20 : wings ? 10 : 5,
    elapsedSec: 0,
    needEffects: { fun: dig ? 12 : 16, ...(dig ? { hygiene: -8, energy: -3 } : {}) },
    skillGain: dig ? { skill: 'gardening', xp: 6 } : wings ? { skill: 'fitness', xp: 6 } : undefined,
    animation: wings ? 'play' : 'garden',
  };
}

// --- Bag ---------------------------------------------------------------------------------------------------

export const inBag = (g: GameState, item: string) => g.bag?.[item] ?? 0;
export const bagItems = (g: GameState) => FINDS.filter((d) => inBag(g, d.id) > 0);
/** Everything but one of each kind */
export const sparesWorth = (g: GameState) => bagItems(g).reduce((n, d) => n + (inBag(g, d.id) - 1) * d.value, 0);

export const without = (bag: GameState['bag'], item: string, n = 1): GameState['bag'] => {
  const next = { ...bag, [item]: (bag?.[item] ?? 0) - n };
  if (next[item] <= 0) delete next[item];
  return next;
};

export function sellFind(g: GameState, item: string): GameState {
  const def = FIND_MAP[item];
  if (!def || !inBag(g, item)) return g;
  return { ...g, bag: without(g.bag, item), money: g.money + def.value, stats: { ...g.stats, moneyEarned: g.stats.moneyEarned + def.value } };
}

export function sellSpares(g: GameState): GameState {
  const sum = sparesWorth(g);
  if (!sum) return g;
  return { ...g, bag: { ...g.bag, ...Object.fromEntries(bagItems(g).map((d) => [d.id, 1])) }, money: g.money + sum, stats: { ...g.stats, moneyEarned: g.stats.moneyEarned + sum } };
}

/** Puts a find into the bag and into the album; a full collection is rewarded once */
export function collect(g: GameState, item: string, who: SimCharacter, events: SimulationStepResult['events'], about?: string): GameState {
  const def = FIND_MAP[item];
  if (!def) return g;
  const fresh = !g.album?.includes(item);
  let next: GameState = { ...g, bag: { ...g.bag, [item]: inBag(g, item) + 1 }, album: fresh ? [...(g.album ?? []), item] : g.album };
  const set = COLLECTIONS.find((c) => c.id === def.set)!;
  const all = FINDS.filter((d) => d.set === set.id);
  const have = all.filter((d) => next.album!.includes(d.id)).length;
  events.push({
    title: `${set.icon} ${def.name}${about ? `, ${about}` : ''}`,
    subtitle: `${first(who)}: ${fresh ? `нове в колекції «${set.name}» · ${have}/${all.length}` : `ще одна знахідка · §${def.value}`}`,
    kind: fresh ? 'reward' : 'success',
  });
  if (fresh && have === all.length && !next.albumsDone?.includes(set.id)) {
    next = {
      ...next,
      albumsDone: [...(next.albumsDone ?? []), set.id],
      money: next.money + set.reward,
      sims: next.sims.map((s) => (s.isVisitor ? s : withMood(s, 'confident', 'Зібрали всю колекцію', nowOf(g), 24))),
    };
    events.push({ title: `${set.icon} Колекцію «${set.name}» зібрано!`, subtitle: `Премія музею Мрієва: +§${set.reward}`, kind: 'reward' });
  } else if (fresh) next = { ...next, sims: next.sims.map((s) => (s.id === who.id ? withMood(s, 'excited', 'Цікава знахідка', nowOf(g), 4) : s)) };
  return next;
}

// --- Presents ------------------------------------------------------------------------------------------------

/** Why no find can be given to this person now, or null */
export function giveLock(g: GameState, giver: SimCharacter, to: SimCharacter): string | null {
  const wait = giftWait(getRelationship(g.relationships, giver.id, to.id), g.day);
  return wait > 0 ? `Знову за ${wait} дн.` : null;
}

export function giveAction(item: string, to: SimCharacter, house: HouseLayout, giver: SimCharacter): SimAction {
  const at = openSpot(house, to, giver, 0.8) ?? { x: giver.x, z: giver.z };
  return {
    id: `gift_${Date.now()}`,
    label: `Подарувати: ${FIND_MAP[item].name}`,
    find: { item },
    targetSimId: to.id,
    targetX: at.x,
    targetZ: at.z,
    durationSec: 5,
    elapsedSec: 0,
    needEffects: { social: 14, fun: 6 },
    animation: 'talk',
  };
}

// --- Minute by minute -----------------------------------------------------------------------------------------

export function findsStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const { events } = res;
  const now = nowOf(state);
  const before = new Map(prev.sims.map((s) => [s.id, s]));

  for (const s of res.state.sims) {
    const done = finishedAction(before.get(s.id), s, dt);
    if (!done) continue;
    if (done.find && done.id.startsWith('find_')) {
      if (!state.finds?.some((x) => x.id === done.find!.id)) continue;
      state = { ...state, finds: state.finds.filter((x) => x.id !== done.find!.id) };
      if (FIND_MAP[done.find.item]?.set === 'butterflies' && Math.random() < 0.15) {
        events.push({ title: `${first(s)}: метелик полетів`, subtitle: 'Іншим разом пощастить', kind: 'info' });
        continue;
      }
      state = collect(state, done.find.item, s, events);
    } else if (done.find && done.id.startsWith('gift_')) {
      const to = state.sims.find((o) => o.id === done.targetSimId);
      const def = FIND_MAP[done.find.item];
      if (!to || !def || !inBag(state, def.id) || giveLock(state, s, to)) continue;
      const topic = COLLECTIONS.find((c) => c.id === def.set)!.topic;
      const r = giftReaction({ id: def.id, label: def.name, icon: '', topic, price: def.value }, to, false);
      const plus = r.friendship + (r.friendship > 1 ? def.rarity - 1 : 0);
      const rel = getRelationship(state.relationships, s.id, to.id);
      const next = { ...rel, friendship: Math.min(100, rel.friendship + plus), lastGiftDay: state.day, lastInteractionLabel: 'Подарунок', updatedAt: Date.now() };
      const relationships = [...state.relationships.filter((x) => x.pairKey !== rel.pairKey), next];
      const friend = state.friends.find((f) => `visitor_${f.id}` === to.id);
      state = {
        ...state,
        bag: without(state.bag, def.id),
        relationships,
        friends: friend ? syncFriend(state.friends, friend.id, relationships) : state.friends,
        sims: state.sims.map((o) => (o.id === to.id && !o.isVisitor ? withMood(o, 'happy', 'Приємний подарунок', now, 6) : o)),
      };
      events.push({ title: `${first(to)}: ${r.text}`, subtitle: `${def.name} · дружба +${String(plus).replace('.', ',')}`, kind: 'success' });
    } else if (done.outing?.place === 'lake' && !s.isVisitor && mayCollect(s) && Math.random() < 0.7) {
      const def = choose(state, ['lake']);
      if (def) state = collect(state, def.id, s, events);
    }
  }

  const place = placeOf(state);
  if (place) {
    const slot = slotOf(state.day, state.timeOfDay);
    if (state.finds?.some((x) => x.until <= now)) state = { ...state, finds: state.finds.filter((x) => x.until > now) };
    if ((state.findSlot?.[place] ?? -1) < slot && state.timeOfDay >= 6 && state.timeOfDay < 21) {
      const list = state.finds ?? [];
      // Whatever has been built over is gone
      const nav = buildNavGrid(getActiveHouse(state));
      const mine = list.filter((x) => x.at === place && isCellWalkable(nav, Math.floor(x.x), Math.floor(x.z)));
      state = { ...state, findSlot: { ...state.findSlot, [place]: slot }, finds: [...list.filter((x) => x.at !== place), ...scatter(state, place, mine)] };
    }
    // Now and then somebody with nothing to do notices one
    const lying = place === 'home' && state.finds?.length ? findsHere(state) : [];
    if (lying.length && state.timeOfDay >= 8 && state.timeOfDay < 20 && state.weather !== 'rain' && Math.random() < dt * 0.004) {
      const free = state.sims.find(
        (s) => !s.isVisitor && s.id !== state.selectedSimId && mayCollect(s) && !s.currentAction && !s.actionQueue?.length && !s.path?.length && !awayPlace(s) && Math.min(...Object.values(s.needs)) > 35
      );
      const x = lying[Math.floor(Math.random() * lying.length)];
      if (free) {
        const next = enqueueSimActions(free, [{ ...pickUpAction(x), auto: true }], state.house, state.sims);
        state = { ...state, sims: state.sims.map((s) => (s.id === free.id ? next : s)) };
      }
    }
  }
  return state === res.state ? res : { ...res, state };
}
