/** Holidays with traditions: the town's four and those the family makes up itself */
import { CATALOG_MAP } from '../data/catalog';
import {
  FEST_GRADES,
  GIFT_PRICE,
  MAX_OWN_HOLIDAYS,
  TRADITION_MAP,
  type Festival,
  type OwnHoliday,
  type TraditionDef,
  type TraditionId,
} from '../data/holidays';
import type { FurnitureInteraction, GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { ageAllows } from './ageRules';
import { hasActiveJob, vacationLeft } from './career';
import { finishedAction, withMood } from './dailyLife';
import { eatServedAction, freePlates, isEdible } from './food';
import {
  appendMemory,
  enqueueSimActions,
  findBestSeatFor,
  fitsAge,
  getRelationship,
  SHARED_SEATS,
  type SimulationStepResult,
} from './gameLogic';
import { awayPlace } from './gameTime';
import { offeredNow } from './lake';
import { getSimAgeGroup } from './lifecycle';
import { findWalkableInteractionSpot, reachableFrom, reachesFurniture } from './pathfinding';
import { isPupil } from './school';
import { familyHolidayOn, holidayOn, seasonOf } from './seasons';
import { getWeekday } from './weekdays';

const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const first = (s: { name: string }) => s.name.split(' ')[0];
const walks = (s: SimCharacter) => !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
/** The celebration ends when the evening does */
const CLOSE_H = 22;

/** Everybody who lives here, those out in town included */
const familyOf = (g: Pick<GameState, 'sims' | 'venue'>) => [...g.sims, ...(g.venue?.home ?? [])].filter((s) => !s.isVisitor);
const everyone = (g: GameState, f: (s: SimCharacter) => SimCharacter): GameState => {
  const own = (s: SimCharacter) => (s.isVisitor ? s : f(s));
  return { ...g, sims: g.sims.map(own), venue: g.venue && { ...g.venue, home: g.venue.home.map(own) } };
};

export const festNeed = (t: TraditionDef, people: number) =>
  // One gives the presents, the others get them
  t.people || t.id === 'gifts' ? Math.max(1, Math.min(t.need, t.id === 'gifts' ? people - 1 : people)) : t.need;
/** How many of the family can take part */
export const festPeople = (g: Pick<GameState, 'sims' | 'venue'>) => familyOf(g).filter(walks).length;
export const festCount = (fest: Festival, id: TraditionId) => (TRADITION_MAP[id].people ? (fest.who[id]?.length ?? 0) : (fest.done[id] ?? 0));

export function festGrade(g: GameState) {
  const fest = g.fest!;
  const people = festPeople(g);
  const share = fest.traditions.reduce((n, id) => n + Math.min(1, festCount(fest, id) / festNeed(TRADITION_MAP[id], people)), 0) / Math.max(1, fest.traditions.length);
  return FEST_GRADES.find((x) => share >= x.from - 1e-6)!;
}

/** What people feel like doing today, because it is a holiday */
export function festiveNow(g: Pick<GameState, 'fest' | 'day'>, simId: string): RegExp[] {
  const { fest } = g;
  if (!fest || fest.day !== g.day || fest.stars !== undefined) return [];
  return fest.traditions.flatMap((id) => {
    const t = TRADITION_MAP[id];
    if (!t.does || (t.people ? fest.who[id]?.includes(simId) : (fest.done[id] ?? 0) >= t.need)) return [];
    return [t.does];
  });
}

// --- Making them up ------------------------------------------------------------------------------------------

/** Why this day cannot be taken, or null */
export function holidayProblem(g: GameState, h: OwnHoliday): string | null {
  const own = g.ownHolidays ?? [];
  if (!h.name.trim()) return 'Дайте святу назву';
  if (!h.traditions.length) return 'Оберіть хоча б одну традицію';
  if (familyHolidayOn(dayOf(h), own.filter((o) => o.id !== h.id))) return 'Цей день уже зайнятий святом';
  if (!own.some((o) => o.id === h.id) && own.length >= MAX_OWN_HOLIDAYS) return `Не більше ${MAX_OWN_HOLIDAYS} власних свят`;
  return null;
}
/** The first day of the calendar that is this weekday of this season */
function dayOf(h: Pick<OwnHoliday, 'season' | 'weekday'>): number {
  for (let d = 1; d <= 28; d++) if (seasonOf(d) === h.season && getWeekday(d) === h.weekday) return d;
  return 1;
}
export const isTaken = (g: GameState, h: Pick<OwnHoliday, 'id' | 'season' | 'weekday'>) =>
  Boolean(familyHolidayOn(dayOf(h), (g.ownHolidays ?? []).filter((o) => o.id !== h.id)));

export function saveHoliday(g: GameState, h: OwnHoliday): GameState {
  if (holidayProblem(g, h)) return g;
  const own = g.ownHolidays ?? [];
  const clean = { ...h, name: h.name.trim() };
  const next = own.some((o) => o.id === h.id) ? own.map((o) => (o.id === h.id ? clean : o)) : [...own, clean];
  const out = refreshed({ ...g, ownHolidays: next });
  return out.fest?.day === out.day ? out : openDay(out);
}
export const removeHoliday = (g: GameState, id: string): GameState => refreshed({ ...g, ownHolidays: (g.ownHolidays ?? []).filter((h) => h.id !== id) });

/** Today's celebration follows what has just been changed */
function refreshed(g: GameState): GameState {
  const { fest } = g;
  if (!fest || fest.day !== g.day || fest.stars !== undefined || holidayOn(g.day)) return g;
  const h = familyHolidayOn(g.day, g.ownHolidays);
  if (!h) return { ...g, fest: undefined };
  return h.id === fest.id ? { ...g, fest: { ...fest, name: h.name, icon: h.icon, traditions: h.traditions } } : { ...g, fest: undefined };
}

// --- Doing it together -----------------------------------------------------------------------------------------

/** At home, awake and free to be called */
const callable = (s: SimCharacter) =>
  !s.isVisitor && walks(s) && !awayPlace(s) && s.currentAction?.animation !== 'sleep' && !/^(work_shift|school_day|outing|daycare)$/.test(s.currentAction?.hobbyKind ?? '') && !s.actionQueue?.some((a) => /^(work_shift|school_day|outing)$/.test(a.hobbyKind ?? ''));

const NO_THING: Partial<Record<TraditionId, string>> = {
  movie: 'Потрібен телевізор',
  games: 'Потрібен стіл або шахи',
  music: 'Потрібна колонка чи інструмент',
  fire: 'Потрібен камін або вогнище',
  garden: 'Потрібна рослина',
  swim: 'Потрібен басейн',
};

interface Choice {
  f: PlacedFurniture;
  it: FurnitureInteraction;
}
function choices(g: GameState, start: RegExp): Choice[] {
  return g.house.furniture.flatMap((f) => {
    const it = CATALOG_MAP[f.catalogId]?.interactions.find((i) => start.test(i.id) && offeredNow(f.catalogId, i.id, g.day));
    return it && !f.broken ? [{ f, it }] : [];
  });
}

const gifted = (g: GameState) => g.sims.filter((s) => callable(s) && s.id !== g.selectedSimId);
const mealOn = (g: GameState) => g.house.furniture.find((f) => isEdible(f.servedMeal) && freePlates(f, g.sims) > 0);

/** Why this cannot be started right now, or null */
export function traditionLock(g: GameState, id: TraditionId): string | null {
  const { fest } = g;
  const t = TRADITION_MAP[id];
  if (!fest || t.hint) return t.hint ?? 'Не сьогодні';
  if (g.visitingFriendId || g.venue) return 'Удома, коли повернетеся';
  if (g.timeOfDay < 6) return 'Уранці';
  if (g.sims.some((s) => [s.currentAction, ...(s.actionQueue ?? [])].some((a) => a?.id.startsWith(`fest_${id}`)))) return 'Уже почали';
  const me = g.sims.find((s) => s.id === g.selectedSimId);
  if (id === 'decor' || id === 'gifts') {
    if (!me || !callable(me)) return me && !awayPlace(me) && me.currentAction?.animation === 'sleep' ? `${first(me)}: спить` : 'Оберіть того, хто вдома';
    if (id === 'decor') return null;
    if (!gifted(g).length) return 'Удома нікого більше немає';
    return g.money < GIFT_PRICE ? `Потрібно §${GIFT_PRICE}` : null;
  }
  if (!g.sims.some(callable)) return 'Усі зайняті';
  if (id === 'dinner') return mealOn(g) ? null : 'Спершу поставте страву на стіл';
  if (id === 'swim' && seasonOf(g.day) !== 'summer') return 'Влітку, коли тепло';
  return choices(g, t.start!).length ? null : NO_THING[id]!;
}

/** Calls the family together, or starts what one of them does */
export function startTradition(g: GameState, id: TraditionId): GameState {
  if (traditionLock(g, id)) return g;
  const { house } = g;
  let { sims } = g;
  const put = (id: string, acts: SimAction[]) => (sims = sims.map((s) => (s.id === id ? enqueueSimActions(s, acts, house, sims) : s)));
  const me = sims.find((s) => s.id === g.selectedSimId)!;
  const base = { elapsedSec: 0, needEffects: { fun: 14, social: 8 } };

  if (id === 'decor') {
    put(me.id, decorating(house, me).map((at, i, all) => ({ ...base, id: `fest_decor${i === all.length - 1 ? '' : '_part'}_${Date.now()}_${i}`, label: 'Розвішує гірлянди', targetX: at.x, targetZ: at.z, lookAt: at.look, durationSec: 10, animation: 'garden' as const })));
    return { ...g, sims };
  }
  if (id === 'gifts') {
    const to = gifted(g).slice(0, Math.min(3, Math.floor(g.money / GIFT_PRICE)));
    put(
      me.id,
      to.map((o, i) => ({
        ...base,
        id: `fest_gifts_${Date.now()}_${i}`,
        label: `Дарує подарунок (${first(o)})`,
        targetSimId: o.id,
        targetX: o.x + 0.8,
        targetZ: o.z,
        durationSec: 6,
        animation: 'hug',
        socialPayload: { targetSimId: o.id, defId: 'fest_gift', friendshipDelta: 10, romanceDelta: 0, tone: 'friendly', triggersEmotion: 'excited' },
      }))
    );
    return { ...g, sims, money: g.money - to.length * GIFT_PRICE };
  }
  if (id === 'dinner') {
    const table = mealOn(g)!;
    const who = sims.filter((s) => callable(s) && !g.fest!.who.dinner?.includes(s.id)).slice(0, freePlates(table, sims));
    for (const s of who) put(s.id, [eatServedAction(house, table, s)]);
    return { ...g, sims };
  }
  const t = TRADITION_MAP[id];
  const things = choices(g, t.start!);
  const taken = new Set<string>();
  const alone = !t.people;
  for (const s of alone ? [me].filter(callable) : sims.filter(callable)) {
    const cells = reachableFrom(house, s.x, s.z);
    const mine = things
      .filter(
        ({ f, it }) =>
          (SHARED_SEATS.test(f.catalogId) || (!taken.has(f.instanceId) && !sims.some((o) => o.id !== s.id && o.currentAction?.furnitureId === f.instanceId))) &&
          fitsAge(f.catalogId, getSimAgeGroup(s)) &&
          ageAllows(s, f.catalogId, it.id) &&
          reachesFurniture(house, f, cells)
      )
      // Something for everybody first, then what is near
      .sort((a, b) => Number(SHARED_SEATS.test(b.f.catalogId)) - Number(SHARED_SEATS.test(a.f.catalogId)) || Math.hypot(a.f.gridX - s.x, a.f.gridZ - s.z) - Math.hypot(b.f.gridX - s.x, b.f.gridZ - s.z));
    if (!mine.length) continue;
    const { f, it } = mine[0];
    taken.add(f.instanceId);
    const seat = findBestSeatFor(house, f, sims, s.id);
    const at = seat ?? f;
    const spot = findWalkableInteractionSpot(house, at, s.x, s.z);
    put(s.id, [
      {
        id: `${it.id}_${Date.now()}_${taken.size}`,
        label: it.label,
        furnitureId: at.instanceId,
        lookAtFurnitureId: seat ? f.instanceId : undefined,
        targetX: spot.x,
        targetZ: spot.z,
        durationSec: it.durationSec,
        elapsedSec: 0,
        needEffects: it.needEffects,
        skillGain: it.skillGain,
        statKey: it.statKey,
        animation: seat ? 'sit' : it.animation,
      },
    ]);
  }
  return { ...g, sims };
}

/** Up to three places along the inner walls where garlands are hung */
function decorating(house: HouseLayout, s: SimCharacter): Array<{ x: number; z: number; look: { x: number; z: number } }> {
  const cells = reachableFrom(house, s.x, s.z);
  const spots = house.walls.flatMap((w) => {
    const h = w.orientation === 'h';
    const look = { x: w.x + (h ? 0.5 : 0), z: w.z + (h ? 0 : 0.5) };
    return [-0.5, 0.5].flatMap((d) => {
      const at = { x: look.x + (h ? 0 : d), z: look.z + (h ? d : 0) };
      const key = `${Math.floor(at.x)},${Math.floor(at.z)}`;
      return cells.has(key) && house.floorTiles[key] ? [{ ...at, look }] : [];
    });
  });
  const out: typeof spots = [];
  for (let i = 0; i < 3 && spots.length; i++) {
    const p = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    if (!out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.5)) out.push(p);
  }
  return out.length ? out : [{ x: s.x, z: s.z, look: { x: s.x, z: s.z - 1 } }];
}

