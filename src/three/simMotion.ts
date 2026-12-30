import { treadBeat } from './poolMotion';
import { isComputer } from '../engine/desks';
import * as THREE from 'three';
import { ALONE, burst, MANNERS, type Burst, type FaceId, type Urge } from './simFeelings';
import type { SimRig } from './simModel';
import type { SimEmotionId } from '../types/game';
import type { HandProp, TableItem } from './simProps';

/**
 * How people move: every activity is a pose that depends on time.
 *
 * Lengths are in "body units": an adult is 1:1, everybody else is scaled afterwards. The origin is the
 * floor between the feet, +z is where the Sim looks, +x is the side of the hand that does the work.
 */

const HIP_Y = 0.74;
const SPINE_Y = 0.76;
const THIGH = 0.35;
const SHIN = 0.33; // knee to ankle
const ANKLE_Y = 0.061; // ankle above the sole
const SHOULDER_Y = 1.185;
const UPPER_ARM = 0.235;
const FOREARM = 0.235;
const PELVIS_BOTTOM = 0.655;

export interface Spot {
  x: number;
  y: number;
  z: number;
}
interface Leg {
  x: number;
  y: number;
  z: number;
  knee: number;
  twist: number;
  foot: number;
}
interface Arm {
  x: number;
  z: number;
  elbow: number;
}
/** Index 1 is the side of the busy hand (+x), 0 the other one (-x) */
export interface Pose {
  bodyX: number;
  /** World units: how much the hips go up or down */
  bodyY: number;
  roll: number;
  sway: number;
  lean: number;
  twist: number;
  side: number;
  legs: [Leg, Leg];
  arms: [Arm, Arm];
  /** Where a hand has to be; the arm is solved from it. `chest`: moves along with the upper body */
  hands: [(Spot & { chest?: boolean }) | null, (Spot & { chest?: boolean }) | null];
  headYaw: number;
  headPitch: number;
  headRoll: number;
  prop: HandProp | null;
  /** Water or foam comes out of the prop */
  stream: boolean;
  item: TableItem | null;
  itemAt: Spot | null;
  /** How fast the body follows (higher = snappier) */
  rate: number;
  /** Arms that go round and round are not eased */
  spin: boolean;
  closeEyes: boolean;
  /** What the face does along with it */
  face?: FaceId;
}

export interface Seat {
  x: number;
  z: number;
  /** Height of the cushion */
  top: number;
  rot: number;
  back?: boolean;
  /** Height of the table in front */
  table?: number;
  /** Legs rest on the seat (chaise longue) */
  legsOut?: boolean;
  /** Somebody sits in front of a wide thing between the knees (drums, horse) */
  wide?: boolean;
}

const pair = (x: number, seat: Omit<Seat, 'x'>): Seat[] => [
  { x: -x, ...seat },
  { x, ...seat },
];
const HALF = Math.PI / 2;

/** Every place to sit, measured from the furniture models. The first free one is taken. */
export const SEATS: Record<string, Seat[]> = {
  sofa_modern: pair(0.41, { z: -0.02, top: 0.47, rot: 0, back: true }),
  sofa_lshape: [
    { x: 0.42, z: -0.47, top: 0.47, rot: 0, back: true },
    { x: -0.46, z: -0.52, top: 0.47, rot: 0, back: true, legsOut: true },
    { x: -0.02, z: -0.47, top: 0.47, rot: 0, back: true },
  ],
  armchair_fjord: [{ x: 0, z: -0.03, top: 0.45, rot: 0, back: true }],
  armchair_classic: [{ x: 0, z: -0.04, top: 0.5, rot: 0, back: true }],
  pouf_round: [{ x: 0, z: -0.02, top: 0.4, rot: 0 }],
  dining_chair: [{ x: 0, z: 0.01, top: 0.505, rot: 0, back: true }],
  bar_stool: [{ x: 0, z: 0, top: 0.505, rot: 0 }],
  loveseat: pair(0.37, { z: -0.02, top: 0.46, rot: 0, back: true }),
  garden_swing: pair(0.28, { z: -0.04, top: 0.505, rot: 0, back: true }),
  cafe_set: [
    { x: -0.62, z: 0, top: 0.472, rot: HALF, back: true, table: 0.758 },
    { x: 0.62, z: 0, top: 0.472, rot: -HALF, back: true, table: 0.758 },
  ],
  play_swing: pair(0.42, { z: 0, top: 0.46, rot: 0 }),
  picnic_table: [
    ...pair(0.42, { z: 0.47, top: 0.46, rot: Math.PI, table: 0.74 }),
    ...pair(0.42, { z: -0.47, top: 0.46, rot: 0, table: 0.74 }),
  ],
  toilet_classic: [{ x: 0, z: 0.09, top: 0.46, rot: 0 }],
  toilet_modern: [{ x: 0, z: 0.1, top: 0.48, rot: 0 }],
  toddler_potty: [{ x: 0, z: -0.15, top: 0.255, rot: 0 }],
  school_desk: [{ x: 0.14, z: 0.46, top: 0.443, rot: Math.PI, table: 0.77 }],
  desk_simple: [{ x: 0, z: 0.29, top: 0.475, rot: Math.PI, back: true, table: 0.77 }],
  desk_computer: [{ x: -0.1, z: 0.48, top: 0.505, rot: Math.PI, back: true, table: 0.8 }],
  desk_double: pair(0.5, { z: 0.28, top: 0.475, rot: Math.PI, back: true, table: 0.77 }),
  desk_corner: [{ x: 0.12, z: 0.12, top: 0.475, rot: (-3 * Math.PI) / 4, back: true, table: 0.77 }],
  outdoor_bench: pair(0.4, { z: 0.0, top: 0.475, rot: 0, back: true }),
  dresser_vanity: [{ x: 0, z: 0.36, top: 0.445, rot: Math.PI }],
  dining_table: pair(0.46, { z: 0.47, top: 0.475, rot: Math.PI, back: true, table: 0.78 }),
  patio_table: [
    { x: 0, z: 0.75, top: 0.47, rot: Math.PI, back: true, table: 0.77 },
    { x: 0, z: -0.75, top: 0.47, rot: 0, back: true, table: 0.77 },
    { x: 0.75, z: 0, top: 0.47, rot: -HALF, back: true, table: 0.77 },
    { x: -0.75, z: 0, top: 0.47, rot: HALF, back: true, table: 0.77 },
  ],
  piano_grand: [{ x: 0, z: 0.76, top: 0.525, rot: Math.PI, table: 0.86 }],
  chess_table: [
    { x: 0, z: 0.5, top: 0.47, rot: Math.PI, table: 0.78 },
    { x: 0, z: -0.5, top: 0.47, rot: 0, table: 0.78 },
  ],
  kids_play_table: pair(0.22, { z: 0.45, top: 0.323, rot: Math.PI, table: 0.54 }),
  kitchen_island: pair(0.45, { z: 0.56, top: 0.65, rot: Math.PI, table: 0.93 }),
  drum_kit: [{ x: -0.05, z: 0.43, top: 0.49, rot: Math.PI, wide: true }],
  fishing_spot: [{ x: 0, z: -0.1, top: 0.425, rot: 0 }],
  camp_log: pair(0.42, { z: 0, top: 0.41, rot: 0 }),
  rocking_horse: [{ x: -0.02, z: 0, top: 0.56, rot: HALF, wide: true }],
};

/** Single chairs that somebody can use at a table without chairs of its own */
export const LOOSE_CHAIRS = new Set(['dining_chair', 'bar_stool', 'pouf_round', 'armchair_classic', 'armchair_fjord']);

/** Where hands work: height above the floor, depth from the front edge, and how close one stands to that edge */
const WORK: Record<string, [number, number, number?]> = {
  kitchen_stove: [0.99, 0.3],
  kitchen_counter: [0.95, 0.24],
  kitchen_island: [0.95, 0.24],
  kitchen_corner: [0.95, 0.24],
  kitchen_sink_corner: [0.97, 0.28],
  fireplace_round: [0.5, 0.2, 0.3],
  coffee_bar: [1.0, 0.24],
  microwave_cabinet: [1.0, 0.2],
  kitchen_sink: [0.97, 0.28],
  vanity_sink: [0.96, 0.3],
  double_sink: [0.95, 0.28],
  kitchen_dishwasher: [0.62, 0.16],
  bbq_grill: [0.98, 0.3],
  fridge_smart: [1.12, 0.12],
  kitchen_tall_cabinet: [1.25, 0.12],
  bookshelf_tall: [1.25, 0.12],
  wall_shelf_books: [1.25, 0.12],
  office_shelf: [1.15, 0.12],
  wardrobe_oak: [1.2, 0.1],
  kids_wardrobe: [0.95, 0.1],
  dresser_chest: [0.82, 0.22],
  dresser_vanity: [0.85, 0.22],
  trash_container: [1.0, 0.12],
  dining_table: [0.8, 0.25],
  dining_table_long: [0.8, 0.22],
  patio_table: [0.8, 0.4],
  cafe_table: [0.8, 0.25],
  desk_open: [0.79, 0.24],
  desk_wide: [0.79, 0.24],
  table_round: [0.8, 0.25],
  table_glass: [0.8, 0.25],
  table_square: [0.8, 0.25],
  table_round_big: [0.8, 0.25],
  table_rect: [0.8, 0.25],
  table_marble: [0.8, 0.25],
  table_rect_long: [0.8, 0.25],
  coffee_table: [0.46, 0.25],
  side_table: [0.6, 0.35, 0.16],
  nightstand_lamp: [0.62, 0.35, 0.16],
  nightstand_simple: [0.62, 0.35, 0.16],
  mailbox: [1.05, 0.38, 0.05],
  plant_monstera: [0.75, 0.3, 0.32],
  vase_flowers: [0.62, 0.42, 0.08],
  fruit_bowl: [0.7, 0.42, 0.08],
  table_lamp: [0.62, 0.42, 0.08],
  laundry_basket: [0.6, 0.42, 0.08],
  doll_house: [0.45, 0.3, 0.16],
  toy_box: [0.5, 0.3, 0.16],
  garden_hedge: [0.85, 0.12],
  garden_tree: [1.2, 0.3, 0.1],
  flower_bed: [0.25, 0.14, 0.3],
  garden_planter: [0.35, 0.14, 0.3],
  garden_pot_herb: [0.4, 0.3, 0.16],
  bed_double: [0.6, 0.3, 0.12],
  bed_queen: [0.6, 0.3, 0.12],
  bed_single: [0.55, 0.3, 0.12],
  bed_child: [0.5, 0.3, 0.12],
  baby_crib: [0.62, 0.36, 0.12],
  baby_bassinet: [0.66, 0.4, 0.08],
  toilet_classic: [0.5, 0.35, 0.14],
  toilet_modern: [0.5, 0.35, 0.14],
  easel_art: [1.18, 0.34, 0.24],
  toddler_blocks: [0.08, 0.3, 0.05],
  globe_stand: [0.85, 0.42, 0.08],
  fireplace_hygge: [0.45, 0.12, 0.34],
  living_fireplace: [0.45, 0.12, 0.34],
  camp_fire: [0.4, 0.4, 0.34],
  guitar_stand: [0.7, 0.3, 0.3],
};
export const workSpot = (cid: string) => {
  const [y, depth, gap] = WORK[cid] ?? [0.85, 0.3];
  return { y, gap: gap ?? 0.27, reach: depth + (gap ?? 0.27) };
};

// ---------------------------------------------------------------------------------------------
// What is this Sim doing? One word for every way to move.
// ---------------------------------------------------------------------------------------------

export type Kind = string;

const BY_ID: Array<[RegExp, Kind]> = [
  [/^snowball/, 'snowball'],
  [/^waterball/, 'waterball'],
  [/^snowman/, 'snowbuild'],
  [/^snowangel/, 'snowangel'],
  [/^puddle/, 'jump'],
  [/^party_dance/, 'dance'],
  [/^party_waltz/, 'slowdance'],
  [/^party_kiss/, 'kiss'],
  [/^party_(vow|ring)/, 'vows'],
  [/^party_clap/, 'clap'],
  [/^party_cheer/, 'cheers'],
  [/^party_toast/, 'toast'],
  [/^party_punch/, 'punch'],
  [/^party_(snack|slice)/, 'snack'],
  [/^party_watch/, 'listen'],
  [/^party_cut/, 'cutcake'],
  [/^party_blow/, 'candles'],
  [/^wave_/, 'wave'],
  [/^ill_(tea|medicine)/, 'drink'],
  [/^ill_give_/, 'handover'],
  [/^doctor_exam/, 'examine'],
  [/^teach_walking/, 'cheeron'],
  [/^(teach_talking|soc_tod)/, 'teachtalk'],
  [/^(teach_imagination)/, 'storytime'],
  [/^(teach_potty)/, 'helplittle'],
  [/^teach_thinking/, 'blocks'],
  [/^lesson_potty/, 'toilet'],
  [/^lesson_thinking/, 'blocks'],
  [/^(lesson_talking|toddler_talk)/, 'prattle'],
  [/^lesson_/, 'floor'],
  [/^toddler_imagine/, 'prattle'],
  [/^(bubble_bath|bath_duck)/, 'bath'],
  [/^(rain_shower|sing_shower)/, 'shower'],
  [/^(float_pool|lie_mattress)/, 'float'],
  [/^pool_tread/, 'tread'],
  [/^pool_jump/, 'pooljump'],
  [/^pool_edge/, 'poolsit'],
  [/^dive_board/, 'dive'],
  [/^ride_slide/, 'poolslide'],
  [/^ride_ring/, 'ringfloat'],
  [/^skate_lake/, 'skate'],
  [/^fish_rod/, 'fishing'],
  [/^fry_/, 'marshmallow'],
  [/^walk_treadmill/, 'belt_walk'],
  [/^run_workout/, 'belt_run'],
  [/^(pushups)/, 'pushups'],
  [/^(stretch)/, 'stretch'],
  [/^do_yoga/, 'yoga'],
  [/^lift_weights/, 'weights'],
  [/^meditate_mat/, 'meditate'],
  [/^(phone_sofa)/, 'phone'],
  [/^(read_|lamp_arc|study_globe$)/, 'read'],
  [/^(drink_tea|tea_break|drink_juice|brew_tea)/, 'drink'],
  [/^(play_chess|study_chess|board_game|do_puzzles|play_solitaire)/, 'boardgame'],
  [/^(use_toilet|use_potty)/, 'toilet'],
  [/^(clean_toilet|clean_|scrub)/, 'scrub'],
  [/^(swing_relax|swing_ride)/, 'swing'],
  [/^slide_kids/, 'kidslide'],
  [/^biz_serve/, 'talk'],
  [/^venue_drink/, 'drink'],
  [/^venue_(cone|ice)/, 'cone'],
  [/^venue_brew/, 'brew'],
  [/^venue_(order|serve)/, 'talk'],
  [/^venue_listen/, 'listen'],
  [/^ride_horse/, 'ride'],
  [/^(play_drums|drum_practice)/, 'drums'],
  [/^(play_piano|practice_scales)/, 'piano'],
  [/^(play_guitar|compose_song|practice_guitar)/, 'guitar'],
  [/^(self_sing|karaoke)/, 'sing'],
  [/^serenade/, 'sing'],
  [/^(play_blocks|play_toys|play_sand)/, 'blocks'],
  [/^draw_crayons/, 'draw'],
  [/^(write_notes|study_)/, 'write'],
  [/^(make_bed)/, 'bedmake'],
  [/^(wipe_|repaint)/, 'wipe'],
  [
    /^(set_alarm|tidy_|fold_|organize_|pick_outfit|admire_12|admire_15|admire_16|load_|take_out|collect_mail|send_letter|change_look)/,
    'reach',
  ],
  [/^(wash_dishes)/, 'dishes'],
  [/^(wash_hands|wash_up)/, 'washhands'],
  [/^(skincare|makeup|get_ready)/, 'groom'],
  [/^dry_towel/, 'towel'],
  [/^(charm_mirror|mirror_pose)/, 'posing'],
  [/^practice_speech|^self_speech/, 'speech'],
  [/^(roast_marsh)/, 'marshmallow'],
  [/^(warm_)/, 'warmhands'],
  [/^(water_plant)/, 'water'],
  [/^(trim_hedge|tend_tree)/, 'trim'],
  [/^(hug_teddy)/, 'teddy'],
  [/^(toss_coin|make_wish|feed_birds|feed_ducks|venue_tip)/, 'toss'],
  [/^(smell_)/, 'smell'],
  [/^(quick_snack|snack_)/, 'snack'],
  [/^(make_smoothie|chop_salad|make_sandwich)/, 'chop'],
  [/^(make_latte|espresso|brew_coffee|heat_snack)/, 'brew'],
  [/^(mourn|recall)/, 'mourn'],
  [/^(self_jog)/, 'exercise'],
  [/^(repair_)/, 'repair'],
  [/^(fire_)/, 'extinguish'],
  [/^blow_candles/, 'candles'],
  [/^(pet_stroke|pet_feed|pet_bowl)/, 'petting'],
  [/^(self_breathe)/, 'breathe'],
  [/^talk_plant/, 'talk'],
  [/^unreachable/, 'puzzled'],
  [/^stumble/, 'stumble'],
  [/^spy/, 'spy'],
  [/^lie_in/, 'sleep'],
  [/^mood_vent/, 'vent'],
  [/^mood_cry/, 'cry'],
  [/^mood_calm/, 'breathe'],
  [/^mood_jump/, 'jump'],
  [/^mood_giggle/, 'giggle'],
  [/^mood_strut/, 'strut'],
  [/^mood_dream/, 'dream'],
  [/^mood_fidget/, 'fidget'],
  [/^mood_selftalk/, 'speech'],
];

