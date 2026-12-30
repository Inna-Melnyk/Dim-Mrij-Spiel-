import type { HouseLayout, PoolShape, SimNeeds } from '../types/game';
import { LAKE_ID } from '../engine/pool';
import { buildHome, type HomePlan } from './homes';

/** Places in town where the player is there together with the family */
export type VenueId = 'cafe' | 'park' | 'lake';

export interface VenueOrder {
  id: string;
  label: string;
  icon: string;
  price: number;
  kind: 'drink' | 'eat' | 'cone';
  minutes: number;
  needs: Partial<SimNeeds>;
  color?: string;
}

export type VenueJob = 'barista' | 'vendor' | 'busker' | 'beachbar' | 'lifeguard';

export interface VenueDef {
  id: VenueId;
  plan: HomePlan;
  /** Sold at this counter or cart */
  counter: string;
  orders: VenueOrder[];
  /** Who works here, where they stand and where they look */
  staff: Array<{ job: VenueJob; x: number; z: number; rot: number }>;
  /** Put up on the town's holidays, and where people dance then */
  feast: { things: HomePlan['things']; floor: { x: number; z: number } };
  /** Most strangers and neighbours at one time */
  crowd: number;
  /** Row by row: s, r water (r: a round corner), anything else land */
  water?: { x: number; z: number; rows: string[] };
}

const cafe: HomePlan = {
  name: 'Кав’ярня «Ранок»',
  wall: '#f3e6cf',
  wallStyleId: 'cream',
  roof: '#2f6f5e',
  roofStyle: 'hip',
  rooms: [
    {
      floor: 'herringbone',
      rects: [
        [0, 2, 9, 7],
        [9, 5, 3, 4],
      ],
    },
    { floor: 'emerald_tile', rects: [[9, 2, 3, 3]] },
  ],
  terrace: {
    floor: 'patio_stone',
    rects: [
      [4, 9, 2, 10],
      [6, 9, 7, 6],
    ],
  },
  doors: ['h_4_9', 'h_5_9', 'h_10_5'],
  windows: ['h_0_9', 'h_1_9', 'h_2_9', 'h_7_9', 'h_8_9', 'h_9_9', 'h_10_9', 'v_0_5', 'v_0_6', 'v_0_7', 'v_12_6', 'v_12_7'],
  things: [
    ['venue_backbar', 2, 2, 0, '#a9713f'],
    ['venue_counter', 2, 4, 0, '#a9713f'],
    ['plant_monstera', 1, 3, 0, '#c47b5c'],
    ['plant_monstera', 5, 3, 0, '#c47b5c'],
    ['bookshelf_tall', 0, 2, 0, '#7c5335'],
    ['loveseat', 6, 2, 0, '#c26d53'],
    ['coffee_table', 6, 4, 0, '#b08458'],
    ['armchair_classic', 8, 3, 3, '#2f6f5e'],
    ['chess_table', 8, 5, 0, '#7c5335'],
    ['cafe_set', 0, 7, 0, '#b8844c'],
    ['cafe_set', 2, 6, 0, '#b8844c'],
    ['cafe_set', 6, 7, 0, '#b8844c'],
    ['cafe_set', 10, 7, 0, '#b8844c'],
    ['music_speaker', 11, 5, 3, '#1e293b'],
    ['ceiling_pendant', 2, 5, 0, '#2f6f5e'],
    ['ceiling_pendant', 4, 5, 0, '#2f6f5e'],
    ['ceiling_globes', 7, 5, 0, '#fde68a'],
    ['ceiling_pendant', 10, 6, 0, '#2f6f5e'],
    ['ceiling_flush', 10, 3, 0, '#f8fafc'],
    ['toilet_modern', 11, 2, 0, '#f8fafc'],
    ['vanity_sink', 9, 2, 0, '#f1f5f9'],
    ['patio_table', 7, 10, 0, '#e07a5f'],
    ['patio_table', 10, 10, 0, '#e8b04a'],
    ['cafe_set', 7, 13, 0, '#2f6f5e'],
    ['cafe_set', 10, 13, 0, '#2f6f5e'],
    ['flower_bed', 0, 10, 0, '#fda4af'],
    ['flower_bed', 1, 10, 0, '#fcd34d'],
    ['flower_bed', 2, 10, 0, '#fda4af'],
    ['venue_sign_cafe', 1, 16, 0, '#2f6f5e'],
    ['garden_lamp', 3, 13, 0, '#1f2937'],
    ['garden_lamp', 6, 16, 0, '#1f2937'],
    ['garden_lamp', 13, 9, 0, '#1f2937'],
    ['outdoor_bench', 8, 16, 0, '#8c6239'],
    ['garden_tree', -1, 0, 0, '#5f8f4a'],
    ['garden_tree', 13, 1, 0, '#6d9a52'],
    ['garden_tree', -1, 13, 0, '#6d9a52'],
    ['garden_tree', 12, 17, 0, '#5f8f4a'],
    ...[6, 7, 8, 9, 10, 11, 12].map((x) => ['garden_hedge', x, 15, 0, '#2f6f5e'] as HomePlan['things'][number]),
  ],
};

