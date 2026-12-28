import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { ActiveDrawer, GameMode, GameState } from '../../types/game';
import { setUiPrefs, UiLang, useUiPrefs } from '../uiPrefs';

/** What the player last told a Sim to do; Sims also act on their own, and that does not count */
export interface PlayerOrder {
  n: number;
  kind: 'walk' | 'use' | 'talk';
}

export type GuideTarget = 'fridge' | 'person';

interface Moment {
  state: GameState;
  mode: GameMode;
  drawer: ActiveDrawer;
  order: PlayerOrder;
}

type Text = Record<UiLang, string>;

interface Step {
  id: string;
  title: Text;
  text: Text;
  /** The button to press, by its place in the interface */
  button?: string;
  /** A pin in the 3D scene */
  pin?: GuideTarget;
  /** Build steps happen in build mode, all others in live mode */
  mode?: GameMode;
  /** Nothing to do here in this family */
  skip?: (now: Moment) => boolean;
  done: (now: Moment, start: Moment) => boolean;
}

const pressed = (section: string) => Boolean(document.querySelector(`[data-guide="${section}"][aria-pressed="true"]`));
const ordered = (kind: PlayerOrder['kind']) => (now: Moment, start: Moment) => now.order.n > start.order.n && now.order.kind === kind;
const people = (s: GameState) => s.sims.filter((x) => !x.isVisitor && x.id !== s.selectedSimId && !['newborn', 'infant'].includes(x.appearance.ageGroup ?? 'adult'));
const LOOK_AROUND = 'look';

const STEPS: Step[] = [
  {
    id: LOOK_AROUND,
    title: { uk: 'Огляньтеся', en: 'Look around' },
    text: {
      uk: 'Ведіть пальцем, щоб пересунути вид. Двома пальцями можна наблизити й повернути дім.',
      en: 'Drag with one finger to move the view. Use two fingers to zoom and turn the house.',
    },
    // Finished by the finger itself, see below
    done: () => false,
  },
  {
    id: 'walk',
    title: { uk: 'Перший крок', en: 'First step' },
    text: { uk: 'Торкніться вільного місця на підлозі, і персонаж туди підійде.', en: 'Tap a free spot on the floor and your Sim walks there.' },
    done: ordered('walk'),
  },
  {
    id: 'needs',
    title: { uk: 'Потреби', en: 'Needs' },
    text: {
      uk: 'Голод, сон, спілкування… Відкрийте потреби. Коли смужка червона, про неї треба подбати.',
      en: 'Hunger, sleep, company… Open the needs. A red bar wants your care.',
    },
    button: 'needs',
    done: () => pressed('needs'),
  },
  {
    id: 'use',
    title: { uk: 'Дайте завдання', en: 'Give a task' },
    text: {
      uk: 'Торкніться холодильника або інших меблів і виберіть дію. Кілька завдань стають у чергу.',
      en: 'Tap the fridge or any furniture and choose what to do. Several tasks line up in a queue.',
    },
    pin: 'fridge',
    done: ordered('use'),
  },
  {
    id: 'talk',
    title: { uk: 'Поговоріть', en: 'Have a chat' },
    text: { uk: 'Торкніться іншого персонажа й виберіть розмову. Так ростуть стосунки.', en: 'Tap another Sim and choose a chat. That is how relationships grow.' },
    pin: 'person',
    skip: ({ state }) => people(state).length === 0,
    done: ordered('talk'),
  },
  {
    id: 'speed',
    title: { uk: 'Швидкість часу', en: 'Speed of time' },
    text: { uk: 'Довго чекати? Натисніть 2× або 3×. Поруч є пауза, і на паузі теж можна давати завдання.', en: 'Too slow? Press 2× or 3×. There is a pause too, and you can give tasks while paused.' },
    button: 'speed',
    done: ({ state }, start) => state.speed >= 2 && (start.state.speed < 2 || state.speed !== start.state.speed),
  },
  {
    id: 'wishes',
    title: { uk: 'Бажання', en: 'Wishes' },
    text: { uk: 'Тут видно, чого хоче персонаж. За здійснені бажання дають зірки, а за зірки — винагороди.', en: 'See what your Sim wants. Granted wishes bring stars, and stars buy rewards.' },
    button: 'wishes',
    done: () => pressed('wishes'),
  },
  {
    id: 'career',
    title: { uk: 'Робота', en: 'Work' },
    text: { uk: 'Тут графік, зарплата й те, що потрібно для підвищення. На роботу персонаж іде сам.', en: 'Your hours, pay and what a promotion takes. Sims leave for work on their own.' },
    button: 'career',
    done: () => pressed('career'),
  },
  {
    id: 'build',
    title: { uk: 'Будівництво', en: 'Build mode' },
    text: { uk: 'Молоток відкриває будівництво. Час при цьому стоїть.', en: 'The hammer opens build mode. Time stands still there.' },
    button: 'build',
    done: ({ mode }) => mode === 'build',
  },
  {
    id: 'place',
    title: { uk: 'Поставте щось', en: 'Place something' },
    text: {
      uk: 'Виберіть річ у каталозі й торкніться вільного місця. Не сподобалося — натисніть стрілку «Скасувати».',
      en: 'Pick an item from the catalog and tap a free spot. Changed your mind? Press the undo arrow.',
    },
    mode: 'build',
    done: ({ state }, start) => state.house !== start.state.house && state.money !== start.state.money,
  },
  {
    id: 'back',
    title: { uk: 'Назад до життя', en: 'Back to life' },
    text: { uk: 'Натисніть на будиночок, і життя піде далі.', en: 'Press the little house and life goes on.' },
    button: 'build',
    mode: 'build',
    done: ({ mode }) => mode === 'live',
  },
  {
    id: 'phone',
    title: { uk: 'Телефон', en: 'Phone' },
    text: { uk: 'Звідси пишуть друзям, кличуть гостей і виходять у кафе чи парк.', en: 'Write to friends, invite guests and go out to the café or the park.' },
    button: 'phone',
    done: ({ drawer }) => drawer === 'phone',
  },
  {
    id: 'end',
    title: { uk: 'Далі ви самі', en: 'Over to you' },
    text: {
      uk: 'Кнопка з мапою веде до міста: там інші дома й нові сім’ї. Ці підказки можна повторити в налаштуваннях.',
      en: 'The map button leads to the town, with more homes and new families. You can replay these tips in the settings.',
    },
    button: 'town',
    done: () => false,
  },
];

