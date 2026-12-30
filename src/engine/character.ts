/**
 * What a character makes of a Sim: how they spend free time, how they feel without any reason from
 * outside, how a mood changes their pace and what they agree to do.
 */
import { ageAllows } from './ageRules';
import { CATALOG_MAP } from '../data/catalog';
import { FeelingId, FEELINGS, MOOD_ACTS, MoodAct, TOPIC_HABITS, TRAIT_IDS, TRAITS } from '../data/traits';
import {
  FurnitureInteraction,
  GameState,
  HouseLayout,
  PlacedFurniture,
  SimAction,
  SimCharacter,
  SimEmotionId,
  SimNeeds,
  SocialInteractionDef,
  TraitId,
} from '../types/game';
import { finishedAction, leavesWithin, withMood } from './dailyLife';
import { getRelationship, getSimEmotion, SimulationStepResult } from './gameLogic';
import { awayPlace, isActionRunning } from './gameTime';
import { findPathWorld, pickRandomWalkablePoint } from './pathfinding';
import { addMess } from './homeCare';
import { areBloodRelatives, canSimsRomance, getSimAgeGroup } from './lifecycle';
import { petAction } from './pets';
import { computeRoomIds, roomIdAt } from './rooms';
import { festiveNow } from './holidays';
import { offeredNow } from './lake';
import { seasonOf } from './seasons';
import { getPersonality, isCouple } from './social';

export const has = (s: Pick<SimCharacter, 'traits'>, t: TraitId): boolean => s.traits.includes(t);

// --- Choosing a character ------------------------------------------------------------------------------

export const MAX_TRAITS = 3;
export const goesWith = (t: TraitId, others: TraitId[]): boolean =>
  !others.some((o) => o === t || TRAITS[t].against?.includes(o));

/** `n` traits that can live in one person, those in `first` included */
export function someTraits(n: number, first: TraitId[] = [], random: () => number = Math.random): TraitId[] {
  const out = [...first];
  while (out.length < n) {
    const free = TRAIT_IDS.filter((t) => goesWith(t, out));
    out.push(free[Math.floor(random() * free.length)]);
  }
  return out;
}

/** The player taps a trait: it goes, or comes instead of its opposite */
export function toggleTrait(traits: TraitId[], t: TraitId): TraitId[] {
  if (traits.includes(t)) return traits.length > 1 ? traits.filter((x) => x !== t) : traits;
  const next = [...traits.filter((x) => !TRAITS[t].against?.includes(x)), t];
  return next.length > MAX_TRAITS ? traits : next;
}

// --- Numbers -------------------------------------------------------------------------------------------

/** How fast needs drop because of the character */
export function traitDecay(s: SimCharacter, timeOfDay: number): Partial<Record<keyof SimNeeds, number>> {
  const out: Partial<Record<keyof SimNeeds, number>> = {};
  for (const t of s.traits)
    for (const [k, v] of Object.entries(TRAITS[t]?.decay ?? {})) out[k as keyof SimNeeds] = (out[k as keyof SimNeeds] ?? 1) * v;
  if (has(s, 'owl') && (timeOfDay >= 20 || timeOfDay < 4)) out.energy = (out.energy ?? 1) * 0.4;
  return out;
}

const MOOD_PACE: Partial<Record<SimEmotionId, number>> = {
  angry: 1.2,
  excited: 1.14,
  stressed: 1.1,
  confident: 1.04,
  romantic: 0.92,
  lonely: 0.9,
  bored: 0.86,
  sad: 0.78,
};
/** Walking speed, 1 = ordinary */
export function paceOf(s: SimCharacter, mood: SimEmotionId): number {
  const own = has(s, 'lazy') ? 0.88 : has(s, 'active') ? 1.08 : 1;
  return Math.max(0.68, Math.min(1.3, (MOOD_PACE[mood] ?? 1) * own * (s.needs.energy < 20 ? 0.85 : 1)));
}

// --- What they agree to --------------------------------------------------------------------------------

/** Why a Sim in this mood will not do it, or null */
export function moodLock(mood: SimEmotionId, def: Pick<SocialInteractionDef, 'tone' | 'isBellyTalk'>): string | null {
  if (mood === 'angry' && (def.tone === 'romantic' || def.tone === 'funny') && !def.isBellyTalk) return 'Надто сердитий настрій';
  if (mood === 'sad' && def.tone === 'funny') return 'Зараз не до жартів';
  return null;
}
/** Some things are only said in a certain mood or by certain people */
export const wouldSay = (s: SimCharacter, mood: SimEmotionId, def: SocialInteractionDef): boolean =>
  (!def.needsMood || def.needsMood === mood) && (!def.needsTrait || has(s, def.needsTrait));
