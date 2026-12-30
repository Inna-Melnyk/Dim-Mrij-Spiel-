import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { OUTINGS, OutingDef, OutingId } from '../data/outings';
import { getContact, visitorIdOf } from '../engine/contacts';
import { getRelationship } from '../engine/gameLogic';
import { holidayOn } from '../engine/seasons';
import { hour, outingProblem, tripProblem } from '../engine/outings';
import { FRIEND_STAGE } from '../engine/social';
import { GameState, SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';

const isOpen = (o: OutingDef, h: number) => h >= o.open && h + o.minutes / 60 <= o.close + 0.01;

const lasts = (min: number) =>
  [Math.floor(min / 60) ? `${Math.floor(min / 60)} год` : '', min % 60 ? `${min % 60} хв` : ''].join(' ').trim();

interface Props {
  state: GameState;
  activeSim: SimCharacter;
  onGo: (place: OutingId, simIds: string[], friendId?: string) => void;
}

/** Choose a place in town and who comes along */
export const TripPage: React.FC<Props> = ({ state, activeSim, onGo }) => {
  const [placeId, setPlaceId] = useState<OutingId | null>(null);
  const [ids, setIds] = useState<string[]>([activeSim.id]);
  const [friendId, setFriendId] = useState<string | undefined>();
  const place = OUTINGS.find((o) => o.id === placeId);
  const family = state.sims.filter((s) => !s.isVisitor);

  if (!place) {
    return (
      <div className="grid grid-cols-2 gap-1.5">
        {OUTINGS.map((o) => {
          const open = isOpen(o, state.timeOfDay);
          return (
            <button
              key={o.id}
              type="button"
              disabled={!open}
              onClick={() => setPlaceId(o.id)}
              className="hud-press min-h-[104px] rounded-xl bg-white/5 hover:bg-white/10 p-2.5 flex flex-col items-start justify-between text-left cursor-pointer disabled:opacity-50 disabled:cursor-default"
            >
              <span className="text-2xl leading-none" aria-hidden>
                {o.icon}
              </span>
              <span className="text-[13px] font-bold leading-tight">{o.name}</span>
              <span className="text-[11px] text-slate-300">
                {open ? (
                  o.live ? (
                    <b className="text-sky-300">Йдете разом</b>
                  ) : (
                    <>
                      {o.price ? (
                        <b className="text-amber-300 font-mono-num">§{o.price}</b>
                      ) : (
                        <b className="text-emerald-300">Безкоштовно</b>
                      )}{' '}
                      · {lasts(o.minutes)}
                    </>
                  )
                ) : (
                  `Відчинено ${hour(o.open)}–${hour(o.close)}`
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const going = ids.filter((id) => {
    const s = family.find((x) => x.id === id);
    return s && !outingProblem(state, s, place);
  });
  const problem = tripProblem(state, place, going);
  const total = place.price * going.length;
  const tile = (on: boolean) =>
    `hud-press min-h-[82px] rounded-xl flex flex-col items-center justify-center gap-1 px-1 cursor-pointer disabled:opacity-40 disabled:cursor-default ${
      on ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'
    }`;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setPlaceId(null)}
        className="hud-press w-full min-h-[60px] rounded-xl bg-white/5 px-2 flex items-center gap-2.5 text-left cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5 text-slate-400 shrink-0" />
        <span className="text-2xl leading-none" aria-hidden>
          {place.icon}
        </span>
        <span>
          <span className="block text-[14px] font-extrabold">{place.name}</span>
          <span className="block text-[12px] text-slate-300">
            {place.live ? `${place.about} · до ${hour(place.close)}` : place.about}
          </span>
        </span>
      </button>
      {holidayOn(state.day) && place.live && (
        <p className="px-1 text-[12px] text-amber-300">
          {holidayOn(state.day)!.icon} {holidayOn(state.day)!.name}: музика, частування й танці, о 20:30 салют
        </p>
      )}
      <div>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">Хто йде</h3>
        <div className="grid grid-cols-4 gap-1.5">
          {family.map((s) => {
            const lock = outingProblem(state, s, place);
            const on = going.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                disabled={Boolean(lock)}
                aria-pressed={on}
                onClick={() => setIds((v) => (on ? v.filter((x) => x !== s.id) : [...v, s.id]))}
                className={tile(on)}
              >
                <SimPortrait appearance={s.appearance} name={s.name} size={36} />
                <span className="text-[11px] font-bold leading-none">{s.name.split(' ')[0]}</span>
                {lock && <span className="text-[10px] leading-tight text-center">{lock}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">Покликати друга</h3>
        <div className="grid grid-cols-4 gap-1.5">
          {state.friends.map((f) => {
            const c = getContact(state, activeSim, visitorIdOf(f.id), (a, b) => getRelationship(state.relationships, a, b));
            const lock = !c ? 'Недоступно' : c.rel.friendship < FRIEND_STAGE.acquaintance ? 'Дружба 15' : null;
            const on = friendId === f.id && !lock;
            return (
              <button
                key={f.id}
                type="button"
                disabled={Boolean(lock)}
                aria-pressed={on}
                onClick={() => setFriendId(on ? undefined : f.id)}
                className={tile(on)}
              >
                <SimPortrait appearance={f.appearance} name={f.name} size={36} />
                <span className="text-[11px] font-bold leading-none">{f.name.split(' ')[0]}</span>
                {lock && <span className="text-[10px] leading-none">{lock}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        disabled={Boolean(problem)}
        onClick={() => onGo(place.id, going, friendId)}
        className="hud-press w-full min-h-[48px] px-3 rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer disabled:bg-white/10 disabled:text-slate-300 disabled:cursor-default"
      >
        {problem ?? (total ? `Вирушити · §${total}` : 'Вирушити')}
      </button>
    </div>
  );
};
