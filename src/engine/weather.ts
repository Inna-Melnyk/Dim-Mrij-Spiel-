/** What the weather does to people: wet clothes, frost and heat, and the fun outside in the snow, the puddles and the sun */
import type { GameState, HouseLayout, SimAction, SimCharacter, WeatherType } from '../types/game';
import { finishedAction, withMood } from './dailyLife';
import { enqueueSimActions, getActiveHouse, getEnclosedIndoorCells, type SimulationStepResult } from './gameLogic';
import { awayPlace, isActionRunning } from './gameTime';
import { getSimAgeGroup } from './lifecycle';
import { LOT, LOT_GATE_CELL } from './lot';
import { befriend } from './outings';
import { buildNavGrid, findPathWorld, findWalkableInteractionSpot, isCellWalkable } from './pathfinding';
import { rollWeather, seasonOf } from './seasons';
import { playInSnow } from './snow';

type Sky = Pick<GameState, 'day' | 'timeOfDay' | 'weather'>;

export const isHot = (g: Sky) => seasonOf(g.day) === 'summer' && (g.weather ?? 'sunny') === 'sunny' && g.timeOfDay >= 11 && g.timeOfDay < 18;
export const isFrosty = (g: Sky) => seasonOf(g.day) === 'winter' || g.weather === 'snow';
/** From here on somebody feels it */
export const SOAKED = 55;
export const EXTREME = 60;

