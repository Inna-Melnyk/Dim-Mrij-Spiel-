import type { SimAction, SimEmotionId, SimNeeds, SkillKey, TopicId, TraitId } from '../types/game';

export type TraitGroup = 'hobby' | 'temper' | 'people' | 'home';
export const TRAIT_GROUPS: Record<TraitGroup, string> = {
  temper: 'Вдача',
  people: 'З людьми',
  hobby: 'Захоплення',
  home: 'Удома',
};

export interface TraitDef {
  label: string;
  en: string;
  icon: string;
  group: TraitGroup;
  /** What the player will see this Sim do */
  description: string;
  /** Percent faster at a skill */
  skills?: Partial<Record<SkillKey, number>>;
  /** How fast needs drop, 1 = like everybody */
  decay?: Partial<Record<keyof SimNeeds, number>>;
  /** Cannot be both */
  against?: TraitId[];
  /** Interactions this Sim turns to in free time */
  habits?: RegExp;
}

export const TRAITS: Record<TraitId, TraitDef> = {
  cheerful: {
    label: 'Веселун',
    en: 'Cheerful',
    icon: '😄',
    group: 'temper',
    description: 'Жартує, розповідає смішні історії всій кімнаті, погане швидко забуває.',
    skills: { charisma: 10 },
    decay: { fun: 0.8 },
    against: ['gloomy'],
    habits: /^(dance_stereo|karaoke|watch_cartoons|sing_shower)$/,
  },
  gloomy: {
    label: 'Похмурий',
    en: 'Gloomy',
    icon: '🌧️',
    group: 'temper',
    description: 'Зітхає біля вікна й сумує без причини, зате в смутку найкраще творить.',
    decay: { fun: 1.15 },
    against: ['cheerful'],
    habits: /^(read_poetry|listen_music|write_notes|compose_song)$/,
  },
  hothead: {
    label: 'Запальний',
    en: 'Hot-headed',
    icon: '🔥',
    group: 'temper',
    description: 'Легко спалахує, гримає на поламане, злиться під дверима зайнятої ванної.',
    skills: { fitness: 10 },
  },
  lazy: {
    label: 'Лінивий',
    en: 'Lazy',
    icon: '🛋️',
    group: 'temper',
    description: 'Довго лежить зранку, ледарює на дивані, прибирання відкладає на потім.',
    decay: { energy: 1.12, comfort: 1.25 },
    against: ['active', 'ambitious'],
    habits: /^(relax|lounge_sofa|nap|nap_lshape|phone_sofa|watch_movie|sunbathe|sit_fjord|float_pool|lie_mattress)$/,
  },
  clumsy: {
    label: 'Незграбний',
    en: 'Clumsy',
    icon: '🫨',
    group: 'temper',
    description: 'Спотикається, б’є посуд, техніка в руках ламається.',
  },
  ambitious: {
    label: 'Амбітний',
    en: 'Ambitious',
    icon: '🏆',
    group: 'temper',
    description: 'Репетирує виступи перед дзеркалом, швидше росте на роботі.',
    against: ['lazy'],
    habits: /^(practice_speech|practice_coding|study_desk|watch_news|organize_office|write_notes)$/,
  },
  thrifty: {
    label: 'Ощадливий',
    en: 'Thrifty',
    icon: '🪙',
    group: 'temper',
    description: 'Вимикає зайве світло, рахує заощадження. Рахунки менші на 15%.',
  },
  owl: {
    label: 'Сова',
    en: 'Night owl',
    icon: '🦉',
    group: 'temper',
    description: 'Уночі повна сил і милується небом, а зранку бурчить.',
  },
  friendly: {
    label: 'Дружелюбний',
    en: 'Friendly',
    icon: '👋',
    group: 'people',
    description: 'Перший підходить до людей, щодня телефонує знайомим.',
    skills: { charisma: 35, parenting: 20 },
    decay: { social: 1.15 },
    against: ['loner'],
    habits: /^(chat_friends|family_talk|picnic_chat|phone_sofa)$/,
  },
  loner: {
    label: 'Самітник',
    en: 'Loner',
    icon: '🚪',
    group: 'people',
    description: 'Любить тишу, від натовпу нервує й виходить з кімнати.',
    skills: { logic: 10, writing: 10 },
    decay: { social: 0.45 },
    against: ['friendly'],
    habits: /^(read_novel|study_chess|play_games|watch_birds|listen_music)$/,
  },
  romantic: {
    label: 'Романтик',
    en: 'Romantic',
    icon: '💗',
    group: 'people',
    description: 'Дарує квіти, горнеться до коханих, романтика росте швидше.',
    habits: /^(smell_flowers|bubble_bath|read_poetry|make_wish|listen_music)$/,
  },
  jealous: {
    label: 'Ревнивий',
    en: 'Jealous',
    icon: '👀',
    group: 'people',
    description: 'Стежить, з ким говорить кохана людина. Флірт ранить удвічі.',
  },
  family: {
    label: 'Сімейний',
    en: 'Family-minded',
    icon: '👨‍👩‍👧',
    group: 'people',
    description: 'Обіймає рідних, зазирає до малечі, щасливий, коли всі поруч.',
    skills: { parenting: 35 },
    habits: /^(board_game|family_talk|celebrate_tree|picnic_chat)$/,
  },
  mischief: {
    label: 'Пустун',
    en: 'Mischievous',
    icon: '😜',
    group: 'people',
    description: 'Розігрує всіх і готує капості у ванній. Не завжди це смішно.',
    habits: /^(pool_jump|play_games|dive_board|ride_slide|bath_duck)$/,
  },
  creative: {
    label: 'Творчий',
    en: 'Creative',
    icon: '🎨',
    group: 'hobby',
    description: 'Наспівує, ловить натхнення, швидко росте в музиці й мистецтві.',
    skills: { creativity: 35, writing: 20, music: 15 },
    habits: /^(play_guitar|compose_song|play_piano|play_drums|view_art|draw_crayons|write_blog)$/,
  },
  foodie: {
    label: 'Гурман',
    en: 'Foodie',
    icon: '🍲',
    group: 'hobby',
    description: 'Крутиться біля кухні, куштує потрошку, радіє домашній їжі.',
    skills: { cooking: 35 },
    decay: { hunger: 1.1 },
    habits: /^(read_cookbook|watch_cooking|make_smoothie|make_latte|snack_fruit)$/,
  },
  active: {
    label: 'Активний',
    en: 'Active',
    icon: '🏃',
    group: 'hobby',
    description: 'Присідає де завгодно, ходить швидко, менше втомлюється.',
    skills: { fitness: 35, handiness: 15 },
    decay: { energy: 0.75 },
    against: ['lazy'],
    habits: /^(run_workout|walk_treadmill|do_yoga|lift_weights|pushups_rug|stretch_rug|stretch_mat|swim_laps|watch_sport)$/,
  },
  genius: {
    label: 'Розумник',
    en: 'Genius',
    icon: '🧠',
    group: 'hobby',
    description: 'Грає в шахи, рахує щось подумки, швидко вчиться логіки.',
    skills: { logic: 35, programming: 20, writing: 15 },
    habits: /^(study_chess|play_chess|do_puzzles|read_logic|browse_web|play_solitaire|study_globe)$/,
  },
  bookworm: {
    label: 'Книголюб',
    en: 'Bookworm',
    icon: '📚',
    group: 'hobby',
    description: 'Щойно вільна хвилина, уже з книжкою.',
    skills: { writing: 35, logic: 10 },
    habits: /^read_/,
  },
  gardener: {
    label: 'Садівник',
    en: 'Gardener',
    icon: '🌱',
    group: 'hobby',
    description: 'Доглядає рослини, розмовляє з ними, любить бути надворі.',
    skills: { gardening: 35 },
    habits: /^(water_plant|talk_plant|tend_flowers|trim_hedge|tend_tree|admire_arch|smell_flowers)$/,
  },
  animals: {
    label: 'Любить тварин',
    en: 'Animal lover',
    icon: '🐾',
    group: 'hobby',
    description: 'Гладить улюбленців, стежить за пташками з вікна, щасливий поруч із ними.',
    habits: /^(feed_birds|watch_birds)$/,
  },
  neat: {
    label: 'Охайний',
    en: 'Neat',
    icon: '🧼',
    group: 'home',
    description: 'Одразу прибирає й протирає пил, а бруд дратує.',
    skills: { handiness: 35 },
    decay: { hygiene: 0.65 },
    against: ['messy'],
    habits: /^(wipe_counter|tidy_wardrobe|make_bed|organize_office|clean_toilet|tidy_pantry|fold_clothes|load_dishes)$/,
  },
  messy: {
    label: 'Нечупара',
    en: 'Messy',
    icon: '🧦',
    group: 'home',
    description: 'Кидає речі де попало й не прибирає, бруд зовсім не заважає.',
    decay: { hygiene: 1.2 },
    against: ['neat'],
  },
};
export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];