const park: HomePlan = {
  name: 'Міський парк',
  wall: '#f3e6cf',
  wallStyleId: 'cream',
  roof: '#2f6f5e',
  roofStyle: 'hip',
  // The little house with the toilet
  rooms: [{ floor: 'emerald_tile', rects: [[12, 8, 2, 2]] }],
  terrace: {
    floor: 'patio_stone',
    rects: [
      [4, 11, 2, 8],
      [2, 7, 6, 5],
      [-2, 5, 16, 2],
      [6, 14, 5, 1],
      [12, 7, 2, 1],
    ],
  },
  doors: ['h_12_8'],
  windows: ['v_12_8'],
  things: [
    ['venue_pond', -2, 0, 0, '#3f8fa6'],
    ['garden_fountain', 4, 8, 0, '#cbd5e1'],
    ['outdoor_bench', 5, 3, 0, '#8c6239'],
    ['outdoor_bench', 1, 8, 1, '#8c6239'],
    ['outdoor_bench', 8, 9, 3, '#8c6239'],
    ['outdoor_bench', 10, 8, 0, '#8c6239'],
    ['toilet_modern', 13, 9, 2, '#f8fafc'],
    ['vanity_sink', 12, 9, 2, '#f1f5f9'],
    ['ceiling_flush', 12, 8, 0, '#f8fafc'],
    // Playground
    ['play_swing', 8, 1, 0, '#e2725b'],
    ['kids_slide', 12, 1, 0, '#38bdf8'],
    ['sandbox', 9, 3, 0, '#b8844c'],
    // Lawn with tables
    ['picnic_table', 10, 11, 0, '#b8844c'],
    ['picnic_table', 11, 14, 0, '#b8844c'],
    ['chess_table', 1, 13, 0, '#7c5335'],
    ['yoga_mat', -1, 14, 0, '#7c65a8'],
    ['venue_icecream', 7, 13, 0, '#7fc8c2'],
    ['venue_sign_park', 1, 17, 0, '#3d6b8c'],
    ['birdhouse', -1, 11, 0, '#b8844c'],
    ['garden_lamp', 3, 13, 0, '#1f2937'],
    ['garden_lamp', 6, 16, 0, '#1f2937'],
    ['garden_lamp', 1, 7, 0, '#1f2937'],
    ['garden_lamp', 8, 7, 0, '#1f2937'],
    ['garden_lamp', 7, 4, 0, '#1f2937'],
    ['flower_bed', 2, 7, 0, '#fda4af'],
    ['flower_bed', 7, 7, 0, '#fcd34d'],
    ['flower_bed', 2, 11, 0, '#fcd34d'],
    ['flower_bed', 7, 11, 0, '#fda4af'],
    ['garden_tree', -2, 9, 0, '#5f8f4a'],
    ['garden_tree', -1, 17, 0, '#6d9a52'],
    ['garden_tree', 5, 0, 0, '#6d9a52'],
    ['garden_tree', 13, 12, 0, '#5f8f4a'],
    ['garden_tree', 9, 17, 0, '#6d9a52'],
    ['garden_tree', 13, 17, 0, '#5f8f4a'],
    ['garden_tree', 11, 0, 0, '#5f8f4a'],
    ['garden_hedge', 3, 17, 0, '#2f6f5e'],
    ['garden_hedge', 6, 17, 0, '#2f6f5e'],
  ],
};