const first = (s: { name: string }) => s.name.split(' ')[0];
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const isSmall = (s: SimCharacter) => ['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));
const isYoung = (s: SimCharacter) => ['child', 'teen'].includes(getSimAgeGroup(s));

const roofed = new WeakMap<HouseLayout['walls'], Set<string>>();
export function isOutdoors(house: HouseLayout, s: { x: number; z: number }): boolean {
  let cells = roofed.get(house.walls);
  if (!cells) roofed.set(house.walls, (cells = getEnclosedIndoorCells(house)));
  return !cells.has(`${Math.floor(s.x)},${Math.floor(s.z)}`);
}

/** Everybody but the little ones opens an umbrella as long as the hands are free */
export const hasUmbrella = (s: SimCharacter): boolean =>
  !isSmall(s) && !s.carryingProp && (!isActionRunning(s.currentAction) || s.currentAction.animation === 'talk' || !!s.currentAction.isWalkOnly);

// --- Puddles and free ground ---------------------------------------------------------------------------------

const lawnMemo = new WeakMap<HouseLayout['furniture'], { tiles: HouseLayout['floorTiles']; men: HouseLayout['snowmen']; list: Array<{ x: number; z: number }> }>();
export function lawn(house: HouseLayout) {
  const known = lawnMemo.get(house.furniture);
  if (known && known.tiles === house.floorTiles && known.men === house.snowmen) return known.list;
  const nav = buildNavGrid(house);
  const list: Array<{ x: number; z: number }> = [];
  for (let x = LOT.minX + 1; x < LOT.maxX - 1; x++)
    for (let z = LOT.minZ + 1; z < LOT.maxZ - 1; z++)
      if (isCellWalkable(nav, x, z) && !house.floorTiles[`${x},${z}`] && isOutdoors(house, { x, z })) list.push({ x: x + 0.5, z: z + 0.5 });
  lawnMemo.set(house.furniture, { tiles: house.floorTiles, men: house.snowmen, list });
  return list;
}

const puddleMemo = new WeakMap<object, Array<{ x: number; z: number; size: number }>>();
/** The low places of the lot, always the same ones */
export function puddleSpots(house: HouseLayout): Array<{ x: number; z: number; size: number }> {
  const grass = lawn(house);
  let list = puddleMemo.get(grass);
  if (!list) {
    list = [];
    const low = (p: { x: number; z: number }) => (Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1;
    for (const p of [...grass].sort((a, b) => low(a) - low(b))) {
      if (list.length >= 6) break;
      if (list.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 3)) continue;
      list.push({ ...p, size: 0.34 + Math.abs(low(p)) * 0.16 });
    }
    puddleMemo.set(grass, list);
  }
  return list;
}

/** 1 in the rain, going down to 0 on the morning after */
export const puddlesLeft = (g: Sky & Pick<GameState, 'puddlesUntil'>): number =>
  isFrosty(g) ? 0 : g.weather === 'rain' ? 1 : Math.max(0, Math.min(1, ((g.puddlesUntil ?? 0) - nowOf(g)) / 6));

const reaches = (house: HouseLayout, s: { x: number; z: number }, p: { x: number; z: number }) => findPathWorld(house, s.x, s.z, p.x, p.z).length > 0;

/** Two places on the grass a throw apart, with nothing between them */
function throwPair(house: HouseLayout, near: { x: number; z: number }, who = near) {
  const grass = lawn(house);
  const free = new Set(grass.map((p) => `${p.x},${p.z}`));
  const pairs = grass
    .flatMap((p) => [[3, 0], [0, 3]].map(([dx, dz]) => ({ a: p, b: { x: p.x + dx, z: p.z + dz } })))
    .filter(({ a, b }) => [1, 2, 3].every((i) => free.has(`${a.x + ((b.x - a.x) / 3) * i},${a.z + ((b.z - a.z) / 3) * i}`)) && Math.abs(a.x - LOT_GATE_CELL.x - 0.5) > 0.6)
    .sort((p, q) => Math.hypot(p.a.x - near.x, p.a.z - near.z) - Math.hypot(q.a.x - near.x, q.a.z - near.z));
  return pairs.slice(0, 12).find(({ a }) => reaches(house, who, a)) ?? null;
}

// --- Things to do outside --------------------------------------------------------------------------------------

export type YardGame = 'snowball' | 'waterball';
/** What people can throw at each other today */
export const yardGame = (g: Sky): YardGame | null =>
  g.timeOfDay < 8 || g.timeOfDay >= 21 || g.weather === 'rain' ? null : isFrosty(g) ? 'snowball' : isHot(g) ? 'waterball' : null;
export const YARD_GAMES: Record<YardGame, { label: string; icon: string; mood: string }> = {
  snowball: { label: 'Грати в сніжки', icon: '❄️', mood: 'Веселий бій сніжками' },
  waterball: { label: 'Водяні кульки', icon: '💦', mood: 'Водяний бій у спеку' },
};

export const mayPlay = (s: SimCharacter) => !isSmall(s) && !s.ill && !awayPlace(s) && !s.isNanny && !s.isDoctor && !s.isBurglar && !s.customer && !s.isDaycareTeacher && !s.venueRole;
const isFree = (s: SimCharacter) => !s.currentAction && !s.actionQueue?.length && !s.path?.length;

export function gameLock(a: SimCharacter, b: SimCharacter): string | null {
  if (!mayPlay(b)) return b.ill ? 'Хворіє' : 'Не може';
  if (a.ill) return 'Хворіє';
  if (b.needs.energy < 15) return 'Хоче спати';
  if (b.currentAction?.animation === 'sleep') return 'Спить';
  return isActionRunning(b.currentAction) && !b.currentAction.auto && !b.currentAction.isWalkOnly ? 'Зараз не до того' : null;
}

/** Both go out onto the grass and throw in turn. Null when there is no room */
export function startGame(g: GameState, game: YardGame, aId: string, bId: string, auto = false, near?: { x: number; z: number }): GameState | null {
  const house = getActiveHouse(g);
  const a = g.sims.find((s) => s.id === aId);
  const b = g.sims.find((s) => s.id === bId);
  const at = a && b && throwPair(house, near ?? a, a);
  if (!at || !reaches(house, b, at.b)) return null;
  const act = (to: SimCharacter, p: { x: number; z: number }): SimAction => ({
    id: `${game}_${Date.now()}`,
    label: `${YARD_GAMES[game].label}: ${first(to)}`,
    targetSimId: to.id,
    targetX: p.x,
    targetZ: p.z,
    durationSec: 30,
    elapsedSec: 0,
    needEffects: { fun: 42, social: 18, energy: -7 },
    skillGain: { skill: 'fitness', xp: 10 },
    animation: 'play',
    ...(auto ? { auto: true } : {}),
  });
  return {
    ...g,
    sims: g.sims.map((s) => {
      if (s.id === aId) return enqueueSimActions(s, [act(b, at.a)], house, g.sims);
      // The other one drops what was only passing the time
      return s.id === bId ? enqueueSimActions(s.currentAction?.auto || s.currentAction?.isWalkOnly ? { ...s, currentAction: null, actionQueue: [], path: [] } : s, [act(a, at.b)], house, g.sims) : s;
    }),
  };
}

export function puddleAction(g: GameState, s: SimCharacter): SimAction | null {
  const house = getActiveHouse(g);
  const p = [...puddleSpots(house)].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z)).find((o) => reaches(house, s, o));
  return p
    ? {
        id: `puddle_${Date.now()}`,
        label: 'Стрибати по калюжах',
        targetX: p.x,
        targetZ: p.z,
        durationSec: 20,
        elapsedSec: 0,
        needEffects: { fun: isYoung(s) ? 42 : 24, hygiene: -14, energy: -4 },
        skillGain: { skill: 'fitness', xp: 6 },
        animation: 'play',
      }
    : null;
}

