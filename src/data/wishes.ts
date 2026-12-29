import { canLearn } from '../engine/ageRules';
import { CareerId, GameState, SimCharacter, SimEmotionId, SkillKey } from '../types/game';
import { SKILL_META } from './catalog';
import { TOWN_LOTS } from './town';
import { homeValue } from '../engine/town';
import { hasActiveJob } from '../engine/career';
import { AGE_STAGE_META, getSimAgeGroup } from '../engine/lifecycle';
import { isCouple } from '../engine/social';

/** What a Sim has done over a lifetime. Counted in the simulation step. */
export type TallyKey = 'meal' | 'painting' | 'garden' | 'workout' | 'book' | 'chat' | 'money' | 'skill' | 'fish';

export interface Wish {
  id: string;
  defId: string;
  /** The person or skill it is about */
  subject?: string;
  subjectName?: string;
  progress: number;
  target: number;
  sinceDay: number;
}

export interface WishDef {
  id: string;
  icon: string;
  points: number;
  target?: number;
  label: (w: Wish) => string;
  /** One line on what counts */
  how: string;
  /** Tally that moves it on */
  tally?: TallyKey;
  /** Finished actions (id without the time stamp) that move it on */
  actions?: string[];
  /** Social act of any kind, or only a romantic one, with the subject */
  social?: 'any' | 'romantic';
  /** True as soon as the world looks like this */
  met?: (sim: SimCharacter, state: GameState, w: Wish) => boolean;
  /** How much a Sim is drawn to it now; 0 = not possible */
  weight: (sim: SimCharacter, state: GameState) => number;
  subject?: (sim: SimCharacter, state: GameState) => { id: string; name: string; target?: number } | null;
}

const grown = (s: SimCharacter) => AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime || getSimAgeGroup(s) === 'elder';
const older = (s: SimCharacter) => grown(s) || getSimAgeGroup(s) === 'teen';
const owns = (state: GameState, ...ids: string[]) =>
  state.house.furniture.some((f) => ids.some((id) => f.catalogId.includes(id)));
const first = (s: { name: string }) => s.name.split(' ')[0];
const oneOf = <T>(list: T[]): T | null => (list.length ? list[Math.floor(Math.random() * list.length)] : null);

export const partnerOf = (sim: SimCharacter, state: GameState): SimCharacter | undefined => {
  const rel = state.relationships.find((r) => isCouple(r) && (r.simAId === sim.id || r.simBId === sim.id));
  const id = rel && (rel.simAId === sim.id ? rel.simBId : rel.simAId);
  return state.sims.find((s) => s.id === id && !s.isVisitor);
};

const family = (sim: SimCharacter, state: GameState) =>
  state.sims.filter((s) => s.id !== sim.id && !s.isVisitor && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s)));

const likes = (sim: SimCharacter, ...traits: string[]) => (sim.traits.some((t) => traits.includes(t)) ? 2 : 1);

