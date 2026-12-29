/**
 * Growing up step by step: a toddler crawls, then totters, then walks; cries, then says words, then talks.
 * And whatever somebody does with a toddler, the toddler does it with them: they wait for each other.
 */
import type { GameState, HouseLayout, SimAction, SimCharacter } from '../types/game';
import { awayPlace, isActionRunning } from './gameTime';
import { enqueueSimActions, getActiveHouse, type SimulationStepResult } from './gameLogic';
import { getSimAgeGroup, getToddlerSkillLevel } from './lifecycle';
import { findPathWorld } from './pathfinding';

const isToddler = (s: SimCharacter | undefined): boolean => !!s && getSimAgeGroup(s) === 'toddler';

// --- Moving about ------------------------------------------------------------------------------------------

/** Metres per game minute at each walking level: crawls, totters, walks, walks well, runs about */
const PACE = [0.62, 0.75, 1.05, 1.35, 1.65];
export const toddlerPace = (s: SimCharacter): number =>
  s.currentAction?.hobbyKind === 'escorted' ? 1.35 : PACE[getToddlerSkillLevel(s, 'walking') - 1];

/** On all fours right now? With the first steps they walk a little, plop down and crawl on. */
export const crawlsNow = (s: SimCharacter, seconds: number): boolean => {
  if (!isToddler(s) || s.currentAction?.hobbyKind === 'escorted' || gaitOf(s.currentAction)) return false;
  const level = getToddlerSkillLevel(s, 'walking');
  return level <= 1 || (level === 2 && seconds % 8 > 3.6);
};

const WAY = 4;
const REST = 2;
/** Walking practice goes to and fro between two places. `at` 0 is the start, 1 the far end. */
export function gaitOf(a: SimAction | null | undefined): { at: number; dir: 1 | 0 | -1; far: boolean } | null {
  if (!a?.lookAt || a.toddlerSkill !== 'walking' || !isActionRunning(a)) return null;
  if (a.hobbyKind !== 'toddler_lesson' && a.hobbyKind !== 'toddler_practice') return null;
  const t = a.elapsedSec % (2 * (WAY + REST));
  if (t < WAY) return { at: t / WAY, dir: 1, far: false };
  if (t < WAY + REST) return { at: 1, dir: 0, far: true };
  if (t < 2 * WAY + REST) return { at: 1 - (t - WAY - REST) / WAY, dir: -1, far: false };
  return { at: 0, dir: 0, far: false };
}

/** Where the little walker is; stops an arm's length before the grown-up */
export function gaitPlace(a: SimAction, gait: NonNullable<ReturnType<typeof gaitOf>>) {
  const dx = a.lookAt!.x - a.targetX;
  const dz = a.lookAt!.z - a.targetZ;
  const dist = Math.hypot(dx, dz) || 1;
  const go = Math.max(0, dist - (a.hobbyKind === 'toddler_lesson' ? 0.6 : 0)) * gait.at;
  return { x: a.targetX + (dx / dist) * go, z: a.targetZ + (dz / dist) * go, rot: gait.dir < 0 ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz) };
}

/** A free place `dist` away that can be reached in a straight line, the nearest to `near` first */
export function openSpot(house: HouseLayout, from: { x: number; z: number }, near: { x: number; z: number }, dist: number) {
  const first = Math.atan2(near.x - from.x, near.z - from.z);
  for (const d of [dist, dist * 0.7])
    for (let i = 0; i < 12; i++) {
      const a = first + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 6;
      const x = from.x + Math.sin(a) * d;
      const z = from.z + Math.cos(a) * d;
      const way = findPathWorld(house, from.x, from.z, x, z, undefined, true);
      const end = way[way.length - 1];
      if (!end || Math.hypot(end.x - x, end.z - z) > 0.15) continue;
      let length = 0;
      way.reduce((p, q) => ((length += Math.hypot(q.x - p.x, q.z - p.z)), q), from);
      if (length < d * 1.45) return { x, z };
    }
  return null;
}

// --- What a toddler can use --------------------------------------------------------------------------------

