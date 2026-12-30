import { FurnitureInteraction, SocialInteractionDef } from '../types/game';

/**
 * More things to do with furniture, added on top of each item's own interactions.
 * Lengths in game minutes live in engine/gameTime.ts (MINUTES_BY_ID).
 */
const act = (
  id: string,
  label: string,
  needEffects: FurnitureInteraction['needEffects'],
  animation: FurnitureInteraction['animation'],
  extra: Partial<FurnitureInteraction> = {}
): FurnitureInteraction => ({ id, label, durationSec: 5, needEffects, animation, ...extra });

const makeBed = act('make_bed', 'Застелити ліжко', { comfort: 10 }, 'idle');
const cleanToilet = act('clean_toilet', 'Почистити', { comfort: 8, hygiene: -4 }, 'wash');

export const MORE_INTERACTIONS: Record<string, FurnitureInteraction[]> = {
  // ---- Living room ----
  sofa_modern: [
    act('read_sofa', 'Почитати', { fun: 14, comfort: 10 }, 'sit', { statKey: 'booksRead' }),
    act('phone_sofa', 'Посидіти в телефоні', { fun: 16, social: 10 }, 'sit'),
  ],
  sofa_lshape: [
    act('read_sofa', 'Почитати', { fun: 14, comfort: 10 }, 'sit', { statKey: 'booksRead' }),
    act('phone_sofa', 'Посидіти в телефоні', { fun: 16, social: 10 }, 'sit'),
  ],
  loveseat: [act('phone_sofa', 'Посидіти в телефоні', { fun: 16, social: 10 }, 'sit')],
  tv_console: [
    act('watch_cartoons', 'Мультики', { fun: 30, comfort: 8 }, 'sit'),
    act('watch_sport', 'Спорт', { fun: 34 }, 'sit'),
    act('watch_news', 'Новини', { fun: 8, comfort: 4 }, 'sit', { skillGain: { skill: 'logic', xp: 10 } }),
  ],
  coffee_table: [act('play_solitaire', 'Пасьянс', { fun: 18 }, 'sit', { skillGain: { skill: 'logic', xp: 10 } })],
  rug_woven: [
    act('do_yoga', 'Йога', { comfort: 30, fun: 22, energy: 8 }, 'workout', { skillGain: { skill: 'fitness', xp: 42 }, statKey: 'workoutsDone' }),
    act('meditate_mat', 'Медитувати', { comfort: 26, energy: 14 }, 'meditate'),
    act('pushups_rug', 'Віджимання', { fun: 6, energy: -8, hygiene: -6 }, 'workout', { skillGain: { skill: 'fitness', xp: 12 }, statKey: 'workoutsDone' }),
  ],
  coffee_bar: [act('espresso', 'Еспресо', { energy: 14, fun: 4 }, 'cook')],
  fireplace_hygge: [act('roast_marsh', 'Підсмажити маршмелоу', { hunger: 10, fun: 18, comfort: 8 }, 'idle')],
  living_fireplace: [act('roast_marsh', 'Підсмажити маршмелоу', { hunger: 10, fun: 18, comfort: 8 }, 'idle')],
  wall_shelf_books: [act('read_poetry', 'Вірші', { fun: 12, comfort: 8 }, 'idle', { skillGain: { skill: 'creativity', xp: 10 }, statKey: 'booksRead' })],

  // ---- Bedroom ----
  bed_double: [makeBed],
  bed_single: [makeBed],
  bed_queen: [makeBed],
  bed_child: [makeBed],
  nightstand_lamp: [act('set_alarm', 'Завести будильник', { comfort: 4 }, 'idle')],
  dresser_vanity: [act('makeup', 'Нанести макіяж', { comfort: 8, fun: 6 }, 'talk', { skillGain: { skill: 'charisma', xp: 10 } })],
  wardrobe_oak: [act('tidy_wardrobe', 'Розібрати речі', { comfort: 10 }, 'idle')],

  // ---- Kitchen & dining ----
  fridge_smart: [act('drink_juice', 'Випити соку', { hunger: 8, fun: 4, energy: 4 }, 'eat')],
  kitchen_counter: [
    act('make_sandwich', 'Зробити бутерброд', { hunger: 32 }, 'cook', { skillGain: { skill: 'cooking', xp: 10 } }),
    act('wipe_counter', 'Протерти', { comfort: 6 }, 'idle'),
  ],
  kitchen_island: [act('chop_salad', 'Нарізати салат', { hunger: 30, comfort: 4 }, 'cook', { skillGain: { skill: 'cooking', xp: 12 } })],
  kitchen_sink_corner: [act('wash_dishes', 'Помити посуд', { comfort: 10, hygiene: -2 }, 'wash')],
  kitchen_sink: [act('wash_dishes', 'Помити посуд', { comfort: 10, hygiene: -2 }, 'wash')],
  dining_table: [act('do_puzzles', 'Розв’язувати задачі', { fun: 10 }, 'sit', { skillGain: { skill: 'logic', xp: 14 } })],
  dining_table_long: [act('do_puzzles', 'Розв’язувати задачі', { fun: 10 }, 'sit', { skillGain: { skill: 'logic', xp: 14 } })],
  bbq_grill: [act('grill_veggies', 'Овочі на грилі', { hunger: 40, fun: 8 }, 'cook', { skillGain: { skill: 'cooking', xp: 16 } })],
  picnic_table: [act('picnic_snack', 'Перекусити', { hunger: 22, comfort: 8 }, 'eat')],
  patio_table: [act('read_patio', 'Почитати', { fun: 14, comfort: 10 }, 'sit', { statKey: 'booksRead' })],

  // ---- Bathroom ----
  bathtub_spa: [act('bath_duck', 'Погратися з качечкою', { hygiene: 40, fun: 22 }, 'wash')],
  shower_cabin: [act('sing_shower', 'Співати в душі', { hygiene: 70, fun: 14 }, 'wash', { skillGain: { skill: 'music', xp: 10 } })],
  toilet_modern: [cleanToilet],
  toilet_classic: [cleanToilet],

  // ---- Hobbies & office ----
  guitar_stand: [act('practice_guitar', 'Вчити акорди', { fun: 12 }, 'play', { skillGain: { skill: 'music', xp: 20 } })],
  piano_grand: [act('practice_scales', 'Гами', { fun: 8 }, 'play', { skillGain: { skill: 'music', xp: 20 } })],
  drum_kit: [act('drum_practice', 'Відпрацювати ритм', { fun: 14, energy: -4 }, 'play', { skillGain: { skill: 'music', xp: 20 } })],
  chess_table: [act('study_chess', 'Розбирати партії', { fun: 8 }, 'sit', { skillGain: { skill: 'logic', xp: 20 } })],
  yoga_mat: [act('stretch_mat', 'Розтяжка', { comfort: 12, energy: -2 }, 'workout', { skillGain: { skill: 'fitness', xp: 10 }, statKey: 'workoutsDone' })],
  treadmill_pro: [act('walk_treadmill', 'Ходьба', { fun: 10, energy: -6, hygiene: -6 }, 'workout', { skillGain: { skill: 'fitness', xp: 16 }, statKey: 'workoutsDone' })],
  dumbbell_rack: [act('pushups_rug', 'Віджимання', { fun: 6, energy: -8, hygiene: -6 }, 'workout', { skillGain: { skill: 'fitness', xp: 12 }, statKey: 'workoutsDone' })],
  desk_computer: [
    act('meet_peer', 'Познайомитися з ровесником', { social: 30, fun: 12 }, 'type', { skillGain: { skill: 'charisma', xp: 12 } }),
    act('watch_videos', 'Дивитися відео', { fun: 28 }, 'type'),
    act('browse_web', 'Серфити в мережі', { fun: 18, social: 4 }, 'type', { skillGain: { skill: 'logic', xp: 6 } }),
    act('write_blog', 'Вести блог', { fun: 12, social: 8 }, 'type', { skillGain: { skill: 'writing', xp: 16 } }),
  ],
  desk_simple: [act('study_desk', 'Вчитися', { fun: 4 }, 'type', { skillGain: { skill: 'logic', xp: 20 } })],
  bookshelf_tall: [act('read_cookbook', 'Кулінарна книга', { fun: 8 }, 'sit', { skillGain: { skill: 'cooking', xp: 16 }, statKey: 'booksRead' })],
  music_speaker: [act('karaoke', 'Караоке', { fun: 30, social: 8, energy: -4 }, 'dance', { skillGain: { skill: 'music', xp: 12 } })],

  // ---- Kids ----
  kids_play_table: [act('draw_crayons', 'Малювати', { fun: 20 }, 'play', { skillGain: { skill: 'creativity', xp: 14 } })],
  toy_box: [act('tidy_toys', 'Прибрати іграшки', { comfort: 10 }, 'idle')],

  // ---- Outdoor ----
  plant_monstera: [act('talk_plant', 'Поговорити з рослиною', { fun: 8, comfort: 6 }, 'idle', { skillGain: { skill: 'gardening', xp: 8 } })],
  outdoor_bench: [act('feed_birds', 'Погодувати птахів', { fun: 12, comfort: 8 }, 'idle')],
  garden_fountain: [act('toss_coin', 'Кинути монетку', { fun: 8 }, 'idle', { moneyDelta: -1 })],
  outdoor_pool: [
    act('pool_tread', 'Погратися у воді', { fun: 44, hygiene: 14, energy: -6, social: 8 }, 'swim'),
    act('pool_jump', 'Стрибати бомбочкою', { fun: 58, hygiene: 14, energy: -12 }, 'swim', { skillGain: { skill: 'fitness', xp: 20 } }),
    act('float_pool', 'Поніжитися на воді', { comfort: 22, fun: 18, hygiene: 6 }, 'swim'),
    act('pool_edge', 'Посидіти на краю', { comfort: 18, fun: 14 }, 'sit'),
  ],
  mailbox: [act('send_letter', 'Надіслати листа', { social: 12 }, 'idle')],
};

