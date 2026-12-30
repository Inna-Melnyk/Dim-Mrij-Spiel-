/** Neighbours at home: they open the door, keep their birthdays and ask the family over on holidays */
import { AGE_STAGE_META, getSimAgeGroup } from './lifecycle';
import type { FriendProfile, GameState, HouseLayout, SimAction, SimCharacter } from '../types/game';
import { incomingLetter } from './autonomy';
import { neighbourSim, visitorIdOf } from './contacts';
import { leavesWithin, withMood } from './dailyLife';
import { enqueueSimActions, getEnclosedIndoorCells, getRelationship, syncFriend, type SimulationStepResult } from './gameLogic';
import { awayPlace } from './gameTime';
import { LOT_GATE_CELL } from './lot';
import { amuse, setUp } from './party';
import { reachableFrom } from './pathfinding';
import { holidayOn } from './seasons';
import { FRIEND_STAGE } from './social';
import { isUp } from './levels';
import { comeToHouse } from './town';
import { exchangeNumbers, introduce, townieSim, townsfolk } from './venue';

/** An evening at a neighbour's */
export interface Invitation {
  friendId: string;
  day: number;
  kind: 'birthday' | 'holiday';
  icon: string;
  name: string;
  answer?: 'yes' | 'no';
  /** Who has said a few warm words to the host */
  greeted?: string[];
  /** The family was there */
  came?: boolean;
  /** The evening has begun, or is over */
  begun?: boolean;
  over?: boolean;
}

export const FEAST_FROM = 17;
export const FEAST_UNTIL = 21.75;
export const VISIT_HOURS = { from: 8, until: 22 } as const;
const ASK_AT = 9;
const ASK_UNTIL = 16.5;
const GUESTS = 4;
const STAYED_H = 0.6;
const YEAR = 28;

type Events = SimulationStepResult['events'];
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const first = (s: { name: string }) => s.name.split(' ')[0];
const family = (g: Pick<GameState, 'sims'>) => g.sims.filter((s) => !s.isVisitor);
const walks = (s: SimCharacter) => !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
const grown = (f: FriendProfile) => !['child', 'teen'].includes(f.appearance.ageGroup ?? 'adult');
const hashOf = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

// --- Dates --------------------------------------------------------------------------------------------------

/** The day of the year a neighbour was born on; never one of the town's holidays */
export function birthdayOf(friend: Pick<FriendProfile, 'id'>): number {
  let d = (hashOf(friend.id) % YEAR) + 1;
  while (holidayOn(d)) d = (d % YEAR) + 1;
  return d;
}
const dayOfYear = (day: number) => ((day - 1) % YEAR) + 1;

/** Neighbours who are born on this day and whom the family knows well enough to be told */
export const birthdaysOn = (friends: FriendProfile[], day: number) =>
  friends.filter((f) => grown(f) && f.friendship >= FRIEND_STAGE.acquaintance && birthdayOf(f) === dayOfYear(day));

/** Who has people over today; on Lake Day the whole town is at the water anyway */
function hostToday(g: GameState): Invitation | null {
  const [star] = birthdaysOn(g.friends, g.day);
  if (star) return { friendId: star.id, day: g.day, kind: 'birthday', icon: '🎂', name: 'День народження' };
  const holiday = holidayOn(g.day);
  if (!holiday || holiday.id === 'lake') return null;
  const near = g.friends.filter((f) => grown(f) && f.friendship >= FRIEND_STAGE.acquaintance).sort((a, b) => b.friendship - a.friendship);
  const host = near[Math.floor((g.day - 1) / 7) % Math.min(3, near.length)];
  return host ? { friendId: host.id, day: g.day, kind: 'holiday', icon: holiday.icon, name: holiday.name } : null;
}

// --- The evening --------------------------------------------------------------------------------------------

/** Today's invitation, as long as it is not over */
export const invitationNow = (g: GameState): { invite: Invitation; friend: FriendProfile } | null => {
  const { invite } = g;
  const friend = invite && invite.day === g.day && !invite.over ? g.friends.find((f) => f.id === invite.friendId) : undefined;
  return friend ? { invite: invite!, friend } : null;
};
export const feastRuns = (g: Pick<GameState, 'timeOfDay'>) => g.timeOfDay >= FEAST_FROM && g.timeOfDay < FEAST_UNTIL;
/** The family is at a neighbour's party right now */
export const atFeast = (g: GameState): boolean => {
  const now = g.visitingFriendId ? invitationNow(g) : null;
  return Boolean(now && now.friend.id === g.visitingFriendId && feastRuns(g));
};