// --- Minute by minute --------------------------------------------------------------------------------------------

/** A day off nobody pays for: work and school do without them */
const freeToday = (s: SimCharacter, day: number): SimCharacter => {
  let out = isPupil(s) ? { ...s, sickDay: day } : s;
  if (hasActiveJob(s, true)) {
    const booked = (s.careerDaysOff ?? []).find((d) => d.day === day);
    out = { ...out, careerDayOffDay: day, careerDaysOff: s.careerDaysOff?.filter((d) => d !== booked) };
    if (booked?.paid) out = { ...out, careerVacationDays: vacationLeft(s) + 1 };
  }
  return out;
};

/** Begins the holiday of this day, if there is one */
function openDay(g: GameState): GameState {
  const h = familyHolidayOn(g.day, g.ownHolidays);
  if (!h || g.timeOfDay >= CLOSE_H) return g.fest ? { ...g, fest: undefined } : g;
  const next = { ...g, fest: { day: g.day, id: h.id, name: h.name, icon: h.icon, traditions: h.traditions, done: {}, who: {} } };
  // The town's days off are in everybody's calendar already
  return !holidayOn(g.day) && h.dayOff ? everyone(next, (s) => freeToday(s, g.day)) : next;
}

export function holidaysStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  if (state === prev || dt <= 0) return res;
  const events: SimulationStepResult['events'] = [];
  const now = nowOf(state);
  let { fest } = state;
  if (fest?.day !== state.day) state = openDay(state);
  fest = state.fest;
  if (fest && !fest.greeted && fest.stars === undefined && state.timeOfDay >= 7) {
    // The town greets its own holidays (outings.ts)
    if (!holidayOn(state.day)) state = greet(state, events, now);
    state = { ...state, fest: { ...fest, greeted: true } };
  }

  fest = state.fest;
  if (fest && fest.stars === undefined) {
    const before = new Map(familyOf(prev).map((s) => [s.id, s]));
    const done = { ...fest.done };
    const who = { ...fest.who };
    let { decor } = fest;
    const old = JSON.stringify([done, who]);
    const add = (id: TraditionId, s: SimCharacter) => {
      if (!fest!.traditions.includes(id)) return;
      if (TRADITION_MAP[id].people) {
        if (!who[id]?.includes(s.id)) who[id] = [...(who[id] ?? []), s.id];
      } else done[id] = (done[id] ?? 0) + 1;
    };
    for (const s of familyOf(state)) {
      const a = finishedAction(before.get(s.id), s, dt);
      if (!a) continue;
      if (a.id.startsWith('fest_decor_') && !a.id.startsWith('fest_decor_part')) {
        add('decor', s);
        decor = true;
      }
      if (a.id.startsWith('fest_gifts_')) add('gifts', s);
      if (a.hobbyKind === 'eat_meal') add('dinner', s);
      if (a.outing) add('trip', s);
      if (a.socialPayload && a.socialPayload.friendshipDelta > 0 && !a.id.startsWith('fest_')) add('talk', s);
      for (const id of fest.traditions) if (TRADITION_MAP[id].does?.test(a.id.replace(/_\d{6,}.*$/, ''))) add(id, s);
    }
    for (let i = prev.stats.mealsCooked; i < state.stats.mealsCooked; i++) add('bake', state.sims[0]);
    if ((state.venue || state.visitingFriendId) && !(done.trip ?? 0)) add('trip', state.sims[0]);
    if (decor !== fest.decor || JSON.stringify([done, who]) !== old) {
      const people = festPeople(state);
      const was = fest;
      fest = { ...fest, done, who, decor };
      state = { ...state, fest };
      for (const id of fest.traditions) {
        const need = festNeed(TRADITION_MAP[id], people);
        if (festCount(was, id) < need && festCount(fest, id) >= need) events.push({ title: `${TRADITION_MAP[id].icon} ${TRADITION_MAP[id].label}: виконано`, subtitle: `${fest.icon} ${fest.name}`, kind: 'success' });
      }
    }
    if (state.timeOfDay >= CLOSE_H) state = finish(state, events, now);
  }
  return state === res.state ? res : { ...res, state, events: [...res.events, ...events] };
}

