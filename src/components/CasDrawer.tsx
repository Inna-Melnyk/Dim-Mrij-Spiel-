import React, { useState } from 'react';
import { Plus, Trash2, UserCheck, X } from 'lucide-react';
import {
  AGE_GROUP_OPTIONS,
  ASPIRATIONS,
  BODY_BUILD_OPTIONS,
  EYE_COLORS,
  EYEBROW_STYLES,
  FACE_SHAPE_OPTIONS,
  FACIAL_HAIR_STYLES,
  GENDER_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  LIP_COLORS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SKIN_TONES,
  TRAIT_META,
} from '../data/catalog';
import { createEmptySkills } from '../data/content';
import { AccessoryId, FamilyRoleId, SimCharacter, TraitId } from '../types/game';

interface CasDrawerProps {
  sims: SimCharacter[];
  selectedSimId: string;
  onSelectSim: (id: string) => void;
  onUpdateSim: (updated: SimCharacter) => void;
  onAddSim: (newSim: SimCharacter, familyRole?: FamilyRoleId) => void;
  onRemoveSim: (id: string) => void;
  onClose: () => void;
}

const ACCESSORIES: { id: AccessoryId; label: string }[] = [
  { id: 'none', label: 'Без аксесуарів' },
  { id: 'glasses', label: 'Окуляри' },
  { id: 'hat', label: 'Капелюх' },
];

