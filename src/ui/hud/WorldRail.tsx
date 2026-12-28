import React from 'react';
import { Flag, Map, Smartphone } from 'lucide-react';
import { ActiveDrawer } from '../../types/game';
import { useT } from '../i18n';

interface Props {
  onOpenTown: () => void;
  onOpenDrawer: (d: ActiveDrawer) => void;
  /** Something new to look at, shown as a small dot on the icon. */
  phoneNews?: boolean;
}

/** Top-bar group for game-wide tools: the way to the town map, the phone (contacts, get-togethers, letters, town events) and scenarios. */
export const WorldRail: React.FC<Props> = ({ onOpenTown, onOpenDrawer, phoneNews }) => {
  const { t } = useT();
  const items = [
    { key: 'town', icon: Map, label: t('town'), color: '#7dd3fc', dot: false, run: onOpenTown },
    { key: 'phone', icon: Smartphone, label: t('phone'), color: '#6ee7b7', dot: phoneNews, run: () => onOpenDrawer('phone') },
    { key: 'scen', icon: Flag, label: t('scenarios'), color: '#a78bfa', dot: false, run: () => onOpenDrawer('scenarios') },
  ];
  return (
    <nav className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#101a19]/95 border border-white/12 shadow-lg">
      {items.map(({ key, icon: Icon, label, color, dot, run }) => (
        <button
          key={key}
          data-guide={key}
          type="button"
          onClick={run}
          aria-label={label}
          title={label}
          className="hud-press relative w-[38px] h-[38px] rounded-[10px] flex items-center justify-center hover:bg-white/10 cursor-pointer"
        >
          <Icon className="w-[18px] h-[18px]" style={{ color }} />
          {dot && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#101a19]" aria-hidden="true" />
          )}
        </button>
      ))}
    </nav>
  );
};
