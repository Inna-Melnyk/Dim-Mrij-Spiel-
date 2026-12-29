import { createTown } from '../engine/town';
import {
  AchievementDef,
  FriendProfile,
  GameEvent,
  GameScenario,
  GameState,
  HouseLayout,
  PlacedFurniture,
  SimCharacter,
  SimSkills,
  WallSegment,
} from '../types/game';
import { LOT, LOT_GATE_CELL } from '../engine/lot';

export function createEmptySkills(overrides?: Partial<Record<keyof SimSkills, number>>): SimSkills {
  return {
    cooking: { level: overrides?.cooking ?? 1, xp: 15 },
    creativity: { level: overrides?.creativity ?? 1, xp: 10 },
    fitness: { level: overrides?.fitness ?? 1, xp: 10 },
    logic: { level: overrides?.logic ?? 1, xp: 15 },
    charisma: { level: overrides?.charisma ?? 1, xp: 20 },
    gardening: { level: overrides?.gardening ?? 1, xp: 10 },
    programming: { level: overrides?.programming ?? 1, xp: 10 },
    music: { level: overrides?.music ?? 1, xp: 10 },
    handiness: { level: overrides?.handiness ?? 1, xp: 5 },
    writing: { level: overrides?.writing ?? 1, xp: 5 },
    parenting: { level: overrides?.parenting ?? 1, xp: 5 },
  };
}

function buildStandardWalls(): WallSegment[] {
  const walls: WallSegment[] = [];
  const add = (x: number, z: number, orientation: 'h' | 'v', opening?: 'window' | 'door') => {
    walls.push({ id: `${orientation}_${x}_${z}`, x, z, orientation, ...(opening ? { opening } : {}) });
  };

  // Outer north wall z=1, x=1..9 with sunlit multi-pane windows
  for (let x = 1; x <= 9; x++) {
    add(x, 1, 'h', x === 3 || x === 7 ? 'window' : undefined);
  }
  // Outer south wall z=9, x=1..9 (wooden front door at x=4, open entry passage at x=5? Wait: put single front door at x=4 and solid wall at x=5 so doorway matches screenshot!)
  for (let x = 1; x <= 9; x++) {
    if (x === 4) {
      add(x, 9, 'h', 'door');
    } else {
      add(x, 9, 'h');
    }
  }
  // Outer west wall x=1, z=1..8 with sunlit windows
  for (let z = 1; z <= 8; z++) {
    add(1, z, 'v', z === 2 || z === 6 ? 'window' : undefined);
  }
  // Outer east wall x=10, z=1..8 with window
  for (let z = 1; z <= 8; z++) {
    add(10, z, 'v', z === 6 ? 'window' : undefined);
  }

  // Interior horizontal divider at z=4 (bedroom/bath north vs living/kitchen south)
  // Interior wooden doors at x=4 (bedroom) and x=7 (bathroom) — unobstructed on both sides!
  for (let x = 1; x <= 9; x++) {
    add(x, 4, 'h', x === 4 || x === 7 ? 'door' : undefined);
  }
  // Interior vertical divider between bedroom and bath at x=6, z=1..3
  for (let z = 1; z <= 3; z++) add(6, z, 'v');

  return walls;
}

function buildStarterFloors(): Record<string, string> {
  const tiles: Record<string, string> = {};
  for (let x = 1; x <= 9; x++) {
    for (let z = 1; z <= 8; z++) {
      if (z <= 3 && x <= 5) {
        tiles[`${x},${z}`] = 'carpet_sage:#2f7d4f'; // Lush emerald bedroom carpet (inspired by reference)
      } else if (z <= 3 && x >= 6) {
        tiles[`${x},${z}`] = 'marble:#dce2e8'; // Bright bathroom ceramic tile
      } else if (z >= 4 && x <= 5) {
        tiles[`${x},${z}`] = 'carpet_sand:#cfd6dc'; // Clean light living room floor
      } else if (z <= 5 && x >= 6) {
        tiles[`${x},${z}`] = 'marble:#f4f6f8'; // Crisp white kitchen tile
      } else {
        tiles[`${x},${z}`] = 'oak'; // Warm dining/study wood floor
      }
    }
  }
  return tiles;
}

