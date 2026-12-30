import type { HouseLayout, PlacedFurniture, RoofSection, WallSegment, WallSideCoating } from '../types/game';
import { isUp, stairsOf } from '../engine/levels';
import { UP_DX } from '../engine/lot';
import { buildLotYard, LOT_LAYOUT_VERSION } from './yard';

/** A wall of the second floor, by its place on the ground plan */
const up = (orientation: 'h' | 'v', x: number, z: number) => `${orientation}_${x + UP_DX}_${z}`;

/** x, z, width, depth in cells */
type Rect = [number, number, number, number];

/** The warm wood of the houses in town, and their dark frames */
export const BOARDS = { styleId: 'wood_slats', color: '#cf9355' };
const FRAMES = '#2f3640';
const DOOR = '#6b4327';
const PORCH_POST = '#a9794c';

interface RoomPlan {
  floor: string;
  rects: Rect[];
}

export interface HomePlan {
  name: string;
  wall: string;
  wallStyleId: string;
  roof: string;
  roofStyle: HouseLayout['roofStyle'];
  rooms: RoomPlan[];
  /** Paved ground without walls */
  terrace?: RoomPlan;
  doors: string[];
  windows: string[];
  /** Walls clad in wood outside: these, and the whole second floor */
  clad?: string[];
  /** What they are clad in, if not the usual boards */
  boards?: WallSideCoating;
  /** The outside of the other walls, if not like the rooms */
  outside?: WallSideCoating;
  windowColor?: string;
  doorColor?: string;
  roofs?: Array<Omit<RoofSection, 'id'>>;
  /** Where the trees of the yard stand, if the house needs their usual places */
  trees?: Array<[number, number]>;
  /** catalogId, x, z, rotation, colour */
  things: Array<[string, number, number, 0 | 1 | 2 | 3, string]>;
}

