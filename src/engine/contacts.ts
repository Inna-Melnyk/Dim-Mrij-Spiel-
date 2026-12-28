/**
 * Everything that happens over the phone or from a contact card: who a contact is, calls, letters,
 * presents by interest, and planned get-togethers. Pure helpers for the tick and the UI.
 */
import { getWeekday } from './weekdays';
import { FriendProfile, GameState, PhoneMessage, PlannedEvent, PlannedEventKind, SimCharacter, SimRelationship, TopicId } from '../types/game';
import { LOT_GATE_CELL } from './lot';
import { awayPlace } from './gameTime';
import { applySocial, FRIEND_STAGE, getCompatibility, getPersonality, GUEST, neighbourTraits, SocialAct, SocialContext } from './social';

export const visitorIdOf = (friendId: string) => `visitor_${friendId}`;
export const friendIdOf = (contactId: string) => (contactId.startsWith('visitor_') ? contactId.slice(8) : null);

const EMPTY = { level: 1, xp: 0 };

/** A neighbour as a Sim, whether or not they are visiting right now. */
export function neighbourSim(friend: FriendProfile): SimCharacter {
  const gate = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };
  return {
    id: visitorIdOf(friend.id),
    name: friend.name,
    aspiration: 'Гість',
    traits: neighbourTraits(friend.id),
    appearance: { ...friend.appearance },
    needs: { energy: 80, hunger: 80, bladder: 90, fun: 70, social: 60, hygiene: 95, comfort: 80 },
    skills: {
      cooking: { ...EMPTY }, creativity: { ...EMPTY }, fitness: { ...EMPTY }, logic: { ...EMPTY },
      charisma: { ...EMPTY }, gardening: { ...EMPTY }, programming: { ...EMPTY }, music: { ...EMPTY },
      handiness: { ...EMPTY }, writing: { ...EMPTY }, parenting: { ...EMPTY },
    },
    ...gate,
    rotationY: Math.PI,
    targetX: gate.x,
    targetZ: gate.z,
    path: [],
    actionQueue: [],
    currentAction: null,
    careerLevel: 3,
    careerTitle: 'Сусід',
    isVisitor: true,
    visitorFriendId: friend.id,
  };
}

export const guestStay = (friend: FriendProfile) =>
  GUEST.hours + (friend.friendship >= FRIEND_STAGE.best ? GUEST.bestFriendExtra : 0);

export interface Contact {
  id: string;
  sim: SimCharacter;
  friend: FriendProfile | null;
  rel: SimRelationship;
  /** On the lot right now, in reach for a talk */
  here: boolean;
  where: string;
}

/** A contact as the given Sim knows them. */
export function getContact(state: GameState, viewer: SimCharacter, contactId: string, relOf: (a: string, b: string) => SimRelationship): Contact | null {
  const friendId = friendIdOf(contactId);
  const friend = friendId ? state.friends.find((f) => f.id === friendId) ?? null : null;
  const live = state.sims.find((s) => s.id === contactId);
  const sim = live ?? (friend ? neighbourSim(friend) : undefined);
  if (!sim || sim.id === viewer.id) return null;
  const known = state.relationships.some((r) => (r.simAId === viewer.id && r.simBId === contactId) || (r.simBId === viewer.id && r.simAId === contactId));
  const rel = relOf(viewer.id, contactId);
  const away = live ? awayPlace(live) : null;
  return {
    id: contactId,
    sim,
    friend,
    rel: known || !friend ? rel : { ...rel, friendship: friend.friendship },
    here: Boolean(live) && !away,
    where: !live ? 'у себе вдома' : away === 'work' ? 'на роботі' : away === 'school' ? 'у школі' : away === 'daycare' ? 'у садочку' : friend ? 'у вас у гостях' : 'вдома',
  };
}

// --- Presents ------------------------------------------------------------------------------------

export interface GiftDef {
  id: string;
  label: string;
  icon: string;
  price: number;
  topic?: TopicId;
  romantic?: boolean;
}

export const GIFTS: GiftDef[] = [
  { id: 'sweets', label: 'Солодощі', icon: '🍫', price: 30, topic: 'food' },
  { id: 'flowers', label: 'Квіти', icon: '💐', price: 40, topic: 'nature', romantic: true },
  { id: 'book', label: 'Книга', icon: '📖', price: 45, topic: 'books' },
  { id: 'ball', label: 'М’яч', icon: '🏀', price: 50, topic: 'sport' },
  { id: 'record', label: 'Платівка', icon: '💿', price: 55, topic: 'music' },
  { id: 'paints', label: 'Фарби', icon: '🎨', price: 60, topic: 'art' },
  { id: 'scarf', label: 'Шарф', icon: '🧣', price: 70, topic: 'fashion' },
  { id: 'gadget', label: 'Гаджет', icon: '🎧', price: 110, topic: 'tech' },
];
export const GIFT_EVERY_DAYS = 2;

