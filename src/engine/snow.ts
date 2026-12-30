/** Fun in the snow of the yard: snowmen, snow angels, and who can be asked for a snowball fight */
import type { GameState, HouseLayout, SimAction, SimCharacter, SnowAngel, Snowman } from '../types/game';
import { finishedAction, withMood } from './dailyLife';
import { enqueueSimActions, type SimulationStepResult } from './gameLogic';
import { LOT, LOT_GATE_CELL } from './lot';
import { befriend } from './outings';
import { buildNavGrid, findPathWorld, isCellWalkable } from './pathfinding';
import { seasonOf } from './seasons';
import { snowmenOf } from './snowmen';
import { gameLock, isOutdoors, lawn, mayPlay } from './weather';

export const MAX_SNOWMEN = 5;
const MAX_ANGELS = 6;
/** Hours until an angel is no longer to be seen: fresh snow covers it sooner */
const ANGEL_HOURS = 30;
const LOOKS = 4;

type Point = { x: number; z: number };
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const first = (s: { name: string }) => s.name.split(' ')[0];
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export const snowLies = (g: Pick<GameState, 'day'>) => seasonOf(g.day) === 'winter';

/** White ground at home, under the open sky */
export const onSnow = (g: GameState, p: Point): boolean =>
  snowLies(g) &&
  !g.visitingFriendId &&
  p.x >= LOT.minX && p.x < LOT.maxX && p.z >= LOT.minZ && p.z < LOT.maxZ &&
  !g.house.floorTiles[`${Math.floor(p.x)},${Math.floor(p.z)}`] &&
  isOutdoors(g.house, p);

/** Why this Sim stays out of the snow now */
export function snowLock(s: SimCharacter): string | null {
  if (s.ill) return 'Хворіє';
  if (!mayPlay(s)) return 'Не може';
  if (s.needs.energy < 10) return 'Хоче спати';
  return (s.warm ?? 0) <= -60 ? 'Замерзли: спершу в тепло' : null;
}

const SIDES = [[0, 1], [1, 0], [-1, 0], [0, -1]];
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/** Free places for a snowman, the nearest to `at` first */
function manSpots(house: HouseLayout, at: Point): Point[] {
  const nav = buildNavGrid(house);
  const men = snowmenOf(house);
  return lawn(house)
    .filter((p) => {
      if (Math.abs(p.x - LOT_GATE_CELL.x - 0.5) < 0.6 || men.some((m) => dist(m, p) < 1.5)) return false;
      const [x, z] = [Math.floor(p.x), Math.floor(p.z)];
      if (!isCellWalkable(nav, x, z)) return false;
      // With the cell taken, people still get round it on one side
      const free = RING.map(([dx, dz]) => isCellWalkable(nav, x + dx, z + dz));
      return free.filter((f, i) => f && !free[(i + 7) % 8]).length <= 1;
    })
    .sort((a, b) => dist(a, at) - dist(b, at));
}

/** Where to stand by the snowman, one place per person; null when somebody cannot get there */
function roundIt(house: HouseLayout, m: Point, who: SimCharacter[]): Point[] | null {
  const nav = buildNavGrid(house);
  const places = SIDES.filter(([dx, dz]) => isCellWalkable(nav, Math.floor(m.x) + dx, Math.floor(m.z) + dz)).map(([dx, dz]) => ({ x: m.x + dx * 0.72, z: m.z + dz * 0.72 }));
  const out: Point[] = [];
  for (const s of who) {
    const i = places.findIndex((p) => findPathWorld(house, s.x, s.z, p.x, p.z).length > 0);
    if (i < 0) return null;
    out.push(...places.splice(i, 1));
  }
  return out;
}

const idle = (s: SimCharacter) =>
  s.currentAction?.auto || s.currentAction?.isWalkOnly ? { ...s, currentAction: null, actionQueue: [], path: [], targetX: s.x, targetZ: s.z } : s;

