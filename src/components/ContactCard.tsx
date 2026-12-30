import React, { useState } from 'react';
import { ChevronLeft, DoorOpen, Gamepad2, Gift, Heart, Home, LucideIcon, Mail, MessageCircle, Phone, UserPlus, X } from 'lucide-react';
import { SOCIAL_INTERACTIONS } from '../data/catalog';
import { CALL_HOURS, getContact, GiftDef, GIFTS, giftWait, waitsForReply } from '../engine/contacts';
import { getRelationship, getRelationshipStatus } from '../engine/gameLogic';
import { awayPlace } from '../engine/gameTime';
import { AGE_STAGE_META, canSimsRomance, getDirectionalFamilyLabel, getSimAgeGroup } from '../engine/lifecycle';
import { COMPAT, FRIEND_STAGE, getCompatibility, getPersonality, GUEST, isCouple, knowsCompatibility, socialLock, TALKS_TO_KNOW, TOPICS } from '../engine/social';
import { visitProblem } from '../engine/neighbours';
import { FriendProfile, GameState, SimCharacter, SocialInteractionDef } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';

interface Props {
  state: GameState;
  activeSim: SimCharacter;
  contactId: string;
  onClose: () => void;
  onCall: (id: string) => void;
  onOpenLetters: (id: string) => void;
  onInvite: (friend: FriendProfile) => void;
  onAskToLeave: (id: string) => void;
  onVisit: (friendId: string) => void;
  onReturnHome: () => void;
  onGift: (id: string, gift: GiftDef) => void;
  onInteract: (id: string, def: SocialInteractionDef) => void;
  onControl: (id: string) => void;
  onLiveTogether: (id: string) => void;
}

const Scale: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="flex items-center gap-2 text-xs">
    <span className="w-[76px] shrink-0 text-slate-400">{label}</span>
    <span className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
      <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} />
    </span>
    <span className="w-7 text-right font-bold font-mono-num text-white">{Math.round(value)}</span>
  </div>
);

