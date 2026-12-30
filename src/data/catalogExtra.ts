import { FurnitureCatalogItem, FurnitureInteraction } from '../types/game';

/**
 * Extra furniture to round out every room in the build catalog.
 * Kept apart from the original catalog; these share the same rules and 3D model builder.
 */
const act = (
  id: string,
  label: string,
  durationSec: number,
  needEffects: FurnitureInteraction['needEffects'],
  animation: FurnitureInteraction['animation'],
  extra: Partial<FurnitureInteraction> = {}
): FurnitureInteraction => ({ id, label, durationSec, needEffects, animation, ...extra });

/** Not in the build panel: no pack with this name is ever installed */
const TOWN_ONLY: Partial<FurnitureCatalogItem> = { packId: 'town_only' };
/** Lies under the furniture, for looks only */
const RUG: Partial<FurnitureCatalogItem> = { layer: 'rug', isWalkable: true };
const ON_WALL: Partial<FurnitureCatalogItem> = { layer: 'wall', isWalkable: true };
const HANGING: Partial<FurnitureCatalogItem> = { isCeiling: true, isWalkable: true };
/** Two arms of a square; the cell between them is floor */
const IN_CORNER: Partial<FurnitureCatalogItem> = { gaps: [[1, 1]] };
/** At a desk without a computer */
const DESK_WORK: FurnitureInteraction[] = [
  act('write_notes', 'Писати нотатки', 6, { fun: 10 }, 'type', { skillGain: { skill: 'writing', xp: 22 } }),
  act('study_desk', 'Вчитися', 5, { fun: 4 }, 'type', { skillGain: { skill: 'logic', xp: 20 } }),
];
const OAKS = ['#b98549', '#8a5a34', '#d6b48a', '#5c3a21', '#ece2d0'];
/** The main colour of the pattern */
const ETHNO = ['#b5532f', '#7f2f39', '#2f6f5e', '#3b5a80', '#8a5a34'];
const LINEN = ['#ece2d0', '#d9b99a', '#b5654d', '#8f9a86', '#7d94a8'];
const CLAYS = ['#b3603c', '#d9a78f', '#ece2d0', '#8f9a86'];

const item = (
  id: string,
  name: string,
  category: FurnitureCatalogItem['category'],
  price: number,
  swatches: string[],
  description: string,
  interactions: FurnitureInteraction[],
  size: [number, number] = [1, 1],
  flags: Partial<FurnitureCatalogItem> = {}
): FurnitureCatalogItem => ({
  id,
  name,
  category,
  price,
  width: size[0],
  depth: size[1],
  defaultColor: swatches[0],
  swatches,
  description,
  interactions,
  ...flags,
});

const admire = (label = 'Помилуватися') => act('admire_' + label.length, label, 3, { comfort: 10, fun: 6 }, 'idle');

/** What people do at a table with chairs around */
const tableActs = () => [
  act('board_game', 'Настільна гра', 6, { fun: 32, social: 20 }, 'sit', { skillGain: { skill: 'logic', xp: 28 } }),
  act('tea_break', 'Випити чаю', 4, { comfort: 14, fun: 8, hunger: 6 }, 'sit'),
  act('family_talk', 'Поговорити', 5, { social: 18, fun: 8 }, 'talk'),
];

