import { ratingsOf, speedOf } from '../data/quality';
import { HouseLayout, SimAction, SimNeeds, SkillKey } from '../types/game';

/**
 * One clock for the whole game.
 *
 * The speed buttons are levels, like in life-simulation games (see SPEED_GAME_MINUTES_PER_SEC):
 *   1x  - 1 game minute per real second (a day lasts 24 real minutes)
 *   2x  - 3 game minutes per real second (a day lasts 8 real minutes)
 *   3x  - 6 game minutes per real second (a day lasts 4 real minutes)
 *   pause - time stands still.
 *
 * The simulation step receives real seconds and turns them into game minutes here; everything
 * else (needs, action durations, need effects) is expressed in game minutes.
 * `SimAction.durationSec` / `elapsedSec` therefore count GAME MINUTES (the old names are kept
 * so saves and the rest of the code keep working).
 */
export const REAL_SECONDS_PER_GAME_MINUTE = 1;
export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Longest real-time slice one simulation step covers (keeps walking and pathing stable). */
export const MAX_REAL_STEP_SEC = 0.25;
/** Longest real-time gap the loop catches up on at once (a sleeping tab must not fast-forward the day). */
export const MAX_CATCHUP_REAL_SEC = 2;

/** Game minutes per real second for each speed level (state.speed 0..3). */
export const SPEED_GAME_MINUTES_PER_SEC: Record<number, number> = { 0: 0, 1: 1, 2: 3, 3: 6 };

/** How much quicker water sports are shown at each speed: a swim stays a swim, also when the clock races */
export const WATER_PACE: Record<number, number> = { 0: 0, 1: 1, 2: 1.5, 3: 2.2 };

/** Game minutes that pass in `realSec` real seconds at the given speed level (0 = paused). */
export function gameMinutesFor(realSec: number, speed: number): number {
  const perSec = SPEED_GAME_MINUTES_PER_SEC[speed] ?? 0;
  if (perSec <= 0 || realSec <= 0) return 0;
  return (Math.min(realSec, MAX_REAL_STEP_SEC) * perSec) / REAL_SECONDS_PER_GAME_MINUTE;
}

/** Absolute game minute since day 0, 00:00. */
export function absoluteMinute(day: number, timeOfDay: number): number {
  return day * MINUTES_PER_DAY + timeOfDay * MINUTES_PER_HOUR;
}

export interface ClockAdvance {
  day: number;
  /** Hours, 0..24 */
  timeOfDay: number;
  /** Whole game minutes whose boundary was crossed in this step (0, 1, rarely more). */
  minutesTicked: number;
  newDay: boolean;
}

/** Moves the clock forward and reports how many whole game minutes switched over. */
export function advanceClock(day: number, timeOfDay: number, gameMinutes: number): ClockAdvance {
  const before = absoluteMinute(day, timeOfDay);
  const after = before + gameMinutes;
  // Tiny epsilon so 59.999999 + 0.000001 counts as a full minute despite float noise
  const minutesTicked = Math.max(0, Math.floor(after + 1e-7) - Math.floor(before + 1e-7));
  const nextDay = Math.floor((after + 1e-7) / MINUTES_PER_DAY);
  const minuteOfDay = Math.max(0, after - nextDay * MINUTES_PER_DAY);
  return {
    day: nextDay,
    timeOfDay: minuteOfDay / MINUTES_PER_HOUR,
    minutesTicked,
    newDay: nextDay > day,
  };
}

// ---------------------------------------------------------------------------------------------
// Needs: drop only when a game minute switches over
// ---------------------------------------------------------------------------------------------

/** Points lost per game HOUR. */
export const NEED_DECAY_PER_HOUR: Record<keyof SimNeeds, number> = {
  hunger: 11, // wants food every ~8-9 game hours
  energy: 5.5, // ~17-18 waking hours
  bladder: 18, // 3-4 toilet visits a day
  hygiene: 5, // one shower a day
  fun: 8,
  social: 4.5,
  comfort: 3, // not in the brief; gentle so it stays in the background
};

export interface NeedDecayModifiers {
  /** Scenario "fast decay" rule and similar global multipliers */
  global?: number;
  /** Per-need multipliers from traits (e.g. active, neat) */
  perNeed?: Partial<Record<keyof SimNeeds, number>>;
  /** Needs that do not drop right now because the current action is restoring them */
  paused?: ReadonlySet<keyof SimNeeds>;
}

