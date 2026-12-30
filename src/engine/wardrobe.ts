import type { Outfit, OutfitSlot, OutfitStyleId, PatternId, SimAppearance, SimCharacter, WeatherType } from '../types/game';
import { EVENT_KINDS } from './contacts';
import { seasonOf } from './seasons';

/** Who wears what, and when */
export const OUTFIT_SLOTS: Array<{ id: OutfitSlot | 'day'; label: string; icon: string; about: string }> = [
  { id: 'day', label: 'Дім', icon: '🏠', about: 'На щодень, удома й у місті' },
  { id: 'sleep', label: 'Сон', icon: '🌙', about: 'Одягають, коли лягають спати вночі' },
  { id: 'sport', label: 'Спорт', icon: '🏃', about: 'Для тренувань і зарядки' },
  { id: 'party', label: 'Свято', icon: '🎉', about: 'На вечірки, дні народження й побачення' },
  { id: 'wedding', label: 'Весілля', icon: '💍', about: 'Для наречених, у день власного весілля' },
  { id: 'winter', label: 'Зима', icon: '❄️', about: 'Узимку й у сніг, щойно виходять надвір' },
];

const ofDay = (a: SimAppearance): Outfit => ({
  outfitStyle: a.outfitStyle,
  topColor: a.topColor,
  bottomColor: a.bottomColor,
  shoeColor: a.shoeColor,
  pattern: a.pattern,
  hat: a.hat ?? (a.accessory === 'hat' ? 'hat' : 'none'),
});

const pickBy = <T>(a: SimAppearance, list: T[], salt = 0): T => {
  let n = salt;
  for (const c of a.topColor + a.hairColor + a.skinTone) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return list[n % list.length];
};

/** Clothes for somebody whose wardrobe the player has not touched */
function suggested(a: SimAppearance, slot: OutfitSlot): Outfit {
  const lady = a.gender === 'female';
  switch (slot) {
    case 'sleep': {
      const c = pickBy(a, ['#93c5fd', '#c4b5fd', '#f9a8d4', '#a7f3d0', '#fcd9a8', '#64748b']);
      const gown = lady && pickBy(a, [0, 0, 1]) === 1;
      return {
        outfitStyle: gown ? 'nightgown' : 'pajama',
        topColor: c,
        bottomColor: c,
        shoeColor: '#f1f5f9',
        pattern: pickBy<PatternId>(a, ['stripes', 'dots', 'check', 'none'], 2),
        hat: 'none',
      };
    }
    case 'sport':
      return {
        outfitStyle: lady ? 'tank' : pickBy<OutfitStyleId>(a, ['tank', 'tracksuit'], 3),
        topColor: pickBy(a, ['#e11d48', '#2563eb', '#0f766e', '#d97706', '#8b5cf6'], 1),
        bottomColor: '#1e293b',
        shoeColor: '#f8fafc',
        hat: 'none',
      };
    case 'party':
      return lady
        ? {
            outfitStyle: a.ageGroup === 'child' || a.ageGroup === 'toddler' ? 'dress' : 'gown',
            topColor: pickBy(a, ['#9f1239', '#1e3a8a', '#065f46', '#6d28d9', '#111827'], 4),
            bottomColor: '#111827',
            shoeColor: '#1e293b',
            hat: 'none',
          }
        : {
            outfitStyle: 'suit',
            topColor: pickBy(a, ['#1e293b', '#1e3a8a', '#3f3f46', '#4c1d2f'], 4),
            bottomColor: pickBy(a, ['#1e293b', '#1e293b', '#3f3f46', '#1e293b'], 4),
            shoeColor: '#111827',
            hat: 'none',
          };
    case 'wedding':
      return lady
        ? { outfitStyle: 'gown', topColor: '#fbf7f0', bottomColor: '#f8fafc', shoeColor: '#f8fafc', hat: 'veil' }
        : { outfitStyle: 'suit', topColor: pickBy(a, ['#1f2937', '#23314f', '#3b3f46'], 6), bottomColor: '#1f2937', shoeColor: '#111827', hat: 'none' };
    case 'winter':
      return {
        outfitStyle: lady ? 'coat' : 'puffer',
        topColor: pickBy(a, ['#b45309', '#0f766e', '#1d4ed8', '#9f1239', '#475569', '#7c5a3a'], 5),
        bottomColor: a.bottomColor,
        shoeColor: '#5b3a24',
        hat: 'beanie',
      };
  }
}

export const outfitFor = (a: SimAppearance, slot: OutfitSlot | 'day'): Outfit =>
  slot === 'day' ? ofDay(a) : (a.outfits?.[slot] ?? suggested(a, slot));

const dressedCache = new WeakMap<SimAppearance, Partial<Record<OutfitSlot, SimAppearance>>>();
/** The person in the clothes for an occasion; the same object as long as the appearance stays the same */
export function dressed(a: SimAppearance, slot: OutfitSlot | 'day'): SimAppearance {
  if (slot === 'day' || a.ageGroup === 'newborn' || a.ageGroup === 'infant') return a;
  const known = dressedCache.get(a) ?? {};
  dressedCache.set(a, known);
  return (known[slot] ??= {
    ...a,
    ...outfitFor(a, slot),
    // Glasses stay on, an old-style hat makes room for the one of the outfit
    glasses: a.glasses ?? (a.accessory === 'glasses' ? 'glasses' : 'none'),
  });
}

/** Changes the clothes of one occasion */
export function withOutfit(a: SimAppearance, slot: OutfitSlot | 'day', patch: Partial<Outfit>): SimAppearance {
  if (slot === 'day') return { ...a, ...patch };
  return { ...a, outfits: { ...a.outfits, [slot]: { ...outfitFor(a, slot), ...patch } } };
}

const FESTIVE = new Set([...Object.values(EVENT_KINDS).map((k) => k.label), 'Свято в сусідів', 'Свято в місті']);

/** What somebody has on right now */
export function wornSlot(
  sim: SimCharacter,
  at: { day: number; hour: number; weather: WeatherType; outdoors: boolean }
): OutfitSlot | 'day' {
  const act = sim.currentAction;
  const night = at.hour >= 20 || at.hour < 9;
  const lying = act && (act.elapsedSec > 0 || !sim.path?.length);
  if (lying && act.animation === 'sleep' && night) return 'sleep';
  if (sim.moodlets?.some((m) => m.label === 'День весілля')) return 'wedding';
  if (at.outdoors && (at.weather === 'snow' || seasonOf(at.day) === 'winter')) return 'winter';
  if (act?.animation === 'workout' && lying) return 'sport';
  if (sim.wears) return sim.wears;
  return sim.moodlets?.some((m) => FESTIVE.has(m.label)) ? 'party' : 'day';
}
