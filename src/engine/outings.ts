/** Trips to the places of Mriievo, holidays and the change of seasons */
import { OUTING_MAP, OUTINGS, OutingDef, OutingId } from '../data/outings';
import { GameState, HouseLayout, SimAction, SimCharacter, SimRelationship } from '../types/game';
import type { SimulationStepResult } from './gameLogic';
import { getRelationship } from './gameLogic';
import { isLeavingOrAway, isLittleOne } from './childcare';
import { finishedAction, leavesWithin, withMood } from './dailyLife';
import { isActionRunning } from './gameTime';
import { getSimAgeGroup } from './lifecycle';
import { buildNavGrid, findPathWorld, isCellWalkable } from './pathfinding';
import { LOT, LOT_GATE_CELL } from './lot';
import { holidayOn, SEASON_META, seasonOf } from './seasons';

const first = (s: SimCharacter) => s.name.split(' ')[0];

/** Kisses and the Lake Day make fresh air even better */
const holidayBoost = (place: OutingDef, day: number): number =>
  holidayOn(day)?.id === 'lake' && (place.id === 'park' || place.id === 'lake') ? 1.4 : 1;

/** Why this Sim cannot go along right now, or null */
export function outingProblem(state: GameState, sim: SimCharacter, place: OutingDef): string | null {
  if (sim.isVisitor) return 'Гість';
  if (isLittleOne(sim)) return 'Ще замалий';
  if (isLeavingOrAway(sim)) return 'Не вдома';
  if (sim.ill) return 'Хворіє';
  if (leavesWithin(sim, state.day, state.timeOfDay, place.minutes / 60 + 0.5)) return 'Скоро на роботу чи до школи';
  if (sim.needs.energy < 15) return 'Хоче спати';
  return null;
}

/** Why nobody can go there now, or null. `ids` = who goes */
export function tripProblem(state: GameState, place: OutingDef, ids: string[]): string | null {
  const h = state.timeOfDay;
  if (h < place.open || h + place.minutes / 60 > place.close + 0.01) return `Відчинено ${hour(place.open)}–${hour(place.close)}`;
  const going = state.sims.filter((s) => ids.includes(s.id));
  if (going.length === 0) return 'Оберіть, хто йде';
  if (!going.some((s) => getSimAgeGroup(s) !== 'child')) return 'Дітям потрібен хтось старший';
  if (state.money < place.price * going.length) return 'Бракує грошей';
  const little = state.sims.some((s) => isLittleOne(s) && !isLeavingOrAway(s));
  const sitter = state.sims.some(
    (s) =>
      s.isNanny || (!s.isVisitor && !isLittleOne(s) && getSimAgeGroup(s) !== 'child' && !ids.includes(s.id) && !isLeavingOrAway(s))
  );
  return little && !sitter ? 'З малюком хтось має лишитися' : null;
}