/** One contact: who they are to the active Sim, how well the two match, and everything one can do. */
export const ContactCard: React.FC<Props> = ({
  state, activeSim, contactId, onClose, onCall, onOpenLetters, onInvite, onAskToLeave, onVisit, onReturnHome, onGift, onInteract, onControl, onLiveTogether,
}) => {
  const [choosingGift, setChoosingGift] = useState(false);
  const contact = getContact(state, activeSim, contactId, (a, b) => getRelationship(state.relationships, a, b));
  if (!contact) return null;
  const { sim, friend, rel, here } = contact;
  const first = sim.name.split(' ')[0];
  const stage = getSimAgeGroup(sim);
  const little = stage === 'newborn' || stage === 'infant' || stage === 'toddler';
  const myStage = getSimAgeGroup(activeSim);
  const meLittle = myStage === 'newborn' || myStage === 'infant' || myStage === 'toddler';
  const status = getRelationshipStatus(rel.friendship, rel.romance);
  const family = getDirectionalFamilyLabel(activeSim, sim, rel);
  const romance = canSimsRomance(activeSim, sim, rel);
  const known = knowsCompatibility(rel) && !little;
  const compat = getCompatibility(activeSim, sim);
  const tier = COMPAT[compat.tier];
  const meAway = awayPlace(activeSim) !== null;
  const visitingThem = Boolean(friend) && state.visitingFriendId === friend?.id;
  const hour = state.timeOfDay;
  const wait = giftWait(rel, state.day);

  type Act = { key: string; icon: LucideIcon; label: string; locked?: string; run: () => void };
  const acts: Act[] = [];
  const busy = meAway ? `${activeSim.name.split(' ')[0]} не вдома` : undefined;
  const find = (id: string) => SOCIAL_INTERACTIONS.find((d) => d.id === id)!;
  const talk = (key: string, icon: LucideIcon, label: string, id: string) => {
    const def = find(id);
    acts.push({
      key, icon, label,
      locked: busy ?? (!here ? 'Не поруч' : socialLock(def, activeSim, sim, rel, state.day, state.money) ?? undefined),
      run: () => onInteract(contactId, def),
    });
  };

  if (!little && !meLittle) {
    if (here) talk('talk', MessageCircle, 'Поговорити', 'chat_day');
    else
      acts.push({
        key: 'call', icon: Phone, label: 'Подзвонити',
        locked: busy ?? (hour < CALL_HOURS.from || hour >= CALL_HOURS.to ? 'З 8:00 до 22:00' : undefined),
        run: () => onCall(contactId),
      });
    if (!here || friend)
      acts.push({ key: 'letter', icon: Mail, label: 'Написати', run: () => onOpenLetters(contactId) });
  }
  if (friend) {
    if (here) acts.push({ key: 'leave', icon: DoorOpen, label: 'Попросити піти', run: () => onAskToLeave(contactId) });
    else
      acts.push({
        key: 'invite', icon: UserPlus, label: 'Запросити',
        locked:
          state.visitingFriendId ? 'Ви в гостях'
          : rel.friendship < 15 ? 'Дружба 15'
          : hour < GUEST.opens || hour >= GUEST.lastInvite ? 'З 9:00 до 20:30'
          : undefined,
        run: () => onInvite(friend),
      });
    acts.push(
      visitingThem
        ? { key: 'home', icon: Home, label: 'Додому', run: onReturnHome }
        : { key: 'visit', icon: Home, label: 'Піти в гості', locked: visitProblem(state) ?? undefined, run: () => onVisit(friend.id) }
    );
  }
  if (!meLittle)
    acts.push({
      key: 'gift', icon: Gift, label: 'Подарунок',
      locked: wait > 0 ? (wait === 1 ? 'Завтра' : `За ${wait} дні`) : undefined,
      run: () => setChoosingGift(true),
    });
  if (romance) talk('date', Heart, 'Побачення', 'date_evening');
  if (friend && here && (isCouple(rel) || rel.friendship >= FRIEND_STAGE.best) && AGE_STAGE_META[myStage].canWorkFullTime)
    acts.push({ key: 'together', icon: Home, label: 'Жити разом', run: () => onLiveTogether(contactId) });
  if (!friend && !sim.isVisitor) acts.push({ key: 'control', icon: Gamepad2, label: 'Керувати', run: () => onControl(contactId) });

  return (
    <aside
      role="dialog"
      aria-label={sim.name}
      className="fixed z-40 top-[62px] right-3 w-[min(350px,calc(100vw-24px))] max-h-[calc(100dvh-140px)] overflow-y-auto thin-scroll rounded-2xl bg-[#101b1a]/97 border border-white/14 text-slate-100 shadow-2xl p-4 pointer-events-auto"
    >
      <div className="flex items-start gap-3">
        <SimPortrait appearance={sim.appearance} name={sim.name} size={58} />
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="text-[15px] font-extrabold leading-tight truncate">{sim.name}</h2>
          <div className="mt-0.5 text-xs font-bold" style={{ color: status.color }}>
            {family ?? status.label}
            {family && !little && <span className="font-normal text-slate-400"> · {status.label.toLowerCase()}</span>}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
            {friend ? `${friend.tagline}` : contact.where}
          </div>
          {friend && <div className="mt-0.5 text-[11px] text-slate-400">Зараз {contact.where}</div>}
        </div>
        <button
          type="button"
          onClick={choosingGift ? () => setChoosingGift(false) : onClose}
          aria-label={choosingGift ? 'Назад' : 'Закрити'}
          className="shrink-0 w-10 h-10 -mt-1 -mr-1 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
        >
          {choosingGift ? <ChevronLeft className="w-4 h-4" /> : <X className="w-4 h-4" />}
        </button>
      </div>

      {choosingGift ? (
        <div className="mt-3.5">
          <div className="text-xs text-slate-400 mb-2">Що подаруємо?</div>
          <div className="grid grid-cols-4 gap-1.5">
            {GIFTS.map((g) => {
              const p = getPersonality(sim);
              const mark = known && g.topic ? (p.likes.includes(g.topic) ? 'любить' : p.dislikes === g.topic ? 'не любить' : null) : null;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={state.money < g.price}
                  onClick={() => {
                    onGift(contactId, g);
                    setChoosingGift(false);
                  }}
                  className="hud-press min-h-[88px] rounded-xl bg-white/6 hover:bg-white/12 disabled:opacity-40 flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:cursor-default"
                >
                  <span className="text-xl leading-none" aria-hidden="true">{g.icon}</span>
                  <span className="text-[11px] font-bold">{g.label}</span>
                  <span className="text-[10px] text-amber-300 font-mono-num">§{g.price}</span>
                  {mark && <span className={`text-[10px] leading-none ${mark === 'любить' ? 'text-emerald-300' : 'text-rose-300'}`}>{mark}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3.5 space-y-1.5">
            <Scale label="Дружба" value={rel.friendship} color={rel.friendship < 0 ? '#f97316' : '#34d399'} />
            {romance && <Scale label="Романтика" value={rel.romance} color="#f472b6" />}
          </div>

          {!little && (
            <dl className="mt-3 pt-3 border-t border-white/10 space-y-1 text-xs">
              <div className="flex gap-2">
                <dt className="w-[76px] shrink-0 text-slate-400">Сумісність</dt>
                <dd className="font-bold" style={{ color: known ? tier.color : '#94a3b8' }}>
                  {known ? tier.uk : `Ще ${TALKS_TO_KNOW - (rel.talks ?? 0)} розм., щоб дізнатися`}
                </dd>
              </div>
              {known && (
                <>
                  <div className="flex gap-2">
                    <dt className="w-[76px] shrink-0 text-slate-400">Спільне</dt>
                    <dd>{compat.shared.length ? compat.shared.map((x) => TOPICS[x].uk.toLowerCase()).join(', ') : 'поки нічого'}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-[76px] shrink-0 text-slate-400">Не любить</dt>
                    <dd>{TOPICS[getPersonality(sim).dislikes].uk.toLowerCase()}</dd>
                  </div>
                </>
              )}
            </dl>
          )}

          <div className="mt-3.5 grid grid-cols-3 gap-1.5">
            {acts.map(({ key, icon: Icon, label, locked, run }) => (
              <button
                key={key}
                type="button"
                disabled={Boolean(locked)}
                onClick={run}
                className="hud-press min-h-[62px] px-1 rounded-xl bg-white/6 hover:bg-white/12 disabled:opacity-45 flex flex-col items-center justify-center gap-1 text-center cursor-pointer disabled:cursor-default"
              >
                <Icon className={`w-[18px] h-[18px] ${key === 'date' ? 'text-pink-300' : key === 'gift' ? 'text-amber-300' : 'text-emerald-300'}`} />
                <span className="text-[11px] font-bold leading-tight">{label}</span>
                {locked && <span className="text-[10px] leading-tight text-slate-300">{locked}</span>}
              </button>
            ))}
          </div>
          {waitsForReply(state, activeSim.id, contactId) && (
            <div className="mt-2 text-[11px] text-slate-400">Чекаємо на відповідь від {first}…</div>
          )}
        </>
      )}
    </aside>
  );
};
