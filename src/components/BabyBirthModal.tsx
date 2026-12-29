import React, { useEffect, useMemo, useState } from 'react';
import { Baby, Dices, Sparkles } from 'lucide-react';
import {
  extractFamilySurname,
  generateBabyAppearance,
  pickRandomBabyName,
} from '../engine/lifecycle';
import type { NewBaby } from '../engine/babies';
import { SimCharacter } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';
import { useUiPrefs } from '../ui/uiPrefs';

const TEXT = {
  uk: {
    title: 'У родині народився малюк!',
    twins: 'У родині народилася двійня!',
    of: (n: number, all: number) => `Малюк ${n} з ${all}`,
    next: 'Далі: другий малюк',
    meetBoth: 'Зустріти малюків',
    parents: 'Батьки',
    stage: 'Новонароджений · етап 1 з 8',
    inherited: 'Тон шкіри, колір очей, волосся та риси обличчя успадковано від батьків.',
    gender: 'Стать дитини',
    girl: 'Дівчинка',
    boy: 'Хлопчик',
    name: (surname: string) => `Ім’я малюка (прізвище «${surname}» додається автоматично)`,
    namePlaceholder: 'Введіть ім’я',
    randomName: 'Випадкове ім’я',
    meet: 'Зустріти малюка',
    later: 'Пізніше',
  },
  en: {
    title: 'A baby was born!',
    twins: 'Twins were born!',
    of: (n: number, all: number) => `Baby ${n} of ${all}`,
    next: 'Next: the second baby',
    meetBoth: 'Meet the babies',
    parents: 'Parents',
    stage: 'Newborn · stage 1 of 8',
    inherited: 'Skin tone, eye and hair colour and facial features are inherited from the parents.',
    gender: 'Baby’s gender',
    girl: 'Girl',
    boy: 'Boy',
    name: (surname: string) => `Baby’s first name (the surname “${surname}” is added automatically)`,
    namePlaceholder: 'Enter a name',
    randomName: 'Random name',
    meet: 'Meet the baby',
    later: 'Later',
  },
};

interface Props {
  mother: SimCharacter;
  partner?: SimCharacter;
  onConfirmBirth: (motherId: string, babies: NewBaby[]) => void;
  /** Present when the birth is not due yet (opened early from the HUD): lets the player back out. */
  onCancel?: () => void;
}

/**
 * Celebratory birth & naming modal shown when a Sim's pregnancy reaches full term.
 * Previews the newborn's inherited genetics in 3D and lets the player choose gender and name.
 */
export const BabyBirthModal: React.FC<Props> = ({ mother, partner, onConfirmBirth, onCancel }) => {
  const L = TEXT[useUiPrefs().lang];
  const count = mother.pregnancy?.babies ?? 1;
  const [named, setNamed] = useState<NewBaby[]>([]);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000) + 1);
  const [gender, setGender] = useState<'male' | 'female'>(() => (seed % 2 === 0 ? 'female' : 'male'));
  const [firstName, setFirstName] = useState(() => pickRandomBabyName(seed % 2 === 0 ? 'female' : 'male'));

  // One fallback name per gender, so the preview and the saved name are the same
  const fallbackName = useMemo(() => pickRandomBabyName(gender), [gender]);

  useEffect(() => {
    if (!onCancel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  const surname = useMemo(() => extractFamilySurname(mother, partner), [mother, partner]);
  const previewAppearance = useMemo(
    () => generateBabyAppearance(mother, partner, gender, seed),
    [mother, partner, gender, seed]
  );

  const handleGenderChange = (nextGender: 'male' | 'female') => {
    if (nextGender === gender) return;
    setGender(nextGender);
    setFirstName(pickRandomBabyName(nextGender));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const babies = [...named, { firstName: firstName.trim() || fallbackName, gender, seed }];
    if (babies.length >= count) return onConfirmBirth(mother.id, babies);
    // On to the brother or sister
    const next = Math.floor(Math.random() * 100000) + 1;
    const nextGender = next % 2 === 0 ? 'female' : 'male';
    setNamed(babies);
    setSeed(next);
    setGender(nextGender);
    setFirstName(pickRandomBabyName(nextGender, babies[0].firstName));
  };

  const fullPreviewName = firstName.trim()
    ? firstName.trim().includes(' ')
      ? firstName.trim()
      : `${firstName.trim()} ${surname}`
    : `${fallbackName} ${surname}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="baby-birth-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl bg-[#101c1b] border border-white/14 shadow-2xl text-slate-100 overflow-hidden"
      >
        <div className="px-6 pt-6 pb-4 border-b border-white/10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-pink-500/18 text-pink-300 flex items-center justify-center shrink-0">
            <Baby className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 id="baby-birth-title" className="text-lg font-extrabold text-white leading-tight">
              {count > 1 ? L.twins : L.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              {L.parents}: {mother.name.split(' ')[0]}
              {partner ? ` · ${partner.name.split(' ')[0]}` : ''}
            </p>
          </div>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Inherited genetics portrait preview */}
          <div className="flex items-center gap-4">
            <div className="shrink-0">
              <SimPortrait appearance={previewAppearance} name={fullPreviewName} size={88} active />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="text-base font-extrabold text-white truncate">{fullPreviewName}</div>
              <div className="text-xs text-pink-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{count > 1 ? L.of(named.length + 1, count) : L.stage}</span>
              </div>
              <div className="text-[11px] text-slate-400 leading-snug">
                {L.inherited}
              </div>
            </div>
          </div>

          {/* Gender selector */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-300">{L.gender}</span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/6">
              <button
                type="button"
                onClick={() => handleGenderChange('female')}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  gender === 'female'
                    ? 'bg-pink-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                {L.girl}
              </button>
              <button
                type="button"
                onClick={() => handleGenderChange('male')}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  gender === 'male'
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                {L.boy}
              </button>
            </div>
          </div>

          {/* Baby name input */}
          <div className="space-y-1.5">
            <label htmlFor="baby-name-input" className="text-xs font-semibold text-slate-300 block">
              {L.name(surname)}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="baby-name-input"
                type="text"
                maxLength={28}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={L.namePlaceholder}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/8 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={() => setFirstName(pickRandomBabyName(gender, firstName))}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer"
                title={L.randomName}
                aria-label={L.randomName}
              >
                <Dices className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors"
          >
            {named.length + 1 < count ? L.next : count > 1 ? L.meetBoth : L.meet}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[44px] rounded-2xl bg-white/6 hover:bg-white/12 text-slate-200 font-semibold text-sm cursor-pointer transition-colors"
            >
              {L.later}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