export const hour = (h: number): string =>
  `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** The action that takes one Sim there and back; the first of the group carries the story home */
export function outingAction(place: OutingDef, day: number, withIds: string[], friendId?: string, stamp = Date.now()): SimAction {
  const boost = holidayBoost(place, day);
  return {
    id: `outing_${place.id}_${stamp}`,
    label: place.name,
    targetX: LOT_GATE_CELL.x + 0.5,
    targetZ: LOT_GATE_CELL.z + 0.5,
    durationSec: place.minutes,
    elapsedSec: 0,
    needEffects: { ...place.needs, fun: Math.round((place.needs.fun ?? 0) * boost) },
    animation: 'idle',
    hobbyKind: 'outing',
    skillGain: place.skill ? { skill: place.skill, xp: 1 } : undefined,
    outing: { place: place.id, withIds, friendId },
  };
}

export function befriend(rels: SimRelationship[], a: string, b: string, gain: number, at: number): SimRelationship[] {
  const rel = getRelationship(rels, a, b);
  const next = { ...rel, friendship: Math.min(100, rel.friendship + gain), trust: Math.min(100, (rel.trust ?? 50) + gain * 0.5), updatedAt: at };
  return [...rels.filter((r) => r.pairKey !== rel.pairKey), next];
}

/** Holidays start the day with something nice */
function celebrate(state: GameState, events: SimulationStepResult['events'], now: number): GameState {
  const holiday = holidayOn(state.day);
  if (!holiday) return state;
  const family = state.sims.filter((s) => !s.isVisitor);
  let next: GameState = {
    ...state,
    sims: state.sims.map((s) => (s.isVisitor ? s : withMood(s, holiday.id === 'lights' ? 'excited' : 'happy', holiday.name, now, 14))),
  };
  let subtitle = holiday.about;
  if (holiday.id === 'lights') {
    const gift = family.length * 60;
    next = { ...next, money: next.money + gift };
    subtitle = `Подарунки під ялинкою: +§${gift}`;
  }
  if (holiday.id === 'bloom') {
    let rels = next.relationships;
    family.forEach((a, i) => family.slice(i + 1).forEach((b) => (rels = befriend(rels, a.id, b.id, 4, now))));
    next = { ...next, relationships: rels };
  }
  events.push({ title: `${holiday.icon} ${holiday.name}!`, subtitle, kind: 'reward' });
  return next;
}

export function townLifeStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const events = res.events;
  const now = state.day * 24 + state.timeOfDay;

  // With the family split between town and home the day turns at home
  const elsewhere = prev.venue?.home.some((s) => !s.isVisitor);
  if (!elsewhere && state.day !== prev.day && seasonOf(state.day) !== seasonOf(prev.day)) {
    const season = seasonOf(state.day);
    events.push({
      title: `${SEASON_META[season].icon} Настала ${SEASON_META[season].name.toLowerCase()}`.replace('Настала літо', 'Настало літо'),
      subtitle: season === 'winter' ? 'Чекайте на сніг, грядки ростуть повільніше' : 'Дерева й лука змінили барви',
      kind: 'info',
    });
    if (state.house.snowman && season !== 'winter') state = { ...state, house: { ...state.house, snowman: undefined } };
  }
  if (!elsewhere && state.day === prev.day && prev.timeOfDay < 7 && state.timeOfDay >= 7) state = celebrate(state, events, now);

  const before = new Map(prev.sims.map((s) => [s.id, s]));
  for (const sim of state.sims) {
    const old = before.get(sim.id);
    const act = sim.currentAction;
    // Tickets are paid at the door
    if (act?.outing && isActionRunning(act) && !(old?.currentAction?.id === act.id && isActionRunning(old.currentAction))) {
      state = { ...state, money: Math.max(0, state.money - OUTING_MAP[act.outing.place].price) };
    }
    const done = finishedAction(old, sim, dt);
    if (done?.id.startsWith('snowman_')) {
      state = { ...state, house: { ...state.house, snowman: { x: sim.x + 0.8, z: sim.z } } };
      state = { ...state, sims: state.sims.map((s) => (s.id === sim.id ? withMood(s, 'happy', 'Власний сніговик', now, 6) : s)) };
    }
    if (!done?.outing) continue;
    const place = OUTING_MAP[done.outing.place];
    const { withIds, friendId } = done.outing;
    let rels = state.relationships;
    for (const other of withIds) if (sim.id < other) rels = befriend(rels, sim.id, other, place.bond, now);
    if (friendId) rels = befriend(rels, sim.id, `visitor_${friendId}`, place.bond, now);
    state = { ...state, relationships: rels };
    // One story for the whole company
    if (withIds.some((id) => id < sim.id)) continue;
    const story = place.events[Math.floor(Math.random() * place.events.length)];
    const company = new Set([sim.id, ...withIds]);
    if (story.bond) for (const other of withIds) rels = befriend(rels, sim.id, other, story.bond, now);
    state = {
      ...state,
      relationships: rels,
      money: state.money + (story.money ?? 0),
      stats: story.money ? { ...state.stats, moneyEarned: state.stats.moneyEarned + story.money } : state.stats,
      sims: state.sims.map((s) => (company.has(s.id) && story.mood ? withMood(s, story.mood, place.name, now, 6) : s)),
    };
    events.push({
      title: `${place.icon} ${first(sim)}: ${place.name}`,
      subtitle: story.money ? `${story.text} · +§${story.money}` : story.text,
      kind: story.money ? 'reward' : 'success',
    });
  }
  return { ...res, state };
}

/** Fireworks over the lake end every holiday of the town */
export const SALUTE = { from: 20.5, until: 21.4 } as const;
export const saluteNow = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.timeOfDay >= SALUTE.from && g.timeOfDay < SALUTE.until && holidayOn(g.day) !== null;

export function townFeastStep(prev: GameState, res: SimulationStepResult): SimulationStepResult {
  const { state } = res;
  if (state === prev || state.day !== prev.day || prev.timeOfDay >= SALUTE.from || !saluteNow(state)) return res;
  const now = state.day * 24 + state.timeOfDay;
  const see = (s: SimCharacter) => (s.isVisitor || s.currentAction?.animation === 'sleep' ? s : withMood(s, 'excited', 'Салют', now, 4));
  return {
    ...res,
    state: { ...state, sims: state.sims.map(see), venue: state.venue && { ...state.venue, home: state.venue.home.map(see) } },
    events: [...res.events, { title: '🎆 Салют над Мрієвом!', subtitle: holidayOn(state.day)!.name, kind: 'reward' }],
  };
}

/** A free place on the lawn, away from floors and doors */
export function snowmanSpot(house: HouseLayout, from: { x: number; z: number }): { x: number; z: number } | null {
  const nav = buildNavGrid(house);
  const lawn = (x: number, z: number) => isCellWalkable(nav, x, z) && !house.floorTiles[`${x},${z}`];
  let best: { x: number; z: number; d: number } | null = null;
  for (let x = LOT.minX + 1; x < LOT.maxX - 2; x++) {
    for (let z = LOT.minZ + 1; z < LOT.maxZ - 1; z++) {
      if (![0, 1].every((dx) => [-1, 0, 1].every((dz) => lawn(x + dx, z + dz)))) continue;
      // Not on the path to the gate
      if (Math.abs(x - LOT_GATE_CELL.x) < 3) continue;
      const d = Math.hypot(x - from.x, z - from.z);
      if ((!best || d < best.d) && findPathWorld(house, from.x, from.z, x + 0.5, z + 0.5).length > 0) best = { x: x + 0.5, z: z + 0.5, d };
    }
  }
  return best;
}

export { OUTINGS };
export type { OutingId };
