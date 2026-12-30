/**
 * What Sims do with each other when nobody tells them to: whom they walk up to, what about, when
 * they quarrel, defend a friend or make up. Becoming a couple, weddings and children are never
 * decided here: those steps belong to the player.
 */
import { FriendProfile, GameState, PhoneMessage, SimCharacter, SimEmotionId, SimRelationship, SocialTone, TopicId } from '../types/game';
import { awayPlace } from './gameTime';
import { canSimsRomance, getSimAgeGroup } from './lifecycle';
import { FRIEND_STAGE, getCompatibility, getPersonality, isCouple, TOPICS } from './social';

export interface AutoAct {
  target: SimCharacter;
  id: string;
  label: string;
  tone: SocialTone;
  friendship: number;
  romance: number;
  topic?: TopicId;
  animation: 'talk' | 'hug' | 'flirt' | 'argue';
  mood?: SimEmotionId;
}

export interface AutonomyContext {
  day: number;
  dayTime: number;
  moodOf: (s: SimCharacter) => SimEmotionId;
  relOf: (a: string, b: string) => SimRelationship;
  /** Everybody's couples, to know who is taken */
  relationships: SimRelationship[];
  random: () => number;
}

const BAD: SimEmotionId[] = ['angry', 'stressed'];
/** After a quarrel both keep their distance for a while */
const SULK_H = 3;

const talks = (s: SimCharacter) => {
  const st = getSimAgeGroup(s);
  return st !== 'newborn' && st !== 'infant' && st !== 'toddler' && !s.isNanny && !s.isDaycareTeacher && !s.isDoctor && !s.isBurglar && !s.customer && s.venueRole !== 'staff';
};
const kin = (rel: SimRelationship) => ['parent', 'child', 'sibling', 'spouse'].includes(rel.familyRole ?? 'none');
const isTaken = (id: string, rels: SimRelationship[]) => rels.some((r) => isCouple(r) && (r.simAId === id || r.simBId === id));

/** The subject two Sims are likely to fall out over. */
export function quarrelReason(a: SimCharacter, b: SimCharacter): string {
  const clash = getCompatibility(a, b).clashes[0];
  if (clash) return `не зійшлися в темі «${TOPICS[clash].uk.toLowerCase()}»`;
  const va = getPersonality(a).views;
  const vb = getPersonality(b).views;
  const i = va.findIndex((v, k) => v !== vb[k]);
  return ['родина чи кар’єра важливіша', 'через лад у домі', 'місто чи природа краще'][i] ?? 'через дрібницю';
}

