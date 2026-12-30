import { weekdayName } from '../engine/weekdays';
import React from 'react';
import { Bell, Trash2, X } from 'lucide-react';
import { NotificationToast } from '../types/game';

export interface LoggedNotification extends NotificationToast {
  day: number;
  clock: string;
}

const KIND_DOT: Record<NotificationToast['kind'], string> = {
  info: 'bg-sky-400',
  success: 'bg-emerald-400',
  reward: 'bg-amber-300',
  warning: 'bg-rose-400',
};

/** Short, compact toasts in the top-right corner. They disappear on their own after a moment. */
/** `beside`: the floor switch stands in the corner, so the notes keep to its left */
export const ToastStack: React.FC<{ toasts: NotificationToast[]; beside?: boolean }> = ({ toasts, beside }) => {
  if (toasts.length === 0) return null;
  return (
    <div className={`fixed top-16 z-30 flex flex-col items-end gap-1.5 pointer-events-none ${beside ? 'right-[60px]' : 'right-3'}`}>
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast-pop flex items-center gap-2 max-w-[260px] pl-2.5 pr-3 py-1.5 rounded-full bg-[#101a19]/92 border border-white/12 shadow-lg text-[11px] text-slate-100"
        >
          <span className={`shrink-0 w-2 h-2 rounded-full ${KIND_DOT[t.kind]}`} />
          <span className="font-semibold truncate">{t.title}</span>
          {t.subtitle && <span className="text-slate-400 truncate hidden sm:inline">{t.subtitle}</span>}
        </div>
      ))}
    </div>
  );
};

/** Bell button for the top bar, with an unread badge. */
export const NotificationBell: React.FC<{ unread: number; open: boolean; onToggle: () => void }> = ({
  unread,
  open,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    className={`relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border shadow-lg cursor-pointer ${
      open
        ? 'bg-emerald-900/90 border-emerald-400/40 text-emerald-100'
        : 'bg-[#101a19]/95 border-white/12 text-slate-200 hover:text-white'
    }`}
    aria-label={unread > 0 ? `Сповіщення: ${unread} нових` : 'Сповіщення'}
    aria-expanded={open}
  >
    <Bell className="w-4 h-4" />
    {unread > 0 && (
      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white font-mono-num">
        {unread > 99 ? '99+' : unread}
      </span>
    )}
  </button>
);

interface PanelProps {
  items: LoggedNotification[];
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

/** The notification board: every notification so far, newest first. Delete one by one or all at once. */
export const NotificationPanel: React.FC<PanelProps> = ({ items, onDismiss, onClearAll, onClose }) => (
  <div
    className="fixed top-16 right-3 z-40 w-[min(340px,calc(100vw-24px))] max-h-[min(70vh,520px)] flex flex-col rounded-2xl bg-[#101a19]/97 border border-white/12 shadow-2xl"
    role="dialog"
    aria-label="Сповіщення"
  >
    <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
      <span className="text-sm font-bold text-white">Сповіщення</span>
      <span className="text-xs text-slate-400 font-mono-num">{items.length}</span>
      <div className="ml-auto flex items-center gap-1">
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[34px] px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-semibold text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Видалити всі
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Закрити сповіщення"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
    {items.length === 0 ? (
      <div className="px-4 py-10 text-center text-xs text-slate-400">Сповіщень немає</div>
    ) : (
      <ul className="overflow-y-auto py-1.5">
        {items.map((n) => (
          <li key={n.id} className="flex items-start gap-2.5 px-4 py-2 hover:bg-white/4">
            <span className={`mt-1.5 shrink-0 w-2 h-2 rounded-full ${KIND_DOT[n.kind]}`} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-100 leading-snug">{n.title}</div>
              {n.subtitle && <div className="text-[11px] text-slate-400 leading-snug">{n.subtitle}</div>}
              <div className="mt-0.5 text-[10px] text-slate-500 font-mono-num">
                {weekdayName(n.day, 'uk', true)}, день {n.day} · {n.clock}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              className="shrink-0 min-w-[32px] min-h-[32px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-200 hover:bg-rose-500/10 cursor-pointer"
              aria-label={`Видалити: ${n.title}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </li>
        ))}
      </ul>
    )}
  </div>
);
