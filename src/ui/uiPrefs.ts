import { useSyncExternalStore } from 'react';

/** Current preferences outside React (the 3D render loop reads them every frame). */
export function getUiPrefs(): UiPrefs {
  return current;
}

/** Player-adjustable interface preferences, kept on this device. */
export type UiLang = 'uk' | 'en';
export type HudSection = 'needs' | 'wishes' | 'skills' | 'career' | 'relationships' | 'personality' | 'inventory';

export interface UiPrefs {
  hudScale: number; // 0.85 .. 1.3
  portraitScale: number; // 0.8 .. 1.4
  lang: UiLang;
  openSection: HudSection;
  /** Height of the info panel in px (before HUD scale). The player can drag it taller. */
  panelHeight: number;
  /** Soft shadows, ambient occlusion and smoothed edges. Costs some GPU time. */
  enhancedGraphics: boolean;
  sound: boolean;
  /** 0 .. 1 */
  volMusic: number;
  volVoice: number;
  volFx: number;
  /** Tip for new players on view; null: closed or finished; undefined: never offered */
  guide?: number | null;
}

const KEY = 'dim-mrij-ui-prefs-v1';
export const PANEL_MIN_H = 112;
export const PANEL_MAX_H = 380;
const SECTIONS: HudSection[] = ['needs', 'wishes', 'skills', 'career', 'relationships', 'personality', 'inventory'];

function defaultScale(): number {
  if (typeof window === 'undefined') return 1;
  const w = Math.min(window.innerWidth, window.innerHeight);
  return w < 600 ? 0.9 : 1; // phones and small tablets start a little smaller
}

const DEFAULTS: UiPrefs = { hudScale: 1, portraitScale: 1, lang: 'uk', openSection: 'needs', panelHeight: PANEL_MIN_H, enhancedGraphics: true, sound: true, volMusic: 0.7, volVoice: 0.8, volFx: 0.8 };

const volume = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 1) : fallback);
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
        openSection: SECTIONS.includes(p.openSection as HudSection) ? (p.openSection as HudSection) : 'needs',
        panelHeight: clamp(Number(p.panelHeight) || PANEL_MIN_H, PANEL_MIN_H, PANEL_MAX_H),
        enhancedGraphics: p.enhancedGraphics !== false,
        sound: p.sound !== false,
        volMusic: volume(p.volMusic, DEFAULTS.volMusic),
        volVoice: volume(p.volVoice, DEFAULTS.volVoice),
        volFx: volume(p.volFx, DEFAULTS.volFx),
        guide: typeof p.guide === 'number' ? clamp(Math.round(p.guide), 0, 99) : p.guide === null ? null : undefined,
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
  current.panelHeight = clamp(Math.round(current.panelHeight), PANEL_MIN_H, PANEL_MAX_H);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function subscribeUiPrefs(cb: () => void): void {
  listeners.add(cb);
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
