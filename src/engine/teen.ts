/**
 * Teenagers: evenings out with friends, a time to be home, clubs, moods, what they ask for at home,
 * trust between them and their parents, and the way from school into a profession.
 */
import type { ChanceCard, ChanceOption, ChanceOutcome } from '../data/wishes';
import {
  CLUB_DAYS,
  CLUB_HOUR,
  CLUB_PRIZE,
  CLUB_STEPS,
  HAIR_DYES,
  SWINGS,
  TEEN_CLUBS,
  TEEN_TRIPS,
  USUAL_CURFEW,
  type TeenAskId,
  type TeenClub,
  type TeenTripId,
} from '../data/teen';
import type { GameState, SimAction, SimCharacter, TeenLife } from '../types/game';
import { isLeavingOrAway } from './childcare';
import { finishedAction, leavesWithin, withMood } from './dailyLife';
import { enqueueSimActions, getRelationship, syncFriend, type SimulationStepResult } from './gameLogic';
import { isActionRunning } from './gameTime';
import { getSimAgeGroup, getStageDurationDays } from './lifecycle';
import { LOT_GATE_CELL } from './lot';
import { visitorIdOf } from './contacts';
import { newFriend } from './venue';
import { getWeekday } from './weekdays';

const first = (s: { name: string }) => s.name.split(' ')[0];
const oneOf = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const asleep = (s: SimCharacter) => isActionRunning(s.currentAction) && s.currentAction.animation === 'sleep';

export const isTeen = (s: SimCharacter): boolean => !s.isVisitor && getSimAgeGroup(s) === 'teen';
const isGrown = (s: SimCharacter) => !s.isVisitor && ['young_adult', 'adult', 'elder'].includes(getSimAgeGroup(s));

/** Who has a say: the parents, or any grown-up of the family when they are not there */
export function guardiansOf(sims: SimCharacter[], teen: SimCharacter): SimCharacter[] {
  const grown = sims.filter((s) => isGrown(s) && s.id !== teen.id);
  const parents = grown.filter((s) => teen.parentIds?.includes(s.id));
  return parents.length ? parents : grown;
}

/** 0..100: how much the family relies on the teenager's word */
export function trustIn(state: Pick<GameState, 'sims' | 'relationships'>, teen: SimCharacter): number {
  const all = guardiansOf(state.sims, teen);
  if (!all.length) return 100;
  return Math.round(all.reduce((n, p) => n + (getRelationship(state.relationships, teen.id, p.id).trust ?? 50), 0) / all.length);
}

export const curfewOf = (s: SimCharacter): number => s.teen?.curfew ?? USUAL_CURFEW;
export const isGrounded = (s: SimCharacter, now: number): boolean => (s.teen?.groundedUntil ?? 0) > now;
/** Day-time by which the teenager has to be back tonight */
export function homeBy(state: GameState, s: SimCharacter): number {
  if (!guardiansOf(state.sims, s).length) return (state.day + 1) * 24 + 1;
  return Math.max(state.day * 24 + curfewOf(s), s.teen?.lateUntil ?? 0);
}

const pad = (n: number) => String(n).padStart(2, '0');
export const clockText = (h: number): string => `${pad(Math.floor(h % 24))}:${pad(Math.floor((h % 1) * 60))}`;

// --- Going out ---------------------------------------------------------------------------------------------

const WAY_H = 0.25;