export const EXTRA_FURNITURE: FurnitureCatalogItem[] = [
  item('stairs_classic', 'Сходи класичні', 'living', 620, ['#a9713f', '#5c3a21', '#d6b48a', '#e7e5e4', '#334155'], 'Ведуть на другий поверх. Білі балясини, дерев’яні сходинки.', [], [1, 3]),
  item('stairs_modern', 'Сходи сучасні', 'living', 880, ['#d6b48a', '#a9713f', '#5c3a21', '#f1f5f9', '#1f2937'], 'Ведуть на другий поверх. Легкі сходинки на темному металі.', [], [1, 3]),
  // ---- Living room ----
  item('side_table', 'Приставний столик', 'living', 60, ['#b8844c', '#f1f5f9', '#334155', '#5c3a21'], 'Круглий столик біля дивана для чашки чаю.', [admire('Покласти книжку')]),
  item('table_lamp', 'Настільна лампа', 'living', 45, ['#fde68a', '#f8fafc', '#fda4af', '#93c5fd'], 'Маленька лампа з абажуром на тумбочку чи столик.', [
    act('lamp_cozy', 'Затишно посидіти', 2, { comfort: 12 }, 'idle'),
  ]),
  item('vase_flowers', 'Ваза з квітами', 'living', 35, ['#e2e8f0', '#5b8db8', '#b5654d', '#2f6f5e'], 'Свіжий букет у керамічній вазі.', [
    act('smell_flowers', 'Понюхати', 2, { comfort: 10, fun: 8 }, 'idle'),
  ]),
  item('pouf_round', 'Пуф', 'living', 70, ['#d4a373', '#7c9a7e', '#94a3b8', '#e2b4b4'], 'М’який круглий пуф, щоб присісти або покласти ноги.', [
    act('sit_pouf', 'Сісти', 4, { comfort: 22, energy: 6 }, 'sit'),
  ]),
  item('armchair_classic', 'Крісло «Класика»', 'living', 240, ['#7f2f39', '#2f6f5e', '#94a3b8', '#d4a373'], 'Глибоке крісло з підлокітниками.', [
    act('sit_classic', 'Сісти', 5, { comfort: 32, energy: 10 }, 'sit'),
  ]),
  item('loveseat', 'Двомісний диванчик', 'living', 360, ['#5b8db8', '#d4a373', '#7c9a7e', '#64748b'], 'Компактний диванчик на двох.', [
    act('sit_loveseat', 'Сісти', 5, { comfort: 34, energy: 10 }, 'sit'),
  ], [2, 1]),
  item('wall_shelf_books', 'Стелаж із книжками', 'living', 150, ['#b8844c', '#f1f5f9', '#334155'], 'Невисокий стелаж із книжками та сувенірами.', [
    act('read_shelf', 'Почитати', 6, { fun: 14, comfort: 6 }, 'idle', { skillGain: { skill: 'logic', xp: 16 }, statKey: 'booksRead' }),
  ]),

  // ---- Lighting: ceiling (hang above furniture, Sims walk underneath) ----
  item('ceiling_pendant', 'Підвісний світильник', 'living', 90, ['#1f2937', '#f8fafc', '#2f6f5e', '#b5654d'], 'Металевий купол на шнурі: м’яке світло над столом чи диваном.', [
    act('lamp_pendant', 'Помилуватися', 2, { comfort: 10, fun: 4 }, 'idle'),
  ], [1, 1], { isWalkable: true, isCeiling: true }),
  item('ceiling_chandelier', 'Люстра', 'living', 320, ['#d4a94e', '#1f2937', '#f8fafc'], 'Класична люстра з шістьма свічками: світло на всю кімнату.', [
    act('lamp_chandelier', 'Помилуватися', 3, { comfort: 14, fun: 8 }, 'idle'),
  ], [1, 1], { isWalkable: true, isCeiling: true }),
  item('ceiling_flush', 'Стельовий плафон', 'living', 60, ['#f8fafc', '#d4a94e', '#1f2937'], 'Плаский матовий плафон під стелею: рівне світло для кухні, ванної чи коридору.', [
    act('lamp_flush', 'Помилуватися', 2, { comfort: 8 }, 'idle'),
  ], [1, 1], { isWalkable: true, isCeiling: true }),
  item('ceiling_globes', 'Каскад скляних куль', 'living', 180, ['#fde68a', '#f8fafc', '#fda4af', '#93c5fd'], 'Три скляні кулі на шнурах різної довжини.', [
    act('lamp_globes', 'Помилуватися', 3, { comfort: 12, fun: 6 }, 'idle'),
  ], [1, 1], { isWalkable: true, isCeiling: true }),

  // ---- Lighting: lamps ----
  item('floor_lamp_arc', 'Дугова лампа', 'living', 210, ['#1f2937', '#e2e8f0', '#d4a94e'], 'Висока лампа з дугою, що звисає над кріслом.', [
    act('lamp_arc', 'Почитати під лампою', 5, { comfort: 14, fun: 8 }, 'idle'),
  ]),
  item('floor_lamp_tripod', 'Торшер-тринога', 'living', 160, ['#f3ead8', '#7c9a7e', '#5b8db8', '#b5654d'], 'Дерев’яна тринога з тканинним абажуром.', [
    act('lamp_tripod', 'Затишно посидіти', 2, { comfort: 12 }, 'idle'),
  ]),
  item('lamp_globe', 'Лампа-куля', 'living', 120, ['#f8fafc', '#fde68a', '#fda4af'], 'Велика паперова куля на підлозі: тепле розсіяне світло.', [
    act('lamp_globe_on', 'Помилуватися', 2, { comfort: 12, fun: 4 }, 'idle'),
  ]),
  item('lamp_mushroom', 'Лампа-грибок', 'bedroom', 55, ['#fda4af', '#fde68a', '#86efac', '#93c5fd'], 'Маленький нічник-грибок, з яким не страшно спати.', [
    act('lamp_mushroom_on', 'Помилуватися', 2, { comfort: 14 }, 'idle'),
  ]),

  // ---- Kitchen & dining ----
  item('fruit_bowl', 'Ваза з фруктами', 'kitchen', 25, ['#f8fafc', '#b8844c', '#334155'], 'Яблука, апельсини й банани на столі.', [
    act('snack_fruit', 'З’їсти фрукт', 3, { hunger: 14, fun: 4 }, 'eat'),
  ]),
  item('bar_stool', 'Барний стілець', 'kitchen', 45, ['#334155', '#b8844c', '#f1f5f9', '#b5654d'], 'Високий стілець до кухонного острова.', [
    act('sit_stool', 'Сісти', 3, { comfort: 14, energy: 4 }, 'sit'),
  ]),
  item('dining_chair', 'Обідній стілець', 'kitchen', 55, ['#b8844c', '#5c3a21', '#f1f5f9', '#2f6f5e'], 'Дерев’яний стілець з м’яким сидінням.', [
    act('sit_chair', 'Сісти', 3, { comfort: 16, energy: 4 }, 'sit'),
  ]),
  item('cafe_table', 'Круглий столик на двох', 'kitchen', 180, ['#f1f5f9', '#b8844c', '#334155'], 'Невеликий круглий стіл для кави вдвох.', [
    act('tea_break', 'Випити чаю', 4, { comfort: 14, fun: 8, hunger: 6 }, 'idle'),
  ], [1, 1], { isDiningSurface: true }),
  item('kitchen_tall_cabinet', 'Шафа-пенал', 'kitchen', 220, ['#f1f5f9', '#b8844c', '#2f6f5e', '#334155'], 'Висока кухонна шафа для запасів.', [
    act('tidy_pantry', 'Розкласти продукти', 4, { comfort: 8, fun: 2 }, 'idle', { skillGain: { skill: 'cooking', xp: 8 } }),
  ]),
  item('microwave_cabinet', 'Тумба з мікрохвильовкою', 'kitchen', 260, ['#f1f5f9', '#334155', '#b8844c'], 'Шафка з вбудованою мікрохвильовою піччю.', [
    act('heat_snack', 'Розігріти їжу', 4, { hunger: 26 }, 'cook', { skillGain: { skill: 'cooking', xp: 6 } }),
  ]),
  item('dining_table_long', 'Довгий обідній стіл', 'kitchen', 420, ['#b8844c', '#5c3a21', '#f1f5f9'], 'Великий стіл для всієї родини та гостей.', [
    act('family_talk', 'Поговорити', 5, { social: 18, fun: 8 }, 'talk'),
  ], [2, 1], { isDiningSurface: true }),
  // Tables without chairs: any chair that stands beside them is moved up to the table
  item('table_square', 'Квадратний стіл', 'kitchen', 120, ['#b8844c', '#5c3a21', '#f1f5f9', '#334155'], 'На чотирьох: по стільцю з кожного боку.', tableActs(), [1, 1], { isDiningSurface: true }),
  item('table_round', 'Круглий стіл', 'kitchen', 170, ['#b8844c', '#f1f5f9', '#5c3a21', '#334155'], 'На чотирьох: по стільцю з кожного боку.', tableActs(), [1, 1], { isDiningSurface: true }),
  item('table_glass', 'Скляний круглий стіл', 'kitchen', 330, ['#d4a94e', '#1f2937', '#cbd5e1'], 'Прозора стільниця на золотій основі. На чотирьох.', tableActs(), [1, 1], { isDiningSurface: true }),
  item('table_rect', 'Прямокутний стіл', 'kitchen', 260, ['#b8844c', '#5c3a21', '#f1f5f9', '#d6b48a', '#334155'], 'На шістьох: два стільці вздовж кожного боку й по одному з торців.', tableActs(), [2, 1], { isDiningSurface: true }),
  item('table_rect_long', 'Довгий стіл «Родина»', 'kitchen', 480, ['#8a5a34', '#b8844c', '#f1f5f9', '#334155'], 'На вісьмох: вистачить місця всім гостям.', tableActs(), [3, 1], { isDiningSurface: true }),
  item('table_round_big', 'Великий круглий стіл', 'kitchen', 560, ['#b8844c', '#f1f5f9', '#5c3a21', '#334155'], 'До восьми стільців навколо, усі бачать одне одного.', tableActs(), [2, 2], { isDiningSurface: true }),
  item('table_marble', 'Мармуровий стіл «Палац»', 'kitchen', 1150, ['#f1f5f9', '#334155', '#dcd3c4'], 'Мармур і золоті опори. На шістьох.', tableActs(), [2, 1], { isDiningSurface: true }),

  // ---- Bedroom ----
  item('nightstand_simple', 'Проста тумбочка', 'bedroom', 70, ['#b8844c', '#f1f5f9', '#5c3a21', '#94a3b8'], 'Тумбочка з шухлядою біля ліжка.', [admire('Покласти телефон')]),
  item('dresser_chest', 'Комод із шухлядами', 'bedroom', 190, ['#b8844c', '#f1f5f9', '#5c3a21', '#5b8db8'], 'Містке місце для одягу.', [
    act('fold_clothes', 'Скласти одяг', 4, { comfort: 10 }, 'idle'),
  ]),
  item('mirror_floor', 'Дзеркало на підлозі', 'bedroom', 130, ['#d4a94e', '#f1f5f9', '#334155'], 'Високе дзеркало в рамі, щоб оцінити образ.', [
    act('mirror_pose', 'Покрутитися', 4, { fun: 10 }, 'talk', { skillGain: { skill: 'charisma', xp: 18 } }),
  ]),
  item('bed_queen', 'Ліжко «Королівське»', 'bedroom', 760, ['#e2d4be', '#5b8db8', '#7f2f39', '#94a3b8'], 'Велике ліжко з м’яким узголів’ям.', [
    act('sleep_queen', 'Спати', 12, { energy: 90, comfort: 30 }, 'sleep'),
  ], [2, 2]),

  // ---- Kids room ----
  item('teddy_bear', 'Плюшевий ведмедик', 'bedroom', 30, ['#b8844c', '#f1f5f9', '#fda4af'], 'Найкращий друг на ніч.', [
    act('hug_teddy', 'Обійняти', 3, { comfort: 16, fun: 8 }, 'idle'),
  ]),
  item('toy_box', 'Скриня з іграшками', 'bedroom', 80, ['#5b8db8', '#fda4af', '#86efac', '#fde68a'], 'Яскрава скриня, повна іграшок.', [
    act('play_toys', 'Гратися', 5, { fun: 30 }, 'play'),
  ]),
  item('doll_house', 'Ляльковий будиночок', 'bedroom', 220, OAKS, 'Чотири кімнати з меблями, дах і комин.', [
    act('play_toys', 'Гратися', 5, { fun: 34 }, 'play'),
  ]),
  item('toy_animals', 'Глиняні звірята', 'bedroom', 45, ['#b3603c', '#8a5c34', '#d79a4a'], 'Коник, пташка й баранець.', [
    act('look_toys', 'Роздивитися', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('toy_rainbow', 'Дерев’яні веселки', 'bedroom', 40, ['#c08f4e', '#b5654d', '#8f9a86', '#5b8db8'], 'Дві веселки з дуг, що складаються одна в одну.', [
    act('look_toys', 'Роздивитися', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('toy_castle', 'Замок із кубиків', 'bedroom', 35, ['#c99a5b', '#b5654d', '#8f9a86'], 'Арка, колони й дах.', [
    act('look_toys', 'Роздивитися', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('toy_dolls', 'Ляльки у вишиванках', 'bedroom', 60, ['#7a4a2c', '#b3282d', '#2f3b4a', '#2f6f5e'], 'Дві мотанки з віночками.', [
    act('look_toys', 'Роздивитися', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('toy_cart', 'Коник на коліщатках', 'bedroom', 30, ['#c08f4e', '#b5654d', '#5b8db8'], 'Тягнеш за мотузку, він їде слідом.', [
    act('look_toys', 'Роздивитися', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('books_kids', 'Дитячі книжки', 'bedroom', 35, ['#5b9aa0'], 'Казки з картинками, складені стосами.', [
    act('leaf_book', 'Погортати', 3, { fun: 10, comfort: 4 }, 'idle'),
  ]),
  item('rocking_horse', 'Конячка-гойдалка', 'bedroom', 120, ['#f1f5f9', '#b8844c', '#fda4af'], 'Класична дерев’яна конячка.', [
    act('ride_horse', 'Покататися', 4, { fun: 34 }, 'play'),
  ]),
  item('kids_wardrobe', 'Дитяча шафа', 'bedroom', 170, ['#86efac', '#93c5fd', '#fda4af', '#f1f5f9'], 'Невисока шафа з кольоровими дверцятами.', [
    act('pick_outfit', 'Обрати одяг', 3, { comfort: 8, fun: 4 }, 'idle'),
  ]),

  // ---- Bath ----
  item('laundry_basket', 'Кошик для білизни', 'bath', 30, ['#e2d4be', '#94a3b8', '#f1f5f9'], 'Плетений кошик для речей на прання.', [admire('Скинути речі')]),
  item('towel_rack', 'Сушарка для рушників', 'bath', 60, ['#e2e8f0', '#d4a94e', '#334155'], 'Стійка з пухнастими рушниками.', [
    act('dry_towel', 'Витертися', 2, { hygiene: 10, comfort: 6 }, 'wash'),
  ]),
  item('toilet_classic', 'Класичний унітаз', 'bath', 150, ['#f8fafc', '#e2e8f0', '#fef3c7'], 'Простий і надійний.', [
    act('use_toilet', 'Скористатися', 3, { bladder: 88, comfort: 12, hygiene: -4 }, 'sit'),
  ]),
  item('double_sink', 'Подвійний умивальник', 'bath', 340, ['#f1f5f9', '#b8844c', '#334155'], 'Тумба з двома раковинами і великим дзеркалом.', [
    act('wash_hands_double', 'Вмитися', 3, { hygiene: 30, comfort: 6 }, 'wash'),
  ], [2, 1]),

  // ---- Office & hobby ----
  item('globe_stand', 'Глобус', 'skills', 90, ['#5b8db8', '#b8844c', '#2f6f5e'], 'Старовинний глобус на підставці.', [
    act('study_globe', 'Вивчати карту', 4, { fun: 12 }, 'idle', { skillGain: { skill: 'logic', xp: 14 } }),
  ]),
  item('desk_simple', 'Письмовий стіл', 'skills', 150, ['#b8844c', '#f1f5f9', '#334155', '#5c3a21'], 'Стіл зі стільцем для навчання та записів.', [
    act('write_notes', 'Писати нотатки', 6, { fun: 10 }, 'type', { skillGain: { skill: 'writing', xp: 22 } }),
  ]),
  item('desk_open', 'Порожній стіл «Лінія»', 'skills', 140, OAKS, 'Дубова стільниця, тонка шухляда й чорні ніжки. Стілець, лампу чи комп’ютер став сам.', DESK_WORK),
  item('desk_wide', 'Великий порожній стіл «Хвиля»', 'skills', 340, OAKS, 'Два метри дуба, три шухляди й місце для двох. Декор, стільці й техніку обирай сам.', DESK_WORK, [2, 1]),
  item('desk_double', 'Подвійний стіл для навчання', 'skills', 480, OAKS, 'Два стільці, шухляди посередині: уроки вдвох.', [
    act('write_notes', 'Писати нотатки', 6, { fun: 10 }, 'type', { skillGain: { skill: 'writing', xp: 22 } }),
    act('study_desk', 'Вчитися', 5, { fun: 4 }, 'type', { skillGain: { skill: 'logic', xp: 20 } }),
  ], [2, 1]),
  item('desk_corner', 'Кутовий стіл', 'skills', 560, OAKS, 'Стає в куток: полиці, кошики й багато місця.', [
    act('write_notes', 'Писати нотатки', 6, { fun: 10 }, 'type', { skillGain: { skill: 'writing', xp: 22 } }),
    act('study_desk', 'Вчитися', 5, { fun: 4 }, 'type', { skillGain: { skill: 'logic', xp: 20 } }),
  ], [2, 2]),
  item('dumbbell_rack', 'Стійка з гантелями', 'skills', 160, ['#334155', '#b5654d', '#5b8db8'], 'Гантелі різної ваги для домашніх тренувань.', [
    act('lift_weights', 'Гантелі', 6, { energy: -12, fun: 12, hygiene: -8 }, 'workout', {
      skillGain: { skill: 'fitness', xp: 40 },
      statKey: 'workoutsDone',
    }),
  ]),
  item('drum_kit', 'Ударна установка', 'skills', 480, ['#b5654d', '#334155', '#5b8db8'], 'Гучні барабани для справжніх рок-зірок.', [
    act('play_drums', 'Барабанити', 6, { fun: 30 }, 'play', { skillGain: { skill: 'music', xp: 34 } }),
  ]),

  // ---- Outdoor ----
  item('garden_gnome', 'Садовий гном', 'garden', 25, ['#b5654d', '#5b8db8', '#2f6f5e'], 'Веселий гном охороняє клумби.', [admire('Привітатися з гномом')]),
  item('garden_hedge', 'Живопліт', 'garden', 40, ['#2f6f5e', '#3f7d4e', '#5f8f3a'], 'Акуратно підстрижений кущ.', [
    act('trim_hedge', 'Підстригти', 4, { fun: 8 }, 'garden', { skillGain: { skill: 'gardening', xp: 14 }, statKey: 'plantsTended' }),
  ], [1, 1], { isYardStructure: true }),
  item('birdhouse', 'Шпаківня', 'garden', 45, ['#b8844c', '#5b8db8', '#b5654d'], 'Будиночок для птахів на стовпчику.', [
    act('watch_birds', 'Дивитися на птахів', 4, { comfort: 12, fun: 10 }, 'idle'),
  ]),
  item('flower_bed', 'Клумба з квітами', 'garden', 55, ['#fda4af', '#fde68a', '#c4b5fd', '#f8fafc'], 'Невелика клумба з яскравими квітами.', [
    act('tend_flowers', 'Доглянути', 4, { fun: 12, comfort: 8 }, 'garden', {
      skillGain: { skill: 'gardening', xp: 18 },
      statKey: 'plantsTended',
    }),
  ]),
  item('garden_swing', 'Садова гойдалка', 'garden', 320, ['#b8844c', '#f1f5f9', '#2f6f5e'], 'Гойдалка-лавка під навісом.', [
    act('swing_relax', 'Гойдатися', 5, { comfort: 26, fun: 18 }, 'sit'),
  ], [2, 1]),
  item('picnic_table', 'Стіл для пікніка', 'garden', 260, ['#b8844c', '#5c3a21', '#94a3b8'], 'Дерев’яний стіл із лавками для обідів надворі.', [
    act('picnic_chat', 'Посидіти', 5, { comfort: 16, social: 10, fun: 8 }, 'sit'),
  ], [2, 1]),
  item('baby_bassinet', 'Дитяча колиска', 'bedroom', 180, ['#f5e6d3', '#fbcfe8', '#bae6fd', '#d9f99d'], 'Затишна дерев’яна колиска для новонародженого малюка.', [
    act('admire_bassinet', 'Помилуватися колискою', 3, { fun: 10, comfort: 8 }, 'idle'),
  ]),
  item('baby_crib', 'Дитяче ліжечко', 'bedroom', 240, ['#e8d5b7', '#f8fafc', '#fbcfe8', '#bae6fd'], 'Зручне ліжечко з бортиками для сну немовляти й малюка.', [
    act('crib_sleep', 'Поспати в ліжечку', 8, { energy: 88, comfort: 38 }, 'sleep'),
  ]),
  item('toddler_potty', 'Дитячий горщик', 'bath', 65, ['#93c5fd', '#f9a8d4', '#86efac', '#fde68a'], 'Зручний горщик для привчання малюка до самостійності.', [
    act('use_potty', 'Сходити на горщик', 4, { bladder: 92, hygiene: 18 }, 'sit'),
  ]),
  item('toddler_blocks', 'Розвиваючі кубики', 'bedroom', 95, ['#fbbf24', '#f472b6', '#60a5fa', '#34d399'], 'Килимок, різнокольорові кубики та пірамідка для розвитку мислення й уяви малюка.', [
    act('play_blocks', 'Складати кубики', 5, { fun: 32, comfort: 10 }, 'play'),
  ]),
  item('school_desk', 'Шкільна парта з проєктом', 'skills', 145, ['#d8b48a', '#f1f5f9', '#93c5fd', '#f9a8d4'], 'Зручна парта з лампою, підручниками та макетом для домашніх завдань і шкільних проєктів.', [
    act('study_school_desk', 'Повторити уроки', 5, { fun: 8, comfort: 6 }, 'type', { skillGain: { skill: 'logic', xp: 22 }, statKey: 'booksRead' }),
  ]),
  item('biz_counter', 'Прилавок для крамниці', 'living', 240, ['#2f6f5e', '#b8844c', '#f8fafc', '#7f2f39', '#1d3557'], 'Свій малий бізнес удома: виготовляйте товар, відчиняйте й продавайте.', [
    act('admire_counter', 'Протерти прилавок', 5, { comfort: 6 }, 'garden'),
  ], [2, 1]),
  item('biz_shelf', 'Стелаж із товаром', 'living', 140, ['#b8844c', '#f8fafc', '#2f6f5e', '#4a311e'], 'Місце ще для 16 товарів у крамниці, до трьох стелажів.', [
    act('admire_shelf', 'Розкласти рівненько', 5, { comfort: 6, fun: 4 }, 'idle'),
  ]),
  item('biz_sign', 'Вивіска-штендер', 'garden', 60, ['#b8844c', '#4a311e', '#f8fafc', '#2f6f5e'], 'Крейдяна дошка біля хвіртки: покупців на чверть більше.', [
    act('write_notes_sign', 'Намалювати нову пропозицію', 6, { fun: 12 }, 'idle', { skillGain: { skill: 'creativity', xp: 8 } }),
  ]),
  item('find_case', 'Вітрина для колекцій', 'living', 280, ['#8a5a34', '#f8fafc', '#334155', '#5f8f73'], 'За склом стоять знахідки із сумки: камінці, метелики, старожитності.', [
    act('admire_finds', 'Роздивлятися знахідки', 5, { fun: 26, comfort: 8 }, 'idle'),
  ]),
  item('pet_bowl', 'Миска', 'living', 25, ['#5b8db8', '#e2725b', '#7fb069', '#f8fafc'], 'Насипана миска годує улюбленців чотири рази.', [], [1, 1], { isWalkable: true }),
  item('pet_bed', 'Лежанка', 'living', 70, ['#c9a27a', '#8aa399', '#b5838d', '#6b7280'], 'М’яке місце для кота чи собаки.', [], [1, 1], { isWalkable: true }),
  item('cat_tree', 'Котяче дерево', 'living', 160, ['#cbb79a', '#9ca3af', '#a3b18a'], 'Дряпати, стрибати й дивитися на всіх згори.', []),
  item('smoke_detector', 'Датчик диму', 'kitchen', 90, ['#f8fafc', '#e2e8f0'], 'Почує дим і сам викличе пожежників.', [], [1, 1], { isCeiling: true }),
  item('alarm_sensor', 'Сигналізація', 'living', 250, ['#f8fafc', '#1f2937'], 'Помітить непроханого гостя й викличе поліцію.', [], [1, 1], { isCeiling: true }),
  item('robot_vacuum', 'Робот-пилосос', 'living', 420, ['#1f2937', '#f8fafc', '#b5654d'], 'Сам прибирає пил та крихти, поки ви зайняті.', [], [1, 1], { isWalkable: true }),
  // Built by the pool: they find its edge by themselves
  item('pool_ladder', 'Драбинка для басейну', 'garden', 120, ['#e2e8f0', '#38bdf8', '#f59e0b'], 'Зручно зайти у воду й вийти з неї. Сама стає до краю басейну.', [
    act('swim_ladder', 'Поплавати', 7, { fun: 50, hygiene: 30, energy: -10, comfort: 24 }, 'swim', { skillGain: { skill: 'fitness', xp: 36 }, statKey: 'workoutsDone' }),
  ]),
  item('pool_board', 'Трамплін', 'garden', 340, ['#38bdf8', '#f472b6', '#fbbf24', '#34d399'], 'Розбіг, стрибок — і сторч у воду. Сам стає до краю басейну.', [
    act('dive_board', 'Стрибати з трампліна', 6, { fun: 64, hygiene: 20, energy: -14 }, 'swim', { skillGain: { skill: 'fitness', xp: 40 }, statKey: 'workoutsDone' }),
  ], [1, 2]),
  item('pool_slide', 'Водна гірка', 'garden', 620, ['#fbbf24', '#38bdf8', '#f472b6', '#a78bfa'], 'Угору драбинкою, вниз — просто в басейн.', [
    act('ride_slide', 'З’їжджати з гірки', 6, { fun: 72, hygiene: 16, energy: -10 }, 'swim'),
  ], [1, 2]),
  item('pool_ring', 'Надувне коло', 'garden', 45, ['#fb7185', '#38bdf8', '#fbbf24', '#34d399'], 'Плаває в басейні й тримає на воді.', [
    act('ride_ring', 'Погойдатися на колі', 6, { fun: 34, comfort: 20, hygiene: 8 }, 'swim'),
  ]),
  item('pool_mattress', 'Надувний матрац', 'garden', 70, ['#fbbf24', '#f472b6', '#38bdf8', '#a3e635'], 'Лягти й нічого не робити.', [
    act('lie_mattress', 'Полежати на матраці', 6, { comfort: 40, fun: 18, energy: 6 }, 'swim'),
  ], [1, 2]),
  item('pool_ball', 'М’яч для води', 'garden', 20, ['#fb7185', '#a78bfa', '#34d399'], 'Легкий м’яч, що гойдається на хвилях.', []),
  item('cafe_set', 'Кав’ярний столик', 'kitchen', 260, ['#b8844c', '#f1f5f9', '#334155', '#2f6f5e'], 'Круглий столик і два легкі стільці: на терасу чи до вікна.', [
    act('cafe_sit', 'Посидіти вдвох', 5, { comfort: 16, social: 8, fun: 8 }, 'sit'),
    act('tea_break', 'Випити чаю', 4, { comfort: 14, fun: 8, hunger: 6 }, 'idle'),
  ], [2, 1]),
  // Playground: for the yard at home and for the park
  item('play_swing', 'Дитячі гойдалки', 'garden', 240, ['#e2725b', '#38bdf8', '#34d399', '#a78bfa'], 'Два місця: хто вище?', [
    act('swing_ride', 'Гойдатися', 6, { fun: 46, energy: -4 }, 'sit'),
  ], [2, 1]),
  item('kids_slide', 'Дитяча гірка', 'garden', 380, ['#e2725b', '#38bdf8', '#34d399', '#f472b6'], 'Нагору драбинкою, вниз із вітерцем.', [
    act('slide_kids', 'З’їжджати з гірки', 6, { fun: 56, energy: -8 }, 'play', { skillGain: { skill: 'fitness', xp: 10 } }),
  ], [1, 3]),
  item('sandbox', 'Пісочниця', 'garden', 120, ['#b8844c', '#5f8f73', '#5b8db8'], 'Замки, тунелі й паски з піску.', [
    act('play_sand', 'Будувати замок', 6, { fun: 44, hygiene: -8 }, 'play', { skillGain: { skill: 'creativity', xp: 16 } }),
  ], [2, 2]),
  // Only in town: never offered in the build panel
  item('venue_counter', 'Прилавок', 'kitchen', 0, ['#a9713f'], 'Тут замовляють каву й солодке.', [], [3, 1], TOWN_ONLY),
  item('venue_backbar', 'Полиці кав’ярні', 'kitchen', 0, ['#a9713f'], 'Чашки, зерна й дошка з меню.', [], [3, 1], TOWN_ONLY),
  item('venue_sign_cafe', 'Вивіска кав’ярні', 'garden', 0, ['#2f6f5e'], 'Кав’ярня «Ранок».', [], [2, 1], TOWN_ONLY),
  item('venue_sign_park', 'Вивіска парку', 'garden', 0, ['#3d6b8c'], 'Міський парк Мрієва.', [], [2, 1], TOWN_ONLY),
  item('venue_icecream', 'Візок із морозивом', 'garden', 0, ['#7fc8c2'], 'Ванільне, полуничне, шоколадне й фісташкове.', [], [2, 1], TOWN_ONLY),
  item('venue_pond', 'Ставок', 'garden', 0, ['#3f8fa6'], 'Тут живуть качки.', [
    act('feed_ducks', 'Годувати качок', 6, { fun: 34, comfort: 10, social: 6 }, 'idle'),
    act('watch_pond', 'Дивитися на воду', 5, { comfort: 22, fun: 12 }, 'idle'),
  ], [6, 4], TOWN_ONLY),
  // The beach: some of it is nice in the garden too
  item('beach_parasol', 'Пляжна парасоля', 'garden', 90, ['#38a3d1', '#e2553d', '#f2b632', '#34a37a'], 'Тінь для шезлонга, рушника чи дитячої пісочниці.', []),
  item('beach_towel', 'Пляжний рушник', 'garden', 25, ['#38a3d1', '#e2553d', '#f2b632', '#8a6fc0'], 'Розстелити й ніжитися на сонці.', [
    act('sunbathe', 'Засмагати', 6, { comfort: 34, energy: 20, fun: 22 }, 'sleep'),
  ], [1, 2], { isWalkable: true }),
  item('camp_fire', 'Вогнище', 'garden', 110, ['#8f8a83'], 'Живий вогонь у колі з каменів. Тут печуть маршмелоу й рибу.', [
    act('roast_marsh', 'Підсмажити маршмелоу', 5, { hunger: 10, fun: 24, comfort: 8 }, 'idle'),
    act('warm_fire', 'Погрітися', 5, { comfort: 28, fun: 8 }, 'idle'),
  ]),
  item('camp_log', 'Лавка з колоди', 'garden', 60, ['#6d4e35'], 'Сісти вдвох біля вогню.', [
    act('sit_log', 'Посидіти', 5, { comfort: 24, fun: 14, social: 10 }, 'sit'),
  ], [2, 1]),
  item('venue_lake', 'Озеро', 'garden', 0, ['#2b8fb0'], 'Тепла вода, піщане дно й качки в затоці.', [
    act('swim_laps', 'Плавати', 7, { fun: 56, hygiene: 32, energy: -10, comfort: 28 }, 'swim', { skillGain: { skill: 'fitness', xp: 44 }, statKey: 'workoutsDone' }),
    act('pool_tread', 'Погратися у воді', 6, { fun: 44, hygiene: 14, energy: -6, social: 8 }, 'swim'),
    act('pool_jump', 'Стрибати бомбочкою', 6, { fun: 58, hygiene: 14, energy: -12 }, 'swim', { skillGain: { skill: 'fitness', xp: 20 } }),
    act('float_pool', 'Поніжитися на матраці', 6, { comfort: 22, fun: 18, hygiene: 6 }, 'swim'),
    act('pool_edge', 'Помочити ноги', 6, { comfort: 18, fun: 14 }, 'sit'),
    act('feed_ducks', 'Годувати качок', 6, { fun: 34, comfort: 10, social: 6 }, 'idle'),
    act('skate_lake', 'Кататися на ковзанах', 6, { fun: 60, energy: -10, comfort: -4 }, 'play', { skillGain: { skill: 'fitness', xp: 36 }, statKey: 'workoutsDone' }),
    act('watch_lake', 'Дивитися на озеро', 5, { comfort: 22, fun: 12 }, 'idle'),
  ], [6, 4], TOWN_ONLY),
  item('fishing_spot', 'Місце рибалки', 'garden', 0, ['#3f6d52'], 'Стільчик, вудка й відро. Найкраще клює зранку, ввечері та в дощ.', [
    act('fish_rod', 'Рибалити', 9, { fun: 42, comfort: 14 }, 'sit'),
  ], [1, 1], TOWN_ONLY),
  item('beach_castle', 'Замок із піску', 'garden', 0, ['#e0c288'], 'П’ять веж і прапорець. Ще добудовується.', [
    act('play_sand', 'Будувати замок', 6, { fun: 46, hygiene: -8 }, 'play', { skillGain: { skill: 'creativity', xp: 16 } }),
  ], [2, 2], TOWN_ONLY),
  item('venue_pier', 'Причал', 'garden', 0, ['#a3764a'], 'Дошки просто над водою.', [], [2, 5], { ...TOWN_ONLY, isWalkable: true }),
  item('venue_beachbar', 'Пляжний бар', 'garden', 0, ['#38a3d1'], 'Лимонад, кукурудза, морозиво й рибка.', [], [3, 1], TOWN_ONLY),
  item('venue_tower', 'Вежа рятувальника', 'garden', 0, ['#f8fafc'], 'Звідси видно все озеро.', [], [1, 1], TOWN_ONLY),
  item('venue_boat', 'Човен', 'garden', 0, ['#e2553d', '#38a3d1'], 'Відпочиває на березі.', [], [1, 2], TOWN_ONLY),
  item('venue_sign_lake', 'Вивіска озера', 'garden', 0, ['#2b7f9c'], 'Озеро Мрієва.', [], [2, 1], TOWN_ONLY),
  // Hired for a celebration at home (engine/party.ts)
  item('party_buffet', 'Святковий стіл', 'garden', 0, ['#f8fafc'], 'Канапки, фрукти й пунш для гостей.', [], [2, 1], TOWN_ONLY),
  item('party_speaker', 'Музика для свята', 'garden', 0, ['#1e293b'], 'Під неї танцюють гості.', [], [1, 1], TOWN_ONLY),
  item('party_balloons', 'Повітряні кульки', 'garden', 0, ['#f472b6'], 'Свято видно здалеку.', [], [1, 1], TOWN_ONLY),
  item('venue_flags', 'Гірлянда з прапорців', 'garden', 0, ['#f0616d'], 'Мрієво святкує.', [], [4, 1], { ...TOWN_ONLY, isWalkable: true }),
  item('party_cake', 'Торт зі свічками', 'garden', 0, ['#f9a8d4'], 'Загадай бажання!', [], [1, 1], TOWN_ONLY),
  item('wedding_cake', 'Весільний торт', 'garden', 0, ['#fdf6ec'], 'Чотири яруси й живі квіти.', [], [1, 1], TOWN_ONLY),
  item('wedding_arch', 'Весільна арка', 'garden', 0, ['#f8fafc'], 'Тут кажуть «так».', [], [2, 1], TOWN_ONLY),
  // Small things for tables, nightstands and the mantelpiece (engine/surfaces.ts)
  item('decor_candles', 'Три свічки', 'living', 28, ['#fdf6ec', '#fda4af', '#7f2f39', '#5eead4'], 'Свічки різної висоти на тарілочці. Увечері горять.', [
    act('admire_candles', 'Помилуватися', 2, { comfort: 14, fun: 4 }, 'idle'),
  ]),
  item('decor_frame', 'Фото в рамці', 'living', 24, ['#d4a94e', '#1f2937', '#f8fafc', '#b8844c'], 'Найкращий день сім’ї, завжди перед очима.', [
    act('admire_photo', 'Згадати той день', 2, { social: 8, comfort: 6 }, 'idle'),
  ]),
  item('decor_clock', 'Настільний годинник', 'living', 55, ['#2f6f5e', '#b5654d', '#d4a94e', '#334155'], 'Два дзвіночки й тихе цокання.', [
    act('admire_clock', 'Завести годинник', 2, { comfort: 6, fun: 4 }, 'idle'),
  ]),
  item('decor_books', 'Стосик книжок', 'living', 30, ['#2f6f5e', '#7f2f39', '#1d3557', '#d4a373'], 'Улюблені романи й закладка.', [
    act('read_stack', 'Погортати', 4, { fun: 12, comfort: 6 }, 'idle', { skillGain: { skill: 'logic', xp: 8 } }),
  ]),
  item('decor_cactus', 'Кактус', 'living', 18, ['#b5654d', '#f8fafc', '#fda4af', '#5b8db8'], 'Маленький, колючий, із квіткою.', [
    act('admire_cactus', 'Обережно торкнутися', 2, { fun: 7 }, 'idle'),
  ]),
  item('decor_ivy', 'Плющ у горщику', 'living', 32, ['#f8fafc', '#d4a373', '#334155', '#2f6f5e'], 'Зелені пагони звисають через край.', [
    act('admire_ivy', 'Помилуватися', 2, { comfort: 10, fun: 3 }, 'idle'),
  ]),
  item('decor_cat', 'Фарфоровий кіт', 'living', 48, ['#f8fafc', '#1f2937', '#d4a94e', '#93c5fd'], 'Сидить рівно й усе бачить.', [
    act('admire_cat', 'Помилуватися', 2, { fun: 8 }, 'idle'),
  ]),
  item('decor_jewels', 'Скринька з прикрасами', 'bedroom', 95, ['#7f2f39', '#2f6f5e', '#1d3557', '#f1f5f9'], 'Оксамит усередині й нитка перлів.', [
    act('admire_jewels', 'Приміряти прикраси', 3, { fun: 12, comfort: 6 }, 'idle'),
  ]),
  item('decor_radio', 'Ретро-радіо', 'living', 85, ['#2f6f5e', '#b5654d', '#f3ead8', '#5b8db8'], 'Теплий дерев’яний корпус і дві ручки.', [
    act('listen_radio', 'Послухати', 4, { fun: 18, comfort: 6 }, 'idle'),
  ]),
  item('decor_tea', 'Чайний набір', 'kitchen', 60, ['#f8fafc', '#5b8db8', '#fda4af', '#2f6f5e'], 'Чайник і дві чашки на таці.', [
    act('sip_tea', 'Випити чаю', 3, { comfort: 12, hunger: 4, energy: 4 }, 'eat'),
  ]),
  item('decor_fish', 'Акваріум-куля', 'living', 110, ['#f97316', '#facc15', '#e11d48'], 'Одна рибка й багато води.', [
    act('admire_fish', 'Поспостерігати за рибкою', 3, { fun: 14, comfort: 10 }, 'idle'),
  ]),
  item('decor_ship', 'Модель вітрильника', 'living', 140, ['#f8fafc', '#e2553d', '#1d3557'], 'Три вітрила й справжні канати.', [
    act('admire_ship', 'Роздивитися', 2, { fun: 10 }, 'idle'),
  ]),
  // ---- Oak, clay and woven cloth (three/modelsEthno.ts): for the floor, the walls, the ceiling and the tables ----
  item('rug_cozy', 'Тканий килим', 'living', 180, ['#c26d53', '#3b7a6c', '#4f7cac', '#d4a359', '#64748b', '#8b5cf6'], 'М’який дизайнерський килим. Меблі можна ставити просто на нього.', [], [2, 2], RUG),
  item('rug_ethno', 'Великий килим з орнаментом', 'living', 420, ETHNO, 'Ромби, меандр і китиці: під диван або під стіл.', [], [3, 2], RUG),
  item('rug_runner', 'Килимова доріжка', 'living', 190, ETHNO, 'Довга й вузька: для коридору чи біля ліжка.', [], [1, 3], RUG),
  item('rug_waves', 'Килим із хвилями', 'living', 460, ['#b5654d', '#2f6f5e', '#3b5a80', '#8a8a5c'], 'Великі плавні плями теплих кольорів.', [], [3, 2], RUG),
  item('rug_throw', 'Домоткана доріжка', 'living', 110, ETHNO, 'Світла, з тонкими візерунками й китицями.', [], [2, 1], RUG),
  item('cushions_stitch', 'Вишиті подушки', 'living', 95, ['#b3282d', '#2f3b4a', '#2f6f5e'], 'Білий льон і зірка хрестиком. На диван, крісло або ліжко.', []),
  item('cushions_tassel', 'Подушки з китицями', 'living', 80, ['#b5654d', '#8a8a5c', '#3b5a80'], 'Одна смугаста, одна стьобана. На диван, крісло або ліжко.', []),
  item('hang_pavuk', 'Солом’яний павук', 'living', 90, ['#d9b04a', '#c08f4e', '#ece2d0'], 'Кружляє під стелею й береже дім.', [], [1, 1], HANGING),
  item('console_ethno', 'Різьблена консоль', 'living', 320, OAKS, 'Дві шухляди з меандром і плетена полиця внизу. Зверху є місце для декору.', [], [2, 1]),
  item('basket_wicker', 'Плетені кошики', 'living', 60, ['#c99a5b', '#8a5a34', '#ece2d0'], 'Два кошики: для пледів, іграшок чи дров.', []),
  item('cushions_ethno', 'Подушки з орнаментом', 'living', 85, ETHNO, 'Ткані подушки на диван, крісло або ліжко.', []),
  item('plant_hang_ivy', 'Підвісний плющ', 'living', 70, CLAYS, 'Глиняне кашпо в макраме під стелею.', [], [1, 1], HANGING),
  item('plant_hang_white', 'Підвісна рослина в макраме', 'living', 65, ['#ece2d0'], 'Біле кашпо на плетених мотузках.', [], [1, 1], HANGING),
  item('trunk_iron', 'Скриня із залізом', 'bedroom', 240, ['#8a5a34', '#5c3a21', '#b98549'], 'Кована скриня для ковдр, листів і таємниць.', [
    act('open_trunk', 'Перебрати скарби', 4, { fun: 16, comfort: 6 }, 'idle'),
  ]),
  item('sideboard_carved', 'Різьблений буфет', 'living', 480, ['#e4d8c4', ...OAKS.slice(0, 4)], 'Широкі дверцята з ромбами й меандром. Зверху є місце для декору.', [], [2, 1]),
  item('fireplace_round', 'Кахляна пічка', 'living', 820, ['#b3282d', '#2f6f5e', '#ece2d0', '#3b5a80', '#b5532f'], 'Кругла, в глазурованих кахлях, зі скляними дверцятами. Займає одну клітинку.', [
    act('warm_up', 'Погрітися', 6, { comfort: 46, fun: 16, energy: 10 }, 'sit'),
  ]),
  item('kitchen_corner', 'Кутова тумба', 'kitchen', 520, OAKS, 'З’єднує два ряди шафок. Готувати стають просто в куток.', [
    act('brew_coffee', 'Зварити каву', 4, { energy: 28, hunger: 10, comfort: 10 }, 'cook'),
  ], [2, 2], IN_CORNER),
  item('kitchen_sink_corner', 'Кутова тумба з мийкою', 'kitchen', 580, OAKS, 'Біла чаша в самому куточку й латунний кран.', [
    act('wash_hands_kitchen', 'Помити руки', 3.5, { hygiene: 28, comfort: 10 }, 'wash'),
  ], [2, 2], IN_CORNER),
  item('counter_corner', 'Кут для тумб', 'kitchen', 200, OAKS, 'Займає одну клітинку в кутку й з’єднує дві звичайні тумби.', []),
  item('cab_corner', 'Кутова верхня шафка', 'kitchen', 210, OAKS, 'Висить у кутку на двох стінах одразу.', [], [1, 1], ON_WALL),
  item('cab_corner_glass', 'Діагональна шафка зі склом', 'kitchen', 280, OAKS, 'Для кутка: миски видно крізь скло.', [], [1, 1], ON_WALL),
  item('cab_end', 'Кінцева поличка', 'kitchen', 90, OAKS, 'Заокруглені полички, якими закінчується ряд шафок.', [], [1, 1], ON_WALL),
  item('cab_arch', 'Верхня шафка з арками', 'kitchen', 190, ['#f1ece2', '#8f9a86', '#7d94a8', '#b98549', '#5c3a21'], 'Світлі дверцята з арками.', [], [1, 1], ON_WALL),
  item('cab_doors', 'Верхня шафка', 'kitchen', 140, OAKS, 'Висить над стільницею. Дві дверцята.', [], [1, 1], ON_WALL),
  item('cab_open', 'Верхня шафка з полицями', 'kitchen', 170, OAKS, 'Глиняні горщики й миски завжди під рукою.', [], [1, 1], ON_WALL),
  item('cab_jugs', 'Полиці з глечиками', 'kitchen', 190, OAKS, 'Дві полиці й ціла колекція глечиків.', [], [1, 1], ON_WALL),
  item('cab_glass', 'Верхня шафка зі склом', 'kitchen', 220, OAKS, 'Гарний посуд видно крізь скло.', [], [1, 1], ON_WALL),
  item('sconce_brass', 'Латунне бра', 'living', 110, ['#c9a14e', '#1f2937', '#cbd5e1'], 'Скляний плафон на тонкій ніжці. Вішається на стіну.', [], [1, 1], ON_WALL),
  item('wall_kilim', 'Тканий килим на стіну', 'living', 260, ETHNO, 'Великий ромб і довгі китиці.', [], [1, 1], ON_WALL),
  item('wall_kilim_small', 'Маленьке ткане панно', 'living', 120, ETHNO, 'Невеликий візерунок на дерев’яній паличці.', [], [1, 1], ON_WALL),
  item('wall_kilim_tri', 'Панно з трикутниками', 'living', 150, ETHNO, 'Трикутники тепла й землі.', [], [1, 1], ON_WALL),
  item('wall_mirror_sun', 'Дзеркало-сонце', 'living', 180, ['#d3ab66', '#8a5a34', '#ece2d0'], 'Солом’яні промені довкола круглого дзеркала.', [], [1, 1], ON_WALL),
  item('wall_mirror_arch', 'Дзеркало в різьбленій рамі', 'bedroom', 240, OAKS, 'Аркою вгорі, з різьбленими намистинами.', [], [1, 1], ON_WALL),
  item('wall_clock_clay', 'Настінний годинник', 'living', 90, OAKS, 'Теракотовий циферблат у дубовій рамі.', [], [1, 1], ON_WALL),
  item('wall_clock_folk', 'Годинник у різьбленій рамі', 'living', 130, OAKS, 'Римські цифри й дванадцять різьблених пелюсток.', [], [1, 1], ON_WALL),
  item('wall_cutouts', 'Витинанки в рамах', 'living', 120, ['#a4563a', '#7f2f39', '#2f3b4a', '#2f6f5e'], 'Дерево життя, вирізане з паперу. Дві рами.', [], [1, 1], ON_WALL),
  item('wall_prints', 'Три картинки: сонце, дерево, птах', 'living', 110, OAKS, 'Для дитячої або над комодом.', [], [1, 1], ON_WALL),
  item('wall_landscape', 'Пейзаж у золотій рамі', 'living', 280, ['#b08d4a', '#5c3a21', '#cbd5e1'], 'Хатина біля річки, як у бабусиному селі.', [], [1, 1], ON_WALL),
  item('wall_rushnyk', 'Вишиті рушники', 'living', 160, ['#b5532f', '#b3282d', '#2f3b4a'], 'Два рушники з деревом життя й китицями.', [], [1, 1], ON_WALL),
  item('wall_plates', 'Розписні тарілки', 'kitchen', 130, ['#b5532f'], 'Чотири тарілки, кожна зі своїм візерунком.', [], [1, 1], ON_WALL),
  item('wall_wreath', 'Вінок із сухоцвіту', 'living', 70, ['#b5532f', '#d9a78f', '#7a83c9'], 'Колоски й сухі квіти.', [], [1, 1], ON_WALL),
  item('wall_wreath_small', 'Маленький вінок', 'living', 45, ['#8a5a34', '#b5532f'], 'Скромний, із самих колосків.', [], [1, 1], ON_WALL),
  item('wall_wheat', 'Пучок пшениці на стіну', 'living', 35, ['#b5532f', '#8a5a34', '#2f6f5e'], 'Перев’язаний стрічкою, на щастя в домі.', [], [1, 1], ON_WALL),
  item('shelf_wall_vases', 'Поличка з вазами', 'living', 150, OAKS, 'Чотири глиняні вази й суха гілка.', [], [1, 1], ON_WALL),
  item('shelf_wall_candles', 'Поличка зі свічниками', 'living', 130, OAKS, 'Свічники, чашка й глиняна пташка.', [], [1, 1], ON_WALL),
  item('shelf_wall_books', 'Поличка з книжками', 'living', 140, OAKS, 'Книжки, ваза й кілька дрібничок.', [], [1, 1], ON_WALL),
  // Its interactions are those of the other TVs (data/catalog.ts)
  item('tv_wall', 'Настінний телевізор', 'living', 840, ['#1f2937', '#b98549', '#f1f5f9', '#c9a14e', '#5c3a21'], 'Тонкий екран у рамці. Вішається на стіну: над каміном, над столиком чи просто навпроти дивана.', [], [2, 1], ON_WALL),
  item('curtain_linen', 'Лляні штори', 'living', 95, LINEN, 'Вішаються на вікно або просто на стіну.', [], [1, 1], ON_WALL),
  item('decor_jug_tall', 'Розписаний глек', 'kitchen', 45, CLAYS, 'Високий, із орнаментом на боках.', []),
  item('decor_jug_small', 'Глиняний глечик', 'kitchen', 22, CLAYS, 'Для молока або просто для краси.', []),
  item('decor_pot_wide', 'Глиняний горщик', 'kitchen', 38, CLAYS, 'Широкий, із ручкою та візерунком.', []),
  item('decor_bowl_clay', 'Глиняна миска', 'kitchen', 26, CLAYS, 'Глибока, з візерунком по краю.', []),
  item('decor_bowls', 'Стосик мисок', 'kitchen', 34, CLAYS, 'Три миски, одна в одній.', []),
  item('decor_boards', 'Дощечки для нарізання', 'kitchen', 28, OAKS, 'Дві дубові дощечки на підставці.', []),
  item('decor_spoons', 'Горщик із ложками', 'kitchen', 36, CLAYS, 'Дерев’яні ложки й кілька колосків.', []),
  item('decor_pot_lid', 'Горщик із кришкою', 'kitchen', 32, CLAYS, 'Для борошна або печива.', []),
  item('decor_pot_white', 'Білий горщик із кришкою', 'kitchen', 34, CLAYS, 'Білий, із тонким візерунком.', []),
  item('decor_cup', 'Чашка з візерунком', 'kitchen', 12, CLAYS, 'Улюблена чашка.', [
    act('sip_tea', 'Випити чаю', 3, { comfort: 12, hunger: 4, energy: 4 }, 'eat'),
  ]),
  item('decor_mugs', 'Три кухлики', 'kitchen', 30, ['#3f7f97'], 'Синій, жовтий і теракотовий.', [
    act('sip_tea', 'Випити чаю', 3, { comfort: 12, hunger: 4, energy: 4 }, 'eat'),
  ]),
  item('decor_fruit_basket', 'Кошик із фруктами', 'kitchen', 42, ['#c99a5b', '#8a5a34', '#ece2d0'], 'Груші, яблука й апельсини в плетеному кошику.', [
    act('snack_fruit', 'З’їсти фрукт', 3, { hunger: 14, fun: 4 }, 'eat'),
  ]),
  item('decor_blender', 'Блендер', 'kitchen', 75, ['#cbd5e1', '#1f2937', '#b3603c'], 'Ягідний смузі за хвилину.', [
    act('make_smoothie', 'Смузі', 3, { hunger: 12, energy: 8, fun: 4 }, 'cook'),
  ]),
  item('decor_kettle', 'Електрочайник', 'kitchen', 60, ['#f4f1ea', '#1f2937', '#d9a78f'], 'Білий, із дерев’яною ручкою.', [
    act('sip_tea', 'Випити чаю', 3, { comfort: 12, hunger: 4, energy: 4 }, 'eat'),
  ]),
  item('decor_espresso', 'Еспресо-машина', 'kitchen', 240, ['#cbd5e1', '#1f2937', '#b3603c'], 'Справжня кава на вашій стільниці.', [
    act('espresso', 'Еспресо', 3, { energy: 14, fun: 4 }, 'cook'),
  ]),
  item('decor_toaster', 'Тостер', 'kitchen', 55, ['#f4f1ea', '#cbd5e1', '#b3603c', '#7fb7a6'], 'Два хрусткі тости щоранку.', [
    act('make_toast', 'Хрусткий тост', 3, { hunger: 14, comfort: 3 }, 'cook'),
  ]),
  item('decor_microwave', 'Мікрохвильовка', 'kitchen', 130, ['#f4f1ea', '#1f2937', '#cbd5e1'], 'Компактна, стає на будь-яку стільницю.', [
    act('heat_snack', 'Розігріти перекус', 3, { hunger: 22 }, 'cook'),
  ]),
  item('decor_laptop', 'Ноутбук', 'skills', 420, ['#cbd5e1', '#475569', '#d9a78f'], 'Ігри, новини, код і листи — на будь-якому столі.', [
    act('laptop_browse', 'Подивитися новини', 4, { fun: 20, social: 4 }, 'type', { skillGain: { skill: 'logic', xp: 6 } }),
  ], [1, 1], { isComputer: true }),
  item('decor_computer', 'Комп’ютер на стіл', 'skills', 540, ['#cbd5e1', '#1f2937', '#c9a14e'], 'Монітор, клавіатура й миша. Постав на порожній стіл і присунь стілець.', [], [1, 1], { isComputer: true }),
  item('decor_wheat', 'Глечик із колосками', 'living', 40, CLAYS, 'Пшениця й польові квіти.', [
    act('smell_flowers', 'Понюхати', 2, { comfort: 10, fun: 8 }, 'idle'),
  ]),
  item('decor_geranium', 'Рожева герань', 'living', 34, CLAYS, 'Цвіте все літо.', [
    act('smell_flowers', 'Понюхати', 2, { comfort: 10, fun: 8 }, 'idle'),
  ]),
  item('decor_trailing', 'Витка рослина', 'living', 32, CLAYS, 'Пагони звисають через край горщика.', [
    act('admire_ivy', 'Помилуватися', 2, { comfort: 10, fun: 3 }, 'idle'),
  ]),
  item('decor_sansevieria', 'Сансевієрія', 'living', 36, CLAYS, 'Невибаглива: пробачить усе.', [
    act('admire_ivy', 'Помилуватися', 2, { comfort: 10, fun: 3 }, 'idle'),
  ]),
  item('decor_vases_clay', 'Дві глиняні вазочки', 'living', 38, CLAYS, 'Маленькі, різні й дружні.', []),
  item('decor_sheaf', 'Сніп пшениці', 'living', 30, ['#8a5a34', '#b5532f', '#ece2d0'], 'Перев’язаний мотузкою.', []),
  item('decor_candle_clay', 'Глиняні свічники', 'living', 46, CLAYS, 'Три свічки. Увечері горять.', [
    act('admire_candles', 'Помилуватися', 2, { comfort: 14, fun: 4 }, 'idle'),
  ]),
  item('decor_triitsia', 'Свічник-трійця', 'living', 58, CLAYS, 'Три свічки на одній ніжці. Увечері горять.', [
    act('admire_candles', 'Помилуватися', 2, { comfort: 14, fun: 4 }, 'idle'),
  ]),
  item('decor_easter', 'Великодній набір', 'living', 65, CLAYS, 'Паска, писанки, верба й свічка.', [
    act('admire_easter', 'Роздивитися писанки', 3, { fun: 12, comfort: 8 }, 'idle'),
  ]),
  item('decor_willow', 'Білі вази з вербою', 'living', 48, ['#ece2d0', '#d9a78f', '#8f9a86', '#b3603c'], 'Дві вазочки й пухнасті котики.', [
    act('admire_ivy', 'Помилуватися', 2, { comfort: 10, fun: 3 }, 'idle'),
  ]),
  item('memorial_urn', 'Пам’ятна урна', 'garden', 90, ['#cbd5e1', '#d4a94e', '#64748b'], 'Світла пам’ять про близьких попередніх поколінь.', [
    act('mourn_memorial', 'Вшанувати пам’ять', 6, { comfort: 8, social: 6 }, 'idle'),
    act('recall_memories', 'Згадати теплі миті', 5, { comfort: 14, fun: 4 }, 'idle'),
  ]),
];