export function kindOf(
  action: { id: string; animation: string; hobbyKind?: string; socialId?: string } | undefined,
  cid: string | undefined
): Kind {
  if (!action) return 'idle';
  const { id, animation: a, hobbyKind: h } = action;
  if (action.socialId) {
    if (/kiss/.test(action.socialId)) return 'kiss';
    if (/back_rub|massage/.test(action.socialId)) return 'backrub';
    if (/serenade/.test(action.socialId)) return 'sing';
    if (a === 'dance') return 'slowdance';
  }
  if (h === 'paint_easel') return 'paint';
  if (h === 'code_project') return 'type';
  if (h === 'writing') return isComputer(cid) ? 'type' : 'write';
  if (h === 'do_homework') return 'write';
  if (h === 'school_project') return 'draw';
  if (h === 'tend_garden') return 'water';
  if (h === 'plant_garden' || h === 'harvest_garden') return 'garden';
  if (h === 'help_homework' || h === 'mentor') return 'teach';
  for (const [re, kind] of BY_ID) if (re.test(id)) return kind;
  if (a === 'cook') {
    if (/_1_fridge/.test(id)) return 'reach';
    if (/_2_prep/.test(id)) return 'chop';
    if (/_4_serve/.test(id)) return 'serve';
    return 'stir';
  }
  if (a === 'sit' && cid && !SEATS[cid] && !cid.startsWith('bed_')) return 'floor';
  if (a === 'type' && !isComputer(cid)) return 'write';
  if (a === 'wash') return 'washhands';
  if (a === 'workout') return 'exercise';
  if (a === 'play') return cid && SEATS[cid] ? 'boardgame' : 'blocks';
  if (a === 'paint' && cid !== 'easel_art') return 'draw';
  return a;
}

/** Done while sitting on the seat of the furniture itself */
const SEATED = new Set([
  'fishing',
  'sit',
  'type',
  'write',
  'read',
  'phone',
  'drink',
  'boardgame',
  'toilet',
  'swing',
  'ride',
  'drums',
  'piano',
  'eat',
  'draw',
  'talk',
  'blocks',
  'relax',
]);
/** Things at these are done standing even though there is a seat */
export const sitsDown = (kind: Kind, cid: string): boolean => {
  if (kind === 'groom') return cid === 'dresser_vanity';
  if (kind === 'toss') return cid === 'outdoor_bench';
  if (!SEATED.has(kind)) return false;
  if (cid === 'rocking_horse') return kind === 'ride';
  if (cid.startsWith('toilet') || cid === 'toddler_potty') return kind === 'toilet';
  return true;
};
/** These do not come closer to the furniture than where they stand */
export const keepsPlace = (kind: Kind) =>
  /^(stumble|spy|vent|cry|jump|giggle|strut|dream|fidget|idle|floor|talk|speech|mourn|sing|dance|stargaze|listen|teach|toss|breathe|puzzled|exercise|weights|clap|cutcake|cheers|toast|punch|eat|drink|read|phone|snack|cone|candles|extinguish|warmhands|handover|examine)$/.test(
    kind
  );
export const onFloor = (kind: Kind) => /^(teachtalk|storytime|prattle)$/.test(kind) || kind === 'floor' || kind === 'blocks' || kind === 'meditate';

// ---------------------------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------------------------

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const frac = (v: number) => v - Math.floor(v);
const { sin, cos, max, min, PI, abs } = Math;
/** 0..1..0: a gesture that happens once every `every` seconds and lasts `len` */
export const pulse = (t: number, every: number, len: number, at = 0) => {
  const u = frac((t - at) / every) * every;
  return u < len ? sin((u / len) * PI) : 0;
};

/** Two bones that reach for a point: how the leg has to turn and bend so that the ankle gets there. */
function reachFor(a: number, b: number, dx: number, dy: number, dz: number) {
  const dist = clamp(Math.hypot(dx, dy, dz), abs(a - b) + 0.03, a + b - 0.004);
  const k = dist / (Math.hypot(dx, dy, dz) || 1);
  const [x, y, z] = [dx * k, dy * k, dz * k];
  const flex = PI - Math.acos(clamp((a * a + b * b - dist * dist) / (2 * a * b), -1, 1));
  const along = a + b * cos(flex);
  const out = Math.asin(clamp(x / along, -1, 1));
  let lift = Math.atan2(z, y) - Math.atan2(-b * sin(flex) || 0, -along * cos(out));
  while (lift > 1.9) lift -= 2 * PI;
  while (lift < -4.38) lift += 2 * PI;
  return { x: lift, z: out, flex };
}

const leg = (): Leg => ({ x: 0, y: 0, z: 0, knee: 0, twist: 0, foot: 0 });
const arm = (): Arm => ({ x: 0.03, z: 0, elbow: 0.16 });

function newPose(): Pose {
  return {
    bodyX: 0,
    bodyY: 0,
    roll: 0,
    sway: 0,
    lean: 0,
    twist: 0,
    side: 0,
    legs: [leg(), leg()],
    arms: [arm(), arm()],
    hands: [null, null],
    headYaw: 0,
    headPitch: 0,
    headRoll: 0,
    prop: null,
    stream: false,
    item: null,
    itemAt: null,
    rate: 9,
    spin: false,
    closeEyes: false,
  };
}

const sides = [-1, 1] as const;

/** Arm by angles: `lift` forwards, `out` sideways, `bend` in the elbow */
function setArm(p: Pose, i: 0 | 1, lift: number, out = 0.05, bend = 0.2) {
  p.arms[i].x = -lift;
  p.arms[i].z = sides[i] * out;
  p.arms[i].elbow = bend;
  p.hands[i] = null;
}
export const hand = (p: Pose, i: 0 | 1, x: number, y: number, z: number, chest = false) => {
  p.hands[i] = { x, y, z, chest };
};

/** Stands with the feet on given places while the hips go down by `drop` */
export function footing(
  p: Pose,
  scale: number,
  drop: number,
  feet: Array<{ x?: number; y?: number; z: number; pitch?: number }>,
  hipX = 0.1
) {
  p.bodyY = -drop * scale;
  feet.forEach((f, i) => {
    const l = p.legs[i];
    const s = reachFor(THIGH, SHIN, sides[i] * ((f.x ?? hipX) - hipX), (f.y ?? 0) + ANKLE_Y - (HIP_Y - drop), f.z);
    l.x = s.x;
    l.z = s.z;
    l.knee = s.flex;
    l.y = 0;
    l.twist = 0;
    l.foot = -(s.x + s.flex) + (f.pitch ?? 0);
  });
}

const HIP_X = 0.1;

/** Mood and character as the body shows them, each about -1..1 */
export interface Bearing {
  /** Chin and chest up, or everything hanging */
  up: number;
  /** Clenched and hasty, or loose */
  tense: number;
  /** Spring in the step */
  bounce: number;
  /** Swaying about, unsure on the feet */
  sway: number;
}

export interface Moment {
  t: number;
  /** Different for every Sim, so they do not move in step */
  seed: number;
  scale: number;
  /** Seconds since this activity began */
  since: number;
  seat: Seat | null;
  /** The pan on the stove as the cook sees it */
  pan: Spot | null;
  /** Height and distance of the work in front of a standing Sim, body units */
  work: { y: number; z: number };
  walk: { phase: number; speed: number; blend: number };
  age: string;
  gendered: boolean;
  watching: boolean;
  carry: 'none' | 'ingredients' | 'plate';
  sleep: { side: number; turning: number; breath: number; curled: boolean };
  canvas: number;
  /** How tall the other one is compared with this Sim */
  other: number;
  toddlerWalk: number;
  /** How this conversation goes, or how it is taken (simFeelings.ts) */
  manner?: string;
  /** What shows while nothing else is going on */
  feel?: SimEmotionId;
  urge?: Urge;
  /** A sudden feeling, 0..1 */
  burst?: { kind: Burst; u: number };
  /** What the body shows of the mood and the character */
  mood?: Bearing;
  /** Not well: a cough into the elbow or a hand on the belly, 0..1 */
  ail?: { kind: 'cough' | 'belly' | 'shiver' | 'hot'; u: number };
  /** Holds an umbrella while standing and walking */
  umbrella?: boolean;
  /** 0..1: how far a movement with an end has got */
  phase?: number;
}

// ---------------------------------------------------------------------------------------------
// Walking and running
// ---------------------------------------------------------------------------------------------

/** Length of a full step cycle (left + right) at a given speed, body units */
export const strideOf = (v: number) => clamp(0.6 + 0.36 * v, 0.7, 2.3);

function gait(p: Pose, m: Moment) {
  const { phase, speed, blend } = m.walk;
  const small = m.age === 'toddler';
  const old = m.age === 'elder';
  const run = smooth(3.2, 4.8, speed);
  const ground = 0.62 - 0.24 * run;
  const step = min(0.34 + 0.05 * run, (strideOf(speed) * ground) / 2) * blend * (small ? 0.8 : 1);
  const lift = (0.075 + 0.13 * run) * blend;
  const wide = small ? 0.045 : 0.0;
  const c = cos(2 * PI * phase);
  const s = sin(2 * PI * phase);
  const drop = (small ? 0.035 : 0.034) + 0.022 * cos(4 * PI * phase) * blend * (1 - 2 * run) + 0.025 * run;
  const feet = [0, 0.5].map((shift) => {
    const u0 = frac(phase + shift);
    if (u0 < ground) {
      const u = u0 / ground;
      const heel = smooth(0.62, 1, u) * blend;
      const strike = (1 - smooth(0, 0.18, u)) * blend * (1 - run);
      return { x: HIP_X + wide, z: step * (1 - 2 * u), y: 0.055 * heel, pitch: 0.6 * heel - 0.26 * strike };
    }
    const u = (u0 - ground) / (1 - ground);
    const e = u * u * (3 - 2 * u);
    return {
      x: HIP_X + wide,
      z: step * (2 * e - 1),
      y: 0.055 * (1 - u) * (1 - u) * blend + lift * sin(PI * min(1, u * 1.08)),
      pitch: mix(0.75, -0.26 * (1 - run), smooth(0, 0.8, u)) * blend,
    };
  });
  footing(p, m.scale, drop * max(blend, 0.35), feet);
  // The hips turn with the leading leg, the shoulders the other way, the head looks ahead
  p.roll = 0.09 * c * blend;
  p.twist = -(0.2 + 0.12 * run) * c * blend;
  p.headYaw = 0.1 * c * blend;
  p.lean = (0.035 + 0.1 * run + (old ? 0.1 : 0)) * blend;
  p.headPitch = -p.lean * 0.7;
  p.sway = s * (small ? max(0.03, 0.1 - (m.toddlerWalk - 1) * 0.02) : 0.018) * blend;
  p.side = -p.sway * 0.8;
  p.rate = 24;
  if (m.carry !== 'none') return carrying(p);
  const swing = (small ? 0.22 : 0.42 + 0.28 * run) * blend;
  sides.forEach((_, i) => {
    const back = (i === 0 ? c : -c) * swing;
    const front = max(0, -back) / (swing || 1);
    setArm(p, i as 0 | 1, -back + 0.06, small && m.toddlerWalk <= 2 ? 0.55 : 0.07, mix(0.24 + 0.28 * front, 1.45, run));
  });
  if (small && m.toddlerWalk <= 2) p.arms.forEach((a) => ((a.x -= 0.5), (a.elbow = 0.7)));
}

function carrying(p: Pose) {
  hand(p, 0, -0.13, 0.92, 0.28, true);
  hand(p, 1, 0.13, 0.92, 0.28, true);
}

// ---------------------------------------------------------------------------------------------
// Standing, sitting, kneeling
// ---------------------------------------------------------------------------------------------

/** Easy standing: the weight goes from one leg to the other */
export function stand(p: Pose, m: Moment, busy = false) {
  const w = sin(m.t * 0.42 + m.seed * 2.1);
  const k = busy ? 0.4 : 1;
  const breath = sin(m.t * 1.7 + m.seed);
  footing(p, m.scale, 0.008, [
    { x: HIP_X + 0.02, z: 0.012 + 0.02 * max(0, w) * k },
    { x: HIP_X + 0.02, z: 0.012 + 0.02 * max(0, -w) * k },
  ]);
  const rest = w > 0 ? p.legs[0] : p.legs[1];
  rest.knee += 0.14 * abs(w) * k;
  rest.x -= 0.07 * abs(w) * k;
  rest.foot -= 0.07 * abs(w) * k;
  p.sway = 0.018 * w * k;
  p.side = -0.035 * w * k;
  p.lean = 0.012 * breath + (m.age === 'elder' ? 0.1 : 0);
  p.headPitch = m.age === 'elder' ? -0.08 : 0;
  setArm(p, 0, 0.02 + 0.015 * breath, 0.07, 0.2);
  setArm(p, 1, 0.02 + 0.015 * breath, 0.07, 0.2);
}