/** Why the teenager cannot go there now, or null. `sneaky`: without asking anybody */
export function tripLock(state: GameState, s: SimCharacter, id: TeenTripId, sneaky = false): string | null {
  const trip = TEEN_TRIPS[id];
  const h = state.timeOfDay;
  if (!isTeen(s)) return 'Лише підлітки';
  if (isLeavingOrAway(s)) return 'Не вдома';
  if (s.ill) return 'Хворіє';
  if (s.needs.energy < 14 + trip.minutes * 0.12) return 'Хоче спати';
  if (state.money < trip.price) return 'Бракує грошей';
  if (leavesWithin(s, state.day, h, trip.minutes / 60 + WAY_H + 0.5)) return 'Скоро до школи';
  if (sneaky) return h >= 20 && h < 23.5 ? null : 'Лише пізно ввечері';
  if (h < trip.from || h >= trip.to) return `З ${clockText(trip.from)} до ${clockText(trip.to)}`;
  if (id === 'club' || id === 'prom') return null;
  if (isGrounded(s, nowOf(state))) return 'Домашній арешт';
  return nowOf(state) + trip.minutes / 60 + WAY_H > homeBy(state, s) ? `О ${clockText(homeBy(state, s))} бути вдома` : null;
}

/** A friend of the same age who comes along */
function matesOf(state: GameState, s: SimCharacter) {
  return state.friends.filter(
    (f) =>
      f.appearance.ageGroup === 'teen' &&
      !state.sims.some((x) => x.visitorFriendId === f.id) &&
      getRelationship(state.relationships, s.id, visitorIdOf(f.id)).friendship >= 0
  );
}

export function startTrip(state: GameState, simId: string, id: TeenTripId, sneaky = false): GameState {
  const sim = state.sims.find((s) => s.id === simId);
  if (!sim) return state;
  const trip = TEEN_TRIPS[id];
  const mates = matesOf(state, sim);
  const friendId = mates.length ? oneOf(mates).id : undefined;
  const club = id === 'club' ? clubOf(sim) : undefined;
  const skill = club?.skill ?? trip.skill;
  const action: SimAction = {
    id: `teen_${id}_${Date.now()}`,
    label: club ? `Гурток: ${club.label}` : sneaky ? 'Тікає через хвіртку' : trip.label,
    targetX: LOT_GATE_CELL.x + 0.5,
    targetZ: LOT_GATE_CELL.z + 0.5,
    durationSec: trip.minutes,
    elapsedSec: 0,
    needEffects: trip.needs,
    animation: 'idle',
    hobbyKind: 'outing',
    skillGain: skill ? { skill, xp: 1 } : undefined,
    teenTrip: { id, sneaky: sneaky || undefined, friendId },
  };
  const free = { ...sim, currentAction: null, actionQueue: [], path: [], targetX: sim.x, targetZ: sim.z, carryingProp: null };
  return { ...state, sims: state.sims.map((s) => (s.id === simId ? enqueueSimActions(free, [action], state.house, state.sims) : s)) };
}

// --- Clubs -------------------------------------------------------------------------------------------------

export const clubOf = (s: SimCharacter): TeenClub | undefined => TEEN_CLUBS.find((c) => c.id === s.teen?.club?.id);
export const clubRank = (visits: number): 0 | 1 | 2 => (visits >= CLUB_STEPS[1] ? 2 : visits >= CLUB_STEPS[0] ? 1 : 0);
export const isClubDay = (day: number): boolean => CLUB_DAYS.includes(getWeekday(day));

// --- What they ask for -------------------------------------------------------------------------------------

const sure = (label: string, good: ChanceOutcome): ChanceOption => ({ label, chance: 1, good, bad: good });

