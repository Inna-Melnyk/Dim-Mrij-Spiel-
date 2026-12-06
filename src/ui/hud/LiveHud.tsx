import React from 'react';
import { ActiveDrawer, GameState } from '../../types/game';
import { HudSection, setUiPrefs, useUiPrefs } from '../uiPrefs';
import { HouseholdBar } from './HouseholdBar';
import { SimControlBar } from './SimControlBar';
import { SimInfoPanel } from './SimInfoPanel';
import { WorldRail } from './WorldRail';

interface Props {
  state: GameState;
  onSelectSim: (id: string) => void;
  onOpenDrawer: (d: ActiveDrawer) => void;
  onGoToWork: (simId: string) => void;
  onTap?: () => void;
}

/**
 * Live-mode interface in the style of life-simulation games:
 * family portraits bottom-left with game-wide tools above them; bottom-right the six section
 * icons with an always-open, low info panel beside them. Build mode, walls and camera
 * buttons live in the top bar (see TopViewControls). The build panel (BottomDock) is shown only in build mode.
 */
export const LiveHud: React.FC<Props> = ({ state, onSelectSim, onOpenDrawer, onGoToWork, onTap }) => {
  const prefs = useUiPrefs();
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

  // Room for the portraits (~190px) on the left and the icons (~124px) on the right
  const panelWidth = `min(460px, calc((100vw - 24px) / ${scale} - 340px))`;

  return (
    <>
      <div
        className="fixed left-3 bottom-3 z-20 origin-bottom-left flex flex-col items-start gap-2"
        style={{ transform: `scale(${scale})`, maxWidth: `max(190px, calc((100vw - 24px) / ${scale} - 608px))` }}
      >
        <WorldRail onOpenDrawer={onOpenDrawer} />
        <HouseholdBar
          household={household}
          activeSimId={active.id}
          dayTime={dayTime}
          portraitScale={prefs.portraitScale}
          onSelectSim={onSelectSim}
        />
      </div>

      <div
        className="fixed right-3 bottom-3 z-20 origin-bottom-right flex items-end gap-2"
        style={{ transform: `scale(${scale})` }}
      >
        <SimControlBar openSection={section} lowNeeds={lowNeeds} onSelectSection={select} />
        <SimInfoPanel
          section={section}
          sim={active}
          state={state}
          dayTime={dayTime}
          width={panelWidth}
          height={prefs.panelHeight}
          hudScale={scale}
          onResize={(h) => setUiPrefs({ panelHeight: h })}
          onOpenSkillsDrawer={() => onOpenDrawer('skills')}
          onOpenSocialDrawer={() => onOpenDrawer('social')}
          onGoToWork={onGoToWork}
          onSelectSim={onSelectSim}
        />
      </div>
    </>
  );
};
