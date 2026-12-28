import React, { useEffect, useRef, useState } from 'react';
import { TRAIT_GROUPS, TRAIT_IDS, TraitGroup, TRAITS } from '../data/traits';
import { toggleTrait } from '../engine/character';
import { Dices, Plus, Trash2, X } from 'lucide-react';
import { ASPIRATIONS } from '../data/catalog';
import { createNewSim, randomLook } from '../engine/newSim';
import { dressed } from '../engine/wardrobe';
import { FamilyStage } from '../three/familyStage';
import { FamilyRoleId, OutfitSlot, SimCharacter, TraitId } from '../types/game';
import { BodyTab, ClothesTab, FaceTab, HairTab } from '../ui/cas/LookTabs';

interface CasDrawerProps {
  sims: SimCharacter[];
  selectedSimId: string;
  onSelectSim: (id: string) => void;
  onUpdateSim: (updated: SimCharacter) => void;
  onAddSim: (newSim: SimCharacter, familyRole?: FamilyRoleId) => void;
  onRemoveSim: (id: string) => void;
  onClose?: () => void;
  /** Today, for the memory of joining */
  day?: number;
  /** What the player works on, for a stage outside the panel; without it the panel shows the person itself */
  onView?: (view: CasView) => void;
  /** Where the panel sits; without it, beside the house */
  frame?: string;
}

export interface CasView {
  focus: 'face' | 'body';
  slot: OutfitSlot | 'day';
}

