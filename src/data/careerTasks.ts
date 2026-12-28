import { CareerId, SkillKey } from '../types/game';

/** Something a Sim does outside work that the game can count. */
export type CareerTaskKind = 'practice' | 'meal' | 'painting' | 'garden' | 'project' | 'chat';

export interface CareerTaskDef {
  kind: CareerTaskKind;
  /** Only for practice tasks */
  skill?: SkillKey;
  /** Game minutes for practice, otherwise how many times */
  target: number;
}

const practice = (skill: SkillKey, minutes: number): CareerTaskDef => ({ kind: 'practice', skill, target: minutes });
const meal = (target: number): CareerTaskDef => ({ kind: 'meal', target });
const painting = (target: number): CareerTaskDef => ({ kind: 'painting', target });
const garden = (target: number): CareerTaskDef => ({ kind: 'garden', target });
const project = (target: number): CareerTaskDef => ({ kind: 'project', target });
const chat = (target: number): CareerTaskDef => ({ kind: 'chat', target });

/** One task per level (1..7), done once at that level before the next promotion. */
export const LEVEL_TASKS: Record<CareerId, CareerTaskDef[]> = {
  doctor: [practice('logic', 120), chat(3), practice('logic', 240), practice('fitness', 120), chat(6), practice('charisma', 180), practice('logic', 480)],
  teacher: [chat(3), practice('logic', 120), practice('charisma', 180), chat(6), practice('creativity', 120), practice('charisma', 360), chat(12)],
  chef: [meal(2), practice('cooking', 120), meal(4), garden(4), meal(6), chat(6), meal(10)],
  artist: [practice('creativity', 120), painting(1), practice('creativity', 240), painting(2), chat(6), painting(3), painting(5)],
  programmer: [practice('programming', 120), project(1), practice('programming', 240), practice('logic', 180), chat(6), project(2), project(4)],
  business: [chat(3), practice('logic', 120), practice('charisma', 180), chat(6), practice('logic', 240), practice('charisma', 300), chat(12)],
  scientist: [garden(3), practice('logic', 120), garden(6), practice('gardening', 120), practice('logic', 240), chat(6), garden(12)],
  musician: [practice('music', 120), practice('music', 180), chat(4), practice('music', 300), practice('charisma', 180), chat(10), practice('music', 480)],
  designer: [practice('creativity', 120), painting(1), practice('creativity', 240), practice('programming', 120), chat(6), painting(2), painting(4)],
};

/** The daily task rotates through these. */
export const DAILY_TASKS: Record<CareerId, CareerTaskDef[]> = {
  doctor: [practice('logic', 45), chat(2), practice('fitness', 30)],
  teacher: [practice('charisma', 45), practice('logic', 30), chat(2)],
  chef: [meal(1), practice('cooking', 45), chat(2)],
  artist: [practice('creativity', 60), chat(2), practice('creativity', 45)],
  programmer: [practice('programming', 60), practice('logic', 45), chat(2)],
  business: [chat(2), practice('charisma', 45), practice('logic', 45)],
  scientist: [practice('gardening', 30), practice('logic', 45), chat(2)],
  musician: [practice('music', 60), practice('charisma', 30), practice('music', 45)],
  designer: [practice('creativity', 60), chat(2), practice('programming', 30)],
};

const SKILL_WORK: Record<SkillKey, { uk: string; en: string }> = {
  cooking: { uk: 'Куховарити', en: 'Cook' },
  creativity: { uk: 'Малювати або творити', en: 'Paint or create' },
  fitness: { uk: 'Тренуватися', en: 'Work out' },
  logic: { uk: 'Читати або грати в шахи', en: 'Read or play chess' },
  charisma: { uk: 'Тренувати промову чи спілкування', en: 'Practise speaking' },
  gardening: { uk: 'Доглядати рослини', en: 'Tend plants' },
  programming: { uk: 'Програмувати', en: 'Code' },
  music: { uk: 'Грати музику', en: 'Play music' },
  handiness: { uk: 'Майструвати', en: 'Do some handiwork' },
  writing: { uk: 'Писати', en: 'Write' },
  parenting: { uk: 'Доглядати дітей', en: 'Look after children' },
};

export function careerTaskLabel(task: CareerTaskDef, lang: 'uk' | 'en' = 'uk'): string {
  const en = lang === 'en';
  switch (task.kind) {
    case 'practice':
      return SKILL_WORK[task.skill ?? 'logic'][en ? 'en' : 'uk'];
    case 'meal':
      return en ? 'Cook meals' : 'Приготувати страви';
    case 'painting':
      return en ? 'Finish paintings' : 'Намалювати картини';
    case 'garden':
      return en ? 'Work on the garden bed' : 'Попрацювати на грядці';
    case 'project':
      return en ? 'Finish IT projects' : 'Завершити ІТ-проєкти';
    case 'chat':
      return en ? 'Talk to people' : 'Поспілкуватися з людьми';
  }
}

/** "20/45 хв", "1/2 год" for long practice, "2/4" for counted tasks. */
export function careerTaskProgress(task: CareerTaskDef, progress: number, lang: 'uk' | 'en' = 'uk'): string {
  const p = Math.min(task.target, Math.floor(progress));
  if (task.kind !== 'practice') return `${p}/${task.target}`;
  if (task.target < 120) return `${p}/${task.target} ${lang === 'en' ? 'min' : 'хв'}`;
  const h = Math.floor((p / 60) * 10) / 10;
  return `${lang === 'en' ? h : String(h).replace('.', ',')}/${task.target / 60} ${lang === 'en' ? 'h' : 'год'}`;
}