/** Small things people do while they wait */
function idling(p: Pose, m: Moment) {
  stand(p, m);
  p.headYaw = 0.32 * sin(m.t * 0.33 + m.seed * 3) * smooth(0.2, 0.9, sin(m.t * 0.21 + m.seed)) + 0.05 * sin(m.t * 0.9 + m.seed);
  const slot = Math.floor(m.t / 9 + m.seed * 0.37);
  const u = frac(m.t / 9 + m.seed * 0.37) * 9;
  const on = smooth(1.5, 2.2, u) * (1 - smooth(6.4, 7.2, u));
  if (on < 0.02 || m.age === 'toddler') return;
  const dice = Math.abs(Math.floor(sin(slot * 12.9 + m.seed * 7.7) * 1000));
  const pick = dice % 5;
  // Most of the time it is the mood that shows, or what the body asks for
  const own = m.age === 'elder' && m.feel === 'excited' ? undefined : m.urge && dice % 2 === 0 ? ALONE[m.urge] : m.feel && dice % 10 < 7 ? ALONE[m.feel] : undefined;
  if (own) return own[Math.floor(dice / 10) % own.length](p, m, on);
  if (pick === 0) {
    // Hands on the hips
    sides.forEach((s, i) => mixHand(p, i as 0 | 1, s * 0.17, 0.86, 0.06, on));
  } else if (pick === 1 && m.age !== 'child') {
    // Arms crossed
    mixHand(p, 0, 0.12, 1.02, 0.15, on);
    mixHand(p, 1, -0.12, 1.05, 0.17, on);
  } else if (pick === 2) {
    mixHand(p, 1, 0.07, 1.36, 0.14, on);
    p.headPitch += 0.08 * on;
  } else if (pick === 3) {
    // Looks at the watch
    mixHand(p, 0, -0.02, 1.08, 0.24, on);
    p.headPitch += 0.34 * on;
    p.headYaw *= 1 - on;
  }
}

/** Brings a hand towards a place, `u` of the way from hanging down */
export function mixHand(p: Pose, i: 0 | 1, x: number, y: number, z: number, u: number) {
  const s = sides[i];
  hand(p, i, mix(s * 0.22, x, u), mix(0.74, y, u), mix(0.06, z, u), true);
}

/** A place straight ahead of a Sim: height above the floor and distance in world units */
const front = (p: Pose, m: Moment, y: number, dist: number): Spot => ({ x: 0, y: (y - p.bodyY) / m.scale, z: dist / m.scale });

const seatY = (seat: Seat, scale: number) => seat.top + 0.008 - PELVIS_BOTTOM * scale;

function sitting(p: Pose, m: Moment, o: { lean?: number; cross?: boolean; hands?: boolean } = {}) {
  const seat = m.seat!;
  p.bodyY = seatY(seat, m.scale);
  const hip = HIP_Y + p.bodyY / m.scale;
  const gap = hip - SHIN - ANKLE_Y;
  const down = Math.asin(clamp(gap / THIGH, -0.35, 0.29));
  const dangling = gap - sin(max(0, down)) * THIGH > 0.05;
  const breath = sin(m.t * 1.5 + m.seed);
  sides.forEach((s, i) => {
    const l = p.legs[i];
    l.x = -HALF + down;
    l.knee = HALF - down - (dangling && !seat.table ? 0.12 + 0.08 * sin(m.t * 1.3 + i * 2 + m.seed) : 0);
    l.y = s * (seat.wide ? 0.5 : m.gendered ? 0.03 : 0.12);
    l.foot = dangling ? 0.35 : 0;
    if (seat.legsOut) {
      l.x = -HALF - 0.02;
      l.knee = 0.12;
      l.foot = 0.25;
      l.y = s * 0.05;
    }
  });
  if (o.cross && !seat.legsOut && !dangling && m.scale >= 0.9) {
    // One leg over the other
    const [a, b] = m.seed % 2 < 1 ? [0, 1] : [1, 0];
    p.legs[a].x -= 0.3;
    p.legs[a].y = -sides[a] * 0.24;
    p.legs[a].knee = 1.42;
    p.legs[a].foot = 0.3 + 0.12 * sin(m.t * 1.1);
    p.legs[b].y = -sides[b] * 0.04;
  }
  p.lean = o.lean ?? (seat.back && !seat.table ? -0.13 : 0.03);
  p.lean += 0.012 * breath;
  p.headPitch = -p.lean * 0.8;
  if (o.hands !== false) {
    // Hands rest on the thighs
    const y = HIP_Y - 0.23 * sin(down) + 0.085;
    hand(p, 0, -0.115, y, 0.23);
    hand(p, 1, 0.115, y, 0.23);
  }
}

/** Cross-legged on the floor */
function floorSit(p: Pose, m: Moment, lean = 0.05) {
  p.bodyY = (0.035 - PELVIS_BOTTOM) * m.scale;
  sides.forEach((s, i) => {
    const l = p.legs[i];
    l.x = -1.42;
    l.y = s * 0.92;
    l.knee = i === 0 ? 2.2 : 2.3;
    l.twist = s * (i === 0 ? 1.45 : 1.3);
    l.foot = 0.4;
  });
  p.lean = lean + 0.015 * sin(m.t * 1.5 + m.seed);
  hand(p, 0, -0.27, HIP_Y + 0.07, 0.2);
  hand(p, 1, 0.27, HIP_Y + 0.07, 0.2);
}

/** Down on one knee */
export function kneeling(p: Pose, m: Moment, lean = 0.4) {
  const drop = 0.33;
  footing(p, m.scale, drop, [{ z: 0.3 }, { z: 0 }]);
  const l = p.legs[1];
  l.x = 0.06;
  l.z = 0;
  l.knee = 1.5;
  l.foot = -0.5;
  p.lean = lean;
  p.headPitch = 0.1;
}
/** The floor in the coordinates of a body that went down */
const floorY = (p: Pose, m: Moment) => -p.bodyY / m.scale;

/** Stands at a worktop; leans over if it is far away */
function atWork(p: Pose, m: Moment) {
  stand(p, m, true);
  const y = clamp(m.work.y, 0.45, 1.6);
  const z = clamp(m.work.z, 0.22, 0.62);
  p.lean += clamp((z - 0.36) * 0.9 + (0.95 - y) * 0.75, 0, 0.75);
  p.headPitch = clamp(0.38 - p.lean * 0.5 + (0.95 - y) * 0.2, -0.3, 0.5);
  return { y, z };
}

// ---------------------------------------------------------------------------------------------
// Every activity
// ---------------------------------------------------------------------------------------------

type Move = (p: Pose, m: Moment) => void;

const lying: Move = (p, m) => {
  const { side, turning, breath, curled } = m.sleep;
  const right = max(0, side);
  const left = max(0, -side);
  [right, left].forEach((u, i) => {
    p.legs[i].x = -0.04 - u * 0.26;
    p.legs[i].knee = 0.08 + u * 0.46;
    p.legs[i].foot = 0.35;
  });
  // One hand on the belly, the other one beside the body
  const up = breath * 0.006;
  hand(p, 0, mix(-0.24, -0.02, right), mix(0.76, 0.98, right), mix(0.02, 0.15 + up, right), true);
  hand(p, 1, mix(0.24, 0.02, left), mix(0.76, 0.98, left), mix(0.02, 0.15 + up, left), true);
  p.bodyY = breath * 0.004 + turning * 0.004;
  p.roll = side * 0.26;
  p.sway = side * 0.01;
  if (curled) {
    // Knees drawn up so a toddler fits inside the crib instead of poking through its end
    p.legs.forEach((l) => ((l.x = -0.95), (l.knee = 1.45)));
  }
  p.closeEyes = true;
};

const gestures = (p: Pose, m: Moment, size = 1) => {
  // Speaks for a while, then listens
  const talking = smooth(-0.25, 0.25, sin(m.t * 0.7 + m.seed * 1.9));
  const a = sin(m.t * 2.6 + m.seed);
  const b = sin(m.t * 3.4 + m.seed * 2);
  const g = talking * size;
  hand(p, 1, mix(0.2, 0.17 + 0.07 * a, g), mix(0.76, 1.02 + 0.09 * b, g), mix(0.08, 0.3 + 0.05 * a, g), true);
  hand(p, 0, mix(-0.2, -0.16 - 0.06 * b, g * 0.75), mix(0.76, 0.98 + 0.08 * a, g * 0.75), mix(0.08, 0.27, g * 0.75), true);
  p.headPitch += 0.07 * sin(m.t * (talking > 0.5 ? 2.6 : 3.8)) * (talking > 0.5 ? 0.6 : pulse(m.t, 2.6, 1.2, m.seed));
  p.headRoll = 0.05 * sin(m.t * 0.8 + m.seed);
  p.twist += 0.05 * a * g;
};

const reading: Move = (p, m) => {
  p.prop = 'book';
  hand(p, 0, -0.12, 0.98, 0.27, true);
  const page = pulse(m.t, 7, 0.9, m.seed);
  hand(p, 1, 0.12 - 0.16 * page, 0.98 + 0.1 * page, 0.27, true);
  p.headPitch = 0.42 - p.lean * 0.4;
  p.headYaw = 0.07 * sin(m.t * 1.6);
};

/** Something between the table and the mouth */
const sip = (m: Moment, every: number, len: number) => smooth(0.05, 0.75, pulse(m.t, every, len, m.seed));

