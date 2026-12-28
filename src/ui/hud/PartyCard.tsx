import React, { useState } from 'react';
import { Check, ChevronUp, LocateFixed, Star } from 'lucide-react';
import { PARTY_GOALS, type PartySceneId } from '../../data/party';
import { EVENT_KINDS } from '../../engine/contacts';
import { partyGrade, sceneLock } from '../../engine/party';
import type { GameState } from '../../types/game';

const SCENE_TITLE: Record<PartySceneId, string> = {
  ceremony: 'Церемонія',
  waltz: 'Танець',
  cake: 'Розрізають торт',
  candles: 'Свічки на торті',
  toast: 'Тост',
};

/** A celebration at home: how long it still lasts, its goals and the buttons that start its scenes */
export const PartyCard: React.FC<{ state: GameState; onScene: (id: PartySceneId) => void; onShow: () => void }> = ({ state, onScene, onShow }) => {
  const party = state.party!;
  const [open, setOpen] = useState(() => window.innerWidth >= 680);
  const kind = EVENT_KINDS[party.kind];
  const { stars } = partyGrade(party);
  const left = Math.max(0, party.end - (state.day * 24 + state.timeOfDay));
  const time = left >= 1 ? `${Math.floor(left)} год ${Math.floor((left % 1) * 60)} хв` : `${Math.floor(left * 60)} хв`;
  return (
    <section className="w-[262px] rounded-2xl bg-[#101a19]/95 border border-white/12 text-slate-100 shadow-xl overflow-hidden" aria-label={kind.label}>
      <div className="flex">
      <button type="button" onClick={onShow} aria-label="Показати свято" title="Показати свято" className="w-11 shrink-0 flex items-center justify-center text-emerald-300 hover:bg-white/8 cursor-pointer">
        <LocateFixed className="w-[18px] h-[18px]" />
      </button>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-w-0 flex-1 min-h-[44px] pr-3 flex items-center gap-2 text-left cursor-pointer">
        <span className="text-lg leading-none" aria-hidden="true">{kind.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold leading-tight truncate">{party.scene ? SCENE_TITLE[party.scene.id] : kind.label}</span>
          <span className="block text-[11px] text-slate-400 leading-tight">ще {time}</span>
        </span>
        <span className="flex" aria-label={`Зірки: ${stars} з 3`}>
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`w-4 h-4 ${n <= stars ? 'text-amber-300 fill-amber-300' : 'text-slate-600'}`} />
          ))}
        </span>
        <ChevronUp className={`w-4 h-4 text-slate-400 transition-transform ${open ? '' : 'rotate-180'}`} />
      </button>
      </div>
      {open && (
        <ul className="px-3 pb-2.5 space-y-0.5">
          {PARTY_GOALS[party.kind].map((g) => {
            const n = Math.min(g.need, party.done[g.id] ?? 0);
            const done = n >= g.need;
            const lock = g.scene && !done ? sceneLock(state, g.scene) : null;
            return (
              <li key={g.id} className="min-h-[36px] flex items-center gap-2 text-[12px]">
                <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${done ? 'bg-emerald-500 text-slate-950' : 'bg-white/8'}`}>
                  {done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <span className="text-[11px] leading-none">{g.icon}</span>}
                </span>
                <span className={`min-w-0 flex-1 leading-tight ${done ? 'text-slate-400' : ''}`}>
                  {g.label}
                  {lock && !party.scene && <span className="block text-[10.5px] text-slate-400">{lock}</span>}
                </span>
                {done || (g.scene && party.scene) ? null : g.scene ? (
                  <button type="button" disabled={Boolean(lock)} onClick={() => onScene(g.scene!)} className="hud-press min-h-[32px] px-2.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold cursor-pointer disabled:bg-white/8 disabled:text-slate-500 disabled:cursor-default">
                    Почати
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-300 font-mono-num">{n}/{g.need}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