export function giftReaction(gift: GiftDef, to: SimCharacter, romanceOpen: boolean): { friendship: number; romance: number; text: string } {
  const p = getPersonality(to);
  const loved = Boolean(gift.topic && p.likes.includes(gift.topic));
  const disliked = gift.topic === p.dislikes;
  return {
    friendship: disliked ? 1 : loved ? 7 : 3.5,
    romance: gift.romantic && romanceOpen && !disliked ? 4 : 0,
    text: disliked ? 'Дякує з ввічливості' : loved ? 'Просто в захваті!' : 'Щиро дякує',
  };
}

export const giftWait = (rel: SimRelationship, day: number) =>
  rel.lastGiftDay === undefined ? 0 : Math.max(0, GIFT_EVERY_DAYS - (day - rel.lastGiftDay));

// --- Calls and letters ---------------------------------------------------------------------------

export const CALL_HOURS = { from: 8, to: 22 } as const;

export type LetterKind = NonNullable<PhoneMessage['kind']>;
export const LETTERS: Array<{ kind: LetterKind; label: string; text: string }> = [
  { kind: 'howareyou', label: 'Як справи?', text: 'Привіт! Як твої справи?' },
  { kind: 'thinking', label: 'Думаю про тебе', text: 'Думаю про тебе. Гарного дня!' },
  { kind: 'plans', label: 'Які плани?', text: 'Чим займаєшся на вихідних?' },
];

const NEWS: Record<TopicId, string[]> = {
  art: ['малюю нову картину', 'була цікава виставка'],
  sport: ['бігаю щоранку, вже легше', 'записуюся на змагання'],
  food: ['пробую новий рецепт', 'печу пироги, виходить чудово'],
  tech: ['збираю собі новий комп’ютер', 'знайшлася корисна програма'],
  nature: ['саджу квіти біля дому', 'часто гуляю в лісі, там так тихо'],
  music: ['вчу нову мелодію', 'слухаю нову платівку'],
  books: ['дочитую чудовий роман', 'раджу одну книжку, не відірватися'],
  fashion: ['оновлюю гардероб', 'знайшлася ідеальна куртка'],
};

/** What a contact has been up to: one of their interests, a different one each day. */
export function newsOf(sim: SimCharacter, day: number): string {
  const p = getPersonality(sim);
  const list = NEWS[p.likes[day % p.likes.length]];
  return list[day % list.length];
}

function replyText(kind: LetterKind, from: SimCharacter, rel: SimRelationship, day: number): string {
  const warm = rel.friendship >= FRIEND_STAGE.friend;
  if (rel.friendship < 0) return 'Зараз не маю настрою писати.';
  if (kind === 'thinking') return warm ? 'Як приємно! Я теж тебе згадую 💛' : 'Дякую, взаємно!';
  if (kind === 'plans') return `Ще не знаю. А так ${newsOf(from, day)}.`;
  return `${warm ? 'Привіт! Усе добре' : 'Привіт, непогано'}, ${newsOf(from, day)}.`;
}

let seq = 0;
const messageId = () => `msg_${Date.now()}_${seq++}`;
const KEEP_MESSAGES = 60;

export function sendLetter(state: GameState, toId: string, kind: LetterKind): GameState {
  const now = state.day * 24 + state.timeOfDay;
  const text = LETTERS.find((l) => l.kind === kind)!.text;
  const mine: PhoneMessage = { id: messageId(), simId: state.selectedSimId, contactId: toId, mine: true, kind, text, at: now, read: true };
  // Nobody answers in the middle of the night
  const wait = 0.6 + ((state.day * 7 + toId.length * 3) % 10) / 6;
  let answerAt = now + wait;
  const hour = answerAt % 24;
  if (hour >= 23) answerAt += 32 - hour;
  else if (hour < 8) answerAt += 8 - hour;
  return {
    ...state,
    phone: {
      ...state.phone,
      messages: [...(state.phone?.messages ?? []), mine].slice(-KEEP_MESSAGES),
      pending: [...(state.phone?.pending ?? []), { simId: state.selectedSimId, contactId: toId, kind, at: answerAt }],
    },
  };
}

export const waitsForReply = (state: GameState, simId: string, contactId: string) =>
  (state.phone?.pending ?? []).some((p) => p.simId === simId && p.contactId === contactId);

export const unreadMessages = (state: GameState) => (state.phone?.messages ?? []).filter((m) => !m.read).length;

export interface RemoteAct {
  friendship: number;
  rel: SimRelationship;
  note?: string;
}

/** A call or an answered letter: the same rules as face to face, only weaker. */
export function applyRemote(
  kind: 'phone_call' | 'letter',
  rel: SimRelationship,
  from: SimCharacter,
  to: SimCharacter,
  ctx: Pick<SocialContext, 'day' | 'dayTime' | 'lifespan'>
): RemoteAct {
  const act: SocialAct = { id: kind, tone: 'friendly', friendshipDelta: kind === 'phone_call' ? 9 : 5, romanceDelta: 0 };
  const out = applySocial(rel, from, to, act, { ...ctx, actorMood: 'happy', targetMood: 'happy', charisma: from.skills.charisma.level, roll: Math.random() });
  return { friendship: out.friendship, rel: out.rel, note: out.note };
}

