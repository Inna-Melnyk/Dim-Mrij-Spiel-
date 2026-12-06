import { EMOTION_META, NEED_META, SKILL_META, TRAIT_META } from '../data/catalog';
import { NeedKey, SimEmotionId, SkillKey, TraitId } from '../types/game';
import { UiLang, useUiPrefs } from './uiPrefs';

/** Interface texts of the main HUD in Ukrainian and English. Game content (names, careers) stays as authored. */
const STRINGS = {
  uk: {
    needs: 'Потреби',
    skills: 'Навички',
    career: 'Кар’єра',
    relationships: 'Стосунки',
    personality: 'Особистість',
    inventory: 'Речі',
    build: 'Будівництво',
    live: 'Життя',
    close: 'Закрити',
    more: 'Детальніше',
    level: 'Рівень',
    levelShort: 'р.',
    salary: 'Зарплата',
    perShift: 'за зміну',
    schedule: 'Графік',
    performance: 'Продуктивність',
    nextPromotion: 'Наступна посада',
    needsSkill: 'потрібна навичка',
    topOfCareer: 'Вершина кар’єри',
    goToWork: 'На роботу',
    atWork: 'На роботі',
    childStudies: 'Дитина ще вчиться',
    family: 'Сім’я',
    friends: 'Друзі',
    friendship: 'Дружба',
    romance: 'Романтика',
    noRelations: 'Поки що немає знайомств',
    emotion: 'Емоція',
    traits: 'Риси характеру',
    aspiration: 'Мрія',
    moodlets: 'Настрої',
    memories: 'Спогади',
    carrying: 'У руках',
    nothingCarried: 'Руки вільні',
    rewardItems: 'Особливі предмети',
    noRewardItems: 'Ще немає нагород за події',
    created: 'Створено сім’єю',
    paintings: 'Картини',
    meals: 'Страви',
    plants: 'Рослини',
    books: 'Книги',
    workouts: 'Тренування',
    household: 'Сім’я',
    switchTo: 'Керувати',
    cas: 'Персонажі',
    events: 'Події',
    community: 'Друзі та гості',
    scenarios: 'Сценарії',
    packs: 'Контент',
    walls: 'Стіни',
    camera: 'Камера',
    lowNeed: 'Низька потреба',
    ingredients: 'Продукти',
    plate: 'Тарілка з їжею',
    uiSettings: 'Інтерфейс',
    uiScale: 'Розмір панелей',
    portraitScale: 'Розмір портретів',
    language: 'Мова інтерфейсу',
    visitor: 'Гість',
    panelHeight: 'Висота панелі: потягніть або торкніться',
    weather: 'Погода',
    day: 'День',
    play: 'Продовжити',
    pause: 'Пауза',
    speed: 'Швидкість часу',
    money: 'Гроші сім’ї',
    addMember: 'Додати члена сім’ї',
    buildPaused: 'Пауза · Будівництво',
  },
  en: {
    needs: 'Needs',
    skills: 'Skills',
    career: 'Career',
    relationships: 'Relationships',
    personality: 'Personality',
    inventory: 'Items',
    build: 'Build',
    live: 'Live',
    close: 'Close',
    more: 'Details',
    level: 'Level',
    levelShort: 'lv.',
    salary: 'Salary',
    perShift: 'per shift',
    schedule: 'Schedule',
    performance: 'Performance',
    nextPromotion: 'Next position',
    needsSkill: 'requires skill',
    topOfCareer: 'Top of the career',
    goToWork: 'Go to work',
    atWork: 'At work',
    childStudies: 'Still at school',
    family: 'Family',
    friends: 'Friends',
    friendship: 'Friendship',
    romance: 'Romance',
    noRelations: 'No acquaintances yet',
    emotion: 'Emotion',
    traits: 'Traits',
    aspiration: 'Aspiration',
    moodlets: 'Moodlets',
    memories: 'Memories',
    carrying: 'Carrying',
    nothingCarried: 'Hands are free',
    rewardItems: 'Special items',
    noRewardItems: 'No event rewards yet',
    created: 'Made by the household',
    paintings: 'Paintings',
    meals: 'Meals',
    plants: 'Plants',
    books: 'Books',
    workouts: 'Workouts',
    household: 'Household',
    switchTo: 'Control',
    cas: 'Sims',
    events: 'Events',
    community: 'Friends & visits',
    scenarios: 'Scenarios',
    packs: 'Content',
    walls: 'Walls',
    camera: 'Camera',
    lowNeed: 'Low need',
    ingredients: 'Groceries',
    plate: 'Plate of food',
    uiSettings: 'Interface',
    uiScale: 'Panel size',
    portraitScale: 'Portrait size',
    language: 'Interface language',
    visitor: 'Guest',
    panelHeight: 'Panel height: drag or tap',
    weather: 'Weather',
    day: 'Day',
    play: 'Resume',
    pause: 'Pause',
    speed: 'Game speed',
    money: 'Household funds',
    addMember: 'Add household member',
    buildPaused: 'Paused · Build',
  },
} as const;

export type UiStringKey = keyof (typeof STRINGS)['uk'];

const NEED_EN: Record<NeedKey, string> = {
  energy: 'Energy',
  hunger: 'Hunger',
  bladder: 'Bladder',
  hygiene: 'Hygiene',
  fun: 'Fun',
  social: 'Social',
  comfort: 'Comfort',
};

const SKILL_EN: Record<SkillKey, string> = {
  cooking: 'Cooking',
  creativity: 'Creativity',
  fitness: 'Fitness',
  logic: 'Logic',
  charisma: 'Charisma',
  gardening: 'Gardening',
  programming: 'Programming',
  music: 'Music',
};

const EMOTION_EN: Record<SimEmotionId, string> = {
  happy: 'Happy',
  excited: 'Inspired',
  confident: 'Confident',
  romantic: 'Flirty',
  bored: 'Bored',
  lonely: 'Lonely',
  sad: 'Sad',
  stressed: 'Stressed',
  angry: 'Angry',
};

const TRAIT_EN: Record<TraitId, string> = {
  creative: 'Creative',
  foodie: 'Foodie',
  active: 'Active',
  genius: 'Genius',
  friendly: 'Friendly',
  neat: 'Neat',
  gardener: 'Gardener',
};

const REL_EN: Record<string, string> = {
  Вороги: 'Enemies',
  Суперники: 'Rivals',
  Незнайомці: 'Strangers',
  Знайомі: 'Acquaintances',
  Друзі: 'Friends',
  'Найкращі друзі': 'Best friends',
  'Справжнє кохання': 'True love',
  'Закохана пара': 'Couple in love',
  Симпатія: 'Crush',
};

export interface Translator {
  lang: UiLang;
  t: (key: UiStringKey) => string;
  need: (k: NeedKey) => string;
  skill: (k: SkillKey) => string;
  emotion: (k: SimEmotionId) => string;
  trait: (k: TraitId) => string;
  rel: (label: string) => string;
}

export function makeTranslator(lang: UiLang): Translator {
  const en = lang === 'en';
  return {
    lang,
    t: (key) => STRINGS[lang][key],
    need: (k) => (en ? NEED_EN[k] : NEED_META[k].label),
    skill: (k) => (en ? SKILL_EN[k] : SKILL_META[k].label),
    emotion: (k) => (en ? EMOTION_EN[k] : EMOTION_META[k].label),
    trait: (k) => (en ? TRAIT_EN[k] : TRAIT_META[k].label),
    rel: (label) => (en ? REL_EN[label] ?? label : label),
  };
}

export function useT(): Translator {
  const { lang } = useUiPrefs();
  return makeTranslator(lang);
}