function askCard(state: GameState, s: SimCharacter): ChanceCard | null {
  const ask = state.teenAsk;
  if (!ask) return null;
  const name = first(s);
  const base = { id: `teen_${ask.id}_${s.id}_${ask.at}` };
  switch (ask.id) {
    case 'party':
      return {
        ...base,
        title: 'Можна на вечірку?',
        text: `${name}: «Сьогодні збираються всі! Відпустіть, будь ласка, до півночі».`,
        options: [
          sure('Іди, але до півночі вдома', { text: `${name} вже взуває кросівки.`, mood: { id: 'excited', label: 'Відпустили на вечірку' } }),
          sure('Ні, сьогодні вдома', { text: `Двері кімнати зачинилися голосніше, ніж треба.`, mood: { id: 'angry', label: 'Не пустили на вечірку' } }),
        ],
      };
    case 'money':
      return {
        ...base,
        title: 'Кишенькові',
        text: `${name}: «Мені дуже треба нові навушники. Дасте §45?»`,
        options: [
          sure('Дати §45', { text: `${name} обіймає вас. Навушники вже на вухах.`, money: -45, mood: { id: 'happy', label: 'Нові навушники' } }),
          sure('Спробуй заробити', { text: `${name} зітхає, але думає про підробіток.`, mood: { id: 'bored', label: 'Без кишенькових' } }),
        ],
      };
    case 'curfew':
      return {
        ...base,
        title: 'Я вже не дитина',
        text: `${name}: «Усі гуляють довше! Можна й мені бути вдома о ${curfewOf(s) + 1}:00?»`,
        options: [
          sure(`Добре, о ${curfewOf(s) + 1}:00`, { text: `${name} обіцяє не запізнюватися.`, mood: { id: 'confident', label: 'Мені довіряють' } }),
          sure('Рано ще', { text: `${name} закочує очі до стелі.`, mood: { id: 'angry', label: 'Тримають за малечу' } }),
        ],
      };
    case 'hair': {
      const dye = HAIR_DYES[ask.arg ?? 0];
      return {
        ...base,
        title: 'Новий образ',
        text: `${name}: «Хочу пофарбувати волосся! Колір — ${dye.label}. Можна?»`,
        options: [
          sure('Чому б і ні', { text: `Ванна кімната трохи забризкана, зате ${name} сяє.`, mood: { id: 'confident', label: 'Новий образ' } }),
          sure('Лиши свій колір', { text: `${name} мовчки накидає каптур.`, mood: { id: 'sad', label: 'Не дозволили змінитися' } }),
        ],
      };
    }
    case 'talk':
      return {
        ...base,
        title: 'Важкий день',
        text: `${name} сидить мовчки: у класі посварилися, і тепер ніхто не розмовляє.`,
        options: [
          sure('Вислухати', { text: `Довга розмова за чаєм. Стало легше.`, mood: { id: 'happy', label: 'Мене почули' } }),
          sure('Дати пораду', { text: `«Напиши першим словом “вибач”». ${name} записує.`, mood: { id: 'confident', label: 'Знаю, що робити' } }),
        ],
      };
    case 'prom':
      return {
        ...base,
        title: 'Випускний бал',
        text: `${name}: останній день у старшій школі. Увечері весь клас зустрічається в залі зі свічками й музикою.`,
        options: [
          sure('На бал!', { text: `Святковий одяг, фото біля хвіртки — і вперед.`, mood: { id: 'excited', label: 'Випускний бал' } }),
          sure('Відсвяткувати вдома', { text: `Тихий вечір із родиною теж запам’ятається.`, mood: { id: 'happy', label: 'Вечір із родиною' } }),
        ],
      };
  }
}

/** The question that waits for an answer from the player */
export function pendingAsk(state: GameState): { card: ChanceCard; sim: SimCharacter } | null {
  const sim = state.teenAsk && state.sims.find((s) => s.id === state.teenAsk!.simId);
  const card = sim && isTeen(sim) && !isLeavingOrAway(sim) ? askCard(state, sim) : null;
  return sim && card ? { sim, card } : null;
}

const life = (s: SimCharacter, patch: Partial<TeenLife>): SimCharacter => ({ ...s, teen: { ...s.teen, ...patch } });

/** Moves friendship and trust between the teenager and everybody who has a say */
function family(state: GameState, teen: SimCharacter, friendship: number, trust: number): GameState {
  let relationships = state.relationships;
  for (const p of guardiansOf(state.sims, teen)) {
    const rel = getRelationship(relationships, teen.id, p.id);
    const next = {
      ...rel,
      friendship: limit(rel.friendship + friendship, -100, 100),
      trust: limit((rel.trust ?? 50) + trust, 0, 100),
      updatedAt: Date.now(),
    };
    relationships = [...relationships.filter((r) => r.pairKey !== rel.pairKey), next];
  }
  return { ...state, relationships };
}