/** Current yard layout version; bump when the default lot structures change. */
export const LOT_LAYOUT_VERSION = 1;

/**
 * Default yard: a wooden fence around the whole lot with a gate at the walkway,
 * a mailbox and a large trash container by the road, ornamental trees and lamps.
 */
export function buildLotYard(prefix: string): PlacedFurniture[] {
  const items: PlacedFurniture[] = [];
  const add = (catalogId: string, gridX: number, gridZ: number, rotation: 0 | 1 | 2 | 3, color: string) => {
    items.push({ instanceId: `${prefix}_${catalogId}_${gridX}_${gridZ}`, catalogId, gridX, gridZ, rotation, color });
  };
  const fence = '#b79772';
  const { minX, minZ, maxX, maxZ } = LOT;
  const gate = LOT_GATE_CELL;
  for (let x = minX + 1; x < maxX - 1; x++) {
    add('fence_wood', x, minZ, 0, fence);
    if (x === gate.x) add('fence_gate', x, maxZ - 1, 2, '#8e6c4b');
    else add('fence_wood', x, maxZ - 1, 2, fence);
  }
  for (let z = minZ + 1; z < maxZ - 1; z++) {
    add('fence_wood', minX, z, 1, fence);
    add('fence_wood', maxX - 1, z, 3, fence);
  }
  add('fence_corner', minX, minZ, 0, fence);
  add('fence_corner', minX, maxZ - 1, 1, fence);
  add('fence_corner', maxX - 1, maxZ - 1, 2, fence);
  add('fence_corner', maxX - 1, minZ, 3, fence);
  // By the road, next to the gate
  add('mailbox', gate.x + 1, maxZ - 2, 0, '#2563eb');
  add('trash_container', gate.x + 3, maxZ - 2, 0, '#3f6f4a');
  // Ornamental trees and walkway lamps (previously fixed scenery)
  add('garden_tree', -1, 4, 0, '#d98f22');
  add('garden_tree', -1, 8, 0, '#e2a32b');
  add('garden_tree', 12, 4, 0, '#d1841d');
  add('garden_lamp', gate.x - 1, 12, 0, '#1f2937');
  add('garden_lamp', gate.x + 1, 12, 0, '#1f2937');
  return items;
}