const MOVES: Record<Kind, Move> = {
  idle: idling,
  walk: gait,
  sleep: lying,

  // ---- sitting ----
  sit(p, m) {
    if (!m.seat) return idling(p, m);
    sitting(p, m, { cross: m.seed % 3 < 1.6 });
    const seat = m.seat;
    if (seat.back && !seat.table && m.scale > 0.8 && m.seed % 3 > 1) {
      // One arm lies easily beside the body
      hand(p, 1, 0.24, HIP_Y + 0.14, 0.14);
    }
    p.headYaw = 0.12 * sin(m.t * 0.5 + m.seed);
    if (m.watching) {
      p.headYaw = 0.03 * sin(m.t * 0.7);
      const laugh = pulse(m.t, 11, 1.4, m.seed * 3);
      p.lean += 0.05 * laugh * sin(m.t * 14);
      p.headPitch -= 0.12 * laugh;
    }
  },
  phone(p, m) {
    if (m.seat) sitting(p, m, { cross: true });
    else stand(p, m);
    p.prop = 'phone';
    hand(p, 1, 0.06, 1.06, 0.25, true);
    hand(p, 0, -0.02 + 0.015 * sin(m.t * 9), 1.0 + 0.02 * abs(sin(m.t * 5)), 0.26, true);
    p.headPitch = 0.42;
  },
  read(p, m) {
    if (m.seat) sitting(p, m, { cross: true });
    else stand(p, m, true);
    reading(p, m);
  },
  drink(p, m) {
    if (m.seat) sitting(p, m, { cross: true });
    else stand(p, m);
    p.prop = 'mug';
    const u = sip(m, 5.5, 2.4);
    hand(p, 1, mix(0.13, 0.04, u), mix(1.0, 1.32, u), mix(0.26, 0.19, u), true);
    p.headPitch += -0.14 * u;
  },
  toilet(p, m) {
    sitting(p, m, { lean: 0.22 });
    p.headPitch = 0.12;
    const look = pulse(m.t, 8, 2.5, m.seed);
    p.headYaw = 0.3 * look;
  },
  swing(p, m) {
    sitting(p, m, { lean: -0.05 });
    // Legs forwards on the way up, back on the way down
    p.legs.forEach((l) => ((l.knee = 1.1 - 0.45 * sin(m.t * 2.1)), (l.foot = 0.3)));
    hand(p, 0, -0.1, HIP_Y + 0.09, 0.18);
    hand(p, 1, 0.1, HIP_Y + 0.09, 0.18);
    p.headPitch = -0.05;
  },
  ride(p, m) {
    sitting(p, m, { lean: 0.12 });
    p.legs.forEach((l, i) => ((l.x = -1.05), (l.y = sides[i] * 0.45), (l.knee = 1.0), (l.foot = 0.1)));
    hand(p, 0, -0.07, 0.98, 0.26);
    hand(p, 1, 0.07, 0.98, 0.26);
    p.lean += 0.12 * sin(m.t * 4.2 + 1.2);
  },
  type(p, m) {
    if (!m.seat) return MOVES.phone(p, m);
    sitting(p, m, { lean: 0.09 });
    const key = front(p, m, m.seat.table! + 0.035, 0.39);
    const pause = pulse(m.t, 9, 2, m.seed) > 0.1;
    sides.forEach((s, i) => {
      const tap = pause ? 0 : abs(sin(m.t * (11 + i * 1.7) + i)) * 0.022;
      hand(p, i as 0 | 1, s * 0.085 + 0.018 * sin(m.t * 2.3 + i), key.y + tap, key.z);
    });
    // Now and then the right hand takes the mouse
    if (pause) hand(p, 1, 0.21, key.y, key.z + 0.03);
    p.headPitch = 0.06 + 0.12 * pulse(m.t, 6, 1, m.seed);
  },
  write(p, m) {
    if (!m.seat) return reading(p, m);
    sitting(p, m, { lean: 0.2 });
    const top = front(p, m, m.seat.table! + 0.03, 0.36);
    p.prop = 'pencil';
    const line = frac(m.t / 3.2);
    hand(p, 1, 0.02 + 0.13 * line + 0.012 * sin(m.t * 17), top.y + 0.05 + 0.006 * sin(m.t * 13), top.z);
    hand(p, 0, -0.14, top.y + 0.02, top.z - 0.02);
    p.item = 'paper';
    p.itemAt = { x: 0.02, y: top.y - 0.028, z: top.z + 0.05 };
    p.headPitch = 0.34 - 0.3 * pulse(m.t, 12, 2.4, m.seed);
  },
  draw(p, m) {
    MOVES.write(p, m);
    if (!m.seat) return;
    const r = p.hands[1]!;
    r.x = 0.03 + 0.09 * sin(m.t * 2.6);
    r.z += 0.04 * cos(m.t * 3.7);
    p.headRoll = 0.12 * sin(m.t * 0.6);
  },
  boardgame(p, m) {
    if (!m.seat?.table) {
      // At a low table one sits on the floor, at a high one stands
      const low = m.work.y * m.scale < 0.6;
      if (low) floorSit(p, m, 0.2);
      else atWork(p, m);
      const u = smooth(0.1, 0.6, pulse(m.t, 5, 1.8, m.seed));
      const y = m.work.y - p.bodyY / m.scale + 0.04;
      hand(p, 1, mix(0.18, 0.02, u), y + 0.3 * u * (1 - u), mix(0.26, 0.4, u));
      hand(p, 0, -0.17, y, 0.28);
      p.headPitch = 0.3;
      return;
    }
    sitting(p, m, { lean: 0.12 });
    const top = front(p, m, m.seat.table! + 0.03, 0.36);
    // Thinks with the chin in the hand, then makes a move
    const u = smooth(0.1, 0.6, pulse(m.t, 6.5, 2.2, m.seed));
    hand(p, 1, mix(0.17, 0.02, u), top.y + 0.02 + 0.1 * u * (1 - u) * 4, mix(top.z - 0.08, top.z + 0.05, u));
    hand(p, 0, -0.04, 1.32, 0.12, true);
    p.headPitch = 0.3;
    p.headRoll = 0.07;
  },
  eat(p, m) {
    const u = sip(m, 3.4, 1.5);
    p.item = 'plate';
    p.prop = 'fork';
    if (m.seat?.table) {
      sitting(p, m, { lean: 0.14 });
      const top = front(p, m, m.seat.table! + 0.005, 0.36);
      p.itemAt = { x: 0, y: top.y, z: top.z };
      hand(p, 0, -0.16, top.y + 0.02, top.z - 0.04);
      hand(p, 1, mix(0.07, 0.06, u), mix(top.y + 0.1, 1.27, u), mix(top.z - 0.05, 0.25, u));
      p.headPitch = 0.26 - 0.16 * u;
      p.lean += 0.06 * u;
      return;
    }
    if (m.seat) sitting(p, m, { lean: 0.02 });
    else stand(p, m);
    p.itemAt = { x: -0.07, y: 0.985, z: 0.29 };
    hand(p, 0, -0.1, 0.97, 0.28);
    hand(p, 1, mix(0.06, 0.05, u), mix(1.09, 1.34, u), mix(0.28, 0.25, u));
    p.headPitch = 0.26 - 0.16 * u;
  },
  cone(p, m) {
    if (m.seat) sitting(p, m);
    else stand(p, m);
    p.prop = 'cone';
    const u = sip(m, 3.2, 1.7);
    hand(p, 1, mix(0.14, 0.035, u), mix(1.06, 1.31, u), mix(0.27, 0.2, u), true);
    p.headPitch = 0.08 * u + 0.04 * sin(m.t * 8) * u;
  },
  snack(p, m) {
    stand(p, m);
    p.prop = 'fruit';
    const u = sip(m, 2.8, 1.5);
    hand(p, 1, mix(0.15, 0.03, u), mix(1.02, 1.34, u), mix(0.26, 0.17, u), true);
    p.headPitch = 0.06 * sin(m.t * 9) * (1 - u);
  },
  piano(p, m) {
    if (!m.seat) return MOVES.sing(p, m);
    sitting(p, m, { lean: 0.1 });
    const key = front(p, m, 0.88, 0.4);
    sides.forEach((s, i) => {
      const run = sin(m.t * (0.9 + i * 0.35) + i * 2 + m.seed);
      hand(p, i as 0 | 1, s * 0.17 + 0.11 * run, key.y + 0.028 * abs(sin(m.t * (7.5 + i * 1.3))), key.z);
    });
    p.sway = 0.03 * sin(m.t * 1.5);
    p.twist = 0.06 * sin(m.t * 0.9);
    p.headPitch = 0.16 + 0.08 * sin(m.t * 3);
    p.headRoll = 0.06 * sin(m.t * 1.5);
  },
  drums(p, m) {
    if (!m.seat) return MOVES.dance(p, m);
    sitting(p, m, { lean: 0.08 });
    p.prop = 'sticks';
    const y = front(p, m, 0.76, 0.4).y;
    sides.forEach((s, i) => {
      const hit = abs(sin(m.t * 5.2 + i * HALF));
      const far = sin(m.t * 0.8 + i * 2) > 0.55 ? 1 : 0;
      hand(p, i as 0 | 1, s * (0.17 + 0.12 * far), y + 0.05 + 0.15 * hit + 0.18 * far, 0.23 + 0.04 * far);
    });
    p.legs[1].foot = 0.18 * max(0, sin(m.t * 5.2));
    p.headPitch = 0.12 + 0.1 * sin(m.t * 5.2);
    p.rate = 20;
  },
  relax: (p, m) => MOVES.sit(p, m),
  relaxing(p, m) {
    stand(p, m);
    p.closeEyes = true;
    p.headPitch = 0.2;
    p.headRoll = 0.1 * sin(m.t * 0.8);
  },

  // ---- on the floor ----
  floor(p, m) {
    floorSit(p, m);
    p.headYaw = 0.12 * sin(m.t * 0.6 + m.seed);
  },
  meditate(p, m) {
    floorSit(p, m, 0);
    p.arms.forEach(() => 0);
    p.bodyY += 0.004 * sin(m.t * 1.2);
    p.headPitch = 0.05;
    p.closeEyes = true;
  },
  blocks(p, m) {
    if (m.seat?.table) {
      sitting(p, m, { lean: 0.18 });
      const top = front(p, m, m.seat.table! + 0.08, 0.36);
      sides.forEach((s, i) =>
        hand(p, i as 0 | 1, s * (0.12 + 0.05 * sin(m.t * 1.7 + i)), top.y + 0.09 * abs(sin(m.t * 1.7 + i * 1.4)), top.z)
      );
    } else {
      floorSit(p, m, 0.42);
      const y = floorY(p, m) + 0.09;
      sides.forEach((s, i) =>
        hand(
          p,
          i as 0 | 1,
          s * (0.13 + 0.06 * sin(m.t * 1.6 + i)),
          y + 0.13 * abs(sin(m.t * 1.6 + i * 1.4)),
          0.42 + 0.05 * cos(m.t * 1.2 + i)
        )
      );
    }
    p.headPitch = 0.3;
    p.headYaw = 0.14 * sin(m.t * 1.6);
  },
  garden(p, m) {
    kneeling(p, m, 0.5);
    const y = max(floorY(p, m) + 0.06, m.work.y + floorY(p, m));
    p.prop = 'trowel';
    const dig = sin(m.t * 3.6);
    hand(p, 1, 0.08, y + 0.1 + 0.05 * dig, 0.42 + 0.04 * cos(m.t * 3.6));
    hand(p, 0, -0.14, y + 0.05, 0.4 + 0.02 * dig);
    p.headPitch = 0.22;
  },
  snowbuild(p, m) {
    // First on the knee by the big ball, then on the feet for the rest; `phase` says how far it has got
    const u = m.phase ?? 0;
    const beat = m.t * 5;
    if (u < 0.32) kneeling(p, m, 0.45);
    else {
      stand(p, m, true);
      p.lean = u < 0.6 ? 0.34 : 0.16;
    }
    const low = u < 0.32 ? floorY(p, m) : 0;
    const y = (u < 0.32 ? 0.16 + 0.26 * (u / 0.32) : u < 0.6 ? 0.72 : 0.98) / m.scale + low;
    const z = min(0.5, (u < 0.32 ? 0.42 : 0.5) / m.scale);
    // Pats it from both sides in turn
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * (0.13 + 0.05 * max(0, sin(beat + i * PI))), min(y, 1.45) + 0.05 * sin(beat * 0.5 + i), z));
    p.headPitch = 0.16;
    p.rate = 14;
  },
  snowangel(p, m) {
    // On the back (the viewport tips it over): arms and legs sweep the snow aside
    const u = 0.5 - 0.5 * cos(m.t * 3);
    sides.forEach((s, i) => {
      setArm(p, i as 0 | 1, 0, 0.35 + 1.9 * u, 0.04);
      p.legs[i].z = s * (0.03 + 0.36 * u);
      p.legs[i].foot = 0.35;
    });
    p.headRoll = 0.06 * sin(m.t * 0.9);
    p.rate = 14;
  },
  petting(p, m) {
    kneeling(p, m, 0.42);
    const y = floorY(p, m);
    hand(p, 1, 0.05, y + 0.36 + 0.02 * sin(m.t * 5), 0.42 + 0.09 * sin(m.t * 2.5));
    hand(p, 0, -0.12, HIP_Y - 0.02, 0.3);
    p.headPitch = 0.12;
    p.headRoll = 0.1 * sin(m.t * 0.9);
  },
  scrub(p, m) {
    kneeling(p, m, 0.45);
    const y = max(floorY(p, m) + 0.05, m.work.y + floorY(p, m));
    p.prop = 'cloth';
    hand(p, 1, 0.04 + 0.13 * sin(m.t * 5.5), y + 0.03, 0.42 + 0.06 * cos(m.t * 5.5));
    hand(p, 0, -0.16, y + 0.04, 0.34);
    p.headPitch = 0.2;
  },
  repair(p, m) {
    kneeling(p, m, 0.28);
    p.prop = 'hammer';
    const hit = max(0, sin(m.t * 6));
    hand(p, 1, 0.08, floorY(p, m) + 0.4 + 0.2 * hit, 0.34);
    hand(p, 0, -0.1, floorY(p, m) + 0.36, 0.42);
    p.headPitch = 0.18;
    p.rate = 18;
  },

  // ---- kitchen ----
  chop(p, m) {
    const { y, z } = atWork(p, m);
    p.item = 'board';
    p.itemAt = { x: 0, y, z };
    p.prop = 'knife';
    const go = frac(m.t / 4.5);
    const cut = abs(sin(m.t * 9));
    hand(p, 1, 0.12 - 0.1 * go, y + 0.075 + 0.05 * cut, z - 0.12);
    hand(p, 0, -0.1 - 0.02 * go, y + 0.06, z - 0.02);
  },
  stir(p, m) {
    const { y, z } = atWork(p, m);
    p.prop = 'spoon';
    const pan = m.pan;
    const at = pan && abs(pan.x) < 0.4 && pan.z > 0.1 ? pan : { x: 0.08, y, z };
    const a = m.t * 3.4;
    const taste = smooth(0.1, 0.7, pulse(m.t, 9, 2, m.seed));
    // The pan stands to the left of whoever looks at the stove
    const px = clamp(at.x, -0.16, 0.2);
    hand(
      p,
      1,
      mix(px + 0.05 + 0.05 * cos(a), 0.06, taste),
      mix(at.y + 0.2, 1.3, taste),
      mix(min(at.z, 0.46) - 0.02 + 0.04 * sin(a), 0.22, taste)
    );
    hand(p, 0, -0.22, 0.86, 0.12);
    p.headPitch -= 0.12 * taste;
  },
  brew(p, m) {
    const { y, z } = atWork(p, m);
    p.prop = 'mug';
    const u = 0.5 + 0.5 * sin(m.t * 1.3);
    hand(p, 1, 0.1, y + 0.08 + 0.05 * u, z - 0.08);
    hand(p, 0, -0.12 + 0.03 * sin(m.t * 2.2), y + 0.14 + 0.1 * (1 - u), z - 0.02);
  },
  serve(p, m) {
    const { y, z } = atWork(p, m);
    const u = smooth(0.3, 1.4, m.since);
    p.item = 'plate';
    p.itemAt = { x: 0, y: mix(1.0, y + 0.01, u), z: mix(0.28, z, u) };
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.12, p.itemAt!.y + 0.02, p.itemAt!.z - 0.03));
  },
  reach(p, m) {
    const { y, z } = atWork(p, m);
    const a = m.t * 1.5 + m.seed;
    hand(p, 1, 0.12 + 0.08 * sin(a), y + 0.12 * sin(a * 0.8), z * (0.75 + 0.25 * sin(a * 1.3)));
    hand(p, 0, -0.13 + 0.05 * sin(a * 0.9), y - 0.03 + 0.1 * cos(a * 0.7), z * (0.75 - 0.2 * sin(a * 1.3)));
    p.twist = 0.1 * sin(a);
    p.headYaw = 0.12 * sin(a);
  },
  wipe(p, m) {
    const { y, z } = atWork(p, m);
    p.prop = 'cloth';
    hand(p, 1, 0.02 + 0.2 * sin(m.t * 3), y + 0.03, z + 0.05 * cos(m.t * 6));
    hand(p, 0, -0.18, y + 0.02, z - 0.14);
    p.twist = 0.08 * sin(m.t * 3);
  },
  dishes(p, m) {
    const { y, z } = atWork(p, m);
    p.prop = 'cloth';
    p.item = 'plate';
    p.itemAt = { x: -0.06, y: y + 0.05, z };
    hand(p, 0, -0.14, y + 0.07, z - 0.03);
    hand(p, 1, -0.02 + 0.05 * cos(m.t * 6), y + 0.11, z - 0.03 + 0.045 * sin(m.t * 6));
  },

  // ---- bathroom ----
  bath(p, m) {
    // Lies back in the water, head and shoulders above it (small ones sit upright)
    const seat = m.seat!;
    p.bodyY = seatY(seat, m.scale);
    p.lean = -mix(0.05, 0.92, smooth(0.5, 0.95, m.scale)) + 0.012 * sin(m.t * 1.3);
    p.headPitch = -p.lean * 0.62;
    p.legs.forEach((l, i) => {
      l.x = -HALF - 0.16 - 0.05 * sin(m.t * 0.6 + i * 2.4);
      l.knee = 0.42 + 0.1 * sin(m.t * 0.6 + i * 2.4);
      l.y = sides[i] * 0.05;
      l.foot = 0.1;
    });
    const wash = smooth(-0.2, 0.3, sin(m.t * 0.45 + m.seed));
    if (m.scale > 0.8) {
      // An arm on the rim, the other one spreads foam over it
      hand(p, 0, -0.36, floorY(p, m) + 0.6, -0.12);
      hand(p, 1, mix(0.36, -0.2, wash), floorY(p, m) + mix(0.6, 0.62, wash), mix(-0.12, 0.04 + 0.08 * sin(m.t * 2.4), wash));
      p.closeEyes = wash < 0.3;
    } else {
      sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.16, floorY(p, m) + 0.5 / m.scale + 0.09 * abs(sin(m.t * 3.5 + i)), 0.26));
    }
  },
  shower(p, m) {
    stand(p, m, true);
    const body = smooth(-0.15, 0.15, sin(m.t * 0.7 + m.seed));
    sides.forEach((s, i) => {
      const a = m.t * 6 + i * 2;
      // Shampoo in the hair, then the arms and the chest
      hand(
        p,
        i as 0 | 1,
        s * mix(0.09, -0.1, body) + 0.03 * sin(a),
        mix(1.6, 1.05, body) + 0.04 * cos(a),
        mix(0.02, 0.17, body) + 0.03 * sin(a),
        true
      );
    });
    p.headPitch = mix(0.12, -0.25, body);
    p.closeEyes = true;
  },
  washhands(p, m) {
    const { y, z } = atWork(p, m);
    const face = /^(child|teen|adult|young_adult|elder|toddler)$/.test(m.age) ? smooth(0.1, 0.6, pulse(m.t, 6, 1.8, m.seed)) : 0;
    const r = m.t * 7;
    hand(p, 0, mix(-0.035, -0.05, face), mix(y + 0.06, 1.38, face), mix(z - 0.03 + 0.025 * sin(r), 0.24, face));
    hand(p, 1, mix(0.035, 0.05, face), mix(y + 0.08, 1.38, face), mix(z - 0.03 - 0.025 * sin(r), 0.24, face));
    p.lean += 0.12 * face;
  },
  groom(p, m) {
    if (m.seat) sitting(p, m, { lean: 0.05 });
    else stand(p, m, true);
    p.lean += 0.04;
    p.prop = 'hairbrush';
    const u = frac(m.t / 1.6);
    hand(p, 1, 0.2, mix(1.62, 1.36, u), mix(0.07, 0.05, u), true);
    hand(p, 0, -0.1, 1.36, 0.13, true);
    p.headRoll = -0.1;
    p.headYaw = 0.22 * sin(m.t * 0.8);
  },
  towel(p, m) {
    stand(p, m, true);
    p.prop = 'cloth';
    const a = m.t * 5;
    hand(p, 1, 0.1 + 0.05 * sin(a), 1.5 + 0.08 * cos(a), 0.06, true);
    hand(p, 0, -0.1 + 0.05 * sin(a), 1.44 + 0.08 * sin(a), 0.06, true);
    p.headPitch = 0.18;
  },
  posing(p, m) {
    stand(p, m);
    const n = Math.floor(m.t / 2.4) % 3;
    if (n === 0) sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.17, 0.86, 0.05, true));
    else if (n === 1) {
      hand(p, 0, -0.17, 0.86, 0.05, true);
      hand(p, 1, 0.12, 1.56, 0.04, true);
    } else hand(p, 1, 0.05, 1.33, 0.16, true);
    p.twist = 0.28 * sin(m.t * 1.3);
    p.headYaw = -0.25 * sin(m.t * 1.3);
    p.headRoll = 0.1 * cos(m.t * 1.3);
  },

  // ---- making things ----
  paint(p, m) {
    stand(p, m, true);
    p.prop = 'brush';
    // Dabs with the brush, steps back a little to have a look
    const look = smooth(0.15, 0.7, pulse(m.t, 8.5, 2.4, m.seed));
    const y = clamp(m.canvas / m.scale, 0.95, 1.5);
    const a = m.t * 1.1 + m.seed;
    const stroke = m.t * 5.2;
    hand(
      p,
      1,
      mix(0.02 + 0.16 * sin(a) + 0.03 * sin(stroke), 0.24, look),
      mix(y + 0.15 * sin(a * 0.73) + 0.03 * cos(stroke), 0.96, look),
      mix(m.work.z - 0.17, 0.24, look)
    );
    hand(p, 0, -0.17, 0.98, 0.22, true);
    p.item = null;
    p.twist = 0.12 * (1 - look);
    p.lean += 0.07 * (1 - look) - 0.05 * look;
    p.headPitch = clamp((1.4 - y) * 0.5, -0.1, 0.25);
    p.headRoll = 0.16 * look;
  },
  guitar(p, m) {
    if (m.seat) sitting(p, m);
    else stand(p, m);
    p.prop = 'guitar';
    hand(p, 1, 0.1, 0.94 + 0.055 * sin(m.t * 8.5), 0.25, true);
    const chord = Math.floor(m.t / 1.2) % 3;
    hand(p, 0, -0.22 - 0.045 * chord, 1.03 + 0.014 * chord, 0.24, true);
    p.headPitch = 0.16 + 0.06 * sin(m.t * 4.2);
    p.headYaw = -0.2;
    p.sway += 0.02 * sin(m.t * 2.1);
  },
  sing(p, m) {
    stand(p, m);
    p.prop = 'mic';
    hand(p, 1, 0.03, 1.27, 0.19, true);
    const a = smooth(-0.1, 0.4, sin(m.t * 0.9));
    hand(p, 0, mix(-0.2, -0.36, a), mix(0.8, 1.2, a), mix(0.1, 0.3, a), true);
    p.headPitch = -0.14 + 0.07 * sin(m.t * 2.2);
    p.sway = 0.04 * sin(m.t * 2.2);
    p.side = -0.04 * sin(m.t * 2.2);
  },
  bedmake(p, m) {
    const { y } = atWork(p, m);
    p.lean = max(p.lean, 0.55);
    const a = sin(m.t * 1.8);
    hand(p, 0, -0.2 + 0.12 * a, y + 0.06 + 0.05 * abs(a), 0.55);
    hand(p, 1, 0.2 + 0.12 * a, y + 0.06 + 0.05 * abs(a), 0.55);
    p.twist = 0.16 * a;
  },
  water(p, m) {
    stand(p, m, true);
    p.prop = 'can';
    p.stream = true;
    p.lean += 0.12;
    hand(p, 1, 0.1 + 0.08 * sin(m.t * 0.9), 0.93, 0.3);
    p.headPitch = 0.38;
  },
  trim(p, m) {
    stand(p, m, true);
    p.prop = 'shears';
    const cut = abs(sin(m.t * 5));
    const x = 0.14 * sin(m.t * 0.7);
    hand(p, 1, x + 0.05, clamp(m.work.y, 0.85, 1.3), 0.3);
    hand(p, 0, x - 0.05 - 0.05 * cut, clamp(m.work.y, 0.85, 1.3) - 0.02, 0.29);
    p.headPitch = 0.16;
    p.rate = 16;
  },
  teddy(p, m) {
    stand(p, m);
    p.prop = 'teddy';
    hand(p, 0, 0.07, 1.0, 0.25, true);
    hand(p, 1, -0.07, 1.05, 0.25, true);
    p.twist = 0.18 * sin(m.t * 1.8);
    p.headPitch = 0.2;
    p.headRoll = 0.16;
  },
  toss(p, m) {
    if (m.seat) sitting(p, m, { lean: 0.08 });
    else stand(p, m);
    const u = pulse(m.t, 2.6, 0.9, m.seed);
    hand(p, 1, 0.15, 0.95 + 0.38 * u, 0.2 + 0.2 * u, true);
    hand(p, 0, -0.06, 1.0, 0.2, true);
    p.headPitch = 0.16 - 0.1 * u;
  },
  smell(p, m) {
    stand(p, m, true);
    const u = 0.5 + 0.5 * sin(m.t * 1.1);
    p.lean = 0.45 + 0.12 * u;
    p.headPitch = 0.1;
    hand(p, 0, -0.1, 0.92, 0.36);
    hand(p, 1, 0.12, 0.94, 0.36);
    p.closeEyes = u > 0.6;
  },
  marshmallow(p, m) {
    if (m.scale > 0.8) kneeling(p, m, 0.12);
    else stand(p, m);
    p.prop = 'marshmallow';
    hand(p, 1, 0.08, 0.98 + 0.03 * sin(m.t * 1.1), 0.34);
    hand(p, 0, -0.1, 0.84, 0.28);
    p.headPitch = 0.14;
  },
  warmhands(p, m) {
    stand(p, m);
    const rub = smooth(-0.1, 0.2, sin(m.t * 0.8));
    sides.forEach((s, i) =>
      hand(p, i as 0 | 1, s * mix(0.13, 0.02, rub), 1.0 + 0.02 * s * sin(m.t * 9) * rub, mix(0.38, 0.26, rub), true)
    );
    p.headPitch = 0.12;
  },
  extinguish(p, m) {
    stand(p, m, true);
    p.prop = 'extinguisher';
    p.stream = true;
    p.lean = -0.06;
    hand(p, 1, 0.08 + 0.14 * sin(m.t * 2.4), 1.0, 0.32);
    hand(p, 0, 0.02 + 0.1 * sin(m.t * 2.4), 0.88, 0.26);
    p.twist = 0.12 * sin(m.t * 2.4);
  },
  candles(p, m) {
    stand(p, m, true);
    const blow = smooth(0.4, 0.9, pulse(m.t, 3, 1.8));
    p.lean = 0.2 + 0.3 * blow;
    p.headPitch = -0.05;
    hand(p, 0, -0.14, 0.86, 0.3);
    hand(p, 1, 0.14, 0.86, 0.3);
  },
  mourn(p, m) {
    stand(p, m);
    hand(p, 0, 0.02, 0.86, 0.17, true);
    hand(p, 1, -0.02, 0.89, 0.19, true);
    p.headPitch = 0.42;
    p.headYaw = 0;
  },
  // ---- moods ----
  stumble(p, m) {
    // Trips, waves both arms about, then pulls the clothes straight
    const u = clamp(m.since / 1.1, 0, 1);
    const fall = smooth(0, 0.35, u) * (1 - smooth(0.6, 1, u));
    stand(p, m, true);
    footing(p, m.scale, 0.02 + 0.13 * fall, [
      { x: HIP_X, z: 0.3 * fall },
      { x: HIP_X + 0.04, z: -0.3 * fall, y: 0.12 * fall, pitch: 0.7 * fall },
    ]);
    p.lean = 0.62 * fall;
    p.headPitch = -0.35 * fall + 0.3 * smooth(1.1, 1.6, m.since);
    p.sway = 0.1 * sin(m.t * 13) * fall;
    sides.forEach((_, i) => setArm(p, i as 0 | 1, 1.1 * fall + 0.7 * sin(m.t * 15 + i * 2.4) * fall, 0.1 + 1.0 * fall, 0.3));
    if (u >= 1) sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.13, 0.95 + 0.05 * sin(m.t * 9), 0.16, true));
    p.rate = 17;
  },
  spy(p, m) {
    // Arms crossed, leaning in, tapping with the foot
    stand(p, m, true);
    hand(p, 0, 0.12, 1.02, 0.15, true);
    hand(p, 1, -0.12, 1.05, 0.17, true);
    p.lean += 0.09;
    p.headPitch = 0.06;
    p.headYaw = 0.1 * sin(m.t * 0.7);
    p.headRoll = 0.12;
    p.legs[1].foot -= 0.28 * max(0, sin(m.t * 6.5));
  },
  vent(p, m) {
    // Stamps, shakes the fists and shouts at the ceiling
    const beat = frac(m.t * 0.9);
    const n = Math.floor(m.t * 0.9) % 2;
    const up = smooth(0, 0.45, beat) * (1 - smooth(0.62, 0.74, beat));
    footing(p, m.scale, 0.03, [
      { x: HIP_X + 0.04, z: 0.04, y: n === 0 ? 0.17 * up : 0 },
      { x: HIP_X + 0.04, z: 0.04, y: n === 1 ? 0.17 * up : 0 },
    ]);
    const shake = 0.05 * sin(m.t * 17);
    if (frac(m.t / 7) < 0.6) sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.24, 1.18 + shake * s, 0.27, true));
    else sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.3, 1.62 + shake, 0.12, true));
    p.lean = 0.08 + 0.05 * up;
    p.headPitch = frac(m.t / 7) < 0.6 ? 0.12 : -0.32;
    p.headYaw = 0.16 * sin(m.t * 5);
    p.rate = 18;
  },
  cry(p, m) {
    stand(p, m, true);
    const sob = pulse(m.t, 1.5, 0.75, m.seed);
    hand(p, 0, -0.055, 1.44, 0.17, true);
    hand(p, 1, 0.055, 1.44, 0.17, true);
    p.lean = 0.2 + 0.05 * sob;
    p.headPitch = 0.42 + 0.08 * sob;
    p.bodyY += 0.012 * sob;
    p.side += 0.03 * sin(m.t * 0.6);
    p.closeEyes = true;
  },
  snowball: (p, m) => throwing(p, m, 'snowball'),
  waterball: (p, m) => throwing(p, m, 'waterball'),
  jump(p, m) {
    const u = frac(m.t * 1.35);
    const air = max(0, sin(PI * smooth(0.22, 0.86, u)));
    const squat = (1 - smooth(0, 0.24, u)) + smooth(0.84, 1, u);
    footing(p, m.scale, 0.02 + 0.09 * squat, [
      { x: HIP_X + 0.02, z: 0, pitch: 0.5 * air },
      { x: HIP_X + 0.02, z: 0, pitch: 0.5 * air },
    ]);
    p.bodyY += 0.2 * air;
    sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.5 + 2.3 * air, 0.25, 0.35));
    p.headPitch = -0.15 * air;
    p.roll = 0.25 * sin(m.t * 1.1);
    p.rate = 20;
  },
  giggle(p, m) {
    stand(p, m, true);
    const ha = abs(sin(m.t * 8.5)) * smooth(0.1, 0.5, 0.5 + 0.5 * sin(m.t * 0.9 + m.seed));
    hand(p, 0, -0.06, 0.96, 0.15, true);
    hand(p, 1, 0.05, 1.42 - 0.02 * ha, 0.19, true);
    p.lean = 0.12 + 0.08 * ha;
    p.bodyY += 0.014 * ha;
    p.headPitch = 0.1 - 0.14 * ha;
    p.headRoll = 0.08 * sin(m.t * 1.3);
    p.rate = 18;
  },
  strut(p, m) {
    stand(p, m);
    const n = Math.floor(m.t / 3) % 2;
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.18, 0.87, 0.04, true));
    if (n) hand(p, 1, 0.2, 1.42 + 0.03 * sin(m.t * 6), 0.24, true);
    p.lean = -0.08;
    p.headPitch = -0.12 + 0.08 * sin(m.t * 2);
    p.twist = 0.2 * sin(m.t * 0.9);
  },
  dream(p, m) {
    stand(p, m);
    hand(p, 0, 0.03, 1.13, 0.17, true);
    hand(p, 1, -0.03, 1.17, 0.19, true);
    p.sway = 0.05 * sin(m.t * 1.1);
    p.side = -0.06 * sin(m.t * 1.1);
    p.headRoll = 0.2 * sin(m.t * 0.55);
    p.headPitch = -0.2;
    p.closeEyes = frac(m.t / 6) < 0.3;
  },
  fidget(p, m) {
    // Hops over the cracks in the floor, balances on one foot
    const n = Math.floor(m.t / 2.6) % 3;
    if (n === 1) {
      const u = abs(sin(m.t * 4));
      footing(p, m.scale, 0.03, [
        { x: HIP_X, z: 0 },
        { x: HIP_X + 0.02, z: -0.1, y: 0.24, pitch: 0.5 },
      ]);
      p.bodyY += 0.07 * u;
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.1, 1.2 + 0.2 * sin(m.t * 5 + i), 0.15));
      p.sway = 0.07 * sin(m.t * 3);
    } else {
      stand(p, m);
      sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.16, 1.02 + 0.13 * abs(sin(m.t * 3.4 + i * 1.57)), 0.27, true));
      p.headPitch = -0.14 * sin(m.t * 6.8);
    }
    p.rate = 16;
  },
  puzzled(p, m) {
    stand(p, m);
    hand(p, 1, 0.12, 1.55, 0.02, true);
    p.headYaw = 0.5 * sin(m.t * 2.4);
  },

  // ---- sport ----
  belt_walk: gait,
  belt_run: gait,
  exercise(p, m) {
    // Jumping jacks, then squats
    if (frac(m.t / 9) < 0.55) {
      const u = 0.5 - 0.5 * cos(m.t * 7);
      footing(p, m.scale, 0.02 + 0.03 * sin(m.t * 14) ** 2 - 0.05 * sin(m.t * 7) ** 2, [
        { x: HIP_X + 0.17 * u, z: 0 },
        { x: HIP_X + 0.17 * u, z: 0 },
      ]);
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.05, 0.15 + 2.5 * u, 0.15));
      p.rate = 20;
    } else {
      const u = 0.5 - 0.5 * cos(m.t * 2.6);
      footing(p, m.scale, 0.02 + 0.27 * u, [
        { x: HIP_X + 0.05, z: 0.06 * u },
        { x: HIP_X + 0.05, z: 0.06 * u },
      ]);
      p.lean = 0.55 * u;
      p.headPitch = -0.4 * u;
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.2 + 1.7 * u, 0.02, 0.1));
      p.rate = 16;
    }
  },
  weights(p, m) {
    footing(p, m.scale, 0.03, [
      { x: HIP_X + 0.05, z: 0.01 },
      { x: HIP_X + 0.05, z: 0.01 },
    ]);
    p.prop = 'dumbbells';
    const press = frac(m.t / 12) > 0.5;
    sides.forEach((s, i) => {
      const u = 0.5 - 0.5 * cos(m.t * 2.6 + (press ? 0 : i * PI));
      if (press) hand(p, i as 0 | 1, s * mix(0.25, 0.2, u), mix(1.22, 1.62, u), 0.05, true);
      else setArm(p, i as 0 | 1, 0.1 * u, 0.06, 0.15 + 2.0 * u);
    });
    p.lean = -0.03;
  },
  pushups(p, m) {
    // The body lies face down (the viewport tips it over); arms carry it
    const u = m.sleep.turning; // 0 up, 1 down
    const tilt = mix(0.34, 0.12, u);
    const h = SHOULDER_Y * sin(tilt) + 0.05;
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.26, SHOULDER_Y - h * sin(tilt), h * cos(tilt)));
    p.legs.forEach((l) => (l.foot = -0.25));
    p.headPitch = -0.3;
    p.rate = 22;
  },
  stretch(p, m) {
    const n = frac(m.t / 15) * 3;
    const u = 0.5 - 0.5 * cos(frac(n) * 2 * PI);
    footing(p, m.scale, 0.012, [
      { x: HIP_X + 0.07, z: 0 },
      { x: HIP_X + 0.07, z: 0 },
    ]);
    if (n < 1) {
      // Touch the toes
      p.lean = 1.5 * u;
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.1 + 1.35 * u, 0.02, 0.08));
    } else {
      // Bend to the side, the arm over the head
      const s = n < 2 ? 1 : -1;
      p.side = -0.42 * u * s;
      const top = s > 0 ? 0 : 1;
      setArm(p, top, 0.1, 0.1 + 2.75 * u, 0.25);
      hand(p, (1 - top) as 0 | 1, sides[1 - top] * 0.17, 0.86, 0.05, true);
    }
    p.rate = 7;
  },
  yoga(p, m) {
    const n = Math.floor(m.t / 7) % 4;
    const b = 0.01 * sin(m.t * 1.6);
    p.rate = 4.5;
    if (n === 1 || n === 3) {
      // Tree: one foot against the other knee, palms together overhead
      const up = n === 1 ? 0 : 1;
      footing(p, m.scale, 0.005, [{ z: 0 }, { z: 0 }]);
      const l = p.legs[up];
      l.x = -0.85;
      l.y = sides[up] * 1.25;
      l.knee = 2.15;
      l.twist = sides[up] * 0.25;
      l.foot = 0.5;
      sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.03, 1.63 + b, 0.02, true));
      p.sway = 0.012 * sin(m.t * 1.3);
    } else if (n === 2) {
      // Warrior
      footing(p, m.scale, 0.14, [{ z: 0.36 }, { z: -0.38, pitch: 0.35 }]);
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.03, 1.52 + b * 3, 0.04));
      p.roll = 0.35;
      p.twist = -0.1;
      p.headYaw = -0.2;
    } else {
      // Breathe in, arms up; breathe out, arms down
      footing(p, m.scale, 0.005, [{ z: 0 }, { z: 0 }]);
      const u = 0.5 - 0.5 * cos(m.t * 1.4);
      sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.05, 0.1 + 2.85 * u, 0.1));
      p.headPitch = -0.25 * u;
    }
  },
  swim(p, m) {
    // Breaststroke, head above the water: pull, draw up the legs, kick, glide
    const u = (m.t / 2.6) % 1;
    const at = (a: number, b: number) => smooth(a, b, u);
    // Hands: together in front -> wide -> under the chin -> to the front again
    const wide = at(0.05, 0.3) * (1 - at(0.3, 0.48));
    const chin = at(0.25, 0.48) * (1 - at(0.52, 0.72));
    sides.forEach((s, i) =>
      hand(p, i as 0 | 1, s * (0.15 + 0.3 * wide - 0.06 * chin), 1.65 - 0.27 * wide - 0.47 * chin, 0.13 + 0.03 * wide + 0.09 * chin, true)
    );
    // Legs: heels to the seat with the knees out, then round and together
    const draw = at(0.3, 0.55) * (1 - at(0.58, 0.72));
    const kick = at(0.55, 0.66) * (1 - at(0.68, 0.84));
    // Tucks up to turn at the wall
    const tuck = m.phase ?? 0;
    p.legs.forEach((l, i) => {
      l.x = -0.45 * draw - 1.3 * tuck;
      l.z = sides[i] * (0.6 * draw + 0.32 * kick);
      l.knee = 0.06 + 1.75 * max(draw, tuck);
      l.foot = 0.95 - 0.8 * draw;
    });
    p.lean = -0.16 * chin;
    p.headPitch = -0.85 + 0.12 * chin;
    p.rate = 14;
  },
  tread(p, m) {
    // Upright in deep water: the legs pedal, the hands stroke the water, now and then a wave or a splash
    const { wave, slap } = treadBeat(m.t, m.seed);
    const w = m.t * 3.4;
    sides.forEach((s, i) => {
      const c = w + i * PI;
      const l = p.legs[i];
      l.x = -0.5 + 0.36 * sin(c);
      l.z = s * 0.2;
      l.knee = 0.95 + 0.5 * sin(c + 1.3);
      l.foot = 0.5;
      const k = m.t * 2.6 + i * 0.4;
      hand(p, i as 0 | 1, s * (0.4 + 0.1 * sin(k)), 1.06 + 0.025 * cos(k * 2), 0.24 + 0.07 * cos(k), true);
    });
    if (wave > 0.01) hand(p, 1, mix(0.4, 0.3 + 0.13 * sin(m.t * 7.5), wave), mix(1.06, 1.72, wave), mix(0.24, 0.08, wave), true);
    if (slap > 0.01) {
      const push = sin((m.t + m.seed * 5.3 - 3.5) * ((2 * PI) / 0.6)) * slap;
      sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.2, 1.12 + 0.07 * push, 0.34 + 0.13 * push, true));
    }
    p.lean = 0.1 - 0.06 * wave;
    p.side = 0.04 * sin(w * 0.5);
    p.headPitch = -0.1;
    p.headRoll = 0.05 * sin(m.t * 0.8);
    p.rate = 12;
  },
  ringfloat(p, m) {
    // Hangs in a swimming ring, the arms lie on it
    sides.forEach((s, i) => {
      const c = m.t * 1.9 + i * PI;
      p.legs[i].x = -0.55 + 0.25 * sin(c);
      p.legs[i].z = s * 0.1;
      p.legs[i].knee = 0.75 + 0.3 * sin(c + 1.2);
      p.legs[i].foot = 0.5;
      hand(p, i as 0 | 1, s * (0.36 + 0.02 * sin(m.t + i)), 1.17 + (m.scale < 0.6 ? 0.06 : 0), 0.17, true);
    });
    p.lean = -0.06;
    p.headPitch = -0.12;
    p.headRoll = 0.08 * sin(m.t * 0.6 + m.seed);
    p.rate = 6;
  },
  fishing(p, m) {
    // The rod out over the water; now and then something tugs at it and it goes up with a jerk
    if (m.seat) sitting(p, m);
    else stand(p, m);
    p.prop = 'rod';
    const tug = pulse(m.t, 13, 2.6, m.seed * 4);
    const pull = tug * (0.5 + 0.5 * sin(m.t * 15));
    const idle = 0.012 * sin(m.t * 0.9 + m.seed);
    hand(p, 1, 0.1, 0.99 + idle + 0.12 * tug + 0.03 * pull, 0.32 - 0.07 * tug, true);
    hand(p, 0, -0.02, 0.96 + idle + 0.1 * tug, 0.2 - 0.03 * tug + 0.02 * sin(m.t * 9) * tug, true);
    p.lean -= 0.12 * tug;
    p.headPitch = 0.1 - 0.05 * tug;
    p.headYaw = (1 - tug) * 0.22 * sin(m.t * 0.23 + m.seed * 3);
  },
  skate(p, m) {
    // Long strokes to the side, first one leg and then the other, the arms swing against them
    const w = m.t * 3.1 + m.seed * 2;
    const push = [max(0, sin(w)) ** 1.2, max(0, -sin(w)) ** 1.2];
    footing(p, m.scale, 0.09, push.map((u) => ({ x: HIP_X + 0.3 * u, z: 0.1 - 0.34 * u, y: 0.07 * u * u, pitch: 0.35 * u })));
    p.sway = 0.07 * sin(w);
    p.side = -0.05 * sin(w);
    p.lean = 0.26;
    p.headPitch = -0.16;
    p.twist = 0.18 * sin(w);
    sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.12 + (i ? 1 : -1) * 0.55 * sin(w), 0.3, 0.45));
    p.rate = 12;
  },
  poolready(p, m) {
    // On the edge: swings the arms back and bends the knees
    const u = m.phase ?? 0;
    const drop = 0.13 * sin(u * PI);
    footing(p, m.scale, 0.01 + drop, [{ z: 0.02 }, { z: 0.02 }]);
    const back = sin(min(1, u * 1.35) * PI);
    sides.forEach((_, i) => setArm(p, i as 0 | 1, mix(0.1, 1.9, smooth(0.7, 1, u)) - 0.85 * back, 0.14, 0.25));
    p.lean = 0.05 + 0.3 * back;
    p.headPitch = 0.12;
    p.rate = 12;
  },
  hop(p, m) {
    // Feet first, the arms fly up
    const u = m.phase ?? 0;
    p.legs.forEach((l, i) => {
      l.x = -0.5 * sin(u * PI) - 0.1 * i;
      l.knee = 0.9 * sin(u * PI) + 0.1;
      l.foot = 0.4;
    });
    sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.7 + 0.5 * u, 0.7 + 0.5 * sin(u * PI), 0.3));
    p.headPitch = 0.1;
    p.rate = 16;
  },
  pooljump(p, m) {
    // A bomb: knees to the chest, arms around them
    const u = m.phase ?? 0;
    const tuck = smooth(0.12, 0.42, u);
    p.legs.forEach((l, i) => {
      l.x = -0.25 - 1.75 * tuck;
      l.z = sides[i] * 0.03;
      l.knee = 0.35 + 1.75 * tuck;
      l.foot = 0.35;
    });
    if (tuck < 0.4) sides.forEach((_, i) => setArm(p, i as 0 | 1, 2.4, 0.35, 0.2));
    else sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.1, 0.86, 0.4));
    p.lean = 0.42 * tuck;
    p.headPitch = 0.12 * tuck;
    p.rate = 18;
  },
  dive(p, m) {
    // Stretched out, hands first
    const u = m.phase ?? 0;
    const bend = sin(min(1, u * 1.6) * PI);
    p.legs.forEach((l) => {
      l.x = -0.55 * bend;
      l.knee = 0.1 + 0.25 * bend;
      l.foot = 0.9;
    });
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.05, 1.78, 0.02, true));
    p.lean = 0.5 * bend;
    p.headPitch = 0.3;
    p.rate = 18;
  },
  climbstep(p, m) {
    // Up the rungs, hands on the rails
    const c = (m.phase ?? 0) * 2 * PI;
    sides.forEach((s, i) => {
      const up = max(0, sin(c + i * PI));
      p.legs[i].x = -0.95 * up;
      p.legs[i].knee = 1.25 * up;
      p.legs[i].foot = -0.2 * up;
      hand(p, i as 0 | 1, s * 0.28, 1.12 + 0.12 * sin(c + (1 - i) * PI), 0.3, true);
    });
    p.lean = 0.16;
    p.headPitch = -0.15;
    p.rate = 14;
  },
  slidesit(p, m) {
    // Sits down at the top, then the arms go up
    const u = m.phase ?? 0;
    p.bodyY = mix(0, 0.03 - PELVIS_BOTTOM * m.scale, u);
    p.legs.forEach((l, i) => {
      l.x = -(HALF - 0.12) * u;
      l.z = sides[i] * 0.04;
      l.knee = 0.25 * u;
      l.foot = 0.3;
    });
    const wild = u >= 1 ? 1 : 0;
    sides.forEach((s, i) =>
      wild ? hand(p, i as 0 | 1, s * (0.36 + 0.05 * sin(m.t * 9 + i)), 1.62, 0.1, true) : hand(p, i as 0 | 1, s * 0.28, 0.98, 0.12, true)
    );
    p.lean = -0.12 * u;
    p.headPitch = 0.05;
    p.rate = 10;
  },
  climbout(p, m) {
    // Hands on the stone, pushes up, a knee over the rim, and stands
    const u = m.phase ?? 0;
    const pull = smooth(0.18, 0.7, u);
    const knee = smooth(0.42, 0.62, u) * (1 - smooth(0.78, 1, u));
    const stand2 = smooth(0.72, 1, u);
    p.legs[0].x = -0.3 * (1 - pull) - 0.15 * knee;
    p.legs[0].knee = 0.5 * (1 - stand2);
    p.legs[0].foot = 0.7 * (1 - stand2);
    p.legs[1].x = -1.75 * knee - 0.2 * (1 - pull);
    p.legs[1].knee = 1.95 * knee + 0.4 * (1 - pull);
    // The rim comes down along the body while it rises
    const rim = mix(1.13, 0.2, pull);
    if (stand2 < 0.45) sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.25, max(0.52, rim + 0.09), 0.3));
    else sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.15, 0.12, 0.25));
    p.lean = 0.75 * smooth(0.25, 0.55, u) * (1 - stand2);
    p.headPitch = -0.35 * smooth(0.25, 0.55, u) * (1 - stand2);
    p.rate = 13;
  },
  poolsit(p, m) {
    // On the rim with the legs in the water, which kick now and then
    p.bodyY = 0.004 - PELVIS_BOTTOM * m.scale;
    const kick = pulse(m.t + m.seed * 3, 7, 2.6, 4.2);
    sides.forEach((s, i) => {
      const c = m.t * (kick > 0.05 ? 7 : 1.5) + i * PI;
      p.legs[i].x = -HALF + 0.14 - 0.14 * kick * max(0, sin(c));
      p.legs[i].y = s * (m.gendered ? 0.03 : 0.1);
      p.legs[i].knee = HALF - 0.3 - (0.09 + 0.5 * kick) * sin(c);
      p.legs[i].foot = 0.35;
    });
    const talk = pulse(m.t, 9, 2.6, m.seed * 4);
    hand(p, 0, -0.24, 0.72, -0.1);
    if (talk > 0.02) hand(p, 1, mix(0.24, 0.26, talk), mix(0.72, 1.2 + 0.05 * sin(m.t * 5), talk), mix(-0.1, 0.24, talk));
    else hand(p, 1, 0.24, 0.72, -0.1);
    p.lean = -0.14 + 0.02 * sin(m.t * 1.2);
    p.headPitch = 0.1;
    p.headYaw = 0.35 * sin(m.t * 0.4 + m.seed);
    p.rate = 7;
  },
  float(p, m) {
    // Stretched out on an air mattress: a hand under the head, the other one trails in the water
    hand(p, 0, -0.11, 1.42, -0.1, true);
    setArm(p, 1, 0.02 + 0.08 * sin(m.t * 0.8), 0.62 + 0.08 * sin(m.t * 0.6), 0.15);
    p.legs[0].x = -0.72 + 0.04 * sin(m.t * 0.7);
    p.legs[0].knee = 1.35;
    p.legs[0].foot = 0.1;
    p.legs[1].z = 0.06;
    p.legs[1].knee = 0.08;
    p.legs[1].foot = 0.5;
    p.headPitch = 0.18;
    p.closeEyes = sin(m.t * 0.3 + m.seed) > -0.3;
    p.rate = 4;
  },
  dance(p, m) {
    const b = m.t * 6.2;
    const n = Math.floor(m.t / 5 + m.seed) % 3;
    const s1 = sin(b / 2);
    footing(p, m.scale, 0.04 + 0.022 * cos(b), [
      { x: HIP_X + 0.05, z: 0.03, y: 0.05 * max(0, s1) },
      { x: HIP_X + 0.05, z: 0.03, y: 0.05 * max(0, -s1) },
    ]);
    p.bodyX = 0.045 * s1;
    p.sway = 0.05 * s1;
    p.side = -0.12 * s1;
    p.roll = 0.18 * sin(b / 2 + 0.6);
    p.twist = -0.3 * sin(b / 2 + 0.6);
    p.headPitch = 0.07 * cos(b);
    p.headRoll = 0.07 * s1;
    sides.forEach((s, i) => {
      const c = sin(b / 2 + i * PI);
      if (n === 0) hand(p, i as 0 | 1, s * 0.22, 1.02 + 0.09 * c, 0.24 + 0.05 * c, true);
      else if (n === 1) hand(p, i as 0 | 1, s * 0.24 + 0.08 * s1, 1.52 + 0.06 * c, 0.1, true);
      else setArm(p, i as 0 | 1, 0.35 + 0.35 * c, 0.75 + 0.25 * c, 1.1);
    });
    p.rate = 14;
  },

  // ---- together ----
  talk(p, m) {
    if (m.seat) sitting(p, m);
    else stand(p, m);
    gestures(p, m);
  },
  wave(p, m) {
    stand(p, m);
    hand(p, 1, 0.4 + 0.12 * sin(m.t * 7.5), 1.66, 0.12, true);
    p.headRoll = 0.06;
  },
  /** Down on one knee with open arms: come to me! */
  cheeron(p, m) {
    kneeling(p, m, 0.22);
    const s = sin(m.t * 3.2);
    sides.forEach((k, i) => hand(p, i as 0 | 1, k * (0.26 + 0.03 * s), 0.98 + 0.03 * s, 0.46, true));
    p.headPitch = 0.22 + 0.05 * s;
  },
  helplittle(p, m) {
    kneeling(p, m, 0.4);
    const s = sin(m.t * 1.8);
    sides.forEach((k, i) => hand(p, i as 0 | 1, k * 0.14, 0.94 + 0.03 * s * k, 0.42, true));
    p.headPitch = 0.25 + 0.04 * s;
  },
  teachtalk(p, m) {
    floorSit(p, m, 0.16);
    gestures(p, m, 0.9);
    p.headPitch += 0.2;
  },
  storytime(p, m) {
    floorSit(p, m, 0.1);
    reading(p, m);
    // Looks up from the book at the listener now and then
    p.headPitch *= 1 - pulse(m.t, 6, 1.8, m.seed);
  },
  /** A little one sitting on the floor and telling something with both hands */
  prattle(p, m) {
    floorSit(p, m, 0.02);
    gestures(p, m, 1.2);
    p.headPitch -= 0.14;
    p.bodyY += 0.006 * abs(sin(m.t * 4.2));
  },
  listen(p, m) {
    stand(p, m);
    p.headPitch = 0.06 * sin(m.t * 4) * pulse(m.t, 3.4, 1.4, m.seed);
    p.headRoll = 0.07;
    if (m.seed % 2 < 1) {
      hand(p, 0, 0.1, 1.0, 0.17, true);
      hand(p, 1, -0.02, 1.18, 0.2, true);
    }
  },
  teach(p, m) {
    stand(p, m);
    gestures(p, m, 0.8);
    hand(p, 1, 0.14 + 0.05 * sin(m.t * 1.7), 1.06 + 0.06 * sin(m.t * 2.3), 0.36, true);
    p.headPitch = 0.14;
  },
  speech(p, m) {
    stand(p, m);
    gestures(p, m, 1.25);
    p.headPitch -= 0.06;
    p.lean -= 0.03;
  },
  /** Hand in hand, eye to eye */
  vows(p, m) {
    stand(p, m, true);
    const s = 0.012 * sin(m.t * 1.3);
    hand(p, 0, -0.13, 0.98 + s, 0.33);
    hand(p, 1, 0.13, 0.98 - s, 0.33);
    p.headPitch = 0.05 + 0.04 * sin(m.t * 1.1 + m.seed);
    p.headRoll = 0.06 * sin(m.t * 0.7 + m.seed);
  },
  clap(p, m) {
    stand(p, m);
    const g = 0.015 + 0.1 * abs(sin(m.t * (7.5 + (m.seed % 1))));
    sides.forEach((k, i) => hand(p, i as 0 | 1, k * g, 1.22, 0.27, true));
    p.headRoll = 0.05 * sin(m.t * 2 + m.seed);
    p.rate = 18;
  },
  /** A cup or a spoon for somebody who is ill */
  handover(p, m) {
    stand(p, m, true);
    p.prop = 'mug';
    const u = smooth(0.2, 1.2, m.since);
    hand(p, 1, 0.08, 1.05 + 0.08 * u, 0.24 + 0.2 * u, true);
    p.headPitch = 0.1;
  },
  /** Feels the forehead, then listens to the chest */
  examine(p, m) {
    stand(p, m, true);
    const listen = smooth(3, 3.8, m.since % 8) * (1 - smooth(7.2, 8, m.since % 8));
    hand(p, 1, 0.06, mix(1.42, 1.12, listen), 0.44, true);
    hand(p, 0, -0.18, 1.0, 0.24, true);
    p.headPitch = 0.06 + 0.1 * listen;
    p.headRoll = 0.12 * listen;
  },
  /** One hand on the knife, the other steadies the plate */
  cutcake(p, m) {
    stand(p, m, true);
    p.prop = 'knife';
    const s = sin(m.t * 2.6);
    hand(p, 1, 0.1, 1.0 + 0.05 * s, 0.33 + 0.02 * s, true);
    hand(p, 0, -0.14, 0.94, 0.3, true);
    p.headPitch = 0.22;
  },
  /** Glass up, then a sip */
  cheers(p, m) {
    stand(p, m);
    p.prop = 'glass';
    const u = smooth(0, 0.6, m.since) * (1 - smooth(2.4, 3, m.since));
    const d = sip(m, 4.5, 1.8) * smooth(3, 3.6, m.since);
    hand(p, 1, mix(mix(0.16, 0.24, u), 0.04, d), mix(mix(1.02, 1.62, u), 1.32, d), mix(mix(0.26, 0.24, u), 0.19, d), true);
    p.headPitch = -0.1 * u - 0.12 * d;
  },
  toast(p, m) {
    stand(p, m);
    gestures(p, m, 0.9);
    p.prop = 'glass';
    hand(p, 1, 0.2, 1.24 + 0.05 * sin(m.t * 1.6), 0.3, true);
    p.headPitch -= 0.05;
  },
  punch(p, m) {
    MOVES.drink(p, m);
    p.prop = 'glass';
  },
  slowdance(p, m) {
    // Step to the side, step back, close together
    const s = sin(m.t * 1.9);
    footing(p, m.scale, 0.015, [
      { x: HIP_X + 0.03, z: 0.02, y: 0.03 * max(0, s) },
      { x: HIP_X + 0.03, z: 0.02, y: 0.03 * max(0, -s) },
    ]);
    p.bodyX = 0.035 * s;
    p.sway = 0.035 * s;
    p.side = -0.05 * s;
    hand(p, 0, -0.17, 0.96, 0.34);
    hand(p, 1, 0.16, 1.22, 0.33);
    p.headRoll = 0.12;
    p.headPitch = 0.04;
  },
  hug(p, m) {
    if (m.other < 0.8) {
      // Goes down to hug a little one
      kneeling(p, m, 0.12);
      hand(p, 0, 0.0, HIP_Y + 0.12, 0.4);
      hand(p, 1, 0.0, HIP_Y + 0.26 + 0.02 * sin(m.t * 4), 0.38);
      p.headRoll = 0.2;
      p.closeEyes = sin(m.t * 0.5) > 0;
      return;
    }
    stand(p, m, true);
    p.lean = 0.1;
    // Around the back of the other one, patting gently
    hand(p, 0, 0.0, 1.0, 0.42);
    hand(p, 1, -0.02, 1.12 + 0.03 * sin(m.t * 4), 0.42);
    p.headRoll = 0.24;
    p.headPitch = 0.12;
    p.sway = 0.02 * sin(m.t * 1.6);
    p.closeEyes = sin(m.t * 0.5) > 0;
  },
  kiss(p, m) {
    stand(p, m, true);
    p.lean = 0.12;
    hand(p, 0, -0.16, 0.92, 0.34);
    hand(p, 1, 0.12, 1.36, 0.3);
    p.headRoll = 0.24;
    p.headPitch = -0.06;
    p.closeEyes = true;
  },
  backrub(p, m) {
    stand(p, m, true);
    p.lean = 0.08;
    sides.forEach((s, i) =>
      hand(p, i as 0 | 1, s * 0.13, 1.2 + 0.02 * sin(m.t * 5 + i * PI), 0.36 + 0.015 * cos(m.t * 5 + i * PI))
    );
  },
  flirt(p, m) {
    stand(p, m);
    hand(p, 0, -0.17, 0.86, 0.05, true);
    const u = smooth(-0.1, 0.4, sin(m.t * 1.4));
    hand(p, 1, mix(0.18, 0.13, u), mix(0.95, 1.5, u), mix(0.2, 0.08, u), true);
    p.side = 0.06 * sin(m.t * 1.4);
    p.roll = 0.14 * sin(m.t * 0.9);
    p.headRoll = 0.17;
    p.headPitch = 0.05;
  },
  argue(p, m) {
    stand(p, m, true);
    p.lean = 0.1 + 0.04 * sin(m.t * 6);
    const jab = abs(sin(m.t * 5));
    const both = sin(m.t * 0.9 + m.seed) > 0.2;
    hand(p, 1, 0.14, 1.12 + 0.06 * jab, 0.28 + 0.13 * jab, true);
    if (both) hand(p, 0, -0.24, 1.1 + 0.07 * jab, 0.28, true);
    else hand(p, 0, -0.17, 0.86, 0.05, true);
    p.headYaw = 0.1 * sin(m.t * 7);
    p.headPitch = 0.05;
    p.rate = 15;
  },
  defend(p, m) {
    stand(p, m, true);
    p.lean = -0.05;
    hand(p, 0, 0.12, 1.02, 0.15, true);
    hand(p, 1, -0.12, 1.05, 0.17, true);
    p.headYaw = 0.22 * sin(m.t * 2.6) * pulse(m.t, 4, 2, m.seed);
  },
  stargaze(p, m) {
    stand(p, m);
    p.lean = -0.1;
    p.headPitch = -0.42;
    p.headYaw = 0.25 * sin(m.t * 0.5);
    const u = smooth(0, 0.5, sin(m.t * 0.6 + m.seed));
    mixHand(p, 1, 0.12, 1.56, 0.3, u);
  },
  breathe(p, m) {
    stand(p, m, true);
    const u = 0.5 - 0.5 * cos(m.t * 1.1);
    sides.forEach((_, i) => setArm(p, i as 0 | 1, 0.25, 0.1 + 0.9 * u, 0.3));
    p.lean = -0.06 * u;
    p.headPitch = -0.12 * u;
    p.closeEyes = true;
  },

  // ---- looking after a baby ----
  care_rock(p, m) {
    stand(p, m, true);
    const s = sin(m.t * 2.2);
    p.sway = s * 0.06;
    hand(p, 0, -0.17, 0.87, 0.31);
    hand(p, 1, 0.1, 0.85, 0.33);
    p.headPitch = 0.4;
    p.headYaw = -0.2;
  },
  care_feed(p, m) {
    MOVES.care_rock(p, m);
    p.sway = 0.03 * sin(m.t * 1.6);
    hand(p, 1, -0.05, 1.07 + 0.008 * sin(m.t * 2.6), 0.37);
  },
  care_crib(p, m) {
    const { y } = atWork(p, m);
    p.lean = max(p.lean, 0.42);
    sides.forEach((s, i) =>
      hand(p, i as 0 | 1, s * 0.11 + 0.03 * sin(m.t * 4 + i * 2), y + 0.12 + 0.03 * cos(m.t * 5 + i * 2), 0.46)
    );
    p.headPitch = 0.16;
  },
  care_cribrock(p, m) {
    const { y } = atWork(p, m);
    const s = sin(m.t * 3.8);
    p.lean = max(p.lean, 0.2);
    hand(p, 0, -0.2 + 0.04 * s, y + 0.26, 0.4);
    hand(p, 1, 0.2 + 0.04 * s, y + 0.26, 0.4);
    p.sway = 0.02 * s;
    p.headPitch = 0.3;
  },
  care_coo(p, m) {
    atWork(p, m);
    p.lean = max(p.lean, 0.3);
    hand(p, 0, -0.16, 0.82, 0.24);
    hand(p, 1, 0.1 + 0.05 * sin(m.t * 5), 1.12, 0.42);
    p.headPitch = 0.2;
    p.headRoll = 0.12 * sin(m.t * 2);
  },
  care_tummy(p, m) {
    // On both knees, the little one lies in front of them
    kneeling(p, m, 0.72);
    p.legs[0] = { ...p.legs[1] };
    const y = floorY(p, m) + 0.16;
    sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.17, y + 0.04 * sin(m.t * 3.2 + i * PI), 0.46));
    p.headPitch = 0.2;
  },

  // ---- babies themselves ----
  baby_arms(p, m) {
    const s = sin(m.t * 2.5) * 0.08;
    p.legs.forEach((l) => ((l.x = -0.5), (l.knee = 0.8)));
    setArm(p, 0, 0.5 - s, -0.1, 0.9);
    setArm(p, 1, 0.5 + s, -0.1, 0.9);
    p.rate = 13;
  },
  baby_tummy(p, m) {
    const s = sin(m.t * 5.2);
    p.legs.forEach((l, i) => ((l.x = -0.1 + 0.2 * (i ? -s : s)), (l.knee = 0.45 + 0.2 * (i ? -s : s))));
    setArm(p, 0, 0.9, 0.2, 0.7);
    setArm(p, 1, 0.9, 0.2, 0.7);
    p.headPitch = -0.62 - 0.1 * sin(m.t * 2.2);
    p.rate = 13;
  },
  baby_asleep(p, m) {
    const { side, turning, breath } = m.sleep;
    [max(0, side), max(0, -side)].forEach((u, i) => ((p.legs[i].x = -0.14 - u * 0.08), (p.legs[i].knee = 0.34 + u * 0.1)));
    setArm(p, 0, 0.3 - breath * 0.02, 0.15, 0.9);
    setArm(p, 1, 0.3 + breath * 0.02, 0.15, 0.9);
    p.bodyY = breath * 0.004 + turning * 0.004;
    p.roll = side * 0.14;
    p.sway = side * 0.008;
    p.closeEyes = true;
  },
  baby_awake(p, m) {
    const amp = m.watching ? 0.28 : 0.14;
    const k = sin(m.t * (m.watching ? 5.6 : 2.8));
    p.legs.forEach((l, i) => ((l.x = -0.34 + (i ? -k : k) * amp), (l.knee = 0.56 + (i ? -k : k) * amp * 0.9)));
    const a = sin(m.t * 3.4) * (m.watching ? 0.24 : 0.1);
    setArm(p, 0, 0.6 - a, 0.15, 0.7);
    setArm(p, 1, 0.6 + a, 0.15, 0.7);
    p.rate = 13;
  },
  baby_crawl(p, m) {
    // On hands and knees; the viewport lays the body face down
    const s = sin(2 * PI * m.walk.phase) * m.walk.blend;
    p.legs.forEach((l, i) => ((l.x = -1.3 + (i ? -s : s) * 0.35), (l.knee = 1.4), (l.foot = 0.5)));
    setArm(p, 0, 1.45 + s * 0.35, 0.05, 0.2);
    setArm(p, 1, 1.45 - s * 0.35, 0.05, 0.2);
    p.headPitch = -0.58;
    p.rate = 16;
  },
};