/** What those who love a subject do with a free hour */
export const TOPIC_HABITS: Record<TopicId, RegExp> = {
  art: /^(view_art|draw_crayons|admire_)/,
  sport: /^(run_workout|do_yoga|lift_weights|swim_laps|watch_sport|stretch_rug)$/,
  food: /^(watch_cooking|read_cookbook|make_smoothie|drink_tea|tea_break)$/,
  tech: /^(play_games|browse_web|watch_videos|practice_coding)$/,
  nature: /^(sit_bench|feed_birds|water_plant|swing_relax|watch_birds|smell_flowers|sunbathe)$/,
  music: /^(listen_music|dance_stereo|play_guitar|play_piano|practice_guitar|karaoke)$/,
  books: /^(read_)/,
  fashion: /^(get_ready|makeup|mirror_pose|charm_mirror|skincare_routine|tidy_wardrobe)$/,
};

/** Something people only do in a certain mood. The player can ask for it, and they do it by themselves. */
export interface MoodAct {
  id: string;
  mood: SimEmotionId;
  label: string;
  icon: string;
  hint: string;
  minutes: number;
  animation: SimAction['animation'];
  needEffects: Partial<SimNeeds>;
  /** These feelings are over afterwards */
  clears?: SimEmotionId[];
  after: NonNullable<SimAction['selfMoodlet']>;
}
const after = (emotion: SimEmotionId, label: string, durationHours: number) => ({ emotion, label, durationHours });

