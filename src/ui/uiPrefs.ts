import { useSyncExternalStore } from 'react';

/** Player-adjustable interface preferences, kept on this device. */
export type UiLang = 'uk' | 'en';
export type HudSection = 'needs' | 'skills' | 'career' | 'relationships' | 'personality' | 'inventory';

export interface UiPrefs {
  hudScale: number; // 0.85 .. 1.3
  portraitScale: number; // 0.8 .. 1.4
  lang: UiLang;
  openSection: HudSection | null;
}

const KEY = 'dim-mrij-ui-prefs-v1';

function defaultScale(): number {
  if (typeof window === 'undefined') return 1;
  const w = Math.min(window.innerWidth, window.innerHeight);
  return w < 600 ? 0.9 : 1; // phones and small tablets start a little smaller
}

const DEFAULTS: UiPrefs = { hudScale: 1, portraitScale: 1, lang: 'uk', openSection: 'needs' };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function load(): UiPrefs {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<UiPrefs>;
      return {
        hudScale: clamp(Number(p.hudScale) || 1, 0.85, 1.3),
        portraitScale: clamp(Number(p.portraitScale) || 1, 0.8, 1.4),
        lang: p.lang === 'en' ? 'en' : 'uk',
        openSection: p.openSection === undefined ? DEFAULTS.openSection : p.openSection,
      };
    }
  } catch {
    /* storage unavailable: use defaults */
  }
  return { ...DEFAULTS, hudScale: defaultScale() };
}

let current: UiPrefs = typeof window === 'undefined' ? DEFAULTS : load();
const listeners = new Set<() => void>();

export function setUiPrefs(patch: Partial<UiPrefs>): void {
  current = { ...current, ...patch };
  current.hudScale = clamp(current.hudScale, 0.85, 1.3);
  current.portraitScale = clamp(current.portraitScale, 0.8, 1.4);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useUiPrefs(): UiPrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => current
  );
}
