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
  onEnterBuild: () => void;
  onGoToWork: (simId: string) => void;
  onCycleWallMode: () => void;
  onCycleCamera: () => void;
  onTap?: () => void;
  /** A side drawer is open: keep only the icons so the info card does not sit under it. */
  drawerOpen?: boolean;
}

/**
 * Live-mode interface in the style of life-simulation games:
 * family portraits bottom-left, info icons and the build button bottom-right,
 * one compact info card above the icons, game-wide tools in a slim row above the portraits.
 * The build-mode panel is a separate component (BottomDock) and is shown only in build mode.
 */
export const LiveHud: React.FC<Props> = ({
  state,
  onSelectSim,
  onOpenDrawer,
  onEnterBuild,
  onGoToWork,
  onCycleWallMode,
  onCycleCamera,
  onTap,
  drawerOpen,
}) => {
  const prefs = useUiPrefs();
  const household = state.sims.filter((s) => !s.isVisitor);
  const active = household.find((s) => s.id === state.selectedSimId) ?? household[0];
  if (!active) return null;
  const dayTime = state.day * 24 + state.timeOfDay;
  const lowNeeds = Object.values(active.needs).filter((v) => v < 30).length;
  const scale = prefs.hudScale;
  const section = prefs.openSection;

  const toggle = (s: HudSection) => {
    onTap?.();
    setUiPrefs({ openSection: section === s ? null : s });
  };

  return (
    <>
      <div
        className="fixed left-3 bottom-3 z-20 origin-bottom-left flex flex-col items-start gap-2"
        style={{ transform: `scale(${scale})`, maxWidth: `calc((100vw - 24px) / ${scale} - 260px)` }}
      >
        <WorldRail onOpenDrawer={onOpenDrawer} onCycleWallMode={onCycleWallMode} onCycleCamera={onCycleCamera} />
        <HouseholdBar
          household={household}
          activeSimId={active.id}
          dayTime={dayTime}
          portraitScale={prefs.portraitScale}
          onSelectSim={onSelectSim}
        />
      </div>

      <div
        className="fixed right-3 bottom-3 z-20 origin-bottom-right flex flex-col items-end gap-2"
        style={{ transform: `scale(${scale})` }}
      >
        {section && !drawerOpen && (
          <SimInfoPanel
            key={section}
            section={section}
            sim={active}
            state={state}
            dayTime={dayTime}
            onClose={() => toggle(section)}
            onOpenSkillsDrawer={() => onOpenDrawer('skills')}
            onOpenSocialDrawer={() => onOpenDrawer('social')}
            onGoToWork={onGoToWork}
            onSelectSim={onSelectSim}
          />
        )}
        <SimControlBar
          openSection={section}
          lowNeeds={lowNeeds}
          buildDisabled={!!state.visitingFriendId}
          onToggleSection={toggle}
          onBuild={onEnterBuild}
        />
      </div>
    </>
  );
};
