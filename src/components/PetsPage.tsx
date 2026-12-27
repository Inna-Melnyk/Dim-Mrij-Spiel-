import React, { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { adoptProblem, PET_PRICE, PET_TRICKS, petMood, shelterPets } from '../engine/pets';
import { GameState, Pet } from '../types/game';

/** A small drawn face in the animal's own colours */
export const PetFace: React.FC<{ pet: Pick<Pet, 'kind' | 'coat' | 'mark'>; size?: number }> = ({ pet, size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0 rounded-full bg-white/10">
    {pet.kind === 'cat' ? (
      <g fill={pet.coat}>
        <path d="M11 22 L10 7 L21 14 Z" />
        <path d="M37 22 L38 7 L27 14 Z" />
      </g>
    ) : null}
    <ellipse cx="24" cy="26" rx="14.5" ry="13.5" fill={pet.coat} />
    {pet.kind === 'dog' ? (
      <g fill={pet.mark === '#ffffff' ? pet.coat : pet.mark} stroke="rgba(0,0,0,.18)">
        <rect x="6" y="14" width="8" height="19" rx="4" transform="rotate(9 10 23)" />
        <rect x="34" y="14" width="8" height="19" rx="4" transform="rotate(-9 38 23)" />
      </g>
    ) : null}
    <ellipse cx="24" cy="32" rx={pet.kind === 'dog' ? 8 : 6.5} ry={pet.kind === 'dog' ? 6.5 : 4.8} fill={pet.mark} />
    <circle cx="18.5" cy="24" r="2.1" fill="#17181c" />
    <circle cx="29.5" cy="24" r="2.1" fill="#17181c" />
    <ellipse cx="24" cy="29" rx={pet.kind === 'dog' ? 2.7 : 1.8} ry="1.7" fill={pet.kind === 'dog' ? '#17181c' : '#c97b7b'} />
  </svg>
);

interface Props {
  state: GameState;
  onAdopt: (pet: Pet, name: string) => void;
  onRename: (id: string, name: string) => void;
  onRehome: (id: string) => void;
}

const NEEDS: Array<[keyof Pet['needs'], string, string]> = [
  ['food', 'Їжа', '#fbbf24'],
  ['fun', 'Гра', '#38bdf8'],
  ['love', 'Ласка', '#fb7185'],
  ['rest', 'Сон', '#a78bfa'],
];

/** The household's animals and the shelter */
export const PetsPage: React.FC<Props> = ({ state, onAdopt, onRename, onRehome }) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [leaving, setLeaving] = useState<string | null>(null);
  const pets = state.pets ?? [];
  const waiting = shelterPets(state.day).filter((s) => !pets.some((p) => p.id === s.id));
  const field = 'h-11 min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-[16px] font-bold outline-none focus:ring-2 focus:ring-emerald-400';

  return (
    <div className="space-y-4">
      {pets.map((p) => (
        <section key={p.id} className="rounded-xl bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <PetFace pet={p} />
            {chosen === p.id ? (
              <>
                <input aria-label="Ім’я" value={name} maxLength={14} onChange={(e) => setName(e.target.value)} className={field} />
                <button
                  type="button"
                  aria-label="Зберегти ім’я"
                  onClick={() => {
                    onRename(p.id, name);
                    setChosen(null);
                  }}
                  className="hud-press w-11 h-11 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center cursor-pointer"
                >
                  <Check className="w-5 h-5" />
                </button>
              </>
            ) : (
              <>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-extrabold truncate">{p.name}</div>
                  <div className="text-[12px] text-slate-300">{p.away ? 'На прогулянці' : petMood(p)}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Перейменувати: ${p.name}`}
                  onClick={() => {
                    setChosen(p.id);
                    setName(p.name);
                  }}
                  className="hud-press w-11 h-11 rounded-xl bg-white/8 flex items-center justify-center text-slate-300 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
            {NEEDS.map(([k, label, color]) => (
              <div key={k}>
                <div className="text-[11px] text-slate-300">{label}</div>
                <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${p.needs[k]}%`, background: p.needs[k] < 25 ? '#ef4444' : color }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 min-h-[40px]">
            <span className="text-[12px] text-slate-300">
              {Math.floor(p.tricks) ? `Трюки: ${PET_TRICKS.slice(0, Math.floor(p.tricks)).join(', ')}` : 'Трюків ще не знає'}
            </span>
            {leaving === p.id ? (
              <span className="flex gap-1.5 shrink-0">
                <button type="button" onClick={() => setLeaving(null)} className="hud-press h-10 px-3 rounded-lg bg-white/10 text-[12px] font-bold cursor-pointer">
                  Лишити
                </button>
                <button type="button" onClick={() => onRehome(p.id)} className="hud-press h-10 px-3 rounded-lg bg-rose-600 text-[12px] font-bold cursor-pointer">
                  Віддати
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setLeaving(p.id)}
                className="hud-press h-10 px-2 text-[12px] font-bold text-slate-400 cursor-pointer shrink-0"
              >
                Нова родина
              </button>
            )}
          </div>
        </section>
      ))}

      <section>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">Чекають у притулку</h3>
        <div className="space-y-1.5">
          {waiting.map((p) => {
            const lock = adoptProblem(state, p);
            const open = chosen === p.id;
            return (
              <div key={p.id} className={`rounded-xl p-2.5 ${open ? 'bg-emerald-500/15 ring-2 ring-emerald-400' : 'bg-white/5'}`}>
                <button
                  type="button"
                  disabled={Boolean(lock)}
                  onClick={() => {
                    setChosen(open ? null : p.id);
                    setName(p.name);
                  }}
                  className="w-full min-h-[48px] flex items-center gap-3 text-left cursor-pointer disabled:cursor-default"
                >
                  <PetFace pet={p} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14px] font-extrabold">{p.name}</span>
                    <span className="block text-[12px] text-slate-300">{lock ?? (p.kind === 'cat' ? 'Кіт' : 'Собака')}</span>
                  </span>
                  <span className="text-[13px] font-bold text-amber-300 font-mono-num">§{PET_PRICE[p.kind]}</span>
                </button>
                {open && !lock && (
                  <div className="mt-2 flex gap-1.5">
                    <input aria-label="Ім’я" value={name} maxLength={14} onChange={(e) => setName(e.target.value)} className={field} />
                    <button
                      type="button"
                      onClick={() => {
                        onAdopt(p, name);
                        setChosen(null);
                      }}
                      className="hud-press h-11 px-4 rounded-xl bg-emerald-500 text-slate-950 text-[13px] font-extrabold cursor-pointer shrink-0"
                    >
                      Забрати додому
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {!state.house.furniture.some((f) => f.catalogId === 'pet_bowl') && (
          <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-300">Поставте вдома миску: Будівництво → Вітальня → Для тварин.</p>
        )}
      </section>
    </div>
  );
};
