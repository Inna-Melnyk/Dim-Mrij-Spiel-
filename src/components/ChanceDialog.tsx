import React, { useState } from 'react';
import { ChanceCard, ChanceOutcome } from '../data/wishes';
import { SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';
import { Frame } from './HousingDialog';

interface Props {
  sim: SimCharacter;
  card: ChanceCard;
  /** Decides and reports what came of it */
  onDecide: (option: 0 | 1) => ChanceOutcome | null;
  onClose: () => void;
}

const effects = (o: ChanceOutcome): string[] => {
  const sign = (n: number) => (n > 0 ? '+' : '−');
  return [
    o.money ? `${sign(o.money)}§${Math.abs(o.money)}` : '',
    o.performance ? `${sign(o.performance)}${Math.abs(o.performance)} продуктивність` : '',
    o.vacation ? '+1 вихідний' : '',
    o.mood ? o.mood.label : '',
  ].filter(Boolean);
};

/** Something happened at work and the player decides what to do */
export const ChanceDialog: React.FC<Props> = ({ sim, card, onDecide, onClose }) => {
  const [outcome, setOutcome] = useState<ChanceOutcome | null>(null);
  return (
    <Frame title={card.title}>
      <div className="mt-3 flex items-start gap-3">
        <SimPortrait appearance={sim.appearance} name={sim.name} size={56} />
        <p className="flex-1 text-[15px] font-medium leading-snug text-slate-700" aria-live="polite">
          {outcome ? outcome.text : card.text}
        </p>
      </div>
      {outcome ? (
        <>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {effects(outcome).map((t) => (
              <li key={t} className="px-3 py-1 rounded-full bg-white text-[13px] font-bold text-[#1f4f86]">
                {t}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onClose}
            className="hud-press mt-4 w-full h-12 rounded-2xl bg-[#1d9a52] text-white text-[15px] font-extrabold cursor-pointer"
          >
            Далі
          </button>
        </>
      ) : (
        <div className="mt-4 space-y-2">
          {card.options.map((o, i) => (
            <button
              key={o.label}
              type="button"
              onClick={() => setOutcome(onDecide(i as 0 | 1))}
              className="hud-press w-full min-h-[52px] px-4 py-2 rounded-2xl bg-white text-left text-[15px] font-extrabold cursor-pointer"
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
};
