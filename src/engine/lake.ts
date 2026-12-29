/** The lake: fishing from the jetty, the fire on the beach, and what goes in summer and in winter */
import { FIND_MAP, FINDS, type FindDef } from '../data/finds';
import type { GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { addTally, finishedAction, withMood } from './dailyLife';
import { collect, inBag, without } from './finds';
import type { SimulationStepResult } from './gameLogic';
import { findWalkableInteractionSpot } from './pathfinding';
import { LAKE_ID } from './pool';
import { seasonOf } from './seasons';

const first = (s: { name: string }) => s.name.split(' ')[0];
const ICE = /^(skate_|watch_)/;

/** In winter the lake is frozen: skates instead of swimming, and the ducks are gone */
export const offeredNow = (catalogId: string, interactionId: string, day: number): boolean =>
  catalogId !== LAKE_ID || (seasonOf(day) === 'winter' ? ICE.test(interactionId) : !interactionId.startsWith('skate_'));

/** Usual weight of each kind in kilograms: from, to */
const KG: Record<string, [number, number]> = {
  crucian: [0.2, 0.9],
  perch: [0.2, 1.1],
  bream: [0.6, 3.2],
  carp: [1.2, 8],
  pike: [1.5, 9.5],
  catfish: [4, 28],
};
export const kgText = (kg: number) => `${kg.toFixed(1).replace('.', ',')} кг`;

/** Fish bite best at dawn, at dusk and in the rain */
export function bites(g: Pick<GameState, 'timeOfDay' | 'weather'>): 'good' | 'fair' {
  const h = g.timeOfDay;
  return h < 9 || h >= 18 || g.weather === 'rain' ? 'good' : 'fair';
}

/** What hangs on the hook, or null. Whoever has caught many loses fewer and gets the rare ones more often */
export function hook(g: Pick<GameState, 'timeOfDay' | 'weather' | 'day'>, s: SimCharacter, random = Math.random): { def: FindDef; kg: number } | null {
  const skill = Math.min(1, (s.tally?.fish ?? 0) / 30);
  const good = bites(g) === 'good';
  if (random() < 0.34 - 0.18 * skill - (good ? 0.1 : 0)) return null;
  const fish = FINDS.filter((d) => d.set === 'fish');
  const weight = (d: FindDef) => [0, 10, 4 + 2 * skill, 1 + 1.5 * skill][d.rarity] * (good && d.rarity > 1 ? 1.4 : 1);
  let roll = random() * fish.reduce((n, d) => n + weight(d), 0);
  const def = fish.find((d) => (roll -= weight(d)) <= 0) ?? fish[0];
  const [lo, hi] = KG[def.id];
  // Big ones are rare
  return { def, kg: Math.round((lo + (hi - lo) * random() ** 2.2) * 10) / 10 };
}

/** The cheapest fish in the bag goes over the fire */
export const fishToFry = (g: GameState): FindDef | undefined =>
  FINDS.filter((d) => d.set === 'fish' && inBag(g, d.id) > 0).sort((a, b) => a.value - b.value)[0];

export function fryAction(fire: PlacedFurniture, sim: SimCharacter, house: HouseLayout): SimAction {
  const at = findWalkableInteractionSpot(house, fire, sim.x, sim.z);
  return {
    id: `fry_${Date.now()}`,
    label: 'Смажити рибу на вогні',
    furnitureId: fire.instanceId,
    targetX: at.x,
    targetZ: at.z,
    durationSec: 25,
    elapsedSec: 0,
    needEffects: { fun: 12, comfort: 6 },
    skillGain: { skill: 'cooking', xp: 12 },
    animation: 'idle',
  };
}

export function lakeStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const { events } = res;
  const now = state.day * 24 + state.timeOfDay;
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const change = (id: string, f: (s: SimCharacter) => SimCharacter) => {
    state = { ...state, sims: state.sims.map((s) => (s.id === id ? f(s) : s)) };
  };
  for (const s of res.state.sims) {
    if (s.isVisitor) continue;
    const done = finishedAction(before.get(s.id), s, dt);
    if (!done) continue;
    if (done.id.startsWith('fish_rod')) {
      const got = hook(state, s);
      if (!got) {
        const boot = Math.random() < 0.3;
        events.push({ title: boot ? '🥾 Старий черевик' : '🎣 Зірвалася!', subtitle: `${first(s)}: ${boot ? 'теж улов' : 'іншим разом пощастить'}`, kind: 'info' });
        continue;
      }
      state = collect(state, got.def.id, s, events, kgText(got.kg));
      change(s.id, (o) => ({ ...o, tally: addTally(o, { fish: 1 }) }));
      const best = state.fishRecord;
      if (got.kg >= 1 && got.kg > (best?.kg ?? 0)) {
        state = { ...state, fishRecord: { item: got.def.id, kg: got.kg, by: first(s) } };
        change(s.id, (o) => withMood(o, 'confident', 'Рекордна рибина', now, 8));
        if (best) events.push({ title: '🏆 Рекорд родини', subtitle: `${got.def.name}, ${kgText(got.kg)}`, kind: 'reward' });
      }
    } else if (done.id.startsWith('fry_')) {
      const fish = fishToFry(state);
      if (!fish) {
        events.push({ title: 'Риби не лишилося', subtitle: `${first(s)} тільки погрів(ла) руки`, kind: 'info' });
        continue;
      }
      state = { ...state, bag: without(state.bag, fish.id) };
      change(s.id, (o) => withMood({ ...o, needs: { ...o.needs, hunger: Math.min(100, o.needs.hunger + 58) } }, 'happy', 'Рибка з вогню', now, 5));
      events.push({ title: '🔥 Рибка готова', subtitle: `${first(s)}: ${FIND_MAP[fish.id].name.toLowerCase()} з димком`, kind: 'success' });
    }
  }
  return state === res.state ? res : { ...res, state };
}