export function decideAsk(state: GameState, option: 0 | 1): { state: GameState; outcome: ChanceOutcome | null } {
  const p = pendingAsk(state);
  const ask = state.teenAsk;
  let next: GameState = { ...state, teenAsk: undefined };
  if (!p || !ask) return { state: next, outcome: null };
  const outcome = p.card.options[option].good;
  const yes = option === 0;
  const now = nowOf(state);
  const change = (f: (s: SimCharacter) => SimCharacter) => {
    next = { ...next, sims: next.sims.map((s) => (s.id === p.sim.id ? f(s) : s)) };
  };
  next = { ...next, money: Math.max(0, next.money + (outcome.money ?? 0)) };
  if (outcome.mood) change((s) => withMood(s, outcome.mood!.id, outcome.mood!.label, now, 6));
  const [fYes, tYes, fNo, tNo] = { party: [4, 4, -4, -2], money: [3, 1, -1, 0], curfew: [4, 5, -3, -2], hair: [4, 3, -4, -3], talk: [6, 6, 3, 5], prom: [2, 2, 4, 2] }[ask.id];
  next = family(next, p.sim, yes ? fYes : fNo, yes ? tYes : tNo);
  if (yes && ask.id === 'curfew') change((s) => life(s, { curfew: Math.min(23, curfewOf(s) + 1) }));
  if (yes && ask.id === 'hair')
    change((s) => ({ ...s, naturalHairColor: s.naturalHairColor ?? s.appearance.hairColor, appearance: { ...s.appearance, hairColor: HAIR_DYES[ask.arg ?? 0].color } }));
  if (ask.id === 'party') {
    if (yes) {
      change((s) => life(s, { lateUntil: (state.day + 1) * 24 }));
      next = startTrip(next, p.sim.id, 'party');
    } else change((s) => life(s, { deniedDay: state.day }));
  }
  if (yes && ask.id === 'prom') next = startTrip(next, p.sim.id, 'prom');
  return { state: next, outcome };
}

/** Which question comes up today */
function pickAsk(state: GameState, s: SimCharacter): { id: TeenAskId; arg?: number } {
  const low = (s.moodlets ?? []).some((m) => ['sad', 'lonely', 'stressed'].includes(m.emotion) && m.expiresAtDayTime > nowOf(state));
  const list: TeenAskId[] = ['talk'];
  if (state.timeOfDay < 20 && s.needs.energy > 40) list.push('party', 'party');
  if (low) list.push('talk', 'talk');
  if (state.money >= 145) list.push('money');
  if (curfewOf(s) < 23) list.push('curfew');
  if (!HAIR_DYES.some((d) => d.color === s.appearance.hairColor)) list.push('hair');
  const fresh = list.filter((x) => x !== s.teen?.lastAsk);
  const id = oneOf(fresh.length ? fresh : list);
  return { id, arg: id === 'hair' ? Math.floor(Math.random() * HAIR_DYES.length) : undefined };
}

// --- Talks at home ----------------------------------------------------------------------------------------

/** What a parent can do, and what the teenager can ask for: the effects come when the talk is over */
export const TEEN_TALKS = {
  teen_praise: { label: 'Похвалити', icon: '👏', tone: 'friendly', friendship: 10, trust: 5, animation: 'talk' },
  teen_heart: { label: 'Поговорити по душах', icon: '💛', tone: 'friendly', friendship: 14, trust: 8, animation: 'hug' },
  teen_scold: { label: 'Насварити', icon: '☝️', tone: 'conflict', friendship: -8, trust: -5, animation: 'argue' },
  teen_ground: { label: 'Домашній арешт', icon: '🔒', tone: 'conflict', friendship: -9, trust: -6, animation: 'argue' },
  teen_ask_late: { label: 'Відпроситися на вечір', icon: '🌙', tone: 'friendly', friendship: 3, trust: 1, animation: 'talk' },
} as const;
export type TeenTalkId = keyof typeof TEEN_TALKS;