/** Picks somebody to talk to and what to say, or null when nobody suits. */
export function chooseSocial(sim: SimCharacter, sims: SimCharacter[], ctx: AutonomyContext): AutoAct | null {
  if (!talks(sim)) return null;
  const mood = ctx.moodOf(sim);
  const { random } = ctx;
  const options = sims
    .filter(
      (o) =>
        o.id !== sim.id &&
        talks(o) &&
        !o.currentAction &&
        !(o.path?.length ?? 0) &&
        !awayPlace(o) &&
        // Guests come to see the family, not each other's neighbours
        !(sim.isVisitor && o.isVisitor)
    )
    .map((o) => {
      const rel = ctx.relOf(sim.id, o.id);
      const compat = getCompatibility(sim, o);
      const sulking = rel.quarrelAt !== undefined && ctx.dayTime - rel.quarrelAt < SULK_H;
      const liking = rel.friendship + { soulmates: 30, good: 18, different: 4, opposite: -10 }[compat.tier] + (o.isVisitor ? 25 : 0) + random() * 30;
      return { o, rel, compat, sulking, liking };
    })
    // Sims stay away from those they dislike, unless they are looking for trouble
    .filter((x) => !x.sulking && (x.rel.friendship > -10 || BAD.includes(mood)));
  if (options.length === 0) return null;

  // Making peace comes first
  const hurt = options.find((x) => x.rel.quarrelAt !== undefined && x.rel.friendship > -40);
  if (hurt && !BAD.includes(mood) && random() < 0.6) {
    return { target: hurt.o, id: 'auto_makeup', label: 'Миряться', tone: 'conflict', friendship: 18, romance: 0, animation: 'hug', mood: 'happy' };
  }

  const pick = options.sort((a, b) => b.liking - a.liking)[0];
  const { o, rel, compat } = pick;

  const quarrelToday = rel.quarrelAt !== undefined && Math.floor(rel.quarrelAt / 24) === ctx.day;
  const spirited = sim.traits.includes('hothead') ? 0.08 : 0;
  const trouble =
    spirited +
    (mood === 'angry' ? 0.45 : mood === 'stressed' ? 0.18 : 0.015) +
    (compat.tier === 'opposite' ? 0.12 : compat.tier === 'different' ? 0.03 : 0) +
    (rel.friendship < 0 ? 0.2 : 0);
  if (!quarrelToday && random() < trouble) {
    return { target: o, id: 'auto_quarrel', label: 'Сперечається', tone: 'conflict', friendship: -10, romance: rel.romance > 0 ? -4 : 0, animation: 'argue', mood: 'angry' };
  }
  if ((mood === 'sad' || mood === 'stressed' || mood === 'lonely') && rel.friendship >= FRIEND_STAGE.acquaintance && random() < 0.6) {
    return { target: o, id: 'auto_vent', label: 'Ділиться переживаннями', tone: 'friendly', friendship: 7, romance: 0, animation: 'talk', mood: 'happy' };
  }
  if (ctx.moodOf(o) === 'sad' && rel.friendship >= FRIEND_STAGE.friend) {
    return { target: o, id: 'auto_comfort', label: 'Підбадьорює', tone: 'friendly', friendship: 9, romance: 0, animation: 'hug', mood: 'happy' };
  }
  // Light flirting: with one's own partner, or between two free Sims who already like each other
  if (canSimsRomance(sim, o, rel) && rel.friendship >= FRIEND_STAGE.acquaintance) {
    const own = isCouple(rel);
    const free = !isTaken(sim.id, ctx.relationships) && !isTaken(o.id, ctx.relationships);
    const chance = own ? 0.4 : free && rel.romance >= 10 ? 0.22 : 0;
    if (random() < chance * (mood === 'romantic' ? 1.6 : 1) * (sim.traits.includes('romantic') ? 1.8 : 1)) {
      return { target: o, id: own ? 'auto_tender' : 'auto_flirt', label: own ? 'Горнеться' : 'Фліртує', tone: 'romantic', friendship: 4, romance: own ? 9 : 7, animation: own ? 'hug' : 'flirt', mood: 'romantic' };
    }
  }
  if (sim.traits.includes('mischief') && random() < 0.4) {
    const laughs = random() < 0.65 || o.traits.includes('cheerful') || o.traits.includes('mischief');
    return laughs
      ? { target: o, id: 'auto_prank', label: 'Розігрує', tone: 'funny', friendship: 9, romance: 0, animation: 'talk', mood: 'excited' }
      : { target: o, id: 'auto_quarrel', label: 'Розіграш не вдався', tone: 'conflict', friendship: -6, romance: 0, animation: 'argue', mood: 'happy' };
  }
  if (sim.traits.includes('family') && kin(rel) && random() < 0.5) {
    return { target: o, id: 'auto_family_hug', label: 'Обіймає рідних', tone: 'friendly', friendship: 9, romance: 0, animation: 'hug', mood: 'happy' };
  }
  if ((mood === 'happy' || mood === 'excited') && random() < (sim.traits.includes('cheerful') ? 0.75 : 0.4)) {
    return { target: o, id: 'auto_joke', label: 'Жартує', tone: 'funny', friendship: 8, romance: 0, animation: 'talk', mood: 'happy' };
  }
  // Mostly their own favourite subject; those who know each other better find the shared one
  const likes = getPersonality(sim).likes;
  const topic = compat.shared.length > 0 && random() < (rel.talks ?? 0) * 0.15 ? compat.shared[0] : likes[Math.floor(random() * likes.length)];
  return { target: o, id: `auto_topic_${topic}`, label: `Говорить: ${TOPICS[topic].uk.toLowerCase()}`, tone: 'friendly', friendship: 8, romance: 0, topic, animation: 'talk' };
}

/** Friends in the room who take the side of the one being shouted at. */
export function defenders(actor: SimCharacter, target: SimCharacter, sims: SimCharacter[], relOf: AutonomyContext['relOf'], sees: (s: SimCharacter) => boolean): SimCharacter[] {
  return sims.filter((s) => {
    if (s.id === actor.id || s.id === target.id || !talks(s) || !sees(s)) return false;
    const toTarget = relOf(s.id, target.id).friendship;
    return toTarget >= FRIEND_STAGE.friend && toTarget > relOf(s.id, actor.id).friendship + 5;
  });
}
export const TAKES_SIDES = -3;

// --- Friends who get in touch --------------------------------------------------------------------

export type FriendIdea = { kind: 'visit'; friend: FriendProfile; at: number } | { kind: 'letter'; friend: FriendProfile };

/** Once a day a friend may announce a visit or just write; the closer, the more often. */
export function friendIdea(state: GameState, friends: FriendProfile[], random: () => number): FriendIdea | null {
  for (const friend of [...friends].sort((a, b) => b.friendship - a.friendship)) {
    if (friend.friendship < FRIEND_STAGE.friend) break;
    if (state.sims.some((s) => s.visitorFriendId === friend.id)) continue;
    const best = friend.friendship >= FRIEND_STAGE.best;
    const roll = random();
    const plannedToday = state.plannedEvent && Math.floor(state.plannedEvent.at / 24) === state.day;
    if (!plannedToday && roll < (best ? 0.25 : 0.1)) return { kind: 'visit', friend, at: state.day * 24 + 16 + Math.floor(random() * 3) };
    if (roll > (best ? 0.84 : 0.92)) return { kind: 'letter', friend };
  }
  return null;
}

let seq = 0;
export function incomingLetter(simId: string, contactId: string, text: string, at: number, asksToVisit = false): PhoneMessage {
  return { id: `in_${Date.now()}_${seq++}`, simId, contactId, mine: false, text, at, read: false, asksToVisit: asksToVisit || undefined };
}
