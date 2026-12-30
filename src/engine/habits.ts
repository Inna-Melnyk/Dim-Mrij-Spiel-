/**
 * Small things people do because they are who they are: the thrifty one puts out a lamp nobody needs,
 * the prankster gets the shower ready for the next one, the romantic one brings flowers. Once a day each,
 * and only when nothing else is going on.
 */
import { CATALOG_MAP } from '../data/catalog';
import type { GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter, SimEmotionId, TraitId } from '../types/game';
import { finishedAction, withMood } from './dailyLife';
import { getFurnitureCenterWorld, getRelationship, getSimEmotion, makePairKey, prepareActionStart, type SimulationStepResult } from './gameLogic';
import { awayPlace, isActionRunning } from './gameTime';
import { addMess } from './homeCare';
import { isUp } from './levels';
import { getSimAgeGroup } from './lifecycle';
import { findWalkableInteractionSpot, reachableFrom } from './pathfinding';
import { undisturbed } from './privacy';
import { computeRoomIds, roomIdAt } from './rooms';
import { isCouple } from './social';

interface Scene {
  s: SimCharacter;
  g: GameState;
  hour: number;
  mood: SimEmotionId;
  /** Others at home and awake */
  others: SimCharacter[];
  roomOf: (at: { x: number; z: number }) => number;
  /** Things on this lot this Sim can walk up to */
  things: (fits: (f: PlacedFurniture) => boolean) => PlacedFurniture[];
}
interface Plan {
  label: string;
  minutes: number;
  animation: SimAction['animation'];
  /** Said out loud when it begins */
  say?: string;
  thing?: PlacedFurniture;
  person?: SimCharacter;
  at?: { x: number; z: number };
  lookAt?: { x: number; z: number };
  effects?: SimAction['needEffects'];
  skill?: SimAction['skillGain'];
  after?: SimAction['selfMoodlet'];
}
interface Outcome {
  house?: HouseLayout;
  money?: number;
  relationships?: GameState['relationships'];
  /** Feelings of somebody else */
  moods?: Array<{ id: string; emotion: SimEmotionId; label: string; hours: number }>;
  say?: string;
  career?: number;
}
interface Habit {
  id: string;
  trait: TraitId;
  perHour: number;
  plan: (c: Scene) => Plan | null;
  done?: (c: Scene, a: SimAction) => Outcome;
}

const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const mood = (emotion: SimEmotionId, label: string, durationHours: number) => ({ emotion, label, durationHours });
const inRoom = (c: Scene, d = 7) =>
  c.others.filter((o) => c.roomOf(o) === c.roomOf(c.s) && Math.hypot(o.x - c.s.x, o.z - c.s.z) < d);
const sleeps = (s: SimCharacter) => isActionRunning(s.currentAction) && s.currentAction.animation === 'sleep';
const cells = (f: PlacedFurniture) => getFurnitureCenterWorld(f);

/** A lamp the player left on while nobody is in the room */
const wasted = (c: Scene) =>
  c.things((f) => f.lightMode === 'on' && /lamp|ceiling|pool/.test(f.catalogId) && !c.g.sims.some((o) => o.id !== c.s.id && c.roomOf(o) === c.roomOf(cells(f))));

/** A place in front of a window, and what is behind the glass */
function byWindow(c: Scene): Pick<Plan, 'at' | 'lookAt'> | null {
  const open = reachableFrom(c.g.house, c.s.x, c.s.z);
  const spots = c.g.house.walls
    .filter((w) => w.opening === 'window' && isUp(w.x) === isUp(c.s.x))
    .flatMap((w) => {
      const h = w.orientation === 'h';
      const [x, z] = [w.x + (h ? 0.5 : 0), w.z + (h ? 0 : 0.5)];
      const sides = [-1, 1].map((d) => ({ x: x + (h ? 0 : d * 0.5), z: z + (h ? d * 0.5 : 0) }));
      const inside = sides.filter((p) => c.roomOf(p) > 0);
      if (inside.length !== 1 || !open.has(`${Math.floor(inside[0].x)},${Math.floor(inside[0].z)}`)) return [];
      return [{ at: inside[0], lookAt: { x: 2 * x - inside[0].x, z: 2 * z - inside[0].z } }];
    });
  return pick(spots) ?? null;
}

/** Free minutes are few: with this most habits are seen every day */
const OFTEN = 2.5;