const _u = new THREE.Vector3();
const _f = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

/** Shoulder turn (into `_q`) and elbow bend that bring the hand to a place; the elbow hangs down and outwards. */
function reachArm(side: 1 | -1, dx: number, dy: number, dz: number): number {
  const raw = Math.hypot(dx, dy, dz) || 0.001;
  const dist = clamp(raw, 0.13, UPPER_ARM + FOREARM - 0.004);
  _f.set(dx, dy, dz).multiplyScalar(1 / raw); // towards the hand
  // The direction the elbow prefers, square to the line shoulder-hand
  _side.set(side * 0.55, -1, -0.45);
  _side.addScaledVector(_f, -_side.dot(_f)).normalize();
  const c = clamp((UPPER_ARM * UPPER_ARM + dist * dist - FOREARM * FOREARM) / (2 * UPPER_ARM * dist), -1, 1);
  _u.copy(_f)
    .multiplyScalar(c)
    .addScaledVector(_side, Math.sqrt(1 - c * c)); // upper arm
  // Forearm: from the elbow to the hand
  _f.multiplyScalar(dist).addScaledVector(_u, -UPPER_ARM).normalize();
  const flex = Math.acos(clamp(_u.dot(_f), -1, 1));
  _up.copy(_u).negate(); // local +y
  _f.addScaledVector(_u, -_u.dot(_f)); // local +z: where the elbow folds to
  if (_f.lengthSq() < 1e-6) _f.set(0, 0, 1).addScaledVector(_u, -_u.z);
  _f.normalize();
  _side.crossVectors(_up, _f);
  _q.setFromRotationMatrix(_m4.makeBasis(_side, _up, _f));
  return flex;
}