const TOYS = /^(toddler_blocks|toy_box|teddy_bear|sandbox|kids_play_table|rug_woven|sofa_|loveseat|armchair|pouf|tv_console|coffee_table|baby_crib|bed_child|pet_|cat_tree|flower_bed)/;
const ON_FEET = /^(rocking_horse|kids_slide|play_swing|garden_swing|dining_|kitchen_island|cafe_|picnic_table|patio_table|music_speaker)/;
const GROWN_UP = /^(watch_cooking|read_|study_|phone_|play_solitaire|board_game|do_puzzles|play_chess|drink_|lamp_arc|tidy_|make_bed|fold_|warm_)/;
/** Stoves, computers and tools are not for the little ones */
export function toddlerMay(s: SimCharacter, catalogId: string, interactionId = ''): boolean {
  if (GROWN_UP.test(interactionId)) return false;
  if (catalogId === 'toddler_potty') return getToddlerSkillLevel(s, 'potty') >= 2;
  return TOYS.test(catalogId) || (ON_FEET.test(catalogId) && getToddlerSkillLevel(s, 'walking') >= 3);
}

// --- Doing things together ---------------------------------------------------------------------------------

const LABEL = {
  walking: 'Вчиться ходити',
  talking: 'Вчиться говорити',
  potty: 'Вчиться сідати на горщик',
  thinking: 'Гратися разом',
  imagination: 'Слухає казку',
} as const;
const SHOWN_AT: Record<string, RegExp> = { potty: /^toddler_potty/, thinking: /^toddler_blocks/, imagination: /^toddler_blocks/ };

/** The toddler somebody is looking after, teaching or talking to */
export function toddlerOf(a: SimAction | null | undefined, sims: SimCharacter[]): SimCharacter | undefined {
  if (!a) return undefined;
  const id = a.hobbyKind === 'teach_toddler' || a.hobbyKind === 'baby_care' ? a.targetSimId : undefined;
  const t = id ? sims.find((s) => s.id === id) : undefined;
  return isToddler(t) ? t : undefined;
}
const asleep = (s: SimCharacter) => s.currentAction?.animation === 'sleep' && isActionRunning(s.currentAction);
const isWith = (t: SimCharacter, grownId: string) => t.currentAction?.hobbyKind === 'toddler_lesson' && t.currentAction.targetSimId === grownId;
const settled = (s: SimCharacter) => !(s.path?.length ?? 0);

/** Has the other one not come yet? Then nothing is done, taught or eaten. */
export function waitsForOther(sim: SimCharacter, a: SimAction, sims: SimCharacter[]): boolean {
  if (a.hobbyKind === 'toddler_lesson') {
    const grown = sims.find((s) => s.id === a.targetSimId);
    return !grown || !settled(grown) || toddlerOf(grown.currentAction, sims)?.id !== sim.id;
  }
  const t = toddlerOf(a, sims);
  if (!t || (asleep(t) && a.hobbyKind === 'baby_care')) return false;
  return !isWith(t, sim.id) || !settled(t);
}

