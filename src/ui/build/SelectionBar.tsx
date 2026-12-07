import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Move, Palette, RotateCw, Trash2 } from 'lucide-react';
import { MATERIAL_FINISHES } from '../../data/catalog';
import { FurnitureCatalogItem, MaterialFinishId, PlacedFurniture } from '../../types/game';
import { BuildToolState } from '../../components/SceneViewport';

interface Props {
  item: FurnitureCatalogItem;
  placed: PlacedFurniture;
  buildTool: BuildToolState;
  onSetBuildTool: (tool: BuildToolState) => void;
  onStartMove: () => void;
  onCancelMove: () => void;
  onRotate: () => void;
  onNudge: (dx: number, dz: number) => void;
  onRecolor: (color: string) => void;
  onMaterial: (finish: MaterialFinishId) => void;
  onSell: () => void;
  onDone: () => void;
}

const btn =
  'hud-press w-10 h-10 rounded-xl flex items-center justify-center text-slate-100 hover:bg-white/10 cursor-pointer shrink-0';

/** Compact icon toolbar for the picked object: move, turn, nudge, colour, material, sell, done. */
export const SelectionBar: React.FC<Props> = ({
  item,
  placed,
  buildTool,
  onSetBuildTool,
  onStartMove,
  onCancelMove,
  onRotate,
  onNudge,
  onRecolor,
  onMaterial,
  onSell,
  onDone,
}) => {
  const moving = buildTool.kind === 'move';
  return (
    <div className="hud-panel hud-fade rounded-2xl p-1 flex items-center gap-0.5 max-w-full overflow-x-auto thin-scroll">
      <span className="flex items-center gap-1.5 pl-2 pr-1.5 min-w-0 shrink-0 max-w-[150px]" title={item.name}>
        <span className="w-3 h-3 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: placed.color }} />
        <span className="text-[11px] font-bold text-white truncate">{item.name}</span>
      </span>
      <span className="w-px h-6 bg-white/10 mx-0.5 shrink-0" />
      {moving ? (
        <>
          <button
            type="button"
            className={btn}
            onClick={() => onSetBuildTool({ ...buildTool, rotation: ((buildTool.rotation + 1) % 4) as 0 | 1 | 2 | 3 })}
            aria-label="Повернути"
            title="Повернути"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <span className="px-2 text-[11px] text-emerald-300 whitespace-nowrap">Торкніться вільної клітинки</span>
          <button type="button" className={`${btn} bg-emerald-600 hover:bg-emerald-500`} onClick={onCancelMove} aria-label="Залишити тут" title="Залишити тут">
            <Check className="w-4 h-4" />
          </button>
        </>
      ) : (
        <>
          <button type="button" className={btn} onClick={onStartMove} aria-label="Перемістити" title="Перемістити">
            <Move className="w-4 h-4 text-emerald-300" />
          </button>
          <button type="button" className={btn} onClick={onRotate} aria-label="Повернути" title="Повернути">
            <RotateCw className="w-4 h-4" />
          </button>
          <span className="flex items-center shrink-0">
            {(
              [
                [ArrowLeft, -1, 0, 'Ліворуч'],
                [ArrowUp, 0, -1, 'Вгору'],
                [ArrowDown, 0, 1, 'Вниз'],
                [ArrowRight, 1, 0, 'Праворуч'],
              ] as const
            ).map(([Icon, dx, dz, label]) => (
              <button
                key={label}
                type="button"
                className="hud-press w-8 h-10 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 cursor-pointer"
                onClick={() => onNudge(dx, dz)}
                aria-label={`Зсунути ${label.toLowerCase()}`}
                title={`Зсунути ${label.toLowerCase()}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </span>
          <span className="w-px h-6 bg-white/10 mx-0.5 shrink-0" />
          <span className="flex items-center gap-1 px-1 shrink-0">
            {item.swatches.slice(0, 5).map((sw) => (
              <button
                key={sw}
                type="button"
                onClick={() => onRecolor(sw)}
                className={`hud-press w-7 h-7 rounded-full border-2 cursor-pointer ${
                  placed.color.toLowerCase() === sw.toLowerCase() ? 'border-white' : 'border-white/20'
                }`}
                style={{ backgroundColor: sw }}
                aria-label={`Колір ${sw}`}
              />
            ))}
            <label className="relative w-7 h-7 rounded-full border-2 border-white/30 bg-white/10 flex items-center justify-center cursor-pointer" title="Свій колір">
              <Palette className="w-3.5 h-3.5 text-white pointer-events-none" />
              <input
                type="color"
                value={placed.color}
                onChange={(e) => onRecolor(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
                aria-label="Свій колір"
              />
            </label>
          </span>
          <select
            value={placed.materialFinish ?? 'default'}
            onChange={(e) => onMaterial(e.target.value as MaterialFinishId)}
            className="h-9 px-2 rounded-xl bg-white/8 border border-white/10 text-[11px] text-slate-100 shrink-0 cursor-pointer focus:outline-none"
            aria-label="Матеріал"
            title="Матеріал"
          >
            {MATERIAL_FINISHES.map((mf) => (
              <option key={mf.id} value={mf.id} className="bg-[#101b1a]">
                {mf.label}
              </option>
            ))}
          </select>
          <span className="w-px h-6 bg-white/10 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={onSell}
            className="hud-press h-10 px-2.5 rounded-xl flex items-center gap-1 text-rose-200 hover:bg-rose-500/25 cursor-pointer shrink-0"
            aria-label={`Продати за §${Math.round(item.price * 0.75)}`}
            title="Продати"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-[11px] font-bold font-mono-num">+§{Math.round(item.price * 0.75)}</span>
          </button>
          <button type="button" className={`${btn} bg-emerald-600 hover:bg-emerald-500`} onClick={onDone} aria-label="Готово" title="Готово">
            <Check className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
};
