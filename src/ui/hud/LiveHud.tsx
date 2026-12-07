import React, { useSyncExternalStore } from 'react';
import { ActiveDrawer, GameState } from '../../types/game';
import { HudSection, setUiPrefs, useUiPrefs } from '../uiPrefs';
import { BottomClock } from './BottomClock';
import { HouseholdBar } from './HouseholdBar';
import { SimControlBar } from './SimControlBar';
import { SimInfoPanel } from './SimInfoPanel';

interface Props {
  state: GameState;
  clock: string;
  onSelectSim: (id: string) => void;
  onOpenDrawer: (d: ActiveDrawer) => void;
  onGoToWork: (simId: string) => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 3) => void;
  onCycleWeather: () => void;
  onTap?: () => void;
}

const subscribeResize = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
const useViewportWidth = () =>
  useSyncExternalStore(subscribeResize, () => window.innerWidth, () => 1024);

// Approximate widths (unscaled px) of the fixed parts of the bottom row
const CLOCK_W = 370;
const GAP = 12;

/**
 * Live-mode interface in the style of life-simulation games, all along the bottom edge:
 * family portraits on the left, clock / speed / money in the centre, and on the right the six
 * section icons as a tab row and the always-open, low info panel below it, in one card.
 * The top bar holds build, view and world tools. The build panel (ui/build/BuildPanel) is shown only in build mode.
 */
export const LiveHud: React.FC<Props> = ({
  state,
  clock,
  onSelectSim,
  onOpenDrawer,
  onGoToWork,
  onTogglePause,
  onSetSpeed,
  onCycleWeather,
  onTap,
}) => {
  const prefs = useUiPrefs();
  const vw = useViewportWidth();
  const household = state.sims.filter((s) => !s.isVisitor);
  const active = household.find((s) => s.id === state.selectedSimId) ?? household[0];
  if (!active) return null;
  const dayTime = state.day * 24 + state.timeOfDay;
  const lowNeeds = Object.values(active.needs).filter((v) => v < 30).length;
  const scale = prefs.hudScale;
  const section = prefs.openSection;

  const select = (s: HudSection) => {
    if (s === section) return;
    onTap?.();
    setUiPrefs({ openSection: s });
  };

  // Row width in unscaled px. The portrait bar is sized from the household (scrolls beyond ~400px);
  // on narrow screens the clock moves above the portraits.
  const ps = prefs.portraitScale;
  const others = household.length - 1;
  const leftNeed = Math.min(400, 30 + 68 * ps + others * (48 * ps + 18) + (household.length < 6 ? 46 : 0));
  const rowW = (vw - 24) / scale;
  const clockInRow = rowW - leftNeed - CLOCK_W - GAP * 3 >= 330;
  // When the clock sits above the portraits, the left column is at least as wide as the clock
  const leftCol = clockInRow ? leftNeed : Math.max(leftNeed, CLOCK_W);
  const free = rowW - leftCol - GAP * 2 - (clockInRow ? CLOCK_W + GAP : 0);
  const panelW = Math.round(Math.max(300, Math.min(460, free)));
  const leftMax = rowW - panelW - GAP * 2 - (clockInRow ? CLOCK_W + GAP : 0);

  const clockEl = (
    <BottomClock
      day={state.day}
      clock={clock}
      speed={state.speed}
      money={state.money}
      weather={state.weather ?? 'sunny'}
      onTogglePause={onTogglePause}
      onSetSpeed={onSetSpeed}
      onCycleWeather={onCycleWeather}
    />
  );

  return (
    <div
      className="fixed left-3 bottom-3 z-20 origin-bottom-left flex items-end gap-3 pointer-events-none [&>*]:pointer-events-auto"
      style={{ width: rowW, transform: `scale(${scale})` }}
    >
      <div className="min-w-0 shrink-0 flex flex-col items-start gap-2" style={{ maxWidth: Math.max(150, leftMax) }}>
        {!clockInRow && clockEl}
        <HouseholdBar
          household={household}
          activeSimId={active.id}
          dayTime={dayTime}
          portraitScale={prefs.portraitScale}
          onSelectSim={onSelectSim}
          onAddMember={() => onOpenDrawer('cas')}
        />
      </div>

      <div className="flex-1 min-w-0 flex justify-center !pointer-events-none [&>*]:pointer-events-auto">
        {clockInRow && clockEl}
      </div>

      <div className="hud-panel shrink-0 rounded-[22px] overflow-hidden flex flex-col" style={{ width: panelW }}>
        <SimControlBar openSection={section} lowNeeds={lowNeeds} onSelectSection={select} />
        <SimInfoPanel
          section={section}
          sim={active}
          state={state}
          dayTime={dayTime}
          width={`${panelW}px`}
          height={prefs.panelHeight}
          hudScale={scale}
          onResize={(h) => setUiPrefs({ panelHeight: h })}
          onOpenSkillsDrawer={() => onOpenDrawer('skills')}
          onOpenSocialDrawer={() => onOpenDrawer('social')}
          onGoToWork={onGoToWork}
          onSelectSim={onSelectSim}
        />
      </div>
    </div>
  );
};
