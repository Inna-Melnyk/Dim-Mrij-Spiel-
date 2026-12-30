/**
 * How relationships grow: every Sim has interests and views, likeness makes it easier, a day only
 * holds so much closeness, and each romantic step has its conditions. Pure rules for tick and UI.
 */
import {
  FamilyRoleId,
  LifespanMode,
  SimCharacter,
  SimEmotionId,
  SimRelationship,
  SocialInteractionDef,
  TopicId,
  TraitId,
} from '../types/game';
import { TRAITS } from '../data/traits';
import { skillLock, socialBoost } from './skills';
import { AGE_STAGE_META, areBloodRelatives, canSimsRomance, getSimAgeGroup } from './lifecycle';

// --- Personality ---------------------------------------------------------------------------------

export const TOPICS: Record<TopicId, { uk: string; en: string; icon: string }> = {
  art: { uk: 'Мистецтво', en: 'Art', icon: '🎨' },
  sport: { uk: 'Спорт', en: 'Sport', icon: '🏃' },
  food: { uk: 'Кулінарія', en: 'Food', icon: '🍲' },
  tech: { uk: 'Техніка', en: 'Tech', icon: '💻' },
  nature: { uk: 'Природа', en: 'Nature', icon: '🌿' },
  music: { uk: 'Музика', en: 'Music', icon: '🎵' },
  books: { uk: 'Книги', en: 'Books', icon: '📚' },
  fashion: { uk: 'Мода', en: 'Fashion', icon: '👗' },
};
const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];

const TRAIT_TOPIC: Partial<Record<TraitId, TopicId>> = {
  creative: 'art',
  foodie: 'food',
  active: 'sport',
  genius: 'books',
  gardener: 'nature',
  bookworm: 'books',
  animals: 'nature',
};

/** Neighbours whose description already says what they love. */
const KNOWN: Record<string, { likes: TopicId[]; dislikes: TopicId; traits: TraitId[]; views: [boolean, boolean, boolean] }> = {
  friend_olena: { likes: ['art', 'music', 'fashion'], dislikes: 'sport', traits: ['creative', 'neat', 'romantic'], views: [false, true, false] },
  friend_maksym: { likes: ['sport', 'food', 'nature'], dislikes: 'fashion', traits: ['active', 'foodie', 'cheerful'], views: [true, false, true] },
  friend_sofiia: { likes: ['nature', 'food', 'books'], dislikes: 'tech', traits: ['gardener', 'friendly', 'family'], views: [true, true, true] },
  friend_dmytro: { likes: ['tech', 'books', 'music'], dislikes: 'sport', traits: ['genius', 'loner'], views: [false, true, false] },
};
export const neighbourTraits = (friendId: string): TraitId[] => KNOWN[friendId]?.traits ?? ['friendly'];