const HABITS: Habit[] = [
  {
    id: 'plants',
    trait: 'gardener',
    perHour: 0.5,
    plan: (c) => {
      const f = pick(c.things((o) => /plant_|flower|herb|decor_(cactus|ivy|geranium|trailing|sansevieria)/.test(o.catalogId)));
      return f ? { label: 'Шепоче рослинам', minutes: 10, animation: 'talk', thing: f, say: 'Рости велика!', effects: { fun: 14, comfort: 6 }, skill: { skill: 'gardening', xp: 10 } } : null;
    },
  },
  {
    id: 'quote',
    trait: 'bookworm',
    perHour: 0.5,
    plan: (c) => {
      const o = inRoom(c, 6)[0];
      return { label: 'Цитує улюблену книжку', minutes: 8, animation: 'talk', say: '«Усе починається з мрії…»', lookAt: o, effects: { fun: 12, social: o ? 10 : 0 }, skill: { skill: 'writing', xp: 8 } };
    },
  },
  {
    id: 'story',
    trait: 'cheerful',
    perHour: 0.5,
    plan: (c) =>
      inRoom(c, 5).length && c.mood !== 'sad' && c.mood !== 'angry'
        ? { label: 'Розповідає смішну історію', minutes: 12, animation: 'talk', say: 'А знаєте, що було?', lookAt: inRoom(c, 5)[0], effects: { fun: 14, social: 14 } }
        : null,
    done: (c) => ({ moods: inRoom(c, 6).map((o) => ({ id: o.id, emotion: 'happy' as const, label: 'Весела історія', hours: 2 })), say: 'Ха-ха!' }),
  },
  {
    id: 'window',
    trait: 'gloomy',
    perHour: 0.5,
    plan: (c) => {
      const at = byWindow(c);
      return at && { ...at, label: 'Зітхає біля вікна', minutes: 20, animation: 'idle', say: 'Ех…', effects: { comfort: 10, fun: 8 } };
    },
  },
  {
    id: 'kick',
    trait: 'hothead',
    perHour: 1.5,
    plan: (c) => {
      const f = pick(c.things((o) => !!o.broken));
      return f ? { label: 'Гримає на поламану річ', minutes: 5, animation: 'argue', thing: f, say: 'Та працюй уже!' } : null;
    },
    // Sometimes it even helps
    done: (c, a) =>
      Math.random() < 0.2
        ? { house: { ...c.g.house, furniture: c.g.house.furniture.map((f) => (f.instanceId === a.furnitureId ? { ...f, broken: undefined } : f)) }, say: 'О, запрацювало!' }
        : { say: 'Мотлох!' },
  },
  {
    id: 'grumble',
    trait: 'hothead',
    perHour: 0.25,
    plan: (c) =>
      Math.min(c.s.needs.hunger, c.s.needs.energy, c.s.needs.comfort) < 45
        ? { label: 'Бурчить на весь дім', minutes: 6, animation: 'argue', say: 'Усе не так!', after: mood('confident', 'Виговорено', 1) }
        : null,
  },
  {
    id: 'later',
    trait: 'lazy',
    perHour: 1,
    plan: (c) => {
      const m = c.g.house.mess?.find((o) => reachableFrom(c.g.house, c.s.x, c.s.z).has(`${Math.floor(o.x)},${Math.floor(o.z)}`));
      return m ? { label: 'Дивиться на безлад', minutes: 5, animation: 'idle', at: { x: m.x + 0.6, z: m.z }, lookAt: m, say: 'Потім приберу…', effects: { comfort: 6 } } : null;
    },
  },
  {
    id: 'yawn',
    trait: 'lazy',
    perHour: 0.4,
    plan: (c) => {
      const f = pick(c.things((o) => /^(sofa|loveseat|armchair)/.test(o.catalogId)));
      return f ? { label: 'Ледарює на дивані', minutes: 45, animation: 'sit', thing: f, say: 'Ще п’ять хвилин…', effects: { comfort: 34, energy: 8, fun: 8 } } : null;
    },
  },
  {
    id: 'rehearse',
    trait: 'ambitious',
    perHour: 0.5,
    plan: (c) => {
      if (!c.s.careerId || c.hour < 15) return null;
      const f = pick(c.things((o) => /mirror|vanity/.test(o.catalogId)));
      return { label: 'Репетирує виступ', minutes: 25, animation: 'talk', thing: f, say: 'Пані та панове!', skill: { skill: 'charisma', xp: 12 }, after: mood('confident', 'Готовність до роботи', 4) };
    },
    done: () => ({ career: 1.5 }),
  },
  {
    id: 'lights',
    trait: 'thrifty',
    perHour: 4,
    plan: (c) => {
      const f = wasted(c)[0];
      return f ? { label: 'Вимикає зайве світло', minutes: 2, animation: 'idle', thing: f, say: 'Гроші ж горять!' } : null;
    },
    done: (c, a) => ({ house: { ...c.g.house, furniture: c.g.house.furniture.map((f) => (f.instanceId === a.furnitureId ? { ...f, lightMode: undefined } : f)) } }),
  },
  {
    id: 'count',
    trait: 'thrifty',
    perHour: 0.25,
    plan: (c) => (c.hour > 17 ? { label: 'Перераховує заощадження', minutes: 15, animation: 'idle', say: 'Копійка до копійки', effects: { fun: 12 } } : null),
    done: () => {
      const found = 3 + Math.floor(Math.random() * 10);
      return { money: found, say: `+§${found}` };
    },
  },
  {
    id: 'stars',
    trait: 'owl',
    perHour: 1,
    plan: (c) => {
      if (c.hour < 21.5 && c.hour > 2) return null;
      const at = byWindow(c);
      return at && { ...at, label: 'Милується нічним небом', minutes: 25, animation: 'idle', say: 'Яка ніч!', effects: { fun: 22, comfort: 8 } };
    },
  },
  {
    id: 'call',
    trait: 'friendly',
    perHour: 0.35,
    plan: (c) =>
      c.hour > 9 && c.hour < 21 ? { label: 'Телефонує знайомим', minutes: 18, animation: 'talk', say: 'Привіт! Як справи?', effects: { social: 34, fun: 8 }, after: mood('happy', 'Тепла розмова', 2) } : null,
  },
  {
    id: 'flowers',
    trait: 'romantic',
    perHour: 0.6,
    plan: (c) => {
      const love = c.others.find((o) => !undisturbed(c.g.house, o) && isCouple(getRelationship(c.g.relationships, c.s.id, o.id)));
      return love ? { label: `Дарує квіти: ${love.name.split(' ')[0]}`, minutes: 5, animation: 'flirt', person: love, say: 'Це тобі 💐', effects: { social: 16 } } : null;
    },
    done: (c, a) => ({
      relationships: warmer(c, a.targetSimId!, 5, 6),
      moods: [{ id: a.targetSimId!, emotion: 'romantic', label: 'Квіти від коханої людини', hours: 5 }],
    }),
  },
  {
    id: 'look_in',
    trait: 'family',
    perHour: 0.6,
    plan: (c) => {
      const kid = c.g.sims.find(
        (o) => o.id !== c.s.id && !o.isVisitor && !awayPlace(o) && ['infant', 'toddler', 'child'].includes(getSimAgeGroup(o)) && !undisturbed(c.g.house, o) && isUp(o.x) === isUp(c.s.x)
      );
      return kid && !['child', 'toddler'].includes(getSimAgeGroup(c.s))
        ? { label: `Зазирає, як там ${kid.name.split(' ')[0]}`, minutes: 5, animation: 'idle', at: { x: kid.x + 0.9, z: kid.z }, lookAt: kid, person: kid, say: 'Усе гаразд?', after: mood('happy', 'Дитина поруч', 2) }
        : null;
    },
    done: (_, a) => ({ moods: [{ id: a.targetSimId!, emotion: 'happy', label: 'Про мене дбають', hours: 3 }] }),
  },
  {
    id: 'prank',
    trait: 'mischief',
    perHour: 0.5,
    plan: (c) => {
      if (c.others.length < 1) return null;
      const f = pick(c.things((o) => /^(shower_|vanity_sink|toilet_)/.test(o.catalogId) && !o.prankBy));
      return f ? { label: 'Готує капость', minutes: 6, animation: 'idle', thing: f, say: 'Хі-хі!', effects: { fun: 16 } } : null;
    },
    done: (c, a) => ({ house: { ...c.g.house, furniture: c.g.house.furniture.map((f) => (f.instanceId === a.furnitureId ? { ...f, prankBy: c.s.id } : f)) } }),
  },
  {
    id: 'muse',
    trait: 'creative',
    perHour: 0.3,
    plan: () => ({ label: 'Ловить натхнення', minutes: 12, animation: 'idle', say: 'О! Ідея!', effects: { fun: 10 }, skill: { skill: 'creativity', xp: 10 }, after: mood('excited', 'Натхнення', 4) }),
  },
  {
    id: 'taste',
    trait: 'foodie',
    perHour: 0.5,
    plan: (c) => {
      const f = pick(c.things((o) => /fridge|stove/.test(o.catalogId) && !o.broken));
      return f && c.s.needs.hunger < 85 ? { label: 'Куштує потрошку', minutes: 5, animation: 'eat', thing: f, say: 'Ммм… ще б базиліку', effects: { hunger: 9, fun: 10 }, skill: { skill: 'cooking', xp: 8 } } : null;
    },
  },
  {
    id: 'squats',
    trait: 'active',
    perHour: 0.4,
    plan: (c) =>
      c.hour > 6 && c.hour < 21 && c.s.needs.energy > 45
        ? { label: 'Присідає просто посеред кімнати', minutes: 12, animation: 'workout', say: 'Раз-два!', effects: { fun: 12, energy: -4 }, skill: { skill: 'fitness', xp: 14 } }
        : null,
  },
  {
    id: 'puzzle',
    trait: 'genius',
    perHour: 0.35,
    plan: () => ({ label: 'Рахує щось подумки', minutes: 14, animation: 'idle', say: 'Якщо ікс у квадраті…', effects: { fun: 12 }, skill: { skill: 'logic', xp: 14 } }),
  },
  {
    id: 'dust',
    trait: 'neat',
    perHour: 0.5,
    plan: (c) => {
      const f = pick(c.things((o) => /shelf|console|dresser|table|desk|piano/.test(o.catalogId)));
      return f ? { label: 'Протирає пил', minutes: 8, animation: 'wash', thing: f, effects: { fun: 8, comfort: 10 }, skill: { skill: 'handiness', xp: 6 } } : null;
    },
  },
  {
    id: 'drop',
    trait: 'messy',
    perHour: 0.3,
    plan: () => ({ label: 'Кидає речі де попало', minutes: 2, animation: 'idle', say: 'Хай лежить', effects: { comfort: 6 } }),
    done: (c) => ({ house: addMess(c.g.house, 'crumbs', c.s.x, c.s.z) }),
  },
  {
    id: 'bird',
    trait: 'animals',
    perHour: 0.35,
    plan: (c) => {
      const at = c.hour > 6 && c.hour < 20 ? byWindow(c) : null;
      return at && { ...at, label: 'Стежить за пташкою', minutes: 15, animation: 'idle', say: 'Синичка!', effects: { fun: 18 } };
    },
  },
];