/** Before every step: calls toddlers to whoever wants to do something with them, and lets them go afterwards */
export function gatherToddlers(state: GameState): GameState {
  if (!state.sims.some(isToddler)) return state;
  const house = getActiveHouse(state);
  let sims = state.sims;
  const put = (next: SimCharacter) => {
    sims = sims.map((s) => (s.id === next.id ? next : s));
  };
  const idle = (s: SimCharacter): SimCharacter => ({ ...s, currentAction: null, path: [], targetX: s.x, targetZ: s.z });
  const begin = (s: SimCharacter, a: SimAction): SimCharacter => ({
    ...enqueueSimActions({ ...idle(s), actionQueue: [], carryingProp: null }, [a], house, sims),
    actionQueue: s.actionQueue,
  });

  for (const { id } of state.sims) {
    const s = sims.find((x) => x.id === id)!;
    const a = s.currentAction;
    if (!a) continue;

    if (isToddler(s)) {
      if (a.hobbyKind === 'toddler_lesson') {
        const grown = sims.find((x) => x.id === a.targetSimId);
        if (toddlerOf(grown?.currentAction, sims)?.id !== s.id) put(idle(s));
      } else if (a.furnitureId && !a.hobbyKind && a.elapsedSec === 0) {
        const f = house.furniture.find((x) => x.instanceId === a.furnitureId);
        if (f && !toddlerMay(s, f.catalogId, a.id)) put(idle(s));
      }
      continue;
    }

    const t = toddlerOf(a, sims);
    if (!t || isWith(t, s.id)) continue;
    if (awayPlace(t) || t.daycareTrip || t.isVisitor || (asleep(t) && a.hobbyKind !== 'baby_care')) {
      put(idle(s));
      continue;
    }
    if (asleep(t)) continue;
    // Busy with somebody else: wait for one's turn
    const other = t.currentAction?.hobbyKind === 'toddler_lesson' ? sims.find((x) => x.id === t.currentAction!.targetSimId) : undefined;
    if (other && toddlerOf(other.currentAction, sims)?.id === t.id) continue;
    if (a.called) {
      put(idle(s));
      continue;
    }

    const skill = a.hobbyKind === 'teach_toddler' ? a.toddlerSkill : undefined;
    const chat = Boolean(a.toddlerTopic);
    const thing = skill && SHOWN_AT[skill] ? house.furniture.find((f) => f.instanceId === a.lookAtFurnitureId && SHOWN_AT[skill].test(f.catalogId)) : undefined;
    let little = begin(t, {
      id: `lesson_${skill ?? a.babyCareKind ?? 'care'}_${Date.now()}`,
      label: chat ? 'Розмовляє' : skill ? LABEL[skill] : 'Чекає на турботу',
      furnitureId: thing?.instanceId,
      targetSimId: s.id,
      targetX: t.x,
      targetZ: t.z,
      durationSec: 600,
      elapsedSec: 0,
      needEffects: {},
      animation: skill === 'potty' ? 'sit' : 'play',
      hobbyKind: 'toddler_lesson',
      toddlerSkill: skill,
      toddlerTopic: a.toddlerTopic,
    });
    if (little.currentAction!.hobbyKind !== 'toddler_lesson') {
      put(idle(s));
      continue;
    }
    const meet = { x: little.targetX, z: little.targetZ };
    const spot = openSpot(house, meet, s, skill === 'walking' ? 1.7 : skill ? 0.95 : 0.7) ?? meet;
    const grown = begin(s, { ...a, furnitureId: undefined, targetX: spot.x, targetZ: spot.z, called: true });
    // No way to the toddler at all
    if (Math.hypot(grown.targetX - meet.x, grown.targetZ - meet.z) > 2.2) {
      put(idle(s));
      continue;
    }
    little = { ...little, currentAction: { ...little.currentAction!, lookAt: { x: grown.targetX, z: grown.targetZ } } };
    put({ ...grown, currentAction: { ...grown.currentAction!, lookAt: meet } });
    put(little);
  }
  return sims === state.sims ? state : { ...state, sims };
}

// --- Speaking ----------------------------------------------------------------------------------------------

export interface ToddlerTopic {
  id: string;
  label: string;
  icon: string;
  /** Talking level it takes */
  level: number;
  says: string;
}
export const TODDLER_TOPICS: ToddlerTopic[] = [
  { id: 'family', label: 'Про маму й тата', icon: '👪', level: 3, says: 'Люблю маму й тата!' },
  { id: 'toys', label: 'Про іграшки', icon: '🧸', level: 3, says: 'Моя іграшка!' },
  { id: 'animals', label: 'Про тварин', icon: '🐶', level: 3, says: 'Песик каже «гав»!' },
  { id: 'food', label: 'Про смачне', icon: '🍓', level: 4, says: 'Мені смакує полуниця, а каша ні' },
  { id: 'why', label: 'Чому небо синє?', icon: '❓', level: 4, says: 'А чому небо синє?' },
  { id: 'day', label: 'Що було сьогодні', icon: '☀️', level: 4, says: 'А ми сьогодні гралися!' },
  { id: 'story', label: 'Вигадати історію', icon: '🐉', level: 5, says: 'Жив собі дракон, і він боявся темряви…' },
  { id: 'dreams', label: 'Ким я стану', icon: '🚀', level: 5, says: 'Виросту й полечу на Місяць!' },
];

