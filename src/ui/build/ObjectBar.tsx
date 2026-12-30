import React from 'react';
import { Check, Copy, Palette, RotateCcw, RotateCw, Trash2, X } from 'lucide-react';

interface Props {
  /** In hand and not put yet: what it costs. Without it the bar belongs to something that already stands there */
  price?: number;
  paletteOn: boolean;
  canCopy: boolean;
  onTurn: (delta: -1 | 1) => void;
  onPut: () => void;
  onPalette: () => void;
  onCopy: () => void;
  onSell: () => void;
  onLetGo: () => void;
}

const BTN = 'hud-press w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 cursor-pointer';
const PLAIN = `${BTN} text-slate-100 hover:bg-white/10`;

/** The buttons that float over the thing the player is building with */
export const ObjectBar = React.forwardRef<HTMLDivElement, Props>(({ price, paletteOn, canCopy, ...on }, ref) => (
  <div
    ref={ref}
    role="toolbar"
    aria-label="Дії з предметом"
    style={{ visibility: 'hidden' }}
    className="group hud-panel absolute top-0 left-0 z-20 rounded-[18px] p-1 flex items-center gap-0.5 will-change-transform"
  >
    <button type="button" className={PLAIN} onClick={() => on.onTurn(-1)} aria-label="Повернути ліворуч" title="Повернути ліворуч">
      <RotateCcw className="w-5 h-5" />
    </button>
    <button type="button" className={PLAIN} onClick={() => on.onTurn(1)} aria-label="Повернути праворуч" title="Повернути праворуч">
      <RotateCw className="w-5 h-5" />
    </button>
    {price === undefined ? (
      <>
        <button
          type="button"
          className={paletteOn ? `${BTN} bg-amber-400 text-slate-950` : PLAIN}
          onClick={on.onPalette}
          aria-label="Колір і матеріал"
          aria-pressed={paletteOn}
          title="Колір і матеріал"
        >
          <Palette className="w-5 h-5" />
        </button>
        {canCopy && (
          <button type="button" className={PLAIN} onClick={on.onCopy} aria-label="Ще один такий" title="Ще один такий">
            <Copy className="w-5 h-5" />
          </button>
        )}
        <button type="button" className={`${BTN} text-rose-300 hover:bg-rose-500/25`} onClick={on.onSell} aria-label="Прибрати предмет" title="Прибрати й повернути гроші">
          <Trash2 className="w-5 h-5" />
        </button>
        <button type="button" className={`${BTN} bg-emerald-600 hover:bg-emerald-500 text-white`} onClick={on.onLetGo} aria-label="Готово" title="Готово">
          <Check className="w-5 h-5" />
        </button>
      </>
    ) : (
      <>
        <button type="button" className={`${BTN} text-rose-300 hover:bg-rose-500/25`} onClick={on.onLetGo} aria-label="Скасувати" title="Не ставити">
          <X className="w-5 h-5" />
        </button>
        <button
          type="button"
          className="hud-press h-11 px-3.5 rounded-[14px] flex items-center gap-1.5 shrink-0 cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-extrabold font-mono-num group-data-[bad=1]:bg-slate-600 group-data-[bad=1]:opacity-60"
          onClick={on.onPut}
          aria-label="Поставити тут"
          title="Поставити тут"
        >
          <Check className="w-5 h-5" />
          {price ? `§${price}` : '🏆'}
        </button>
      </>
    )}
  </div>
));
ObjectBar.displayName = 'ObjectBar';
