import React from 'react';
import { Calendar, Camera, Flag, Layers, Package, UserRoundPen, Users } from 'lucide-react';
import { ActiveDrawer } from '../../types/game';
import { useT } from '../i18n';

interface Props {
  onOpenDrawer: (d: ActiveDrawer) => void;
  onCycleWallMode: () => void;
  onCycleCamera: () => void;
}

/** Slim icon row above the family portraits for game-wide tools: Sims, events, friends, scenarios, content, walls, camera. */
export const WorldRail: React.FC<Props> = ({ onOpenDrawer, onCycleWallMode, onCycleCamera }) => {
  const { t } = useT();
  const items = [
    { key: 'cas', icon: UserRoundPen, label: t('cas'), color: '#34d399', run: () => onOpenDrawer('cas') },
    { key: 'events', icon: Calendar, label: t('events'), color: '#fbbf24', run: () => onOpenDrawer('events') },
    { key: 'social', icon: Users, label: t('community'), color: '#6ee7b7', run: () => onOpenDrawer('social') },
    { key: 'scen', icon: Flag, label: t('scenarios'), color: '#a78bfa', run: () => onOpenDrawer('scenarios') },
    { key: 'packs', icon: Package, label: t('packs'), color: '#a3e635', run: () => onOpenDrawer('packs') },
    { key: 'walls', icon: Layers, label: t('walls'), color: '#cbd5e1', run: onCycleWallMode },
    { key: 'cam', icon: Camera, label: t('camera'), color: '#cbd5e1', run: onCycleCamera },
  ];
  return (
    <nav className="hud-panel rounded-[22px] p-1 flex items-center gap-0.5">
      {items.map(({ key, icon: Icon, label, color, run }, i) => (
        <React.Fragment key={key}>
          {i === 5 && <span className="my-2 mx-0.5 w-px self-stretch bg-white/10" aria-hidden="true" />}
          <button
            type="button"
            onClick={run}
            aria-label={label}
            title={label}
            className="hud-press w-11 h-11 rounded-2xl flex items-center justify-center hover:bg-white/10 cursor-pointer"
          >
            <Icon className="w-5 h-5" style={{ color }} />
          </button>
        </React.Fragment>
      ))}
    </nav>
  );
};