export const WISHES: WishDef[] = [
  {
    id: 'cook',
    actions: ['make_sandwich', 'chop_salad', 'grill_veggies'],
    how: 'Плита, гриль, салат або бутерброд',
    icon: '🍳',
    points: 40,
    tally: 'meal',
    label: () => 'Приготувати страву',
    weight: (s) => (older(s) ? likes(s, 'foodie') : 0),
  },
  {
    id: 'cook_many',
    actions: ['make_sandwich', 'chop_salad', 'grill_veggies'],
    how: 'Плита, гриль, салат або бутерброд',
    icon: '🍲',
    points: 90,
    target: 3,
    tally: 'meal',
    label: () => 'Приготувати три страви',
    weight: (s) => (grown(s) && s.aspiration.includes('кухар') ? 2 : 0),
  },
  {
    id: 'paint',
    how: 'Домалювати на мольберті до 100%',
    icon: '🎨',
    points: 80,
    tally: 'painting',
    label: () => 'Закінчити картину',
    weight: (s, g) => (older(s) && owns(g, 'easel') ? likes(s, 'creative') : 0),
  },
  {
    id: 'garden',
    how: 'Саджати чи поливати рослини',
    icon: '🌱',
    points: 45,
    target: 2,
    tally: 'garden',
    label: () => 'Попрацювати в саду',
    weight: (s, g) => (older(s) && owns(g, 'garden') ? 1.5 : 0),
  },
  {
    id: 'collect',
    actions: ['find'],
    how: 'Торкніться горбочка землі, метелика чи знахідки на траві',
    icon: '🔎',
    points: 40,
    label: () => 'Знайти щось цікаве',
    weight: (s, g) => (g.finds?.some((x) => x.at === 'home') && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s)) ? likes(s, 'gardener', 'active', 'genius') : 0),
  },
  {
    id: 'workout',
    actions: ['stretch_rug'],
    how: 'Тренажер, гантелі, килимок або пробіжка',
    icon: '💪',
    points: 45,
    tally: 'workout',
    label: () => 'Потренуватися',
    weight: (s) => (older(s) ? likes(s, 'active') : 0),
  },
  {
    id: 'read',
    actions: ['lamp_arc'],
    how: 'Будь-яка книжка вдома',
    icon: '📖',
    points: 45,
    tally: 'book',
    label: () => 'Почитати книжку',
    weight: (s, g) => (getSimAgeGroup(s) !== 'toddler' && owns(g, 'book', 'shelf') ? likes(s, 'genius', 'bookworm') : 0),
  },
  {
    id: 'earn',
    how: 'Зарплата й інші заробітки',
    icon: '💰',
    points: 70,
    target: 500,
    tally: 'money',
    label: () => 'Заробити §500',
    weight: (s) => (grown(s) ? 1 : 0),
  },
  {
    id: 'skill',
    how: 'Займатися цією справою до нового рівня',
    icon: '⭐',
    points: 100,
    label: (w) => `Розвинути навичку: ${w.subjectName}`,
    weight: (s) => (getSimAgeGroup(s) !== 'toddler' ? 2 : 0),
    subject: (s) => {
      const list = (Object.keys(s.skills) as SkillKey[]).filter((k) => s.skills[k].level < 7 && k !== 'parenting' && canLearn(s, k));
      const k = oneOf(list);
      return k ? { id: `${k}:${s.skills[k].level + 1}`, name: `${SKILL_META[k].label} ${s.skills[k].level + 1}` } : null;
    },
    met: (s, _g, w) => {
      const [k, lvl] = (w.subject ?? '').split(':');
      return (s.skills[k as SkillKey]?.level ?? 0) >= Number(lvl);
    },
  },
  {
    id: 'talk',
    how: 'Будь-яка приязна розмова',
    icon: '💬',
    points: 30,
    target: 2,
    social: 'any',
    label: (w) => `Поспілкуватися: ${w.subjectName}`,
    weight: (s, g) => (family(s, g).length ? 1.6 : 0),
    subject: (s, g) => {
      const o = oneOf(family(s, g));
      return o && { id: o.id, name: first(o) };
    },
  },
  {
    id: 'romance',
    how: 'Будь-яка романтична дія',
    icon: '💗',
    points: 50,
    social: 'romantic',
    label: (w) => `Романтична мить: ${w.subjectName}`,
    weight: (s, g) => (grown(s) && partnerOf(s, g) ? 2 : 0),
    subject: (s, g) => {
      const o = partnerOf(s, g);
      return o ? { id: o.id, name: first(o) } : null;
    },
  },
  {
    id: 'guest',
    how: 'Запросити через телефон',
    icon: '🚪',
    points: 60,
    label: () => 'Прийняти гостя вдома',
    weight: (s, g) => (older(s) && g.friends.length ? 1.2 : 0),
    met: (_s, g) => !g.visitingFriendId && g.sims.some((x) => x.isVisitor && x.visitorFriendId),
  },
  {
    id: 'visit',
    how: 'Мапа, а тоді дім сусідів',
    icon: '🏡',
    points: 60,
    label: () => 'Завітати до сусідів',
    weight: (s, g) => (older(s) && g.friends.length ? 0.9 : 0),
    met: (_s, g) => Boolean(g.visitingFriendId) && !g.venue,
  },
  {
    id: 'townday',
    how: 'Телефон → «Вийти в місто»: кав’ярня або парк',
    icon: '🌳',
    points: 60,
    label: () => 'Вийти в кав’ярню чи парк',
    weight: (s) => (older(s) ? 0.9 : 0.6),
    met: (s, g) => Boolean(g.venue) && g.sims.some((x) => x.id === s.id),
  },
  {
    id: 'friend',
    how: 'Дружба 60 або більше',
    icon: '🤝',
    points: 120,
    label: (w) => `Подружитися: ${w.subjectName}`,
    weight: (s, g) => (older(s) && g.friends.some((f) => f.friendship < 60) ? 0.8 : 0),
    subject: (_s, g) => {
      const f = oneOf(g.friends.filter((x) => x.friendship < 60));
      return f && { id: f.id, name: first(f) };
    },
    met: (_s, g, w) => (g.friends.find((f) => f.id === w.subject)?.friendship ?? 0) >= 60,
  },
  {
    id: 'buy',
    how: 'Будь-який предмет у режимі будівництва',
    icon: '🛋️',
    points: 40,
    label: () => 'Купити щось нове для дому',
    weight: (s, g) => (grown(s) && g.money > 300 ? 1 : 0),
    subject: (_s, g) => ({ id: String(g.stats.furnitureBought), name: '' }),
    met: (_s, g, w) => g.stats.furnitureBought > Number(w.subject ?? 0),
  },
  {
    id: 'promotion',
    how: 'Наступний рівень у кар’єрі',
    icon: '📈',
    points: 150,
    label: () => 'Отримати підвищення',
    weight: (s) => (hasActiveJob(s, AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime) && s.careerLevel < 8 ? 1.4 : 0),
    subject: (s) => ({ id: String(s.careerLevel), name: '' }),
    met: (s, _g, w) => s.careerLevel > Number(w.subject ?? 0),
  },
  {
    id: 'bath',
    how: 'Торкнутися ванни',
    icon: '🛁',
    points: 35,
    actions: ['bubble_bath', 'bath_duck'],
    label: () => 'Полежати у ванні',
    weight: (s, g) => (older(s) && owns(g, 'bath') ? 0.8 : 0),
  },
  {
    id: 'dance',
    how: 'Колонка або торкнутися себе',
    icon: '💃',
    points: 30,
    actions: ['self_dance', 'dance_stereo'],
    label: () => 'Потанцювати',
    weight: (s) => (getSimAgeGroup(s) !== 'toddler' ? 0.8 : 0),
  },
  {
    id: 'movie',
    how: 'Будь-яка передача',
    icon: '🎬',
    points: 40,
    actions: ['watch_movie', 'watch_cartoons', 'watch_sport', 'watch_cooking', 'watch_news', 'watch_videos'],
    label: () => 'Подивитися телевізор',
    weight: (s, g) => (owns(g, 'tv_') ? 0.8 : 0),
  },
  {
    id: 'music',
    how: 'Піаніно, гітара або барабани',
    icon: '🎵',
    points: 45,
    actions: ['play_guitar', 'play_piano', 'play_drums', 'practice_guitar', 'practice_scales', 'drum_practice', 'compose_song'],
    label: () => 'Зіграти на інструменті',
    weight: (s, g) => (owns(g, 'piano', 'guitar', 'drum') ? 1.2 : 0),
  },
  {
    id: 'fish',
    how: 'Вудка на причалі: «Вийти в місто», «Озеро»',
    icon: '🎣',
    points: 60,
    tally: 'fish',
    label: () => 'Зловити рибу',
    weight: (s, g) => (getSimAgeGroup(s) === 'toddler' ? 0 : s.tally?.fish || g.album?.length ? 0.8 : 0.35),
  },
  {
    id: 'swim',
    how: 'Басейн удома або озеро влітку',
    icon: '🏊',
    points: 45,
    actions: ['swim_laps', 'float_pool', 'pool_tread', 'pool_jump', 'pool_edge', 'swim_ladder', 'dive_board', 'ride_slide', 'ride_ring', 'lie_mattress'],
    label: () => 'Поплавати',
    weight: (s, g) => (owns(g, 'outdoor_pool') ? 1.2 : 0),
  },
  {
    id: 'games',
    how: 'Настільна гра, комп’ютер, іграшки або тварина',
    icon: '🎮',
    points: 35,
    actions: ['play_games', 'board_game', 'play_chess', 'play_toys', 'play_blocks', 'play_solitaire', 'do_puzzles', 'study_chess', 'ride_horse', 'pet_play'],
    label: () => 'Погратися',
    weight: (s) => (['child', 'teen'].includes(getSimAgeGroup(s)) ? 2 : 0.5),
  },
  {
    id: 'hangout',
    how: 'Торкнутися себе: «Піти гуляти…»',
    icon: '🛹',
    points: 45,
    actions: ['teen_walk', 'teen_cafe', 'teen_skate', 'teen_movies', 'teen_party'],
    label: () => 'Погуляти з друзями',
    weight: (s) => (getSimAgeGroup(s) === 'teen' ? 2.2 : 0),
  },
  {
    id: 'homework',
    how: 'Торкнутися себе після школи',
    icon: '📘',
    points: 45,
    actions: ['do_homework', 'study_school_desk'],
    label: () => 'Зробити домашнє завдання',
    weight: (s) => (['child', 'teen'].includes(getSimAgeGroup(s)) ? 1.5 : 0),
  },
  {
    id: 'grade',
    how: 'Школа й домашні завдання',
    icon: '🎓',
    points: 120,
    label: () => 'Отримати кращу оцінку',
    weight: (s) => (s.school && s.school.grade !== 'A' && ['child', 'teen'].includes(getSimAgeGroup(s)) ? 1.2 : 0),
    subject: (s) => ({ id: s.school?.grade ?? 'C', name: '' }),
    met: (s, _g, w) => Boolean(s.school && s.school.grade < (w.subject ?? 'A')),
  },
  {
    id: 'nature',
    how: 'Торкнутися себе або годувати птахів',
    icon: '🌌',
    points: 30,
    actions: ['self_sky_gaze', 'watch_birds', 'self_meditate', 'feed_birds'],
    label: () => 'Помилуватися природою',
    weight: (s) => (older(s) ? 0.7 : 0),
  },
  {
    id: 'rest',
    how: 'Посидіти, подрімати чи випити чаю',
    icon: '😌',
    points: 25,
    actions: ['self_meditate', 'relax', 'lounge_sofa', 'sunbathe', 'swing_relax', 'self_breathe', 'sit_bench', 'sit_stool', 'sit_bar', 'sit_classic', 'sit_fjord', 'sit_loveseat', 'sit_pouf', 'sit_chair', 'picnic_chat', 'nap', 'nap_lshape', 'nap_single', 'power_nap', 'phone_sofa', 'meditate_mat', 'lamp_cozy', 'lamp_tripod', 'warm_up', 'warm_fireplace', 'drink_tea', 'tea_break', 'listen_music'],
    label: () => 'Просто відпочити',
    weight: (s) => (older(s) ? 0.8 : 0),
  },
];
export const WISH_MAP: Record<string, WishDef> = Object.fromEntries(WISHES.map((w) => [w.id, w]));