/** The same wish in the words of each talking level */
const WISHES: Record<'hunger' | 'bladder' | 'energy' | 'social', string[]> = {
  hunger: ['Уа-а-а!', 'Ням-ням!', 'Хочу їсти!', 'Мамо, можна поїсти?', 'Я голодую, приготуймо щось смачне!'],
  bladder: ['Уа-а!', 'А-а!', 'Хочу на горщик!', 'Мені треба на горщик', 'Мені треба на горщик, і швидко!'],
  energy: ['Хни-и…', 'Бай-бай', 'Хочу спати', 'Хочу в ліжечко', 'Почитай мені казку й підемо спати'],
  social: ['Агу!', 'Ма-ма!', 'Мамо, на ручки!', 'Пограйся зі мною!', 'Мені сумно, пограймося разом!'],
};
export const wishWords = (s: SimCharacter, need: keyof typeof WISHES): string => WISHES[need][getToddlerSkillLevel(s, 'talking') - 1];
const REPEATS = [
  ['ба… ба…', 'ма-ма-ма', 'гу?'],
  ['ма-ма!', 'дай!', 'киця!', 'м’яч!'],
  ['це киця', 'мама тут', 'дай м’яч'],
  ['киця спить на дивані', 'а це що таке?', 'я вже вмію!'],
  ['а розкажи ще!', 'я знаю багато слів', 'слон великий, а мишка мала'],
];

/** After every step: what the toddlers say or cry about */
export function toddlersSpeak(prev: GameState, res: SimulationStepResult): SimulationStepResult {
  const feedbacks = [...res.feedbacks];
  const clock = (g: GameState) => (g.day * 24 + g.timeOfDay) * 60;
  res.state.sims.forEach((s, i) => {
    if (!isToddler(s) || s.isVisitor || awayPlace(s) || asleep(s)) return;
    const due = (every: number) => Math.floor((clock(res.state) + i * 7) / every) !== Math.floor((clock(prev) + i * 7) / every);
    const say = (text: string, color: string) =>
      feedbacks.push({
        id: `fb_little_${s.id}_${Math.round(clock(res.state) * 10)}`,
        worldX: s.x, worldY: 1.15, worldZ: s.z, text, color, createdAt: performance.now(),
      });
    const a = s.currentAction;
    const level = getToddlerSkillLevel(s, 'talking') - 1;
    const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    if (isActionRunning(a) && a.toddlerSkill === 'talking') {
      const topic = TODDLER_TOPICS.find((x) => x.id === a.toddlerTopic);
      if (due(7)) say(`«${topic ? topic.says : pick(REPEATS[level])}»`, '#7dd3fc');
      return;
    }
    if (a?.hobbyKind === 'toddler_lesson') return;
    const low = (Object.keys(WISHES) as Array<keyof typeof WISHES>)
      .map((k) => ({ k, v: s.needs[k] ?? 80 }))
      .sort((p, q) => p.v - q.v)[0];
    if (low.v < 42 && due(18)) say(`«${wishWords(s, low.k)}»`, '#fda4af');
  });
  return feedbacks.length === res.feedbacks.length ? res : { ...res, feedbacks };
}

/** What a new level means */
export const LEVEL_NOTE: Partial<Record<string, string[]>> = {
  walking: ['', 'Перші кроки! Трохи пройде, сяде й далі повзе', 'Ходить без допомоги, хоч і хитається', 'Ходить упевнено й швидше', 'Бігає по всьому дому!'],
  talking: ['', 'Перші слова: «мама», «ням-ням»', 'Говорить короткими реченнями: можна поговорити', 'Говорить про різне й питає «чому?»', 'Розповідає цілі історії!'],
};
export const LEVEL_NOW: Record<'walking' | 'talking', string[]> = {
  walking: ['Повзає', 'Перші кроки', 'Ходить, хитаючись', 'Ходить упевнено', 'Бігає'],
  talking: ['Плаче й лепече', 'Перші слова', 'Короткі речення', 'Говорить на різні теми', 'Розповідає історії'],
};