export const STARTER_HOUSE: HouseLayout = {
  name: 'Сонячна Оселя',
  gridSize: 12,
  floorTiles: buildStarterFloors(),
  wallStyleId: 'stripes_elegant',
  walls: buildStandardWalls(),
  furniture: [
    // Bedroom (x: 1..5, z: 1..3)
    { instanceId: 'f_bed_1', catalogId: 'bed_double', gridX: 1, gridZ: 1, rotation: 0, color: '#4f7cac' },
    { instanceId: 'f_wardrobe_1', catalogId: 'wardrobe_oak', gridX: 4, gridZ: 1, rotation: 0, color: '#b08458' },
    { instanceId: 'f_lamp_1', catalogId: 'floor_lamp', gridX: 3, gridZ: 1, rotation: 0, color: '#f5d08a' },
    // Bathroom (x: 6..9, z: 1..3)
    { instanceId: 'f_bath_1', catalogId: 'bathtub_spa', gridX: 8, gridZ: 1, rotation: 0, color: '#f8fafc' },
    { instanceId: 'f_sink_1', catalogId: 'vanity_sink', gridX: 6, gridZ: 1, rotation: 0, color: '#f1f5f9' },
    { instanceId: 'f_toilet_1', catalogId: 'toilet_modern', gridX: 6, gridZ: 3, rotation: 1, color: '#f8fafc' },
    // Living Room (x: 1..5, z: 4..8)
    { instanceId: 'f_sofa_1', catalogId: 'sofa_modern', gridX: 2, gridZ: 6, rotation: 2, color: '#3b7a6c' },
    { instanceId: 'f_table_1', catalogId: 'coffee_table', gridX: 2, gridZ: 5, rotation: 0, color: '#b08458' },
    { instanceId: 'f_tv_1', catalogId: 'tv_console', gridX: 2, gridZ: 4, rotation: 0, color: '#8c6239' },
    { instanceId: 'f_books_1', catalogId: 'bookshelf_tall', gridX: 1, gridZ: 4, rotation: 0, color: '#7c5335' },
    { instanceId: 'f_easel_1', catalogId: 'easel_art', gridX: 1, gridZ: 8, rotation: 1, color: '#b08458' },
    { instanceId: 'f_plant_1', catalogId: 'plant_monstera', gridX: 5, gridZ: 4, rotation: 0, color: '#c47b5c' },
    // Kitchen & Dining (x: 6..9, z: 4..8)
    { instanceId: 'f_fridge_1', catalogId: 'fridge_smart', gridX: 9, gridZ: 4, rotation: 0, color: '#cbd5e1' },
    { instanceId: 'f_stove_1', catalogId: 'kitchen_stove', gridX: 8, gridZ: 4, rotation: 0, color: '#e2e8f0' },
    { instanceId: 'f_counter_1', catalogId: 'kitchen_counter', gridX: 7, gridZ: 5, rotation: 0, color: '#e7e5e4' },
    { instanceId: 'f_dining_1', catalogId: 'dining_table', gridX: 7, gridZ: 7, rotation: 0, color: '#a67b51' },
    // Desk & Garden
    { instanceId: 'f_desk_1', catalogId: 'desk_computer', gridX: 6, gridZ: 8, rotation: 2, color: '#475569' },
    { instanceId: 'f_garden_1', catalogId: 'garden_planter', gridX: 6, gridZ: 10, rotation: 0, color: '#8c6239' },
    { instanceId: 'f_plant_2', catalogId: 'plant_monstera', gridX: 2, gridZ: 9, rotation: 0, color: '#3b7a6c' },
    ...buildLotYard('lot'),
  ],
  lotVersion: LOT_LAYOUT_VERSION,
};

export const STARTER_SIMS: SimCharacter[] = [
  {
    id: 'sim_alina',
    name: 'Аліна Коваленко',
    aspiration: 'Архітектор мрії',
    traits: ['creative', 'friendly', 'foodie'],
    appearance: {
      gender: 'female',
      ageGroup: 'young_adult',
      bodyBuild: 'slim',
      faceShape: 'heart',
      eyeColor: '#2f6f4e',
      eyebrowStyle: 'arched',
      lipColor: '#c97a72',
      facialHair: 'none',
      skinTone: '#f6cfb5',
      hairStyle: 'wavy',
      hairColor: '#7c4d2b',
      topColor: '#10b981',
      bottomColor: '#1e293b',
      shoeColor: '#f8fafc',
      outfitStyle: 'casual',
      accessory: 'none',
    },
    needs: { energy: 86, hunger: 78, bladder: 88, fun: 82, social: 74, hygiene: 90, comfort: 84 },
    skills: createEmptySkills({ creativity: 2, cooking: 2 }),
    x: 4.2,
    z: 6.4,
    rotationY: 0.4,
    targetX: 4.2,
    targetZ: 6.4,
    currentAction: null,
    careerId: 'designer',
    careerLevel: 2,
    careerTitle: 'Дизайнер інтер’єрів',
    careerPerformance: 40,
    // The first day is for settling in
    careerDayOffDay: 1,
    moodlets: [],
    memories: [
      { id: 'mem_init_1', day: 1, text: 'Переїзд до нової Сонячної Оселі', emotion: 'excited' },
    ],
    ageDays: 2,
    bornOnDay: 1,
  },
  {
    id: 'sim_taras',
    name: 'Тарас Мельник',
    aspiration: 'Майстер ботаніки',
    traits: ['gardener', 'active', 'genius'],
    appearance: {
      gender: 'male',
      ageGroup: 'young_adult',
      bodyBuild: 'athletic',
      faceShape: 'angular',
      eyeColor: '#4f7cac',
      eyebrowStyle: 'thick',
      lipColor: '#b4645e',
      facialHair: 'stubble',
      skinTone: '#e8b490',
      hairStyle: 'short',
      hairColor: '#231f20',
      topColor: '#2563eb',
      bottomColor: '#475569',
      shoeColor: '#1e293b',
      outfitStyle: 'cozy',
      accessory: 'glasses',
    },
    needs: { energy: 80, hunger: 72, bladder: 82, fun: 76, social: 80, hygiene: 85, comfort: 78 },
    skills: createEmptySkills({ gardening: 2, logic: 2, fitness: 2, programming: 2 }),
    x: 6.5,
    z: 6.1,
    rotationY: -0.6,
    targetX: 6.5,
    targetZ: 6.1,
    currentAction: null,
    careerId: 'scientist',
    careerLevel: 2,
    careerTitle: 'Ландшафтний інженер',
    careerPerformance: 35,
    // The first day is for settling in
    careerDayOffDay: 1,
    moodlets: [],
    memories: [
      { id: 'mem_init_2', day: 1, text: 'Початок нового життя разом із Аліною', emotion: 'happy' },
    ],
    ageDays: 3,
    bornOnDay: 1,
  },
];

