import React, { useState } from 'react';
import { ArrowLeft, Home, LucideIcon, Truck, UserPlus } from 'lucide-react';
import { MAX_FAMILY, NEIGHBOUR_SAVINGS, splitProblem } from '../engine/town';
import { SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';

const money = (n: number) => `§${Math.round(n).toLocaleString('uk-UA')}`;
const firstName = (s: SimCharacter) => s.name.split(' ')[0];

export const Frame: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <div
    className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div className="town-panel hud-pop w-full max-w-md max-h-[calc(100dvh-32px)] overflow-y-auto thin-scroll rounded-3xl p-5 text-slate-900">
      <h2 className="text-xl font-extrabold text-[#1f4f86] leading-tight">{title}</h2>
      {note && <p className="mt-1 text-sm font-medium text-slate-600">{note}</p>}
      {children}
    </div>
  </div>
);

const Choice: React.FC<{ icon: LucideIcon; label: string; note: string; disabled?: boolean; onClick: () => void }> = ({
  icon: Icon,
  label,
  note,
  disabled,
  onClick,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="hud-press w-full min-h-[64px] px-4 py-2.5 rounded-2xl bg-white flex items-center gap-3.5 text-left cursor-pointer disabled:opacity-50 disabled:cursor-default"
  >
    <Icon className="w-6 h-6 shrink-0 text-[#1d9a52]" />
    <span className="min-w-0">
      <span className="block text-[15px] font-extrabold leading-tight">{label}</span>
      <span className="block mt-0.5 text-[13px] text-slate-600 leading-snug">{note}</span>
    </span>
  </button>
);

interface SplitProps {
  members: SimCharacter[];
  /** Who is marked when the dialog opens */
  chosen: string[];
  cash: number;
  onConfirm: (leaving: string[], share: number) => void;
  onBack: () => void;
}

/** Who moves out of the family, and with how much money */
export const SplitDialog: React.FC<SplitProps> = ({ members, chosen, cash, onConfirm, onBack }) => {
  const [leaving, setLeaving] = useState(chosen);
  const [typed, setTyped] = useState<number | null>(null);
  // An even share for everybody until the player sets the amount
  const share = typed ?? Math.round((cash * leaving.length) / members.length / 100) * 100;
  const problem = splitProblem(members, leaving);
  return (
    <Frame title="Хто переїжджає?" note="Нова родина отримає частину грошей і зможе купити собі дім.">
      <div className="mt-4 grid grid-cols-3 gap-2">
        {members.map((s) => {
          const on = leaving.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => setLeaving(on ? leaving.filter((id) => id !== s.id) : [...leaving, s.id])}
              className={`hud-press py-2.5 rounded-2xl flex flex-col items-center gap-1.5 text-[13px] font-extrabold cursor-pointer ${
                on ? 'bg-[#1d9a52] text-white' : 'bg-white text-slate-700'
              }`}
            >
              <SimPortrait appearance={s.appearance} name={s.name} size={52} />
              {firstName(s)}
            </button>
          );
        })}
      </div>
      <label className="mt-4 block">
        <span className="flex justify-between text-sm font-bold">
          <span className="text-slate-600">Гроші з собою</span>
          <span className="text-green-700">{money(share)}</span>
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, Math.floor(cash / 100) * 100)}
          step={100}
          value={Math.max(0, share)}
          onChange={(e) => setTyped(Number(e.target.value))}
          className="mt-2 w-full h-8 accent-[#1d9a52] cursor-pointer"
        />
        <span className="block text-[13px] text-slate-600">Вдома залишиться {money(cash - share)}</span>
      </label>
      {problem && (
        <p role="alert" className="mt-3 text-sm font-bold text-rose-700">
          {problem}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="hud-press h-12 px-5 rounded-2xl bg-white text-sm font-extrabold text-[#1f4f86] flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Назад
        </button>
        <button
          type="button"
          disabled={Boolean(problem)}
          onClick={() => onConfirm(leaving, share)}
          className="hud-press flex-1 h-12 rounded-2xl bg-[#1d9a52] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
        >
          <Truck className="w-5 h-5" />
          Переїхати
        </button>
      </div>
    </Frame>
  );
};

interface Props {
  sim: SimCharacter;
  partner: SimCharacter;
  wedding: boolean;
  /** The family at home, without the partner when they are a neighbour */
  members: SimCharacter[];
  partnerIsNeighbour: boolean;
  cash: number;
  onMoveIn: () => void;
  onMoveOut: (leaving: string[], share: number) => void;
  onLater: () => void;
}

/** After a wedding, or when two people decide to live together: where is their home going to be? */
export const HousingDialog: React.FC<Props> = ({
  sim,
  partner,
  wedding,
  members,
  partnerIsNeighbour,
  cash,
  onMoveIn,
  onMoveOut,
  onLater,
}) => {
  const [splitting, setSplitting] = useState(false);
  const everyone = partnerIsNeighbour ? [...members, partner] : members;
  const children = everyone.filter((s) => s.parentIds?.some((id) => id === sim.id || id === partner.id));
  const kids = children.filter((s) =>
    ['newborn', 'infant', 'toddler', 'child', 'teen'].includes(s.appearance.ageGroup ?? 'adult')
  );
  const couple = [sim.id, partner.id, ...kids.map((s) => s.id)];
  const apart = splitProblem(everyone, [sim.id, partner.id]);
  const full = members.length >= MAX_FAMILY;

  if (splitting)
    return (
      <SplitDialog
        members={everyone}
        chosen={splitProblem(everyone, couple) ? [sim.id, partner.id] : couple}
        cash={cash + (partnerIsNeighbour ? NEIGHBOUR_SAVINGS : 0)}
        onConfirm={onMoveOut}
        onBack={() => setSplitting(false)}
      />
    );

  return (
    <Frame
      title={
        wedding
          ? `${firstName(sim)} і ${firstName(partner)} одружилися!`
          : `${firstName(sim)} і ${firstName(partner)} житимуть разом`
      }
      note="Де буде їхній дім?"
    >
      <div className="mt-4 flex justify-center gap-3">
        <SimPortrait appearance={sim.appearance} name={sim.name} size={76} />
        <SimPortrait appearance={partner.appearance} name={partner.name} size={76} />
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {partnerIsNeighbour ? (
          <Choice
            icon={UserPlus}
            label={`${firstName(partner)} переїжджає до нас`}
            note={full ? 'Вдома вже шестеро, місця немає' : `Приносить заощадження ${money(NEIGHBOUR_SAVINGS)}`}
            disabled={full}
            onClick={onMoveIn}
          />
        ) : (
          <Choice icon={Home} label="Залишаються вдома" note="Усе як було, тільки щасливіше" onClick={onLater} />
        )}
        <Choice
          icon={Truck}
          label="Починають жити окремо"
          note={apart ?? 'Беруть частину грошей і обирають дім у місті'}
          disabled={Boolean(apart)}
          onClick={() => setSplitting(true)}
        />
        {partnerIsNeighbour && (
          <Choice icon={Home} label="Поки що кожен у себе" note="Вирішити можна пізніше в картці контакту" onClick={onLater} />
        )}
      </div>
    </Frame>
  );
};
