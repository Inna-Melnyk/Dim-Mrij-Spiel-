import React, { useState } from 'react';
import { Award, Briefcase, CheckCircle2, Clock, Heart, Sparkles, X } from 'lucide-react';
import { CAREERS, EMOTION_META, SKILL_META, TRAIT_META } from '../data/catalog';
import { ACHIEVEMENTS } from '../data/content';
import {
  getAchievementMetricValue,
  getCareerDef,
  getCareerLevelDef,
} from '../engine/gameLogic';
import { AchievementDef, CareerId, GameState, SimCharacter, SkillKey } from '../types/game';

interface ProgressionDrawerProps {
  state: GameState;
  activeSim: SimCharacter;
  onApplyCareer: (simId: string, careerId: CareerId) => void;
  onGoToWork: (simId: string) => void;
  onClose: () => void;
}

const CATEGORIES: Array<'Усі' | AchievementDef['category']> = [
  'Усі',
  'Будівництво',
  'Навички',
  'Життя',
  'Соціум',
  'Сценарії',
];

export const ProgressionDrawer: React.FC<ProgressionDrawerProps> = ({
  state,
  activeSim,
  onApplyCareer,
  onGoToWork,
  onClose,
}) => {
  const [tab, setTab] = useState<'career' | 'skills' | 'achievements'>('career');
  const [catFilter, setCatFilter] = useState<'Усі' | AchievementDef['category']>('Усі');

  const unlockedCount = state.unlockedAchievementIds.length;
  const filteredAch =
    catFilter === 'Усі' ? ACHIEVEMENTS : ACHIEVEMENTS.filter((a) => a.category === catFilter);

  const activeCareer = getCareerDef(activeSim.careerId);
  const activeTier = getCareerLevelDef(activeSim.careerId, activeSim.careerLevel);
  const nextTier =
    activeSim.careerLevel < activeCareer.levels.length
      ? activeCareer.levels[activeSim.careerLevel]
      : null;
  const perf = activeSim.careerPerformance ?? 25;
  const primarySkillMeta = SKILL_META[activeCareer.primarySkill];
  const primarySkillLevel = activeSim.skills[activeCareer.primarySkill]?.level ?? 1;
  const isWorkingNow = activeSim.currentAction?.hobbyKind === 'work_shift';

  return (
    <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Кар’єра та навички</h2>
          <p className="text-[11px] text-slate-400 truncate">
            {activeSim.name} · {activeTier.title} · {unlockedCount}/{ACHIEVEMENTS.length}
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

      {/* Main 3 tabs */}
      <div className="px-4 pt-2.5 flex gap-1.5">
        <button
          type="button"
          onClick={() => setTab('career')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'career'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Кар’єра
        </button>
        <button
          type="button"
          onClick={() => setTab('skills')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'skills'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Навички
        </button>
        <button
          type="button"
          onClick={() => setTab('achievements')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'achievements'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Успіхи
        </button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-4">
          {tab === 'career' && (
            <div className="space-y-5">
              {/* Active Job Dashboard */}
              <div className="p-5 rounded-2xl bg-emerald-950/45 border border-emerald-400/35 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-300">
                      {activeCareer.name} · Рівень {activeSim.careerLevel} / {activeCareer.levels.length}
                    </div>
                    <h3 className="mt-0.5 text-lg font-extrabold text-white">{activeTier.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                      <span className="font-mono-num font-bold text-amber-300">
                        §{activeTier.salary} / зміна
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        Графік: {String(activeCareer.shiftStart).padStart(2, '0')}:00–{String(activeCareer.shiftEnd).padStart(2, '0')}:00
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isWorkingNow || activeSim.appearance.ageGroup === 'child'}
                    onClick={() => onGoToWork(activeSim.id)}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                      isWorkingNow || activeSim.appearance.ageGroup === 'child'
                        ? 'bg-white/8 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    <Briefcase className="w-4 h-4" />
                    {activeSim.appearance.ageGroup === 'child'
                      ? 'Дитина ще вчиться'
                      : isWorkingNow
                      ? 'На роботі...'
                      : 'Піти на роботу'}
                  </button>
                </div>

                {/* Performance Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Продуктивність до підвищення</span>
                    <span className="font-mono-num font-bold text-emerald-300">{perf}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                      style={{ width: `${perf}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                    <span>
                      Профільна навичка:{' '}
                      <span className="text-white font-semibold">
                        {primarySkillMeta.label} (р.{primarySkillLevel})
                      </span>
                    </span>
                    {nextTier ? (
                      <span
                        className={
                          primarySkillLevel >= nextTier.reqSkillLevel
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }
                      >
                        Наступна посада: {nextTier.title} (потрібен р.{nextTier.reqSkillLevel})
                      </span>
                    ) : (
                      <span className="text-amber-300 font-semibold">Вершина кар’єри досягнута!</span>
                    )}
                  </div>
                </div>
              </div>

              {/* All 9 Careers Selection */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Доступні професії ({CAREERS.length})
                </h4>
                <div className="grid grid-cols-1 gap-2.5">
                  {CAREERS.map((career) => {
                    const isCurrent = career.id === activeCareer.id;
                    const skillMeta = SKILL_META[career.primarySkill];
                    const startSalary = career.levels[0].salary;
                    const topSalary = career.levels[career.levels.length - 1].salary;
                    return (
                      <div
                        key={career.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                          isCurrent
                            ? 'bg-emerald-950/40 border-emerald-400/50'
                            : 'bg-white/[0.03] border-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-sm font-bold text-white">{career.name}</h5>
                            <span className="text-[11px] font-mono-num text-amber-300">
                              §{startSalary}–§{topSalary}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                            {career.description}
                          </p>
                          <div className="mt-1.5 text-[11px] text-slate-400">
                            Навичка:{' '}
                            <span style={{ color: skillMeta.color }} className="font-semibold">
                              {skillMeta.label}
                            </span>{' '}
                            · {String(career.shiftStart).padStart(2, '0')}:00–{String(career.shiftEnd).padStart(2, '0')}:00
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => onApplyCareer(activeSim.id, career.id)}
                          className={`w-full min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                            isCurrent
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : 'bg-white/8 hover:bg-emerald-600 text-white cursor-pointer'
                          }`}
                        >
                          {isCurrent ? 'Поточна робота' : 'Влаштуватися'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="space-y-5">
              <div className="text-xs text-slate-400 pb-2 border-b border-white/10">
                Риси характеру:{' '}
                <span className="text-slate-200 font-medium">
                  {activeSim.traits.map((t) => TRAIT_META[t].label).join(' · ')}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {(Object.keys(SKILL_META) as SkillKey[]).map((key) => {
                  const meta = SKILL_META[key];
                  const prog = activeSim.skills[key] ?? { level: 1, xp: 0 };
                  const boosted = activeSim.traits.some((t) => TRAIT_META[t].boostedSkill === key);
                  return (
                    <div
                      key={key}
                      className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-bold text-white">{meta.label}</h3>
                          <span className="text-xs font-mono-num font-semibold text-emerald-300">
                            Рівень {prog.level} / 10
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          {meta.description}
                        </p>
                      </div>

                      <div className="mt-3">
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${prog.level >= 10 ? 100 : Math.floor(prog.xp)}%`,
                              backgroundColor: meta.color,
                            }}
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {prog.level >= 10 ? 'Максимальний рівень' : `Досвід ${Math.floor(prog.xp)}/100`}
                          </span>
                          {boosted && <span className="text-emerald-300">Бонус риси +35%</span>}
                        </div>
                        <div className="mt-2 pt-2 border-t border-white/8 text-[11px] text-slate-400 space-y-0.5">
                          <div className={prog.level >= 5 ? 'text-emerald-300' : ''}>
                            Рів. 5: {meta.perkAt5}
                          </div>
                          <div className={prog.level >= 10 ? 'text-amber-300' : ''}>
                            Рів. 10: {meta.perkAt10}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sim Memories Timeline */}
              {(activeSim.memories?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    Спогади персонажа
                  </h4>
                  <div className="space-y-1.5">
                    {(activeSim.memories ?? []).slice(0, 8).map((mem) => {
                      const eMeta = EMOTION_META[mem.emotion];
                      return (
                        <div
                          key={mem.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/8 text-xs"
                        >
                          <span className="text-slate-200">{mem.text}</span>
                          <span
                            className="text-[11px] font-semibold shrink-0"
                            style={{ color: eMeta.color }}
                          >
                            День {mem.day} · {eMeta.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 thin-scroll">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatFilter(c)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      catFilter === c
                        ? 'bg-white text-slate-900'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {filteredAch.map((ach) => {
                  const unlocked = state.unlockedAchievementIds.includes(ach.id);
                  const current = Math.min(
                    ach.target,
                    getAchievementMetricValue(state, ach.metric)
                  );
                  const pct = Math.round((current / ach.target) * 100);

                  return (
                    <div
                      key={ach.id}
                      className={`p-4 rounded-xl border transition-colors ${
                        unlocked
                          ? 'bg-emerald-950/45 border-emerald-500/40'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-slate-400">
                            {ach.category} · Нагорода §{ach.rewardMoney}
                          </div>
                          <h3 className="mt-0.5 text-sm font-bold text-white">{ach.title}</h3>
                        </div>
                        {unlocked && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                        {ach.description}
                      </p>
                      <div className="mt-3 flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              unlocked ? 'bg-emerald-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-300">
                          {current}/{ach.target}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
      </div>
    </aside>
  );
};