function createFriendHouse(
  name: string,
  wallStyleId: string,
  mainFloor: string,
  accentFloor: string,
  sofaColor: string,
  bedColor: string,
  extraItems: HouseLayout['furniture']
): HouseLayout {
  const floorTiles: Record<string, string> = {};
  for (let x = 1; x <= 9; x++) {
    for (let z = 1; z <= 8; z++) {
      floorTiles[`${x},${z}`] = z <= 3 ? accentFloor : mainFloor;
    }
  }
  for (let x = 2; x <= 8; x++) {
    for (let z = 9; z <= 10; z++) floorTiles[`${x},${z}`] = 'patio_stone';
  }
  return {
    name,
    gridSize: 12,
    floorTiles,
    wallStyleId,
    walls: buildStandardWalls(),
    furniture: [
      { instanceId: `${name}_bed`, catalogId: 'bed_double', gridX: 1, gridZ: 1, rotation: 0, color: bedColor },
      { instanceId: `${name}_bath`, catalogId: 'bathtub_spa', gridX: 8, gridZ: 1, rotation: 0, color: '#f8fafc' },
      { instanceId: `${name}_sofa`, catalogId: 'sofa_modern', gridX: 2, gridZ: 6, rotation: 2, color: sofaColor },
      { instanceId: `${name}_tv`, catalogId: 'tv_console', gridX: 2, gridZ: 4, rotation: 0, color: '#334155' },
      { instanceId: `${name}_stove`, catalogId: 'kitchen_stove', gridX: 8, gridZ: 4, rotation: 0, color: '#e2e8f0' },
      { instanceId: `${name}_fridge`, catalogId: 'fridge_smart', gridX: 9, gridZ: 4, rotation: 0, color: '#cbd5e1' },
      { instanceId: `${name}_dining`, catalogId: 'dining_table', gridX: 7, gridZ: 7, rotation: 0, color: '#a67b51' },
      ...extraItems,
      ...buildLotYard(`${name}_lot`),
    ],
    lotVersion: LOT_LAYOUT_VERSION,
  };
}

