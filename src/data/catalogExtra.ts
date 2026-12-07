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

export const EXTRA_FURNITURE: FurnitureCatalogItem[] = [
  // ---- Living room ----
  item('side_table', 'Приставний столик', 'living', 60, ['#b8844c', '#f1f5f9', '#334155', '#5c3a21'], 'Круглий столик біля дивана для чашки чаю.', [admire('Покласти книжку')]),
  item('table_lamp', 'Настільна лампа', 'living', 45, ['#fde68a', '#f8fafc', '#fda4af', '#93c5fd'], 'Маленька лампа з абажуром на тумбочку чи столик.', [
    act('lamp_cozy', 'Увімкнути затишне світло', 2, { comfort: 12 }, 'idle'),
  ]),
  item('vase_flowers', 'Ваза з квітами', 'living', 35, ['#e2e8f0', '#5b8db8', '#b5654d', '#2f6f5e'], 'Свіжий букет у керамічній вазі.', [
    act('smell_flowers', 'Понюхати квіти', 2, { comfort: 10, fun: 8 }, 'idle'),
  ]),
  item('pouf_round', 'Пуф', 'living', 70, ['#d4a373', '#7c9a7e', '#94a3b8', '#e2b4b4'], 'М’який круглий пуф, щоб присісти або покласти ноги.', [
    act('sit_pouf', 'Присісти на пуф', 4, { comfort: 22, energy: 6 }, 'sit'),
  ]),
  item('armchair_classic', 'Крісло «Класика»', 'living', 240, ['#7f2f39', '#2f6f5e', '#94a3b8', '#d4a373'], 'Глибоке крісло з підлокітниками.', [
    act('sit_classic', 'Відпочити в кріслі', 5, { comfort: 32, energy: 10 }, 'sit'),
  ]),
  item('loveseat', 'Двомісний диванчик', 'living', 360, ['#5b8db8', '#d4a373', '#7c9a7e', '#64748b'], 'Компактний диванчик на двох.', [
    act('sit_loveseat', 'Посидіти на диванчику', 5, { comfort: 34, energy: 10 }, 'sit'),
  ], [2, 1]),
  item('wall_shelf_books', 'Стелаж із книжками', 'living', 150, ['#b8844c', '#f1f5f9', '#334155'], 'Невисокий стелаж із книжками та сувенірами.', [
    act('read_shelf', 'Почитати книжку (+Логіка)', 6, { fun: 14, comfort: 6 }, 'idle', { skillGain: { skill: 'logic', xp: 16 }, statKey: 'booksRead' }),
  ]),

  // ---- Kitchen & dining ----
  item('fruit_bowl', 'Ваза з фруктами', 'kitchen', 25, ['#f8fafc', '#b8844c', '#334155'], 'Яблука, апельсини й банани на столі.', [
    act('snack_fruit', 'Перекусити фруктом', 3, { hunger: 14, fun: 4 }, 'eat'),
  ]),
  item('bar_stool', 'Барний стілець', 'kitchen', 45, ['#334155', '#b8844c', '#f1f5f9', '#b5654d'], 'Високий стілець до кухонного острова.', [
    act('sit_stool', 'Присісти', 3, { comfort: 14, energy: 4 }, 'sit'),
  ]),
  item('dining_chair', 'Обідній стілець', 'kitchen', 55, ['#b8844c', '#5c3a21', '#f1f5f9', '#2f6f5e'], 'Дерев’яний стілець з м’яким сидінням.', [
    act('sit_chair', 'Посидіти', 3, { comfort: 16, energy: 4 }, 'sit'),
  ]),
  item('cafe_table', 'Круглий столик на двох', 'kitchen', 180, ['#f1f5f9', '#b8844c', '#334155'], 'Невеликий круглий стіл для кави вдвох.', [
    act('tea_break', 'Випити чаю за столиком', 4, { comfort: 14, fun: 8, hunger: 6 }, 'idle'),
  ]),
  item('kitchen_tall_cabinet', 'Шафа-пенал', 'kitchen', 220, ['#f1f5f9', '#b8844c', '#2f6f5e', '#334155'], 'Висока кухонна шафа для запасів.', [
    act('tidy_pantry', 'Розкласти продукти', 4, { comfort: 8, fun: 2 }, 'idle', { skillGain: { skill: 'cooking', xp: 8 } }),
  ]),
  item('microwave_cabinet', 'Тумба з мікрохвильовкою', 'kitchen', 260, ['#f1f5f9', '#334155', '#b8844c'], 'Шафка з вбудованою мікрохвильовою піччю.', [
    act('heat_snack', 'Розігріти перекус', 4, { hunger: 26 }, 'cook', { skillGain: { skill: 'cooking', xp: 6 } }),
  ]),
  item('dining_table_long', 'Довгий обідній стіл', 'kitchen', 420, ['#b8844c', '#5c3a21', '#f1f5f9'], 'Великий стіл для всієї родини та гостей.', [
    act('family_talk', 'Поспілкуватися за столом', 5, { social: 18, fun: 8 }, 'talk'),
  ], [2, 1]),

  // ---- Bedroom ----
  item('nightstand_simple', 'Проста тумбочка', 'bedroom', 70, ['#b8844c', '#f1f5f9', '#5c3a21', '#94a3b8'], 'Тумбочка з шухлядою біля ліжка.', [admire('Покласти телефон')]),
  item('dresser_chest', 'Комод із шухлядами', 'bedroom', 190, ['#b8844c', '#f1f5f9', '#5c3a21', '#5b8db8'], 'Містке місце для одягу.', [
    act('fold_clothes', 'Скласти одяг', 4, { comfort: 10 }, 'idle'),
  ]),
  item('mirror_floor', 'Дзеркало на підлозі', 'bedroom', 130, ['#d4a94e', '#f1f5f9', '#334155'], 'Високе дзеркало в рамі, щоб оцінити образ.', [
    act('mirror_pose', 'Покрутитися перед дзеркалом (+Харизма)', 4, { fun: 10 }, 'talk', { skillGain: { skill: 'charisma', xp: 18 } }),
  ]),
  item('bed_queen', 'Ліжко «Королівське»', 'bedroom', 760, ['#e2d4be', '#5b8db8', '#7f2f39', '#94a3b8'], 'Велике ліжко з м’яким узголів’ям.', [
    act('sleep_queen', 'Поспати', 12, { energy: 90, comfort: 30 }, 'sleep'),
  ], [2, 2]),

  // ---- Kids room ----
  item('teddy_bear', 'Плюшевий ведмедик', 'bedroom', 30, ['#b8844c', '#f1f5f9', '#fda4af'], 'Найкращий друг на ніч.', [
    act('hug_teddy', 'Обійняти ведмедика', 3, { comfort: 16, fun: 8 }, 'idle'),
  ]),
  item('toy_box', 'Скриня з іграшками', 'bedroom', 80, ['#5b8db8', '#fda4af', '#86efac', '#fde68a'], 'Яскрава скриня, повна іграшок.', [
    act('play_toys', 'Погратися іграшками', 5, { fun: 30 }, 'play'),
  ]),
  item('rocking_horse', 'Конячка-гойдалка', 'bedroom', 120, ['#f1f5f9', '#b8844c', '#fda4af'], 'Класична дерев’яна конячка.', [
    act('ride_horse', 'Покататися на конячці', 4, { fun: 34 }, 'play'),
  ]),
  item('kids_wardrobe', 'Дитяча шафа', 'bedroom', 170, ['#86efac', '#93c5fd', '#fda4af', '#f1f5f9'], 'Невисока шафа з кольоровими дверцятами.', [
    act('pick_outfit', 'Обрати одяг', 3, { comfort: 8, fun: 4 }, 'idle'),
  ]),

  // ---- Bath ----
  item('laundry_basket', 'Кошик для білизни', 'bath', 30, ['#e2d4be', '#94a3b8', '#f1f5f9'], 'Плетений кошик для речей на прання.', [admire('Скинути речі')]),
  item('towel_rack', 'Сушарка для рушників', 'bath', 60, ['#e2e8f0', '#d4a94e', '#334155'], 'Стійка з пухнастими рушниками.', [
    act('dry_towel', 'Витертися рушником', 2, { hygiene: 10, comfort: 6 }, 'wash'),
  ]),
  item('toilet_classic', 'Класичний унітаз', 'bath', 150, ['#f8fafc', '#e2e8f0', '#fef3c7'], 'Простий і надійний.', [
    act('use_toilet', 'Скористатися туалетом (+Туалет)', 3, { bladder: 88, comfort: 12, hygiene: -4 }, 'sit'),
  ]),
  item('double_sink', 'Подвійний умивальник', 'bath', 340, ['#f1f5f9', '#b8844c', '#334155'], 'Тумба з двома раковинами і великим дзеркалом.', [
    act('wash_hands_double', 'Помити руки й обличчя', 3, { hygiene: 30, comfort: 6 }, 'wash'),
  ], [2, 1]),

  // ---- Office & hobby ----
  item('globe_stand', 'Глобус', 'skills', 90, ['#5b8db8', '#b8844c', '#2f6f5e'], 'Старовинний глобус на підставці.', [
    act('study_globe', 'Вивчати карту світу (+Логіка)', 4, { fun: 12 }, 'idle', { skillGain: { skill: 'logic', xp: 14 } }),
  ]),
  item('desk_simple', 'Письмовий стіл', 'skills', 150, ['#b8844c', '#f1f5f9', '#334155', '#5c3a21'], 'Стіл зі стільцем для навчання та записів.', [
    act('write_notes', 'Писати нотатки (+Логіка)', 6, { fun: 10 }, 'type', { skillGain: { skill: 'logic', xp: 22 }, statKey: 'booksRead' }),
  ]),
  item('dumbbell_rack', 'Стійка з гантелями', 'skills', 160, ['#334155', '#b5654d', '#5b8db8'], 'Гантелі різної ваги для домашніх тренувань.', [
    act('lift_weights', 'Потренуватися з гантелями (+Фітнес)', 6, { energy: -12, fun: 12, hygiene: -8 }, 'workout', {
      skillGain: { skill: 'fitness', xp: 40 },
      statKey: 'workoutsDone',
    }),
  ]),
  item('drum_kit', 'Ударна установка', 'skills', 480, ['#b5654d', '#334155', '#5b8db8'], 'Гучні барабани для справжніх рок-зірок.', [
    act('play_drums', 'Пограти на барабанах (+Музика)', 6, { fun: 30 }, 'play', { skillGain: { skill: 'music', xp: 34 } }),
  ]),

  // ---- Outdoor ----
  item('garden_gnome', 'Садовий гном', 'garden', 25, ['#b5654d', '#5b8db8', '#2f6f5e'], 'Веселий гном охороняє клумби.', [admire('Привітатися з гномом')]),
  item('garden_hedge', 'Живопліт', 'garden', 40, ['#2f6f5e', '#3f7d4e', '#5f8f3a'], 'Акуратно підстрижений кущ.', [
    act('trim_hedge', 'Підстригти кущ (+Садівництво)', 4, { fun: 8 }, 'garden', { skillGain: { skill: 'gardening', xp: 14 }, statKey: 'plantsTended' }),
  ], [1, 1], { isYardStructure: true }),
  item('birdhouse', 'Шпаківня', 'garden', 45, ['#b8844c', '#5b8db8', '#b5654d'], 'Будиночок для птахів на стовпчику.', [
    act('watch_birds', 'Спостерігати за птахами', 4, { comfort: 12, fun: 10 }, 'idle'),
  ]),
  item('flower_bed', 'Клумба з квітами', 'garden', 55, ['#fda4af', '#fde68a', '#c4b5fd', '#f8fafc'], 'Невелика клумба з яскравими квітами.', [
    act('tend_flowers', 'Доглянути квіти (+Садівництво)', 4, { fun: 12, comfort: 8 }, 'garden', {
      skillGain: { skill: 'gardening', xp: 18 },
      statKey: 'plantsTended',
    }),
  ]),
  item('garden_swing', 'Садова гойдалка', 'garden', 320, ['#b8844c', '#f1f5f9', '#2f6f5e'], 'Гойдалка-лавка під навісом.', [
    act('swing_relax', 'Погойдатися', 5, { comfort: 26, fun: 18 }, 'sit'),
  ], [2, 1]),
  item('picnic_table', 'Стіл для пікніка', 'garden', 260, ['#b8844c', '#5c3a21', '#94a3b8'], 'Дерев’яний стіл із лавками для обідів надворі.', [
    act('picnic_chat', 'Посидіти на свіжому повітрі', 5, { comfort: 16, social: 10, fun: 8 }, 'sit'),
  ], [2, 1]),
];