/**
 * Poses are written with the busy hand on +x. Looking along +z that is the left one, and most people
 * are right-handed: so the finished pose is swapped over.
 */
function mirrored(p: Pose): Pose {
  p.arms.reverse();
  p.legs.reverse();
  p.hands.reverse();
  for (const a of p.arms) a.z = -a.z;
  for (const l of p.legs) {
    l.y = -l.y;
    l.z = -l.z;
    l.twist = -l.twist;
  }
  for (const h of p.hands) if (h) h.x = -h.x;
  if (p.itemAt) p.itemAt.x = -p.itemAt.x;
  p.bodyX = -p.bodyX;
  p.roll = -p.roll;
  p.sway = -p.sway;
  p.twist = -p.twist;
  p.side = -p.side;
  p.headYaw = -p.headYaw;
  p.headRoll = -p.headRoll;
  return p;
}

/** Walks and waits the way the Sim feels */
function bearing(p: Pose, m: Moment, b: Bearing, walks: boolean) {
  const c = cos(2 * PI * m.walk.phase);
  const s = sin(2 * PI * m.walk.phase);
  const w = walks ? m.walk.blend : 0;
  const down = max(0, -b.up);
  const high = max(0, b.up);
  const hard = max(0, b.tense);
  p.lean += 0.17 * down - 0.055 * high + 0.1 * hard * (walks ? 1 : 0.4);
  p.headPitch += 0.34 * down - 0.1 * high + 0.1 * hard - (walks ? 0.06 * hard : 0);
  p.headYaw *= 1 - 0.5 * down;
  p.headRoll += 0.09 * max(0, b.sway) * sin(m.t * 0.8 + m.seed);
  p.bodyY += w * max(0, b.bounce) * 0.035 * abs(s);
  p.sway += (w ? 0.05 * s * w : 0.03 * sin(m.t * 0.9 + m.seed)) * max(0, b.sway);
  p.side -= (w ? 0.045 * s * w : 0) * max(0, b.sway);
  p.roll *= 1 + 0.6 * high + 0.4 * max(0, b.bounce);
  if (m.carry !== 'none') return;
  sides.forEach((_, i) => {
    if (p.hands[i]) return;
    const a = p.arms[i];
    if (walks) {
      // Loose arms hang, angry ones pump with bent elbows
      const amp = 1 - 0.65 * down + 0.45 * hard + 0.3 * high + 0.3 * max(0, b.bounce);
      a.x *= amp;
      a.elbow += 0.75 * hard * w + 0.12 * abs(c) * max(0, b.bounce);
    } else a.elbow += 0.35 * hard;
    a.z += 0.05 * high + 0.05 * hard - 0.02 * down;
  });
}

