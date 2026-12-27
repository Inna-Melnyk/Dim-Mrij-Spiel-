import {
  ASPIRATIONS,
  EYE_COLORS,
  HAIR_STYLES,
  LIP_COLORS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SKIN_TONES,
  TRAIT_META,
} from '../data/catalog';
import { createEmptySkills } from '../data/content';
import { FamilyRoleId, SimCharacter, TraitId } from '../types/game';

const NAMES = {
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

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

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
  const traits = Object.keys(TRAIT_META) as TraitId[];
  const t1 = pick(traits);
  return {
    id: `sim_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: `${first} ${last}`,
    aspiration: pick(ASPIRATIONS),
    traits: [t1, pick(traits.filter((t) => t !== t1))],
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
      hairStyle: gender === 'male' ? 'short' : pick(HAIR_STYLES).id,
      hairColor: pick(NATURAL_HAIR),
      topColor: pick(OUTFIT_COLORS),
      bottomColor: '#1e293b',
      shoeColor: '#f8fafc',
      outfitStyle: isChild ? 'sporty' : pick(OUTFIT_STYLES.filter((o) => o.id !== 'dress' || gender === 'female')).id,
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