export function answerLetter(state: { messages: PhoneMessage[] }, p: { simId: string; contactId: string; kind: LetterKind }, from: SimCharacter, rel: SimRelationship, day: number, now: number): PhoneMessage[] {
  const msg: PhoneMessage = { id: messageId(), simId: p.simId, contactId: p.contactId, mine: false, text: replyText(p.kind, from, rel, day), at: now, read: false };
  return [...state.messages, msg].slice(-KEEP_MESSAGES);
}

// --- Get-togethers -------------------------------------------------------------------------------

export const EVENT_KINDS: Record<PlannedEventKind, { label: string; icon: string; price: number; hours: number; maxGuests: number; about: string }> = {
  party: { label: 'Вечірка', icon: '🎉', price: 120, hours: 4.5, maxGuests: 4, about: 'Гості, музика й частування. Усе привезуть і заберуть' },
  birthday: { label: 'День народження', icon: '🎂', price: 90, hours: 4, maxGuests: 4, about: 'Коли у когось удома скоро свято' },
  wedding: { label: 'Весілля', icon: '💍', price: 350, hours: 6, maxGuests: 6, about: 'Арка, торт, музика й гості. Для заручених' },
  date: { label: 'Побачення', icon: '🌹', price: 40, hours: 3, maxGuests: 1, about: 'Вечір удвох, потрібно ♥ 20' },
};

/** The evenings a get-together can be planned for. */
export function eventSlots(day: number, timeOfDay: number, kind?: PlannedEventKind): Array<{ id: string; label: string; at: number }> {
  const slots: Array<{ id: string; label: string; at: number }> = [];
  const now = day * 24 + timeOfDay;
  if (kind === 'wedding') {
    if (timeOfDay >= 8 && timeOfDay < 15.5) slots.push({ id: 'soon', label: 'Сьогодні, за годину', at: now + 1 });
    slots.push({ id: 'tomorrow', label: 'Завтра о 15:00', at: (day + 1) * 24 + 15 });
    const toSaturday = (5 - getWeekday(day) + 7) % 7;
    if (toSaturday > 1) slots.push({ id: 'saturday', label: 'У суботу о 15:00', at: (day + toSaturday) * 24 + 15 });
    return slots;
  }
  if (timeOfDay >= 9 && timeOfDay < 19.5) slots.push({ id: 'soon', label: 'Через пів години', at: now + 0.5 });
  if (timeOfDay < 17.5) slots.push({ id: 'evening', label: 'Сьогодні о 18:00', at: day * 24 + 18 });
  slots.push({ id: 'tomorrow', label: 'Завтра о 18:00', at: (day + 1) * 24 + 18 });
  return slots;
}

export function planEvent(state: GameState, kind: PlannedEventKind, guestIds: string[], at: number, partnerId?: string): GameState {
  const event: PlannedEvent = { id: `plan_${Date.now()}`, kind, guestIds, at, hostId: state.selectedSimId, partnerId };
  const day = Math.floor(at / 24);
  // Nobody has to work on their own wedding day
  const free = (s: SimCharacter) =>
    kind === 'wedding' && (s.id === state.selectedSimId || s.id === partnerId) && !s.isVisitor && !(s.careerDaysOff ?? []).some((d) => d.day === day)
      ? { ...s, careerDaysOff: [...(s.careerDaysOff ?? []), { day, paid: false }] }
      : s;
  return { ...state, money: state.money - EVENT_KINDS[kind].price, plannedEvent: { ...event, guestIds: partnerId?.startsWith('visitor_') ? [partnerId.slice(8), ...guestIds] : guestIds }, sims: state.sims.map(free) };
}

export const sharedWith = (a: SimCharacter, b: SimCharacter) => getCompatibility(a, b).shared;

/** Yes or no to a friend who asked to drop in. */
export function answerVisit(state: GameState, contactId: string, welcome: boolean): GameState {
  if (!state.phone) return state;
  const now = state.day * 24 + state.timeOfDay;
  const text = welcome ? 'Чекаємо на тебе!' : 'Сьогодні не вийде, давай іншим разом.';
  return {
    ...state,
    phone: {
      ...state.phone,
      visit: welcome ? state.phone.visit : null,
      messages: [
        ...state.phone.messages.map((m) => (m.contactId === contactId ? { ...m, asksToVisit: undefined } : m)),
        { id: messageId(), simId: state.selectedSimId, contactId, mine: true, text, at: now, read: true },
      ].slice(-KEEP_MESSAGES),
    },
  };
}

/** The friend whose announced visit can still be declined, for this conversation. */
export const pendingVisit = (state: GameState, contactId: string) => {
  const visit = state.phone?.visit;
  return visit && visitorIdOf(visit.friendId) === contactId && state.phone!.messages.some((m) => m.contactId === contactId && m.asksToVisit) ? visit : null;
};
