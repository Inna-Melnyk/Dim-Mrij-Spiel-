import React, { useState } from 'react';
import { Check, ChevronLeft, Gift, Star, X } from 'lucide-react';
import { LIFE_REWARDS, WISH_MAP, lifeGoalOf } from '../../data/wishes';
import { goalStage, hasWishes, MAX_WISHES, rewardProblem } from '../../engine/dailyLife';
import { GameState, SimCharacter } from '../../types/game';

interface Props {
  sim: SimCharacter;
  state: GameState;
  onDropWish: (simId: string, wishId: string) => void;
  onBuyReward: (simId: string, rewardId: string) => void;
}

/** Wishes of the moment, the dream of a lifetime and what the earned stars can buy */
export const WishesPanel: React.FC<Props> = ({ sim, state, onDropWish, onBuyReward }) => {
  const [shop, setShop] = useState(false);
  if (!hasWishes(sim)) return <p className="py-3 text-[12px] text-slate-300">Бажання з’являться, коли малюк підросте.</p>;

  const stars = sim.lifePoints ?? 0;
  const goal = lifeGoalOf(sim);
  const at = goalStage(sim);
  const dreams = sim.appearance.ageGroup !== 'child';
  const step = goal.stages[at];

  const purse = (
    <span
      className="flex items-center gap-1 text-[13px] font-extrabold text-amber-300 font-mono-num"
      aria-label={`Зірки: ${stars}`}
    >
      <Star className="w-4 h-4 fill-current" />
      {stars}
    </span>
  );

  if (shop)
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShop(false)}
            className="hud-press h-9 pl-1.5 pr-3 rounded-xl bg-white/8 text-[12px] font-bold text-white flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Бажання
          </button>
          {purse}
        </div>
        <ul className="space-y-1.5">
          {LIFE_REWARDS.map((r) => {
            const problem = rewardProblem(sim, r);
            const owned = problem === 'Уже є';
            return (
              <li key={r.id} className="rounded-xl bg-white/6 px-2.5 py-2 flex items-center gap-2.5">
                <span className="text-xl leading-none shrink-0" aria-hidden>
                  {r.icon}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[12px] font-extrabold text-white leading-tight">{r.name}</span>
                  <span className="block text-[11px] text-slate-300 leading-snug">{r.about}</span>
                </span>
                <button
                  type="button"
                  disabled={Boolean(problem)}
                  onClick={() => onBuyReward(sim.id, r.id)}
                  aria-label={owned ? `${r.name}: уже є` : `Узяти «${r.name}» за ${r.cost} зірок`}
                  className="hud-press h-9 min-w-[64px] px-2 rounded-xl bg-amber-400 text-slate-950 text-[12px] font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:bg-white/8 disabled:text-slate-400 disabled:cursor-default"
                >
                  {owned ? <Check className="w-4 h-4 text-emerald-300" /> : <>{r.cost} ★</>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );

  return (
    <div className="space-y-2">
      <ul className="space-y-1.5" aria-live="polite">
        {(sim.wishesDone ?? []).slice(0, Math.max(0, MAX_WISHES - (sim.wishes?.length ?? 0))).map((w) => (
          <li key={w.id} className="hud-pop rounded-xl bg-emerald-500/20 border border-emerald-400/40 pl-2.5 pr-3 h-11 flex items-center gap-2">
            <Check className="w-5 h-5 text-emerald-300 shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-[12px] font-bold text-white leading-tight truncate">{w.label}</span>
              <span className="block text-[11px] text-emerald-200 leading-tight">Здійснилося</span>
            </span>
            <span className="text-[13px] font-extrabold text-amber-300 font-mono-num shrink-0">+{w.points} ★</span>
          </li>
        ))}
        {(sim.wishes ?? []).map((w) => {
          const d = WISH_MAP[w.defId];
          if (!d) return null;
          return (
            <li key={w.id} className="rounded-xl bg-white/6 pl-2.5 pr-1 h-11 flex items-center gap-2">
              <span className="text-lg leading-none shrink-0" aria-hidden>
                {d.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[12px] font-semibold text-white leading-tight truncate">{d.label(w)}</span>
                <span className="block text-[11px] text-slate-300 leading-tight truncate">{d.how}</span>
              </span>
              {w.target > 1 && (
                <span className="text-[11px] text-slate-300 font-mono-num shrink-0">
                  {Math.min(w.target, Math.floor(w.progress))}/{w.target}
                </span>
              )}
              <span className="text-[12px] font-extrabold text-amber-300 font-mono-num shrink-0">+{d.points}</span>
              <button
                type="button"
                onClick={() => onDropWish(sim.id, w.id)}
                className="hud-press w-9 h-9 rounded-lg text-slate-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label={`Відмовитися від бажання: ${d.label(w)}`}
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          );
        })}
        {!sim.wishes?.length && !sim.wishesDone?.length && (
          <li className="py-1.5 text-[12px] text-slate-300">Поки нічого не хочеться. Нові бажання з’являться згодом.</li>
        )}
      </ul>

      <button
        type="button"
        onClick={() => setShop(true)}
        className="hud-press w-full h-10 px-3 rounded-xl bg-amber-400/15 text-[12px] font-extrabold text-amber-100 flex items-center gap-2 cursor-pointer"
      >
        <Gift className="w-4 h-4 text-amber-300" />
        <span className="flex-1 text-left">Нагороди за зірки</span>
        {purse}
      </button>

      {dreams && (
        <div className="rounded-xl bg-white/6 p-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xl leading-none" aria-hidden>
              {goal.icon}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[12px] font-extrabold text-white leading-tight">{goal.id}</span>
              <span className="block text-[11px] text-slate-300 leading-snug">{goal.about}</span>
            </span>
            <span className="flex gap-1" aria-label={`Пройдено ${at} з ${goal.stages.length}`}>
              {goal.stages.map((_, i) => (
                <span key={i} className={`w-2.5 h-2.5 rounded-full ${i < at ? 'bg-amber-300' : 'bg-white/20'}`} />
              ))}
            </span>
          </div>
          {step ? (
            <ul className="mt-2 space-y-1.5">
              {step.map((r) => {
                const now = Math.min(r.target, r.now(sim, state));
                return (
                  <li key={r.label} className="text-[11px]">
                    <span className="flex justify-between gap-2 text-slate-200">
                      <span>{r.label}</span>
                      <span className="font-mono-num text-slate-300">
                        {Math.floor(now).toLocaleString('uk-UA')}/{r.target.toLocaleString('uk-UA')}
                      </span>
                    </span>
                    <span className="mt-1 block h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <span className="block h-full rounded-full bg-amber-300" style={{ width: `${(now / r.target) * 100}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-[12px] font-bold text-amber-200">Мрія життя здійснилася!</p>
          )}
        </div>
      )}
    </div>
  );
};