/** What helps somebody now, or null when all is well */
export function comfortNeed(s: SimCharacter): { label: string; icon: string } | null {
  if ((s.warm ?? 0) <= -40) return { label: 'Зігрітися', icon: '🔥' };
  if ((s.wet ?? 0) >= 35) return { label: 'Витертися й висохнути', icon: '🧣' };
  if ((s.warm ?? 0) >= 40) return { label: 'Охолонути в тіні', icon: '🧊' };
  return null;
}

/** By the fire if it is cold, otherwise simply under a roof */
export function comfortAction(house: HouseLayout, s: SimCharacter): SimAction | null {
  const need = comfortNeed(s);
  if (!need) return null;
  const cold = (s.warm ?? 0) <= -40 || (s.wet ?? 0) >= 35;
  const fire = cold ? house.furniture.find((f) => /fireplace/.test(f.catalogId)) : undefined;
  const base = { id: `comfort_${Date.now()}`, label: need.label, durationSec: 15, elapsedSec: 0, needEffects: { comfort: 14 }, animation: 'idle' as const };
  if (fire) {
    const at = findWalkableInteractionSpot(house, fire, s.x, s.z);
    if (reaches(house, s, at)) return { ...base, furnitureId: fire.instanceId, targetX: at.x, targetZ: at.z };
  }
  if (!isOutdoors(house, s)) return { ...base, targetX: s.x, targetZ: s.z };
  const nav = buildNavGrid(house);
  const rooms = [...getEnclosedIndoorCells(house)]
    .map((k) => k.split(',').map(Number))
    .filter(([x, z]) => isCellWalkable(nav, x, z))
    .map(([x, z]) => ({ x: x + 0.5, z: z + 0.5, d: Math.hypot(x - s.x, z - s.z) }))
    .sort((a, b) => a.d - b.d);
  const at = rooms.slice(2, 14).find((p) => reaches(house, s, p)) ?? rooms.find((p) => reaches(house, s, p));
  return at ? { ...base, targetX: at.x, targetZ: at.z } : null;
}

// --- Minute by minute ---------------------------------------------------------------------------------------------

const WATER = /swim|pool|float|bath|shower/;
const COSY = /fireplace|camp_fire|drink|tea|bath|shower|comfort_/;

