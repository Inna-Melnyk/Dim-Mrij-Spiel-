import { someTraits } from './character';
import {
  ASPIRATIONS,
  EYE_COLORS,
  LIP_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../data/catalog';
import { createEmptySkills } from '../data/content';
import type { FamilyRoleId, HairStyleId, OutfitStyleId, ShapeKey, SimAppearance, SimCharacter } from '../types/game';

export const NAMES = {
  female: [
    'Марія',
    'Дарина',
    'Соломія',
    'Ірина',
    'Катерина',
    'Оксана',
    'Юлія',
    'Леся',
    'Мар’яна',
    'Богдана',
    'Злата',
    'Христина',
  ],
  male: ['Андрій', 'Іван', 'Остап', 'Назар', 'Богдан', 'Юрій', 'Роман', 'Павло', 'Степан', 'Марко', 'Олексій', 'Данило'],
};
const SURNAMES = [
  'Шевченко',
  'Лисенко',
  'Поліщук',
  'Мороз',
  'Романюк',
  'Гончар',
  'Марченко',
  'Коваль',
  'Бойко',
  'Ткачук',
  'Литвин',
  'Гайдук',
];
const NATURAL_HAIR = ['#231f20', '#4a3222', '#7c4d2b', '#9e3525', '#e3c37b'];

const pick = <T>(list: readonly T[], rnd: () => number = Math.random): T => list[Math.floor(rnd() * list.length)];

const HAIR_FOR: Record<'male' | 'female', HairStyleId[]> = {
  male: ['short', 'buzz', 'sidepart', 'quiff', 'curly', 'afro', 'topknot'],
  female: ['pixie', 'bob', 'lob', 'long', 'fringe', 'wavy', 'halfup', 'ponytail', 'pigtails', 'braid', 'twinbraids', 'bun', 'curly', 'afro'],
};
const DAYWEAR: Record<'male' | 'female', OutfitStyleId[]> = {
  male: ['casual', 'shorts', 'sweater', 'cozy', 'streetwear', 'overalls', 'formal'],
  female: ['casual', 'shorts', 'sweater', 'cozy', 'streetwear', 'overalls', 'skirt', 'dress', 'sundress'],
};
const SHAPES: ShapeKey[] = ['height', 'shoulders', 'chest', 'belly', 'waist', 'hips', 'arms', 'legs', 'faceWidth', 'cheeks', 'jaw', 'chin', 'eyes', 'eyeGap', 'brows', 'nose', 'noseWidth', 'mouth', 'lips', 'ears'];
/** Nobody looks quite like the next one; extremes are rare */
const someShape = (rnd: () => number = Math.random): SimAppearance['shape'] =>
  Object.fromEntries(SHAPES.map((k) => [k, Math.round((rnd() + rnd() - 1) * 60) / 100]));

/** A new face, figure and wardrobe for somebody of the same sex and age */
export function randomLook(a: SimAppearance, rnd: () => number = Math.random): SimAppearance {
  const kind = a.gender === 'male' ? 'male' : 'female';
  const grown = !['newborn', 'infant', 'toddler', 'child', 'teen'].includes(a.ageGroup ?? 'adult');
  return {
    ...a,
    bodyBuild: pick(['slim', 'average', 'average', 'athletic', 'curvy'] as const, rnd),
    faceShape: pick(['oval', 'round', 'angular', 'heart'] as const, rnd),
    skinTone: pick(SKIN_TONES, rnd),
    eyeColor: pick(EYE_COLORS, rnd),
    eyebrowStyle: pick(['natural', 'arched', 'thick'] as const, rnd),
    lipColor: pick(LIP_COLORS, rnd),
    facialHair: kind === 'male' && grown ? pick(['none', 'none', 'none', 'stubble', 'moustache', 'goatee', 'beard'] as const, rnd) : 'none',
    hairStyle: pick(HAIR_FOR[kind], rnd),
    hairColor: a.ageGroup === 'elder' ? '#d1d5db' : pick(NATURAL_HAIR, rnd),
    outfitStyle: pick(DAYWEAR[kind], rnd),
    topColor: pick(OUTFIT_COLORS, rnd),
    bottomColor: pick(['#1e293b', '#475569', '#2563eb', '#7c5a3a', '#0f766e'], rnd),
    shoeColor: pick(['#f8fafc', '#1e293b', '#7c5a3a'], rnd),
    pattern: pick(['none', 'none', 'none', 'stripes', 'dots', 'check', 'flowers'] as const, rnd),
    accessory: 'none',
    hat: 'none',
    glasses: pick(['none', 'none', 'none', 'glasses', 'round'] as const, rnd),
    details: rnd() < 0.3 ? ['freckles'] : kind === 'female' && rnd() < 0.4 ? ['earrings'] : [],
    shape: someShape(rnd),
    outfits: undefined,
  };
}

/** A new member of a family; relatives take the surname of `anchor`, everything can be edited afterwards */
export function createNewSim(family: SimCharacter[], role: FamilyRoleId = 'none', anchor?: SimCharacter, day = 1): SimCharacter {
  const isChild = role === 'child';
  // A partner of the opposite sex by default; otherwise the family alternates
  const gender =
    role === 'spouse' || role === 'partner'
      ? anchor?.appearance.gender === 'female'
        ? 'male'
        : 'female'
      : pick(['female', 'male'] as const);
  const used = new Set(family.map((s) => s.name.split(' ')[0]));
  const first = pick(NAMES[gender].filter((n) => !used.has(n)));
  const words = anchor?.name.trim().split(/\s+/) ?? [];
  const related = role === 'spouse' || role === 'child' || role === 'sibling';
  const last = related && words.length > 1 ? words[words.length - 1] : pick(SURNAMES);
  return {
    id: `sim_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: `${first} ${last}`,
    aspiration: pick(ASPIRATIONS),
    traits: someTraits(3),
    appearance: {
      gender,
      ageGroup: isChild ? 'child' : 'young_adult',
      bodyBuild: 'average',
      faceShape: 'oval',
      eyeColor: pick(EYE_COLORS),
      eyebrowStyle: 'natural',
      lipColor: pick(LIP_COLORS),
      facialHair: 'none',
      skinTone: related && role !== 'spouse' && anchor ? anchor.appearance.skinTone : pick(SKIN_TONES),
      hairStyle: pick(HAIR_FOR[gender === 'male' ? 'male' : 'female']),
      shape: someShape(),
      hairColor: pick(NATURAL_HAIR),
      topColor: pick(OUTFIT_COLORS),
      bottomColor: '#1e293b',
      shoeColor: '#f8fafc',
      outfitStyle: isChild ? 'sporty' : pick(DAYWEAR[gender === 'male' ? 'male' : 'female']),
      accessory: 'none',
    },
    needs: { energy: 85, hunger: 82, bladder: 88, fun: 80, social: 80, hygiene: 90, comfort: 85 },
    skills: createEmptySkills(),
    x: 4.5 + (family.length % 2) * 1.4,
    z: 5.5 + (family.length % 3) * 0.6,
    rotationY: 0,
    targetX: 4.5,
    targetZ: 5.5,
    currentAction: null,
    careerId: 'designer',
    careerLevel: 1,
    careerTitle: 'Без роботи',
    careerPerformance: 20,
    // Which job to take is the first decision of a new life
    isUnemployed: true,
    moodlets: [],
    memories: [{ id: `mem_join_${Date.now()}`, day, text: 'Початок нового життя', emotion: 'happy' }],
    ageDays: 0,
    bornOnDay: day,
  };
}