/** Lazy people and sport */
export const sportLock = (s: SimCharacter, it: Pick<FurnitureInteraction, 'skillGain'>): string | null =>
  has(s, 'lazy') && it.skillGain?.skill === 'fitness' && s.needs.energy < 55 ? 'Лінується' : null;

export const moodActsFor = (s: SimCharacter, mood: SimEmotionId): MoodAct[] =>
  getSimAgeGroup(s) === 'toddler' ? [] : MOOD_ACTS.filter((a) => a.mood === mood);

export function moodAction(act: MoodAct, s: SimCharacter): SimAction {
  return {
    id: `${act.id}_${Date.now()}`,
    label: act.label,
    targetX: s.x,
    targetZ: s.z,
    durationSec: act.minutes,
    elapsedSec: 0,
    needEffects: act.needEffects,
    animation: act.animation,
    selfMoodlet: act.after,
  };
}

// --- Free time -----------------------------------------------------------------------------------------

const LOUD = /drums?|piano|guitar|karaoke|stereo|treadmill|run_workout/;
const WET = /swim|pool|dive|ride_slide|ride_ring|lie_mattress/;

/** On the lawn in front of the house */
const LOT_YARD = { x: 2.5, z: 10.5 };
/** Pastimes that need nothing at all */
const SOLO: Array<{
  trait: TraitId;
  id: string;
  outside?: boolean;
  act: Pick<SimAction, 'label' | 'durationSec' | 'needEffects' | 'animation' | 'skillGain' | 'statKey'>;
}> = [
  {
    trait: 'active',
    id: 'self_jog_workout',
    outside: true,
    act: {
      label: 'Робить зарядку',
      durationSec: 30,
      needEffects: { fun: 18, energy: -6, hygiene: -8 },
      animation: 'workout',
      skillGain: { skill: 'fitness', xp: 0 },
      statKey: 'workoutsDone',
    },
  },
  {
    trait: 'cheerful',
    id: 'self_dance',
    act: { label: 'Танцює для себе', durationSec: 20, needEffects: { fun: 26, energy: -4 }, animation: 'dance' },
  },
  {
    trait: 'creative',
    id: 'self_sing',
    act: {
      label: 'Наспівує мелодію',
      durationSec: 20,
      needEffects: { fun: 20 },
      animation: 'play',
      skillGain: { skill: 'music', xp: 0 },
    },
  },
  {
    trait: 'gloomy',
    id: 'self_sky_gaze',
    outside: true,
    act: { label: 'Дивиться в небо', durationSec: 40, needEffects: { fun: 18, comfort: 12 }, animation: 'stargaze' },
  },
];

export type Pastime = { f: PlacedFurniture; it: FurnitureInteraction } | { act: SimAction };