export const MOOD_ACTS: MoodAct[] = [
  {
    id: 'mood_vent',
    mood: 'angry',
    label: 'Випустити пару',
    icon: '💢',
    hint: 'Злість мине',
    minutes: 12,
    animation: 'argue',
    needEffects: { fun: 6, energy: -4 },
    clears: ['angry'],
    after: after('confident', 'Випущено пару', 1),
  },
  {
    id: 'mood_cry',
    mood: 'sad',
    label: 'Виплакатися',
    icon: '💧',
    hint: 'Смуток мине',
    minutes: 15,
    animation: 'idle',
    needEffects: { comfort: 14 },
    clears: ['sad'],
    after: after('happy', 'На душі полегшало', 2),
  },
  {
    id: 'mood_calm',
    mood: 'stressed',
    label: 'Порахувати до десяти',
    icon: '😮‍💨',
    hint: 'Стрес мине',
    minutes: 12,
    animation: 'idle',
    needEffects: { comfort: 26 },
    clears: ['stressed', 'angry'],
    after: after('happy', 'Знову спокій', 2),
  },
  {
    id: 'mood_jump',
    mood: 'excited',
    label: 'Пострибати від радості',
    icon: '🎉',
    hint: '+Розваги',
    minutes: 8,
    animation: 'dance',
    needEffects: { fun: 18, energy: -4 },
    after: after('excited', 'Радість через край', 2),
  },
  {
    id: 'mood_giggle',
    mood: 'happy',
    label: 'Посміятися з власного жарту',
    icon: '😂',
    hint: '+Розваги',
    minutes: 6,
    animation: 'idle',
    needEffects: { fun: 12 },
    after: after('happy', 'Гарний настрій', 2),
  },
  {
    id: 'mood_strut',
    mood: 'confident',
    label: 'Пишатися собою',
    icon: '😎',
    hint: '+Комфорт',
    minutes: 8,
    animation: 'idle',
    needEffects: { comfort: 10, fun: 8 },
    after: after('confident', 'Усе під силу', 3),
  },
  {
    id: 'mood_dream',
    mood: 'romantic',
    label: 'Помріяти про кохання',
    icon: '💞',
    hint: 'Романтичний довше',
    minutes: 14,
    animation: 'idle',
    needEffects: { fun: 12, comfort: 8 },
    after: after('romantic', 'Солодкі мрії', 4),
  },
  {
    id: 'mood_fidget',
    mood: 'bored',
    label: 'Вигадати собі гру',
    icon: '🎈',
    hint: '+Розваги',
    minutes: 18,
    animation: 'dance',
    needEffects: { fun: 30 },
    after: after('happy', 'Своя забавка', 2),
  },
  {
    id: 'mood_selftalk',
    mood: 'lonely',
    label: 'Поговорити із собою',
    icon: '💭',
    hint: '+Спілкування',
    minutes: 15,
    animation: 'talk',
    needEffects: { social: 18 },
    after: after('happy', 'Гарний співрозмовник', 1.5),
  },
];