export const INITIAL_FRIENDS: FriendProfile[] = [
  {
    id: 'friend_olena',
    name: 'Олена Савченко',
    tagline: 'Обожнює мистецтво та скандинавський мінімалізм',
    friendship: 55,
    giftsSent: 0,
    appearance: {
      skinTone: '#fde2d0',
      hairStyle: 'bob',
      hairColor: '#e3c37b',
      topColor: '#e11d48',
      bottomColor: '#1e293b',
      shoeColor: '#f8fafc',
      outfitStyle: 'formal',
      accessory: 'none',
    },
    house: createFriendHouse('Ательє Олени', 'sage', 'marble', 'carpet_sage', '#c26d53', '#7c65a8', [
      { instanceId: 'olena_easel', catalogId: 'easel_art', gridX: 4, gridZ: 5, rotation: 1, color: '#b08458' },
      { instanceId: 'olena_piano', catalogId: 'piano_grand', gridX: 4, gridZ: 7, rotation: 0, color: '#f8fafc' },
      { instanceId: 'olena_plant', catalogId: 'plant_monstera', gridX: 1, gridZ: 7, rotation: 0, color: '#f8fafc' },
    ]),
  },
  {
    id: 'friend_maksym',
    name: 'Максим Бондар',
    tagline: 'Фітнес-тренер і майстер барбекю на вихідних',
    friendship: 42,
    giftsSent: 0,
    appearance: {
      skinTone: '#d3956b',
      hairStyle: 'mohawk',
      hairColor: '#231f20',
      topColor: '#d97706',
      bottomColor: '#1e293b',
      shoeColor: '#ef4444',
      outfitStyle: 'sporty',
      accessory: 'hat',
    },
    house: createFriendHouse('Лофт Максима', 'terracotta_brick', 'oak', 'carpet_sand', '#475569', '#3b7a6c', [
      { instanceId: 'max_tread', catalogId: 'treadmill_pro', gridX: 1, gridZ: 5, rotation: 0, color: '#b91c1c' },
      { instanceId: 'max_bbq', catalogId: 'bbq_grill', gridX: 7, gridZ: 9, rotation: 0, color: '#1e293b' },
      { instanceId: 'max_desk', catalogId: 'desk_computer', gridX: 4, gridZ: 1, rotation: 0, color: '#1e293b' },
    ]),
  },
  {
    id: 'friend_sofiia',
    name: 'Софія Ткаченко',
    tagline: 'Ботанік і авторка кулінарного блогу',
    friendship: 68,
    giftsSent: 0,
    appearance: {
      skinTone: '#f6cfb5',
      hairStyle: 'curly',
      hairColor: '#9e3525',
      topColor: '#84cc16',
      bottomColor: '#475569',
      shoeColor: '#7c4d2b',
      outfitStyle: 'cozy',
      accessory: 'glasses',
    },
    house: createFriendHouse('Оранжерея Софії', 'cream', 'terracotta', 'carpet_sage', '#3b7a6c', '#c26d53', [
      { instanceId: 'sof_planter1', catalogId: 'garden_planter', gridX: 2, gridZ: 9, rotation: 0, color: '#8c6239' },
      { instanceId: 'sof_planter2', catalogId: 'garden_planter', gridX: 6, gridZ: 9, rotation: 0, color: '#8c6239' },
      { instanceId: 'sof_fountain', catalogId: 'garden_fountain', gridX: 7, gridZ: 12, rotation: 0, color: '#cbd5e1' },
      { instanceId: 'sof_plant', catalogId: 'plant_monstera', gridX: 5, gridZ: 4, rotation: 0, color: '#c47b5c' },
    ]),
  },
  {
    id: 'friend_dmytro',
    name: 'Дмитро Кравчук',
    tagline: 'Розробник і колекціонер книжок',
    friendship: 30,
    giftsSent: 0,
    appearance: {
      skinTone: '#e8b490',
      hairStyle: 'long',
      hairColor: '#4a3222',
      topColor: '#4f46e5',
      bottomColor: '#1e293b',
      shoeColor: '#475569',
      outfitStyle: 'casual',
      accessory: 'glasses',
    },
    house: createFriendHouse('Студія Дмитра', 'warm_gray', 'oak', 'marble', '#3b5998', '#4f7cac', [
      { instanceId: 'dmy_desk', catalogId: 'desk_computer', gridX: 4, gridZ: 1, rotation: 0, color: '#1e293b' },
      { instanceId: 'dmy_books1', catalogId: 'bookshelf_tall', gridX: 1, gridZ: 4, rotation: 0, color: '#334155' },
      { instanceId: 'dmy_books2', catalogId: 'bookshelf_tall', gridX: 1, gridZ: 5, rotation: 0, color: '#334155' },
    ]),
  },
];