/** One minute of weather for one body */
function feel(s: SimCharacter, g: Sky, out: boolean, minutes: number): { wet: number; warm: number } {
  let wet = s.wet ?? 0;
  let warm = s.warm ?? 0;
  const a = isActionRunning(s.currentAction) ? s.currentAction : null;
  const key = a ? `${a.id} ${a.furnitureId ?? ''} ${a.animation}` : '';
  const moving = !!a && /^(snowball|waterball|snowman|snowangel|puddle)_/.test(a.id);
  const rain = (g.weather ?? 'sunny') === 'rain';
  if (out && rain && !hasUmbrella(s)) wet += 1.4 * minutes;
  else wet -= (out && !rain && !isFrosty(g) ? 1.5 : /fireplace/.test(key) ? 3 : 0.6) * minutes;
  if (out && isFrosty(g) && !COSY.test(key)) warm -= (moving ? 0.12 : 0.5) * (wet > SOAKED ? 1.6 : 1) * (g.timeOfDay >= 20 || g.timeOfDay < 7 ? 1.4 : 1) * minutes;
  else if (out && isHot(g) && !WATER.test(key)) warm += (moving ? 0.1 : 0.45) * minutes;
  else {
    const back = (WATER.test(key) || COSY.test(key) ? 4 : 1.2) * minutes;
    warm = Math.abs(warm) <= back ? 0 : warm - Math.sign(warm) * back;
  }
  return { wet: Math.max(0, Math.min(100, wet)), warm: Math.max(-100, Math.min(100, warm)) };
}