const PLANS: Record<string, HomePlan> = {
  lot_river_1: {
    name: 'Будиночок за річкою',
    wall: '#efe3c8',
    wallStyleId: 'cream',
    roof: '#8a4a38',
    roofStyle: 'gable',
    rooms: [
      { floor: 'carpet_sand', rects: [[2, 3, 3, 3]] },
      { floor: 'marble', rects: [[5, 3, 4, 2]] },
      { floor: 'oak', rects: [[5, 5, 4, 1], [2, 6, 7, 3]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[3, 9, 5, 2]] },
    windowColor: FRAMES,
    doorColor: DOOR,
    roofs: [
      { minX: 2, maxX: 9, minZ: 3, maxZ: 9, shape: 'gable', orientation: 'x', gable: BOARDS.color },
      { minX: 3, maxX: 8, minZ: 9, maxZ: 11, shape: 'flat', color: '#8a4a38' },
    ],
    doors: ['h_4_9', 'h_4_6', 'h_7_5'],
    windows: ['h_3_3', 'v_2_4', 'v_2_7', 'h_7_9', 'v_9_4', 'v_9_7', 'h_6_9', 'h_2_9'],
    things: [
      ['bed_double', 2, 3, 0, '#7f9f8b'],
      ['nightstand_simple', 4, 3, 0, '#a67b51'],
      ['dresser_chest', 2, 5, 1, '#a67b51'],
      ['toilet_modern', 5, 3, 0, '#f8fafc'],
      ['vanity_sink', 6, 3, 0, '#f1f5f9'],
      ['shower_cabin', 8, 3, 0, '#dbeafe'],
      ['tv_console', 2, 6, 0, '#8c6239'],
      ['loveseat', 2, 8, 2, '#c26d53'],
      ['fridge_smart', 8, 5, 3, '#cbd5e1'],
      ['kitchen_stove', 8, 6, 3, '#e2e8f0'],
      ['kitchen_counter', 8, 7, 3, '#e7e5e4'],
      ['dining_table', 5, 7, 0, '#a67b51'],
      ['column_wood', 3, 10, 0, PORCH_POST],
      ['column_wood', 7, 10, 0, PORCH_POST],
      ['garden_planter', 9, 11, 0, '#8c6239'],
      ['flower_bed', 1, 12, 0, '#db6b8f'],
      ['flower_bed', 6, 12, 0, '#e2a32b'],
    ],
  },
  lot_park_1: {
    name: 'Дім біля парку',
    wall: '#f1ebdf',
    wallStyleId: 'warm_gray',
    roof: '#454b55',
    roofStyle: 'gable',
    rooms: [
      { floor: 'carpet_sage', rects: [[1, 1, 4, 3]] },
      { floor: 'marble', rects: [[5, 1, 3, 3]] },
      { floor: 'carpet_sand', rects: [[8, 1, 3, 3]] },
      { floor: 'herringbone', rects: [[1, 4, 10, 5], [2, 9, 4, 2]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[6, 9, 5, 2]] },
    clad: ['h_2_11', 'h_3_11', 'h_4_11', 'h_5_11', 'v_2_9', 'v_2_10', 'v_6_9', 'v_6_10'],
    windowColor: FRAMES,
    doorColor: DOOR,
    roofs: [
      { minX: 1, maxX: 11, minZ: 1, maxZ: 9, shape: 'gable', orientation: 'x', gable: BOARDS.color },
      { minX: 2, maxX: 6, minZ: 7, maxZ: 11, shape: 'gable', orientation: 'z', gable: BOARDS.color },
      { minX: 6, maxX: 11, minZ: 9, maxZ: 11, shape: 'flat', color: '#454b55' },
    ],
    doors: ['h_6_9', 'h_4_4', 'h_6_4', 'h_9_4'],
    windows: ['h_2_1', 'h_6_1', 'h_9_1', 'v_1_2', 'v_1_5', 'v_1_6', 'h_3_11', 'h_4_11', 'h_8_9', 'h_9_9', 'v_11_2', 'v_11_5', 'v_11_6'],
    things: [
      ['bed_queen', 1, 1, 0, '#4f7cac'],
      ['nightstand_simple', 3, 1, 0, '#a67b51'],
      ['dresser_chest', 1, 3, 1, '#a67b51'],
      ['bathtub_spa', 5, 1, 0, '#f8fafc'],
      ['vanity_sink', 7, 1, 0, '#f1f5f9'],
      ['toilet_modern', 7, 3, 3, '#f8fafc'],
      ['bed_single', 8, 1, 0, '#e2a32b'],
      ['bed_single', 10, 1, 0, '#3b7a6c'],
      ['toy_box', 9, 1, 0, '#c26d53'],
      ['tv_console', 2, 4, 0, '#8c6239'],
      ['bookshelf_tall', 1, 4, 0, '#7c5335'],
      ['coffee_table', 2, 5, 0, '#b08458'],
      ['sofa_modern', 2, 6, 2, '#3b7a6c'],
      ['plant_monstera', 1, 8, 0, '#c47b5c'],
      ['fridge_smart', 10, 4, 3, '#cbd5e1'],
      ['kitchen_stove', 10, 5, 3, '#e2e8f0'],
      ['kitchen_counter', 10, 6, 3, '#e7e5e4'],
      ['kitchen_sink', 10, 7, 3, '#e7e5e4'],
      ['dining_table_long', 7, 6, 0, '#a67b51'],
      ['desk_computer', 2, 9, 1, '#475569'],
      ['plant_monstera', 5, 10, 0, '#c47b5c'],
      ['column_wood', 6, 10, 0, PORCH_POST],
      ['column_wood', 10, 10, 0, PORCH_POST],
      ['flower_bed', 2, 12, 0, '#db6b8f'],
      ['flower_bed', 7, 12, 0, '#e2a32b'],
      ['garden_swing', 9, 14, 0, '#a67b51'],
    ],
  },
  lot_quay_3: {
    name: 'Вілла на набережній',
    wall: '#f4f1ea',
    wallStyleId: 'cream',
    roof: '#3d434c',
    roofStyle: 'flat',
    rooms: [
      { floor: 'carpet_sage', rects: [[0, 0, 5, 4]] },
      { floor: 'marble', rects: [[5, 0, 2, 4]] },
      { floor: 'carpet_sand', rects: [[7, 0, 5, 4]] },
      { floor: 'herringbone', rects: [[0, 4, 12, 5]] },
      // Upstairs
      { floor: 'carpet_sage', rects: [[UP_DX, 0, 5, 4]] },
      { floor: 'marble', rects: [[UP_DX + 5, 0, 3, 4]] },
      { floor: 'carpet_sand', rects: [[UP_DX, 4, 3, 5]] },
      { floor: 'herringbone', rects: [[UP_DX + 3, 4, 5, 5]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[3, 9, 8, 2]] },
    windowColor: FRAMES,
    doorColor: DOOR,
    roofs: [
      { minX: UP_DX, maxX: UP_DX + 8, minZ: 0, maxZ: 9, shape: 'flat', color: '#3d434c' },
      { minX: 8, maxX: 12, minZ: 0, maxZ: 9, shape: 'flat', color: '#e9e5dc' },
      { minX: 3, maxX: 11, minZ: 9, maxZ: 11, shape: 'flat', color: '#3d434c' },
    ],
    trees: [[0, 15], [11, 13], [11, 15]],
    doors: ['h_4_9', 'h_4_4', 'h_6_4', 'h_10_4', 'h_8_9', up('h', 3, 4), up('h', 6, 4), up('v', 3, 6)],
    windows: [
      ...['h_1_0', 'h_3_0', 'h_8_0', 'h_9_0', 'v_0_1', 'v_0_2', 'v_0_5', 'v_0_6', 'v_12_1', 'v_12_2', 'v_12_5', 'v_12_6', 'h_1_9', 'h_2_9', 'h_9_9', 'h_10_9'],
      ...[up('h', 1, 0), up('h', 2, 0), up('h', 6, 0), up('v', 0, 1), up('v', 0, 2), up('v', 0, 5), up('v', 0, 6), up('v', 8, 2), up('v', 8, 5), up('v', 8, 6)],
      ...[1, 2, 3, 4, 5, 6].map((x) => up('h', x, 9)),
    ],
    things: [
      ['desk_computer', 0, 0, 0, '#475569'],
      ['bookshelf_tall', 2, 0, 0, '#7c5335'],
      ['bookshelf_tall', 3, 0, 0, '#7c5335'],
      ['piano_grand', 0, 3, 2, '#1f2937'],
      ['shower_cabin', 5, 0, 0, '#dbeafe'],
      ['vanity_sink', 5, 2, 1, '#f1f5f9'],
      ['toilet_modern', 5, 3, 1, '#f8fafc'],
      ['bed_double', 7, 0, 0, '#c26d53'],
      ['nightstand_lamp', 9, 0, 0, '#a67b51'],
      ['wardrobe_oak', 7, 3, 2, '#b08458'],
      ['living_fireplace', 1, 4, 0, '#cbd5e1'],
      ['coffee_table', 1, 6, 0, '#b08458'],
      ['sofa_modern', 1, 7, 2, '#475569'],
      ['tv_console', 0, 5, 1, '#334155'],
      ['armchair_classic', 3, 6, 3, '#c26d53'],
      ['plant_monstera', 0, 8, 0, '#c47b5c'],
      ['stairs_modern', 5, 8, 1, '#6b4932'],
      ['fridge_smart', 11, 4, 3, '#cbd5e1'],
      ['kitchen_stove', 11, 5, 3, '#e2e8f0'],
      ['kitchen_counter', 11, 6, 3, '#e7e5e4'],
      ['kitchen_sink', 11, 7, 3, '#e7e5e4'],
      ['dining_table_long', 7, 6, 0, '#6b4932'],
      ['bed_queen', UP_DX + 1, 0, 0, '#334155'],
      ['nightstand_lamp', UP_DX, 0, 0, '#a67b51'],
      ['nightstand_lamp', UP_DX + 3, 0, 0, '#a67b51'],
      ['wardrobe_oak', UP_DX, 3, 2, '#b08458'],
      ['bathtub_spa', UP_DX + 5, 0, 0, '#f8fafc'],
      ['vanity_sink', UP_DX + 7, 1, 3, '#f1f5f9'],
      ['toilet_modern', UP_DX + 7, 3, 3, '#f8fafc'],
      ['bed_single', UP_DX, 4, 0, '#3b7a6c'],
      ['toy_box', UP_DX + 1, 4, 0, '#c26d53'],
      ['desk_computer', UP_DX, 8, 2, '#475569'],
      ['loveseat', UP_DX + 7, 5, 3, '#475569'],
      ['plant_monstera', UP_DX + 7, 4, 0, '#c47b5c'],
      ['column_wood', 3, 10, 0, PORCH_POST],
      ['column_wood', 10, 10, 0, PORCH_POST],
      ['outdoor_pool', 0, 11, 0, '#38bdf8'],
      ['sun_lounger', 0, 13, 0, '#f1f5f9'],
      ['garden_planter', 0, 9, 0, '#8c6239'],
      ['flower_bed', 6, 12, 0, '#db6b8f'],
      ['flower_bed', 9, 12, 0, '#e2a32b'],
    ],
  },
};

/** Those who live in town from the start. The keys are the ids of the friends */
const NEIGHBOURS: Record<string, HomePlan> = {
  // A white house under a steep roof, with a studio for painting and music
  friend_olena: {
    name: 'Ательє Олени',
    wall: '#e9ece6',
    wallStyleId: 'cream',
    roof: '#4a5560',
    roofStyle: 'gable',
    outside: { styleId: 'cream', color: '#f3efe6' },
    boards: { styleId: 'wood_slats', color: '#b9c8b4' },
    rooms: [
      { floor: 'marble', rects: [[1, 1, 3, 3]] },
      { floor: 'warm_ash', rects: [[4, 1, 6, 3]] },
      { floor: 'birch', rects: [[1, 4, 9, 4]] },
      // Upstairs
      { floor: 'carpet_sage', rects: [[UP_DX + 1, 1, 5, 3]] },
      { floor: 'marble', rects: [[UP_DX + 6, 1, 4, 3]] },
      { floor: 'birch', rects: [[UP_DX + 1, 4, 9, 4]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[5, 8, 5, 2]] },
    windowColor: FRAMES,
    doorColor: '#7a5136',
    roofs: [
      { minX: UP_DX + 1, maxX: UP_DX + 10, minZ: 1, maxZ: 8, shape: 'gable', orientation: 'x', gable: '#b9c8b4' },
      { minX: 5, maxX: 10, minZ: 8, maxZ: 10, shape: 'flat', color: '#4a5560' },
    ],
    doors: ['h_5_8', 'h_3_4', 'h_4_4', up('h', 3, 4), up('h', 9, 4)],
    windows: [
      ...['h_2_1', 'h_5_1', 'h_6_1', 'h_8_1', 'h_9_1', 'v_10_2', 'v_1_2', 'v_1_5', 'v_1_6', 'v_10_6', 'h_2_8', 'h_3_8', 'h_7_8', 'h_8_8'],
      ...[2, 3, 5, 6, 8, 9].map((x) => up('h', x, 8)),
      ...[up('h', 2, 1), up('h', 4, 1), up('h', 8, 1), up('v', 1, 2), up('v', 1, 5), up('v', 1, 6), up('v', 10, 2), up('v', 10, 5), up('v', 10, 6)],
    ],
    things: [
      ['toilet_modern', 1, 1, 0, '#f8fafc'],
      ['vanity_sink', 3, 1, 0, '#f1f5f9'],
      ['shower_cabin', 1, 3, 1, '#dbeafe'],
      ['bookshelf_tall', 4, 1, 0, '#b08458'],
      ['easel_art', 6, 1, 0, '#b08458'],
      ['piano_grand', 8, 1, 0, '#f8fafc'],
      ['loveseat', 7, 3, 2, '#c26d53'],
      ['plant_monstera', 9, 3, 0, '#f8fafc'],
      ['tv_console', 1, 4, 0, '#b08458'],
      ['coffee_table', 1, 5, 0, '#e2d1b5'],
      ['sofa_modern', 1, 6, 2, '#8aa18f'],
      ['plant_monstera', 1, 7, 0, '#f8fafc'],
      ['stairs_modern', 5, 4, 1, '#b08458'],
      ['fridge_smart', 9, 4, 3, '#f1f5f9'],
      ['kitchen_stove', 9, 5, 3, '#f1f5f9'],
      ['kitchen_counter', 9, 6, 3, '#e7e5e4'],
      ['kitchen_sink', 9, 7, 3, '#e7e5e4'],
      ['dining_table_long', 6, 6, 0, '#e2d1b5'],
      ['bed_double', UP_DX + 1, 1, 0, '#7c65a8'],
      ['nightstand_lamp', UP_DX + 3, 1, 0, '#b08458'],
      ['wardrobe_oak', UP_DX + 4, 1, 0, '#e2d1b5'],
      ['bathtub_spa', UP_DX + 6, 1, 0, '#f8fafc'],
      ['vanity_sink', UP_DX + 9, 1, 3, '#f1f5f9'],
      ['toilet_modern', UP_DX + 6, 3, 1, '#f8fafc'],
      ['easel_art', UP_DX + 2, 7, 2, '#b08458'],
      ['bookshelf_tall', UP_DX + 1, 4, 0, '#b08458'],
      ['loveseat', UP_DX + 5, 7, 2, '#7c65a8'],
      ['plant_monstera', UP_DX + 9, 7, 0, '#f8fafc'],
      ['column_wood', 5, 9, 0, '#e9e2d3'],
      ['column_wood', 9, 9, 0, '#e9e2d3'],
      ['flower_bed', 1, 9, 0, '#b48ad6'],
      ['flower_bed', 2, 9, 0, '#db6b8f'],
      ['flower_bed', 7, 11, 0, '#f1f5f9'],
      ['flower_bed', 8, 11, 0, '#b48ad6'],
      ['outdoor_bench', 8, 13, 0, '#b08458'],
    ],
  },
  // A brick loft with a dark cube on top
  friend_maksym: {
    name: 'Лофт Максима',
    wall: '#e4ded4',
    wallStyleId: 'cream',
    roof: '#2f3640',
    roofStyle: 'flat',
    outside: { styleId: 'terracotta_brick', color: '#b4654b' },
    boards: { styleId: 'wood_slats', color: '#4b5563' },
    rooms: [
      { floor: 'checker_classic', rects: [[1, 1, 3, 3]] },
      { floor: 'marble', rects: [[4, 1, 3, 3]] },
      { floor: 'walnut', rects: [[7, 1, 4, 3]] },
      { floor: 'oak', rects: [[1, 4, 10, 5]] },
      // Upstairs
      { floor: 'carpet_sand', rects: [[UP_DX + 1, 1, 4, 3]] },
      { floor: 'marble', rects: [[UP_DX + 5, 1, 3, 3]] },
      { floor: 'walnut', rects: [[UP_DX + 1, 4, 7, 5]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[5, 9, 6, 2]] },
    windowColor: FRAMES,
    doorColor: '#2f3640',
    roofs: [
      { minX: UP_DX + 1, maxX: UP_DX + 8, minZ: 1, maxZ: 9, shape: 'flat', color: '#2f3640' },
      { minX: 8, maxX: 11, minZ: 1, maxZ: 9, shape: 'flat', color: '#e9e5dc' },
      { minX: 5, maxX: 11, minZ: 9, maxZ: 11, shape: 'flat', color: '#2f3640' },
    ],
    doors: ['h_5_9', 'h_2_4', 'h_4_4', 'h_9_4', up('h', 3, 4), up('v', 5, 2)],
    windows: [
      ...['h_2_1', 'h_5_1', 'h_8_1', 'h_9_1', 'v_1_2', 'v_1_5', 'v_1_6', 'v_11_2', 'v_11_5', 'v_11_6', 'h_2_9', 'h_3_9', 'h_8_9', 'h_9_9'],
      ...[2, 3, 4, 5, 6].map((x) => up('h', x, 9)),
      ...[up('h', 2, 1), up('h', 6, 1), up('v', 1, 2), up('v', 1, 5), up('v', 1, 6), up('v', 8, 2), up('v', 8, 6), up('v', 8, 7)],
    ],
    things: [
      ['treadmill_pro', 1, 1, 0, '#b91c1c'],
      ['yoga_mat', 3, 1, 0, '#3b7a6c'],
      ['toilet_modern', 4, 1, 0, '#f8fafc'],
      ['vanity_sink', 5, 1, 0, '#f1f5f9'],
      ['shower_cabin', 6, 3, 3, '#dbeafe'],
      ['desk_computer', 7, 1, 0, '#1e293b'],
      ['bookshelf_tall', 10, 1, 3, '#475569'],
      ['loveseat', 7, 3, 2, '#475569'],
      ['stairs_modern', 5, 4, 1, '#475569'],
      ['tv_console', 1, 5, 1, '#334155'],
      ['sofa_modern', 1, 8, 2, '#475569'],
      ['armchair_classic', 3, 7, 3, '#c26d53'],
      ['fridge_smart', 10, 4, 3, '#cbd5e1'],
      ['kitchen_stove', 10, 5, 3, '#1f2937'],
      ['kitchen_counter', 10, 6, 3, '#e7e5e4'],
      ['kitchen_sink', 10, 7, 3, '#e7e5e4'],
      ['dining_table_long', 7, 7, 0, '#6b4932'],
      ['bed_queen', UP_DX + 1, 1, 0, '#3b7a6c'],
      ['nightstand_lamp', UP_DX + 3, 1, 0, '#6b4932'],
      ['bathtub_spa', UP_DX + 5, 1, 0, '#f8fafc'],
      ['toilet_modern', UP_DX + 7, 3, 3, '#f8fafc'],
      ['wardrobe_oak', UP_DX + 1, 4, 0, '#6b4932'],
      ['loveseat', UP_DX + 3, 8, 2, '#c26d53'],
      ['guitar_stand', UP_DX + 7, 8, 3, '#b45309'],
      ['plant_monstera', UP_DX + 1, 8, 0, '#475569'],
      ['column_brick', 5, 10, 0, '#b4654b'],
      ['column_brick', 10, 10, 0, '#b4654b'],
      ['bbq_grill', 10, 12, 0, '#1e293b'],
      ['picnic_table', 7, 13, 0, '#a67b51'],
      ['garden_hedge', 1, 10, 0, '#3f7d4e'],
      ['garden_hedge', 2, 10, 0, '#3f7d4e'],
    ],
  },
  // A cream cottage under a tiled roof, with a glazed winter garden along one side
  friend_sofiia: {
    name: 'Оранжерея Софії',
    wall: '#efe3c8',
    wallStyleId: 'cream',
    roof: '#a4553a',
    roofStyle: 'hip',
    rooms: [
      { floor: 'carpet_sage', rects: [[1, 1, 4, 3]] },
      { floor: 'emerald_tile', rects: [[5, 1, 3, 3]] },
      { floor: 'terracotta', rects: [[8, 1, 3, 8]] },
      { floor: 'oak', rects: [[1, 4, 7, 5]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[5, 9, 6, 2]] },
    windowColor: '#f1ebdf',
    doorColor: '#3b7a6c',
    roofs: [
      { minX: 1, maxX: 11, minZ: 1, maxZ: 9, shape: 'hip', color: '#a4553a' },
      { minX: 5, maxX: 11, minZ: 9, maxZ: 11, shape: 'flat', color: '#a4553a' },
    ],
    doors: ['h_5_9', 'h_9_9', 'h_3_4', 'h_5_4', 'v_8_7'],
    windows: [
      ...['h_2_1', 'h_6_1', 'v_1_2', 'v_1_5', 'v_1_6', 'h_2_9', 'h_3_9', 'h_8_9', 'h_10_9'],
      ...['h_8_1', 'h_9_1', 'h_10_1', 'v_11_1', 'v_11_2', 'v_11_3', 'v_11_4', 'v_11_5', 'v_11_6', 'v_11_7', 'v_11_8'],
    ],
    things: [
      ['bed_double', 1, 1, 0, '#c26d53'],
      ['nightstand_lamp', 3, 1, 0, '#a67b51'],
      ['dresser_chest', 1, 3, 1, '#a67b51'],
      ['bathtub_spa', 5, 1, 0, '#f8fafc'],
      ['vanity_sink', 7, 1, 3, '#f1f5f9'],
      ['toilet_modern', 7, 3, 3, '#f8fafc'],
      ['tv_console', 1, 4, 0, '#8c6239'],
      ['coffee_table', 1, 5, 0, '#b08458'],
      ['sofa_modern', 1, 6, 2, '#3b7a6c'],
      ['bookshelf_tall', 1, 8, 1, '#7c5335'],
      ['kitchen_counter', 6, 4, 0, '#e7e5e4'],
      ['fridge_smart', 7, 4, 3, '#cbd5e1'],
      ['kitchen_stove', 7, 5, 3, '#e2e8f0'],
      ['kitchen_sink', 7, 6, 3, '#e7e5e4'],
      ['dining_table', 4, 6, 0, '#a67b51'],
      ['garden_planter', 8, 1, 0, '#8c6239'],
      ['plant_monstera', 10, 1, 0, '#c47b5c'],
      ['garden_pot_herb', 8, 5, 0, '#c47b5c'],
      ['plant_monstera', 10, 5, 0, '#c47b5c'],
      ['garden_planter', 8, 3, 0, '#8c6239'],
      ['garden_pot_herb', 10, 6, 0, '#c47b5c'],
      ['armchair_classic', 10, 8, 3, '#3b7a6c'],
      ['column_wood', 5, 10, 0, '#e9e2d3'],
      ['column_wood', 10, 10, 0, '#e9e2d3'],
      ['garden_fountain', 8, 12, 0, '#cbd5e1'],
      ['garden_planter', 0, 11, 0, '#8c6239'],
      ['garden_planter', 0, 13, 0, '#8c6239'],
      ['flower_bed', 1, 10, 0, '#db6b8f'],
      ['flower_bed', 2, 10, 0, '#e2a32b'],
      ['flower_bed', 7, 12, 0, '#fda4af'],
      ['flower_bed', 7, 13, 0, '#e2a32b'],
      ['birdhouse', 11, 11, 0, '#b8844c'],
    ],
  },
  // A blue-grey house with a wooden wing for the books
  friend_dmytro: {
    name: 'Студія Дмитра',
    wall: '#e3e5e6',
    wallStyleId: 'cream',
    roof: '#3a414b',
    roofStyle: 'gable',
    outside: { styleId: 'warm_gray', color: '#7d97a8' },
    rooms: [
      { floor: 'carpet_sand', rects: [[1, 1, 4, 3]] },
      { floor: 'marble', rects: [[5, 1, 2, 3]] },
      { floor: 'walnut', rects: [[7, 1, 4, 3]] },
      { floor: 'herringbone', rects: [[1, 4, 10, 4], [2, 8, 4, 2]] },
    ],
    terrace: { floor: 'garden_deck', rects: [[6, 8, 5, 2]] },
    clad: ['h_2_10', 'h_3_10', 'h_4_10', 'h_5_10', 'v_2_8', 'v_2_9', 'v_6_8', 'v_6_9'],
    windowColor: FRAMES,
    doorColor: DOOR,
    roofs: [
      { minX: 1, maxX: 11, minZ: 1, maxZ: 8, shape: 'gable', orientation: 'x', gable: BOARDS.color },
      { minX: 2, maxX: 6, minZ: 6, maxZ: 10, shape: 'gable', orientation: 'z', gable: BOARDS.color },
      { minX: 6, maxX: 11, minZ: 8, maxZ: 10, shape: 'flat', color: '#3a414b' },
    ],
    doors: ['h_6_8', 'h_4_4', 'h_5_4', 'h_8_4'],
    windows: ['h_2_1', 'h_5_1', 'h_8_1', 'h_9_1', 'v_1_2', 'v_1_5', 'v_1_6', 'h_3_10', 'h_4_10', 'h_8_8', 'h_9_8', 'v_11_2', 'v_11_5', 'v_11_6'],
    things: [
      ['bed_double', 1, 1, 0, '#4f7cac'],
      ['nightstand_lamp', 3, 1, 0, '#6b4932'],
      ['dresser_chest', 1, 3, 1, '#6b4932'],
      ['toilet_modern', 5, 1, 0, '#f8fafc'],
      ['vanity_sink', 6, 1, 0, '#f1f5f9'],
      ['shower_cabin', 6, 3, 3, '#dbeafe'],
      ['desk_computer', 7, 1, 0, '#1e293b'],
      ['bookshelf_tall', 10, 1, 3, '#334155'],
      ['bookshelf_tall', 10, 2, 3, '#334155'],
      ['tv_console', 1, 4, 0, '#334155'],
      ['coffee_table', 1, 5, 0, '#6b4932'],
      ['sofa_modern', 1, 6, 2, '#3b5998'],
      ['fridge_smart', 10, 4, 3, '#cbd5e1'],
      ['kitchen_stove', 10, 5, 3, '#e2e8f0'],
      ['kitchen_counter', 10, 6, 3, '#e7e5e4'],
      ['kitchen_sink', 10, 7, 3, '#e7e5e4'],
      ['dining_table_long', 7, 6, 0, '#6b4932'],
      ['bookshelf_tall', 2, 8, 1, '#7c5335'],
      ['bookshelf_tall', 2, 9, 1, '#7c5335'],
      ['armchair_classic', 5, 9, 3, '#3b5998'],
      ['chess_table', 4, 8, 0, '#6b4932'],
      ['column_wood', 6, 9, 0, PORCH_POST],
      ['column_wood', 10, 9, 0, PORCH_POST],
      ['flower_bed', 7, 11, 0, '#e2a32b'],
      ['flower_bed', 8, 11, 0, '#5b8db8'],
      ['garden_hedge', 1, 11, 0, '#2f6f5e'],
      ['garden_hedge', 2, 11, 0, '#2f6f5e'],
      ['outdoor_bench', 8, 13, 0, '#a67b51'],
    ],
  },
};

function yardOf(plan: HomePlan): PlacedFurniture[] {
  const free = [...(plan.trees ?? [])];
  return buildLotYard('lot').map((f) => {
    const at = f.catalogId === 'garden_tree' ? free.shift() : undefined;
    return at ? { ...f, gridX: at[0], gridZ: at[1] } : f;
  });
}

export function buildHome(plan: HomePlan, yard = true): HouseLayout {
  const floorTiles: Record<string, string> = {};
  const roomAt = new Map<string, number>();
  const cells = (rects: Rect[]) =>
    rects.flatMap(([x, z, w, d]) => Array.from({ length: w * d }, (_, i) => [x + (i % w), z + Math.floor(i / w)]));
  for (const [x, z] of plan.terrace ? cells(plan.terrace.rects) : []) floorTiles[`${x},${z}`] = plan.terrace!.floor;
  plan.rooms.forEach((room, i) => {
    for (const [x, z] of cells(room.rects)) {
      roomAt.set(`${x},${z}`, i);
      floorTiles[`${x},${z}`] = room.floor;
    }
  });
  // A wall wherever two rooms, or a room and the yard, meet
  const walls = new Map<string, WallSegment>();
  const wall = (orientation: 'h' | 'v', x: number, z: number) => {
    const id = `${orientation}_${x}_${z}`;
    const opening = plan.doors.includes(id) ? 'door' : plan.windows.includes(id) ? 'window' : undefined;
    walls.set(id, { id, x, z, orientation, ...(opening ? { opening } : {}) });
  };
  for (const [key, room] of roomAt) {
    const [x, z] = key.split(',').map(Number);
    if (roomAt.get(`${x},${z - 1}`) !== room) wall('h', x, z);
    if (roomAt.get(`${x},${z + 1}`) !== room) wall('h', x, z + 1);
    if (roomAt.get(`${x - 1},${z}`) !== room) wall('v', x, z);
    if (roomAt.get(`${x + 1},${z}`) !== room) wall('v', x + 1, z);
  }
  // Wooden boards on the outside
  for (const w of walls.values()) {
    const [before, behind] = [w.orientation === 'h' ? `${w.x},${w.z - 1}` : `${w.x - 1},${w.z}`, `${w.x},${w.z}`].map((k) => roomAt.has(k));
    if (before === behind) continue;
    const coat = isUp(w.x) || plan.clad?.includes(w.id) ? (plan.boards ?? BOARDS) : plan.outside;
    if (coat) w[before ? 'coatB' : 'coatA'] = { ...coat };
  }
  const things: PlacedFurniture[] = plan.things.map(([catalogId, gridX, gridZ, rotation, color], i) => ({
    instanceId: `home_${i}_${catalogId}`,
    catalogId,
    gridX,
    gridZ,
    rotation,
    color,
  }));
  // The opening over the stairs
  for (const s of stairsOf({ furniture: things })) for (const c of s.cells) delete floorTiles[`${c.x + UP_DX},${c.z}`];
  return {
    name: plan.name,
    gridSize: 12,
    floorTiles,
    wallStyleId: plan.wallStyleId,
    wallColor: plan.wall,
    roofStyle: plan.roofStyle,
    roofColor: plan.roof,
    ...(plan.windowColor ? { windowColor: plan.windowColor } : {}),
    ...(plan.doorColor ? { doorColor: plan.doorColor } : {}),
    ...(plan.roofs ? { roofSections: plan.roofs.map((r, i) => ({ ...r, id: `roof_${i}` })) } : {}),
    walls: [...walls.values()],
    furniture: yard ? [...things, ...yardOf(plan)] : things,
    ...(stairsOf({ furniture: things }).length ? { raised: true, villa: 2 } : {}),
    lotVersion: LOT_LAYOUT_VERSION,
  };
}

/** The furnished home standing on a lot that is sold with a house */
export function buildReadyHome(lotId: string): HouseLayout | null {
  const plan = PLANS[lotId];
  return plan ? buildHome(plan) : null;
}

/** The home of a neighbour, each with a face of its own */
export function buildNeighbourHome(friendId: string): HouseLayout | null {
  const plan = NEIGHBOURS[friendId];
  return plan ? buildHome(plan) : null;
}

/** In older versions all neighbours lived in the same plain box. Whoever still does gets their own house */
export function renewNeighbourHome(house: HouseLayout, friendId: string | undefined): HouseLayout {
  const plain =
    house.walls.length === 46 &&
    house.walls.every((w) => !w.coatA && !w.coatB) &&
    house.furniture.every((f) => /^(olena|max|sof|dmy|lot)_|^(Ательє|Лофт|Оранжерея|Студія) \S+_/.test(f.instanceId));
  return (plain && friendId && buildNeighbourHome(friendId)) || house;
}

/** A bare lot: only the fence, the mailbox and the trees of the yard */
export function buildEmptyLot(name: string): HouseLayout {
  return {
    name,
    gridSize: 12,
    floorTiles: {},
    wallStyleId: 'cream',
    walls: [],
    furniture: buildLotYard('lot'),
    lotVersion: LOT_LAYOUT_VERSION,
  };
}