/** Extra Sim-to-Sim interactions, sorted into the same four tones as the base ones. */
export const MORE_SOCIAL_INTERACTIONS: SocialInteractionDef[] = [
  // Only in a certain mood
  { id: 'share_joy', label: 'Поділитися радістю', tone: 'friendly', durationSec: 4, friendshipDelta: 12, romanceDelta: 0, needEffects: { social: 30, fun: 16 }, charismaXp: 18, animation: 'talk', needsMood: 'happy', triggersEmotion: 'happy' },
  { id: 'share_idea', label: 'Захоплено розповісти', tone: 'friendly', durationSec: 4.5, friendshipDelta: 14, romanceDelta: 0, needEffects: { social: 30, fun: 22 }, charismaXp: 24, animation: 'talk', needsMood: 'excited', triggersEmotion: 'excited' },
  { id: 'give_advice', label: 'Дати мудру пораду', tone: 'friendly', durationSec: 4.5, friendshipDelta: 13, romanceDelta: 0, trustDelta: 8, needEffects: { social: 26 }, charismaXp: 28, animation: 'talk', needsMood: 'confident', triggersEmotion: 'confident' },
  { id: 'ask_comfort', label: 'Попросити розради', tone: 'friendly', durationSec: 5, friendshipDelta: 13, romanceDelta: 0, trustDelta: 10, needEffects: { social: 34, comfort: 26 }, charismaXp: 14, animation: 'hug', needsMood: 'sad', minFriendship: 15, triggersEmotion: 'happy' },
  { id: 'unload', label: 'Виговоритися', tone: 'friendly', durationSec: 5, friendshipDelta: 9, romanceDelta: 0, trustDelta: 8, needEffects: { social: 30, comfort: 22 }, charismaXp: 14, animation: 'talk', needsMood: 'stressed', triggersEmotion: 'happy' },
  { id: 'missed_you', label: 'Сказати: «Тебе бракувало»', tone: 'friendly', durationSec: 4, friendshipDelta: 13, romanceDelta: 0, trustDelta: 6, needEffects: { social: 48 }, charismaXp: 14, animation: 'hug', needsMood: 'lonely', triggersEmotion: 'happy' },
  { id: 'small_talk', label: 'Побазікати ні про що', tone: 'friendly', durationSec: 4, friendshipDelta: 8, romanceDelta: 0, needEffects: { social: 24, fun: 26 }, charismaXp: 14, animation: 'talk', needsMood: 'bored' },
  { id: 'tender_words', label: 'Сказати найніжніше', tone: 'romantic', durationSec: 4.5, friendshipDelta: 7, romanceDelta: 20, needEffects: { social: 28, fun: 16 }, charismaXp: 24, animation: 'flirt', needsMood: 'romantic', minRomance: 10, triggersEmotion: 'romantic' },
  { id: 'vent_on', label: 'Зірвати злість', tone: 'conflict', durationSec: 3.5, friendshipDelta: -14, romanceDelta: -6, trustDelta: -10, needEffects: { social: 6, comfort: 14 }, charismaXp: 6, animation: 'argue', needsMood: 'angry' },
  // Only from such a character
  { id: 'belly_laugh', label: 'Розсмішити до сліз', tone: 'funny', durationSec: 4, friendshipDelta: 15, romanceDelta: 0, needEffects: { social: 28, fun: 40 }, charismaXp: 26, animation: 'talk', needsTrait: 'cheerful', triggersEmotion: 'excited' },
  { id: 'big_prank', label: 'Великий розіграш', tone: 'funny', durationSec: 4.5, friendshipDelta: 9, romanceDelta: 0, trustDelta: -3, needEffects: { social: 20, fun: 48 }, charismaXp: 22, animation: 'talk', needsTrait: 'mischief', triggersEmotion: 'excited' },
  { id: 'meaning_of_life', label: 'Поговорити про сенс життя', tone: 'friendly', durationSec: 5.5, friendshipDelta: 14, romanceDelta: 0, trustDelta: 10, needEffects: { social: 30, comfort: 14 }, charismaXp: 24, animation: 'talk', needsTrait: 'gloomy' },
  { id: 'show_off', label: 'Похвалитися успіхами', tone: 'friendly', durationSec: 3.5, friendshipDelta: 7, romanceDelta: 0, needEffects: { social: 22, fun: 16 }, charismaXp: 26, animation: 'talk', needsTrait: 'ambitious', triggersEmotion: 'confident' },
  { id: 'explain_smart', label: 'Пояснити щось розумне', tone: 'friendly', durationSec: 5, friendshipDelta: 10, romanceDelta: 0, needEffects: { social: 26, fun: 12 }, charismaXp: 24, animation: 'talk', needsTrait: 'genius', triggersEmotion: 'confident' },
  { id: 'share_recipe', label: 'Розповісти смачний рецепт', tone: 'friendly', durationSec: 4.5, friendshipDelta: 12, romanceDelta: 0, needEffects: { social: 28, fun: 14 }, charismaXp: 20, animation: 'talk', needsTrait: 'foodie' },
  { id: 'share_book', label: 'Порадити книжку', tone: 'friendly', durationSec: 4.5, friendshipDelta: 12, romanceDelta: 0, needEffects: { social: 28, fun: 12 }, charismaXp: 20, animation: 'talk', needsTrait: 'bookworm' },
  { id: 'warm_hug', label: 'Обійняти від щирого серця', tone: 'friendly', durationSec: 3.5, friendshipDelta: 14, romanceDelta: 0, trustDelta: 6, needEffects: { social: 34, comfort: 18 }, charismaXp: 18, animation: 'hug', needsTrait: 'friendly', minFriendship: 10, triggersEmotion: 'happy' },
  { id: 'family_hug', label: 'Обійняти по-родинному', tone: 'friendly', durationSec: 4, friendshipDelta: 15, romanceDelta: 0, trustDelta: 8, needEffects: { social: 38, comfort: 22 }, charismaXp: 16, animation: 'hug', needsTrait: 'family', minFriendship: 25, triggersEmotion: 'happy' },
  { id: 'love_poem', label: 'Прочитати любовний вірш', tone: 'romantic', durationSec: 5, friendshipDelta: 8, romanceDelta: 22, trustDelta: 5, needEffects: { social: 28, fun: 22 }, charismaXp: 26, animation: 'flirt', needsTrait: 'romantic', minRomance: 10, triggersEmotion: 'romantic' },
  { id: 'interrogate', label: 'Влаштувати допит', tone: 'conflict', durationSec: 4, friendshipDelta: -9, romanceDelta: -4, trustDelta: -8, needEffects: { social: 14 }, charismaXp: 8, animation: 'argue', needsTrait: 'jealous', minRomance: 20 },
  { id: 'pick_fight', label: 'Затіяти сварку', tone: 'conflict', durationSec: 3.5, friendshipDelta: -18, romanceDelta: -8, trustDelta: -12, needEffects: { social: 8, fun: 14 }, charismaXp: 6, animation: 'argue', needsTrait: 'hothead', triggersEmotion: 'angry' },
  // Friendly
  { id: 'wave_hi', label: 'Привітатися', tone: 'friendly', durationSec: 2, friendshipDelta: 4, romanceDelta: 0, needEffects: { social: 10 }, charismaXp: 6, animation: 'talk' },
  { id: 'ask_how', label: 'Розпитати про справи', tone: 'friendly', durationSec: 4, friendshipDelta: 9, romanceDelta: 0, needEffects: { social: 26, comfort: 6 }, charismaXp: 18, animation: 'talk' },
  { id: 'talk_hobby', label: 'Обговорити хобі', tone: 'friendly', durationSec: 4.5, friendshipDelta: 11, romanceDelta: 0, needEffects: { social: 30, fun: 14 }, charismaXp: 22, animation: 'talk', minFriendship: 5 },
  { id: 'cheer_up', label: 'Підбадьорити', tone: 'friendly', durationSec: 4, friendshipDelta: 12, romanceDelta: 2, trustDelta: 8, needEffects: { social: 28, comfort: 16 }, charismaXp: 24, animation: 'talk', minFriendship: 45, triggersEmotion: 'happy' },
  { id: 'praise', label: 'Щиро похвалити', tone: 'friendly', durationSec: 4, friendshipDelta: 14, romanceDelta: 0, trustDelta: 8, needEffects: { social: 26, comfort: 10 }, charismaXp: 24, animation: 'talk', triggersEmotion: 'confident', needsSkill: { skill: 'charisma', level: 3 } },
  { id: 'inspire', label: 'Надихнути', tone: 'friendly', durationSec: 5, friendshipDelta: 16, romanceDelta: 0, trustDelta: 10, needEffects: { social: 30, fun: 20 }, charismaXp: 30, animation: 'talk', triggersEmotion: 'excited', needsSkill: { skill: 'charisma', level: 7 } },
  // Funny
  { id: 'silly_face', label: 'Скорчити пику', tone: 'funny', durationSec: 2.5, friendshipDelta: 7, romanceDelta: 0, needEffects: { social: 16, fun: 22 }, charismaXp: 12, animation: 'talk' },
  { id: 'funny_story', label: 'Смішна історія', tone: 'funny', durationSec: 4.5, friendshipDelta: 12, romanceDelta: 1, needEffects: { social: 30, fun: 30 }, charismaXp: 26, animation: 'talk', minFriendship: 5 },
  { id: 'prank', label: 'Розіграти', tone: 'funny', durationSec: 3.5, friendshipDelta: 6, romanceDelta: 0, trustDelta: -4, needEffects: { social: 18, fun: 34 }, charismaXp: 18, animation: 'talk', minFriendship: 45 },
  // Romantic
  { id: 'wink', label: 'Підморгнути', tone: 'romantic', durationSec: 2, friendshipDelta: 3, romanceDelta: 8, needEffects: { social: 12, fun: 10 }, minFriendship: 15, charismaXp: 12, animation: 'flirt' },
  { id: 'serenade', label: 'Заспівати серенаду', tone: 'romantic', durationSec: 5, friendshipDelta: 8, romanceDelta: 22, trustDelta: 6, needEffects: { social: 28, fun: 28 }, charismaXp: 26, animation: 'flirt', minRomance: 15, triggersEmotion: 'romantic', needsSkill: { skill: 'music', level: 5 } },
  { id: 'back_rub', label: 'Помасажувати плечі', tone: 'romantic', durationSec: 4, friendshipDelta: 6, romanceDelta: 14, trustDelta: 8, needEffects: { social: 26, comfort: 26 }, charismaXp: 22, animation: 'hug', minRomance: 30, triggersEmotion: 'romantic' },
  { id: 'cuddle', label: 'Пригорнути', tone: 'romantic', durationSec: 4.5, friendshipDelta: 8, romanceDelta: 18, trustDelta: 10, needEffects: { social: 34, comfort: 30 }, charismaXp: 26, animation: 'hug', minRomance: 40, triggersEmotion: 'romantic' },
  { id: 'confess_love', label: 'Зізнатися в коханні', tone: 'romantic', durationSec: 5, friendshipDelta: 12, romanceDelta: 24, trustDelta: 14, needEffects: { social: 40, fun: 20, comfort: 20 }, charismaXp: 34, animation: 'flirt', minRomance: 75, triggersEmotion: 'romantic' },
  { id: 'date_evening', label: 'Провести побачення', tone: 'romantic', durationSec: 8, friendshipDelta: 14, romanceDelta: 26, needEffects: { social: 50, fun: 45, comfort: 15 }, charismaXp: 40, animation: 'flirt', minFriendship: 25, minRomance: 20, triggersEmotion: 'romantic' },
  { id: 'intimacy', label: 'Усамітнитися', tone: 'romantic', durationSec: 6, friendshipDelta: 8, romanceDelta: 26, needEffects: { social: 45, fun: 45, comfort: 30, energy: -8 }, charismaXp: 10, animation: 'hug', triggersEmotion: 'romantic' },
  { id: 'marry', label: 'Розписатися без гостей', tone: 'romantic', durationSec: 8, friendshipDelta: 25, romanceDelta: 30, needEffects: { social: 60, fun: 60, comfort: 40 }, charismaXp: 40, animation: 'hug', setsFamilyRole: 'spouse', triggersEmotion: 'excited' },
  // Conflict
  { id: 'tease', label: 'Покепкувати', tone: 'conflict', durationSec: 3, friendshipDelta: -8, romanceDelta: -2, trustDelta: -4, needEffects: { social: 10, fun: 10 }, charismaXp: 8, animation: 'argue' },
  { id: 'complain', label: 'Поскаржитися', tone: 'conflict', durationSec: 4, friendshipDelta: -6, romanceDelta: -2, trustDelta: -2, needEffects: { social: 14, comfort: 6 }, charismaXp: 10, animation: 'argue' },
  { id: 'yell', label: 'Накричати', tone: 'conflict', durationSec: 3.5, friendshipDelta: -22, romanceDelta: -12, trustDelta: -18, needEffects: { social: 6, fun: -10, comfort: -12 }, charismaXp: 6, animation: 'argue', triggersEmotion: 'angry' },
];