const lake: HomePlan = {
  name: 'Озеро',
  wall: '#dcebee',
  wallStyleId: 'cream',
  roof: '#2b7f9c',
  roofStyle: 'hip',
  // The changing hut
  rooms: [{ floor: 'emerald_tile', rects: [[12, 11, 2, 2]] }],
  doors: ['h_12_11'],
  windows: ['v_12_11'],
  things: [
    ['venue_pier', 9, 2, 0, '#a3764a'],
    ['fishing_spot', 9, 2, 2, '#3f6d52'],
    ['fishing_spot', 10, 2, 2, '#b5563c'],
    ['fishing_spot', 10, 4, 1, '#3f5f8a'],
    // The beach
    ['beach_castle', -2, 9, 0, '#e0c288'],
    ['sun_lounger', 1, 9, 2, '#38bdf8'],
    ['beach_parasol', 2, 10, 0, '#e2553d'],
    ['sun_lounger', 3, 9, 2, '#f59e0b'],
    ['beach_towel', 6, 8, 2, '#8a6fc0'],
    ['beach_parasol', 7, 9, 0, '#38a3d1'],
    ['beach_towel', 8, 8, 2, '#e2553d'],
    ['venue_tower', 12, 6, 2, '#f8fafc'],
    ['venue_boat', -2, 6, 1, '#e2553d'],
    ['venue_beachbar', 8, 12, 0, '#38a3d1'],
    ['toilet_modern', 13, 12, 2, '#f8fafc'],
    ['vanity_sink', 12, 12, 2, '#f1f5f9'],
    ['ceiling_flush', 12, 11, 0, '#f8fafc'],
    // Fire and tables on the grass
    ['camp_fire', 1, 14, 0, '#8f8a83'],
    ['camp_log', 0, 12, 0, '#6d4e35'],
    ['camp_log', 0, 16, 2, '#6d4e35'],
    ['camp_log', -1, 13, 1, '#6d4e35'],
    ['picnic_table', 6, 15, 0, '#b8844c'],
    ['picnic_table', 9, 15, 0, '#b8844c'],
    ['outdoor_bench', 11, 9, 2, '#8c6239'],
    ['venue_sign_lake', 6, 17, 0, '#2b7f9c'],
    ['garden_lamp', 3, 13, 0, '#1f2937'],
    ['garden_lamp', 5, 10, 0, '#1f2937'],
    ['garden_lamp', 11, 7, 0, '#1f2937'],
    ['garden_lamp', 12, 14, 0, '#1f2937'],
    ['garden_tree', -2, 12, 0, '#6d9a52'],
    ['garden_tree', -2, 17, 0, '#5f8f4a'],
    ['garden_tree', 13, 15, 0, '#6d9a52'],
    ['garden_tree', 11, 17, 0, '#5f8f4a'],
    ['garden_hedge', 3, 17, 0, '#2f6f5e'],
    ['garden_hedge', 8, 17, 0, '#2f6f5e'],
  ],
};