const dressed = new WeakMap<HouseLayout, Partial<Record<Invitation['kind'], ReturnType<typeof setUp>>>>();
/** The neighbour's home with a buffet, music and balloons; always the same object for the same home */
function feastHome(g: GameState, friend: FriendProfile, kind: Invitation['kind']) {
  const known = dressed.get(friend.house) ?? {};
  dressed.set(friend.house, known);
  return (known[kind] ??= setUp({ ...g, house: friend.house }, kind === 'birthday' ? 'birthday' : 'party', 'feast'));
}
export const visitedHouse = (g: GameState, friend: FriendProfile): HouseLayout =>
  atFeast(g) ? feastHome(g, friend, g.invite!.kind).house : friend.house;

// --- Going there and back -----------------------------------------------------------------------------------

/** Why nobody can go to see them now, or null */
export function visitProblem(g: GameState): string | null {
  if (g.venue) return 'Ви в місті';
  if (g.visitingFriendId) return 'Ви в гостях';
  if (g.party) return 'У вас удома свято';
  if (g.fire) return 'Удома пожежа!';
  if (g.timeOfDay < VISIT_HOURS.from || g.timeOfDay >= VISIT_HOURS.until) return `З ${VISIT_HOURS.from}:00 до ${VISIT_HOURS.until}:00`;
  if (!family(g).some((s) => walks(s) && !awayPlace(s))) return 'Нікого немає вдома';
  return null;
}

/** Indoors, where the host waits for company */
function insideOf(house: HouseLayout, n = 0): { x: number; z: number } {
  const open = reachableFrom(house, LOT_GATE_CELL.x + 0.5, LOT_GATE_CELL.z + 0.5);
  const cells = [...getEnclosedIndoorCells(house)]
    .filter((k) => open.has(k) && !isUp(parseInt(k, 10)))
    .map((k) => k.split(',').map(Number))
    .sort((a, b) => Math.hypot(a[0] - 4, a[1] - 8) - Math.hypot(b[0] - 4, b[1] - 8));
  const at = cells[Math.min(cells.length - 1, 1 + n * 3)];
  return at ? { x: at[0] + 0.5, z: at[1] + 0.5 } : { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z - 3.5 };
}

const company = (sim: SimCharacter, at: { x: number; z: number }, festive: boolean): SimCharacter => ({
  ...sim,
  ...at,
  targetX: at.x,
  targetZ: at.z,
  path: [],
  venueRole: 'company',
  wears: festive ? 'party' : undefined,
});

/** Friends of the host, and somebody nobody knows yet */
function feastGuests(g: GameState, host: FriendProfile): { state: GameState; sims: SimCharacter[] } {
  const folk = townsfolk(g);
  const friends = g.friends.filter((f) => f.id !== host.id && grown(f));
  const turn = (hashOf(host.id) + g.day) % Math.max(1, friends.length);
  const known = [...friends.slice(turn), ...friends.slice(0, turn)].slice(0, GUESTS - 1).map(neighbourSim);
  const strangers = folk.filter((t) => t.appearance.ageGroup !== 'child').map(townieSim).slice(0, GUESTS - known.length);
  return { state: folk === g.townsfolk ? g : { ...g, townsfolk: folk }, sims: [...known, ...strangers] };
}

/** The host, and on a holiday the guests, are there */
function fill(g: GameState): GameState {
  const friend = g.friends.find((f) => f.id === g.visitingFriendId);
  if (!friend) return g;
  const feast = atFeast(g);
  const here = (id: string) => g.sims.some((s) => s.isVisitor && s.visitorFriendId === id);
  const house = visitedHouse(g, friend);
  let next = g;
  if (!here(friend.id)) next = { ...next, sims: [...next.sims, company(neighbourSim(friend), insideOf(house), feast)] };
  if (feast && !g.invite!.came) {
    const come = feastGuests(next, friend);
    const now = nowOf(g);
    next = {
      ...come.state,
      invite: { ...g.invite!, came: true, begun: true },
      sims: [
        ...next.sims.map((s) => (s.isVisitor ? { ...s, wears: 'party' as const } : withMood(s, 'excited', FEAST_MOOD, now, 3))),
        ...come.sims.filter((s) => !here(s.visitorFriendId!)).map((s, i) => ({ ...company(s, insideOf(house, i + 1), true), venueRole: s.visitorFriendId!.startsWith('town_') ? ('patron' as const) : ('company' as const) })),
      ],
    };
  }
  return next === g ? g : introduce(next);
}
/** Also the reason to dress up (wardrobe.ts) */
export const FEAST_MOOD = 'Свято в сусідів';