export interface Personality {
  likes: TopicId[];
  dislikes: TopicId;
  /** family or career, order or spontaneity, city or nature: each side is a boolean */
  views: [boolean, boolean, boolean];
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Always the same for the same Sim, so it needs no place in the save. */
export function getPersonality(sim: Pick<SimCharacter, 'id' | 'traits' | 'visitorFriendId'>): Personality {
  const key = sim.visitorFriendId ?? sim.id.replace(/^visitor_/, '');
  let seed = hash(key);
  const next = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const views: Personality['views'] = [next(2) === 0, sim.traits.includes('neat') || next(2) === 0, sim.traits.includes('gardener') || next(2) === 0];
  if (KNOWN[key]) return KNOWN[key];
  const likes = [...new Set(sim.traits.map((t) => TRAIT_TOPIC[t]).filter((t): t is TopicId => Boolean(t)))].slice(0, 2);
  while (likes.length < 3) {
    const t = TOPIC_IDS[next(TOPIC_IDS.length)];
    if (!likes.includes(t)) likes.push(t);
  }
  const rest = TOPIC_IDS.filter((t) => !likes.includes(t));
  return { likes, dislikes: rest[next(rest.length)], views };
}

// --- Compatibility -------------------------------------------------------------------------------

export type CompatTier = 'soulmates' | 'good' | 'different' | 'opposite';

export const COMPAT: Record<CompatTier, { uk: string; en: string; growth: number; misfit: number; color: string }> = {
  soulmates: { uk: 'Споріднені душі', en: 'Kindred spirits', growth: 1.5, misfit: 0.03, color: '#f472b6' },
  good: { uk: 'Добре ладнають', en: 'Get along well', growth: 1, misfit: 0.08, color: '#34d399' },
  different: { uk: 'Різні', en: 'Different', growth: 0.6, misfit: 0.2, color: '#fbbf24' },
  opposite: { uk: 'Протилежності', en: 'Opposites', growth: 0.42, misfit: 0.28, color: '#fb923c' },
};

export interface Compatibility {
  tier: CompatTier;
  shared: TopicId[];
  /** Something one of them loves and the other cannot stand */
  clashes: TopicId[];
}

type Who = Pick<SimCharacter, 'id' | 'traits' | 'visitorFriendId'>;

export function getCompatibility(a: Who, b: Who): Compatibility {
  const pa = getPersonality(a);
  const pb = getPersonality(b);
  const shared = pa.likes.filter((t) => pb.likes.includes(t));
  const clashes = [
    ...pa.likes.filter((t) => pb.dislikes === t),
    ...pb.likes.filter((t) => pa.dislikes === t),
  ];
  const traits = a.traits.filter((t) => b.traits.includes(t)).length;
  const opposites = a.traits.filter((t) => TRAITS[t]?.against?.some((o) => b.traits.includes(o))).length;
  const views = pa.views.filter((v, i) => v === pb.views[i]).length; // 0..3
  const friendly = Number(a.traits.includes('friendly')) + Number(b.traits.includes('friendly'));
  const score = shared.length * 2 + traits * 1.5 + (views - 1.5) + friendly * 0.4 - clashes.length * 1.5 - opposites * 1.5;
  const tier: CompatTier = score >= 4.5 ? 'soulmates' : score >= 1.5 ? 'good' : score >= -0.75 ? 'different' : 'opposite';
  return { tier, shared, clashes };
}

/** It takes a few conversations to find out how well two Sims match. */
export const TALKS_TO_KNOW = 3;
export const knowsCompatibility = (rel: SimRelationship) => (rel.talks ?? 0) >= TALKS_TO_KNOW || isClose(rel);

// --- Stages --------------------------------------------------------------------------------------

export const FRIEND_STAGE = { acquaintance: 15, friend: 45, best: 80 } as const;

const FAMILY: FamilyRoleId[] = ['parent', 'child', 'sibling'];
export const isCouple = (rel: Pick<SimRelationship, 'familyRole'>) =>
  rel.familyRole === 'partner' || rel.familyRole === 'fiance' || rel.familyRole === 'spouse';
const isClose = (rel: SimRelationship) => isCouple(rel) || FAMILY.includes(rel.familyRole ?? 'none');

/** A stage once reached is not lost through silence alone. */
function silenceFloor(friendship: number): number {
  if (friendship >= FRIEND_STAGE.best) return FRIEND_STAGE.best;
  if (friendship >= FRIEND_STAGE.friend) return FRIEND_STAGE.friend;
  if (friendship >= FRIEND_STAGE.acquaintance) return FRIEND_STAGE.acquaintance;
  return Math.min(friendship, 0);
}

// --- What is allowed when ------------------------------------------------------------------------

export const RING_PRICE = 300;
const NEED = {
  couple: { romance: 60, friendship: 45, dates: 1 },
  engagement: { romance: 85, friendship: 60, daysTogether: 3 },
  wedding: { romance: 90, daysEngaged: 1 },
  intimacy: { romance: 80 },
} as const;

/** Interactions that are steps in a romance; the other Sim may say no to them. */
const STEPS = new Set(['date_evening', 'romantic_kiss', 'ask_date', 'intimacy', 'try_for_baby', 'propose_marry', 'marry']);
/** Not for teens */
const ADULT_ONLY = new Set(['back_rub', 'cuddle', 'romantic_kiss', 'intimacy', 'try_for_baby', 'propose_marry', 'marry']);

export const isRomanticStep = (id: string) => STEPS.has(id);

const daysText = (n: number) => `${n} ${n === 1 ? 'день' : n < 5 ? 'дні' : 'днів'}`;

/** Why this interaction is not possible yet, or null when it is. */
export function socialLock(
  def: SocialInteractionDef,
  actor: SimCharacter,
  target: SimCharacter,
  rel: SimRelationship,
  day: number,
  money: number
): string | null {
  const F = rel.friendship;
  const R = rel.romance;
  const role = rel.familyRole ?? 'none';

  if (def.tone === 'romantic' && !def.isBellyTalk) {
    if (!canSimsRomance(actor, target, rel)) return areBloodRelatives(actor, target, rel) ? 'Родичі' : 'Не за віком';
    if (ADULT_ONLY.has(def.id) && (!AGE_STAGE_META[getSimAgeGroup(actor)].canWorkFullTime || !AGE_STAGE_META[getSimAgeGroup(target)].canWorkFullTime))
      return 'З дорослого віку';
    if (F < 0) return 'Спершу помиріться';
    if (rel.refused?.day === day && rel.refused.id === def.id) return 'Відмова, завтра знову';
  }

  const unskilled = skillLock(actor, def.needsSkill);
  if (unskilled) return unskilled;

  switch (def.id) {
    case 'date_evening':
      if (rel.lastDateDay === day) return 'Сьогодні вже було';
      break;
    case 'ask_date':
      if (role === 'partner') return 'Уже пара';
      if (role === 'fiance') return 'Уже заручені';
      if (role === 'spouse') return 'Уже одружені';
      if (R < NEED.couple.romance) return `♥ ${NEED.couple.romance}`;
      if (F < NEED.couple.friendship) return `Дружба ${NEED.couple.friendship}`;
      if ((rel.dates ?? 0) < NEED.couple.dates) return 'Спершу побачення';
      break;
    case 'intimacy':
    case 'try_for_baby':
      if (!isCouple(rel)) return 'Лише для пари';
      if (R < NEED.intimacy.romance) return `♥ ${NEED.intimacy.romance}`;
      break;
    case 'propose_marry': {
      if (role === 'fiance') return 'Уже заручені';
      if (role === 'spouse') return 'Уже одружені';
      if (role !== 'partner') return 'Спершу станьте парою';
      if (R < NEED.engagement.romance) return `♥ ${NEED.engagement.romance}`;
      if (F < NEED.engagement.friendship) return `Дружба ${NEED.engagement.friendship}`;
      const left = NEED.engagement.daysTogether - (day - (rel.roleSinceDay ?? -99));
      if (left > 0) return `Ще ${daysText(left)} разом`;
      if (money < RING_PRICE) return `Каблучка §${RING_PRICE}`;
      break;
    }
    case 'marry': {
      if (role === 'spouse') return 'Уже одружені';
      if (role !== 'fiance') return 'Спершу заручіться';
      if (R < NEED.wedding.romance) return `♥ ${NEED.wedding.romance}`;
      if (NEED.wedding.daysEngaged - (day - (rel.roleSinceDay ?? -99)) > 0) return 'Завтра після заручин';
      break;
    }
    case 'break_up':
      if (!isCouple(rel) && R < 20) return 'Ви не пара';
      break;
  }
  if (def.minRomance !== undefined && R < def.minRomance) return `♥ ${def.minRomance}`;
  if (def.minFriendship !== undefined && F < def.minFriendship) return `Дружба ${def.minFriendship}`;
  if (def.maxFriendship !== undefined && F > def.maxFriendship) return 'Ви й так ладнаєте';
  return null;
}

// --- One interaction -----------------------------------------------------------------------------

/** How much closeness one day can hold for a well-matched pair. */
const DAY_FRIENDSHIP = 9;
const DAY_ROMANCE = 8;
/** Deltas in the catalogue are "strong"; this brings them to everyday size. */
const EVERYDAY = 0.34;
const REPEAT = [1, 0.5, 0.15, 0];
const PACE: Record<LifespanMode, number> = { short: 1.8, normal: 1, long: 0.4 };
const BAD_MOODS: SimEmotionId[] = ['sad', 'stressed', 'angry'];

export interface SocialContext {
  day: number;
  dayTime: number;
  lifespan: LifespanMode;
  actorMood: SimEmotionId;
  targetMood: SimEmotionId;
  charisma: number;
  /** 0..1 */
  roll: number;
}

export interface SocialOutcome {
  rel: SimRelationship;
  friendship: number;
  romance: number;
  trust: number;
  result: 'ok' | 'misfit' | 'refused';
  /** A short remark to show instead of plain numbers */
  note?: string;
}

export interface SocialAct {
  id: string;
  tone: SocialInteractionDef['tone'];
  friendshipDelta: number;
  romanceDelta: number;
  trustDelta?: number;
  topic?: TopicId;
  isBreakup?: boolean;
  setsFamilyRole?: FamilyRoleId;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Applies one finished interaction to the pair. */
export function applySocial(
  rel: SimRelationship,
  actor: SimCharacter,
  target: SimCharacter,
  act: SocialAct,
  ctx: SocialContext
): SocialOutcome {
  const compat = getCompatibility(actor, target);
  const meta = COMPAT[compat.tier];
  const today = rel.today?.day === ctx.day ? rel.today : { day: ctx.day, friendship: 0, romance: 0, used: {} };
  const used = today.used[act.id] ?? 0;
  const badMood = BAD_MOODS.includes(ctx.targetMood);
  const romantic = act.tone === 'romantic';

  const finish = (
    friendship: number,
    romance: number,
    trust: number,
    result: SocialOutcome['result'],
    note?: string,
    patch: Partial<SimRelationship> = {}
  ): SocialOutcome => ({
    friendship: round1(friendship),
    romance: round1(romance),
    trust: Math.round(trust),
    result,
    note,
    rel: {
      ...rel,
      friendship: round1(clamp(rel.friendship + friendship, -100, 100)),
      romance: round1(clamp(rel.romance + romance, 0, 100)),
      trust: Math.round(clamp((rel.trust ?? 50) + trust, 0, 100)),
      talks: (rel.talks ?? 0) + 1,
      lastDay: ctx.day,
      today: {
        day: ctx.day,
        friendship: today.friendship + Math.max(0, friendship),
        romance: today.romance + Math.max(0, romance),
        used: { ...today.used, [act.id]: used + 1 },
      },
      ...patch,
    },
  });

  if (act.isBreakup) {
    return finish(-28, -rel.romance, -30, 'ok', undefined, { familyRole: 'none', dates: 0, roleSinceDay: undefined });
  }
  // Quarrels hurt at once and are not limited by the day
  if (act.tone === 'conflict' && act.friendshipDelta < 0) {
    const k = compat.tier === 'opposite' ? 0.75 : 0.6;
    return finish(act.friendshipDelta * k, act.romanceDelta * k, (act.trustDelta ?? act.friendshipDelta * 0.6) * k, 'ok', undefined, {
      quarrelAt: ctx.dayTime,
    });
  }

  // A step in the romance needs a yes
  if (STEPS.has(act.id)) {
    const refuse = (badMood ? 0.5 : 0) + meta.misfit * (isCouple(rel) ? 0.35 : 1);
    if (ctx.roll < refuse) {
      return finish(-1, -3, -2, 'refused', badMood ? 'Не той настрій' : 'Ще зарано', { refused: { id: act.id, day: ctx.day } });
    }
  }

  const theirs = getPersonality(target);
  if (act.topic && theirs.dislikes === act.topic) {
    return finish(-2, 0, 0, 'misfit', `Не любить: ${TOPICS[act.topic].uk.toLowerCase()}`);
  }
  // Even a friendly word can miss, above all between Sims who are nothing alike
  if (!STEPS.has(act.id) && !isClose(rel) && act.tone !== 'conflict') {
    const miss = meta.misfit + (badMood ? 0.15 : 0);
    if (ctx.roll < miss) return finish(-0.7, romantic ? -0.7 : 0, 0, 'misfit', 'Не знайшли спільної мови');
  }

  const topicBoost = act.topic ? (theirs.likes.includes(act.topic) ? (compat.shared.includes(act.topic) ? 1.7 : 1.3) : 0.8) : 1;
  const base =
    EVERYDAY *
    meta.growth *
    PACE[ctx.lifespan] *
    socialBoost(ctx.charisma) *
    (badMood ? 0.6 : 1) *
    REPEAT[Math.min(used, REPEAT.length - 1)];
  const room = (cap: number, had: number) => Math.max(0, cap * meta.growth * PACE[ctx.lifespan] - had);
  const step = act.id === 'date_evening' ? 1.5 : 1;
  // The deeper it already is, the longer the last stretch takes
  const fCap = DAY_FRIENDSHIP * (rel.friendship >= FRIEND_STAGE.friend ? 0.75 : 1);
  const rCap = DAY_ROMANCE * step * (rel.romance >= NEED.couple.romance ? 0.65 : 1);
  const friendship = Math.min(act.friendshipDelta * base * topicBoost, room(fCap, today.friendship));
  const loveMood = (ctx.actorMood === 'romantic' ? 1.2 : 1) * (actor.traits.includes('romantic') ? 1.2 : 1);
  const romance = romantic ? Math.min(act.romanceDelta * base * loveMood * step, room(rCap, today.romance)) : 0;
  const patch: Partial<SimRelationship> = {};
  if (act.id === 'date_evening') Object.assign(patch, { dates: (rel.dates ?? 0) + 1, lastDateDay: ctx.day });
  // Making up, or simply a good talk later on, ends the quarrel
  if (rel.quarrelAt !== undefined && (act.tone === 'conflict' || ctx.dayTime - rel.quarrelAt > 12)) patch.quarrelAt = undefined;
  if (act.setsFamilyRole) Object.assign(patch, { familyRole: act.setsFamilyRole, roleSinceDay: ctx.day });
  return finish(
    friendship,
    romance,
    friendship * 0.45,
    'ok',
    act.topic && compat.shared.includes(act.topic) ? `Спільне: ${TOPICS[act.topic].uk.toLowerCase()}` : undefined,
    patch
  );
}

// --- Days without a word -------------------------------------------------------------------------

/** Friendship cools slowly after a few silent days, never below the stage already reached. */
export function coolDown(rel: SimRelationship, day: number, lifespan: LifespanMode): SimRelationship {
  if (rel.lastDay === undefined) return { ...rel, lastDay: day };
  if (isClose(rel) || day - rel.lastDay <= 3) return rel;
  const friendship = Math.max(silenceFloor(rel.friendship), rel.friendship - PACE[lifespan]);
  const romance = Math.max(0, rel.romance - PACE[lifespan]);
  if (rel.friendship < 0) return rel;
  if (friendship === rel.friendship && romance === rel.romance) return rel;
  return { ...rel, friendship: round1(friendship), romance: round1(romance) };
}

// --- Jealousy ------------------------------------------------------------------------------------

export const JEALOUSY = { friendship: -8, romance: -14, trust: -16 } as const;

/** Partners of either Sim who saw the flirting: awake, at home and in the same room (or nearby outside). */
export function jealousWitnesses(
  a: SimCharacter,
  b: SimCharacter,
  sims: SimCharacter[],
  relationships: SimRelationship[],
  sees: (witness: SimCharacter) => boolean
): Array<{ witness: SimCharacter; cheater: SimCharacter }> {
  const out: Array<{ witness: SimCharacter; cheater: SimCharacter }> = [];
  for (const rel of relationships) {
    if (!isCouple(rel)) continue;
    for (const [cheater, other] of [
      [a, b],
      [b, a],
    ]) {
      const mateId = rel.simAId === cheater.id ? rel.simBId : rel.simBId === cheater.id ? rel.simAId : null;
      if (!mateId || mateId === other.id) continue;
      const witness = sims.find((s) => s.id === mateId);
      if (witness && sees(witness)) out.push({ witness, cheater });
    }
  }
  return out;
}

// --- Guests --------------------------------------------------------------------------------------

export const GUEST = { opens: 9, lastInvite: 20.5, bedtime: 22, hours: 3.5, bestFriendExtra: 1.5 } as const;

/** Is this visitor a guest (and not a nanny or a daycare teacher)? */
export const isGuest = (s: SimCharacter) => Boolean(s.isVisitor) && !s.isNanny && !s.isDaycareTeacher && !s.isDoctor && !s.isBurglar && !s.customer;

export function guestWantsHome(guest: SimCharacter, dayTime: number, timeOfDay: number): 'time' | 'night' | 'tired' | null {
  if (guest.visitUntil !== undefined && dayTime >= guest.visitUntil) return 'time';
  if (timeOfDay >= GUEST.bedtime || timeOfDay < 6) return 'night';
  if (guest.needs.energy < 22) return 'tired';
  return null;
}