export const GAME_EVENTS: GameEvent[] = [
  {
    id: 'event_design_week',
    title: 'Тиждень дизайну інтер’єрів',
    seasonLabel: 'Регулярна подія',
    daysLeft: 6,
    description: 'Оновіть свій будинок новими меблями та творчими роботами, щоб отримати ексклюзивний Кубок Майстра Оселі!',
    rewardMoney: 950,
    rewardItemId: 'golden_trophy',
    rewardItemLabel: 'Кубок Майстра Оселі',
    tasks: [
      { id: 't_buy', label: 'Придбати нові меблі (3 шт.)', target: 3, statType: 'furnitureBought' },
      { id: 't_paint', label: 'Намалювати картину на мольберті', target: 1, statType: 'paintingsCreated' },
    ],
  },
  {
    id: 'event_harvest_fest',
    title: 'Ярмарок домашнього врожаю',
    seasonLabel: 'Сезонний фестиваль',
    daysLeft: 9,
    description: 'Доглядайте за садом і готуйте домашні страви, щоб зібрати святкову премію містечка.',
    rewardMoney: 800,
    tasks: [
      { id: 't_garden', label: 'Попрацювати в саду або полити рослини (2 рази)', target: 2, statType: 'plantsTended' },
      { id: 't_cook', label: 'Приготувати домашні страви (2 рази)', target: 2, statType: 'mealsCooked' },
    ],
  },
  {
    id: 'event_social_stars',
    title: 'Вечірка під зорями',
    seasonLabel: 'Подія спільноти',
    daysLeft: 4,
    description: 'Зміцнюйте дружбу, спілкуйтесь онлайн та вдосконалюйте навички своїх персонажів.',
    rewardMoney: 750,
    tasks: [
      { id: 't_chat', label: 'Поспілкуватися з друзями (2 рази)', target: 2, statType: 'socialChats' },
      { id: 't_skill', label: 'Підвищити будь-яку навичку персонажа', target: 1, statType: 'skillsLeveled' },
    ],
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_buy',
    title: 'Перший декор',
    category: 'Будівництво',
    description: 'Придбайте свій перший предмет інтер’єру в режимі будівництва.',
    rewardMoney: 200,
    target: 1,
    metric: 'furnitureBought',
  },
  {
    id: 'ach_architect',
    title: 'Дизайнер оселі',
    category: 'Будівництво',
    description: 'Розмістіть щонайменше 22 предмети інтер’єру у своєму домі.',
    rewardMoney: 500,
    target: 22,
    metric: 'furnitureCount',
  },
  {
    id: 'ach_pack_collector',
    title: 'Оновлений стиль',
    category: 'Будівництво',
    description: 'Встановіть будь-який набір оновлення контенту.',
    rewardMoney: 300,
    target: 1,
    metric: 'packsInstalled',
  },
  {
    id: 'ach_home_chef',
    title: 'Домашній кулінар',
    category: 'Життя',
    description: 'Приготуйте 3 смачні домашні страви.',
    rewardMoney: 250,
    target: 3,
    metric: 'mealsCooked',
  },
  {
    id: 'ach_artist',
    title: 'Галерея на стіні',
    category: 'Навички',
    description: 'Створіть 2 картини на мольберті.',
    rewardMoney: 300,
    target: 2,
    metric: 'paintingsCreated',
  },
  {
    id: 'ach_fitness',
    title: 'Здоровий ритм',
    category: 'Життя',
    description: 'Завершіть 2 тренування на біговій доріжці.',
    rewardMoney: 250,
    target: 2,
    metric: 'workoutsDone',
  },
  {
    id: 'ach_gardener',
    title: 'Зелені долоні',
    category: 'Навички',
    description: 'Догляньте за рослинами або садом 3 рази.',
    rewardMoney: 280,
    target: 3,
    metric: 'plantsTended',
  },
  {
    id: 'ach_skill_5',
    title: 'Справжній профі',
    category: 'Навички',
    description: 'Розвиньте будь-яку навичку персонажа до 5 рівня.',
    rewardMoney: 600,
    target: 5,
    metric: 'maxSkillLevel',
  },
  {
    id: 'ach_skill_8',
    title: 'Майстер своєї справи',
    category: 'Навички',
    description: 'Досягніть 8 рівня будь-якої навички.',
    rewardMoney: 1200,
    target: 8,
    metric: 'maxSkillLevel',
  },
  {
    id: 'ach_social_visit',
    title: 'Добрий сусід',
    category: 'Соціум',
    description: 'Відвідайте будинок друга.',
    rewardMoney: 250,
    target: 1,
    metric: 'visitsMade',
  },
  {
    id: 'ach_party_host',
    title: 'Гостинний дім',
    category: 'Соціум',
    description: 'Влаштуйте домашню вечірку для друзів.',
    rewardMoney: 400,
    target: 1,
    metric: 'partiesHosted',
  },
  {
    id: 'ach_best_friend',
    title: 'Найкращі друзі',
    category: 'Соціум',
    description: 'Підніміть рівень дружби з другом до 80+.',
    rewardMoney: 450,
    target: 1,
    metric: 'friendsMaxed',
  },
  {
    id: 'ach_big_family',
    title: 'Велика родина',
    category: 'Життя',
    description: 'Створіть у редакторі 3-го мешканця для свого будинку.',
    rewardMoney: 350,
    target: 3,
    metric: 'householdSize',
  },
  {
    id: 'ach_wealthy',
    title: 'Впевнений бюджет',
    category: 'Життя',
    description: 'Заробіть загалом §1 500 творчістю, садом або проєктами.',
    rewardMoney: 500,
    target: 1500,
    metric: 'moneyEarned',
  },
  {
    id: 'ach_scenario_win',
    title: 'Режисер історій',
    category: 'Сценарії',
    description: 'Завершіть будь-який ігровий або власний сценарій.',
    rewardMoney: 800,
    target: 1,
    metric: 'scenariosCompleted',
  },
  {
    id: 'ach_days_5',
    title: 'Затишний тиждень',
    category: 'Життя',
    description: 'Проживіть 5 днів у своєму будинку.',
    rewardMoney: 350,
    target: 5,
    metric: 'daysPlayed',
  },
  {
    id: 'ach_gen_2',
    title: 'Продовження роду',
    category: 'Життя',
    description: 'Народіть спадкоємця та відкрийте 2-ге покоління в сімейному дереві.',
    rewardMoney: 500,
    target: 2,
    metric: 'maxGeneration',
  },
  {
    id: 'ach_gen_3',
    title: 'Славна династія',
    category: 'Життя',
    description: 'Виростіть 3-тє покоління у своєму родинному домі.',
    rewardMoney: 1500,
    target: 3,
    metric: 'maxGeneration',
  },
  {
    id: 'ach_school_project',
    title: 'Юний винахідник',
    category: 'Навички',
    description: 'Завершіть і захистіть шкільний проєкт у школі.',
    rewardMoney: 300,
    target: 1,
    metric: 'schoolProjectsCompleted',
  },
  {
    id: 'ach_honor_student',
    title: 'Відмінник школи',
    category: 'Навички',
    description: 'Досягніть оцінки «A» у молодшій або старшій школі.',
    rewardMoney: 400,
    target: 1,
    metric: 'honorStudents',
  },
  {
    id: 'ach_legacy_memory',
    title: 'Пам’ять поколінь',
    category: 'Життя',
    description: 'Проведіть сіма крізь увесь життєвий шлях і збережіть його в сімейному дереві.',
    rewardMoney: 600,
    target: 1,
    metric: 'eldersHonored',
  },
];

