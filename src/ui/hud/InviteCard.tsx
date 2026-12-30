import React from 'react';
import { atFeast, FEAST_FROM, greeted, invitationNow, visitProblem } from '../../engine/neighbours';
import type { GameState } from '../../types/game';
import { SimPortrait } from './SimPortrait';

interface Props {
  state: GameState;
  onAnswer: (answer: 'yes' | 'no') => void;
  onGo: (friendId: string) => void;
  onGreet: () => void;
}

const MAIN = 'hud-press flex-1 min-h-[40px] px-2.5 rounded-xl bg-emerald-500 text-slate-950 text-[12px] font-extrabold cursor-pointer disabled:bg-white/10 disabled:text-slate-300 disabled:cursor-default';
const OTHER = 'hud-press flex-1 min-h-[40px] px-2.5 rounded-xl bg-white/8 text-slate-200 text-[12px] font-bold cursor-pointer';

/** A neighbour asks the family over this evening */
export const InviteCard: React.FC<Props> = ({ state, onAnswer, onGo, onGreet }) => {
  const now = invitationNow(state);
  if (!now || now.invite.answer === 'no') return null;
  const { invite, friend } = now;
  const name = friend.name.split(' ')[0];
  const there = atFeast(state);
  const open = state.timeOfDay >= FEAST_FROM;
  // Left already: the evening is over for them
  if (!there && (invite.came || state.visitingFriendId)) return null;
  const me = state.sims.find((s) => s.id === state.selectedSimId);
  const lock = open && !there ? visitProblem(state) : null;
  const done = me ? greeted(state, me.id) : true;
  return (
    <section className="w-[262px] rounded-2xl bg-[#101a19]/95 border border-white/12 text-slate-100 shadow-xl p-3" aria-label={`Запрошення: ${friend.name}`}>
      <div className="flex items-center gap-2.5">
        <SimPortrait appearance={friend.appearance} name={friend.name} size={38} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-tight">{there ? `${invite.icon} ${invite.name}` : open ? `${name} чекає на вас` : `${name} запрошує вас`}</p>
          <p className="mt-0.5 text-[11.5px] text-slate-300 leading-tight">
            {there ? 'музика, частування й сусіди · до 21:45' : `${invite.icon} ${invite.name} · ${open ? 'до 21:45' : `о ${FEAST_FROM}:00`}`}
          </p>
        </div>
      </div>
      {there ? (
        !done && (
          <button type="button" onClick={onGreet} className={`${MAIN} mt-2.5 w-full`}>
            {invite.kind === 'birthday' ? 'Привітати з днем народження' : 'Привітати зі святом'}
          </button>
        )
      ) : open ? (
        <div className="mt-2.5 flex gap-2">
          <button type="button" disabled={Boolean(lock)} onClick={() => onGo(friend.id)} className={MAIN}>
            {lock ?? 'Піти на свято'}
          </button>
          {!invite.answer && (
            <button type="button" onClick={() => onAnswer('no')} className={OTHER}>
              Не вийде
            </button>
          )}
        </div>
      ) : invite.answer ? (
        <p className="mt-2 text-[11.5px] font-bold text-emerald-300">Ви обіцяли прийти</p>
      ) : (
        <div className="mt-2.5 flex gap-2">
          <button type="button" onClick={() => onAnswer('yes')} className={MAIN}>
            Прийдемо
          </button>
          <button type="button" onClick={() => onAnswer('no')} className={OTHER}>
            Не вийде
          </button>
        </div>
      )}
    </section>
  );
};