/** Applies passive decay for `minutesTicked` whole game minutes. Returns a new needs object. */
export function decayNeeds(needs: SimNeeds, minutesTicked: number, mods: NeedDecayModifiers = {}): SimNeeds {
  if (minutesTicked <= 0) return needs;
  const out = { ...needs };
  const global = mods.global ?? 1;
  (Object.keys(NEED_DECAY_PER_HOUR) as Array<keyof SimNeeds>).forEach((k) => {
    if (mods.paused?.has(k)) return;
    const perMinute = (NEED_DECAY_PER_HOUR[k] / MINUTES_PER_HOUR) * global * (mods.perNeed?.[k] ?? 1);
    out[k] = Math.max(0, (out[k] ?? 0) - perMinute * minutesTicked);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Recovery rules (durations in game minutes)
// ---------------------------------------------------------------------------------------------

/** Sleep in a bed: +13 energy per game hour; a full night is ~7.5 game hours. */
export const SLEEP_ENERGY_PER_HOUR = 13;
export const FULL_SLEEP_MINUTES = 7.5 * MINUTES_PER_HOUR; // 450
export const BED_NAP_MINUTES = 90;
export const SOFA_NAP_MINUTES = 60;

/** Cooking + eating together: 25 game minutes, +60 hunger. */
export const MEAL_TOTAL_MINUTES = 25;
export const MEAL_HUNGER_RESTORE = 60;
/** Eating an already served plate (no cooking): part of the same 25-minute budget. */
export const SERVED_MEAL_EAT_MINUTES = 12;

/** Toilet: 10 game minutes, bladder back to 100. */
export const TOILET_MINUTES = 10;

const isBed = (catalogId?: string) => !!catalogId && (catalogId.startsWith('bed_') || catalogId === 'baby_crib');

// ---------------------------------------------------------------------------------------------
// Work and hobbies: realistic length in game minutes
// ---------------------------------------------------------------------------------------------

/**
 * While away at work: lunch and the office toilet are covered (bladder does not drop, hunger and
 * fun drop at half speed, colleagues keep social up). Energy and hygiene drop as usual.
 */
export const AT_WORK_DECAY: Partial<Record<keyof SimNeeds, number>> = { bladder: 0, social: 0, hunger: 0.5, fun: 0.5 };

/** While asleep bladder and hunger drop at half speed, so a Sim wakes up neither desperate nor starving. */
export const SLEEP_DECAY: Partial<Record<keyof SimNeeds, number>> = { bladder: 0.5, hunger: 0.5, fun: 0.25, social: 0.25, hygiene: 0.4 };

/** Exact lengths for single interactions, by interaction id (prefix before the timestamp). */
const MINUTES_BY_ID: Record<string, number> = {
  // screens & reading
  watch_movie: 120, watch_cooking: 60, play_games: 60, chat_friends: 30, meet_peer: 40, practice_coding: 90,
  read_novel: 60, read_logic: 60, read_bedside: 30, read_shelf: 45, write_notes: 60,
  // music & games
  play_guitar: 45, compose_song: 90, play_piano: 60, play_drums: 45, listen_music: 30,
  board_game: 60, play_chess: 60, play_blocks: 45, play_toys: 45, ride_horse: 20,
  // sport & wellbeing
  run_workout: 45, lift_weights: 40, do_yoga: 45, stretch_rug: 20, swim_laps: 90, dance_stereo: 30,
  meditate_mat: 30, sunbathe: 60,
  // bath & care
  bubble_bath: 45, rain_shower: 15, wash_up: 10, skincare_routine: 20,
  dry_towel: 5, wash_hands_double: 5, wash_hands_kitchen: 10, load_dishes: 15,
  get_ready: 20, charm_mirror: 10, mirror_pose: 10, practice_speech: 30,
  // food & drinks outside the cooking chain
  cook_dinner: 45, grill_feast: 50, make_smoothie: 10, make_latte: 10, brew_coffee: 10,
  heat_snack: 10, quick_snack: 10, snack_fruit: 5, patio_brunch: 30, tea_break: 20, drink_tea: 20,
  family_talk: 30, picnic_chat: 30,
  // resting
  relax: 60, lounge_sofa: 60, sit_fjord: 30, sit_classic: 30, sit_loveseat: 30, sit_bench: 30,
  swing_relax: 30, sit_bar: 15, sit_stool: 10, sit_chair: 10, sit_pouf: 10, warm_up: 30, warm_fireplace: 30,
  // garden & house chores
  water_plant: 10, tend_tree: 20, tend_flowers: 20, trim_hedge: 20,
  take_out_trash: 5, collect_mail: 5, tidy_pantry: 15, fold_clothes: 15, organize_office: 30,
  // a look around
  view_art: 15, study_globe: 20, watch_birds: 20, make_wish: 10, admire_arch: 10, admire_trophy: 5,
  celebrate_tree: 15, admire_lamp: 10, lamp_cozy: 2, smell_flowers: 3, hug_teddy: 5, pick_outfit: 5,
  // things a Sim does on their own (self menu)
  self_meditate: 30, self_jog_workout: 45, self_sky_gaze: 30, self_dance: 30, self_sing: 20,
  self_speech: 30, self_breathe: 10,
  // more things to do (data/interactionsExtra.ts)
  make_toast: 10, laptop_browse: 30,
  read_sofa: 45, phone_sofa: 30, watch_cartoons: 30, watch_sport: 60, watch_news: 30, play_solitaire: 30,
  pushups_rug: 15, espresso: 5, roast_marsh: 20, read_poetry: 30, make_bed: 5, set_alarm: 2, makeup: 15,
  tidy_wardrobe: 15, drink_juice: 5, make_sandwich: 10, wipe_counter: 5, chop_salad: 15, wash_dishes: 15,
  do_puzzles: 45, grill_veggies: 30, picnic_snack: 15, read_patio: 30, bath_duck: 30, sing_shower: 15,
  clean_toilet: 10, practice_guitar: 30, practice_scales: 30, drum_practice: 30, study_chess: 45,
  stretch_mat: 20, walk_treadmill: 30, watch_videos: 30, browse_web: 30, write_blog: 60, study_desk: 60,
  read_cookbook: 45, karaoke: 30, draw_crayons: 30, tidy_toys: 10, talk_plant: 10, feed_birds: 15,
  toss_coin: 2, float_pool: 30, pool_tread: 60, pool_jump: 35, pool_edge: 30, swim_ladder: 90, dive_board: 35, ride_slide: 35,
  ride_ring: 40, lie_mattress: 45, send_letter: 5,
  blow_candles: 15, eat_cake_slice: 12, mourn_memorial: 20, recall_memories: 15,
  admire_bassinet: 8, baby_feed: 14, baby_diaper: 10, baby_rock: 15, baby_coo: 10,
  baby_crib_rock: 12, baby_smile: 6, baby_tummy_time: 18, baby_first_food: 16,
  cafe_sit: 30, swing_ride: 25, slide_kids: 25, play_sand: 40, feed_ducks: 15, watch_pond: 20, watch_lake: 20, fish_rod: 45, skate_lake: 40, sit_log: 30, admire_boat: 10,
  use_potty: 12, teach_walking: 30, teach_talking: 30, teach_potty: 20, teach_thinking: 30, teach_imagination: 30, soc_tod: 12,
  toddler_walk: 20, toddler_talk: 18, toddler_imagine: 20, toddler_potty: 12, toddler_blocks: 25,
  study_school_desk: 30, do_homework: 45, school_project: 65, help_homework: 35,
  // short social moments (the rest use their animation's length)
  soc_date_evening: 90, soc_intimacy: 45, soc_marry: 60,
  soc_wave_hi: 2, soc_silly_face: 3, soc_wink: 2, soc_tease: 5, soc_high_five: 2, soc_compliment: 5,
  soc_tell_joke: 10, soc_prank: 10, soc_yell: 10,
};

/** Fallback by animation when an interaction id is not listed above. */
const MINUTES_BY_ANIMATION: Partial<Record<SimAction['animation'], number>> = {
  idle: 10, sit: 30, cook: 15, eat: 15, type: 60, paint: 90, workout: 45, talk: 20, wash: 15,
  garden: 20, play: 45, hug: 5, flirt: 10, argue: 10, dance: 30, swim: 45, meditate: 30, stargaze: 30,
};

/** Painting / coding projects: their base length (10-18) times 12 = about 2 to 3.5 game hours. */
const PROJECT_MINUTES_PER_OLD_STEP = 12;
/** Planting / tending / harvesting a garden bed. */
const GARDEN_MINUTES: Record<string, number> = { plant_garden: 20, tend_garden: 15, harvest_garden: 15 };

function idKey(id: string): string {
  // ids look like "<interaction>_<timestamp>" or "soc_<def>_<timestamp>"
  return id.replace(/_\d+$/, '');
}

/** Realistic length of an action in game minutes, or null to keep what it already has. */
function realisticMinutes(action: SimAction): number | null {
  if (action.isWalkOnly || action.hobbyKind === 'change_look' || action.chainId) return null;
  if (action.hobbyKind === 'work_shift') return null; // runs until the level's closing hour (engine/gameLogic.ts)
  if (action.hobbyKind === 'daycare') return null; // until closing time
  if (/^(repair|find|gift|fry|craft|writing|mentor|pupil|book_[a-z]+|course_[a-z]+|clean|fire|steal|snowman|snowangel|snowlook|snowball|waterball|puddle|comfort|stumble|spy|lie_in|biz_[a-z]+|venue_[a-z]+|party_[a-z]+|mood_[a-z]+|pet_[a-z]+)_\d/.test(action.id)) return null; // set by engine/homeCare.ts and the menus
  if (action.id.startsWith('bizc_')) return null; // engine/business.ts
  if (action.hobbyKind === 'outing') return null; // data/outings.ts
  if (action.hobbyKind === 'toddler_lesson') return null; // as long as the grown-up goes on (engine/toddler.ts)
  if (action.hobbyKind === 'phone_call') return 15;
  if (action.hobbyKind === 'escort' || action.hobbyKind === 'escorted') return null; // engine/daycareTrips.ts
  if (action.hobbyKind === 'school_day') return null; // keeps child 360m / teen 270m schedule
  if (action.hobbyKind === 'part_time_shift') return 240; // 4h teen shift (15:00–19:00)
  if (action.hobbyKind === 'paint_easel' || action.hobbyKind === 'code_project')
    return Math.round(action.durationSec * PROJECT_MINUTES_PER_OLD_STEP);
  if (action.hobbyKind && GARDEN_MINUTES[action.hobbyKind]) return GARDEN_MINUTES[action.hobbyKind];
  const byId = MINUTES_BY_ID[idKey(action.id)];
  if (byId) return byId;
  return MINUTES_BY_ANIMATION[action.animation] ?? null;
}

/**
 * Puts the timing rules above onto an action when it starts. Every action, whether the player
 * queued it or the Sim chose it, goes through here exactly once (elapsed = 0).
 */
export function applyTimeRules(action: SimAction, house: HouseLayout): SimAction {
  if (action.elapsedSec > 0) return action;
  const furn = action.furnitureId ? house.furniture.find((f) => f.instanceId === action.furnitureId) : undefined;
  const effects = action.needEffects ?? {};

  if (action.hobbyKind === 'outing') return action;

  // Sleep / nap
  if (action.animation === 'sleep' && !action.id.startsWith('lie_in')) {
    const fullNight = isBed(furn?.catalogId) && (effects.energy ?? 0) >= 60;
    // A better bed gives the same night's rest sooner
    const pace = speedOf(ratingsOf(furn).sleep);
    const minutes = fullNight ? Math.round(FULL_SLEEP_MINUTES / pace) : isBed(furn?.catalogId) ? BED_NAP_MINUTES : SOFA_NAP_MINUTES;
    return {
      ...action,
      durationSec: minutes,
      needEffects: { ...effects, energy: (SLEEP_ENERGY_PER_HOUR * pace * minutes) / MINUTES_PER_HOUR },
    };
  }

  // Toilet: anything that relieves the bladder while sitting
  if ((effects.bladder ?? 0) > 0 && action.animation === 'sit') {
    return { ...action, durationSec: TOILET_MINUTES, needEffects: { ...effects, bladder: 100 } };
  }

  // Eating a leftover plate that was already cooked and served
  if (action.hobbyKind === 'eat_meal' && !action.chainId) {
    return {
      ...action,
      durationSec: SERVED_MEAL_EAT_MINUTES,
      needEffects: { ...effects, hunger: MEAL_HUNGER_RESTORE },
    };
  }

  const minutes = realisticMinutes(action);
  return minutes ? { ...action, durationSec: minutes } : action;
}

/** Spreads the cook-and-eat chain over exactly MEAL_TOTAL_MINUTES and sets the meal's hunger gain. */
export function fitMealChain(chain: SimAction[]): SimAction[] {
  const total = chain.reduce((s, a) => s + a.durationSec, 0);
  if (total <= 0) return chain;
  const k = MEAL_TOTAL_MINUTES / total;
  return chain.map((a) => ({
    ...a,
    durationSec: a.durationSec * k,
    needEffects:
      a.hobbyKind === 'eat_meal' ? { ...a.needEffects, hunger: MEAL_HUNGER_RESTORE } : a.needEffects,
  }));
}

/** Needs whose passive decay stops while this action is running (they are being refilled). */
export function needsRestoredBy(action: SimAction | null | undefined): Set<keyof SimNeeds> {
  const out = new Set<keyof SimNeeds>();
  if (!action) return out;
  for (const [k, v] of Object.entries(action.needEffects ?? {})) {
    if (typeof v === 'number' && v > 0) out.add(k as keyof SimNeeds);
  }
  return out;
}

/** Garden beds ripen in about 22 game hours, or about 8.5 when watered (or rained on). */
export const CROP_PROGRESS_PER_MINUTE = { dry: 100 / (22 * MINUTES_PER_HOUR), watered: 100 / (8.5 * MINUTES_PER_HOUR) };

/** The action is running right now (not still walking to it). */
export const isActionRunning = (a: SimAction | null | undefined): a is SimAction => !!a && a.elapsedSec > 0;

export type AwayPlace = 'work' | 'school' | 'daycare' | 'town';

/** Where a Sim is while off the lot (out of sight and out of the player's hands), or null when at home. */
export function awayPlace(sim: { currentAction?: SimAction | null }): AwayPlace | null {
  const a = sim.currentAction;
  if (!isActionRunning(a)) return null;
  if (a.hobbyKind === 'school_day') return 'school';
  if (a.hobbyKind === 'daycare') return 'daycare';
  if (a.hobbyKind === 'outing') return 'town';
  return a.hobbyKind === 'work_shift' || a.hobbyKind === 'part_time_shift' ? 'work' : null;
}

// ---------------------------------------------------------------------------------------------
// Skills: practice time, like in life-simulation games
// ---------------------------------------------------------------------------------------------

/**
 * Game hours of practice to go from `level` to `level + 1`: 1 h for 1->2, 2 h for 2->3 ... 9 h for 9->10.
 * About 45 game hours from level 1 to 10. Each level is still shown as 0..100 XP.
 */
export const practiceHoursForLevel = (level: number): number => Math.max(1, level);

/** XP (out of 100 per level) earned by one game minute of practice at this level. */
export const xpPerPracticeMinute = (level: number): number => 100 / (practiceHoursForLevel(level) * MINUTES_PER_HOUR);

/**
 * Toddler skills (levels 1..5) grow faster than adult ones: an hour of practice per level,
 * so 1->2 takes 1 h and 4->5 takes 4 h. Teaching with a parent is 1.5x, using a toy/potty 1.2x, alone 0.5x.
 */
export function toddlerXpForMinutes(level: number, minutes: number, efficiency = 1): number {
  const hours = Math.max(1, level);
  return (Math.max(0, minutes) * 100 * efficiency) / (hours * MINUTES_PER_HOUR);
}

/** A work shift trains the career skill at a quarter pace: an 8-hour shift counts as 2 hours of practice. */
export const WORK_PRACTICE_EFFICIENCY = 0.25;

const HOBBY_SKILL: Partial<Record<NonNullable<SimAction['hobbyKind']>, SkillKey>> = {
  paint_easel: 'creativity',
  code_project: 'programming',
  plant_garden: 'gardening',
  tend_garden: 'gardening',
  harvest_garden: 'gardening',
  cook_prep: 'cooking',
  cook_stove: 'cooking',
  do_homework: 'logic',
  help_homework: 'parenting',
  baby_care: 'parenting',
  teach_toddler: 'parenting',
};

/** The skill a running action trains (the career skill for work is resolved by the caller). */
export function practicedSkill(action: SimAction): SkillKey | null {
  if (action.skillGain) return action.skillGain.skill;
  return (action.hobbyKind && HOBBY_SKILL[action.hobbyKind]) ?? null;
}
