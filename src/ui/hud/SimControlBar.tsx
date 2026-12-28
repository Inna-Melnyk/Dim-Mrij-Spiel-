import React from 'react';
import { WorkCall } from '../../engine/career';
import { Activity, Baby, Star, Backpack, Briefcase, HeartHandshake, LucideIcon, Smile, Sparkles, GraduationCap } from 'lucide-react';
import { HudSection } from '../uiPrefs';
import { useT } from '../i18n';

export const SECTION_ICONS: Array<{ id: HudSection; icon: LucideIcon; color: string }> = [
  { id: 'needs', icon: Activity, color: '#34d399' },
  { id: 'wishes', icon: Star, color: '#fde047' },
  { id: 'skills', icon: Sparkles, color: '#38bdf8' },
  { id: 'career', icon: Briefcase, color: '#fbbf24' },
  { id: 'relationships', icon: HeartHandshake, color: '#f472b6' },
  { id: 'personality', icon: Smile, color: '#a78bfa' },
  { id: 'inventory', icon: Backpack, color: '#fb923c' },
];

interface Props {
  openSection: HudSection;
  panelOpen?: boolean;
  lowNeeds: number;
  borderClass?: string;
  /** Marks the career icon: green when it is time to leave for work, red when running late */
  workCall?: WorkCall;
  /** The career section is school for children and teens, childcare for the little ones */
  young?: 'school' | 'care' | null;
  onSelectSection: (s: HudSection) => void;
}

/** The section icons of the active Sim as the tab row of the info card; the chosen section is shown in the info panel below. */
export const SimControlBar: React.FC<Props> = ({
  openSection,
  panelOpen = true,
  lowNeeds,
  borderClass = 'border-b border-white/10',
  workCall = 'none',
  young = null,
  onSelectSection,
}) => {
  const { t } = useT();
  return (
    <nav className={`p-1 grid grid-cols-7 gap-1 ${borderClass}`} aria-label={t('household')}>
      {SECTION_ICONS.map(({ id, icon: SectionIcon, color }) => {
        const own = id === 'career' ? young : null;
        const Icon = own === 'school' ? GraduationCap : own === 'care' ? Baby : SectionIcon;
        const label = own ? t(own) : t(id);
        const selected = openSection === id;
        const on = selected && panelOpen;
        return (
          <button
            key={id}
            data-guide={id}
            type="button"
            onClick={() => onSelectSection(id)}
            aria-pressed={on}
            aria-label={label}
            title={label}
            className={`hud-press relative h-11 rounded-[16px] flex items-center justify-center cursor-pointer transition-colors ${
              on ? 'bg-white/16' : 'hover:bg-white/8'
            }`}
            style={on ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}
          >
            <Icon className="w-[21px] h-[21px]" style={{ color: on ? color : '#cbd5e1' }} strokeWidth={2.2} />
            {id === 'career' && workCall !== 'none' && (
              <span
                className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ${
                  workCall === 'late' ? 'bg-rose-500 motion-safe:animate-pulse' : 'bg-emerald-400'
                }`}
              />
            )}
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
  );
};
