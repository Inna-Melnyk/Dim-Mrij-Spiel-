import { useSyncExternalStore } from 'react';

/** Older Safari on the iPad knows it only under its own name */
type OldDocument = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type OldElement = HTMLElement & { webkitRequestFullscreen?: () => void };

const doc = () => document as OldDocument;
const isOn = () => Boolean(document.fullscreenElement ?? doc().webkitFullscreenElement);
const EVENTS = ['fullscreenchange', 'webkitfullscreenchange'];

const subscribe = (tell: () => void) => {
  EVENTS.forEach((e) => document.addEventListener(e, tell));
  return () => EVENTS.forEach((e) => document.removeEventListener(e, tell));
};

/** Opened from the home screen the game has the whole screen already */
const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

function toggle() {
  const root = document.documentElement as OldElement;
  if (isOn()) {
    if (document.exitFullscreen) void document.exitFullscreen().catch(() => undefined);
    else doc().webkitExitFullscreen?.();
  } else if (root.requestFullscreen) void root.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
  else root.webkitRequestFullscreen?.();
}

/** `can` is false where the browser does not offer it (iPhone) or where there is nothing left to fill */
export function useFullscreen() {
  const on = useSyncExternalStore(subscribe, isOn);
  const can = Boolean(document.fullscreenEnabled ?? doc().webkitFullscreenEnabled) && (on || !installed());
  return { on, can, toggle };
}
