import { formatDays } from '../engine/weekdays';
import { pad2, PERF, promotionCheck } from '../engine/career';
import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Briefcase, CheckCircle2, Clock, FlaskConical, GraduationCap, Heart, Sparkles, Users, X } from 'lucide-react';
import { CAREERS, EMOTION_META, SKILL_META, TRAIT_META } from '../data/catalog';
import { ACHIEVEMENTS } from '../data/content';
import { FamilyTreePanel } from './FamilyTreePanel';
import {
  getAchievementMetricValue,
  getCareerDef,
  getCareerLevelDef,
} from '../engine/gameLogic';
import {
  AGE_STAGE_META,
  calculateDailyPension,
  ensureSchoolProgress,
  ensureToddlerSkills,
  getPartTimeJobDef,
  getSchoolGradeColor,
  getSchoolGradeLabel,
  getSimAgeGroup,
  INFANT_MILESTONE_META,
  INFANT_MILESTONE_ORDER,
  SCHOOL_PROJECTS,
  SCHOOL_SCHEDULES,
  TEEN_PART_TIME_JOBS,
  TODDLER_MAX_LEVEL,
  TODDLER_SKILL_META,
} from '../engine/lifecycle';
import {
  AchievementDef,
  CareerId,
  GameState,
  PartTimeJobId,
  SchoolProjectKind,
  SimCharacter,
  SkillKey,
  ToddlerSkillKey,
} from '../types/game';