export const BUILTIN_SCENARIOS: GameScenario[] = [
  {
    id: 'scen_rags_to_riches',
    title: 'З нуля до успіху',
    description: 'Почніть із скромним бюджетом §600 та доведіть, що праця, творчість і логіка здатні привести до процвітання.',
    author: 'Дім Мрій',
    startingMoney: 600,
    dayLimit: 10,
    goals: [
      { id: 'g1', label: 'Накопичити §3 000', type: 'money', target: 3000 },
      { id: 'g2', label: 'Створити 3 картини', type: 'paintingsCreated', target: 3 },
    ],
    rules: { bonusIncome: true },
  },
  {
    id: 'scen_master_chef',
    title: 'Зірковий шеф-кухар',
    description: 'Підкоріть кулінарний олімп: готуйте щодня та вдосконалюйте смак страв за 7 днів.',
    author: 'Дім Мрій',
    startingMoney: 2200,
    dayLimit: 7,
    goals: [
      { id: 'g1', label: 'Досягти 4 рівня Кулінарії', type: 'skillLevel', skillKey: 'cooking', target: 4 },
      { id: 'g2', label: 'Приготувати 4 страви', type: 'mealsCooked', target: 4 },
    ],
    rules: { doubleXp: true },
  },
  {
    id: 'scen_dream_home',
    title: 'Архітектор мрії',
    description: 'Перетворіть оселю на дизайнерський шедевр і прийміть у гості найкращих друзів.',
    author: 'Дім Мрій',
    startingMoney: 4500,
    dayLimit: 0,
    goals: [
      { id: 'g1', label: 'Облаштувати 24 предмети інтер’єру', type: 'furnitureCount', target: 24 },
      { id: 'g2', label: 'Мати 2 друзів із дружбою 70+', type: 'friendshipCount', target: 2 },
    ],
    rules: {},
  },
  {
    id: 'scen_survival_sprint',
    title: 'Ритм мегаполісу',
    description: 'Потреби знижуються швидше, але й досвід зростає вдвічі! Встигніть прокачати навичку та заробити капітал.',
    author: 'Дім Мрій',
    startingMoney: 1200,
    dayLimit: 6,
    goals: [
      { id: 'g1', label: 'Накопичити §2 500', type: 'money', target: 2500 },
      { id: 'g2', label: 'Досягти 4 рівня Логіки', type: 'skillLevel', skillKey: 'logic', target: 4 },
    ],
    rules: { fastDecay: true, doubleXp: true },
  },
];