// ---------------------------------------------------------------------------------------------
// The dream of a lifetime: four chapters each
// ---------------------------------------------------------------------------------------------

export interface GoalStep {
  label: string;
  target: number;
  now: (sim: SimCharacter, state: GameState) => number;
}
export interface LifeGoal {
  id: string;
  icon: string;
  about: string;
  stages: GoalStep[][];
}

const tallied = (label: string, key: TallyKey, target: number): GoalStep => ({ label, target, now: (s) => s.tally?.[key] ?? 0 });
const skillStep = (key: SkillKey, target: number): GoalStep => ({
  label: `${SKILL_META[key].label}: рівень ${target}`,
  target,
  now: (s) => s.skills[key].level,
});
const friendsStep = (target: number): GoalStep => ({
  label: target === 1 ? 'Мати друга' : `Мати друзів: ${target}`,
  target,
  now: (_s, g) => g.friends.filter((f) => f.friendship >= 60).length,
});
const pairs = (list: Array<[GoalStep, GoalStep]>) => list as GoalStep[][];
const craft = (skill: SkillKey, key: TallyKey, what: string, counts: number[]) =>
  pairs(([2, 4, 7, 10] as const).map((lvl, i) => [skillStep(skill, lvl), tallied(`${what}: ${counts[i]}`, key, counts[i])]));

