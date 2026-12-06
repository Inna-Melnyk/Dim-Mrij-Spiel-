import React from 'react';
import { Activity, Backpack, Briefcase, Hammer, HeartHandshake, LucideIcon, Smile, Sparkles } from 'lucide-react';
import { HudSection } from '../uiPrefs';
import { useT } from '../i18n';

export const SECTION_ICONS: Array<{ id: HudSection; icon: LucideIcon; color: string }> = [
  { id: 'needs', icon: Activity, color: '#34d399' },
  { id: 'skills', icon: Sparkles, color: '#38bdf8' },
  { id: 'career', icon: Briefcase, color: '#fbbf24' },
  { id: 'relationships', icon: HeartHandshake, color: '#f472b6' },
  { id: 'personality', icon: Smile, color: '#a78bfa' },
  { id: 'inventory', icon: Backpack, color: '#fb923c' },
];

interface Props {
  openSection: HudSection | null;
  lowNeeds: number;
  buildDisabled: boolean;
  onToggleSection: (s: HudSection) => void;
  onBuild: () => void;
}

/** Bottom-right cluster: six info sections of the active Sim plus a separate house button for build mode. */
export const SimControlBar: React.FC<Props> = ({ openSection, lowNeeds, buildDisabled, onToggleSection, onBuild }) => {
  const { t } = useT();
  return (
    <div className="flex items-end gap-2">
      <nav className="hud-panel rounded-[26px] p-1.5 grid grid-cols-3 gap-1" aria-label={t('household')}>
        {SECTION_ICONS.map(({ id, icon: Icon, color }) => {
          const on = openSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onToggleSection(id)}
              aria-pressed={on}
              aria-label={t(id)}
              title={t(id)}
              className={`hud-press relative w-12 h-12 rounded-[18px] flex items-center justify-center cursor-pointer transition-colors ${
                on ? 'bg-white/16' : 'hover:bg-white/8'
              }`}
              style={on ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}
            >
              <Icon className="w-[22px] h-[22px]" style={{ color: on ? color : '#cbd5e1' }} strokeWidth={2.2} />
              {id === 'needs' && lowNeeds > 0 && (
                <span
                  className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center"
                  aria-label={`${t('lowNeed')}: ${lowNeeds}`}
                >
                  {lowNeeds}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <button
        type="button"
        onClick={onBuild}
        disabled={buildDisabled}
        aria-label={t('build')}
        title={t('build')}
        className={`hud-press w-[62px] h-[62px] rounded-full flex items-center justify-center shadow-xl border-2 ${
          buildDisabled
            ? 'bg-slate-700/80 border-white/10 text-slate-500 cursor-not-allowed'
            : 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-200/70 text-slate-950 cursor-pointer'
        }`}
      >
        <Hammer className="w-7 h-7" strokeWidth={2.2} />
      </button>
    </div>
  );
};
