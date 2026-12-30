import React, { useState, useSyncExternalStore } from 'react';
import { getWorkCall } from '../../engine/career';
import { isLittleOne } from '../../engine/childcare';
import { getSchoolCall, isPupil } from '../../engine/school';
import { AGE_STAGE_META, getSimAgeGroup } from '../../engine/lifecycle';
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
  /** On a phone an open page covers the panel, so the panel steps aside */
  pageOpen?: boolean;
  onGoToWork: (simId: string) => void;
  onEndLeave: (simId: string) => void;
  onToggleDaycare: (simId: string) => void;
  onToggleNanny: () => void;
  onOpenContact: (id: string) => void;
  onDayOff: (simId: string, change: 'book' | 'cancel') => void;
  onDropWish: (simId: string, wishId: string) => void;
  onBuyReward: (simId: string, rewardId: string) => void;
  onGoToSchool?: (simId: string) => void;
  onDoHomework?: (simId: string) => void;
  onGoToPartTimeJob?: (simId: string) => void;
  onCelebrateBirthday: (simId: string) => void;
  onDeliverBaby?: (simId: string) => void;
  onHolidays?: () => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 3) => void;
  onTap?: () => void;
}

const subscribeResize = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
const useViewportWidth = () =>
  useSyncExternalStore(subscribeResize, () => window.innerWidth, () => 1024);
const useViewportHeight = () =>
  useSyncExternalStore(subscribeResize, () => window.innerHeight, () => 768);

// Approximate widths (unscaled px) of the fixed parts of the bottom row
const CLOCK_W_DEFAULT = 370;
const CLOCK_W_COMPACT = 294;
const GAP = 12;

/**
 * Live-mode interface in the style of life-simulation games, all along the bottom edge:
 * - On phones / narrow viewports: a clean full-width bottom dock with collapsible needs/info panel,
 *   section tabs, and full-width time/speed/money bar stacked vertically (zero overlap), with a compact
 *   household portrait strip sitting neatly above on the left.
 * - On tablets / desktop: family portraits on the left, clock / speed / money in the centre (or above
 *   portraits on medium widths), and the section tabs + info panel on the right.
 */