/** What the home the family lives in is worth now */
export const homeWorth = (g: GameState): number => {
  const lotId = g.town?.households.find((h) => h.id === g.town!.activeId)?.lotId;
  return homeValue(TOWN_LOTS.find((l) => l.id === lotId) ?? TOWN_LOTS[0], g.house);
};

const childrenOf = (s: SimCharacter, g: GameState) => g.sims.filter((x) => !x.isVisitor && x.parentIds?.includes(s.id)).length;
const familyStep = (label: string, target: number, now: GoalStep['now']): GoalStep => ({ label, target, now });

export const LIFE_GOALS: LifeGoal[] = [
  {
    id: 'Архітектор мрії',
    icon: '🏠',
    about: 'Збудувати дім, про який говоритиме все місто',
    stages: pairs(
      (
        [
          [25, 9000],
          [35, 15000],
          [50, 28000],
          [70, 50000],
        ] as const
      ).map(([n, value]) => [
        familyStep(`Речей удома: ${n}`, n, (_s, g) => g.house.furniture.length),
        familyStep(`Вартість дому: §${value.toLocaleString('uk-UA')}`, value, (_s, g) => homeWorth(g)),
      ])
    ),
  },
  {
    id: 'Зірковий шеф-кухар',
    icon: '👩‍🍳',
    about: 'Готувати так, щоб просили добавки',
    stages: craft('cooking', 'meal', 'Приготувати страв', [2, 12, 35, 70]),
  },
  {
    id: 'Відомий художник',
    icon: '🎨',
    about: 'Створити картини, які житимуть століттями',
    stages: craft('creativity', 'painting', 'Намалювати картин', [1, 5, 14, 28]),
  },
  {
    id: 'Фітнес-чемпіон',
    icon: '🏅',
    about: 'Бути в найкращій формі',
    stages: craft('fitness', 'workout', 'Тренувань', [2, 10, 28, 55]),
  },
  {
    id: 'Майстер ботаніки',
    icon: '🌿',
    about: 'Виростити найкращий сад',
    stages: craft('gardening', 'garden', 'Роботи в саду', [3, 15, 40, 80]),
  },
  {
    id: 'Душа містечка',
    icon: '🎉',
    about: 'Знати й любити всіх сусідів',
    stages: pairs(
      (
        [
          [1, 2],
          [2, 4],
          [4, 7],
          [6, 10],
        ] as const
      ).map(([n, lvl]) => [friendsStep(n), skillStep('charisma', lvl)])
    ),
  },
  {
    id: 'Велика родина',
    icon: '👨‍👩‍👧‍👦',
    about: 'Дім, повний дитячого сміху',
    stages: [
      [familyStep('Мати пару', 1, (s, g) => (partnerOf(s, g) ? 1 : 0))],
      [familyStep('Стати батьком чи матір’ю', 1, childrenOf)],
      [familyStep('Виховати двох дітей', 2, childrenOf), skillStep('charisma', 4)],
      [familyStep('Родина з шести осіб', 6, (_s, g) => g.sims.filter((x) => !x.isVisitor).length), skillStep('cooking', 6)],
    ],
  },
  {
    id: 'Вершина кар’єри',
    icon: '💼',
    about: 'Дійти до найвищої посади',
    stages: pairs(
      (
        [
          [2, 1000],
          [4, 5000],
          [6, 15000],
          [8, 40000],
        ] as const
      ).map(([lvl, sum]) => [
        familyStep(`Посада ${lvl} рівня`, lvl, (s) => (s.isUnemployed ? 0 : s.careerLevel)),
        tallied(`Заробити §${sum.toLocaleString('uk-UA')}`, 'money', sum),
      ])
    ),
  },
];