function warmer(c: Scene, other: string, friendship: number, romance: number): GameState['relationships'] {
  const key = makePairKey(c.s.id, other);
  return c.g.relationships.map((r) =>
    r.pairKey === key ? { ...r, friendship: Math.min(100, r.friendship + friendship), romance: Math.min(100, r.romance + romance) } : r
  );
}

const ID = /^way_([a-z_]+)_\d+$/;

export function habitsStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let g = res.state;
  if (g.visitingFriendId) return res;
  const { feedbacks } = res;
  const now = g.day * 24 + g.timeOfDay;
  const minute = Math.floor(now * 60) !== Math.floor((prev.day * 24 + prev.timeOfDay) * 60);
  const old = new Map(prev.sims.map((s) => [s.id, s]));
  let ids: Uint8Array | undefined;
  const roomOf = (at: { x: number; z: number }) => roomIdAt((ids ??= computeRoomIds(g.house.walls, g.house.floorTiles)), at.x, at.z);
  const say = (s: SimCharacter, text: string, color = '#fde68a') =>
    feedbacks.push({ id: `fb_way_${s.id}_${now.toFixed(3)}_${feedbacks.length}`, worldX: s.x, worldY: 2.15, worldZ: s.z, text, color, createdAt: performance.now() });
  const put = (s: SimCharacter) => (g = { ...g, sims: g.sims.map((o) => (o.id === s.id ? s : o)) });
  const sceneOf = (s: SimCharacter): Scene => {
    let open: Set<string> | undefined;
    return {
      s,
      g,
      hour: g.timeOfDay,
      mood: getSimEmotion(s, now).id,
      others: g.sims.filter((o) => o.id !== s.id && !awayPlace(o) && !o.isBurglar && !sleeps(o) && !['newborn', 'infant'].includes(getSimAgeGroup(o))),
      roomOf,
      things: (fits) =>
        g.house.furniture.filter((f) => {
          if (!fits(f) || !CATALOG_MAP[f.catalogId] || isUp(f.gridX) !== isUp(s.x)) return false;
          if (g.sims.some((o) => o.id !== s.id && o.currentAction?.furnitureId === f.instanceId)) return false;
          const at = findWalkableInteractionSpot(g.house, f, s.x, s.z);
          return (open ??= reachableFrom(g.house, s.x, s.z)).has(`${Math.floor(at.x)},${Math.floor(at.z)}`);
        }),
    };
  };

  for (const { id } of res.state.sims) {
    let s = g.sims.find((o) => o.id === id)!;
    const stage = getSimAgeGroup(s);
    if (s.isNanny || s.isDaycareTeacher || s.isDoctor || s.isBurglar || s.customer || s.venueRole || ['newborn', 'infant', 'toddler'].includes(stage)) continue;

    const done = finishedAction(old.get(id), s, dt);
    if (done) {
      // The next one finds out what the prankster has been up to
      const trap = done.furnitureId && !done.id.startsWith('way_') ? g.house.furniture.find((f) => f.instanceId === done.furnitureId && f.prankBy && f.prankBy !== id) : undefined;
      if (trap) {
        const laughs = s.traits.some((t) => t === 'cheerful' || t === 'mischief') || Math.random() < 0.4;
        s = laughs ? withMood(s, 'excited', 'Оце так розіграш', now, 2) : withMood(s, 'angry', 'Хтось підстроїв капость', now, 1.5);
        say(s, laughs ? 'Ха, спіймали!' : 'Хто це зробив?!', laughs ? '#fde68a' : '#fb923c');
        put(s);
        const joker = g.sims.find((o) => o.id === trap.prankBy);
        if (joker) put(withMood(joker, 'excited', 'Капость удалася', now, 3));
        g = { ...g, house: { ...g.house, furniture: g.house.furniture.map((f) => (f === trap ? { ...f, prankBy: undefined } : f)) } };
        s = g.sims.find((o) => o.id === id)!;
      }
      const habit = HABITS.find((h) => h.id === ID.exec(done.id)?.[1]);
      const out = habit?.done?.(sceneOf(s), done);
      if (out) {
        if (out.say) say(s, out.say);
        if (out.career && s.careerId) put({ ...s, careerPerformance: Math.min(100, (s.careerPerformance ?? 0) + out.career) });
        g = { ...g, house: out.house ?? g.house, money: g.money + (out.money ?? 0), relationships: out.relationships ?? g.relationships };
        for (const m of out.moods ?? []) {
          const o = g.sims.find((x) => x.id === m.id);
          if (o) put(withMood(o, m.emotion, m.label, now, m.hours));
        }
      }
    }

    s = g.sims.find((o) => o.id === id)!;
    // Behind a closed door somebody takes their time
    if (minute && s.waitsFor && s.traits.includes('hothead') && !(s.ways?.day === g.day && s.ways.ids.includes('knock')) && now - (s.waitsSince ?? now) > 0.15) {
      say(s, 'Скільки можна?!', '#fb923c');
      put({ ...withMood(s, 'angry', 'Довго чекати', now, 1), ways: seen(s, g.day, 'knock') });
      continue;
    }
    if (!minute || s.isVisitor || awayPlace(s) || s.currentAction || s.actionQueue?.length || s.path?.length) continue;
    if (s.needs.bladder < 30 || s.needs.energy < 20 || s.needs.hunger < 25) continue;
    for (const h of HABITS) {
      if (!s.traits.includes(h.trait) || (s.ways?.day === g.day && s.ways.ids.includes(h.id)) || Math.random() > (h.perHour * OFTEN) / 60) continue;
      const p = h.plan(sceneOf(s));
      if (!p) continue;
      const spot = p.thing ? findWalkableInteractionSpot(g.house, p.thing, s.x, s.z) : p.person && !p.at ? beside(s, p.person) : (p.at ?? s);
      const act: SimAction = {
        id: `way_${h.id}_${Math.floor(now * 1000)}`,
        label: p.label,
        furnitureId: p.thing?.instanceId,
        lookAt: p.lookAt && { x: p.lookAt.x, z: p.lookAt.z },
        targetSimId: p.person?.id,
        targetX: spot.x,
        targetZ: spot.z,
        durationSec: p.minutes,
        elapsedSec: 0,
        needEffects: p.effects ?? {},
        skillGain: p.skill,
        pace: 0.4,
        animation: p.animation,
        selfMoodlet: p.after,
        auto: true,
      };
      const prep = prepareActionStart(s, act, g.house, g.sims);
      if (prep.action.id.startsWith('unreachable')) continue;
      if (p.say) say(s, p.say);
      put({ ...s, currentAction: prep.action, targetX: prep.targetX, targetZ: prep.targetZ, path: prep.path, ways: seen(s, g.day, h.id) });
      break;
    }
  }
  return g === res.state ? res : { ...res, state: g };
}

const seen = (s: SimCharacter, day: number, id: string) => ({ day, ids: [...(s.ways?.day === day ? s.ways.ids : []), id] });

function beside(s: SimCharacter, o: SimCharacter) {
  const d = Math.hypot(s.x - o.x, s.z - o.z) || 1;
  return { x: o.x + ((s.x - o.x) / d) * 0.85, z: o.z + ((s.z - o.z) / d) * 0.85 };
}