export const VENUES: Record<VenueId, VenueDef> = {
  cafe: {
    id: 'cafe',
    plan: cafe,
    counter: 'venue_counter',
    orders: [
      {
        id: 'coffee',
        label: 'Кава',
        icon: '☕',
        price: 8,
        kind: 'drink',
        minutes: 20,
        needs: { energy: 24, comfort: 10, fun: 8, bladder: -8 },
      },
      {
        id: 'cocoa',
        label: 'Какао',
        icon: '🍫',
        price: 7,
        kind: 'drink',
        minutes: 20,
        needs: { fun: 18, comfort: 14, hunger: 6, bladder: -6 },
      },
      {
        id: 'croissant',
        label: 'Круасан',
        icon: '🥐',
        price: 9,
        kind: 'eat',
        minutes: 15,
        needs: { hunger: 30, fun: 8 },
        color: '#d9a05b',
      },
      {
        id: 'cake',
        label: 'Тістечко',
        icon: '🍰',
        price: 12,
        kind: 'eat',
        minutes: 15,
        needs: { hunger: 26, fun: 22 },
        color: '#f9a8b8',
      },
      {
        id: 'breakfast',
        label: 'Сніданок',
        icon: '🍳',
        price: 18,
        kind: 'eat',
        minutes: 25,
        needs: { hunger: 68, comfort: 12, fun: 8 },
        color: '#f4c95d',
      },
    ],
    staff: [{ job: 'barista', x: 3.5, z: 3.5, rot: 0 }],
    crowd: 6,
    feast: {
      things: [
        ['venue_flags', 6, 9, 0, '#f0616d'],
        ['venue_flags', 0, 14, 0, '#f0616d'],
        ['party_buffet', 9, 9, 0, '#f8fafc'],
        ['party_speaker', 12, 12, 3, '#1e293b'],
        ['party_balloons', 6, 14, 0, '#f472b6'],
      ],
      floor: { x: 7, z: 12.4 },
    },
  },
  park: {
    id: 'park',
    plan: park,
    counter: 'venue_icecream',
    orders: [
      { id: 'cone', label: 'Ріжок морозива', icon: '🍦', price: 6, kind: 'cone', minutes: 12, needs: { fun: 24, hunger: 10 } },
      {
        id: 'icebig',
        label: 'Дві кульки з горішками',
        icon: '🍨',
        price: 9,
        kind: 'cone',
        minutes: 16,
        needs: { fun: 34, hunger: 18 },
      },
    ],
    staff: [
      { job: 'vendor', x: 8, z: 12.5, rot: 0 },
      { job: 'busker', x: 6.6, z: 11.3, rot: -0.9 },
    ],
    crowd: 7,
    feast: {
      things: [
        ['venue_flags', 0, 14, 0, '#f0616d'],
        ['venue_flags', 0, 16, 0, '#f0616d'],
        ['party_buffet', 0, 12, 0, '#f8fafc'],
        ['party_speaker', 0, 16, 1, '#1e293b'],
        ['party_balloons', 3, 12, 0, '#f472b6'],
      ],
      floor: { x: 2.2, z: 15.5 },
    },
  },
  lake: {
    id: 'lake',
    plan: lake,
    counter: 'venue_beachbar',
    orders: [
      { id: 'lemonade', label: 'Лимонад', icon: '🍋', price: 6, kind: 'drink', minutes: 15, needs: { fun: 14, energy: 8, comfort: 6, bladder: -6 } },
      { id: 'beachcone', label: 'Морозиво', icon: '🍦', price: 6, kind: 'cone', minutes: 12, needs: { fun: 24, hunger: 10 } },
      { id: 'corn', label: 'Гаряча кукурудза', icon: '🌽', price: 9, kind: 'eat', minutes: 15, needs: { hunger: 34, fun: 10 }, color: '#f6c531' },
      { id: 'fishchips', label: 'Рибка з картоплею', icon: '🐟', price: 16, kind: 'eat', minutes: 25, needs: { hunger: 66, fun: 12, comfort: 6 }, color: '#d9a05b' },
    ],
    staff: [
      { job: 'beachbar', x: 9.5, z: 11.45, rot: 0 },
      { job: 'lifeguard', x: 11.5, z: 6.5, rot: Math.PI },
    ],
    crowd: 8,
    feast: {
      things: [
        ['venue_flags', 6, 13, 0, '#f0616d'],
        ['venue_flags', 0, 11, 0, '#f0616d'],
        ['party_buffet', 10, 14, 0, '#f8fafc'],
        ['party_speaker', 11, 13, 3, '#1e293b'],
        ['party_balloons', 4, 13, 0, '#f472b6'],
      ],
      floor: { x: 7.5, z: 13.9 },
    },
    water: {
      x: -2,
      z: -1,
      // The gap is the jetty
      rows: ['...rrrrrrrrrr...', '.rrrrrrrrrrrrrr.', 'rrrrrrrrrrssssrr', 'rrrrrrrrrrs..srr', 'rrrrrrrrrrr..rrr', 'rrrrrrrrrrr..rr.', '.rrrrrrrrrr..r..', '..rrrrrrrrr.....', '...rrrrr........'],
    },
  },
};

const built: Record<string, HouseLayout> = {};
/** Always the same object, so the scene is not rebuilt while nothing changes */
export const venueHouse = (id: VenueId, festive = false): HouseLayout => (built[`${id}${festive}`] ??= build(id, festive));
function build(id: VenueId, festive: boolean): HouseLayout {
  const { plan: usual, water, feast } = VENUES[id];
  const plan = festive ? { ...usual, things: [...usual.things, ...feast.things] } : usual;
  const house = buildHome(plan, false);
  if (!water) return house;
  const pool: PoolShape = {};
  water.rows.forEach((row, z) => [...row].forEach((c, x) => (c === 'r' || c === 's') && (pool[`${x},${z}`] = c)));
  return { ...house, furniture: [{ instanceId: 'lake', catalogId: LAKE_ID, gridX: water.x, gridZ: water.z, rotation: 0, color: '#2b8fb0', pool }, ...house.furniture] };
}

const PREFIX = 'venue:';
/** A place in town takes the slot of the home being visited */
export const venueKey = (id: VenueId) => `${PREFIX}${id}`;
export const venueOf = (visiting: string | null | undefined): VenueId | null => {
  const id = visiting?.startsWith(PREFIX) ? visiting.slice(PREFIX.length) : null;
  return id && id in VENUES ? (id as VenueId) : null;
};