/** The whole family walks over; whoever was visiting them goes home */
export function visitFriend(g: GameState, friendId: string): GameState {
  const friend = g.friends.find((f) => f.id === friendId);
  if (!friend || visitProblem(g)) return g;
  const next: GameState = {
    ...g,
    visitingFriendId: friendId,
    visitSince: nowOf(g),
    invitedFriendId: null,
    stats: { ...g.stats, visitsMade: g.stats.visitsMade + 1 },
    sims: comeToHouse(family(g), friend.house),
  };
  const out = fill(next);
  // The first visit of a day is worth something in itself
  if (friend.lastVisitDay === g.day) return out;
  const near = closer(out, friendId, 3);
  return { ...near, friends: near.friends.map((f) => (f.id === friendId ? { ...f, lastVisitDay: g.day } : f)) };
}

function closer(g: GameState, friendId: string, by: number, who = family(g).filter(walks)): GameState {
  let { relationships } = g;
  for (const s of who) {
    const rel = getRelationship(relationships, s.id, visitorIdOf(friendId));
    const friendship = Math.max(-100, Math.min(100, rel.friendship + by));
    relationships = [...relationships.filter((r) => r.pairKey !== rel.pairKey), { ...rel, friendship, updatedAt: Date.now() }];
  }
  return { ...g, relationships, friends: syncFriend(g.friends, friendId, relationships) };
}

/** Home again. After an evening together everybody is a little closer. */
export function leaveFriend(g: GameState): GameState {
  if (!g.visitingFriendId || g.venue) return g;
  const stayed = nowOf(g) - (g.visitSince ?? nowOf(g)) >= STAYED_H;
  const party = g.invite?.friendId === g.visitingFriendId && g.invite.day === g.day && g.invite.came;
  let next = g;
  if (stayed && party) {
    const met = g.sims.filter((s) => s.isVisitor && g.friends.some((f) => f.id === s.visitorFriendId)).map((s) => s.visitorFriendId!);
    for (const id of met) next = closer(next, id, id === g.visitingFriendId ? 6 : 2);
    next = { ...next, sims: next.sims.map((s) => (s.isVisitor ? s : withMood(s, 'happy', 'Гарний вечір у сусідів', nowOf(g), 10))) };
  }
  return { ...next, visitingFriendId: null, visitSince: undefined, sims: comeToHouse(family(next), g.house) };
}

// --- Answering ---------------------------------------------------------------------------------------------

export const answerInvitation = (g: GameState, answer: 'yes' | 'no'): GameState => (g.invite ? { ...g, invite: { ...g.invite, answer } } : g);

/** Each of the family can say a few warm words to the host once */
export const greeted = (g: GameState, simId: string) => Boolean(g.invite?.greeted?.includes(simId));
export function greetHost(g: GameState): GameState {
  const me = g.sims.find((s) => s.id === g.selectedSimId);
  const host = g.sims.find((s) => s.visitorFriendId === g.visitingFriendId);
  if (!me || !host || !atFeast(g) || greeted(g, me.id) || !walks(me)) return g;
  const act: SimAction = {
    id: `feast_greet_${Date.now()}`,
    label: `Вітає: ${first(host)}`,
    targetSimId: host.id,
    targetX: host.x + 0.8,
    targetZ: host.z,
    durationSec: 6,
    elapsedSec: 0,
    needEffects: { social: 18, fun: 8 },
    animation: 'hug',
    socialPayload: { targetSimId: host.id, defId: 'feast_greet', friendshipDelta: 8, romanceDelta: 0, tone: 'friendly', triggersEmotion: 'happy' },
  };
  const house = visitedHouse(g, g.friends.find((f) => f.id === g.visitingFriendId)!);
  const free = { ...me, currentAction: null, actionQueue: [], path: [], targetX: me.x, targetZ: me.z };
  return {
    ...g,
    invite: { ...g.invite!, greeted: [...(g.invite!.greeted ?? []), me.id] },
    sims: g.sims.map((s) => (s.id === me.id ? enqueueSimActions(free, [act], house, g.sims) : s)),
  };
}

// --- Minute by minute --------------------------------------------------------------------------------------