const give = (g: GameState, acts: Map<string, SimAction>): GameState => ({
  ...g,
  sims: g.sims.map((s) => (acts.has(s.id) ? enqueueSimActions(idle(s), [acts.get(s.id)!], g.house, g.sims) : s)),
});

/** Alone or with somebody. Null when there is no room */
export function startSnowman(g: GameState, simId: string, at?: Point, mateId?: string, auto = false): GameState | null {
  const who = [simId, mateId].flatMap((id) => g.sims.filter((s) => s.id === id));
  if (!who.length || snowmenOf(g.house).length >= MAX_SNOWMEN) return null;
  for (const m of manSpots(g.house, at ?? who[0]).slice(0, 12)) {
    const places = roundIt(g.house, m, who);
    if (!places) continue;
    const id = `snowman_${Date.now()}`;
    return give(
      g,
      new Map(
        who.map((s, i) => {
          const mate = who[1 - i];
          return [
            s.id,
            {
              id,
              label: mate ? `Ліпити сніговика: ${first(mate)}` : 'Зліпити сніговика',
              ...(mate ? { targetSimId: mate.id } : {}),
              snow: m,
              targetX: places[i].x,
              targetZ: places[i].z,
              durationSec: mate ? 30 : 45,
              elapsedSec: 0,
              needEffects: { fun: 45, social: mate ? 22 : 4, energy: -6 },
              skillGain: { skill: 'creativity', xp: 10 },
              animation: 'play',
              ...(auto ? { auto: true } : {}),
            } as SimAction,
          ];
        })
      )
    );
  }
  return null;
}

/** Lies down on two free cells of snow. Null when there is no room */
export function startAngel(g: GameState, simId: string, at?: Point, auto = false): GameState | null {
  const sim = g.sims.find((s) => s.id === simId);
  if (!sim) return null;
  const nav = buildNavGrid(g.house);
  const cells = lawn(g.house).filter((p) => isCellWalkable(nav, Math.floor(p.x), Math.floor(p.z)));
  const free = new Set(cells.map((p) => `${p.x},${p.z}`));
  const angels = g.house.snowAngels ?? [];
  const want = at ?? sim;
  const spots = cells
    .flatMap((p) => SIDES.filter(([dx, dz]) => free.has(`${p.x - dx},${p.z - dz}`)).map(([dx, dz]) => ({ feet: p, mid: { x: p.x - dx / 2, z: p.z - dz / 2 }, rot: Math.atan2(dx, dz) })))
    .filter((o) => Math.abs(o.feet.x - LOT_GATE_CELL.x - 0.5) > 0.6 && !angels.some((a) => dist(a, o.mid) < 1.3) && !g.sims.some((s) => s.currentAction?.snow && dist(s.currentAction.snow, o.mid) < 1.4))
    .sort((a, b) => dist(a.mid, want) - dist(b.mid, want));
  const spot = spots.slice(0, 12).find((o) => findPathWorld(g.house, sim.x, sim.z, o.feet.x, o.feet.z).length > 0);
  if (!spot) return null;
  const act: SimAction = {
    id: `snowangel_${Date.now()}`,
    label: 'Сніговий ангел',
    snow: { ...spot.mid, rot: spot.rot },
    targetX: spot.feet.x,
    targetZ: spot.feet.z,
    durationSec: 15,
    elapsedSec: 0,
    needEffects: { fun: 30, energy: -2, hygiene: -3 },
    animation: 'play',
    ...(auto ? { auto: true } : {}),
  };
  return give(g, new Map([[simId, act]]));
}

/** Everybody at hand who could join, with the reason why not */
export const snowMates = (g: GameState, sim: SimCharacter) =>
  g.sims.filter((s) => s.id !== sim.id && !s.venueRole && mayPlay(s)).map((s) => ({ sim: s, lock: gameLock(sim, s) }));

/** A snowman under the finger */
export const snowmanAt = (g: GameState, p: Point): Snowman | undefined =>
  g.visitingFriendId ? undefined : snowmenOf(g.house).find((m) => dist(m, p) < 0.45);

