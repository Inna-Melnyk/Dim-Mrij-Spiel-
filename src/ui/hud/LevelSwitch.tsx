import React from 'react';

/** Which floor is on view: the house as two storeys, the chosen one is lit */
export const LevelSwitch: React.FC<{ level: 1 | 2; onLevel: (level: 1 | 2) => void }> = ({ level, onLevel }) => (
  <div className="flex flex-col rounded-xl overflow-hidden bg-[#101a19]/95 border border-white/12 shadow-lg" role="group" aria-label="Поверх">
    {([2, 1] as const).map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onLevel(n)}
        aria-pressed={level === n}
        aria-label={`${n} поверх`}
        title={`${n} поверх`}
        className={`hud-press w-10 h-10 text-[15px] font-extrabold cursor-pointer ${
          level === n ? 'bg-emerald-500 text-white' : 'text-slate-300 hover:bg-white/10'
        }`}
      >
        {n}
      </button>
    ))}
  </div>
);