export function weatherStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const { events } = res;
  const now = nowOf(state);
  const minutes = Math.floor(now * 60) - Math.floor(nowOf(prev) * 60);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const put = (s: SimCharacter) => (state = { ...state, sims: state.sims.map((o) => (o.id === s.id ? s : o)) });

  for (const s0 of res.state.sims) {
    const done = finishedAction(before.get(s0.id), s0, dt);
    if (!done) continue;
    const s = state.sims.find((o) => o.id === s0.id)!;
    const game = (['snowball', 'waterball'] as const).find((k) => done.id.startsWith(`${k}_`));
    if (game) {
      put({ ...withMood(s, 'happy', YARD_GAMES[game].mood, now, 5), ...(game === 'waterball' ? { warm: 0, wet: Math.max(s.wet ?? 0, 40) } : {}) });
      const other = done.targetSimId;
      // Once for the two of them
      if (other && s.id < other) state = { ...state, relationships: befriend(state.relationships, s.id, other, 5, now) };
    } else if (done.id.startsWith('puddle_')) put({ ...withMood(s, 'happy', 'Настрибались по калюжах', now, 4), wet: Math.min(100, (s.wet ?? 0) + 20) });
    else if (done.id.startsWith('comfort_')) put({ ...s, wet: 0, warm: 0, moodlets: s.moodlets?.filter((m) => !/^(Одяг промок наскрізь|Дуже холодно|Дуже спекотно)$/.test(m.label)) });
    else if (s.warm && /^(drink|brew)_/.test(done.id)) put({ ...s, warm: s.warm * 0.4 });
  }

  if (state.weatherNext === undefined) state = { ...state, weatherNext: rollWeather(state.day + 1) };
  if (minutes <= 0) return state === res.state ? res : { ...res, state };
  if (state.day !== prev.day && prev.weather === 'rain' && state.weather !== 'rain') state = { ...state, puddlesUntil: state.day * 24 + 12 };

  const house = getActiveHouse(state);
  for (const { id } of state.sims) {
    const s = state.sims.find((o) => o.id === id)!;
    if (s.isVisitor || isSmall(s)) continue;
    const out = !awayPlace(s) && isOutdoors(house, s);
    const f = feel(s, state, out, minutes);
    const [wet, warm] = [s.wet ?? 0, s.warm ?? 0];
    if (f.wet === wet && f.warm === warm) continue;
    let next: SimCharacter = { ...s, ...f };
    if (wet < SOAKED && f.wet >= SOAKED) {
      next = withMood(next, 'stressed', 'Одяг промок наскрізь', now, 3);
      events.push({ title: `💧 ${first(s)}: одяг промок`, subtitle: 'Час у дім: витертися й висохнути', kind: 'warning' });
    }
    if (warm > -EXTREME && f.warm <= -EXTREME) {
      next = withMood(next, 'stressed', 'Дуже холодно', now, 3);
      events.push({ title: `🥶 ${first(s)}: дуже холодно`, subtitle: 'Час у тепло: до каміна чи по гарячий чай', kind: 'warning' });
    }
    if (warm < EXTREME && f.warm >= EXTREME) {
      next = withMood(next, 'stressed', 'Дуже спекотно', now, 3);
      events.push({ title: `🥵 ${first(s)}: дуже спекотно`, subtitle: 'Час у тінь або в басейн', kind: 'warning' });
    }
    if (out && Math.abs(f.warm) >= EXTREME) next = { ...next, needs: { ...next.needs, energy: Math.max(0, next.needs.energy - 0.08 * minutes) } };
    // Whoever has nothing else to do takes care of it
    if (isFree(s) && (f.wet >= SOAKED || Math.abs(f.warm) >= EXTREME) && !state.venue && Math.random() < 0.2 * minutes) {
      const act = comfortAction(house, next);
      if (act) next = enqueueSimActions(next, [{ ...act, auto: true }], house, state.sims);
    }
    put(next);
  }

  // Once a day the young ones go out of their own accord
  if (!state.visitingFriendId && !state.party && state.yardPlayDay !== state.day && state.timeOfDay >= 9 && state.timeOfDay < 19 && Math.random() < 0.012 * minutes) {
    const well = (s: SimCharacter) => mayPlay(s) && isFree(s) && !s.isVisitor && Math.min(...Object.values(s.needs)) > 35 && (s.wet ?? 0) < 30 && Math.abs(s.warm ?? 0) < 30;
    const list = state.sims.filter(well);
    const lead = list.find(isYoung) ?? list.find((s) => s.traits.some((t) => t === 'active' || t === 'cheerful'));
    const game = yardGame(state);
    const mate = lead && list.find((o) => o.id !== lead.id && o.id !== state.selectedSimId);
    const inSnow = lead && lead.id !== state.selectedSimId && isFrosty(state) && (!mate || Math.random() < 0.5) ? playInSnow(state, lead, mate) : null;
    const played = inSnow ? inSnow : !lead || lead.id === state.selectedSimId ? null : game && mate ? startGame(state, game, lead.id, mate.id, true) : null;
    if (played) state = { ...played, yardPlayDay: state.day };
    else if (lead && isYoung(lead) && lead.id !== state.selectedSimId && puddlesLeft(state) > 0.4) {
      const act = puddleAction(state, lead);
      if (act) {
        put(enqueueSimActions(lead, [{ ...act, auto: true }], state.house, state.sims));
        state = { ...state, yardPlayDay: state.day };
      }
    }
  }
  return state === res.state ? res : { ...res, state };
}

/** What to wear and do today, for the calendar */
export function weatherAdvice(day: number, weather: WeatherType): string {
  const g = { day, timeOfDay: 13, weather };
  if (weather === 'snow') return 'Сніжить: торкніться снігу у дворі — сніговик, ангел і сніжки. Довго не мерзніть.';
  if (isFrosty(g)) return 'Морозно: одягайтеся тепліше й грійтеся біля каміна.';
  if (weather === 'rain') return 'Дощ: беріть парасольки, а діти полюбляють калюжі.';
  if (isHot(g)) return 'З 11 до 18 спека: рятують тінь, басейн і водяні кульки.';
  return 'Гарна погода, щоб побути надворі.';
}