/** Feelings that come from the character, at most once a day each. See engine/character.ts for when. */
export type FeelingId =
  | 'bright'
  | 'blue'
  | 'crowd'
  | 'mess'
  | 'tidy'
  | 'kin'
  | 'poor'
  | 'morning'
  | 'night'
  | 'pet'
  | 'garden'
  | 'broken'
  | 'dreamy'
  | 'career'
  | 'tasty'
  | 'suspicion';
export const FEELINGS: Record<FeelingId, { trait: TraitId; emotion: SimEmotionId; label: string; hours: number }> = {
  bright: { trait: 'cheerful', emotion: 'excited', label: 'День просто чудовий', hours: 4 },
  blue: { trait: 'gloomy', emotion: 'sad', label: 'Чогось тоскно', hours: 4 },
  crowd: { trait: 'loner', emotion: 'stressed', label: 'Забагато людей', hours: 1.5 },
  mess: { trait: 'neat', emotion: 'stressed', label: 'Безлад удома', hours: 2.5 },
  tidy: { trait: 'neat', emotion: 'happy', label: 'Дім аж сяє', hours: 5 },
  kin: { trait: 'family', emotion: 'happy', label: 'Рідні поруч', hours: 5 },
  poor: { trait: 'thrifty', emotion: 'stressed', label: 'Грошей майже немає', hours: 4 },
  morning: { trait: 'owl', emotion: 'angry', label: 'Ранок, це жахливо', hours: 1.5 },
  night: { trait: 'owl', emotion: 'excited', label: 'Нічний приплив сил', hours: 3 },
  pet: { trait: 'animals', emotion: 'happy', label: 'Хвостатий друг поруч', hours: 5 },
  garden: { trait: 'gardener', emotion: 'happy', label: 'Свіже повітря', hours: 4 },
  broken: { trait: 'hothead', emotion: 'angry', label: 'Знову все ламається', hours: 3 },
  dreamy: { trait: 'romantic', emotion: 'romantic', label: 'Закохано зітхає', hours: 4 },
  career: { trait: 'ambitious', emotion: 'confident', label: 'Кар’єра йде вгору', hours: 5 },
  tasty: { trait: 'foodie', emotion: 'excited', label: 'Як же смачно', hours: 4 },
  suspicion: { trait: 'jealous', emotion: 'angry', label: 'Підозри', hours: 2 },
};