/** Where the fist holds the umbrella (simProps.ts) */
export const GRIP = { x: -0.19, y: 1.13, z: 0.21 };

/** One round of a snowball fight: bend down for a ball, wind up, throw. The ball itself flies in weatherFx.ts */
export const THROW = { every: 2.8, leaves: 0.56, flies: 0.2 };
function throwing(p: Pose, m: Moment, ball: HandProp) {
  const u = m.phase ?? frac(m.t / THROW.every);
  const down = sin(PI * clamp(u / 0.32, 0, 1));
  const back = smooth(0.3, 0.46, u) * (1 - smooth(0.5, 0.58, u));
  const out = smooth(0.5, 0.58, u) * (1 - smooth(0.68, 0.9, u));
  footing(p, m.scale, 0.01 + 0.2 * down, [
    { x: HIP_X + 0.03, z: 0.14 },
    { x: HIP_X + 0.03, z: -0.14, pitch: 0.4 * out },
  ]);
  p.lean = 0.75 * down - 0.14 * back + 0.24 * out;
  p.twist = -0.45 * back + 0.4 * out;
  p.headPitch = -0.15 * down;
  hand(p, 1, 0.2 + 0.14 * back - 0.1 * out, mix(1.05, 0.42, down) + 0.5 * back + 0.32 * out, 0.24 + 0.24 * down - 0.36 * back + 0.3 * out);
  hand(p, 0, -0.2 - 0.06 * back, mix(1.05, 0.45, down) + 0.2 * back, 0.24 + 0.22 * down + 0.16 * back);
  if (u > 0.16 && u < THROW.leaves) p.prop = ball;
  p.rate = 16;
}

