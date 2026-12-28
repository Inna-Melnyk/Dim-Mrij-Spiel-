import type { SkillKey, TraitId } from '../types/game';

/** Everything the skill screens say about a skill. Every unlock listed here is applied by the engine. */

export type SkillCategory = 'creative' | 'mind' | 'home' | 'social' | 'body';

export const SKILL_CATEGORIES: Array<{ id: SkillCategory; label: string }> = [
  { id: 'creative', label: 'Творчість' },
  { id: 'mind', label: 'Інтелект' },
  { id: 'home', label: 'Побут' },
  { id: 'social', label: 'Соціальні' },
  { id: 'body', label: 'Фізичні' },
];

export interface SkillGuide {
  category: SkillCategory;
  unlocks: Array<{ level: number; text: string }>;
  /** What to do to get better at it */
  how: string;
}

export const SKILL_GUIDE: Record<SkillKey, SkillGuide> = {
  creativity: {
    category: 'creative',
    unlocks: [
      { level: 1, text: 'Маленькі й середні картини, чотири стилі' },
      { level: 3, text: 'Великі картини, туш і мінімалізм' },
      { level: 5, text: 'Вітраж, портрети й нічні міста' },
      { level: 7, text: 'Мозаїка, шедеври трапляються частіше' },
      { level: 10, text: 'Усі картини на 20% дорожчі' },
    ],
    how: 'Малювати на мольберті, дітям — крейдою за столиком',
  },
  music: {
    category: 'creative',
    unlocks: [
      { level: 1, text: 'Грати й писати пісні за гроші' },
      { level: 3, text: 'За музику платять на 25% більше' },
      { level: 5, text: 'Серенада для коханої людини, +50% заробітку' },
      { level: 7, text: 'За музику платять на 80% більше' },
      { level: 10, text: 'За музику платять удвічі більше' },
    ],
    how: 'Піаніно, гітара, барабани, караоке',
  },
  writing: {
    category: 'creative',
    unlocks: [
      { level: 1, text: 'Статті: гонорар одразу' },
      { level: 3, text: 'Оповідання: гроші щодня протягом 6 днів' },
      { level: 5, text: 'Романи: гроші щодня протягом 10 днів' },
      { level: 7, text: 'Пишеться на чверть швидше' },
      { level: 10, text: 'Книга життя: гроші щодня протягом 14 днів' },
    ],
    how: 'Комп’ютер або письмовий стіл: «Писати», блог, нотатки',
  },
  logic: {
    category: 'mind',
    unlocks: [
      { level: 1, text: 'Шахи, задачі, наукові книжки' },
      { level: 3, text: 'Підручники дають на 10% більше' },
      { level: 5, text: 'Підручники дають на 20% більше' },
      { level: 7, text: 'Підручники дають на 30% більше' },
      { level: 10, text: 'Усі навички ростуть на 10% швидше' },
    ],
    how: 'Шахи, задачі, наукова книга, уроки',
  },
  programming: {
    category: 'mind',
    unlocks: [
      { level: 1, text: 'Вебсайти на продаж' },
      { level: 3, text: 'Бета-версії: проєкти на чверть дорожчі' },
      { level: 5, text: 'Релізи: проєкти в півтора раза дорожчі' },
      { level: 7, text: 'Доступні ігри та ШІ-сервіси' },
      { level: 10, text: 'Усі проєкти ще на 20% дорожчі' },
    ],
    how: 'Комп’ютер: «Проєкт» або «Вчити код»',
  },
  cooking: {
    category: 'home',
    unlocks: [
      { level: 1, text: 'Салат і омлет' },
      { level: 3, text: 'Борщ, менше пожеж на кухні' },
      { level: 5, text: 'Лосось на грилі, їжа ситніша на 30%' },
      { level: 7, text: 'Страви найвищої якості' },
      { level: 10, text: 'Плита ніколи не загоряється' },
    ],
    how: 'Готувати на плиті, грилі чи стільниці, кулінарна книга',
  },
  gardening: {
    category: 'home',
    unlocks: [
      { level: 1, text: 'Полуниця й соняшники' },
      { level: 3, text: 'Добірний врожай: на чверть дорожчий' },
      { level: 5, text: 'Золоті троянди, врожай у півтора раза дорожчий' },
      { level: 7, text: 'Золоті троянди найвищої якості' },
      { level: 10, text: 'Увесь урожай ще на 20% дорожчий' },
    ],
    how: 'Саджати, поливати, збирати, доглядати рослини',
  },
  handiness: {
    category: 'home',
    unlocks: [
      { level: 1, text: 'Лагодити й змащувати техніку' },
      { level: 3, text: '«Міцніше»: річ більше не ламається' },
      { level: 5, text: '«Зручніше»: річ дає на 25% більше' },
      { level: 7, text: 'Ремонт удвічі швидший, речі ламаються вдвічі рідше' },
      { level: 10, text: '«Ідеально»: річ дає на 50% більше' },
    ],
    how: 'Торкнутися речі: «Майструвати» або «Полагодити»',
  },
  charisma: {
    category: 'social',
    unlocks: [
      { level: 1, text: 'Розмови й промови перед дзеркалом' },
      { level: 3, text: '«Щиро похвалити», дружба росте на 10% швидше' },
      { level: 5, text: 'Дружба й кохання ростуть на 20% швидше' },
      { level: 7, text: '«Надихнути», стосунки ростуть на 30% швидше' },
      { level: 10, text: 'Стосунки ростуть на 40% швидше' },
    ],
    how: 'Спілкуватися, тренувати промову чи усмішку',
  },
  parenting: {
    category: 'social',
    unlocks: [
      { level: 1, text: 'Догляд і уроки з дітьми' },
      { level: 3, text: 'Догляд дає малюкам на 20% більше' },
      { level: 5, text: 'Малюки вчаться у вас на 30% швидше' },
      { level: 7, text: 'Як наставник, учите дітей удвічі швидше' },
      { level: 10, text: 'Діти вдома вчаться всього на 20% швидше' },
    ],
    how: 'Доглядати й навчати малюків, допомагати з уроками',
  },
  fitness: {
    category: 'body',
    unlocks: [
      { level: 1, text: 'Тренування й плавання' },
      { level: 3, text: 'Втома накопичується на 8% повільніше' },
      { level: 5, text: 'Втома накопичується на 15% повільніше' },
      { level: 7, text: 'Втома накопичується на 22% повільніше' },
      { level: 10, text: 'Втома накопичується на 30% повільніше' },
    ],
    how: 'Доріжка, гантелі, йога, басейн, пробіжка',
  },
};