export const LiveHud: React.FC<Props> = ({
  state,
  clock,
  onSelectSim,
  onOpenDrawer,
  pageOpen,
  onGoToWork,
  onDayOff,
  onDropWish,
  onBuyReward,
  onEndLeave,
  onToggleDaycare,
  onToggleNanny,
  onOpenContact,
  onGoToSchool,
  onDoHomework,
  onGoToPartTimeJob,
  onCelebrateBirthday,
  onDeliverBaby,
  onHolidays,
  onTogglePause,
  onSetSpeed,
  onTap,
}) => {
  const prefs = useUiPrefs();
  const vw = useViewportWidth();
  const vh = useViewportHeight();
  // Only the category icons show until one is tapped; tapping it again folds the panel away
  const [panelOpen, setPanelOpen] = useState(false);

  const household = state.sims.filter((s) => !s.isVisitor);
  const active = household.find((s) => s.id === state.selectedSimId) ?? household[0];
  if (!active) return null;

  const dayTime = state.day * 24 + state.timeOfDay;
  const lowNeeds = Object.values(active.needs).filter((v) => v < 30).length;
  const workCall = isPupil(active)
    ? getSchoolCall(active, state.day, state.timeOfDay)
    : getWorkCall(active, AGE_STAGE_META[getSimAgeGroup(active)].canWorkFullTime, state.day, state.timeOfDay);
  const scale = prefs.hudScale;
  const section = prefs.openSection;

  const rowW = (vw - 24) / scale;
  const isMobileStacked = vw < 680 || rowW < CLOCK_W_COMPACT + GAP + 280;
  const isShortLandscape = !isMobileStacked && vh < 460;

  const select = (s: HudSection) => {
    onTap?.();
    if (s === section && panelOpen) {
      setPanelOpen(false);
      return;
    }
    if (s !== section) setUiPrefs({ openSection: s });
    setPanelOpen(true);
  };

  if (isMobileStacked) {
    const mobileMaxPanelH = Math.max(156, Math.min(prefs.panelHeight, Math.round(vh * (section === 'career' ? 0.38 : 0.34))));
    return (
      <div className="fixed left-2 right-2 bottom-2 z-20 flex flex-col gap-1.5 pointer-events-none [&>*]:pointer-events-auto pb-[env(safe-area-inset-bottom)]">
        <div className="self-start max-w-full">
          <HouseholdBar
            household={household}
            activeSimId={active.id}
            dayTime={dayTime}
            portraitScale={prefs.portraitScale}
            compact
            onSelectSim={onSelectSim}
            onAddMember={state.visitingFriendId ? undefined : () => onOpenDrawer('cas')}
          />
        </div>

        <div className="hud-panel w-full rounded-[20px] overflow-hidden flex flex-col">
          {panelOpen && !pageOpen && (
            <SimInfoPanel
              section={section}
              sim={active}
              state={state}
              dayTime={dayTime}
              width="100%"
              height={mobileMaxPanelH}
              hudScale={1}
              mobile
              onCollapse={() => {
                onTap?.();
                setPanelOpen(false);
              }}
              onResize={(h) => setUiPrefs({ panelHeight: h })}
              onOpenSkillsDrawer={() => onOpenDrawer(section === 'skills' ? 'skills' : 'career')}
              onOpenPhone={() => onOpenDrawer('phone')}
              onOpenBag={() => onOpenDrawer('bag')}
              onOpenContact={onOpenContact}
              onOpenFamilyTree={() => onOpenDrawer('family')}
              onGoToWork={onGoToWork}
            onDayOff={onDayOff}
              onDropWish={onDropWish}
              onBuyReward={onBuyReward}
            onEndLeave={onEndLeave}
            onToggleDaycare={onToggleDaycare}
            onToggleNanny={onToggleNanny}
              onGoToSchool={onGoToSchool}
              onDoHomework={onDoHomework}
              onGoToPartTimeJob={onGoToPartTimeJob}
              onCelebrateBirthday={onCelebrateBirthday}
              onDeliverBaby={onDeliverBaby}
              onSelectSim={onSelectSim}
            />
          )}

          <SimControlBar
            openSection={section}
            panelOpen={panelOpen}
            lowNeeds={lowNeeds}
            workCall={workCall}
            young={isPupil(active) ? 'school' : isLittleOne(active) ? 'care' : null}
            borderClass={panelOpen ? 'border-t border-b border-white/10' : 'border-b border-white/10'}
            onSelectSection={select}
          />

          <BottomClock
            day={state.day}
            clock={clock}
            timeOfDay={state.timeOfDay}
            speed={state.speed}
            money={state.money}
            weather={state.weather ?? 'sunny'}
            weatherNext={state.weatherNext}
            holidays={state.ownHolidays}
            friends={state.friends}
            onHolidays={onHolidays}
            variant="mobile"
            onTogglePause={onTogglePause}
            onSetSpeed={onSetSpeed}
          />
        </div>
      </div>
    );
  }

  // Wide tablet / landscape phone / desktop horizontal layout
  const ps = prefs.portraitScale;
  const others = household.length - 1;
  const leftNeed = Math.min(400, 30 + 68 * ps + others * (48 * ps + 18) + (household.length < 6 ? 46 : 0));
  const useCompactClock = rowW < 780;
  const clockW = useCompactClock ? CLOCK_W_COMPACT : CLOCK_W_DEFAULT;
  const clockInRow = rowW - leftNeed - clockW - GAP * 2 >= 330;

  let panelW: number;
  let leftMax: number;
  if (clockInRow) {
    const free = rowW - leftNeed - clockW - GAP * 2;
    panelW = Math.round(Math.max(300, Math.min(460, free)));
    leftMax = Math.max(150, Math.floor(rowW - panelW - clockW - GAP * 2));
  } else {
    const leftDesired = Math.max(leftNeed, clockW);
    panelW = Math.round(Math.max(280, Math.min(440, rowW - leftDesired - GAP)));
    leftMax = Math.max(clockW, Math.floor(rowW - panelW - GAP));
    // Re-clamp panelW so leftMax + GAP + panelW never exceeds rowW
    panelW = Math.max(260, Math.min(panelW, Math.floor(rowW - leftMax - GAP)));
  }

  const clockEl = (
    <BottomClock
      day={state.day}
      clock={clock}
      timeOfDay={state.timeOfDay}
      speed={state.speed}
      money={state.money}
      weather={state.weather ?? 'sunny'}
      weatherNext={state.weatherNext}
      holidays={state.ownHolidays}
      friends={state.friends}
      onHolidays={onHolidays}
      variant={useCompactClock ? 'compact' : 'default'}
      onTogglePause={onTogglePause}
      onSetSpeed={onSetSpeed}
    />
  );

  const showPanel = panelOpen && !(isShortLandscape && pageOpen);

  return (
    <div
      className={`fixed left-3 bottom-3 z-20 origin-bottom-left flex items-end ${
        clockInRow ? 'gap-3' : 'justify-between gap-3'
      } pointer-events-none [&>*]:pointer-events-auto`}
      style={{ width: rowW, transform: `scale(${scale})` }}
    >
      <div className="min-w-0 shrink-0 flex flex-col items-start gap-2" style={{ maxWidth: leftMax }}>
        {!clockInRow && clockEl}
        <HouseholdBar
          household={household}
          activeSimId={active.id}
          dayTime={dayTime}
          portraitScale={prefs.portraitScale}
          compact={isShortLandscape}
          onSelectSim={onSelectSim}
          onAddMember={state.visitingFriendId ? undefined : () => onOpenDrawer('cas')}
        />
      </div>

      {clockInRow && (
        <div className="flex-1 min-w-0 flex justify-center !pointer-events-none [&>*]:pointer-events-auto">
          {clockEl}
        </div>
      )}

      <div className="hud-panel shrink-0 rounded-[22px] overflow-hidden flex flex-col" style={{ width: panelW }}>
        {showPanel && (
          <SimInfoPanel
            section={section}
            sim={active}
            state={state}
            dayTime={dayTime}
            width={`${panelW}px`}
            height={isShortLandscape ? Math.min(prefs.panelHeight, 150) : prefs.panelHeight}
            hudScale={scale}
            onCollapse={() => {
              onTap?.();
              setPanelOpen(false);
            }}
            onResize={(h) => setUiPrefs({ panelHeight: h })}
            onOpenSkillsDrawer={() => onOpenDrawer(section === 'skills' ? 'skills' : 'career')}
            onOpenPhone={() => onOpenDrawer('phone')}
              onOpenBag={() => onOpenDrawer('bag')}
              onOpenContact={onOpenContact}
            onOpenFamilyTree={() => onOpenDrawer('family')}
            onGoToWork={onGoToWork}
            onDayOff={onDayOff}
              onDropWish={onDropWish}
              onBuyReward={onBuyReward}
            onEndLeave={onEndLeave}
            onToggleDaycare={onToggleDaycare}
            onToggleNanny={onToggleNanny}
            onGoToSchool={onGoToSchool}
            onDoHomework={onDoHomework}
            onGoToPartTimeJob={onGoToPartTimeJob}
            onCelebrateBirthday={onCelebrateBirthday}
            onDeliverBaby={onDeliverBaby}
            onSelectSim={onSelectSim}
          />
        )}
        <SimControlBar
          openSection={section}
          panelOpen={showPanel}
          lowNeeds={lowNeeds}
          workCall={workCall}
          young={isPupil(active) ? 'school' : isLittleOne(active) ? 'care' : null}
          borderClass={showPanel ? 'border-t border-white/10' : ''}
          onSelectSection={select}
        />
      </div>
    </div>
  );
};
