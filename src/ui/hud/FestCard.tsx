import React, { useState } from 'react';
import { Check, ChevronUp, Star } from 'lucide-react';
import { GIFT_PRICE, TRADITION_MAP, type TraditionId } from '../../data/holidays';
import { festCount, festGrade, festNeed, festPeople, traditionLock } from '../../engine/holidays';
import type { GameState } from '../../types/game';

/** Today's holiday: its traditions, what is done already and buttons that call the family together */
export const FestCard: React.FC<{ state: GameState; onStart: (id: TraditionId) => void }> = ({ state, onStart }) => {
  const fest = state.fest!;
  const [open, setOpen] = useState(() => window.innerWidth >= 680);
  const { stars } = festGrade(state);
  const people = festPeople(state);
  return (
    <section className="w-[262px] rounded-2xl bg-[#101a19]/95 border border-white/12 text-slate-100 shadow-xl overflow-hidden" aria-label={fest.name}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full min-h-[44px] px-3 flex items-center gap-2 text-left cursor-pointer">
        <span className="text-lg leading-none" aria-hidden="true">{fest.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold leading-tight truncate">{fest.name}</span>
          <span className="block text-[11px] text-slate-400 leading-tight">сьогодні до 22:00</span>
        </span>
        <span className="flex" aria-label={`Зірки: ${stars} з 3`}>
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`w-4 h-4 ${n <= stars ? 'text-amber-300 fill-amber-300' : 'text-slate-600'}`} />
          ))}
        </span>
        <ChevronUp className={`w-4 h-4 text-slate-400 transition-transform ${open ? '' : 'rotate-180'}`} />
      </button>
      {open && (
        <ul className="px-3 pb-2.5 space-y-0.5">
          {fest.traditions.map((id) => {
            const t = TRADITION_MAP[id];
            const need = festNeed(t, people);
            const n = Math.min(need, festCount(fest, id));
            const done = n >= need;
            const lock = done ? null : traditionLock(state, id);
            return (
              <li key={id} className="min-h-[38px] flex items-center gap-2 text-[12px]">
                <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${done ? 'bg-emerald-500 text-slate-950' : 'bg-white/8'}`}>
                  {done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <span className="text-[11px] leading-none">{t.icon}</span>}
                </span>
                <span className={`min-w-0 flex-1 leading-tight ${done ? 'text-slate-400' : ''}`}>
                  {t.label}
                  {!done && need > 1 && <span className="ml-1 text-slate-400 font-mono-num">{n}/{need}</span>}
                  {lock && <span className="block text-[10.5px] text-slate-400">{lock}</span>}
                </span>
                {!done && !lock && (
                  <button type="button" onClick={() => onStart(id)} className="hud-press min-h-[34px] px-2.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold cursor-pointer">
                    {id === 'gifts' ? `від §${GIFT_PRICE}` : t.people ? 'Разом' : 'Почати'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