function greet(g: GameState, events: SimulationStepResult['events'], now: number): GameState {
  const fest = g.fest!;
  events.push({ title: `${fest.icon} ${fest.name}!`, subtitle: `Традиції: ${fest.traditions.map((id) => TRADITION_MAP[id].label.toLowerCase()).join(', ')}`, kind: 'reward' });
  return everyone(g, (s) => withMood(s, 'happy', fest.name, now, 14));
}

function finish(g: GameState, events: SimulationStepResult['events'], now: number): GameState {
  const fest = g.fest!;
  const grade = festGrade(g);
  const next: GameState = { ...g, fest: { ...fest, stars: grade.stars, decor: fest.decor }, festStars: { ...g.festStars, [fest.id]: grade.stars } };
  if (!grade.stars) return next;
  const family = familyOf(g);
  let { relationships } = g;
  family.forEach((a, i) =>
    family.slice(i + 1).forEach((b) => {
      const old = getRelationship(relationships, a.id, b.id);
      relationships = [...relationships.filter((r) => r.pairKey !== old.pairKey), { ...old, friendship: Math.min(100, old.friendship + grade.friendship) }];
    })
  );
  events.push({
    title: `${fest.icon} ${grade.title} ${'★'.repeat(grade.stars)}${'☆'.repeat(3 - grade.stars)}`,
    subtitle: `${fest.name} · дружба в родині +${grade.friendship} · +${grade.points} ★ кожному`,
    kind: grade.stars >= 2 ? 'reward' : 'info',
  });
  return everyone({ ...next, relationships }, (s) =>
    walks(s)
      ? {
          ...withMood(s, 'happy', grade.title, now, 6 + grade.stars * 4),
          lifePoints: (s.lifePoints ?? 0) + grade.points,
          memories: grade.stars >= 2 ? appendMemory(s.memories, g.day, `${fest.name}: ${grade.title.toLowerCase()}`, 'happy') : s.memories,
        }
      : s
  );
}