/** Something this Sim likes to do when nothing is urgent */
export function pastime(
  s: SimCharacter,
  g: Pick<GameState, 'sims' | 'day' | 'timeOfDay' | 'weather' | 'pets' | 'fest'>,
  house: HouseLayout,
  fits: (catalogId: string) => boolean,
  random: () => number = Math.random
): Pastime | null {
  const night = g.timeOfDay >= 22 || g.timeOfDay < 7;
  const rain = g.weather === 'rain' || g.weather === 'snow';
  if (has(s, 'animals') && random() < 0.55) {
    const near = (g.pets ?? []).filter((p) => !p.away && p.act?.id !== 'sleep');
    if (near.length)
      return { act: petAction(near[Math.floor(random() * near.length)], random() < 0.6 ? 'stroke' : 'play', g.day) };
  }
  const solo = SOLO.find((x) => has(s, x.trait));
  if (solo && random() < 0.35 && !(solo.outside && (rain || night)))
    return {
      act: {
        ...solo.act,
        id: `${solo.id}_${Date.now()}`,
        targetX: solo.outside ? LOT_YARD.x + random() * 6 : s.x,
        targetZ: solo.outside ? LOT_YARD.z : s.z,
        elapsedSec: 0,
        pace: 0.4,
      },
    };
  const likes = getPersonality(s).likes;
  const festive = festiveNow(g, s.id);
  const options: Array<{ f: PlacedFurniture; it: FurnitureInteraction; w: number }> = [];
  for (const f of house.furniture) {
    const item = CATALOG_MAP[f.catalogId];
    if (!item || item.isEasel || item.isGardenBed || !fits(f.catalogId)) continue;
    if (g.sims.some((o) => o.id !== s.id && o.currentAction?.furnitureId === f.instanceId)) continue;
    const outside = !house.floorTiles[`${f.gridX},${f.gridZ}`];
    if (outside && (rain || night)) continue;
    for (const it of item.interactions) {
      if (!ageAllows(s, f.catalogId, it.id, true)) continue;
      if (!offeredNow(f.catalogId, it.id, g.day)) continue;
      if (WET.test(it.id) && seasonOf(g.day) !== 'summer') continue;
      if (LOUD.test(it.id) && night) continue;
      if ((it.moneyDelta ?? 0) < 0 || (it.needEffects.energy ?? 0) < -s.needs.energy / 3) continue;
      if ((it.needEffects.hunger ?? 0) > 20 && s.needs.hunger > 75) continue;
      const own = s.traits.filter((t) => TRAITS[t]?.habits?.test(it.id)).length;
      const topic = likes.some((t) => TOPIC_HABITS[t].test(it.id)) ? 1 : 0;
      const today = festive.some((re) => re.test(it.id)) ? 12 : 0;
      if (own + topic + today) options.push({ f, it, w: own * 4 + topic + today });
    }
  }
  let roll = random() * options.reduce((n, o) => n + o.w, 0);
  for (const o of options) if ((roll -= o.w) <= 0) return { f: o.f, it: o.it };
  return null;
}

// --- Minute by minute ----------------------------------------------------------------------------------

const NEGATIVE: SimEmotionId[] = ['angry', 'sad', 'stressed'];
/** How long a new feeling lasts for this character */
function lasts(s: SimCharacter, e: SimEmotionId): number {
  if (e === 'angry' && has(s, 'hothead')) return 1.6;
  if (e === 'sad' && has(s, 'gloomy')) return 1.5;
  return NEGATIVE.includes(e) && has(s, 'cheerful') ? 0.5 : 1;
}

const short = (label: string, targetX: number, targetZ: number, minutes: number, id: string): SimAction => ({
  id: `${id}_${Date.now()}`,
  label,
  targetX,
  targetZ,
  durationSec: minutes,
  elapsedSec: 0,
  needEffects: {},
  animation: 'idle',
});

