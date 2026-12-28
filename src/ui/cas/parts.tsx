import React from 'react';
import type { PortraitView } from '../../three/portraits';
import type { SimAppearance } from '../../types/game';
import { usePortrait } from '../hud/SimPortrait';

export const Section: React.FC<{ title: string; children: React.ReactNode; aside?: React.ReactNode }> = ({
  title,
  children,
  aside,
}) => (
  <section>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="text-[13px] font-bold text-slate-200">{title}</h3>
      {aside}
    </div>
    {children}
  </section>
);

const on = 'bg-emerald-600/25 border-emerald-400 text-emerald-100';
const off = 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10';

/** Buttons with words; one or, with a list, several can be on */
export function Choice<T extends string>({
  options,
  value,
  onPick,
  cols = 3,
}: {
  options: Array<{ id: T; label: string }>;
  value: T | T[];
  onPick: (id: T) => void;
  cols?: number;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const active = Array.isArray(value) ? value.includes(o.id) : value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(o.id)}
            className={`min-h-[40px] px-1.5 py-1 rounded-xl leading-tight font-semibold border cursor-pointer ${o.label.length > 12 ? 'text-[11px] tracking-tight' : 'text-[12px]'} ${active ? on : off}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Colour dots and a free colour at the end */
export const Colors: React.FC<{ name: string; colors: string[]; value: string; onPick: (c: string) => void }> = ({
  name,
  colors,
  value,
  onPick,
}) => {
  const own = !colors.includes(value);
  return (
    <div className="grid grid-cols-8 gap-2">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          aria-label={`${name} ${c}`}
          aria-pressed={value === c}
          className={`aspect-square rounded-full border-2 cursor-pointer ${value === c ? 'border-white ring-2 ring-emerald-400' : 'border-white/20'}`}
          style={{ backgroundColor: c }}
        />
      ))}
      <label
        className={`relative aspect-square rounded-full border-2 overflow-hidden cursor-pointer ${own ? 'border-white ring-2 ring-emerald-400' : 'border-white/20'}`}
        style={{ background: own ? value : 'conic-gradient(#ef4444,#f59e0b,#84cc16,#06b6d4,#6366f1,#ec4899,#ef4444)' }}
        title="Свій колір"
      >
        <input
          type="color"
          value={value}
          onChange={(e) => onPick(e.target.value)}
          aria-label={`${name}: свій колір`}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </label>
    </div>
  );
};

export const Slider: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <label className="grid grid-cols-[116px_1fr] items-center gap-3 min-h-[40px]">
    <span className="text-[12.5px] leading-tight font-semibold text-slate-300">{label}</span>
    <input
      type="range"
      min={-100}
      max={100}
      step={5}
      value={Math.round(value * 100)}
      onChange={(e) => {
        // The middle is easy to find again
        const v = Number(e.target.value);
        onChange(Math.abs(v) <= 5 ? 0 : v / 100);
      }}
      className="w-full h-8 accent-emerald-500 cursor-pointer"
    />
  </label>
);

/** A picture of the same person with one thing changed */
export const LookTile: React.FC<{
  look: SimAppearance;
  view: PortraitView;
  label: string;
  active: boolean;
  onPick: () => void;
}> = ({ look, view, label, active, onPick }) => {
  const url = usePortrait(look, view);
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={`rounded-2xl border overflow-hidden cursor-pointer flex flex-col ${active ? 'border-emerald-400 bg-emerald-600/25 ring-1 ring-emerald-400' : 'border-white/10 bg-white/6 hover:bg-white/10'}`}
    >
      <span className="block w-full aspect-square">
        {url && <img src={url} alt="" draggable={false} className="w-full h-full object-contain" />}
      </span>
      <span className="px-1 pb-1.5 min-h-[30px] flex items-center justify-center text-center text-[11px] leading-[1.15] font-semibold text-slate-200">
        {label}
      </span>
    </button>
  );
};