interface ProgressionDrawerProps {
  initialTab?: 'career' | 'skills' | 'family' | 'achievements';
  state: GameState;
  activeSim: SimCharacter;
  onSelectSim?: (simId: string) => void;
  onApplyCareer: (simId: string, careerId: CareerId) => void;
  onGoToWork: (simId: string) => void;
  onGoToSchool?: (simId: string) => void;
  onDoHomework?: (simId: string) => void;
  onWorkSchoolProject?: (simId: string, projectKind: SchoolProjectKind) => void;
  onApplyPartTimeJob?: (simId: string, jobId: PartTimeJobId) => void;
  onGoToPartTimeJob?: (simId: string) => void;
  onToggleRetire: (simId: string) => void;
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
  initialTab = 'career',
  state,
  activeSim,
  onSelectSim,
  onApplyCareer,
  onGoToWork,
  onGoToSchool,
  onDoHomework,
  onWorkSchoolProject,
  onApplyPartTimeJob,
  onGoToPartTimeJob,
  onToggleRetire,
  onClose,
}) => {
  const [tab, setTab] = useState<'career' | 'skills' | 'family' | 'achievements'>(initialTab);
  const [catFilter, setCatFilter] = useState<'Усі' | AchievementDef['category']>('Усі');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const unlockedCount = state.unlockedAchievementIds.length;
  const filteredAch =
    catFilter === 'Усі' ? ACHIEVEMENTS : ACHIEVEMENTS.filter((a) => a.category === catFilter);

  const activeCareer = getCareerDef(activeSim.careerId);
  const activeTier = getCareerLevelDef(activeSim.careerId, activeSim.careerLevel);
  const promo = promotionCheck(activeSim, state.lifespan ?? 'normal');
  const nextTier =
    activeSim.careerLevel < activeCareer.levels.length
      ? activeCareer.levels[activeSim.careerLevel]
      : null;
  const perf = activeSim.careerPerformance ?? 25;
  const primarySkillMeta = SKILL_META[activeCareer.primarySkill];
  const primarySkillLevel = activeSim.skills[activeCareer.primarySkill]?.level ?? 1;
  const isWorkingNow = activeSim.currentAction?.hobbyKind === 'work_shift';
  const isSchoolNow = activeSim.currentAction?.hobbyKind === 'school_day';
  const isPartTimeNow = activeSim.currentAction?.hobbyKind === 'part_time_shift';
  const simStage = getSimAgeGroup(activeSim);
  const isStudent = simStage === 'child' || simStage === 'teen';
  const stageMeta = AGE_STAGE_META[simStage];
  const cannotWorkFullTime = !stageMeta.canWorkFullTime;
  const isElder = simStage === 'elder';
  const isRetired = Boolean(activeSim.isRetired);
  const dailyPension = calculateDailyPension(activeSim, activeTier.salary);
  const schoolProgress = isStudent ? ensureSchoolProgress(activeSim) : null;
  const activePartTimeJob = simStage === 'teen' ? getPartTimeJobDef(activeSim.partTimeJobId) : undefined;
  const activePartTimeLvl = Math.min(3, Math.max(1, activeSim.partTimeLevel ?? 1));

  return (
    <aside className="fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">
            {isStudent ? 'Школа та розвиток' : 'Кар’єра та навички'}
          </h2>
          <p className="text-[11px] text-slate-400 truncate">
            {activeSim.name} ·{' '}
            {isStudent && schoolProgress
              ? `Оцінка ${schoolProgress.grade}`
              : activeTier.title}{' '}
            · {unlockedCount}/{ACHIEVEMENTS.length}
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

      {/* Main 4 tabs */}
      <div className="px-3 pt-2.5 grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => setTab('career')}
          className={`min-h-[36px] px-1.5 flex items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
            tab === 'career'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          {isStudent ? <GraduationCap className="w-3.5 h-3.5 shrink-0" /> : <Briefcase className="w-3.5 h-3.5 shrink-0" />}
          <span className="truncate">{isStudent ? 'Школа' : 'Кар’єра'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('skills')}
          className={`min-h-[36px] px-1.5 flex items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
            tab === 'skills'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Навички</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('family')}
          className={`min-h-[36px] px-1.5 flex items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
            tab === 'family'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Родина</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('achievements')}
          className={`min-h-[36px] px-1.5 flex items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
            tab === 'achievements'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Award className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Успіхи</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-4">
          {tab === 'family' && (
            <FamilyTreePanel
              state={state}
              activeSimId={activeSim.id}
              onSelectSim={(id) => {
                onSelectSim?.(id);
                onClose();
              }}
            />
          )}
          {tab === 'career' && isStudent && schoolProgress && (
            <div className="space-y-5">
              {/* Student School Diary */}
              {(() => {
                const sched = simStage === 'teen' ? SCHOOL_SCHEDULES.teen : SCHOOL_SCHEDULES.child;
                const gradeCol = getSchoolGradeColor(schoolProgress.grade);
                const hwDone = Boolean(schoolProgress.homeworkReady);
                return (
                  <div className="p-4 rounded-2xl bg-sky-950/40 border border-sky-400/35 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-xl font-black text-slate-950 shrink-0"
                          style={{ backgroundColor: gradeCol }}
                        >
                          {schoolProgress.grade}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-sky-300">{sched.title}</div>
                          <h3 className="text-base font-extrabold text-white truncate">
                            {getSchoolGradeLabel(schoolProgress.grade)}
                          </h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-mono-num">
                            <Clock className="w-3 h-3" />
                            {sched.scheduleLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                          hwDone
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                            : 'bg-amber-500/15 text-amber-200 border border-amber-400/30'
                        }`}
                      >
                        {hwDone ? 'ДЗ готове ✓' : 'Потрібно ДЗ'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">Успішність у школі</span>
                        <span className="font-mono-num font-bold text-sky-300">
                          {Math.round(schoolProgress.performance)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${schoolProgress.performance}%`, backgroundColor: gradeCol }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 pt-0.5 leading-snug">
                        {simStage === 'teen'
                          ? 'Оцінка «A» у старшій школі дає старт дорослої кар’єри одразу з 2-го рівня!'
                          : 'Виконуйте щоденні домашні завдання та проєкти, щоб стати відмінником.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isSchoolNow || !onGoToSchool}
                        onClick={() => onGoToSchool?.(activeSim.id)}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                          isSchoolNow
                            ? 'bg-white/8 text-slate-400 cursor-not-allowed'
                            : 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                        {isSchoolNow ? 'На уроках...' : 'Піти до школи'}
                      </button>
                      <button
                        type="button"
                        disabled={!onDoHomework || hwDone}
                        onClick={() => onDoHomework?.(activeSim.id)}
                        className="disabled:opacity-50 min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" />
                        {hwDone ? 'Домашнє готове' : 'Домашнє завдання'}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* School Projects */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FlaskConical className="w-3.5 h-3.5 text-violet-300" />
                    Шкільні проєкти
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Захищено: {schoolProgress.projectCompletedCount}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {SCHOOL_PROJECTS.map((proj) => {
                    const isCur = schoolProgress.projectKind === proj.id;
                    const prog = isCur ? schoolProgress.projectProgress : 0;
                    const ready = isCur && prog >= 100;
                    const skillMeta = SKILL_META[proj.skill];
                    return (
                      <div
                        key={proj.id}
                        className={`p-3 rounded-xl border space-y-2 ${
                          isCur
                            ? 'bg-violet-950/35 border-violet-400/45'
                            : 'bg-white/[0.03] border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white">
                              {proj.icon} {proj.label}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {proj.summary} ·{' '}
                              <span style={{ color: skillMeta.color }} className="font-semibold">
                                +{skillMeta.label}
                              </span>
                            </div>
                          </div>
                          {isCur && (
                            <span className="text-[11px] font-mono-num font-bold text-violet-200 shrink-0">
                              {prog}%
                            </span>
                          )}
                        </div>
                        {isCur && (
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-violet-400 transition-all duration-300"
                              style={{ width: `${prog}%` }}
                            />
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={ready || !onWorkSchoolProject}
                          onClick={() => onWorkSchoolProject?.(activeSim.id, proj.id)}
                          className={`w-full min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                            ready
                              ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                              : 'bg-white/8 hover:bg-violet-600 text-white cursor-pointer'
                          }`}
                        >
                          {ready
                            ? 'Готовий! Віднесіть на наступний урок'
                            : isCur
                            ? 'Продовжити проєкт (+50%)'
                            : 'Почати проєкт (+50%)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Teen Part-Time Jobs (15:00–19:00) */}
              {simStage === 'teen' && (
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-emerald-300" />
                      Підробітки після школи
                    </h4>
                    <span className="text-[11px] text-slate-400 font-mono-num">15:00–19:00</span>
                  </div>

                  {activePartTimeJob && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/45 border border-emerald-400/40 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-emerald-300 truncate">
                          {activePartTimeJob.name} · Рівень {activePartTimeLvl}/3
                        </div>
                        <div className="text-sm font-extrabold text-white truncate">
                          {activePartTimeJob.titles[activePartTimeLvl - 1]}
                        </div>
                        <div className="text-[11px] text-amber-300 font-mono-num">
                          §{activePartTimeJob.salaries[activePartTimeLvl - 1]} / зміна (4 год)
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isPartTimeNow || !onGoToPartTimeJob}
                        onClick={() => onGoToPartTimeJob?.(activeSim.id)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 ${
                          isPartTimeNow
                            ? 'bg-white/8 text-slate-400 cursor-not-allowed'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                        }`}
                      >
                        {isPartTimeNow ? 'На зміні...' : 'На зміну'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2">
                    {TEEN_PART_TIME_JOBS.map((job) => {
                      const isCur = activeSim.partTimeJobId === job.id;
                      const skillMeta = SKILL_META[job.skill];
                      return (
                        <div
                          key={job.id}
                          className={`p-3 rounded-xl border space-y-2 ${
                            isCur
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-white/[0.03] border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white">{job.name}</span>
                            <span className="text-[11px] font-mono-num text-amber-300">
                              §{job.salaries[0]}–§{job.salaries[2]}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">{job.description}</p>
                          <div className="text-[11px] text-slate-400">
                            Навичка:{' '}
                            <span style={{ color: skillMeta.color }} className="font-semibold">
                              {skillMeta.label}
                            </span>{' '}
                            · {job.shiftLabel}
                          </div>
                          <button
                            type="button"
                            disabled={isCur || !onApplyPartTimeJob}
                            onClick={() => onApplyPartTimeJob?.(activeSim.id, job.id)}
                            className={`w-full min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                              isCur
                                ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                : 'bg-white/8 hover:bg-emerald-600 text-white cursor-pointer'
                            }`}
                          >
                            {isCur ? 'Поточний підробіток' : 'Влаштуватися'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'career' && !isStudent && (
            <div className="space-y-5">
              {/* Active Job Dashboard */}
              <div className="p-5 rounded-2xl bg-emerald-950/45 border border-emerald-400/35 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-300">
                      {activeCareer.name} · Рівень {activeSim.careerLevel} / {activeCareer.levels.length}
                    </div>
                    <h3 className="mt-0.5 text-lg font-extrabold text-white">
                      {activeSim.isUnemployed ? `Без роботи (було: ${activeTier.title})` : activeTier.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                      <span className="font-mono-num font-bold text-amber-300">
                        §{activeTier.salary} / зміна
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        Графік: {formatDays(activeTier.workDays)} · {pad2(activeTier.shiftStart)}–{pad2(activeTier.shiftEnd)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isWorkingNow || cannotWorkFullTime || isRetired}
                      onClick={() => onGoToWork(activeSim.id)}
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                        isWorkingNow || cannotWorkFullTime || isRetired
                          ? 'bg-white/8 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      }`}
                    >
                      <Briefcase className="w-4 h-4" />
                      {isRetired
                        ? `На пенсії (§${dailyPension}/день)`
                        : cannotWorkFullTime
                        ? `${stageMeta.label}`
                        : isWorkingNow
                        ? 'На роботі...'
                        : 'Піти на роботу'}
                    </button>
                    {isElder && (
                      <button
                        type="button"
                        onClick={() => onToggleRetire(activeSim.id)}
                        className="min-h-[44px] px-3.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/35 text-violet-100 text-xs font-semibold cursor-pointer"
                      >
                        {isRetired ? 'Повернутися до роботи' : `Вийти на пенсію (§${dailyPension}/дн.)`}
                      </button>
                    )}
                  </div>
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
                        Наступна посада: {nextTier.title} (потрібен р.{nextTier.reqSkillLevel}
                        {promo ? ` · змін ${Math.min(promo.shiftsDone, promo.shiftsNeeded)}/${promo.shiftsNeeded}` : ''}
                        {` · продуктивність ${PERF.promoteAt}%`})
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
                    const isCurrent = career.id === activeCareer.id && !activeSim.isUnemployed;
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
                            · {career.levels.length} рівнів · старт {formatDays(career.workDays)} {pad2(career.shiftStart)}–{pad2(career.shiftEnd)}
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
              {/* Family Lineage Archive (passed elders) */}
              {(state.deceasedSims?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-300">
                    Пам’ять поколінь ({state.deceasedSims!.length})
                  </h4>
                  <div className="space-y-1.5">
                    {state.deceasedSims!.map((dec) => (
                      <div
                        key={dec.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/8 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-100 truncate">{dec.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {dec.careerTitle} · {dec.aspiration}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                          Дні {dec.bornOnDay}–{dec.diedOnDay}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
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

              {simStage === 'infant' ? (
                <div className="space-y-3">
                  <div className="text-xs text-slate-300">
                    Етапи розвитку немовляти ({(activeSim.infantMilestones ?? []).length}/4):
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {INFANT_MILESTONE_ORDER.map((msId) => {
                      const meta = INFANT_MILESTONE_META[msId];
                      const done = (activeSim.infantMilestones ?? []).includes(msId);
                      return (
                        <div
                          key={msId}
                          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                            done
                              ? 'bg-emerald-500/12 border-emerald-400/35'
                              : 'bg-white/[0.04] border-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white">{meta.label}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{meta.hint}</div>
                          </div>
                          <span
                            className={`text-xs font-bold shrink-0 ${
                              done ? 'text-emerald-300' : 'text-slate-500'
                            }`}
                          >
                            {done ? 'Освоєно ✓' : 'Очікує'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : simStage === 'toddler' ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-xs text-emerald-100 leading-relaxed">
                    Опануйте щонайменше 2 навички малюка до 3-го рівня, щоб при дорослішанні в дитину отримати бонус «Щасливий малюк»!
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {(Object.keys(TODDLER_SKILL_META) as ToddlerSkillKey[]).map((key) => {
                      const meta = TODDLER_SKILL_META[key];
                      const prog = ensureToddlerSkills(activeSim)[key];
                      return (
                        <div
                          key={key}
                          className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="text-sm font-bold text-white">{meta.label}</h3>
                              <span className="text-xs font-mono-num font-semibold text-emerald-300">
                                Рівень {prog.level} / {TODDLER_MAX_LEVEL}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-400 leading-relaxed">{meta.summary}</p>
                          </div>
                          <div className="mt-3">
                            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${prog.level >= TODDLER_MAX_LEVEL ? 100 : Math.floor(prog.xp)}%`,
                                  backgroundColor: meta.color,
                                }}
                              />
                            </div>
                            <div className="mt-1.5 text-[11px] text-slate-400">
                              {prog.level >= TODDLER_MAX_LEVEL
                                ? 'Максимальний рівень малюка!'
                                : `Досвід ${Math.floor(prog.xp)}/100`}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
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
              )}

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
              {/* Family Lineage Archive (passed elders) */}
              {(state.deceasedSims?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-300">
                    Пам’ять поколінь ({state.deceasedSims!.length})
                  </h4>
                  <div className="space-y-1.5">
                    {state.deceasedSims!.map((dec) => (
                      <div
                        key={dec.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/8 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-100 truncate">{dec.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {dec.careerTitle} · {dec.aspiration}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                          Дні {dec.bornOnDay}–{dec.diedOnDay}
                        </span>
                      </div>
                    ))}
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