export function characterStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  const g = res.state;
  if (g.visitingFriendId) return res;
  const { events, feedbacks } = res;
  const now = g.day * 24 + g.timeOfDay;
  const minute = Math.floor(now * 60) !== Math.floor((prev.day * 24 + prev.timeOfDay) * 60);
  const old = new Map(prev.sims.map((s) => [s.id, s]));
  let house = g.house;
  let sims = g.sims;
  const say = (s: SimCharacter, text: string, color: string) =>
    feedbacks.push({
      id: `fb_char_${s.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      worldX: s.x,
      worldY: 2.15,
      worldZ: s.z,
      text,
      color,
      createdAt: performance.now(),
    });

  let rooms: ReturnType<typeof computeRoomIds> | undefined;
  const roomOf = (s: { x: number; z: number }) => {
    rooms ??= computeRoomIds(g.house.walls, g.house.floorTiles);
    return roomIdAt(rooms, s.x, s.z);
  };
  const near = (a: SimCharacter, b: { x: number; z: number }, d: number) =>
    Math.hypot(a.x - b.x, a.z - b.z) <= d && roomOf(a) === roomOf(b);
  const here = sims.filter((s) => !awayPlace(s) && !s.isBurglar);

  sims = sims.map((s0) => {
    let s = s0;
    if (s.isVisitor || s.isNanny || s.isDaycareTeacher) return s;
    const stage = getSimAgeGroup(s);
    if (stage === 'newborn' || stage === 'infant') return s;
    const before = old.get(s.id);
    // Clothes the player asked for last until bedtime
    if (s.wears && s.currentAction?.animation === 'sleep' && s.currentAction.elapsedSec > 0) s = { ...s, wears: undefined };

    // Feelings last as long as the character lets them
    const known = new Set(before?.moodlets?.map((m) => m.id));
    if (s.moodlets?.some((m) => !known.has(m.id) && lasts(s, m.emotion) !== 1))
      s = {
        ...s,
        moodlets: s.moodlets.map((m) =>
          known.has(m.id) ? m : { ...m, expiresAtDayTime: now + (m.expiresAtDayTime - now) * lasts(s, m.emotion) }
        ),
      };

    const done = finishedAction(before, s, dt);
    if (done) {
      const put = /^dress_(auto|day|sleep|sport|party|winter)_/.exec(done.id)?.[1];
      if (put) s = { ...s, wears: put === 'auto' ? undefined : (put as SimCharacter['wears']) };
      const mood = MOOD_ACTS.find((a) => done.id.startsWith(`${a.id}_`));
      const clears = mood?.clears ?? (done.id.startsWith('self_breathe') ? (['angry', 'stressed'] as SimEmotionId[]) : null);
      if (clears) s = { ...s, moodlets: s.moodlets?.filter((m) => !clears.includes(m.emotion)) };
      const kitchen =
        done.hobbyKind === 'eat_meal' ||
        done.hobbyKind === 'cook_prep' ||
        /^(wash_dishes|make_smoothie|make_latte)/.test(done.id);
      if (has(s, 'messy') && kitchen && Math.random() < 0.5) house = addMess(house, 'crumbs', s.x, s.z);
      if (has(s, 'clumsy') && kitchen && Math.random() < 0.18) {
        house = addMess(house, 'crumbs', s.x, s.z);
        s = withMood(s, 'stressed', 'Розбита тарілка', now, 1);
        say(s, 'Дзень! Тарілка розбилася', '#fb923c');
      }
      if (has(s, 'foodie') && done.hobbyKind === 'eat_meal') s = feel(s, 'tasty', g.day, now);
      // One more hour under the blanket
      if (
        has(s, 'lazy') &&
        done.animation === 'sleep' &&
        done.durationSec > 200 &&
        done.furnitureId &&
        !s.currentAction &&
        !s.actionQueue?.length &&
        !leavesWithin(s, g.day, g.timeOfDay, 3) &&
        s.needs.bladder > 20 &&
        s.needs.hunger > 20
      )
        s = {
          ...s,
          currentAction: {
            ...done,
            id: `lie_in_${Date.now()}`,
            label: 'Ніжиться в ліжку',
            elapsedSec: 0,
            durationSec: 75,
            needEffects: { comfort: 25 },
            auto: true,
          },
          targetX: s.x,
          targetZ: s.z,
          path: [],
        };
    }
    if (!minute || awayPlace(s)) return s;

    const act = s.currentAction;
    const asleep = isActionRunning(act) && act.animation === 'sleep';
    if (asleep) return s;
    const chance = (perHour: number) => Math.random() < perHour / 60;

    // Two left feet
    if (
      has(s, 'clumsy') &&
      (s.path?.length ?? 0) > 1 &&
      !act?.id.startsWith('stumble') &&
      !s.carryingProp &&
      Math.random() < 0.012
    ) {
      return {
        ...s,
        currentAction: short('Ой!', s.x, s.z, 3, 'stumble'),
        actionQueue: act ? [{ ...act, elapsedSec: 0 }, ...(s.actionQueue ?? [])] : (s.actionQueue ?? []),
        path: [],
        targetX: s.x,
        targetZ: s.z,
      };
    }

    const others = here.filter((o) => o.id !== s.id);
    const calm = !s.moodlets?.some((m) => m.expiresAtDayTime > now);
    const feeling = (id: FeelingId, ok: () => boolean, perHour = 1.2) => {
      if (
        (calm || id === 'suspicion') &&
        has(s, FEELINGS[id].trait) &&
        !(s.felt?.day === g.day && s.felt.ids.includes(id)) &&
        chance(perHour) &&
        ok()
      )
        s = feel(s, id, g.day, now);
    };
    const { timeOfDay: h } = g;
    feeling('bright', () => h > 7 && h < 18, 0.35);
    feeling('blue', () => h > 9, 0.12 * (g.weather === 'rain' ? 3 : 1));
    feeling('crowd', () => others.filter((o) => near(s, o, 6)).length >= 3, 3);
    feeling('mess', () => (house.mess?.length ?? 0) >= 2, 2);
    feeling('tidy', () => !house.mess?.length && h > 9, 0.25);
    feeling(
      'kin',
      () =>
        others.filter((o) => near(s, o, 7) && areBloodRelatives(s, o, getRelationship(g.relationships, s.id, o.id))).length >= 1
    );
    feeling('poor', () => g.money < 600);
    feeling('morning', () => h >= 5.5 && h < 9, 2);
    feeling('night', () => h >= 21, 2);
    feeling('pet', () => (g.pets ?? []).some((p) => !p.away && near(s, p, 4)), 2);
    feeling('garden', () => !g.house.floorTiles[`${Math.floor(s.x)},${Math.floor(s.z)}`] && g.weather !== 'rain', 2);
    feeling('broken', () => house.furniture.some((f) => f.broken));
    feeling('career', () => (s.careerPerformance ?? 0) >= 70, 0.3);
    feeling('dreamy', () => g.relationships.some((r) => (r.simAId === s.id || r.simBId === s.id) && r.romance >= 40), 0.25);

    const idle = !s.currentAction && !s.actionQueue?.length && !(s.path?.length ?? 0) && stage !== 'toddler';

    // Keeps an eye on the one they love
    if (has(s, 'jealous')) {
      const mateId = g.relationships
        .filter((r) => isCouple(r) && (r.simAId === s.id || r.simBId === s.id))
        .map((r) => (r.simAId === s.id ? r.simBId : r.simAId))[0];
      const mate = here.find((o) => o.id === mateId);
      const talk = mate && here.find((o) => o.id !== s.id && (pairOf(mate, o) || pairOf(o, mate)));
      if (mate && talk && canSimsRomance(mate, talk, getRelationship(g.relationships, mate.id, talk.id)) && near(s, mate, 9)) {
        feeling('suspicion', () => true, 12);
        if (idle && Math.random() < 0.25) {
          const d = Math.hypot(s.x - mate.x, s.z - mate.z) || 1;
          const reach = Math.min(d, 1.9);
          return {
            ...s,
            currentAction: {
              ...short(
                `Стежить: ${mate.name.split(' ')[0]}`,
                mate.x + ((s.x - mate.x) / d) * reach,
                mate.z + ((s.z - mate.z) / d) * reach,
                10,
                'spy'
              ),
              lookAt: { x: mate.x, z: mate.z },
            },
            targetX: mate.x + ((s.x - mate.x) / d) * reach,
            targetZ: mate.z + ((s.z - mate.z) / d) * reach,
            path: [],
          };
        }
      }
    }

    // Too many people: off to somewhere quiet
    if (idle && has(s, 'loner') && others.filter((o) => near(s, o, 4)).length >= 2 && chance(12)) {
      for (let i = 0; i < 8; i++) {
        const quiet = pickRandomWalkablePoint(g.house, s.x, s.z);
        if (!quiet || roomOf(quiet) === roomOf(s)) continue;
        const path = findPathWorld(g.house, s.x, s.z, quiet.x, quiet.z);
        if (!path.length) continue;
        return {
          ...s,
          currentAction: { ...short('Шукає тиші', quiet.x, quiet.z, 1, 'quiet'), isWalkOnly: true, auto: true },
          targetX: quiet.x,
          targetZ: quiet.z,
          path,
        };
      }
    }

    // A mood wants out
    if (idle && s.needs.bladder > 30 && s.needs.energy > 15) {
      const mood = getSimEmotion(s, now).id;
      const own =
        (mood === 'angry' && has(s, 'hothead')) ||
        (mood === 'happy' && has(s, 'cheerful')) ||
        (mood === 'romantic' && has(s, 'romantic')) ||
        (mood === 'sad' && has(s, 'gloomy'));
      const urge = moodActsFor(s, mood)[0];
      if (urge && chance(mood === 'happy' && !own ? 0.12 : own ? 1.2 : 0.6))
        return { ...s, currentAction: { ...moodAction(urge, s), auto: true } };
    }
    return s;
  });

  return { ...res, events, feedbacks, state: { ...g, house, sims } };
}

const pairOf = (a: SimCharacter, b: SimCharacter) =>
  isActionRunning(a.currentAction) && a.currentAction.socialPayload?.targetSimId === b.id;

/** Remembers the day, so that it happens once */
function feel(s: SimCharacter, id: FeelingId, day: number, now: number): SimCharacter {
  if (s.felt?.day === day && s.felt.ids.includes(id)) return s;
  const f = FEELINGS[id];
  const ids = s.felt?.day === day ? s.felt.ids : [];
  return { ...withMood(s, f.emotion, f.label, now, f.hours), felt: { day, ids: [...ids, id] } };
}