export const GOAL_STAGE_POINTS = [200, 400, 800, 1500];
export const lifeGoalOf = (sim: SimCharacter): LifeGoal => LIFE_GOALS.find((g) => g.id === sim.aspiration) ?? LIFE_GOALS[0];

// ---------------------------------------------------------------------------------------------
// Rewards for the points
// ---------------------------------------------------------------------------------------------

export type PerkId =
  | 'early_bird'
  | 'light_eater'
  | 'camel'
  | 'spotless'
  | 'quick_mind'
  | 'golden_hands'
  | 'favourite'
  | 'cheerful';
export interface LifeReward {
  id: PerkId | 'boost_energy' | 'boost_all' | 'youth';
  icon: string;
  name: string;
  about: string;
  cost: number;
  /** Used up at once, may be bought again */
  once?: boolean;
}
export const LIFE_REWARDS: LifeReward[] = [
  { id: 'boost_energy', icon: '⚡', name: 'Заряд бадьорості', about: 'Одразу повна енергія', cost: 100, once: true },
  { id: 'boost_all', icon: '🧪', name: 'Чудовий день', about: 'Усі потреби на максимум', cost: 300, once: true },
  { id: 'cheerful', icon: '🌞', name: 'Життєлюб', about: 'Розваги й спілкування спадають на третину повільніше', cost: 500 },
  { id: 'golden_hands', icon: '🔧', name: 'Золоті руки', about: 'Речі майже не ламаються, ремонт удвічі швидший', cost: 600 },
  { id: 'camel', icon: '🐫', name: 'Витривалість', about: 'Туалет потрібен значно рідше', cost: 600 },
  { id: 'spotless', icon: '✨', name: 'Чистюля', about: 'Гігієна спадає вдвічі повільніше', cost: 600 },
  { id: 'light_eater', icon: '🥗', name: 'Невибагливий апетит', about: 'Голод приходить на третину повільніше', cost: 700 },
  { id: 'early_bird', icon: '🌅', name: 'Рання пташка', about: 'Енергія спадає на третину повільніше', cost: 800 },
  { id: 'favourite', icon: '🏆', name: 'Улюбленець керівництва', about: 'Кожна зміна додає більше продуктивності', cost: 900 },
  { id: 'quick_mind', icon: '🧠', name: 'Швидкий розум', about: 'Навички ростуть на чверть швидше', cost: 1000 },
  { id: 'youth', icon: '🌸', name: 'Ковток молодості', about: 'Поточний вік починається спочатку', cost: 1500, once: true },
];

