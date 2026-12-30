import React, { useState } from 'react';
import { ChevronRight, Plus, Star, Trash2 } from 'lucide-react';
import { HOLIDAY_ICONS, HOLIDAY_IDEAS, MAX_OWN_HOLIDAYS, MAX_TRADITIONS, TRADITION_MAP, TRADITIONS, type OwnHoliday, type TraditionId } from '../data/holidays';
import { holidayProblem, isTaken } from '../engine/holidays';
import { HOLIDAYS, nextHoliday, SEASON_META, seasonOf, type SeasonId } from '../engine/seasons';
import { getWeekday, weekdayName, weekdayShortByIndex } from '../engine/weekdays';
import type { GameState } from '../types/game';

const SEASONS = Object.keys(SEASON_META) as SeasonId[];
const chip = (on: boolean) => `hud-press rounded-xl text-xs font-bold cursor-pointer disabled:opacity-35 disabled:cursor-default ${on ? 'bg-emerald-500 text-slate-950' : 'bg-white/6 hover:bg-white/12'}`;

interface Props {
  state: GameState;
  onSave: (h: OwnHoliday) => void;
  onRemove: (id: string) => void;
}

/** The family's year: the town's holidays and the ones it makes up itself */
export const HolidaysPage: React.FC<Props> = ({ state, onSave, onRemove }) => {
  const [edit, setEdit] = useState<OwnHoliday | null>(null);
  const own = state.ownHolidays ?? [];
  const next = nextHoliday(state.day, own);

  if (edit)
    return (
      <Editor
        key={edit.id}
        state={state}
        start={edit}
        old={own.some((h) => h.id === edit.id)}
        onBack={() => setEdit(null)}
        onSave={(h) => {
          onSave(h);
          setEdit(null);
        }}
        onRemove={() => {
          onRemove(edit.id);
          setEdit(null);
        }}
      />
    );

  const make = () => {
    const season = seasonOf(state.day);
    const free = SEASONS.slice(SEASONS.indexOf(season))
      .concat(SEASONS)
      .flatMap((s) => [5, 6, 0, 1, 2, 3, 4].map((weekday) => ({ id: '', season: s, weekday })))
      .find((d) => !isTaken(state, d) && !(d.season === season && d.weekday <= getWeekday(state.day)));
    setEdit({ id: `own_${Date.now()}`, name: '', icon: HOLIDAY_ICONS[own.length % HOLIDAY_ICONS.length], season: free?.season ?? season, weekday: free?.weekday ?? 5, dayOff: true, traditions: [] });
  };

  const row = (h: { id: string; name: string; icon: string; weekday: number; traditions: TraditionId[] }) => {
    const stars = state.festStars?.[h.id];
    return (
      <>
        <span className="text-xl leading-none w-7 text-center" aria-hidden="true">{h.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold truncate">{h.name}</span>
          <span className="block text-[11px] text-slate-400 truncate">
            {next.holiday.id === h.id ? (next.day === state.day ? 'сьогодні' : next.day - state.day === 1 ? 'завтра' : `через ${next.day - state.day} дн.`) : weekdayName(state.day - getWeekday(state.day) + h.weekday).toLowerCase()} · {h.traditions.map((t) => TRADITION_MAP[t].icon).join(' ')}
          </span>
        </span>
        {stars !== undefined && (
          <span className="flex shrink-0" aria-label={`Минулого разу зірок: ${stars}`}>
            {[1, 2, 3].map((n) => (
              <Star key={n} className={`w-3.5 h-3.5 ${n <= stars ? 'text-amber-300 fill-amber-300' : 'text-slate-600'}`} />
            ))}
          </span>
        )}
      </>
    );
  };

  return (
    <div className="space-y-3">
      <button type="button" disabled={own.length >= MAX_OWN_HOLIDAYS} onClick={make} className="hud-press w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[13px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-white/8 disabled:text-slate-400 disabled:cursor-default">
        <Plus className="w-4 h-4" />
        {own.length >= MAX_OWN_HOLIDAYS ? `Уже ${MAX_OWN_HOLIDAYS} власні свята` : 'Придумати своє свято'}
      </button>
      {SEASONS.map((s) => (
        <section key={s}>
          <h3 className="mb-1 px-0.5 text-xs font-bold" style={{ color: SEASON_META[s].color }}>
            {SEASON_META[s].icon} {SEASON_META[s].name}
          </h3>
          <div className="space-y-1.5">
            {[...HOLIDAYS.filter((h) => h.season === s).map((h) => ({ h, mine: undefined as OwnHoliday | undefined })), ...own.filter((h) => h.season === s).map((h) => ({ h, mine: h as OwnHoliday | undefined }))]
              .sort((a, b) => a.h.weekday - b.h.weekday)
              .map(({ h, mine }) =>
                mine ? (
                  <button key={h.id} type="button" onClick={() => setEdit(mine)} aria-label={`Змінити: ${h.name}`} className="hud-press w-full min-h-[52px] px-3 rounded-xl bg-emerald-500/14 hover:bg-emerald-500/24 flex items-center gap-2.5 text-left cursor-pointer">
                    {row(h)}
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ) : (
                  <div key={h.id} className="min-h-[52px] px-3 rounded-xl bg-white/5 flex items-center gap-2.5">
                    {row(h)}
                  </div>
                )
              )}
          </div>
        </section>
      ))}
    </div>
  );
};

const Editor: React.FC<{ state: GameState; start: OwnHoliday; old: boolean; onBack: () => void; onSave: (h: OwnHoliday) => void; onRemove: () => void }> = ({ state, start, old, onBack, onSave, onRemove }) => {
  const [h, setH] = useState(start);
  const [sure, setSure] = useState(false);
  const change = (patch: Partial<OwnHoliday>) => setH((o) => ({ ...o, ...patch }));
  const problem = holidayProblem(state, h);
  const ideas = HOLIDAY_IDEAS.filter((n) => !(state.ownHolidays ?? []).some((o) => o.name === n)).slice(0, 4);
  const label = 'mb-1.5 px-0.5 text-xs font-bold text-slate-400';
  return (
    <div className="space-y-4">
      <div>
        <label className={label} htmlFor="holiday-name">Назва</label>
        <input
          id="holiday-name"
          value={h.name}
          maxLength={24}
          placeholder="Наприклад, День родини"
          onChange={(e) => change({ name: e.target.value })}
          className="mt-1.5 w-full h-11 px-3 rounded-xl bg-white/8 border border-white/12 text-[16px] text-white placeholder:text-slate-500 outline-none focus:border-emerald-400"
        />
        {!h.name && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ideas.map((n) => (
              <button key={n} type="button" onClick={() => change({ name: n })} className={`${chip(false)} min-h-[36px] px-2.5`}>
                {n}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Значок">
        {HOLIDAY_ICONS.map((i) => (
          <button key={i} type="button" role="radio" aria-checked={h.icon === i} aria-label={`Значок ${i}`} onClick={() => change({ icon: i })} className={`hud-press h-11 rounded-xl text-xl leading-none cursor-pointer ${h.icon === i ? 'bg-emerald-500/30 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}>
            {i}
          </button>
        ))}
      </div>
      <div>
        <h3 className={label}>Коли святкуємо щороку</h3>
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Пора року">
          {SEASONS.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={h.season === s} onClick={() => change({ season: s })} className={`${chip(h.season === s)} min-h-[40px]`}>
              {SEASON_META[s].name}
            </button>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1" role="radiogroup" aria-label="День тижня">
          {Array.from({ length: 7 }, (_, i) => (
            <button key={i} type="button" role="radio" aria-checked={h.weekday === i} disabled={isTaken(state, { id: h.id, season: h.season, weekday: i })} onClick={() => change({ weekday: i })} className={`${chip(h.weekday === i)} min-h-[40px]`}>
              {weekdayShortByIndex(i, 'uk')}
            </button>
          ))}
        </div>
        <button type="button" role="switch" aria-checked={h.dayOff} onClick={() => change({ dayOff: !h.dayOff })} className="hud-press mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-3 text-left cursor-pointer">
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold">Вихідний для родини</span>
            <span className="block text-[11px] text-slate-400">Без роботи, школи й зарплати</span>
          </span>
          <span className={`w-10 h-6 rounded-full p-0.5 transition-colors ${h.dayOff ? 'bg-emerald-500' : 'bg-white/15'}`} aria-hidden="true">
            <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${h.dayOff ? 'translate-x-4' : ''}`} />
          </span>
        </button>
      </div>
      <div>
        <h3 className={label}>
          Традиції, до {MAX_TRADITIONS} <span className="font-mono-num">({h.traditions.length}/{MAX_TRADITIONS})</span>
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {TRADITIONS.map((t) => {
            const on = h.traditions.includes(t.id);
            return (
              <button key={t.id} type="button" aria-pressed={on} disabled={!on && h.traditions.length >= MAX_TRADITIONS} onClick={() => change({ traditions: on ? h.traditions.filter((x) => x !== t.id) : [...h.traditions, t.id] })} className={`${chip(on)} min-h-[44px] px-2.5 flex items-center gap-2 text-left leading-tight`}>
                <span className="text-base leading-none" aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-1.5">
        <button type="button" disabled={Boolean(problem)} onClick={() => onSave(h)} className="hud-press w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[13px] font-extrabold cursor-pointer disabled:bg-white/8 disabled:text-slate-400 disabled:cursor-default">
          {problem ?? 'Зберегти'}
        </button>
        <div className="flex gap-1.5">
          <button type="button" onClick={onBack} className={`${chip(false)} flex-1 min-h-[42px]`}>
            До списку
          </button>
          {old && (
            <button type="button" onClick={() => (sure ? onRemove() : setSure(true))} className={`hud-press flex-1 min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${sure ? 'bg-rose-500 text-white' : 'bg-white/6 text-rose-300 hover:bg-white/12'}`}>
              <Trash2 className="w-4 h-4" />
              {sure ? 'Точно прибрати?' : 'Прибрати'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