export function poseFor(kind: Kind, m: Moment): Pose {
  const p = newPose();
  // A conversation with a manner of its own; `false` hands back to the usual movement
  const told = m.manner && !m.seat && !m.umbrella && /^(talk|listen|hug|flirt|argue|defend)$/.test(kind) ? MANNERS[m.manner] : undefined;
  if (!told || told(p, m) === false) (MOVES[kind] ?? MOVES.idle)(p, m);
  if (m.burst && kind === 'idle' && !m.umbrella && m.carry === 'none') {
    p.face = undefined;
    stand(p, m, true);
    burst(p, m, m.burst.kind, m.burst.u);
  }
  if (m.mood && (kind === 'walk' || kind === 'idle' || kind === 'talk' || kind === 'listen')) bearing(p, m, m.mood, kind === 'walk');
  if (m.ail && m.ail.u > 0 && !p.prop && !p.item && kind !== 'sleep') {
    const { u } = m.ail;
    if (m.ail.kind === 'cough') hand(p, 1, 0.02, 1.36, 0.2, true);
    else if (m.ail.kind === 'hot') hand(p, 1, 0.05 + 0.07 * sin(m.t * 3), 1.63, 0.15, true);
    else if (m.ail.kind === 'shiver') {
      // Arms round the chest, all of the body trembles
      sides.forEach((s, i) => hand(p, i as 0 | 1, -s * 0.13, 1.2 + s * 0.03 + 0.02 * sin(m.t * 9), 0.17, true));
      p.side += 0.012 * sin(m.t * 38);
    } else sides.forEach((s, i) => hand(p, i as 0 | 1, s * 0.05, 0.9, 0.17, true));
    p.lean += (m.ail.kind === 'cough' ? 0.2 + 0.06 * sin(m.t * 22) : m.ail.kind === 'hot' ? 0 : m.ail.kind === 'shiver' ? 0.1 : 0.22) * u;
    p.headPitch += (m.ail.kind === 'hot' ? -0.05 : 0.22) * u;
  }
  if (m.carry !== 'none' && !p.prop && !p.item && /^(idle|sit|reach)$/.test(kind)) carrying(p);
  // The bottle belongs to the other hand of the model
  if (kind.startsWith('care_') || kind.startsWith('baby_')) return p;
  mirrored(p);
  if (m.umbrella && !p.prop && !p.item) {
    p.prop = 'umbrella';
    p.hands[0] = { ...GRIP, chest: true };
  }
  return p;
}

// ---------------------------------------------------------------------------------------------
// From the pose to the body
// ---------------------------------------------------------------------------------------------

/** Moves the joints of a Sim towards a pose. */
export function applyPose(rig: SimRig, p: Pose, dt: number, m: { scale: number; slowTurn: boolean }): void {
  const k = 1 - Math.exp(-dt * p.rate);
  const to = (o: { [key: string]: number }, key: 'x' | 'y' | 'z', v: number, a = k) => {
    o[key] += (v - o[key]) * a;
  };
  const roll = m.slowTurn ? 1 - Math.exp(-dt * 2.2) : k;
  to(rig.bodyGroup.position as never, 'x', p.bodyX);
  to(rig.bodyGroup.position as never, 'y', p.bodyY, m.slowTurn ? k : 1 - Math.exp(-dt * min(p.rate, 14)));
  to(rig.bodyGroup.rotation as never, 'y', p.roll, roll);
  to(rig.bodyGroup.rotation as never, 'z', p.sway, roll);
  to(rig.spine.rotation as never, 'x', p.lean);
  to(rig.spine.rotation as never, 'y', p.twist);
  to(rig.spine.rotation as never, 'z', p.side);

  // Shoulders follow the upper body: bring the hand targets into its coordinates
  const [cx, sx, cy, sy, cz, sz] = [cos(p.lean), sin(p.lean), cos(p.twist), sin(p.twist), cos(p.side), sin(p.side)];
  const chest = (q: Spot): Spot => {
    // Inverse of Rx * Ry * Rz
    const y0 = q.y - SPINE_Y;
    const y1 = y0 * cx + q.z * sx;
    const z1 = -y0 * sx + q.z * cx;
    const x2 = q.x * cy - z1 * sy;
    const z2 = q.x * sy + z1 * cy;
    return { x: x2 * cz + y1 * sz, y: -x2 * sz + y1 * cz + SPINE_Y, z: z2 };
  };
  const arms = [
    [rig.leftArm, rig.leftElbow],
    [rig.rightArm, rig.rightElbow],
  ] as const;
  arms.forEach(([shoulder, elbow], i) => {
    const a = p.arms[i];
    const h = p.hands[i];
    let bend = a.elbow;
    if (h) {
      const q = h.chest ? h : chest(h);
      bend = reachArm(sides[i], q.x - shoulder.position.x, q.y - SHOULDER_Y, q.z);
    } else _q.setFromEuler(_e.set(a.x, 0, a.z));
    if (p.spin) shoulder.quaternion.copy(_q);
    else shoulder.quaternion.slerp(_q, k);
    to(elbow.rotation as never, 'x', -bend);
  });

  const legs = [
    [rig.leftLeg, rig.leftKnee, rig.leftFoot],
    [rig.rightLeg, rig.rightKnee, rig.rightFoot],
  ] as const;
  legs.forEach(([hip, knee, foot], i) => {
    const l = p.legs[i];
    to(hip.rotation as never, 'x', l.x);
    to(hip.rotation as never, 'y', l.y);
    to(hip.rotation as never, 'z', l.z);
    to(knee.rotation as never, 'x', l.knee);
    to(knee.rotation as never, 'y', l.twist);
    to(foot.rotation as never, 'x', l.foot);
  });
  if (rig.skirt) {
    // The skirt goes along with the thighs
    const up = clamp(-(rig.leftLeg.rotation.x + rig.rightLeg.rotation.x) / 2, -0.3, 1.5);
    rig.skirt.rotation.x = -up * 0.82;
    const long = (rig.skirt.userData.long as number) ?? 0.36;
    rig.skirt.scale.y = 1 - (long > 0.42 ? 1 - 0.42 / long : 0.18) * smooth(0.6, 1.4, up);
    // Wide enough for the step
    const cloth = rig.skirt.children[0] as THREE.Mesh;
    if (cloth.morphTargetInfluences)
      cloth.morphTargetInfluences[0] = Math.min(1.1, 1.25 * Math.abs(rig.leftLeg.rotation.x - rig.rightLeg.rotation.x));
  }
}
