import React, { useState } from 'react';
import { TRAITS } from '../data/traits';
import { ADOPTION_FEE, adoptionProblem, waitingChildren } from '../engine/babies';
import { pad2 } from '../engine/career';
import { AGE_STAGE_META, getSimAgeGroup } from '../engine/lifecycle';
import { weekdayName } from '../engine/weekdays';
import { GameState, SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';

interface Props {
  state: GameState;
  onApply: (child: SimCharacter) => void;
  onCancel: () => void;
}

/** Children who are looking for a family */
export const AdoptionPage: React.FC<Props> = ({ state, onApply, onCancel }) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const coming = state.adoption;
  const lock = adoptionProblem(state);
  const known = new Set([...state.sims.map((s) => s.id.replace(/^sim_/, '').replace(/_\d+$/, '')), coming?.child.id]);
  const children = waitingChildren(state.day).filter((c) => !known.has(c.id));
  const face = (c: SimCharacter) => <SimPortrait appearance={c.appearance} name={c.name} size={56} />;

  return (
    <div className="space-y-3">
      {coming && (
        <section className="rounded-xl bg-emerald-500/15 p-3">
          <div className="flex items-center gap-3">
            {face(coming.child)}
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-extrabold">{coming.child.name} їде до вас</div>
              <div className="text-[12px] text-slate-200">
                {weekdayName(Math.floor(coming.at / 24), 'uk', true)} о {pad2(coming.at % 24)}
              </div>
            </div>
          </div>
          <button type="button" onClick={onCancel} className="hud-press mt-2.5 w-full h-11 rounded-xl bg-white/10 text-[13px] font-bold cursor-pointer">
            Скасувати й повернути §{ADOPTION_FEE}
          </button>
        </section>
      )}
      {!coming && lock && <p className="rounded-xl bg-amber-400/15 px-3 py-2.5 text-[13px] font-bold text-amber-200">{lock}</p>}
      <section>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">Шукають родину</h3>
        <div className="space-y-1.5">
          {children.map((c) => {
            const open = chosen === c.id;
            return (
              <div key={c.id} className={`rounded-xl p-2.5 ${open ? 'bg-emerald-500/15 ring-2 ring-emerald-400' : 'bg-white/5'}`}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setChosen(open ? null : c.id)}
                  className="w-full min-h-[60px] flex items-center gap-3 text-left cursor-pointer"
                >
                  {face(c)}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-extrabold">{c.name}</span>
                    <span className="block text-[12px] text-slate-300">{AGE_STAGE_META[getSimAgeGroup(c)].label}</span>
                    <span className="block text-[12px] text-slate-300">{c.traits.map((t) => TRAITS[t].label).join(', ')}</span>
                  </span>
                </button>
                {open && (
                  <button
                    type="button"
                    disabled={Boolean(lock)}
                    onClick={() => {
                      onApply(c);
                      setChosen(null);
                    }}
                    className="hud-press mt-2 w-full h-11 rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer disabled:bg-white/10 disabled:text-slate-400 disabled:cursor-default"
                  >
                    Прийняти в родину · §{ADOPTION_FEE}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-300">Дитина приїде наступного дня об 11:00. Удома має бути хтось дорослий.</p>
      </section>
    </div>
  );
};
