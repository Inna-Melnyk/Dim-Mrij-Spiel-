import React from 'react';
import { Plus } from 'lucide-react';
import { getSimEmotion } from '../../engine/gameLogic';
import { SimCharacter } from '../../types/game';
import { useT } from '../i18n';
import { SimPortrait } from './SimPortrait';

interface Props {
  household: SimCharacter[];
  activeSimId: string;
  dayTime: number;
  portraitScale: number;
  onSelectSim: (id: string) => void;
  /** Opens the editor where a new member can be added (household limit: 6). */
  onAddMember?: () => void;
}

/**
 * Bottom-left family strip: the active Sim's portrait first and larger, then every other
 * member of the household. Tap a portrait to take control of that Sim.
 */
export const HouseholdBar: React.FC<Props> = ({ household, activeSimId, dayTime, portraitScale, onSelectSim, onAddMember }) => {
  const { t, emotion: emoLabel } = useT();
  const active = household.find((s) => s.id === activeSimId) ?? household[0];
  if (!active) return null;
  const others = household.filter((s) => s.id !== active.id);
  const big = Math.round(68 * portraitScale);
  const small = Math.round(48 * portraitScale);
  const activeEmo = getSimEmotion(active, dayTime);

  return (
    <nav
      className="hud-panel flex items-end gap-2.5 pl-2.5 pr-3 py-2.5 rounded-[28px] max-w-full"
      aria-label={t('household')}
    >
      <div className="flex flex-col items-center gap-1 shrink-0">
        <SimPortrait
          appearance={active.appearance}
          name={active.name}
          size={big}
          emotionId={activeEmo.id}
          emotionColor={activeEmo.color}
          active
        />
        <div className="w-full flex flex-col items-center gap-0.5" style={{ maxWidth: big + 16 }}>
          <span className="text-[11px] font-bold text-white leading-none truncate max-w-full">
            {active.name.split(' ')[0]}
          </span>
          <span
            className="h-1 rounded-full bg-white/12 overflow-hidden"
            style={{ width: big * 0.8 }}
            title={`${emoLabel(activeEmo.id)} · ${activeEmo.score}%`}
          >
            <span
              className="block h-full rounded-full transition-[width] duration-300"
              style={{ width: `${activeEmo.score}%`, backgroundColor: activeEmo.color }}
            />
          </span>
        </div>
      </div>

      {(others.length > 0 || onAddMember) && (
        <div className="flex items-center gap-2 overflow-x-auto thin-scroll pb-1 -mb-1 min-w-0">
          {others.map((sim) => {
            const emo = getSimEmotion(sim, dayTime);
            return (
              <button
                key={sim.id}
                type="button"
                onClick={() => onSelectSim(sim.id)}
                className="hud-press shrink-0 rounded-full p-1 cursor-pointer"
                aria-label={`${t('switchTo')}: ${sim.name} (${emoLabel(emo.id)})`}
                title={sim.name}
              >
                <SimPortrait
                  appearance={sim.appearance}
                  name={sim.name}
                  size={small}
                  emotionId={emo.id}
                  emotionColor={emo.color}
                  dimmed
                />
              </button>
            );
          })}
          {onAddMember && household.length < 6 && (
            <button
              type="button"
              onClick={onAddMember}
              className="hud-press shrink-0 rounded-full flex items-center justify-center border-2 border-dashed border-white/25 text-slate-300 hover:text-white hover:border-white/50 cursor-pointer m-1"
              style={{ width: Math.round(small * 0.72), height: Math.round(small * 0.72) }}
              aria-label={t('addMember')}
              title={t('addMember')}
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </nav>
  );
};
