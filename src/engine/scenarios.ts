/**
 * A scenario is played with its own purse: the family's savings wait aside and come back at the
 * end, together with what was earned (or without what was spent beyond the budget).
 */
import { GameScenario, GameState } from '../types/game';
import { leaveFriend } from './neighbours';
import { leaveVenue } from './venue';

export const SCENARIO_BONUS = 1000;

export function startScenario(state: GameState, scenario: GameScenario): GameState {
  const home = leaveFriend(leaveVenue(state));
  const ready = home.activeScenarioId ? endScenario(home) : home;
  return {
    ...ready,
    money: scenario.startingMoney,
    activeScenarioId: scenario.id,
    activeScenarioStartDay: ready.day,
    scenarioPurse: {
      savings: ready.money,
      budget: scenario.startingMoney,
      meals: ready.stats.mealsCooked,
      paintings: ready.stats.paintingsCreated,
    },
    visitingFriendId: null,
  };
}

export function endScenario(state: GameState): GameState {
  const purse = state.scenarioPurse;
  return {
    ...state,
    money: purse ? Math.max(0, purse.savings + state.money - purse.budget) : state.money,
    activeScenarioId: null,
    scenarioPurse: undefined,
  };
}

/** The last day of a limited scenario is over */
export const scenarioExpired = (state: GameState, scenario: GameScenario): boolean =>
  scenario.dayLimit > 0 && state.day - state.activeScenarioStartDay >= scenario.dayLimit;