export const CasDrawer: React.FC<CasDrawerProps> = ({
  sims,
  selectedSimId,
  onSelectSim,
  onUpdateSim,
  onAddSim,
  onRemoveSim,
  onClose,
}) => {
  const household = sims.filter((s) => !s.isVisitor);
  const activeSim = household.find((s) => s.id === selectedSimId) ?? household[0];
  const [tab, setTab] = useState<'identity' | 'look' | 'outfit'>('look');
  const [newMemberRole, setNewMemberRole] = useState<FamilyRoleId>('none');

  const updateAppearance = (patch: Partial<SimCharacter['appearance']>) => {
    if (!activeSim) return;
    onUpdateSim({
      ...activeSim,
      appearance: { ...activeSim.appearance, ...patch },
    });
  };

  const toggleTrait = (trait: TraitId) => {
    if (!activeSim) return;
    const has = activeSim.traits.includes(trait);
    if (has) {
      if (activeSim.traits.length <= 1) return;
      onUpdateSim({ ...activeSim, traits: activeSim.traits.filter((t) => t !== trait) });
    } else if (activeSim.traits.length < 3) {
      onUpdateSim({ ...activeSim, traits: [...activeSim.traits, trait] });
    }
  };

  const handleCreateSim = () => {
    if (household.length >= 6) return;
    const names = [
      'Марія Шевченко',
      'Андрій Лисенко',
      'Дарина Поліщук',
      'Іван Мороз',
      'Софія Мельник',
      'Тарас Савченко',
    ];
    const used = new Set(household.map((s) => s.name));
    const pickedName = names.find((n) => !used.has(n)) ?? `Мешканець ${household.length + 1}`;
    const isChild = newMemberRole === 'child';
    const newSim: SimCharacter = {
      id: `sim_${Date.now()}`,
      name: pickedName,
      aspiration: ASPIRATIONS[household.length % ASPIRATIONS.length],
      traits: ['friendly', 'creative'],
      appearance: {
        gender: household.length % 2 === 0 ? 'female' : 'male',
        ageGroup: isChild ? 'child' : 'young_adult',
        bodyBuild: 'average',
        faceShape: 'oval',
        eyeColor: EYE_COLORS[household.length % EYE_COLORS.length],
        eyebrowStyle: 'natural',
        lipColor: LIP_COLORS[household.length % LIP_COLORS.length],
        facialHair: 'none',
        skinTone: SKIN_TONES[household.length % SKIN_TONES.length],
        hairStyle: HAIR_STYLES[(household.length + 2) % HAIR_STYLES.length].id,
        hairColor: HAIR_COLORS[(household.length + 3) % HAIR_COLORS.length],
        topColor: OUTFIT_COLORS[(household.length + 4) % OUTFIT_COLORS.length],
        bottomColor: '#1e293b',
        shoeColor: '#f8fafc',
        outfitStyle: isChild ? 'sporty' : 'casual',
        accessory: 'none',
      },
      needs: { energy: 85, hunger: 82, bladder: 88, fun: 80, social: 80, hygiene: 90, comfort: 85 },
      skills: createEmptySkills(),
      x: 4.5 + (household.length % 2) * 1.4,
      z: 5.5 + (household.length % 3) * 0.6,
      rotationY: 0,
      targetX: 4.5,
      targetZ: 5.5,
      currentAction: null,
      careerId: 'designer',
      careerLevel: 1,
      careerTitle: isChild ? 'Молодший школяр' : 'Асистент-декоратор',
      careerPerformance: 20,
      moodlets: [],
      memories: [{ id: `mem_join_${Date.now()}`, day: 1, text: 'Приєднався(лась) до сім’ї', emotion: 'happy' }],
      ageDays: 0,
      bornOnDay: 1,
    };
    onAddSim(newSim, newMemberRole);
  };

  if (!activeSim) {
    return (
      <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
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
    <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Редактор персонажів</h2>
          <p className="text-[11px] text-slate-400 truncate">
            Сім’я ({household.length}/6) · Зміни миттєво видно у 3D
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
          aria-label="Закрити редактор"
        >
          <X className="w-4 h-4" />
        </button>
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

        {/* Section Tabs */}
        <div className="px-4 pt-2.5 flex gap-1.5">
          {[
            { id: 'look', label: 'Зовнішність' },
            { id: 'outfit', label: 'Одяг і стиль' },
            { id: 'identity', label: 'Характер' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 min-h-[36px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-slate-900'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-4">
          {tab === 'look' && (
            <>
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Стать</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {GENDER_OPTIONS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => updateAppearance({ gender: g.id })}
                      className={`min-h-[36px] px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        (activeSim.appearance.gender ?? 'female') === g.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Вікова стадія</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {AGE_GROUP_OPTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        onUpdateSim({
                          ...activeSim,
                          ageDays: 0,
                          birthdayWarnedStage: undefined,
                          isRetired: a.id === 'elder' ? activeSim.isRetired : false,
                          appearance: { ...activeSim.appearance, ageGroup: a.id },
                        })
                      }
                      className={`min-h-[36px] px-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                        (activeSim.appearance.ageGroup ?? 'young_adult') === a.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                      title={a.label}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Статура</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {BODY_BUILD_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => updateAppearance({ bodyBuild: b.id })}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        (activeSim.appearance.bodyBuild ?? 'average') === b.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Форма обличчя</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {FACE_SHAPE_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateAppearance({ faceShape: f.id })}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        (activeSim.appearance.faceShape ?? 'oval') === f.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Відтінок шкіри</p>
                <div className="grid grid-cols-8 gap-2">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => updateAppearance({ skinTone: tone })}
                      className={`h-8 rounded-lg border-2 transition-transform cursor-pointer ${
                        activeSim.appearance.skinTone === tone
                          ? 'border-emerald-400 scale-105'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: tone }}
                      aria-label={`Колір шкіри ${tone}`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">Колір очей</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {EYE_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => updateAppearance({ eyeColor: col })}
                        className={`h-7 rounded-full border-2 cursor-pointer ${
                          (activeSim.appearance.eyeColor ?? '#3b82f6') === col
                            ? 'border-emerald-400 scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: col }}
                        aria-label={`Колір очей ${col}`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">Відтінок губ</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {LIP_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => updateAppearance({ lipColor: col })}
                        className={`h-7 rounded-full border-2 cursor-pointer ${
                          (activeSim.appearance.lipColor ?? '#c0716b') === col
                            ? 'border-emerald-400 scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: col }}
                        aria-label={`Колір губ ${col}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">Брови</p>
                  <div className="grid grid-cols-3 gap-1">
                    {EYEBROW_STYLES.map((eb) => (
                      <button
                        key={eb.id}
                        type="button"
                        onClick={() => updateAppearance({ eyebrowStyle: eb.id })}
                        className={`min-h-[36px] px-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          (activeSim.appearance.eyebrowStyle ?? 'natural') === eb.id
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {eb.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">Борода / щетина</p>
                  <div className="grid grid-cols-3 gap-1">
                    {FACIAL_HAIR_STYLES.map((fh) => (
                      <button
                        key={fh.id}
                        type="button"
                        onClick={() => updateAppearance({ facialHair: fh.id })}
                        className={`min-h-[36px] px-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          (activeSim.appearance.facialHair ?? 'none') === fh.id
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {fh.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Зачіска</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => updateAppearance({ hairStyle: hs.id })}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        activeSim.appearance.hairStyle === hs.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Колір волосся</p>
                <div className="grid grid-cols-5 gap-2">
                  {HAIR_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAppearance({ hairColor: col })}
                      className={`h-8 rounded-lg border-2 transition-transform cursor-pointer ${
                        activeSim.appearance.hairColor === col
                          ? 'border-emerald-400 scale-105'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`Колір волосся ${col}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Аксесуари</p>
                <div className="grid grid-cols-3 gap-2">
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => updateAppearance({ accessory: acc.id })}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        activeSim.appearance.accessory === acc.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'outfit' && (
            <>
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2.5">Стиль гардеробу</p>
                <div className="grid grid-cols-2 gap-2">
                  {OUTFIT_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => updateAppearance({ outfitStyle: st.id })}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        activeSim.appearance.outfitStyle === st.id
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2.5">Колір верху</p>
                <div className="grid grid-cols-6 gap-2">
                  {OUTFIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAppearance({ topColor: col })}
                      className={`h-9 rounded-lg border-2 cursor-pointer ${
                        activeSim.appearance.topColor === col
                          ? 'border-emerald-400 scale-105'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`Колір верху ${col}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2.5">Колір низу</p>
                <div className="grid grid-cols-6 gap-2">
                  {OUTFIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAppearance({ bottomColor: col })}
                      className={`h-9 rounded-lg border-2 cursor-pointer ${
                        activeSim.appearance.bottomColor === col
                          ? 'border-emerald-400 scale-105'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`Колір низу ${col}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2.5">Колір взуття</p>
                <div className="grid grid-cols-6 gap-2">
                  {OUTFIT_COLORS.slice(0, 6).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAppearance({ shoeColor: col })}
                      className={`h-9 rounded-lg border-2 cursor-pointer ${
                        activeSim.appearance.shoeColor === col
                          ? 'border-emerald-400 scale-105'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`Колір взуття ${col}`}
                    />
                  ))}
                </div>
              </div>
            </>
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
                  maxLength={28}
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
                <div className="space-y-2">
                  {(Object.keys(TRAIT_META) as TraitId[]).map((tid) => {
                    const meta = TRAIT_META[tid];
                    const selected = activeSim.traits.includes(tid);
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => toggleTrait(tid)}
                        className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-emerald-600/20 border-emerald-400/70'
                            : 'bg-white/4 border-white/10 hover:bg-white/8'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-white">{meta.label}</span>
                          {selected && <UserCheck className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{meta.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {household.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSim(activeSim.id)}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Виселити персонажа з родини
                </button>
              )}
            </>
          )}
        </div>
    </aside>
  );
};