// ---------------------------------------------------------------------------------------------
// Decisions at work
// ---------------------------------------------------------------------------------------------

export interface ChanceOutcome {
  text: string;
  money?: number;
  performance?: number;
  xp?: number;
  vacation?: number;
  mood?: { id: SimEmotionId; label: string };
}
export interface ChanceOption {
  label: string;
  /** Chance of the good ending before the career skill is counted in */
  chance: number;
  good: ChanceOutcome;
  bad: ChanceOutcome;
}
export interface ChanceCard {
  id: string;
  careers?: CareerId[];
  title: string;
  text: string;
  options: [ChanceOption, ChanceOption];
}
const proud = { id: 'confident', label: 'Пишається собою' } as const;
const upset = { id: 'stressed', label: 'Невдача на роботі' } as const;
const safe = (label: string, text: string, extra: Partial<ChanceOutcome> = {}): ChanceOption => ({
  label,
  chance: 1,
  good: { text, ...extra },
  bad: { text, ...extra },
});

export const CHANCE_CARDS: ChanceCard[] = [
  {
    id: 'deadline',
    title: 'Горить термін',
    text: 'Важлива справа мала бути готова ще вчора. Колеги дивляться з надією.',
    options: [
      {
        label: 'Узяти все на себе',
        chance: 0.45,
        good: { text: 'Усе встигнуто! Керівництво в захваті.', performance: 15, money: 150, mood: proud },
        bad: { text: 'Сил не вистачило, справа зірвалася.', performance: -10, mood: upset },
      },
      {
        label: 'Поділити між колегами',
        chance: 0.75,
        good: { text: 'Разом упоралися вчасно.', performance: 7 },
        bad: { text: 'Усі думали, що зробить хтось інший.', performance: -5 },
      },
    ],
  },
  {
    id: 'wallet',
    title: 'Знайдений гаманець',
    text: 'У коридорі лежить товстий гаманець без документів.',
    options: [
      {
        label: 'Віднести на вахту',
        chance: 0.7,
        good: { text: 'Власниця, сама директорка, щиро дякує й дає премію.', money: 200, performance: 8, mood: proud },
        bad: { text: 'Гаманець забрали, а подякувати забули.' },
      },
      {
        label: 'Залишити собі',
        chance: 0.4,
        good: { text: 'Ніхто не помітив.', money: 180 },
        bad: { text: 'Усе бачила камера. Дуже незручна розмова.', performance: -20, mood: upset },
      },
    ],
  },
  {
    id: 'rumour',
    title: 'Плітки біля кавоварки',
    text: 'Колеги шепочуться про велику таємницю керівника.',
    options: [
      {
        label: 'Послухати',
        chance: 0.5,
        good: { text: 'Таємниця: готують сюрприз для найкращих. Тепер ясно, як постаратися.', performance: 9 },
        bad: { text: 'Саме зайшов керівник.', performance: -9 },
      },
      safe('Повернутися до справ', 'Робота йде спокійно, і це помітили.', { performance: 3 }),
    ],
  },
  {
    id: 'speech',
    title: 'Несподіваний виступ',
    text: 'Доповідачка захворіла. За п’ять хвилин треба вийти на сцену.',
    options: [
      {
        label: 'Вийти й говорити',
        chance: 0.45,
        good: { text: 'Зал аплодує стоячи!', performance: 14, xp: 30, mood: proud },
        bad: { text: 'Слова загубилися десь дорогою.', performance: -6, mood: upset },
      },
      safe('Запропонувати перенести', 'Виступ перенесли на завтра.'),
    ],
  },
  {
    id: 'overtime',
    title: 'Попрацювати більше?',
    text: 'Керівник питає, чи можна сьогодні взяти додаткове завдання.',
    options: [
      {
        label: 'Погодитися',
        chance: 0.8,
        good: { text: 'Втомливо, зате з доплатою.', money: 220, performance: 5 },
        bad: { text: 'Від утоми трапилася помилка.', performance: -6 },
      },
      safe('Чемно відмовитися', 'Вечір належить родині.', { mood: { id: 'happy', label: 'Вечір для себе' } }),
    ],
  },
  {
    id: 'newbie',
    title: 'Новенький',
    text: 'Новий колега розгублено тримає купу паперів.',
    options: [
      {
        label: 'Допомогти',
        chance: 0.8,
        good: {
          text: 'Новенький виявився дуже здібним і вдячним.',
          performance: 7,
          mood: { id: 'happy', label: 'Добра справа' },
        },
        bad: { text: 'Допомога забрала пів дня.', performance: -4 },
      },
      safe('Удати зайнятість', 'Новенький упорався сам.'),
    ],
  },
  {
    id: 'idea',
    title: 'Смілива ідея',
    text: 'Уночі наснилося, як усе можна зробити зовсім інакше.',
    options: [
      {
        label: 'Розповісти керівнику',
        chance: 0.4,
        good: { text: 'Ідею впроваджують! Премія ваша.', money: 400, performance: 12, mood: proud },
        bad: { text: 'Керівник довго мовчав, а тоді змінив тему.', performance: -4 },
      },
      {
        label: 'Спершу випробувати',
        chance: 0.6,
        good: { text: 'Працює! Результати говорять самі.', performance: 9, xp: 25 },
        bad: { text: 'Ідея виявилася просто сном.' },
      },
    ],
  },
  {
    id: 'party',
    title: 'Свято колеги',
    text: 'Відділ збирає гроші на подарунок.',
    options: [
      {
        label: 'Дати §40',
        chance: 1,
        good: {
          text: 'Подарунок чудовий, усі задоволені.',
          money: -40,
          performance: 5,
          mood: { id: 'happy', label: 'Свято на роботі' },
        },
        bad: { text: '' },
      },
      {
        label: 'Спекти торт самостійно',
        chance: 0.5,
        good: { text: 'Торт з’їли до крихти!', performance: 9, mood: proud },
        bad: { text: 'Торт був… сміливий.', mood: upset },
      },
    ],
  },
  {
    id: 'vacation',
    title: 'Останній вільний тиждень',
    text: 'Двоє просять вихідний на той самий день.',
    options: [
      {
        label: 'Поступитися',
        chance: 0.7,
        good: { text: 'За розуміння дають додатковий вихідний.', vacation: 1 },
        bad: { text: 'Колега навіть не подякував.' },
      },
      {
        label: 'Наполягти',
        chance: 0.5,
        good: { text: 'Вихідний ваш!', vacation: 1 },
        bad: { text: 'Посварилися, вихідний не дали нікому.', performance: -6, mood: { id: 'angry', label: 'Сварка на роботі' } },
      },
    ],
  },
  {
    id: 'doctor_case',
    careers: ['doctor'],
    title: 'Загадковий пацієнт',
    text: 'Симптоми не схожі ні на що з підручників.',
    options: [
      {
        label: 'Довіритися чуттю',
        chance: 0.4,
        good: { text: 'Діагноз правильний! Про це пишуть у газеті.', performance: 16, money: 250, mood: proud },
        bad: { text: 'Це був звичайний нежить.', performance: -7 },
      },
      {
        label: 'Скликати консиліум',
        chance: 0.8,
        good: { text: 'Разом знайшли відповідь.', performance: 8, xp: 20 },
        bad: { text: 'Усі сперечалися до вечора.', performance: -3 },
      },
    ],
  },
  {
    id: 'chef_critic',
    careers: ['chef'],
    title: 'Критик у залі',
    text: 'За дальнім столиком хтось пише в блокнот після кожного шматочка.',
    options: [
      {
        label: 'Подати нову страву',
        chance: 0.4,
        good: { text: 'П’ять зірок і черга до дверей!', performance: 16, money: 300, mood: proud },
        bad: { text: 'Критик попросив води. Багато води.', performance: -9, mood: upset },
      },
      {
        label: 'Подати перевірену класику',
        chance: 0.8,
        good: { text: 'Схвальний відгук.', performance: 8 },
        bad: { text: '«Нічого нового», — пише критик.', performance: -3 },
      },
    ],
  },
  {
    id: 'code_bug',
    careers: ['programmer'],
    title: 'Помилка в п’ятницю',
    text: 'За годину до кінця дня все перестало працювати.',
    options: [
      {
        label: 'Виправити просто зараз',
        chance: 0.5,
        good: { text: 'Один символ! Усе знову працює.', performance: 14, money: 180, xp: 30, mood: proud },
        bad: { text: 'Тепер не працює ще й сусідня система.', performance: -11, mood: upset },
      },
      {
        label: 'Повернути стару версію',
        chance: 0.85,
        good: { text: 'Надійно й спокійно.', performance: 6 },
        bad: { text: 'Стара версія теж зламана.', performance: -4 },
      },
    ],
  },
  {
    id: 'teacher_class',
    careers: ['teacher'],
    title: 'Клас не слухає',
    text: 'За вікном перший сніг, і урок нікого не цікавить.',
    options: [
      {
        label: 'Провести урок надворі',
        chance: 0.6,
        good: { text: 'Діти запам’ятають цей урок назавжди.', performance: 12, mood: proud },
        bad: { text: 'Директор рахує мокрі куртки.', performance: -6 },
      },
      safe('Оголосити самостійну', 'Тихо. Дуже тихо.', { performance: 2 }),
    ],
  },
  {
    id: 'lab',
    careers: ['scientist'],
    title: 'Зайва крапля',
    text: 'У пробірці раптом щось засвітилося.',
    options: [
      {
        label: 'Додати ще краплю',
        chance: 0.4,
        good: { text: 'Відкриття! Науковий журнал у захваті.', performance: 16, money: 300, xp: 30, mood: proud },
        bad: { text: 'Брови відростуть.', performance: -8, mood: upset },
      },
      {
        label: 'Записати й повторити',
        chance: 0.8,
        good: { text: 'Дослід підтвердився.', performance: 8 },
        bad: { text: 'Більше не світиться.' },
      },
    ],
  },
  {
    id: 'gig',
    careers: ['musician', 'artist', 'designer'],
    title: 'Замовлення від знаменитості',
    text: 'Відома людина хоче щось «таке, чого ще не було».',
    options: [
      {
        label: 'Здивувати',
        chance: 0.45,
        good: { text: 'Знаменитість плаче від захвату.', performance: 15, money: 350, mood: proud },
        bad: { text: '«Це вже було», — каже замовник.', performance: -7 },
      },
      {
        label: 'Розпитати про побажання',
        chance: 0.8,
        good: { text: 'Замовник отримав саме те, що хотів.', performance: 7, money: 120 },
        bad: { text: 'Побажання змінюються щогодини.', performance: -3 },
      },
    ],
  },
  {
    id: 'deal',
    careers: ['business'],
    title: 'Велика угода',
    text: 'Партнери підпишуть договір сьогодні, але просять знижку.',
    options: [
      {
        label: 'Дати знижку',
        chance: 0.65,
        good: { text: 'Угоду підписано!', performance: 10, money: 200 },
        bad: { text: 'Попросили ще одну знижку й пішли.', performance: -6 },
      },
      {
        label: 'Стояти на своєму',
        chance: 0.45,
        good: { text: 'Поважають твердість. Повна ціна!', performance: 16, money: 400, mood: proud },
        bad: { text: 'Партнери пішли до сусідів.', performance: -11, mood: upset },
      },
    ],
  },
];
