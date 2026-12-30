/**
 * Whoever was in the water swims back to the edge and climbs out before walking anywhere. The drawing needs a
 * moment for it (three/poolMotion.ts), so the Sim waits by the pool for as long.
 */
import type { GameState, SimAction } from '../types/game';
import { SPEED_GAME_MINUTES_PER_SEC, WATER_PACE } from './gameTime';
import { isPoolThing, isWater } from './pool';
import { getActiveHouse } from './gameLogic';

/** Longest way back to the edge and over it, in seconds of the drawing */
export const BACK_TO_EDGE = 3.4;
export const CLIMB = 1.35;

export function outOfWater(state: GameState, minutes: number): GameState {
  let changed = false;
  let water: Set<string> | undefined;
  const swims = (a: SimAction | null | undefined) => {
    if (!a?.furnitureId || a.elapsedSec <= 0 || a.animation !== 'swim') return false;
    water ??= new Set(getActiveHouse(state).furniture.filter((f) => isWater(f.catalogId) || isPoolThing(f.catalogId)).map((f) => f.instanceId));
    return water.has(a.furnitureId);
  };
  const sims = state.sims.map((s) => {
    const inWater = swims(s.currentAction) && !s.path?.length;
    if (inWater) {
      if (s.inWater && !s.climbs) return s;
      changed = true;
      return { ...s, inWater: true, climbs: undefined };
    }
    if (!s.inWater && !s.climbs) return s;
    changed = true;
    const speed = state.speed || 1;
    const climbs = s.inWater ? ((BACK_TO_EDGE + CLIMB + 0.3) * SPEED_GAME_MINUTES_PER_SEC[speed]) / WATER_PACE[speed] : s.climbs! - minutes;
    return { ...s, inWater: undefined, climbs: climbs > 0 ? climbs : undefined };
  });
  return changed ? { ...state, sims } : state;
}