/** Chance of a yes to staying out late */
export function lateChance(state: GameState, teen: SimCharacter): number {
  const grade = teen.school?.grade;
  return limit(0.15 + trustIn(state, teen) / 130 + (grade === 'A' || grade === 'B' ? 0.15 : grade === 'D' || grade === 'F' ? -0.2 : 0), 0.05, 0.95);
}

export const setCurfew = (state: GameState, simId: string, curfew: number): GameState => ({
  ...state,
  sims: state.sims.map((s) => (s.id === simId ? life(s, { curfew }) : s)),
});
export const unground = (state: GameState, simId: string): GameState => {
  const teen = state.sims.find((s) => s.id === simId);
  if (!teen) return state;
  const next = family(state, teen, 3, 3);
  return { ...next, sims: next.sims.map((s) => (s.id === simId ? life(s, { groundedUntil: undefined }) : s)) };
};
/** Until eight in the evening of the next day */
const groundedTill = (day: number) => (day + 1) * 24 + 20;

// --- Minute by minute -------------------------------------------------------------------------------------

/** The same number for a Sim all day long, 0..1 */
function dice(id: string, day: number, salt: number): number {
  let h = 2166136261 ^ (day * 7919) ^ (salt * 104729);
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export function teenStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  if (prev.venue || prev.visitingFriendId) return res;
  if (state.teenAsk && !pendingAsk(state)) state = { ...state, teenAsk: undefined };
  const { events, feedbacks } = res;
  const now = nowOf(state);
  const day = state.day;
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const crossed = (h: number) => prev.day === day && prev.timeOfDay < h && state.timeOfDay >= h;
  const change = (id: string, f: (s: SimCharacter) => SimCharacter) => {
    state = { ...state, sims: state.sims.map((s) => (s.id === id ? f(s) : s)) };
  };
  const say = (s: SimCharacter, text: string) =>
    feedbacks.push({
      id: `teen_${s.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      worldX: s.x,
      worldY: 2.15,
      worldZ: s.z,
      text,
      color: '#c4b5fd',
      createdAt: performance.now(),
    });

  for (const sim of res.state.sims) {
    if (sim.isVisitor) continue;
    const old = before.get(sim.id);
    const act = sim.currentAction;
    if (act?.teenTrip && isActionRunning(act) && !(old?.currentAction?.id === act.id && isActionRunning(old.currentAction)))
      state = { ...state, money: Math.max(0, state.money - TEEN_TRIPS[act.teenTrip.id].price) };

    const done = finishedAction(old, sim, dt);
    if (done?.teenTrip) comeHome(sim, done.teenTrip);
    const talk = done?.socialPayload;
    if (talk?.defId && talk.defId in TEEN_TALKS) talked(sim, talk.targetSimId, talk.defId as TeenTalkId);
    if (isTeen(sim)) live(sim);
  }
  return state === res.state ? res : { ...res, state };

  function comeHome(sim: SimCharacter, went: NonNullable<SimAction['teenTrip']>) {
    const trip = TEEN_TRIPS[went.id];
    const name = first(sim);
    const story = oneOf(trip.stories);
    let friend = state.friends.find((f) => f.id === went.friendId);
    let met = false;
    // Company brings new people
    if (Math.random() < (friend ? 0.12 : 0.55)) {
      const found = newFriend(state, 'teen', 'Знайомство на прогулянці');
      if (found) {
        state = found.state;
        friend = found.friend;
        met = true;
      }
    }
    if (friend) {
      const rel = getRelationship(state.relationships, sim.id, visitorIdOf(friend.id));
      const nextRel = { ...rel, friendship: limit(met ? 18 : rel.friendship + trip.bond, -100, 100), updatedAt: Date.now() };
      const relationships = [...state.relationships.filter((r) => r.pairKey !== rel.pairKey), nextRel];
      state = { ...state, relationships, friends: syncFriend(state.friends, friend.id, relationships) };
    }
    const company = met ? `нове знайомство: ${friend!.name}` : friend ? `разом: ${first(friend)}` : '';

    if (went.id === 'club') return clubDone(sim, company);

    if (story.mood && !went.sneaky) change(sim.id, (s) => withMood(s, story.mood!, trip.label, now, 5));
    if (went.id === 'prom')
      change(sim.id, (s) => ({
        ...withMood(s, 'excited', 'Випускний бал', now, 24),
        memories: [{ id: `mem_prom_${now}`, day, text: 'Випускний бал із класом', emotion: 'excited' as const }, ...(s.memories ?? [])].slice(0, 20),
      }));

    if (!went.sneaky) {
      events.push({
        title: `${trip.icon} ${name}: ${trip.label.toLowerCase()}`,
        subtitle: company ? `${story.text} · ${company}` : story.text,
        kind: met || went.id === 'prom' ? 'reward' : 'success',
      });
      return;
    }
    // Back through the window: was anybody up?
    const home = guardiansOf(state.sims, sim).filter((p) => !isLeavingOrAway(p));
    const chance = !home.length ? 0 : home.some((p) => !asleep(p)) ? 0.75 : 0.25;
    if (Math.random() < chance) {
      state = family(state, sim, -5, -12);
      change(sim.id, (s) => withMood(life(s, { groundedUntil: groundedTill(day) }), 'stressed', 'Спіймали на гарячому', now, 10));
      for (const p of home) change(p.id, (s) => withMood(s, 'angry', 'Втеча з дому', now, 6));
      events.push({ title: `🔦 ${name}: втечу помітили!`, subtitle: `Домашній арешт до ${clockText(20)} завтра · довіра −12`, kind: 'warning' });
    } else {
      change(sim.id, (s) => withMood(s, 'excited', 'Ніхто не помітив', now, 8));
      events.push({ title: `🤫 ${name}: нишком удома`, subtitle: company ? `Ніхто не помітив · ${company}` : 'Ніхто не помітив', kind: 'info' });
    }
  }

  function clubDone(sim: SimCharacter, company: string) {
    const club = clubOf(sim);
    if (!club) return;
    const was = sim.teen!.club!.visits;
    const visits = was + 1;
    const rank = clubRank(visits);
    const up = rank > clubRank(was);
    change(sim.id, (s) => life(s, { club: { id: club.id, visits } }));
    if (up) {
      change(sim.id, (s) => withMood(s, 'confident', club.ranks[rank], now, 24));
      if (rank === 2) state = { ...state, money: state.money + CLUB_PRIZE, stats: { ...state.stats, moneyEarned: state.stats.moneyEarned + CLUB_PRIZE } };
      state = family(state, sim, 3, 4);
    }
    events.push({
      title: `${club.icon} ${first(sim)}: ${up ? club.ranks[rank] : club.label}`,
      subtitle: up && rank === 2 ? `${club.final} · +§${CLUB_PRIZE}` : up ? 'Новий щабель у гуртку' : company || 'Гарне заняття',
      kind: up ? 'reward' : 'success',
    });
  }

  function talked(from: SimCharacter, toId: string, id: TeenTalkId) {
    const other = state.sims.find((s) => s.id === toId);
    const teen = isTeen(from) ? from : other;
    if (!other || !teen || !isTeen(teen)) return;
    if (id === 'teen_praise') change(teen.id, (s) => withMood(s, 'confident', 'Мене похвалили', now, 5));
    if (id === 'teen_heart')
      change(teen.id, (s) =>
        withMood({ ...s, moodlets: (s.moodlets ?? []).filter((m) => !['angry', 'sad', 'stressed', 'lonely', 'bored'].includes(m.emotion)) }, 'happy', 'Розмова по душах', now, 6)
      );
    if (id === 'teen_scold') change(teen.id, (s) => withMood(s, 'stressed', 'Насварили', now, 4));
    if (id === 'teen_ground') {
      change(teen.id, (s) => withMood(life(s, { groundedUntil: groundedTill(day), lateUntil: undefined }), 'angry', 'Домашній арешт', now, 8));
      events.push({ title: `🔒 ${first(teen)}: домашній арешт`, subtitle: 'До 20:00 завтра без прогулянок. Школа й гурток лишаються', kind: 'info' });
    }
    if (id === 'teen_ask_late') {
      const yes = Math.random() < lateChance(state, teen);
      change(teen.id, (s) => {
        const next = life(s, { askedDay: day, ...(yes ? { lateUntil: (day + 1) * 24 } : {}) });
        return yes ? withMood(next, 'excited', 'Відпустили гуляти', now, 5) : withMood(next, 'angry', 'Не відпустили', now, 4);
      });
      events.push({
        title: yes ? `🌙 ${first(teen)}: можна до півночі` : `${first(teen)}: сьогодні не можна`,
        subtitle: yes ? 'Дозвіл лише на сьогодні' : 'Що більша довіра й оцінки, то частіше дозволяють',
        kind: yes ? 'success' : 'info',
      });
    }
  }

  function live(sim: SimCharacter) {
    const me = () => state.sims.find((s) => s.id === sim.id)!;
    const id = sim.id;
    const t = sim.teen ?? {};
    const home = !isLeavingOrAway(sim);
    const name = first(sim);

    if (t.groundedUntil && t.groundedUntil <= now) {
      change(id, (s) => life(s, { groundedUntil: undefined }));
      events.push({ title: `🔓 ${name}: арешт скінчився`, kind: 'info' });
    }

    // Moods come out of nowhere, not every day
    if (dice(id, day, 1) < 0.5 && crossed(9 + dice(id, day, 2) * 10) && home && !asleep(sim)) {
      const swing = oneOf(SWINGS);
      change(id, (s) => withMood(s, swing.mood, swing.label, now, 3.5));
      say(sim, swing.say);
    }

    // Off to the club by themselves
    if (clubOf(sim) && isClubDay(day) && crossed(CLUB_HOUR - 0.25) && !asleep(sim) && !tripLock(state, me(), 'club')) {
      state = startTrip(state, id, 'club');
      events.push({ title: `${clubOf(sim)!.icon} ${name} іде на гурток`, subtitle: `${clubOf(sim)!.label} · до 17:00`, kind: 'info' });
    }

    const adults = guardiansOf(state.sims, sim).some((p) => !isLeavingOrAway(p));
    const free = home && !asleep(sim) && !state.teenAsk && !state.chance;
    const left = getStageDurationDays('teen', state.lifespan ?? 'normal', sim) - (sim.ageDays ?? 0);
    const h = state.timeOfDay;
    const lastDay = left <= 1 && state.agingEnabled !== false;
    if (lastDay && free && !t.prom && h >= 17.5 && h < 20) {
      change(id, (s) => life(s, { prom: true }));
      state = { ...state, teenAsk: { simId: id, id: 'prom', at: day } };
      return;
    }
    // A question every other day or so, once somebody is home to answer it
    if (free && adults && !lastDay && h >= 16.5 + dice(id, day, 3) * 1.5 && h < 20.5 && dice(id, day, 4) < 0.65 && day - (t.askDay ?? -9) >= 2 && !isGrounded(sim, now)) {
      const ask = pickAsk(state, me());
      change(id, (s) => life(s, { askDay: day, lastAsk: ask.id }));
      state = { ...state, teenAsk: { simId: id, ...ask, at: day } };
    }

    // Not allowed, little trust: some go all the same
    if (t.deniedDay === day && crossed(21.75) && home && !asleep(sim) && trustIn(state, sim) < 45 && Math.random() < 0.4 && !tripLock(state, me(), 'party', true))
      state = startTrip(state, id, 'party', true);
  }
}