const TABS = [
  { id: 'body', label: 'Тіло' },
  { id: 'face', label: 'Обличчя' },
  { id: 'hair', label: 'Волосся' },
  { id: 'clothes', label: 'Одяг' },
  { id: 'identity', label: 'Характер' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** The person turning on a small stage inside the panel */
const Preview: React.FC<{ sim: SimCharacter; view: CasView }> = ({ sim, view }) => {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<FamilyStage | null>(null);
  useEffect(() => {
    const st = new FamilyStage(host.current!, () => {});
    stage.current = st;
    return () => {
      stage.current = null;
      st.dispose();
    };
  }, []);
  useEffect(() => {
    stage.current?.setPeople([{ ...sim, appearance: dressed(sim.appearance, view.slot) }], sim.id);
    stage.current?.setFocus(view.focus);
  }, [sim, view]);
  return <div ref={host} className="absolute inset-0" />;
};

export const CasDrawer: React.FC<CasDrawerProps> = ({
  sims,
  selectedSimId,
  onSelectSim,
  onUpdateSim,
  onAddSim,
  onRemoveSim,
  onClose,
  day,
  onView,
  frame = 'side-page fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))]',
}) => {
  const household = sims.filter((s) => !s.isVisitor);
  const activeSim = household.find((s) => s.id === selectedSimId) ?? household[0];
  const [tab, setTab] = useState<Tab>('body');
  const [slot, setSlot] = useState<OutfitSlot | 'day'>('day');
  const focus = tab === 'face' || tab === 'hair' ? 'face' : 'body';
  const shownSlot = tab === 'clothes' ? slot : 'day';
  const view = React.useMemo<CasView>(() => ({ focus, slot: shownSlot }), [focus, shownSlot]);
  useEffect(() => onView?.(view), [onView, view]);
  const [newMemberRole, setNewMemberRole] = useState<FamilyRoleId>('none');

  const updateAppearance = (patch: Partial<SimCharacter['appearance']>) => {
    if (!activeSim) return;
    onUpdateSim({
      ...activeSim,
      appearance: { ...activeSim.appearance, ...patch },
    });
  };

  const pickTrait = (trait: TraitId) => onUpdateSim({ ...activeSim, traits: toggleTrait(activeSim.traits, trait) });

  const handleCreateSim = () => {
    if (household.length >= 6) return;
    const newSim = createNewSim(household, newMemberRole, activeSim, day);
    onAddSim(newSim, newMemberRole);
  };

  if (!activeSim) {
    return (
      <aside className={`${frame} flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto`}>
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
          <h2 className="text-base font-bold tracking-tight">Нове покоління</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
            aria-label="Закрити редактор"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            У родинному домі наразі немає мешканців. Оселіть нового персонажа, щоб продовжити історію будинку.
          </p>
          <button
            type="button"
            onClick={handleCreateSim}
            className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Оселити нового мешканця
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className={`${frame} flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Редактор персонажів</h2>
          <p className="text-[11px] text-slate-400 truncate">
            Сім’я ({household.length}/6) · Зміни видно одразу
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateSim({ ...activeSim, appearance: randomLook(activeSim.appearance) })}
          className="ml-auto min-h-[40px] px-3 flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-[12px] font-semibold text-slate-200 cursor-pointer shrink-0"
        >
          <Dices className="w-[18px] h-[18px]" />
          Навмання
        </button>
        {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
          aria-label="Закрити редактор"
        >
          <X className="w-4 h-4" />
        </button>
        )}
      </div>

      {/* Household Switcher + Family Add */}
      <div className="px-4 py-2.5 border-b border-white/10 space-y-2">
          <div className="flex items-center gap-2 overflow-x-auto thin-scroll">
            {household.map((sim) => {
              const active = sim.id === activeSim.id;
              return (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => onSelectSim(sim.id)}
                  className={`flex items-center gap-2 min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: sim.appearance.topColor }}
                  />
                  {sim.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
          {household.length < 6 && (
            <div className="flex items-center gap-1.5">
              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as FamilyRoleId)}
                className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-white/6 border border-white/12 text-xs text-slate-200 focus:outline-none focus:border-emerald-400"
                aria-label="Роль нового члена родини"
              >
                <option value="none" className="bg-[#101b1a]">Сусід / Друг</option>
                <option value="partner" className="bg-[#101b1a]">Партнер / Пара</option>
                <option value="spouse" className="bg-[#101b1a]">Подружжя</option>
                <option value="child" className="bg-[#101b1a]">Дитина</option>
                <option value="sibling" className="bg-[#101b1a]">Брат / Сестра</option>
              </select>
              <button
                type="button"
                onClick={handleCreateSim}
                className="flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Додати
              </button>
            </div>
          )}
        </div>

        {!onView && (
          <div className="relative h-[210px] max-h-[30%] shrink-0 bg-gradient-to-b from-[#5b8f8a] to-[#cfe3c4]">
            <Preview sim={activeSim} view={view} />
          </div>
        )}

        <div role="tablist" aria-label="Що змінити" className="px-3 pt-2.5 flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-0 min-h-[42px] px-0.5 rounded-xl text-[12px] font-semibold cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div key={`${tab}-${activeSim.id}`} className="flex-1 overflow-y-auto thin-scroll p-4 space-y-5">
          {tab === 'body' && (
            <BodyTab
              look={activeSim.appearance}
              change={updateAppearance}
              onAge={(ageGroup) =>
                onUpdateSim({
                  ...activeSim,
                  ageDays: 0,
                  birthdayWarnedStage: undefined,
                  isRetired: ageGroup === 'elder' ? activeSim.isRetired : false,
                  appearance: { ...activeSim.appearance, ageGroup },
                })
              }
            />
          )}
          {tab === 'face' && <FaceTab look={activeSim.appearance} change={updateAppearance} />}
          {tab === 'hair' && <HairTab look={activeSim.appearance} change={updateAppearance} />}
          {tab === 'clothes' && (
            <ClothesTab
              look={activeSim.appearance}
              change={updateAppearance}
              slot={slot}
              onSlot={setSlot}
              replace={(appearance) => onUpdateSim({ ...activeSim, appearance })}
            />
          )}

          {tab === 'identity' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Ім’я персонажа
                </label>
                <input
                  type="text"
                  value={activeSim.name}
                  onChange={(e) => onUpdateSim({ ...activeSim, name: e.target.value })}
                  maxLength={32}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/5 border border-white/12 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Життєва мета
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ASPIRATIONS.map((asp) => (
                    <button
                      key={asp}
                      type="button"
                      onClick={() => onUpdateSim({ ...activeSim, aspiration: asp })}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                        activeSim.aspiration === asp
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {asp}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">Риси характеру</span>
                  <span className="text-xs text-slate-400 font-mono-num">
                    {activeSim.traits.length} / 3
                  </span>
                </div>
                <div className="space-y-4">
                  {(Object.keys(TRAIT_GROUPS) as TraitGroup[]).map((group) => (
                    <div key={group}>
                      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{TRAIT_GROUPS[group]}</div>
                      <div className="grid grid-cols-2 gap-2">
                        {TRAIT_IDS.filter((t) => TRAITS[t].group === group).map((tid) => {
                          const meta = TRAITS[tid];
                          const selected = activeSim.traits.includes(tid);
                          const full = !selected && toggleTrait(activeSim.traits, tid) === activeSim.traits;
                          return (
                            <button
                              key={tid}
                              type="button"
                              aria-pressed={selected}
                              disabled={full}
                              onClick={() => pickTrait(tid)}
                              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-default ${
                                selected ? 'bg-emerald-600/20 border-emerald-400/70' : 'bg-white/4 border-white/10 hover:bg-white/8'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white leading-tight">
                                <span aria-hidden>{meta.icon}</span>
                                {meta.label}
                              </span>
                              <span className="block mt-1 text-[11px] leading-snug text-slate-400">{meta.description}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {household.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSim(activeSim.id)}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Прибрати з родини
                </button>
              )}
            </>
          )}
        </div>
    </aside>
  );
};
