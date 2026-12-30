import React from 'react';
import { ratingList } from '../../data/quality';
import { isCushion, isSmallDecor } from '../../engine/surfaces';
import type { FurnitureCatalogItem } from '../../types/game';
import { FurnitureThumb } from './CatalogTile';

/** What the picked thing is, what it costs and how good it is at its job */
export const ItemCard: React.FC<{ item: FurnitureCatalogItem; color: string; money: number }> = ({ item, color, money }) => {
  const list = ratingList(item);
  return (
    <div className="hud-panel hud-fade rounded-2xl p-2 flex items-center gap-2.5 max-w-[320px] min-w-0" role="status">
      <span className="hidden sm:flex w-[84px] h-[84px] rounded-xl bg-white/[0.06] items-center justify-center shrink-0">
        <FurnitureThumb catalogId={item.id} color={color} size={80} />
      </span>
      <div className="min-w-0 flex flex-col gap-1">
        <div className="text-[13px] font-bold text-slate-50 leading-tight">{item.name}</div>
        <div className={`hidden sm:block text-[13px] font-extrabold font-mono-num leading-none ${money < item.price ? 'text-rose-400' : 'text-amber-200'}`}>
          {item.price ? `§${item.price}` : '🏆'}
        </div>
        {list.length ? (
          <div className="flex flex-wrap gap-x-2.5 sm:flex-col gap-0.5">
            {list.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5 text-[12px] leading-tight text-slate-200" title={r.hint}>
                <span className="w-4 text-center" aria-hidden>
                  {r.icon}
                </span>
                <span>{r.label}</span>
                <b className="text-emerald-300 font-mono-num">+{r.value}</b>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[11px] leading-snug text-slate-300 line-clamp-2 sm:line-clamp-3">{item.description}</div>
        )}
        {item.layer === 'wall' && (
          <div className="hidden sm:block text-[11px] leading-snug text-sky-200">{item.id.startsWith('curtain') ? 'Торкніться вікна або стіни' : 'Торкніться стіни'}</div>
        )}
        {item.layer === 'rug' && <div className="hidden sm:block text-[11px] leading-snug text-sky-200">Стелиться під меблі</div>}
        {isSmallDecor(item.id) && <div className="hidden sm:block text-[11px] leading-snug text-sky-200">{isCushion(item.id) ? 'Торкніться дивана, крісла або ліжка' : 'Торкніться столу, тумбочки, комода чи каміна'}</div>}
      </div>
    </div>
  );
};
