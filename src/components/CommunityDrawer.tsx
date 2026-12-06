import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Download,
  Gift,
  Heart,
  Home,
  Package,
  PartyPopper,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CONTENT_PACKS } from '../data/catalog';
import { GAME_EVENTS } from '../data/content';
import {
  encodeHouseBlueprint,
  getFamilyRoleLabel,
  getRelationship,
  getRelationshipStatus,
} from '../engine/gameLogic';
import { FriendProfile, GameEvent, GameState } from '../types/game';

interface CommunityDrawerProps {
  initialTab: 'events' | 'social' | 'packs';
  state: GameState;
  onClaimEvent: (event: GameEvent) => void;
  onInstallPack: (packId: string) => void;
  onInviteFriend: (friend: FriendProfile) => void;
  onVisitFriend: (friendId: string) => void;
  onReturnHome: () => void;
  onSendGift: (friendId: string) => void;
  onHostParty: () => void;
  onImportHouseCode: (code: string) => boolean;
  onClose: () => void;
}

export const CommunityDrawer: React.FC<CommunityDrawerProps> = ({
  initialTab,
  state,
  onClaimEvent,
  onInstallPack,
  onInviteFriend,
  onVisitFriend,
  onReturnHome,
  onSendGift,
  onHostParty,
  onImportHouseCode,
  onClose,
}) => {
  const [tab, setTab] = useState<'events' | 'social' | 'packs'>(initialTab);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleCopyBlueprint = () => {
    const code = encodeHouseBlueprint(state.house);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2400);
  };

  const handleImport = () => {
    if (!importCode.trim()) return;
    const ok = onImportHouseCode(importCode);
    if (ok) {
      setImportStatus('Будинок друга успішно завантажено!');
      setImportCode('');
    } else {
      setImportStatus('Неправильний код будинку. Перевірте формат DM1:...');
    }
  };

  return (
    <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Події, друзі та оновлення</h2>
          <p className="text-[11px] text-slate-400 truncate">
            Фестивалі · Сусіди · Офлайн-контент
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
          aria-label="Закрити"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="px-4 pt-2.5 flex gap-1.5">
        <button
          type="button"
          onClick={() => setTab('events')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'events'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Події
        </button>
        <button
          type="button"
          onClick={() => setTab('social')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'social'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Друзі ({state.friends.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('packs')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'packs'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Набори
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-4">
          {tab === 'events' && (
            <div className="space-y-4">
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
                    className="p-5 rounded-xl bg-white/[0.04] border border-white/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-400">
                          {ev.seasonLabel} · Залишилось {ev.daysLeft} дн.
                        </div>
                        <h3 className="mt-0.5 text-base font-bold text-white">{ev.title}</h3>
                      </div>
                      <div className="text-right">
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
                          onClick={() => onClaimEvent(ev)}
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

          {tab === 'social' && (
            <div className="space-y-5">
              {/* Party & Visit banner */}
              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Домашня вечірка з друзями</h3>
                  <p className="text-xs text-slate-400">
                    Підвищує Спілкування і Розваги всіх мешканців та +15 дружби з усіма сусідами (§120)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {state.visitingFriendId && (
                    <button
                      type="button"
                      onClick={onReturnHome}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <Home className="w-4 h-4" />
                      Додому
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={state.money < 120}
                    onClick={onHostParty}
                    className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                      state.money >= 120
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-white/5 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <PartyPopper className="w-4 h-4" />
                    Вечірка (§120)
                  </button>
                </div>
              </div>

              {/* Live Sim-to-Sim Relationships Section */}
              {state.sims.length >= 2 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-400" />
                      Відносини між персонажами
                    </h3>
                    <p className="text-xs text-slate-400">
                      Торкайтесь інших персонажів у грі для розмов, жартів, флірту чи суперечок — шкали оновлюються наживо
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {(() => {
                      const pairs: Array<{ a: typeof state.sims[0]; b: typeof state.sims[0] }> = [];
                      for (let i = 0; i < state.sims.length; i++) {
                        for (let j = i + 1; j < state.sims.length; j++) {
                          pairs.push({ a: state.sims[i], b: state.sims[j] });
                        }
                      }
                      return pairs.map(({ a, b }) => {
                        const rel = getRelationship(state.relationships, a.id, b.id);
                        const status = getRelationshipStatus(rel.friendship, rel.romance);
                        const familyLabel = getFamilyRoleLabel(rel.familyRole);
                        const friendPct = Math.round(((rel.friendship + 100) / 200) * 100);
                        const trustVal = rel.trust ?? 50;
                        return (
                          <div
                            key={rel.pairKey}
                            className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="flex -space-x-2 shrink-0">
                                  <div
                                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-[#101b1a]"
                                    style={{ backgroundColor: a.appearance.topColor }}
                                  >
                                    {a.name[0]}
                                  </div>
                                  <div
                                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-[#101b1a]"
                                    style={{ backgroundColor: b.appearance.topColor }}
                                  >
                                    {b.name[0]}
                                  </div>
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white truncate">
                                    {a.name.split(' ')[0]} і {b.name.split(' ')[0]}
                                    {familyLabel && (
                                      <span className="ml-1.5 text-[10px] font-semibold text-amber-300">
                                        · {familyLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold" style={{ color: status.color }}>
                                    {status.label}
                                    {status.romanceLabel ? ` · ♥ ${status.romanceLabel}` : ''}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div>
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-300">Дружба</span>
                                  <span className="font-mono-num text-emerald-300">
                                    {rel.friendship > 0 ? `+${rel.friendship}` : rel.friendship}
                                  </span>
                                </div>
                                <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                      width: `${friendPct}%`,
                                      backgroundColor: rel.friendship < 0 ? '#f97316' : '#34d399',
                                    }}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-300">Романтика</span>
                                  <span className="font-mono-num text-rose-300">{rel.romance}%</span>
                                </div>
                                <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-rose-400 transition-all duration-300"
                                    style={{ width: `${rel.romance}%` }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                                <span>Довіра</span>
                                <span className="font-mono-num text-sky-300">{trustVal}%</span>
                              </div>
                            </div>

                            {rel.lastInteractionLabel && (
                              <div className="text-[11px] text-slate-400 border-t border-white/8 pt-1.5 truncate">
                                Останнє: <span className="text-slate-200">{rel.lastInteractionLabel}</span>
                                {rel.lastDeltaText ? ` (${rel.lastDeltaText})` : ''}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* Friends list */}
              <div className="grid grid-cols-1 gap-3">
                {state.friends.map((fr) => {
                  const isVisiting = state.visitingFriendId === fr.id;
                  const isInvited = state.invitedFriendId === fr.id;
                  return (
                    <div
                      key={fr.id}
                      className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white border border-white/20 shrink-0"
                              style={{ backgroundColor: fr.appearance.topColor }}
                            >
                              {fr.name[0]}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">{fr.name}</h4>
                              <p className="text-[11px] text-slate-400">{fr.house.name}</p>
                            </div>
                          </div>
                          <span className="text-xs font-mono-num font-semibold text-emerald-300">
                            {fr.friendship}%
                          </span>
                        </div>

                        <p className="mt-2.5 text-xs text-slate-400">{fr.tagline}</p>

                        <div className="mt-2.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${fr.friendship}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onInviteFriend(fr)}
                          disabled={!!state.visitingFriendId}
                          className={`min-h-[38px] px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            state.visitingFriendId
                              ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                              : isInvited
                              ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-400/40 cursor-pointer'
                              : 'bg-white/8 hover:bg-white/14 text-slate-100 cursor-pointer'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          {isInvited ? 'У гостях' : 'Запросити'}
                        </button>
                        <button
                          type="button"
                          onClick={() => (isVisiting ? onReturnHome() : onVisitFriend(fr.id))}
                          className="min-h-[38px] px-2 rounded-lg bg-white/8 hover:bg-white/14 text-slate-100 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Home className="w-3.5 h-3.5" />
                          {isVisiting ? 'Додому' : 'У гості'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendGift(fr.id)}
                          disabled={state.money < 60}
                          className={`min-h-[38px] px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            state.money >= 60
                              ? 'bg-white/8 hover:bg-white/14 text-amber-200 cursor-pointer'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Gift className="w-3.5 h-3.5" />
                          §60
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Blueprint Share / Import */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">Обмін кресленням будинку з друзями</h4>
                    <p className="text-xs text-slate-400">
                      Скопіюйте код вашого інтер’єру або імпортуйте будинок друга навіть офлайн
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBlueprint}
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedCode ? 'Код скопійовано' : 'Поділитися будинком'}
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={importCode}
                    onChange={(e) => setImportCode(e.target.value)}
                    placeholder="Вставте код будинку друга (DM1:...)"
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={handleImport}
                    className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Імпорт
                  </button>
                </div>
                {importStatus && <p className="text-xs text-emerald-300">{importStatus}</p>}
              </div>
            </div>
          )}

          {tab === 'packs' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Встановлені набори контенту зберігаються локально на планшеті та миттєво додають нові
                3D-меблі, підлоги та шпалери в режим будівництва без підключення до інтернету.
              </p>

              <div className="grid grid-cols-1 gap-3">
                {CONTENT_PACKS.map((pack) => {
                  const installed = state.installedPackIds.includes(pack.id);
                  return (
                    <div
                      key={pack.id}
                      className="p-5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-4"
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
                        onClick={() => onInstallPack(pack.id)}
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
            </div>
          )}
      </div>
    </aside>
  );
};