/** Percent faster: what a character takes to */
export const TRAIT_SKILLS: Record<TraitId, Partial<Record<SkillKey, number>>> = {
  creative: { creativity: 35, writing: 20, music: 15 },
  foodie: { cooking: 35 },
  active: { fitness: 35, handiness: 15 },
  genius: { logic: 35, programming: 20, writing: 15 },
  friendly: { charisma: 35, parenting: 20 },
  neat: { handiness: 35 },
  gardener: { gardening: 35 },
};

// --- Writing ---------------------------------------------------------------------------------------

export type WritingKind = 'article' | 'story' | 'novel' | 'opus';

export interface WritingDef {
  id: WritingKind;
  label: string;
  icon: string;
  minSkill: number;
  /** Game minutes altogether; long ones take several sittings */
  minutes: number;
  /** Paid at once, or every morning for `days` */
  pay: number;
  days: number;
  titles: string[];
}

export const WRITINGS: WritingDef[] = [
  {
    id: 'article',
    label: 'Стаття',
    icon: '📰',
    minSkill: 1,
    minutes: 75,
    pay: 75,
    days: 0,
    titles: ['Десять ідей для вихідних', 'Чому кава смачніша вранці', 'Сад на підвіконні', 'Місто очима кота', 'Як не проспати роботу'],
  },
  {
    id: 'story',
    label: 'Оповідання',
    icon: '📄',
    minSkill: 3,
    minutes: 180,
    pay: 42,
    days: 6,
    titles: ['Лист без адреси', 'Останній трамвай', 'Яблуневий рік', 'Дім на пагорбі', 'Коли замовкли цвіркуни'],
  },
  {
    id: 'novel',
    label: 'Роман',
    icon: '📖',
    minSkill: 5,
    minutes: 420,
    pay: 85,
    days: 10,
    titles: ['Маяк на краю літа', 'Мрія завдовжки в життя', 'Таємниця старого млина', 'Ріка пам’ятає все', 'Сезон падаючих зірок'],
  },
  {
    id: 'opus',
    label: 'Книга життя',
    icon: '📚',
    minSkill: 10,
    minutes: 720,
    pay: 170,
    days: 14,
    titles: ['Усі наші завтра', 'Абетка щастя', 'Сто вікон', 'Тиша між словами'],
  },
];
export const WRITING_MAP = Object.fromEntries(WRITINGS.map((w) => [w.id, w])) as Record<WritingKind, WritingDef>;
/** One sitting, game minutes */
export const WRITING_SITTING = 120;
