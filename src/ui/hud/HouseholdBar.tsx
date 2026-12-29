import React from 'react';
import { Plus } from 'lucide-react';
import { getSimEmotion } from '../../engine/gameLogic';
import { awayPlace } from '../../engine/gameTime';
import { SimCharacter } from '../../types/game';
import { useT } from '../i18n';
import { SimPortrait } from './SimPortrait';

interface Props {
  household: SimCharacter[];
  activeSimId: string;
  dayTime: number;
  portraitScale: number;
  compact?: boolean;
  onSelectSim: (id: string) => void;
  /** Opens the editor where a new member can be added (household limit: 6). */
  onAddMember?: () => void;
}

/**
 * Bottom-left family strip: the active Sim's portrait first and larger, then every other
 * member of the household. Tap a portrait to take control of that Sim.
 */
export const HouseholdBar: React.FC<Props> = ({
  household,
  activeSimId,
  dayTime,
  portraitScale,
  compact = false,
  onSelectSim,
  onAddMember,
}) => {
  const { t, emotion: emoLabel } = useT();
  const active = household.find((s) => s.id === activeSimId) ?? household[0];
  if (!active) return null;
  const others = household.filter((s) => s.id !== active.id);
  const big = compact ? 40 : Math.round(68 * portraitScale);
  const small = compact ? 34 : Math.round(48 * portraitScale);
  const activeEmo = getSimEmotion(active, dayTime);

  if (compact) {
    return (
      <nav
        className="hud-panel flex items-center gap-2 px-2 py-1.5 rounded-2xl max-w-full"
        aria-label={t('household')}
      >
        <div className="flex items-center gap-2 shrink-0">
          <SimPortrait
            appearance={active.appearance}
            name={active.name}
            size={big}
            away={awayPlace(active)}
            ill={Boolean(active.ill)}
            emotionId={activeEmo.id}
            emotionColor={activeEmo.color}
            active
          />
          <div className="flex flex-col gap-1 min-w-0 max-w-[82px]">
            <span className="text-[11px] font-bold text-white leading-none truncate">
              {active.name.split(' ')[0]}
            </span>
            <span
              className="h-1 w-12 rounded-full bg-white/12 overflow-hidden"
              title={`${emoLabel(activeEmo.id)} · ${activeEmo.score}%`}
            >
              <span
                className="block h-full rounded-full transition-[width] duration-300"
                style={{ width: `${activeEmo.score}%`, backgroundColor: activeEmo.color }}
              />
            </span>
          </div>
        </div>

        {(others.length > 0 || (onAddMember && household.length < 6)) && (
          <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll min-w-0 pl-1 border-l border-white/10">
            {others.map((sim) => {
              const emo = getSimEmotion(sim, dayTime);
              return (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => onSelectSim(sim.id)}
                  className="hud-press shrink-0 rounded-full p-0.5 cursor-pointer"
                  aria-label={`${t('switchTo')}: ${sim.name} (${awayPlace(sim) === 'work' ? t('atWork') : awayPlace(sim) === 'school' ? t('inClass') : awayPlace(sim) === 'daycare' ? t('atDaycare') : awayPlace(sim) === 'town' ? t('inTown') : emoLabel(emo.id)})`}
                  title={sim.name}
                >
                  <SimPortrait
                    appearance={sim.appearance}
                    name={sim.name}
                    size={small}
                    away={awayPlace(sim)}
                    ill={Boolean(sim.ill)}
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
                className="hud-press shrink-0 w-8 h-8 rounded-full flex items-center justify-center border border-dashed border-white/25 text-slate-300 hover:text-white hover:border-white/50 cursor-pointer"
                aria-label={t('addMember')}
                title={t('addMember')}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </nav>
    );
  }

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
          away={awayPlace(active)}
          ill={Boolean(active.ill)}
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
                aria-label={`${t('switchTo')}: ${sim.name} (${awayPlace(sim) === 'work' ? t('atWork') : awayPlace(sim) === 'school' ? t('inClass') : awayPlace(sim) === 'daycare' ? t('atDaycare') : awayPlace(sim) === 'town' ? t('inTown') : emoLabel(emo.id)})`}
                title={sim.name}
              >
                <SimPortrait
                  appearance={sim.appearance}
                  name={sim.name}
                  size={small}
                  away={awayPlace(sim)}
                  ill={Boolean(sim.ill)}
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
