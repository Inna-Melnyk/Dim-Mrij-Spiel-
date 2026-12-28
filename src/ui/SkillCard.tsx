import React from 'react';
import { Check, Lock } from 'lucide-react';
import { SKILL_META } from '../data/catalog';
import { SKILL_GUIDE } from '../data/skills';
import { getSimEmotion, getActiveScenario } from '../engine/gameLogic';
import { learningPace, MAX_SKILL, skillLevel } from '../engine/skills';
import { GameState, SimCharacter, SkillKey } from '../types/game';

/** Ten segments, the current one filled as far as it has got */
export const SkillBar: React.FC<{ skill: SkillKey; level: number; xp: number }> = ({ skill, level, xp }) => (
  <span className="flex gap-[2px]" aria-hidden>
    {Array.from({ length: MAX_SKILL }, (_, i) => (
      <span
        key={i}
        className="h-1.5 flex-1 rounded-full"
        style={{
          backgroundColor:
            i < level
              ? SKILL_META[skill].color
              : i === level
                ? `color-mix(in srgb, ${SKILL_META[skill].color} ${Math.round(xp)}%, rgba(255,255,255,0.1))`
                : 'rgba(255,255,255,0.1)',
        }}
      />
    ))}
  </span>
);

/** All about one skill: progress, how fast it grows right now, how to train it, what it opens */
export const SkillDetails: React.FC<{ sim: SimCharacter; state: GameState; skill: SkillKey }> = ({ sim, state, skill }) => {
  const level = skillLevel(sim, skill);
  const xp = sim.skills[skill]?.xp ?? 0;
  const guide = SKILL_GUIDE[skill];
  const pace = learningPace(sim, skill, {
    emotion: getSimEmotion(sim, state.day * 24 + state.timeOfDay).id,
    sims: state.sims,
    doubleXp: getActiveScenario(state)?.rules.doubleXp,
  });
  const next = guide.unlocks.find((u) => u.level > level);
  return (
    <div className="space-y-2.5 text-[12px] leading-snug">
      <p className="text-slate-200">{SKILL_META[skill].description}</p>
      <p className="font-semibold text-white">
        {level >= MAX_SKILL ? 'Найвищий рівень' : `До рівня ${level + 1}: ${Math.floor(xp)}%`}
      </p>
      {level < MAX_SKILL && (
        <div>
          <p className="text-slate-300">
            Швидкість зараз: <span className="font-bold text-white font-mono-num">{Math.round(pace.mult * 100)}%</span>
          </p>
          {pace.parts.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {pace.parts.map((p) => (
                <li
                  key={p.label}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    p.pct > 0 ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200'
                  }`}
                >
                  {p.label} {p.pct > 0 ? '+' : '−'}
                  {Math.abs(p.pct)}%
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p className="text-slate-300">
        <span className="font-bold text-white">Як розвивати: </span>
        {guide.how}. Також підручник, онлайн-курс або урок у когось досвідченішого.
      </p>
      <ul className="space-y-1">
        {guide.unlocks.map((u) => {
          const open = level >= u.level;
          return (
            <li
              key={u.level}
              className={`flex items-start gap-2 rounded-lg px-2 py-1.5 ${
                u === next ? 'bg-white/10 text-white' : open ? 'text-slate-200' : 'text-slate-400'
              }`}
            >
              {open ? (
                <Check className="w-3.5 h-3.5 mt-px shrink-0 text-emerald-300" aria-label="Відкрито" />
              ) : (
                <Lock className="w-3.5 h-3.5 mt-px shrink-0" aria-label="Ще закрито" />
              )}
              <span className="w-4 shrink-0 font-bold font-mono-num">{u.level}</span>
              <span>{u.text}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
