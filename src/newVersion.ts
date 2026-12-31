/**
 * The game is kept on the device to be played offline. A new version comes in the background: it is taken at once while
 * the game has only just been opened or lies hidden, and offered with a button in the middle of the play.
 */
const JUST_OPENED_MS = 25_000;
const LOOK_AGAIN_MS = 10 * 60_000;

declare const __BUILT_AT__: string;
export const BUILT_AT = new Date(__BUILT_AT__);

let ready = false;
const listeners = new Set<() => void>();
export const newVersionReady = () => ready;
export const onNewVersion = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
/** The page saves the game when it is left */
export const takeNewVersion = () => window.location.reload();

export function watchForNewVersion(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  // The very first visit takes its worker over too, with nothing new in it
  let known = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!known) {
      known = true;
      return;
    }
    if (ready) return;
    ready = true;
    if (document.hidden || performance.now() < JUST_OPENED_MS) takeNewVersion();
    else listeners.forEach((tell) => tell());
  });
  const base = import.meta.env.BASE_URL;
  void sw
    .register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
    .then((reg) => {
      let looked = Date.now();
      const look = (every: number) => {
        if (document.hidden || !navigator.onLine || Date.now() - looked < every) return;
        looked = Date.now();
        void reg.update().catch(() => undefined);
      };
      window.setInterval(() => look(LOOK_AGAIN_MS), 60_000);
      // A tab that has lain open for days learns of it as soon as it is looked at again
      document.addEventListener('visibilitychange', () => {
        if (ready && document.hidden) window.setTimeout(() => document.hidden && takeNewVersion(), 500);
        look(30_000);
      });
      window.addEventListener('pageshow', (e) => e.persisted && look(0));
    })
    .catch(() => undefined);
}