export function watchSnowman(g: GameState, simId: string, m: Snowman): GameState | null {
  const sim = g.sims.find((s) => s.id === simId);
  const at = sim && roundIt(g.house, m, [sim])?.[0];
  if (!at) return null;
  return give(g, new Map([[simId, { id: `snowlook_${Date.now()}`, label: 'Милуватися сніговиком', snow: { x: m.x, z: m.z }, targetX: at.x, targetZ: at.z, durationSec: 10, elapsedSec: 0, needEffects: { fun: 14 }, animation: 'idle' }]]));
}

export const removeSnowman = (g: GameState, id: string): GameState => ({ ...g, house: { ...g.house, snowmen: g.house.snowmen?.filter((m) => m.id !== id) } });

/** What the children do outside of their own accord */
export const playInSnow = (g: GameState, sim: SimCharacter, mate?: SimCharacter): GameState | null =>
  !snowLies(g) || g.visitingFriendId ? null : Math.random() < 0.5 ? startAngel(g, sim.id, undefined, true) : startSnowman(g, sim.id, undefined, mate?.id, true);

/** What is finished stays on the lawn, until the spring or the next snowfall */
export function snowStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const now = nowOf(state);
  // A save from before there could be several
  if (state.house.snowman) {
    const { snowman, ...house } = state.house;
    state = { ...state, house: { ...house, snowmen: [{ id: 'snow_old', look: 0, ...snowman }] } };
  }
  const house = state.house;
  if ((house.snowmen?.length || house.snowAngels?.length) && !snowLies(state)) state = { ...state, house: { ...house, snowmen: undefined, snowAngels: undefined } };
  else if (house.snowAngels?.length) {
    const hours = state.weather === 'snow' ? ANGEL_HOURS / 5 : ANGEL_HOURS;
    const left = house.snowAngels.filter((a) => now - a.at < hours && !snowmenOf(house).some((m) => dist(m, a) < 0.9) && onSnow({ ...state, visitingFriendId: undefined } as unknown as GameState, a));
    if (left.length !== house.snowAngels.length) state = { ...state, house: { ...house, snowAngels: left } };
  }
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  for (const sim of res.state.sims) {
    const done = finishedAction(before.get(sim.id), sim, dt);
    const at = done?.snow;
    if (!done || !at || !snowLies(state)) continue;
    const mood = (label: string, hours: number) => (state = { ...state, sims: state.sims.map((s) => (s.id === sim.id ? withMood(s, 'happy', label, now, hours) : s)) });
    if (done.id.startsWith('snowman_')) {
      const list = state.house.snowmen ?? [];
      // Two at work make one of them
      if (!list.some((m) => dist(m, at) < 0.5)) {
        const man: Snowman = { id: done.id, x: at.x, z: at.z, look: list.length ? (list[list.length - 1].look + 1) % LOOKS : Math.floor(Math.random() * LOOKS) };
        state = { ...state, house: { ...state.house, snowmen: [...list, man] } };
        res.events.push({ title: `⛄ ${first(sim)}: сніговик готовий`, subtitle: 'Стоятиме у дворі до весни', kind: 'success' });
      }
      if (done.targetSimId && sim.id < done.targetSimId) state = { ...state, relationships: befriend(state.relationships, sim.id, done.targetSimId, 5, now) };
      mood(done.targetSimId ? 'Сніговик, зліплений разом' : 'Власний сніговик', 6);
    } else if (done.id.startsWith('snowangel_')) {
      const angel: SnowAngel = { x: at.x, z: at.z, rot: at.rot ?? 0, size: angelSize(sim), at: now };
      state = { ...state, house: { ...state.house, snowAngels: [...(state.house.snowAngels ?? []), angel].slice(-MAX_ANGELS) } };
      mood('Сніговий ангел', 4);
    } else if (done.id.startsWith('snowlook_')) mood('Наш сніговик усміхається', 2);
  }
  return state === res.state ? res : { ...res, state };
}

export const angelSize = (s: SimCharacter) => (s.appearance.ageGroup === 'child' ? 0.75 : s.appearance.ageGroup === 'teen' ? 0.94 : 1);