function ask(g: GameState, events: Events): GameState {
  const invite = hostToday(g);
  const host = invite && g.friends.find((f) => f.id === invite.friendId);
  if (!host) return g;
  const to = family(g)
    .filter((s) => AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime)
    .map((s) => ({ s, f: getRelationship(g.relationships, s.id, visitorIdOf(host.id)).friendship }))
    .sort((a, b) => b.f - a.f)[0]?.s;
  if (!to) return g;
  const text = invite.kind === 'birthday' ? `Привіт! У мене сьогодні день народження. Приходьте всі о ${FEAST_FROM}:00!` : `${invite.icon} Зі святом! Увечері в мене збираються сусіди. Приходьте о ${FEAST_FROM}:00!`;
  events.push({ title: `${invite.icon} ${first(host)} запрошує вас`, subtitle: `${invite.name} · сьогодні о ${FEAST_FROM}:00`, kind: 'reward' });
  const phone = g.phone ?? { messages: [], pending: [] };
  return { ...g, invite, phone: { ...phone, messages: [...phone.messages, incomingLetter(to.id, visitorIdOf(host.id), text, nowOf(g))].slice(-60) } };
}

function evening(g: GameState, dt: number): GameState {
  const friend = g.friends.find((f) => f.id === g.visitingFriendId)!;
  const { house, floor } = feastHome(g, friend, g.invite!.kind);
  let next = g;
  for (const s of g.sims) {
    if (s.currentAction || s.actionQueue?.length || s.path?.length || !walks(s) || awayPlace(s)) continue;
    if (!s.isVisitor && Math.min(s.needs.energy, s.needs.bladder ?? 80, s.needs.hunger + 15) < 25) continue;
    if (Math.random() >= dt * (s.isVisitor ? 0.09 : s.id === g.selectedSimId ? 0.03 : 0.06)) continue;
    const at = { ...next, house };
    const busy = amuse(at, floor, s);
    if (busy !== s) next = { ...next, sims: next.sims.map((o) => (o.id === s.id ? busy : o)) };
  }
  return next;
}

export function neighboursStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let { state } = res;
  if (state === prev || dt <= 0) return res;
  const events: Events = [];
  if (state.invite?.day !== state.day) {
    if (state.invite) state = { ...state, invite: undefined };
    // Not when the family has people over itself
    const own = state.party || (state.plannedEvent && Math.floor(state.plannedEvent.at / 24) === state.day);
    if (!own && state.timeOfDay >= ASK_AT && state.timeOfDay < ASK_UNTIL) state = ask(state, events);
  }
  const now = invitationNow(state);
  if (now && !now.invite.begun && state.timeOfDay >= FEAST_FROM) {
    state = { ...state, invite: { ...now.invite, begun: true } };
    if (now.invite.answer !== 'no') events.push({ title: `${now.invite.icon} ${first(now.friend)} чекає на вас`, subtitle: 'Сусіди вже збираються', kind: 'info' });
  }

  const visiting = state.visitingFriendId && !state.venue ? state.friends.find((f) => f.id === state.visitingFriendId) : undefined;
  if (visiting) {
    state = fill(state);
    const feast = atFeast(state);
    if (feast) state = evening(state, dt);
    state = exchangeNumbers(state, events);
    const over = !feast && state.invite?.came && state.invite.friendId === visiting.id && !state.invite.over && state.timeOfDay >= FEAST_UNTIL;
    const late = state.timeOfDay >= VISIT_HOURS.until + 0.5 || state.timeOfDay < VISIT_HOURS.from - 1;
    const due = family(state).find((s) => s.pregnancy?.readyForBirth || (!awayPlace(s) && (leavesWithin(s, state.day, state.timeOfDay, 0.6) || (walks(s) && s.needs.energy < 9))));
    if (over || late || due) {
      const why = over ? 'Чудовий вечір, дякуємо за гостину' : late ? 'Вже пізно, господарі лягають спати' : due!.pregnancy?.readyForBirth ? 'Малюк на підході' : due!.needs.energy < 9 ? `${first(due!)}: дуже втомився(лась)` : `${first(due!)}: скоро ${['child', 'teen'].includes(getSimAgeGroup(due!)) ? 'до школи' : 'на роботу'}`;
      events.push({ title: over ? `${state.invite!.icon} Свято закінчилося` : 'Час додому', subtitle: why, kind: over ? 'reward' : 'info' });
      state = leaveFriend(state);
    }
  }
  if (state.invite && !state.invite.over && state.invite.day === state.day && state.timeOfDay >= FEAST_UNTIL) {
    const { invite } = state;
    state = { ...state, invite: { ...invite, over: true } };
    const host = state.friends.find((f) => f.id === invite.friendId);
    if (host && invite.answer === 'yes' && !invite.came) {
      state = closer(state, host.id, -4);
      events.push({ title: `${first(host)}: шкода, що вас не було`, subtitle: 'Ви обіцяли прийти · дружба −4', kind: 'warning' });
    }
  }
  return state === res.state ? res : { ...res, state, events: [...res.events, ...events] };
}
