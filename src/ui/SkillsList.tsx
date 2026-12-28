import { TRAITS } from '../data/traits';
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SKILL_META } from '../data/catalog';
import { SKILL_CATEGORIES, SKILL_GUIDE } from '../data/skills';
import { SKILL_KEYS } from '../engine/skills';
import { GameState, SimCharacter, SkillKey } from '../types/game';
import { SkillBar, SkillDetails } from './SkillCard';

/** Every skill by category; a tap opens the details in place */
export const SkillsList: React.FC<{ sim: SimCharacter; state: GameState }> = ({ sim, state }) => {
  const [open, setOpen] = useState<SkillKey | null>(null);
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-300">
        Характер: <span className="font-semibold text-white">{sim.traits.map((t) => TRAITS[t].label).join(', ')}</span>
      </p>
      {SKILL_CATEGORIES.map((cat) => (
        <section key={cat.id} aria-label={cat.label}>
          <h3 className="mb-1.5 text-[13px] font-extrabold text-white">{cat.label}</h3>
          <ul className="space-y-1.5">
            {SKILL_KEYS.filter((k) => SKILL_GUIDE[k].category === cat.id).map((k) => {
              const { level, xp } = sim.skills[k] ?? { level: 1, xp: 0 };
              const on = open === k;
              return (
                <li key={k} className="rounded-xl bg-white/6">
                  <button
                    type="button"
                    aria-expanded={on}
                    onClick={() => setOpen(on ? null : k)}
                    className="hud-press w-full min-h-[52px] px-3 py-2 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-bold text-white">
                        {SKILL_META[k].label}
                        <span className="font-mono-num text-slate-200">{level}</span>
                      </span>
                      <SkillBar skill={k} level={level} xp={xp} />
                    </span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-slate-300 transition-transform ${on ? 'rotate-180' : ''}`} />
                  </button>
                  {on && (
                    <div className="px-3 pb-3">
                      <SkillDetails sim={sim} state={state} skill={k} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};
