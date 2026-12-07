import { HouseLayout, SimAction, SimNeeds } from '../types/game';

/**
 * One clock for the whole game.
 *
 * At speed 1x one real second is exactly one game minute, so a full day lasts 24 real minutes.
 * At 2x a game minute takes 0.5 s, at 3x 0.33 s, at 0x (pause) time stands still.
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

/** Game minutes that pass in `realSec` real seconds at the given speed (0 = paused). */
export function gameMinutesFor(realSec: number, speed: number): number {
  if (speed <= 0 || realSec <= 0) return 0;
  return (Math.min(realSec, MAX_REAL_STEP_SEC) * speed) / REAL_SECONDS_PER_GAME_MINUTE;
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

const isBed = (catalogId?: string) => !!catalogId && catalogId.startsWith('bed_');

/**
 * Puts the timing rules above onto an action when it starts. Every action, whether the player
 * queued it or the Sim chose it, goes through here exactly once (elapsed = 0).
 */
export function applyTimeRules(action: SimAction, house: HouseLayout): SimAction {
  if (action.elapsedSec > 0) return action;
  const furn = action.furnitureId ? house.furniture.find((f) => f.instanceId === action.furnitureId) : undefined;
  const effects = action.needEffects ?? {};

  // Sleep / nap
  if (action.animation === 'sleep') {
    const fullNight = isBed(furn?.catalogId) && (effects.energy ?? 0) >= 60;
    const minutes = fullNight ? FULL_SLEEP_MINUTES : isBed(furn?.catalogId) ? BED_NAP_MINUTES : SOFA_NAP_MINUTES;
    return {
      ...action,
      durationSec: minutes,
      needEffects: { ...effects, energy: (SLEEP_ENERGY_PER_HOUR * minutes) / MINUTES_PER_HOUR },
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

  return action;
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
