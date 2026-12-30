import React, { useEffect, useState } from 'react';
import { Baby, Backpack, Cake, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Download, House, LucideIcon, Mail, MapPin, Package, PartyPopper, PawPrint, Receipt, Store, Upload, Users, X } from 'lucide-react';
import { CONTENT_PACKS } from '../data/catalog';
import { GAME_EVENTS } from '../data/content';
import { EVENT_KINDS, eventSlots, getContact, LetterKind, LETTERS, pendingVisit, visitorIdOf, waitsForReply } from '../engine/contacts';
import { encodeHouseBlueprint, getRelationship, getRelationshipStatus } from '../engine/gameLogic';
import { canSimsRomance, DEFAULT_LIFESPAN, getDirectionalFamilyLabel, getSimAgeGroup, isBirthdayNear } from '../engine/lifecycle';
import { billAmount, billDue } from '../engine/homeCare';
import { FRIEND_STAGE } from '../engine/social';
import { weekdayName } from '../engine/weekdays';
import { pad2 } from '../engine/career';
import { fianceIdOf } from '../engine/party';
import { CropTypeId, GameEvent, GameState, Pet, PlannedEventKind, SchoolProjectKind, SimCharacter } from '../types/game';
import { FINDS } from '../data/finds';
import { OutingId } from '../data/outings';
import { AdoptionPage } from './AdoptionPage';
import { BIZ_KINDS } from '../data/business';
import { bizLevel } from '../engine/business';
import { BusinessActions, BusinessPage } from './BusinessPage';
import { CollectionsPage } from './CollectionsPage';
import { PetsPage } from './PetsPage';
import { TripPage } from './TripPage';
import { SimPortrait } from '../ui/hud/SimPortrait';

import type { OwnHoliday } from '../data/holidays';
import { nextHoliday } from '../engine/seasons';
import { HolidaysPage } from './HolidaysPage';

export type PhonePage = 'home' | 'contacts' | 'organize' | 'town' | 'letters' | 'packs' | 'blueprint' | 'bills' | 'trip' | 'pets' | 'adopt' | 'bag' | 'business' | 'holidays' | `chat:${string}`;

interface Props {
  state: GameState;
  activeSim: SimCharacter;
  page: PhonePage;
  onSaveHoliday: (h: OwnHoliday) => void;
  onRemoveHoliday: (id: string) => void;
  onPage: (p: PhonePage) => void;
  onOpenContact: (id: string) => void;
  onReadMessages: (simId: string, contactId: string) => void;
  onSendLetter: (contactId: string, kind: LetterKind) => void;
  onAnswerVisit: (contactId: string, welcome: boolean) => void;
  onPlanEvent: (kind: PlannedEventKind, guestIds: string[], at: number, partnerId?: string) => void;
  onCancelEvent: () => void;
  onTrip: (place: OutingId, simIds: string[], friendId?: string) => void;
  onAdoptPet: (pet: Pet, name: string) => void;
  onRenamePet: (id: string, name: string) => void;
  onRehomePet: (id: string) => void;
  onApplyAdoption: (child: SimCharacter) => void;
  onCancelAdoption: () => void;
  onHomework: (simId: string) => void;
  onProject: (simId: string, kind: SchoolProjectKind) => void;
  onSellFind: (item: string) => void;
  onSellSpares: () => void;
  onSellCrop: (crop: CropTypeId) => void;
  business: BusinessActions;
  onPayBill: () => void;
  onAutopay: (on: boolean) => void;
  onClaimEvent: (event: GameEvent) => void;
  onInstallPack: (packId: string) => void;
  onImportHouseCode: (code: string) => string | null;
  onClose: () => void;
}

const when = (at: number) => `${weekdayName(Math.floor(at / 24), 'uk', true)} ${pad2(at % 24)}`;