export function createInitialGameState(): GameState {
  return {
    version: 3,
    money: 4200,
    day: 1,
    timeOfDay: 10.5,
    weather: 'sunny',
    speed: 1,
    sims: STARTER_SIMS.map((s) => ({
      ...s,
      needs: { ...s.needs },
      skills: Object.fromEntries(Object.entries(s.skills).map(([k, v]) => [k, { ...v }])) as unknown as SimSkills,
      appearance: { ...s.appearance },
      traits: [...s.traits],
      moodlets: [...(s.moodlets ?? [])],
      memories: [...(s.memories ?? [])],
    })),
    selectedSimId: STARTER_SIMS[0].id,
    relationships: [
      {
        pairKey: 'sim_alina::sim_taras',
        simAId: 'sim_alina',
        simBId: 'sim_taras',
        friendship: 42,
        romance: 18,
        trust: 62,
        familyRole: 'none',
        lastInteractionLabel: 'Спільний переїзд до Сонячної Оселі',
        updatedAt: Date.now(),
      },
    ],
    house: {
      ...STARTER_HOUSE,
      wallColor: '#f1ece1',
      floorTiles: { ...STARTER_HOUSE.floorTiles },
      walls: STARTER_HOUSE.walls.map((w) => ({ ...w })),
      furniture: STARTER_HOUSE.furniture.map((f) => ({ ...f })),
    },
    installedPackIds: [],
    claimedEventIds: [],
    unlockedRewardItemIds: [],
    unlockedAchievementIds: [],
    friends: INITIAL_FRIENDS.map((fr) => ({
      ...fr,
      appearance: { ...fr.appearance },
      house: {
        ...fr.house,
        floorTiles: { ...fr.house.floorTiles },
        walls: fr.house.walls.map((w) => ({ ...w })),
        furniture: fr.house.furniture.map((f) => ({ ...f })),
      },
    })),
    visitingFriendId: null,
    invitedFriendId: null,
    customScenarios: [],
    activeScenarioId: null,
    activeScenarioStartDay: 1,
    completedScenarioIds: [],
    stats: {
      furnitureBought: 0,
      mealsCooked: 0,
      paintingsCreated: 0,
      workoutsDone: 0,
      socialChats: 0,
      plantsTended: 0,
      booksRead: 0,
      skillsLeveled: 0,
      moneyEarned: 0,
      partiesHosted: 0,
      visitsMade: 0,
      scenariosCompleted: 0,
    },
    agingEnabled: true,
    lifespan: 'normal',
    deceasedSims: [],
    town: createTown(STARTER_SIMS),
    lastSavedAt: Date.now(),
  };
}
