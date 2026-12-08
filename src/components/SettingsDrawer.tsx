import React, { useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Save,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { FIRESTORE_UPGRADE_URL } from '../firebase';
import {
  AGE_STAGE_META,
  AGE_STAGE_ORDER,
  DEFAULT_AGING_ENABLED,
  DEFAULT_LIFESPAN,
  LIFESPAN_PRESETS,
} from '../engine/lifecycle';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { GameState, LifespanMode } from '../types/game';
import { PWAInstallButton } from './PWAControls';
import { InterfaceSettings } from '../ui/hud/InterfaceSettings';

export type CloudSyncStatus = 'signed_out' | 'syncing' | 'synced' | 'error' | 'quota';

export interface CloudUserInfo {
  uid: string;
  displayName: string;
  email: string | null;
}

interface SettingsDrawerProps {
  state: GameState;
  lastSavedAt?: number;
  cloudUser: CloudUserInfo | null;
  cloudStatus: CloudSyncStatus;
  cloudSavedAt: number | null;
  cloudErrorMsg: string | null;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
  onLoadFromCloud: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onSaveNow: () => void;
  onToggleAging: () => void;
  onChangeLifespan: (mode: LifespanMode) => void;
  onResetGame: () => void;
  onImportSaveJson: (json: string) => boolean;
  onClose: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  state,
  lastSavedAt,
  cloudUser,
  cloudStatus,
  cloudSavedAt,
  cloudErrorMsg,
  onSignInCloud,
  onSignOutCloud,
  onLoadFromCloud,
  muted,
  onToggleMute,
  onSaveNow,
  onToggleAging,
  onChangeLifespan,
  onResetGame,
  onImportSaveJson,
  onClose,
}) => {
  const isOnline = useOnlineStatus();
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleSave = () => {
    onSaveNow();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dim-mriy-save-day-${state.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportSaveJson(content);
      setImportMsg({
        text: ok
          ? 'Збереження з файлу успішно відновлено!'
          : 'Не вдалося прочитати файл збереження.',
        ok,
      });
    };
    reader.onerror = () => {
      setImportMsg({ text: 'Помилка читання файлу.', ok: false });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const ok = onImportSaveJson(importText);
    setImportMsg({
      text: ok ? 'Збереження успішно відновлено!' : 'Помилка читання JSON збереження.',
      ok,
    });
    if (ok) setImportText('');
  };

  return (
    <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(380px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Налаштування</h2>
          <p className="text-[11px] text-slate-400 truncate">
            {isOnline ? 'Онлайн · Офлайн-кеш готовий' : 'Офлайн-режим активний'}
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

      <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-4">
        {/* Cloud Save (Firebase + Google Sign-In) */}
        <div className="p-4 rounded-xl bg-emerald-950/35 border border-emerald-400/25 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              {cloudUser ? (
                <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <CloudOff className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <span>Хмарне збереження</span>
            </div>
            {cloudUser && cloudSavedAt && (
              <span className="text-xs font-mono-num text-emerald-300">
                {new Date(cloudSavedAt).toLocaleTimeString('uk-UA', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
          </div>

          {cloudUser ? (
            <>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/25 border border-white/8">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {cloudUser.displayName}
                  </div>
                  {cloudUser.email && (
                    <div className="text-[11px] text-slate-400 truncate">{cloudUser.email}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onSignOutCloud}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Вийти
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={cloudStatus === 'syncing'}
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {cloudStatus === 'syncing' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : savedFeedback ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  {cloudStatus === 'syncing'
                    ? 'Синхронізація...'
                    : savedFeedback
                    ? 'Збережено в хмару'
                    : 'Зберегти в хмару'}
                </button>
                <button
                  type="button"
                  onClick={onLoadFromCloud}
                  disabled={cloudStatus === 'syncing'}
                  className="min-h-[40px] px-3 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-60 text-xs font-semibold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Завантажити останнє збереження з хмари"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  Завантажити
                </button>
              </div>

              {cloudStatus === 'quota' && (
                <p className="text-[11px] text-amber-300 leading-relaxed">
                  Досягнуто денний ліміт хмарної бази (скидається опівночі за тихоокеанським часом). Локальне збереження продовжує працювати.{' '}
                  <a
                    href={FIRESTORE_UPGRADE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-emerald-300"
                  >
                    Деталі тарифу
                  </a>
                </p>
              )}

              {cloudStatus === 'error' && cloudErrorMsg && (
                <p className="text-[11px] text-rose-300 leading-relaxed">{cloudErrorMsg}</p>
              )}
            </>
          ) : (
            <>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Увійдіть через Google, щоб ваш будинок, персонажі та прогрес автоматично зберігалися у хмарі й відновлювалися після будь-яких перезапусків чи на інших пристроях.
              </p>
              <button
                type="button"
                onClick={onSignInCloud}
                className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Увійти через Google
              </button>
              {cloudErrorMsg && (
                <p className="text-[11px] text-amber-300 leading-relaxed">{cloudErrorMsg}</p>
              )}
            </>
          )}
        </div>

        {/* Local Status & Audio */}
        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-emerald-400" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-400" />
              )}
              <span>Локальне автозбереження</span>
            </div>
            <span className="text-xs font-mono-num text-emerald-300">
              {new Date(lastSavedAt ?? state.lastSavedAt).toLocaleTimeString('uk-UA', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            День {state.day} · Дім «{state.house.name}» · §{state.money.toLocaleString('uk-UA')}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!cloudUser && (
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
              >
                {savedFeedback ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {savedFeedback ? 'Збережено' : 'Зберегти зараз'}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[42px] px-4 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-slate-100 flex items-center gap-2 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-300" />
              )}
              {muted ? 'Звук вимкнено' : 'Звук увімкнено'}
            </button>

            <PWAInstallButton />
          </div>
        </div>

        {/* Lifecycle & Aging Settings */}
        {(() => {
          const agingEnabled = state.agingEnabled ?? DEFAULT_AGING_ENABLED;
          const lifespan = state.lifespan ?? DEFAULT_LIFESPAN;
          return (
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Життєвий цикл і старіння</h3>
                  <p className="text-[11px] text-slate-400">
                    8 етапів життя · 1 ігрова доба = 24 хв на 1x
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAging}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    agingEnabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-slate-300'
                  }`}
                >
                  {agingEnabled ? 'Увімкнено' : 'Вимкнено'}
                </button>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 mb-1.5">Тривалість життя</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {LIFESPAN_PRESETS.map((preset) => {
                    const active = lifespan === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeLifespan(preset.id)}
                        className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-tight">{preset.label}</div>
                        <div className="text-[10px] text-slate-400 font-mono-num mt-0.5">
                          {preset.totalDaysLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-white/8 text-[11px]">
                {AGE_STAGE_ORDER.map((id) => {
                  const meta = AGE_STAGE_META[id];
                  const d = meta.durations[lifespan];
                  const dLabel = `${String(d).replace('.', ',')}${meta.hasBonusDays ? '+' : ''} дн.`;
                  return (
                    <div key={id} className="flex items-center justify-between gap-2 py-0.5">
                      <span className="text-slate-300 truncate">{meta.label}</span>
                      <span className="text-slate-400 font-mono-num shrink-0">{dLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Lifecycle & Aging Settings */}
        {(() => {
          const agingEnabled = state.agingEnabled ?? DEFAULT_AGING_ENABLED;
          const lifespan = state.lifespan ?? DEFAULT_LIFESPAN;
          return (
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Життєвий цикл і старіння</h3>
                  <p className="text-[11px] text-slate-400">
                    8 етапів життя · 1 ігрова доба = 24 хв на 1x
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAging}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    agingEnabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-white/10 hover:bg-white/15 text-slate-300'
                  }`}
                >
                  {agingEnabled ? 'Увімкнено' : 'Вимкнено'}
                </button>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 mb-1.5">Тривалість життя</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {LIFESPAN_PRESETS.map((preset) => {
                    const active = lifespan === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeLifespan(preset.id)}
                        className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-tight">{preset.label}</div>
                        <div className="text-[10px] text-slate-400 font-mono-num mt-0.5">
                          {preset.totalDaysLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-white/8 text-[11px]">
                {AGE_STAGE_ORDER.map((id) => {
                  const meta = AGE_STAGE_META[id];
                  const d = meta.durations[lifespan];
                  const dLabel = `${String(d).replace('.', ',')}${meta.hasBonusDays ? '+' : ''} дн.`;
                  return (
                    <div key={id} className="flex items-center justify-between gap-2 py-0.5">
                      <span className="text-slate-300 truncate">{meta.label}</span>
                      <span className="text-slate-400 font-mono-num shrink-0">{dLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <InterfaceSettings />

        {/* Controls hint */}
        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
          <h3 className="text-xs font-bold text-slate-200">Керування на планшеті та ПК</h3>
          <div className="text-xs text-slate-400 space-y-1 leading-relaxed">
            <p>· Торкніться підлоги у режимі «Життя», щоб персонаж підійшов туди.</p>
            <p>· Торкніться меблів або персонажа, щоб обрати дію (готувати, малювати, спати, спілкуватись).</p>
            <p>· 1 палець (або ліва кнопка миші) — переміщення камери по ділянці у будь-який бік.</p>
            <p>· 2 пальці звести/розвести — наближення та віддалення; 2 пальці покрутити (або права кнопка миші) — поворот камери навколо будинку.</p>
            <p>· У режимі «Будівництво» оберіть меблі, підлогу або стіну та торкніться сітки (клавіша R — поворот).</p>
          </div>
        </div>

        {/* Backup Export/Import */}
        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-200">Резервна копія у файл</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Зберегти файл
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Завантажити файл
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Або вставте JSON збереження..."
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={handleImport}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Вставити
            </button>
          </div>
          {importMsg && (
            <p className={`text-xs ${importMsg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
              {importMsg.text}
            </p>
          )}
        </div>

        {/* Reset Game */}
        <div className="pt-2 flex items-center justify-between gap-3">
          {confirmReset ? (
            <div className="w-full flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40">
              <span className="text-xs text-rose-200">Почати нову гру з нуля?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] px-3 rounded-lg bg-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetGame();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Так, скинути
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Нова гра
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