/** The household phone: contacts, get-togethers, town events, letters and extras. */
export const PhoneDrawer: React.FC<Props> = (props) => {
  const { state, activeSim, page, onPage, onClose } = props;
  const chatWith = page.startsWith('chat:') ? page.slice(5) : null;
  const relOf = (a: string, b: string) => getRelationship(state.relationships, a, b);
  const contactOf = (id: string) => getContact(state, activeSim, id, relOf);
  const mine = (state.phone?.messages ?? []).filter((m) => m.simId === activeSim.id);
  const due = billDue(state);
  const unread = mine.filter((m) => !m.read).length;
  const townReady = GAME_EVENTS.some(
    (ev) => !state.claimedEventIds.includes(ev.id) && ev.tasks.every((x) => state.stats[x.statType] >= x.target)
  );

  // An open conversation counts as read, also when an answer arrives meanwhile
  const { onReadMessages } = props;
  useEffect(() => {
    if (chatWith && unread > 0) onReadMessages(activeSim.id, chatWith);
  }, [chatWith, unread, activeSim.id, onReadMessages]);

  const TITLE: Record<string, string> = {
    home: 'Телефон', contacts: 'Контакти', organize: 'Організувати подію', town: 'Події містечка',
    letters: 'Повідомлення', bills: 'Рахунки', trip: 'Вийти в місто', pets: 'Улюбленці', adopt: 'Усиновлення', bag: 'Сумка й колекції', business: 'Свій бізнес', holidays: 'Свята родини', packs: 'Набори', blueprint: 'Обмін будинками',
  };
  const title = chatWith ? contactOf(chatWith)?.sim.name ?? 'Повідомлення' : TITLE[page];
  const back = () => onPage(chatWith ? 'letters' : 'home');

  return (
    <aside className="side-page fixed top-[62px] right-3 bottom-[176px] z-30 w-[min(350px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/97 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/10">
        {page !== 'home' && (
          <button type="button" onClick={back} aria-label="Назад" className="w-10 h-10 -ml-1 rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <h2 className={`flex-1 min-w-0 truncate text-base font-extrabold ${page === 'home' ? 'pl-1' : ''}`}>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Закрити" className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-3">
        {page === 'home' && (
          <nav className="space-y-1.5" aria-label="Телефон">
            {(
              [
                { id: 'contacts', icon: Users, color: '#6ee7b7', label: 'Контакти', hint: `${state.friends.length + state.sims.filter((s) => !s.isVisitor && s.id !== activeSim.id).length} знайомих` },
                { id: 'trip', icon: MapPin, color: '#5eead4', label: 'Вийти в місто', hint: 'Кав’ярня, кіно, озеро, спортзал' },
                { id: 'organize', icon: PartyPopper, color: '#f472b6', label: 'Організувати подію', hint: state.plannedEvent ? `${EVENT_KINDS[state.plannedEvent.kind].label}: ${when(state.plannedEvent.at)}` : 'Вечірка, свято, побачення' },
                { id: 'holidays', icon: Cake, color: '#fcd34d', label: 'Свята родини', hint: `${nextHoliday(state.day, state.ownHolidays).holiday.name} та інші` },
                { id: 'letters', icon: Mail, color: '#7dd3fc', label: 'Повідомлення', hint: unread ? `Нових: ${unread}` : 'Листування з друзями', dot: unread > 0 },
                { id: 'pets', icon: PawPrint, color: '#fda4af', label: 'Улюбленці', hint: state.pets?.length ? state.pets.map((p) => p.name).join(', ') : 'Кіт чи собака з притулку', dot: state.pets?.some((p) => p.needs.food < 20) },
                { id: 'adopt', icon: Baby, color: '#f9a8d4', label: 'Усиновлення', hint: state.adoption ? `${state.adoption.child.name}: ${when(state.adoption.at)}` : 'Діти, які шукають родину' },
                { id: 'bag', icon: Backpack, color: '#fb923c', label: 'Сумка й колекції', hint: `Знайдено ${state.album?.length ?? 0} з ${FINDS.length}` },
                { id: 'business', icon: Store, color: '#86efac', label: 'Свій бізнес', hint: state.business ? `${BIZ_KINDS[state.business.kind].name} · рівень ${bizLevel(state.business)} · ${state.business.open ? 'відчинено' : 'зачинено'}` : 'Крамниця вдома' },
                { id: 'bills', icon: Receipt, color: '#fdba74', label: 'Рахунки', hint: due ? `До сплати §${due}` : state.bills?.autopay ? 'Сплачуються самі' : 'Усе сплачено', dot: due > 0 },
                { id: 'town', icon: CalendarDays, color: '#fbbf24', label: 'Події містечка', hint: townReady ? 'Нагорода чекає!' : 'Ярмарок, вечірка під зорями', dot: townReady },
                { id: 'packs', icon: Package, color: '#a3e635', label: 'Набори', hint: 'Нові меблі й оздоблення' },
                { id: 'blueprint', icon: House, color: '#c4b5fd', label: 'Обмін будинками', hint: 'Код вашого дому для друзів' },
              ] as Array<{ id: PhonePage; icon: LucideIcon; color: string; label: string; hint: string; dot?: boolean }>
            ).map(({ id, icon: Icon, color, label, hint, dot }) => (
              <button key={id} type="button" onClick={() => onPage(id)} className="hud-press w-full min-h-[56px] px-3 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-3 text-left cursor-pointer">
                <span className="relative shrink-0">
                  <Icon className="w-5 h-5" style={{ color }} />
                  {dot && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold">{label}</span>
                  <span className="block text-[11px] text-slate-400 truncate">{hint}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            ))}
          </nav>
        )}

        {page === 'contacts' && <Contacts state={state} activeSim={activeSim} onOpen={props.onOpenContact} />}
        {page === 'trip' && <TripPage key={activeSim.id} state={state} activeSim={activeSim} onGo={props.onTrip} />}
        {page === 'pets' && <PetsPage state={state} onAdopt={props.onAdoptPet} onRename={props.onRenamePet} onRehome={props.onRehomePet} />}
        {page === 'adopt' && <AdoptionPage state={state} onApply={props.onApplyAdoption} onCancel={props.onCancelAdoption} />}
        {page === 'bag' && <CollectionsPage state={state} onHomework={props.onHomework} onProject={props.onProject} onSell={props.onSellFind} onSellSpares={props.onSellSpares} onSellCrop={props.onSellCrop} />}
        {page === 'business' && <BusinessPage state={state} activeSim={activeSim} {...props.business} />}
        {page === 'organize' && <Organize {...props} />}
        {page === 'bills' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white/5 p-3.5">
              <div className="text-[12px] text-slate-300">{due ? 'До сплати' : 'Наступний рахунок'}</div>
              <div className={`mt-0.5 text-2xl font-extrabold font-mono-num ${due ? 'text-amber-300' : 'text-white'}`}>
                {due ? `§${due}` : `≈ §${billAmount(state)}`}
              </div>
              <p className="mt-1 text-[12px] leading-snug text-slate-300">
                {state.bills?.powerOff
                  ? 'Світло вимкнено. Після сплати все знову запрацює.'
                  : due
                  ? 'Якщо не сплатити за три дні, вимкнуть світло.'
                  : 'Приходить у понеділок і четвер. Дорожчий дім і техніка коштують більше.'}
              </p>
              {due > 0 && (
                <button
                  type="button"
                  disabled={state.money < due}
                  onClick={props.onPayBill}
                  className="hud-press mt-3 w-full h-11 rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer disabled:bg-white/10 disabled:text-slate-400 disabled:cursor-default"
                >
                  {state.money < due ? 'Бракує грошей' : 'Сплатити'}
                </button>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(state.bills?.autopay)}
              onClick={() => props.onAutopay(!state.bills?.autopay)}
              className="hud-press w-full min-h-[52px] px-3.5 rounded-xl bg-white/5 flex items-center gap-3 text-left cursor-pointer"
            >
              <span className="flex-1">
                <span className="block text-[13px] font-bold">Платити автоматично</span>
                <span className="block text-[11px] text-slate-400">Якщо вистачає грошей</span>
              </span>
              <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${state.bills?.autopay ? 'bg-emerald-500' : 'bg-white/20'}`}>
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${state.bills?.autopay ? 'translate-x-5' : ''}`} />
              </span>
            </button>
          </div>
        )}

        {page === 'letters' && (
          <div className="space-y-1.5">
            {[...new Set(mine.map((m) => m.contactId))].reverse().map((id) => {
              const c = contactOf(id);
              const last = mine.filter((m) => m.contactId === id).at(-1);
              if (!c || !last) return null;
              const fresh = mine.some((m) => m.contactId === id && !m.read);
              return (
                <button key={id} type="button" onClick={() => onPage(`chat:${id}`)} className="hud-press w-full min-h-[56px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-left cursor-pointer">
                  <SimPortrait appearance={c.sim.appearance} name={c.sim.name} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold truncate">{c.sim.name}</span>
                    <span className={`block text-[11px] truncate ${fresh ? 'text-white font-bold' : 'text-slate-400'}`}>{last.mine ? 'Ви: ' : ''}{last.text}</span>
                  </span>
                  {fresh && <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />}
                </button>
              );
            })}
            {mine.length === 0 && (
              <p className="px-1 py-2 text-xs text-slate-400 leading-relaxed">
                Листів ще немає. Відкрийте картку в «Контактах» і натисніть «Написати».
              </p>
            )}
          </div>
        )}

        {chatWith && (
          <div className="flex flex-col gap-2 min-h-full">
            <div className="flex-1 flex flex-col justify-end gap-1.5">
              {mine.filter((m) => m.contactId === chatWith).map((m) => (
                <div key={m.id} className={`max-w-[84%] px-3 py-2 rounded-2xl text-[13px] leading-snug ${m.mine ? 'self-end bg-emerald-600/80 rounded-br-md' : 'self-start bg-white/10 rounded-bl-md'}`}>
                  {m.text}
                  <span className="block mt-0.5 text-[10px] opacity-70">{when(m.at)}</span>
                </div>
              ))}
              {waitsForReply(state, activeSim.id, chatWith) && <div className="self-start px-1 text-[11px] text-slate-400">Відповідь прийде трохи згодом…</div>}
            </div>
            {pendingVisit(state, chatWith) && (
              <div className="flex gap-1.5 pt-1">
                <button type="button" onClick={() => props.onAnswerVisit(chatWith, true)} className="hud-press flex-1 min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer">
                  Чекаємо!
                </button>
                <button type="button" onClick={() => props.onAnswerVisit(chatWith, false)} className="hud-press flex-1 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold cursor-pointer">
                  Іншим разом
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LETTERS.map((l) => (
                <button key={l.kind} type="button" disabled={waitsForReply(state, activeSim.id, chatWith)} onClick={() => props.onSendLetter(chatWith, l.kind)} className="hud-press min-h-[40px] px-3 rounded-full bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default">
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {page === 'town' && (
          <div className="space-y-3">
            {GAME_EVENTS.map((ev) => {
              const claimed = state.claimedEventIds.includes(ev.id);
              const taskStatuses = ev.tasks.map((t) => {
                const cur = state.stats[t.statType];
                return { ...t, cur: Math.min(t.target, cur), done: cur >= t.target };
              });
              const allDone = taskStatuses.every((t) => t.done);

              return (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-400">
                        {ev.seasonLabel} · ще {ev.daysLeft} дн.
                      </div>
                      <h3 className="mt-0.5 text-base font-bold text-white">{ev.title}</h3>
                    </div>
                    <div className="text-right shrink-0 max-w-[45%]">
                      <div className="text-sm font-mono-num font-bold text-amber-300">
                        +§{ev.rewardMoney}
                      </div>
                      {ev.rewardItemLabel && (
                        <div className="text-xs text-emerald-300">+ {ev.rewardItemLabel}</div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{ev.description}</p>

                  <div className="space-y-2 pt-1">
                    {taskStatuses.map((t) => (
                      <div key={t.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={t.done ? 'text-emerald-300' : 'text-slate-200'}>
                            {t.label}
                          </span>
                          <span className="font-mono-num text-slate-400">
                            {t.cur}/{t.target}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              t.done ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${Math.round((t.cur / t.target) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-end">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <Check className="w-4 h-4" />
                        Нагороду отримано
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!allDone}
                        onClick={() => props.onClaimEvent(ev)}
                        className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                          allDone
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                            : 'bg-white/5 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {allDone ? 'Забрати нагороду' : 'Виконайте завдання події'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {page === 'packs' && (
          <div className="space-y-3">
            {CONTENT_PACKS.map((pack) => {
              const installed = state.installedPackIds.includes(pack.id);
              return (
                <div
                  key={pack.id}
                  className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-slate-400">
                      {pack.releaseDate} · {pack.version} · {pack.sizeLabel}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-white">{pack.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                      {pack.summary}
                    </p>
                    <div className="mt-3 text-xs text-slate-400">
                      У наборі: <span className="text-slate-200">{pack.highlights.join(' · ')}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={installed}
                    onClick={() => props.onInstallPack(pack.id)}
                    className={`w-full min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                      installed
                        ? 'bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 cursor-default'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                    }`}
                  >
                    {installed ? (
                      <>
                        <Check className="w-4 h-4" />
                        Встановлено офлайн
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        Завантажити оновлення (Безкоштовно)
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {page === 'holidays' && <HolidaysPage state={state} onSave={props.onSaveHoliday} onRemove={props.onRemoveHoliday} />}
        {page === 'blueprint' && <Blueprint state={state} onImport={props.onImportHouseCode} />}
      </div>
    </aside>
  );
};

const Contacts: React.FC<{ state: GameState; activeSim: SimCharacter; onOpen: (id: string) => void }> = ({ state, activeSim, onOpen }) => {
  const relOf = (a: string, b: string) => getRelationship(state.relationships, a, b);
  const ids = {
    'Родина': state.sims.filter((s) => !s.isVisitor && s.id !== activeSim.id).map((s) => s.id),
    'Друзі й сусіди': state.friends.map((f) => visitorIdOf(f.id)),
  };
  return (
    <div className="space-y-4">
      {Object.entries(ids).map(([group, list]) =>
        list.length === 0 ? null : (
          <section key={group}>
            <h3 className="mb-1.5 px-1 text-xs font-bold text-slate-400">{group}</h3>
            <div className="space-y-1.5">
              {list
                .map((id) => getContact(state, activeSim, id, relOf))
                .filter((c): c is NonNullable<typeof c> => c !== null)
                .sort((a, b) => b.rel.friendship - a.rel.friendship)
                .map((c) => {
                  const status = getRelationshipStatus(c.rel.friendship, c.rel.romance);
                  return (
                    <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="hud-press w-full min-h-[56px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-left cursor-pointer">
                      <SimPortrait appearance={c.sim.appearance} name={c.sim.name} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold truncate">{c.sim.name}</span>
                        <span className="block text-[11px] truncate text-slate-400">
                          <span style={{ color: status.color }}>{getDirectionalFamilyLabel(activeSim, c.sim, c.rel) ?? status.label}</span> · {c.where}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>
                  );
                })}
            </div>
          </section>
        )
      )}
    </div>
  );
};

const Organize: React.FC<Props> = ({ state, activeSim, onPlanEvent, onCancelEvent }) => {
  const [kind, setKind] = useState<PlannedEventKind>('party');
  const [guests, setGuests] = useState<string[]>([]);
  const slots = eventSlots(state.day, state.timeOfDay, kind);
  const [slotId, setSlotId] = useState(slots[0].id);
  const slot = slots.find((s) => s.id === slotId) ?? slots[0];
  const def = EVENT_KINDS[kind];
  const mateId = fianceIdOf(state.relationships, activeSim.id);
  const mate = state.sims.find((s) => s.id === mateId) ?? state.friends.find((f) => visitorIdOf(f.id) === mateId);
  const relOf = (a: string, b: string) => getRelationship(state.relationships, a, b);

  if (state.plannedEvent) {
    const plan = state.plannedEvent;
    const names = plan.guestIds.map((id) => state.friends.find((f) => f.id === id)?.name.split(' ')[0]).filter(Boolean);
    return (
      <div className="p-3.5 rounded-xl bg-white/5 space-y-1.5">
        <div className="text-[15px] font-extrabold">{EVENT_KINDS[plan.kind].icon} {EVENT_KINDS[plan.kind].label}</div>
        <div className="text-xs text-slate-300">{when(plan.at)} · у вас удома</div>
        {plan.kind === 'wedding' && <div className="text-xs text-slate-300">Арку, торт, стіл і музику привезуть перед початком, а після свята заберуть.</div>}
        <div className="text-xs text-slate-300">Запрошені: {names.join(', ')}</div>
        <button type="button" onClick={onCancelEvent} className="hud-press mt-2 min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-bold cursor-pointer">
          Скасувати (§{EVENT_KINDS[plan.kind].price} повернуться)
        </button>
      </div>
    );
  }

  const birthdaySoon = state.sims.find((s) => !s.isVisitor && getSimAgeGroup(s) !== 'newborn' && isBirthdayNear(s, state.lifespan ?? DEFAULT_LIFESPAN));
  const guestLock = (id: string): string | null => {
    const c = getContact(state, activeSim, visitorIdOf(id), relOf);
    if (!c) return 'Недоступно';
    if (kind === 'wedding' && visitorIdOf(id) === mateId) return '💍 Пара';
    if (c.rel.friendship < FRIEND_STAGE.acquaintance) return 'Дружба 15';
    if (kind === 'date') {
      if (!canSimsRomance(activeSim, c.sim, c.rel)) return 'Не за віком';
      if (c.rel.romance < 20) return '♥ 20';
    }
    return null;
  };
  const chosen = guests.filter((id) => !guestLock(id)).slice(0, def.maxGuests);
  const engagedOn = mateId ? relOf(activeSim.id, mateId).roleSinceDay : undefined;
  const problem = kind === 'wedding' && !mate ? 'Спершу заручіться' : kind === 'wedding' && Math.floor(slot.at / 24) <= (engagedOn ?? -1) ? 'Завтра після заручин' : kind === 'birthday' && !birthdaySoon ? 'Ні в кого найближчим часом немає свята' : chosen.length === 0 ? 'Оберіть гостей' : state.money < def.price ? `Потрібно §${def.price}` : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Подія">
        {(Object.keys(EVENT_KINDS) as PlannedEventKind[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`hud-press min-h-[72px] rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer ${kind === k ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}>
            <span className="text-xl leading-none" aria-hidden="true">{EVENT_KINDS[k].icon}</span>
            <span className="text-[11px] font-bold leading-tight text-center">{EVENT_KINDS[k].label}</span>
            <span className="text-[10px] text-amber-300 font-mono-num">§{EVENT_KINDS[k].price}</span>
          </button>
        ))}
      </div>
      <p className="px-0.5 text-xs text-slate-400 leading-snug">
        {kind === 'birthday' && birthdaySoon ? `Свято: ${birthdaySoon.name.split(' ')[0]}. Торт зі свічками привезуть.` : kind === 'wedding' && mate ? `Наречені: ${activeSim.name.split(' ')[0]} і ${mate.name.split(' ')[0]}. Арка, торт, музика й гості.` : def.about}
      </p>
      <div>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">{kind === 'date' ? 'З ким' : `Гості, до ${def.maxGuests}`}</h3>
        <div className="grid grid-cols-4 gap-1.5">
          {state.friends.map((f) => {
            const lock = guestLock(f.id);
            const on = chosen.includes(f.id);
            return (
              <button key={f.id} type="button" disabled={Boolean(lock)} aria-pressed={on} onClick={() => setGuests((g) => (on ? g.filter((x) => x !== f.id) : def.maxGuests === 1 ? [f.id] : [...g, f.id]))} className={`hud-press min-h-[78px] rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-default ${on ? 'bg-emerald-500/25 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}>
                <SimPortrait appearance={f.appearance} name={f.name} size={36} />
                <span className="text-[11px] font-bold leading-none">{f.name.split(' ')[0]}</span>
                {lock && <span className="text-[10px] leading-none">{lock}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h3 className="mb-1.5 px-0.5 text-xs font-bold text-slate-400">Коли</h3>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Коли">
          {slots.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={slot.id === s.id} onClick={() => setSlotId(s.id)} className={`hud-press min-h-[40px] px-3 rounded-full text-xs font-bold cursor-pointer ${slot.id === s.id ? 'bg-emerald-500 text-slate-950' : 'bg-white/8 hover:bg-white/15'}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <button type="button" disabled={Boolean(problem)} onClick={() => onPlanEvent(kind, chosen, slot.at, kind === 'wedding' ? (mateId ?? undefined) : undefined)} className="hud-press w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[13px] font-extrabold cursor-pointer disabled:bg-white/8 disabled:text-slate-400 disabled:cursor-default">
        {problem ?? `Запросити за §${def.price}`}
      </button>
    </div>
  );
};

const Blueprint: React.FC<{ state: GameState; onImport: (code: string) => string | null }> = ({ state, onImport }) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importFailed, setImportFailed] = useState(false);
  const handleCopyBlueprint = () => {
    navigator.clipboard?.writeText(encodeHouseBlueprint(state.house)).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2400);
  };
  const handleImport = () => {
    if (!importCode.trim()) return;
    const problem = onImport(importCode);
    setImportFailed(Boolean(problem));
    setImportStatus(problem ?? 'Будинок друга вже ваш!');
    if (!problem) setImportCode('');
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400 leading-relaxed">Скопіюйте код свого дому для друга або вставте код, який надіслали вам. Він стане на місце вашого теперішнього будинку; різницю в ціні треба доплатити.</p>
      <button type="button" onClick={handleCopyBlueprint} className="hud-press w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[13px] font-extrabold flex items-center justify-center gap-2 cursor-pointer">
        {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copiedCode ? 'Код скопійовано' : 'Скопіювати код мого дому'}
      </button>
      <div className="flex gap-2">
        <input type="text" value={importCode} onChange={(e) => setImportCode(e.target.value)} placeholder="Код друга (DM2:...)" aria-label="Код будинку друга" className="min-w-0 flex-1 min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/12 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400" />
        <button type="button" onClick={handleImport} className="hud-press min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-4 h-4" />
          Імпорт
        </button>
      </div>
      {importStatus && <p className={`text-xs ${importFailed ? 'text-rose-300' : 'text-emerald-300'}`}>{importStatus}</p>}
    </div>
  );
};
