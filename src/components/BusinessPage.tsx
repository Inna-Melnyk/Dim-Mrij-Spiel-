import React from 'react';
import { BIZ_IDS, BIZ_KINDS, BIZ_LEVELS, BIZ_PRICES, BizKind, BizPrice } from '../data/business';
import { PRODUCE_MAP } from '../data/produce';
import {
  bizLevel, counterOf, goodsOf, makeLock, makeMinutes, maySell, openLock, paintingsToSell, roomFor, sellerOf, sellPrice, stationFor, stockOf,
} from '../engine/business';
import { SKILL_META } from '../data/catalog';
import { weekdayName } from '../engine/weekdays';
import type { Business, CropTypeId, GameState, SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';

export interface BusinessActions {
  onKind: (kind: BizKind) => void;
  onOpen: (sellerId: string) => void;
  onClose: () => void;
  onMake: (productId: string) => void;
  onChange: (change: Partial<Pick<Business, 'price' | 'auto' | 'sellerId'>>) => void;
  onStockCrop: (crop: CropTypeId) => void;
  onStockPicture: (id: string) => void;
  onTakeBack: (id: string) => void;
  onBuyCounter: () => void;
}

const Head: React.FC<{ children: React.ReactNode }> = ({ children }) => <h3 className="mb-1.5 px-0.5 text-[13px] font-extrabold">{children}</h3>;
const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

/** The shop at home: what it sells, who sells it and how it is doing */
export const BusinessPage: React.FC<{ state: GameState; activeSim: SimCharacter } & BusinessActions> = ({ state, activeSim, ...on }) => {
  const b = state.business;
  const kinds = (
    <div className="grid grid-cols-2 gap-1.5">
      {BIZ_IDS.map((k) => {
        const chosen = b?.kind === k;
        const def = BIZ_KINDS[k];
        return (
          <button
            key={k}
            type="button"
            aria-pressed={chosen}
            onClick={() => !chosen && on.onKind(k)}
            className={`hud-press min-h-[92px] rounded-xl p-2.5 flex flex-col items-start gap-1 text-left cursor-pointer ${chosen ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}
          >
            <span className="text-2xl leading-none" aria-hidden>{def.icon}</span>
            <span className="text-[13px] font-bold leading-tight">{def.name}</span>
            <span className="text-[11px] leading-snug text-slate-300">{SKILL_META[def.skill].label}</span>
          </button>
        );
      })}
    </div>
  );
  if (!b)
    return (
      <div className="space-y-3">
        <p className="px-0.5 text-[13px] leading-snug text-slate-200">
          Відкрийте крамницю вдома: виготовляйте товар, ставайте за прилавок — і покупці приходитимуть просто з вулиці. Що продаватимете?
        </p>
        {kinds}
      </div>
    );

  const def = BIZ_KINDS[b.kind];
  const counter = counterOf(state.house);
  const sellers = state.sims.filter(maySell);
  const seller = sellerOf(state) ?? (maySell(activeSim) ? activeSim : sellers[0]);
  const lock = openLock(state, seller);
  const level = bizLevel(b);
  const next = BIZ_LEVELS[level];
  const goods = goodsOf(b);
  const inStock = stockOf(b);
  const room = roomFor(state.house);
  const crops = b.kind === 'garden' ? Object.values(PRODUCE_MAP).filter((p) => (state.bag?.[p.id] ?? 0) > 0) : [];
  const pictures = b.kind === 'gallery' ? paintingsToSell(state) : [];
  const station = state.visitingFriendId ? undefined : stationFor(state, b.kind, activeSim);
  const isToday = b.today.day === state.day;

  return (
    <div className="space-y-4">
      <section className="rounded-xl bg-white/5 p-3.5">
        <div className="flex items-start gap-2.5">
          <span className="text-3xl leading-none" aria-hidden>{def.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold leading-tight">{def.name}</span>
            <span className="block text-[13px] text-amber-300" aria-label={`Оцінка ${b.rating.toFixed(1)} з 5`}>
              {stars(b.rating)} <span className="text-slate-300">{b.rating.toFixed(1).replace('.', ',')}</span>
            </span>
          </span>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${b.open ? 'bg-emerald-500 text-slate-950' : 'bg-white/12 text-slate-200'}`}>{b.open ? 'Відчинено' : 'Зачинено'}</span>
        </div>
        {!counter ? (
          <button type="button" onClick={on.onBuyCounter} className="hud-press mt-3 w-full h-11 rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer">
            Поставити прилавок
          </button>
        ) : b.open ? (
          <button type="button" onClick={on.onClose} className="hud-press mt-3 w-full h-11 rounded-xl bg-white/12 text-[14px] font-extrabold cursor-pointer">
            Зачинити
          </button>
        ) : (
          <button
            type="button"
            disabled={Boolean(lock)}
            onClick={() => on.onOpen(seller!.id)}
            className="hud-press mt-3 w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer disabled:bg-white/10 disabled:text-slate-300 disabled:cursor-default"
          >
            {lock ?? 'Відчинити крамницю'}
          </button>
        )}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          {[
            ['Сьогодні', `§${isToday ? b.today.income : 0}`],
            ['Продано', `${isToday ? b.today.sold : 0}`],
            ['Не дочекались', `${isToday ? b.today.lost : 0}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-white/5 py-1.5">
              <div className="text-[15px] font-extrabold font-mono-num">{value}</div>
              <div className="text-[11px] text-slate-300">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {sellers.length > 1 && (
        <section>
          <Head>За прилавком</Head>
          <div className="grid grid-cols-4 gap-1.5">
            {sellers.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === seller?.id}
                onClick={() => on.onChange({ sellerId: s.id })}
                className={`hud-press min-h-[72px] rounded-xl flex flex-col items-center justify-center gap-1 px-1 cursor-pointer ${s.id === seller?.id ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}
              >
                <SimPortrait appearance={s.appearance} name={s.name} size={34} />
                <span className="max-w-full truncate text-[11px] font-bold">{s.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <Head>
          Товар · {inStock} із {room}
        </Head>
        {goods.length > 0 ? (
          <ul className="space-y-1">
            {goods.map((g) => (
              <li key={g.id} className="min-h-[44px] rounded-xl bg-white/8 px-3 flex items-center gap-2.5">
                <span className="text-lg leading-none" aria-hidden>{g.icon}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-bold">
                  {g.name} · {g.n}
                </span>
                <span className="text-[13px] font-bold text-amber-300 font-mono-num">§{sellPrice(state, g.id)}</span>
                {/^(crop|art)_/.test(g.id) && (
                  <button type="button" onClick={() => on.onTakeBack(g.id)} className="hud-press -mr-1.5 h-11 px-2 rounded-lg text-[12px] font-bold text-slate-200 cursor-pointer">
                    Забрати
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-0.5 text-[12px] leading-snug text-slate-300">Полиці порожні. Виготовте товар — і можна відчиняти.</p>
        )}
      </section>

      <section>
        <Head>Виготовити · {activeSim.name.split(' ')[0]}</Head>
        {!station && <p className="mb-1.5 px-0.5 text-[12px] text-amber-300">{def.stationName ? `Потрібна справна ${def.stationName}, до якої можна підійти` : 'Потрібен прилавок, до якого можна підійти'}</p>}
        <div className="space-y-1.5">
          {def.products.map((p) => {
            const why = !station ? 'Немає де' : makeLock(state, p, activeSim);
            return (
              <button
                key={p.id}
                type="button"
                disabled={Boolean(why)}
                onClick={() => on.onMake(p.id)}
                className="hud-press w-full min-h-[52px] rounded-xl bg-white/5 hover:bg-white/10 px-3 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-55 disabled:cursor-default"
              >
                <span className="text-xl leading-none" aria-hidden>{p.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold">
                    {p.name} ×{p.batch}
                  </span>
                  <span className="block text-[11px] text-slate-300">
                    Матеріали §{p.cost} · {makeMinutes(p, activeSim, b.kind)} хв
                  </span>
                </span>
                <span className={`shrink-0 text-right text-[12px] font-bold ${why ? 'text-slate-300' : 'text-amber-300'}`}>{why ?? `по §${sellPrice(state, p.id)}`}</span>
              </button>
            );
          })}
          {crops.map((p) => (
            <button key={p.id} type="button" disabled={inStock >= room} onClick={() => on.onStockCrop(p.id)} className="hud-press w-full min-h-[48px] rounded-xl bg-white/5 hover:bg-white/10 px-3 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-55">
              <span className="text-xl leading-none" aria-hidden>{p.icon}</span>
              <span className="flex-1 text-[13px] font-bold">З городу: {p.name} · {state.bag![p.id]}</span>
              <span className="text-[12px] font-bold text-amber-300">по §{sellPrice(state, `crop_${p.id}`)}</span>
            </button>
          ))}
          {pictures.map((p) => (
            <button key={p.id} type="button" disabled={inStock >= room} onClick={() => on.onStockPicture(p.id)} className="hud-press w-full min-h-[48px] rounded-xl bg-white/5 hover:bg-white/10 px-3 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-55">
              <span className="text-xl leading-none" aria-hidden>🖼️</span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-bold">З комори: «{p.art.title}»</span>
              <span className="text-[12px] font-bold text-amber-300">≈ §{Math.round(p.art.value * 1.2 * BIZ_PRICES[b.price].mult)}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <Head>Ціни</Head>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(BIZ_PRICES) as BizPrice[]).map((k) => (
            <button key={k} type="button" aria-pressed={b.price === k} onClick={() => on.onChange({ price: k })} className={`hud-press min-h-[44px] rounded-xl text-[13px] font-bold cursor-pointer ${b.price === k ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}>
              {BIZ_PRICES[k].label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 px-0.5 text-[12px] leading-snug text-slate-300">
          {b.price === 'low' ? 'Купують майже всі, а оцінка росте швидше.' : b.price === 'high' ? 'Купує лише кожен другий, а оцінка падає.' : 'Купує більшість.'}
        </p>
      </section>

      <button type="button" role="switch" aria-checked={Boolean(b.auto)} onClick={() => on.onChange({ auto: !b.auto })} className="hud-press w-full min-h-[52px] px-3.5 rounded-xl bg-white/5 flex items-center gap-3 text-left cursor-pointer">
        <span className="flex-1">
          <span className="block text-[13px] font-bold">Відчиняти щодня о 10:00</span>
          <span className="block text-[11px] text-slate-300">Якщо є товар і хтось удома</span>
        </span>
        <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${b.auto ? 'bg-emerald-500' : 'bg-white/20'}`}>
          <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${b.auto ? 'translate-x-5' : ''}`} />
        </span>
      </button>

      <section className="rounded-xl bg-white/5 p-3">
        <div className="text-[13px] font-extrabold">Рівень {level}{next ? '' : ' · найвищий'}</div>
        <p className="mt-0.5 text-[12px] leading-snug text-slate-300">{BIZ_LEVELS[level - 1].perk}</p>
        {next && (
          <>
            <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-emerald-400" style={{ width: `${Math.round(((b.sold - BIZ_LEVELS[level - 1].sold) / (next.sold - BIZ_LEVELS[level - 1].sold)) * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-[12px] leading-snug text-slate-300">
              Ще {next.sold - b.sold} продажів до рівня {level + 1}: {next.perk.charAt(0).toLowerCase() + next.perk.slice(1)}
            </p>
          </>
        )}
        {(b.past?.length ?? 0) > 0 && (
          <ul className="mt-2.5 space-y-0.5 text-[12px] text-slate-200">
            {b.past!.map((d) => (
              <li key={d.day} className="flex justify-between">
                <span>{weekdayName(d.day, 'uk')}, день {d.day}</span>
                <span className="font-mono-num">{d.sold} шт · §{d.income}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!b.open && (
        <section>
          <Head>Що продаємо</Head>
          {kinds}
        </section>
      )}
    </div>
  );
};