export const GUIDE_STEPS = STEPS.length;

/** The place in the scene the current step points at */
export function guidePin(step: number | null, mode: GameMode): GuideTarget | undefined {
  return step === null || mode !== 'live' ? undefined : STEPS[step]?.pin;
}

/** A rectangle on the screen around the first visible element with this mark */
function spot(mark: string | undefined): DOMRect | null {
  if (!mark) return null;
  const el = document.querySelector(`[data-guide="${mark}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width) return null;
  // Covered by a page or a menu: nothing to point at
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return top && (el.contains(top) || top.contains(el)) ? r : null;
}

/** First steps for a new player: one short tip at a time, each ends when the player has done it. */
export const FirstSteps: React.FC<Moment & { step: number; onDone?: () => void }> = ({ step, onDone, ...now }) => {
  const { lang } = useUiPrefs();
  const nowRef = useRef<Moment>(now);
  nowRef.current = now;
  const [praise, setPraise] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  const needsMode = current.mode ?? 'live';
  // The step of opening build mode is over as soon as one is there
  const astray = now.mode !== needsMode && current.id !== 'build' && current.id !== 'back';
  const mark = astray ? 'build' : current.button;

  useEffect(() => {
    const start = nowRef.current;
    const drag = { on: false, x: 0, y: 0 };
    let over = false;
    let timer = 0;
    const next = () => setUiPrefs({ guide: step + 1 });
    const finish = () => {
      if (over) return;
      over = true;
      setPraise(true);
      onDone?.();
      timer = window.setTimeout(next, 900);
    };
    if (current.skip?.(start)) {
      next();
      return;
    }
    const tick = window.setInterval(() => {
      if (!over && current.done(nowRef.current, start)) finish();
      const r = spot(over ? undefined : mark);
      setRect((old) => (old && r && Math.abs(old.x - r.x) + Math.abs(old.y - r.y) + Math.abs(old.width - r.width) < 1 ? old : r));
    }, 250);
    const down = (e: PointerEvent) => {
      drag.on = e.target instanceof HTMLCanvasElement;
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 60) finish();
    };
    if (current.id === LOOK_AROUND) {
      window.addEventListener('pointerdown', down, true);
      window.addEventListener('pointermove', move, true);
    }
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      setPraise(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, mark]);

  const uk = lang === 'uk';
  const close = () => setUiPrefs({ guide: null });
  return (
    <>
      {rect && (
        <div
          aria-hidden
          className="guide-ring fixed z-[25] pointer-events-none rounded-2xl"
          style={{ left: rect.left - 5, top: rect.top - 5, width: rect.width + 10, height: rect.height + 10 }}
        />
      )}
      <section
        key={step}
        aria-label={uk ? 'Перші кроки' : 'First steps'}
        aria-live="polite"
        className="hud-panel hud-pop fixed z-20 left-[76px] right-2 top-[136px] sm:left-[84px] sm:right-auto sm:top-[84px] sm:w-[330px] rounded-[18px] p-3"
      >
        <div className="flex items-center gap-2">
          <h2 className="flex-1 min-w-0 text-[15px] font-extrabold text-white">{current.title[lang]}</h2>
          <span className="text-[12px] text-slate-400 font-mono-num">
            {step + 1}/{STEPS.length}
          </span>
          {!last && (
            <button
              type="button"
              onClick={close}
              aria-label={uk ? 'Закрити підказки' : 'Close the tips'}
              title={uk ? 'Закрити підказки' : 'Close the tips'}
              className="hud-press -my-1.5 -mr-1.5 w-10 h-10 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="mt-1 text-[13px] leading-snug text-slate-200">
          {astray
            ? needsMode === 'live'
              ? uk
                ? 'Спершу поверніться до життя: натисніть на будиночок.'
                : 'First go back to life: press the little house.'
              : uk
                ? 'Спершу відкрийте будівництво: натисніть на молоток.'
                : 'First open build mode: press the hammer.'
            : current.text[lang]}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex-1 h-1.5 rounded-full bg-white/12 overflow-hidden" aria-hidden>
            <div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{ width: `${((step + (praise || last ? 1 : 0)) / STEPS.length) * 100}%` }} />
          </div>
          {praise ? (
            <span className="h-10 px-3 rounded-xl bg-emerald-500 text-slate-950 text-[13px] font-extrabold flex items-center gap-1.5">
              <Check className="w-4 h-4" strokeWidth={3} />
              {uk ? 'Чудово' : 'Well done'}
            </span>
          ) : last ? (
            <button type="button" onClick={close} className="hud-press h-10 px-4 rounded-xl bg-emerald-500 text-slate-950 text-[13px] font-extrabold cursor-pointer">
              {uk ? 'Грати' : 'Play'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setUiPrefs({ guide: step + 1 })}
              className="hud-press h-10 px-3 rounded-xl bg-white/10 text-slate-100 text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {uk ? 'Пропустити' : 'Skip'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>
    </>
  );
};
