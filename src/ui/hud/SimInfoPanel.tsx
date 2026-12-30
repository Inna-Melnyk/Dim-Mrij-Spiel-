import { ILLNESSES, illTimeLeft } from '../../engine/health';
import { clockText, clubOf, homeBy, isGrounded, trustIn } from '../../engine/teen';
import React, { useRef, useState } from 'react';
import { TRAITS } from '../../data/traits';
import type { TraitId } from '../../types/game';
import { LEVEL_NOW } from '../../engine/toddler';
import { SkillBar, SkillDetails } from '../SkillCard';
import { SKILL_KEYS } from '../../engine/skills';
import { WishesPanel } from './WishesPanel';
import { Baby, BookOpen, Briefcase, Cake, Check, ChefHat, ChevronDown, ChevronLeft, ChevronRight, Code2, FlaskConical, Gift, GraduationCap, Hand, Heart, Home, LucideIcon, Music, Palette, Ruler, Sparkles, Star, Stethoscope } from 'lucide-react';
import { CATALOG_MAP, NEED_META } from '../../data/catalog';
import {
  getCareerDef,
  getCareerLevelDef,
  getRelationship,
  getRelationshipStatus,
  getSimEmotion,
} from '../../engine/gameLogic';
import {
  AGE_STAGE_META,
  calculateDailyPension,
  DEFAULT_AGING_ENABLED,
  DEFAULT_LIFESPAN,
  ensureSchoolProgress,
  ensureToddlerSkills,
  formatDaysLeft,
  getDirectionalFamilyLabel,
  getPartTimeJobDef,
  getPregnancyProgress,
  getSchoolGradeColor,
  getSchoolGradeLabel,
  getSimAgeGroup,
  getSimLifeProgress,
  INFANT_MILESTONE_META,
  INFANT_MILESTONE_ORDER,
  SCHOOL_PROJECTS,
  TODDLER_MAX_LEVEL,
  TODDLER_SKILL_META,
} from '../../engine/lifecycle';
import { CareerId, GameState, NeedKey, SimCharacter, SkillKey, ToddlerSkillKey } from '../../types/game';
import { FurnitureIcon } from '../../components/FurnitureIcon';
import { HudSection, PANEL_MAX_H, PANEL_MIN_H } from '../uiPrefs';
import { useT } from '../i18n';
import { formatDays, getWeekday, PART_TIME_DAYS, SCHOOL_DAYS, weekdayName, weekdayShortByIndex } from '../../engine/weekdays';
import { getSchoolCall, GRADES, hoursToNextClasses, isPupil, overallSchoolProgress, schoolSchedule } from '../../engine/school';
import { carerAtHome, DAYCARE, isLittleOne, NANNY_PER_HOUR } from '../../engine/childcare';
import { awayPlace } from '../../engine/gameTime';
import { getContact, visitorIdOf } from '../../engine/contacts';
import { recipeOf } from '../../data/recipes';
import { favoriteDish } from '../../engine/food';
import { getPersonality, TOPICS } from '../../engine/social';
import { careerTaskLabel, careerTaskProgress } from '../../data/careerTasks';
import { careerLevelDef, dailyTask, getWorkCall, isDayOff, LEAVE_PAY, nextBookableDay, parentalLeave, vacationLeft, hoursToNextShift, isWorkDay, PERF, pad2, promotionCheck } from '../../engine/career';
import { EMOTION_ICON, SimPortrait } from './SimPortrait';

interface Props {
  section: HudSection;
  sim: SimCharacter;
  state: GameState;
  dayTime: number;
  width: string;
  height: number;
  hudScale: number;
  mobile?: boolean;
  onCollapse?: () => void;
  onResize: (h: number) => void;
  onOpenSkillsDrawer: () => void;
  onOpenPhone: () => void;
  onOpenBag: () => void;
  onOpenContact: (id: string) => void;
  onOpenFamilyTree?: () => void;
  onGoToWork: (simId: string) => void;
  onEndLeave: (simId: string) => void;
  onToggleDaycare: (simId: string) => void;
  onToggleNanny: () => void;
  onDayOff: (simId: string, change: 'book' | 'cancel') => void;
  onDropWish: (simId: string, wishId: string) => void;
  onBuyReward: (simId: string, rewardId: string) => void;
  onGoToSchool?: (simId: string) => void;
  onDoHomework?: (simId: string) => void;
  onGoToPartTimeJob?: (simId: string) => void;
  onCelebrateBirthday: (simId: string) => void;
  onDeliverBaby?: (simId: string) => void;
  onSelectSim: (id: string) => void;
}

const CAREER_ICON: Partial<Record<CareerId, LucideIcon>> = {
  doctor: Stethoscope,
  teacher: GraduationCap,
  chef: ChefHat,
  artist: Palette,
  programmer: Code2,
  business: Briefcase,
  scientist: FlaskConical,
  musician: Music,
  designer: Ruler,
};

/** Work performance in five bands of 20 % each */
const PERF_BANDS = [
  { uk: 'погана', en: 'poor', color: '#fb7185' },
  { uk: 'слабка', en: 'weak', color: '#fb923c' },
  { uk: 'середня', en: 'average', color: '#facc15' },
  { uk: 'добра', en: 'good', color: '#4ade80' },
  { uk: 'відмінна', en: 'excellent', color: '#10b981' },
];

const pad = (h: number) => `${String(h).padStart(2, '0')}:00`;

const Bar: React.FC<{ value: number; color: string; low?: boolean; thin?: boolean }> = ({ value, color, low, thin }) => (
  <span className={`block ${thin ? 'h-1' : 'h-1.5'} rounded-full bg-white/10 overflow-hidden`}>
    <span
      className="block h-full rounded-full transition-[width] duration-300"
      style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: low ? '#ef4444' : color }}
    />
  </span>
);

/**
 * Always-open info panel next to the section icons. Needs always stay in the low panel;
 * the other sections share one height the player can drag taller (saved), content scrolls inside.
 */
export const SimInfoPanel: React.FC<Props> = ({
  section,
  sim,
  state,
  dayTime,
  width,
  height,
  hudScale,
  mobile = false,
  onCollapse,
  onResize,
  onOpenSkillsDrawer,
  onOpenPhone,
  onOpenBag,
  onOpenContact,
  onOpenFamilyTree,
  onGoToWork,
  onDayOff,
  onDropWish,
  onBuyReward,
  onEndLeave,
  onToggleDaycare,
  onToggleNanny,
  onGoToSchool,
  onDoHomework,
  onGoToPartTimeJob,
  onCelebrateBirthday,
  onDeliverBaby,
  onSelectSim,
}) => {
  const tr = useT();
  const { t } = tr;
  const L = (uk: string, en: string) => (tr.lang === 'en' ? en : uk);
  const [trait, setTrait] = useState<TraitId | null>(null);
  const [openSkill, setOpenSkill] = useState<SkillKey | null>(null);
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  // Needs always fit the low panel and never grow; the other sections share the adjustable height
  const fixedLow = section === 'needs';

  // A working adult's career card is taller than the other sections when fully open
  const careerCard = section === 'career' && AGE_STAGE_META[getSimAgeGroup(sim)].canWorkFullTime && !sim.isRetired && !sim.isUnemployed;
  const pupilStage = section === 'career' ? getSimAgeGroup(sim) : null;
  const tallHeight = careerCard ? 316 : pupilStage === 'teen' ? 326 : 240;

  const onGripDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, h: height, moved: false };
  };
  const onGripMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = (d.y - e.clientY) / hudScale;
    if (Math.abs(dy) > 3) d.moved = true;
    if (d.moved) onResize(d.h + dy);
  };
  const onGripUp = () => {
    const d = drag.current;
    drag.current = null;
    // A plain tap switches between the low panel and a taller one
    if (d && !d.moved) onResize(height > (mobile ? 156 : PANEL_MIN_H) + 20 ? PANEL_MIN_H : tallHeight);
  };

  let action: { label: string; run: () => void } | null = null;
  let secondaryAction: { label: string; run: () => void } | null = null;
  let body: React.ReactNode = null;

  const simStageNow = getSimAgeGroup(sim);
  const needLabel = (key: NeedKey): string => {
    if (key === 'bladder') {
      if (simStageNow === 'newborn' || simStageNow === 'infant') return t('needDiaper');
      if (simStageNow === 'toddler') return t('needPotty');
    }
    return tr.need(key);
  };

  if (section === 'needs') {
    body = mobile ? (
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-2">
        {(Object.keys(NEED_META) as NeedKey[]).map((key) => {
          const val = Math.round(sim.needs[key] ?? 85);
          const low = val < 30;
          return (
            <div key={key} className="space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-1 text-[11px] leading-none">
                <span className={`truncate ${low ? 'text-rose-300 font-semibold' : 'text-slate-200'}`}>
                  {needLabel(key)}
                </span>
                <span
                  className={`text-[10px] leading-none font-mono-num shrink-0 ${
                    low ? 'text-rose-300 font-bold' : 'text-slate-400'
                  }`}
                >
                  {val}
                </span>
              </div>
              <Bar value={val} color={NEED_META[key].color} low={low} />
            </div>
          );
        })}
      </div>
    ) : (
      <div className="grid grid-cols-2 gap-x-4 gap-y-[6px]">
        {(Object.keys(NEED_META) as NeedKey[]).map((key) => {
          const val = Math.round(sim.needs[key] ?? 85);
          const low = val < 30;
          return (
            <div key={key} className="grid grid-cols-[74px_1fr_22px] items-center gap-1.5 h-[13px]">
              <span className={`text-[11px] leading-none truncate ${low ? 'text-rose-300 font-semibold' : 'text-slate-300'}`}>
                {needLabel(key)}
              </span>
              <Bar value={val} color={NEED_META[key].color} low={low} />
              <span className="text-[10px] leading-none text-right text-slate-400 font-mono-num">{val}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (section === 'skills') {
    action = { label: t('more'), run: onOpenSkillsDrawer };
    if (simStageNow === 'newborn') {
      body = (
        <div className="text-[11px] text-slate-300 leading-snug py-1">
          {t('newbornNote')}
        </div>
      );
    } else if (simStageNow === 'infant') {
      const owned = new Set(sim.infantMilestones ?? []);
      body = (
        <div className="grid grid-cols-2 gap-2">
          {INFANT_MILESTONE_ORDER.map((msId) => {
            const meta = INFANT_MILESTONE_META[msId];
            const done = owned.has(msId);
            return (
              <div
                key={msId}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] min-w-0 ${
                  done
                    ? 'bg-emerald-500/12 border-emerald-400/35 text-white'
                    : 'bg-white/[0.03] border-white/8 text-slate-400'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: done ? meta.color : 'rgba(255,255,255,0.1)' }}
                >
                  {done && <Check className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />}
                </span>
                <span className="truncate font-semibold">{meta.label}</span>
              </div>
            );
          })}
        </div>
      );
    } else if (simStageNow === 'toddler') {
      const ts = ensureToddlerSkills(sim);
      const tKeys = Object.keys(TODDLER_SKILL_META) as ToddlerSkillKey[];
      body = (
        <div className={`grid ${mobile ? 'grid-cols-2 gap-x-3.5 gap-y-2' : 'grid-cols-3 gap-x-3 gap-y-2.5'}`}>
          {tKeys.map((k) => {
            const meta = TODDLER_SKILL_META[k];
            const prog = ts[k];
            return (
              <div key={k} className="min-w-0">
                <div className="flex items-center justify-between text-[11px] leading-none">
                  <span className="text-slate-200 truncate">{meta.label}</span>
                  <span className="text-slate-400 font-mono-num shrink-0 ml-1">
                    {prog.level}/{TODDLER_MAX_LEVEL}
                  </span>
                </div>
                <span className="mt-1.5 flex gap-[3px]" aria-label={`${meta.label} ${prog.level}/${TODDLER_MAX_LEVEL}`}>
                  {Array.from({ length: TODDLER_MAX_LEVEL }, (_, i) => (
                    <span
                      key={i}
                      className="h-1.5 flex-1 rounded-full"
                      style={{
                        backgroundColor:
                          i < prog.level
                            ? meta.color
                            : i === prog.level
                            ? `color-mix(in srgb, ${meta.color} ${Math.round(prog.xp)}%, rgba(255,255,255,0.1))`
                            : 'rgba(255,255,255,0.1)',
                      }}
                    />
                  ))}
                </span>
                {(k === 'walking' || k === 'talking') && (
                  <span className="block mt-1 text-[11px] leading-tight text-slate-400">{LEVEL_NOW[k][prog.level - 1]}</span>
                )}
              </div>
            );
          })}
        </div>
      );
    } else {
      const skills = SKILL_KEYS.map((k) => ({ k, ...sim.skills[k] })).sort((a, b) => b.level - a.level || b.xp - a.xp);
      const shown = openSkill && skills.find((s) => s.k === openSkill);
      body = shown ? (
        <div>
          <button
            type="button"
            onClick={() => setOpenSkill(null)}
            className="hud-press w-full min-h-[40px] mb-1.5 flex items-center gap-2 text-left cursor-pointer"
            aria-label="Назад до всіх навичок"
          >
            <ChevronLeft className="w-4 h-4 shrink-0 text-slate-300" />
            <span className="flex-1">
              <span className="mb-1.5 flex justify-between text-[13px] font-bold text-white leading-none">
                {tr.skill(shown.k)}
                <span className="font-mono-num">{shown.level}/10</span>
              </span>
              <SkillBar skill={shown.k} level={shown.level} xp={shown.xp} />
            </span>
          </button>
          <SkillDetails sim={sim} state={state} skill={shown.k} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3">
          {skills.map((s) => (
            <button
              key={s.k}
              type="button"
              onClick={() => {
                setOpenSkill(s.k);
                if (height < tallHeight) onResize(tallHeight);
              }}
              aria-label={`${tr.skill(s.k)}: ${t('level')} ${s.level}/10`}
              className="hud-press min-w-0 h-9 flex flex-col justify-center text-left cursor-pointer"
            >
              <span className="mb-1.5 flex items-center justify-between text-[11px] leading-none">
                <span className="text-slate-200 truncate">{tr.skill(s.k)}</span>
                <span className="text-slate-300 font-mono-num shrink-0 ml-1">{s.level}</span>
              </span>
              <SkillBar skill={s.k} level={s.level} xp={s.xp} />
            </button>
          ))}
        </div>
      );
    }
  }

  if (section === 'career') {
    const career = getCareerDef(sim.careerId);
    const tier = getCareerLevelDef(sim.careerId, sim.careerLevel);
    const stage = getSimAgeGroup(sim);
    const stageMeta = AGE_STAGE_META[stage];
    const cannotWork = !stageMeta.canWorkFullTime;
    const isRetired = Boolean(sim.isRetired);
    const dailyPension = calculateDailyPension(sim, tier.salary);
    const atWork = sim.currentAction?.hobbyKind === 'work_shift';
    const atSchool = sim.currentAction?.hobbyKind === 'school_day';
    const atPartTime = sim.currentAction?.hobbyKind === 'part_time_shift';
    const wd = getWeekday(state.day);
    const partTimeDayOff = !PART_TIME_DAYS.includes(wd);
    const perf = Math.round(sim.careerPerformance ?? 0);

    if (stage === 'child' || stage === 'teen') {
      action = { label: t('more'), run: onOpenSkillsDrawer };
      const sc = ensureSchoolProgress(sim);
      const sched = schoolSchedule(sim);
      const gradeColor = getSchoolGradeColor(sc.grade);
      const gradeIdx = GRADES.indexOf(sc.grade);
      const nextGrade = GRADES[gradeIdx + 1];
      const projDef = sc.projectKind ? SCHOOL_PROJECTS.find((p) => p.id === sc.projectKind) : undefined;
      const projReady = Boolean(projDef) && sc.projectProgress >= 100;
      const ptJob = stage === 'teen' ? getPartTimeJobDef(sim.partTimeJobId) : undefined;
      const ptLvl = Math.min(3, Math.max(1, sim.partTimeLevel ?? 1));
      const call = getSchoolCall(sim, state.day, state.timeOfDay);
      const until = hoursToNextClasses(sim, state.day, state.timeOfDay);
      const inClass = atSchool && (sim.currentAction?.elapsedSec ?? 0) > 0;
      const status = inClass
        ? L(`У школі до ${pad2(sched.endHour)}`, `At school until ${pad2(sched.endHour)}`)
        : atSchool
        ? L('Іде до школи', 'Heading to school')
        : call === 'late'
        ? L('Запізнюється!', 'Running late!')
        : until < 1
        ? L(`Уроки за ${Math.max(1, Math.round(until * 60))} хв`, `Classes in ${Math.max(1, Math.round(until * 60))} min`)
        : until >= 48
        ? L(`Уроки за ${Math.round(until / 24)} дн.`, `Classes in ${Math.round(until / 24)} days`)
        : L(`Уроки за ${Math.round(until)} год`, `Classes in ${Math.round(until)} h`);
      const smallButton = 'hud-press shrink-0 h-8 px-2.5 rounded-lg font-bold cursor-pointer disabled:opacity-45 disabled:cursor-default';
      const Mark = ({ ok }: { ok: boolean }) => (
        <span
          className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 ${
            ok ? 'bg-emerald-500 text-slate-950' : 'border border-white/25'
          }`}
        >
          {ok && <Check className="w-2.5 h-2.5" strokeWidth={4} />}
        </span>
      );

      body = (
        <div className={height <= PANEL_MIN_H + 20 ? 'space-y-1' : 'space-y-2.5'}>
          <div className="flex items-center gap-3">
            {/* The school icon is the "go to school" button, like the job icon for adults */}
            <button
              type="button"
              disabled={call === 'none' || !onGoToSchool}
              onClick={() => onGoToSchool?.(sim.id)}
              aria-label={call === 'none' ? sched.title : call === 'late' ? `${t('toSchool')}: ${L('запізнюється', 'running late')}` : t('toSchool')}
              className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 shrink-0 ${
                call === 'late'
                  ? 'hud-press cursor-pointer bg-rose-500 text-white ring-2 ring-rose-300/60 motion-safe:animate-pulse'
                  : call === 'ready'
                  ? 'hud-press cursor-pointer bg-emerald-500 text-slate-950 ring-2 ring-emerald-300/50'
                  : 'bg-sky-400/15 text-sky-300'
              }`}
            >
              <GraduationCap className={call === 'none' ? 'w-6 h-6' : 'w-5 h-5'} />
              {call !== 'none' && <span className="text-[10px] leading-none font-extrabold">{L('Йти', 'Go')}</span>}
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[13px] font-extrabold text-white truncate">{sched.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-300 truncate">
                {L('Оцінка', 'Grade')}{' '}
                <span className="font-extrabold" style={{ color: gradeColor }}>
                  {tr.lang === 'en' ? sc.grade : getSchoolGradeLabel(sc.grade)}
                </span>
              </div>
            </div>
            <div className="shrink-0 text-right leading-tight">
              <div className={`text-[11px] font-bold ${inClass ? 'text-sky-300' : call === 'late' ? 'text-rose-300' : 'text-white'}`}>
                {status}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-300 font-mono-num">{sched.scheduleLabel}</div>
              <div className="mt-0.5 flex justify-end gap-[5px] text-[10px] font-bold" title={formatDays(SCHOOL_DAYS, tr.lang)}>
                {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                  <span
                    key={d}
                    className={`border-b-2 ${SCHOOL_DAYS.some((x) => x === d) ? 'text-sky-300' : 'text-slate-600'} ${
                      d === wd ? 'border-white' : 'border-transparent'
                    }`}
                  >
                    {weekdayShortByIndex(d, tr.lang).slice(0, tr.lang === 'en' ? 1 : 2)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Five grades as five bands; the marker moves inside the current one */}
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
              <span className="min-w-0 truncate text-slate-400">
                {nextGrade ? (
                  <>
                    {L('До оцінки', 'To grade')} <span className="font-bold text-white">{nextGrade}</span>:{' '}
                    <span className="font-bold text-slate-200 font-mono-num">{Math.round(sc.performance)}/100</span>
                  </>
                ) : (
                  <span className="font-bold text-emerald-300">{L('Найвища оцінка', 'Top grade')}</span>
                )}
              </span>
              {(sc.missedInRow ?? 0) > 0 && (
                <span className="shrink-0 text-[10px] font-bold text-rose-300">
                  {L(`Прогулів поспіль: ${sc.missedInRow}`, `Missed in a row: ${sc.missedInRow}`)}
                </span>
              )}
            </div>
            <div className="relative pb-2" role="img" aria-label={`${L('Оцінка', 'Grade')} ${sc.grade}, ${Math.round(sc.performance)}%`}>
              <div className="flex gap-[3px]">
                {GRADES.map((g, i) => (
                  <span
                    key={g}
                    className="flex-1 h-2 first:rounded-l-full last:rounded-r-full"
                    style={{ backgroundColor: getSchoolGradeColor(g), opacity: i === gradeIdx ? 1 : 0.32 }}
                  />
                ))}
              </div>
              <span
                className="absolute top-[9px] -translate-x-1/2 border-x-[5px] border-x-transparent border-b-[6px] border-b-white"
                style={{ left: `${Math.max(1.5, Math.min(98.5, overallSchoolProgress(sim)))}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center gap-2">
              <Mark ok={Boolean(sc.homeworkReady)} />
              <span className="min-w-0 flex-1 truncate text-slate-200">
                {t('doHomework')}
                {sc.homeworkReady && <span className="text-slate-400"> · {L('здасть на уроці', 'to hand in')}</span>}
              </span>
              {!sc.homeworkReady && (
                <button
                  type="button"
                  disabled={!onDoHomework || inClass}
                  onClick={() => onDoHomework?.(sim.id)}
                  className={`${smallButton} bg-sky-400/20 hover:bg-sky-400/30 text-sky-100`}
                >
                  {L('Зробити', 'Do it')}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Mark ok={projReady} />
              <span className="min-w-0 flex-1 truncate text-slate-200">
                {projDef ? projDef.label : t('schoolProject')}
                <span className="text-slate-400">
                  {projReady
                    ? ` · ${L('здасть на уроці', 'to hand in')}`
                    : projDef
                    ? ` · ${sc.projectProgress}%`
                    : sc.projectCompletedCount > 0
                    ? ` · ${L('захищено', 'done')}: ${sc.projectCompletedCount}`
                    : ''}
                </span>
              </span>
              {!projReady && (
                <button
                  type="button"
                  onClick={onOpenSkillsDrawer}
                  className={`${smallButton} bg-violet-500/20 hover:bg-violet-500/30 text-violet-100`}
                >
                  {projDef ? L('Далі', 'Continue') : L('Обрати', 'Choose')}
                </button>
              )}
            </div>
            {stage === 'teen' && (
              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <Home className="w-3.5 h-3.5 shrink-0 text-violet-300" />
                <span className={`min-w-0 flex-1 truncate ${isGrounded(sim, state.day * 24 + state.timeOfDay) ? 'text-rose-300' : 'text-slate-200'}`}>
                  {isGrounded(sim, state.day * 24 + state.timeOfDay)
                    ? L('Домашній арешт до 20:00', 'Grounded until 20:00')
                    : L(`Вдома о ${clockText(homeBy(state, sim))}`, `Home by ${clockText(homeBy(state, sim))}`)}
                  <span className="text-slate-400">
                    {` · ${L('довіра', 'trust')} ${trustIn(state, sim)}`}
                    {clubOf(sim) ? ` · ${clubOf(sim)!.icon} ${clubOf(sim)!.label}` : ''}
                  </span>
                </span>
              </div>
            )}
            {stage === 'teen' && (
              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <Briefcase className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="min-w-0 flex-1 truncate text-slate-200">
                  {ptJob ? ptJob.titles[ptLvl - 1] : L('Підробіток', 'Part-time job')}
                  <span className="text-slate-400">
                    {' · '}
                    {ptJob ? `§${ptJob.salaries[ptLvl - 1]} · ` : ''}
                    {formatDays(PART_TIME_DAYS, tr.lang)} {ptJob?.shiftLabel ?? '15:00–19:00'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={atPartTime || inClass || (Boolean(ptJob) && (partTimeDayOff || state.timeOfDay < 14 || state.timeOfDay >= 17))}
                  onClick={() => (ptJob && onGoToPartTimeJob ? onGoToPartTimeJob(sim.id) : onOpenSkillsDrawer())}
                  className={`${smallButton} bg-amber-400/20 hover:bg-amber-400/30 text-amber-100`}
                >
                  {atPartTime ? t('onShift') : ptJob ? (partTimeDayOff ? t('dayOff') : L('Йти', 'Go')) : L('Обрати', 'Choose')}
                </button>
              </div>
            )}
          </div>
        </div>
      );
    } else if (isLittleOne(sim)) {
      const isToddler = stage === 'toddler';
      const first = sim.name.split(' ')[0];
      const carer = carerAtHome(state.sims);
      const nannyHere = state.sims.some((s) => s.isNanny);
      const away = awayPlace(sim) === 'daycare';
      const goingOut = sim.currentAction?.hobbyKind === 'escorted';
      const alone = !goingOut && !away && !carer && !nannyHere;
      const status = away
        ? state.timeOfDay >= DAYCARE.end
          ? L('У садочку, чекає на батьків', 'At daycare, waiting for the family')
          : L(`У садочку до ${pad2(DAYCARE.end)}`, `At daycare until ${pad2(DAYCARE.end)}`)
        : goingOut
        ? sim.daycareTrip?.phase === 'toHome' ? L('Іде додому', 'Coming home') : L('Іде в садочок', 'Off to daycare')
        : nannyHere && !carer
        ? L('З нянею', 'With the nanny')
        : carer
        ? L(`Удома: ${carer.name.split(' ')[0]}`, `At home: ${carer.name.split(' ')[0]}`)
        : L('Без нагляду!', 'All alone!');
      const nannyOn = Boolean(state.childcare?.nannyOn);
      const Toggle = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={label}
          onClick={onClick}
          className="shrink-0 w-14 h-9 flex items-center justify-end cursor-pointer"
        >
          <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${on ? 'bg-emerald-500' : 'bg-white/15'}`}>
            <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
          </span>
        </button>
      );
      body = (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-pink-400/15 text-pink-300 flex items-center justify-center shrink-0">
              <Baby className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[13px] font-extrabold text-white truncate">{first}</div>
              <div className="mt-0.5 text-[11px] text-slate-400 truncate">{tr.lang === 'en' ? stageMeta.labelEn : stageMeta.label}</div>
            </div>
            <div className={`shrink-0 text-[11px] font-bold ${alone ? 'text-rose-300' : 'text-emerald-300'}`}>{status}</div>
          </div>
          {/* Babies cannot go to daycare yet, so the nanny comes first for them */}
          <div className={`flex items-center gap-2 pt-1 border-t border-white/10 text-[11px] leading-tight ${isToddler ? '' : 'order-last'}`}>
            <div className="min-w-0 flex-1">
              <div className={`font-bold ${isToddler ? 'text-white' : 'text-slate-500'}`}>{L('Садочок', 'Daycare')}</div>
              <div className="text-slate-400">
                {isToddler
                  ? L(
                      `${formatDays(SCHOOL_DAYS)} ${pad2(DAYCARE.start)}–${pad2(DAYCARE.end)} · §${DAYCARE.price} за день`,
                      `${formatDays(SCHOOL_DAYS, 'en')} ${pad2(DAYCARE.start)}–${pad2(DAYCARE.end)} · §${DAYCARE.price} a day`
                    )
                  : L('Коли підросте до малюка', 'Once a toddler')}
              </div>
            </div>
            {isToddler && <Toggle on={Boolean(sim.daycare)} label={L('Садочок', 'Daycare')} onClick={() => onToggleDaycare(sim.id)} />}
          </div>
          <div className="flex items-center gap-2 pt-1 border-t border-white/10 text-[11px] leading-tight">
            <div className="min-w-0 flex-1">
              <div className="font-bold text-white">{L('Няня', 'Nanny')}</div>
              <div className="text-slate-400">
                {L(
                  `Сидить із дитиною вдома, коли дорослих немає · §${NANNY_PER_HOUR}/год`,
                  `Stays at home with the child when no adult is in · §${NANNY_PER_HOUR}/h`
                )}
              </div>
            </div>
            <Toggle on={nannyOn} label={L('Няня', 'Nanny')} onClick={onToggleNanny} />
          </div>
        </div>
      );
    } else if (isRetired || cannotWork) {
    body = (
      <div className="flex items-center gap-2">
        <Briefcase className="w-4 h-4 text-emerald-300 shrink-0" />
        <div className="min-w-0">
          <div className="text-[13px] font-extrabold text-white leading-tight truncate">
            {isRetired ? t('retired') : stageMeta.label}
          </div>
          <div className="text-[10px] text-emerald-300 truncate">
            {isRetired ? `§${dailyPension} / ${t('perDay')} · ${career.name}` : stageMeta.summary}
          </div>
          {isRetired && <div className="mt-1 text-[11px] text-violet-200 leading-snug">{t('pensionNote')} §{dailyPension}</div>}
        </div>
      </div>
    );
    } else if (sim.isUnemployed) {
    action = { label: t('more'), run: onOpenSkillsDrawer };
    body = (
      <div className="flex items-center gap-3">
        <Briefcase className="w-5 h-5 text-rose-300 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-extrabold text-white leading-tight">{L('Без роботи', 'Unemployed')}</div>
          <div className="text-[10px] text-rose-200 leading-snug">
            {sim.careerTitle === 'Без роботи'
              ? L('Оберіть першу професію', 'Pick a first career')
              : L(`Звільнено з посади «${tier.title}» · оберіть нову професію`, `Dismissed as ${tier.title} · pick a new career`)}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSkillsDrawer}
          className="hud-press shrink-0 min-h-[30px] px-3 rounded-xl text-[12px] font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
        >
          {L('Знайти роботу', 'Find a job')}
        </button>
      </div>
    );
    } else {
    action = { label: t('more'), run: onOpenSkillsDrawer };
    const lvl = careerLevelDef(sim);
    const promo = promotionCheck(sim, state.lifespan ?? 'normal');
    const workToday = isWorkDay(lvl, state.day);
    const workedToday = sim.lastWorkedDay === state.day;
    const now = state.timeOfDay;
    const call = getWorkCall(sim, stageMeta.canWorkFullTime, state.day, now);
    const until = hoursToNextShift(sim, state.day, now);
    const untilText =
      call === 'late'
        ? L('Запізнюється!', 'Running late!')
        : until <= 0
        ? L('Зміна почалася', 'Shift has started')
        : until < 1
        ? L(`Зміна за ${Math.max(1, Math.round(until * 60))} хв`, `Work in ${Math.max(1, Math.round(until * 60))} min`)
        : until >= 48
        ? L(`Зміна за ${Math.round(until / 24)} дн.`, `Work in ${Math.round(until / 24)} days`)
        : L(`Зміна за ${Math.round(until)} год`, `Work in ${Math.round(until)} h`);
    const leave = parentalLeave(sim, state.sims, dayTime, state.lifespan ?? 'normal');
    const status = leave && !atWork
      ? L('Декрет', 'Parental leave')
      : atWork
      ? (sim.currentAction?.elapsedSec ?? 0) > 0
        ? L(`На роботі до ${pad2(lvl.shiftEnd)}`, `At work until ${pad2(lvl.shiftEnd)}`)
        : L('Іде на роботу', 'Heading to work')
      : untilText;
    const missedToday = workToday && sim.careerMissedDay === state.day;
    const CareerIcon = CAREER_ICON[career.id] ?? Briefcase;
    // Five performance bands; the word and the marker colour follow the band
    const bandIdx = Math.min(4, Math.floor(perf / 20));
    const band = PERF_BANDS[bandIdx];
    const daysOff = [...(sim.careerDaysOff ?? [])].sort((a, b) => a.day - b.day);
    const vacation = vacationLeft(sim);
    const canBook = nextBookableDay(sim, state.day, now) !== null;
    const daily = dailyTask(sim, state.day);
    const dailyState = sim.careerDaily?.day === state.day ? sim.careerDaily : { progress: 0, done: false };
    const checks = promo
      ? [
          { ok: promo.perfOk, text: t('performance'), val: `${perf}/${PERF.promoteAt}%` },
          { ok: promo.shiftsOk, text: L('Відпрацьовані зміни', 'Shifts worked'), val: `${Math.min(promo.shiftsDone, promo.shiftsNeeded)}/${promo.shiftsNeeded}` },
          { ok: promo.skillOk, text: `${L('Навичка', 'Skill')}: ${tr.skill(career.primarySkill)}`, val: `${promo.skillNow}/${promo.next.reqSkillLevel}` },
          ...(promo.task
            ? [{ ok: promo.taskOk, text: careerTaskLabel(promo.task, tr.lang), val: careerTaskProgress(promo.task, promo.taskProgress, tr.lang) }]
            : []),
        ]
      : [];
    body = (
      <div className={height <= PANEL_MIN_H + 20 ? 'space-y-1' : 'space-y-2.5'}>
        {/* Job: icon, post and pay on the left; when the next shift is on the right */}
        <div className="flex items-center gap-3">
          {/* The job icon is the "go to work" button: green when it is time, red when running late */}
          <button
            type="button"
            disabled={call === 'none'}
            onClick={() => onGoToWork(sim.id)}
            aria-label={call === 'none' ? career.name : call === 'late' ? `${t('goToWork')}: ${L('запізнюється', 'running late')}` : t('goToWork')}
            className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 shrink-0 ${
              call === 'late'
                ? 'hud-press cursor-pointer bg-rose-500 text-white ring-2 ring-rose-300/60 motion-safe:animate-pulse'
                : call === 'ready'
                ? 'hud-press cursor-pointer bg-emerald-500 text-slate-950 ring-2 ring-emerald-300/50'
                : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <CareerIcon className={call === 'none' ? 'w-6 h-6' : 'w-5 h-5'} />
            {call !== 'none' && <span className="text-[10px] leading-none font-extrabold">{L('Йти', 'Go')}</span>}
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[13px] font-extrabold text-white truncate">{lvl.title}</div>
            <div className="mt-0.5 text-[10px] text-slate-400 truncate">
              {career.name} · {t('levelShort')} {sim.careerLevel}/{career.levels.length}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-300">
              <span className="font-bold text-amber-300 font-mono-num">§{lvl.salary}</span> {L('за зміну', 'per shift')}
            </div>
          </div>
          <div className="shrink-0 text-right leading-tight">
            <div className={`text-[11px] font-bold ${atWork ? 'text-emerald-300' : call === 'late' ? 'text-rose-300' : 'text-white'}`}>{status}</div>
            <div className="mt-0.5 text-[11px] text-slate-300 font-mono-num">
              {pad2(lvl.shiftStart)}–{pad2(lvl.shiftEnd)}
            </div>
            <div className="mt-0.5 flex justify-end gap-[5px] text-[10px] font-bold" title={formatDays(lvl.workDays, tr.lang)}>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                // Letters stand for the coming seven days; amber = booked off
                const off = isDayOff(sim, state.day + ((d - wd + 7) % 7));
                const works = lvl.workDays.includes(d);
                return (
                  <span
                    key={d}
                    className={`border-b-2 ${works ? (off ? 'text-amber-300' : 'text-emerald-300') : 'text-slate-600'} ${
                      d === wd ? 'border-white' : 'border-transparent'
                    }`}
                  >
                    {weekdayShortByIndex(d, tr.lang).slice(0, tr.lang === 'en' ? 1 : 2)}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Performance: five bands with a marker */}
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
            <span className="text-slate-400">
              {t('performance')}:{' '}
              <span className="font-bold" style={{ color: band.color }}>
                {L(band.uk, band.en)}
              </span>
            </span>
            {(sim.careerWarning || sim.careerProbation) && (
              <span className={`text-[10px] font-bold truncate ${sim.careerWarning ? 'text-rose-300' : 'text-amber-300'}`}>
                {sim.careerWarning ? L('Попередження', 'Warning') : L('Випробувальний термін', 'Probation')}
              </span>
            )}
            {!sim.careerWarning && !sim.careerProbation && missedToday && (
              <span className="text-[10px] font-bold text-rose-300">{L('Сьогодні прогул', 'Missed today')}</span>
            )}
          </div>
          <div className="relative pb-2" role="img" aria-label={`${t('performance')} ${perf}%`}>
            <div className="flex gap-[3px]">
              {PERF_BANDS.map((b, i) => (
                <span
                  key={b.en}
                  className="flex-1 h-2 first:rounded-l-full last:rounded-r-full"
                  style={{ backgroundColor: b.color, opacity: i === bandIdx ? 1 : 0.32 }}
                />
              ))}
            </div>
            <span
              className="absolute top-[9px] -translate-x-1/2 border-x-[5px] border-x-transparent border-b-[6px] border-b-white"
              style={{ left: `${Math.max(1.5, Math.min(98.5, perf))}%` }}
            />
          </div>
        </div>

        {promo ? (
          <div>
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="min-w-0 truncate text-slate-400">
                {L('До підвищення', 'Next')}: <span className="font-bold text-white">{promo.next.title}</span>
              </span>
              <span className="text-amber-300 font-bold font-mono-num shrink-0">§{promo.next.salary}</span>
            </div>
            <ul className="mt-1 space-y-1">
              {checks.map((c) => (
                <li key={c.text} className="flex items-center gap-2 text-[11px] leading-tight">
                  <span
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 ${
                      c.ok ? 'bg-emerald-500 text-slate-950' : 'border border-white/25'
                    }`}
                  >
                    {c.ok && <Check className="w-2.5 h-2.5" strokeWidth={4} />}
                  </span>
                  <span className={`flex-1 min-w-0 truncate ${c.ok ? 'text-slate-400' : 'text-slate-200'}`}>{c.text}</span>
                  <span className={`font-mono-num font-bold shrink-0 ${c.ok ? 'text-emerald-300' : 'text-slate-300'}`}>{c.val}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-amber-200 font-semibold">
            <Star className="w-3.5 h-3.5" />
            {t('topOfCareer')}
          </div>
        )}

        {leave ? (
          <div className="flex items-center gap-2.5 pt-2 border-t border-white/10 text-[11px]">
            <Baby className="w-5 h-5 shrink-0 text-pink-300" />
            <div className="min-w-0 flex-1 leading-snug">
              <div className="font-bold text-white">
                {leave.daysLeft === null
                  ? L('Чекає на малюка', 'Expecting a baby')
                  : state.agingEnabled === false
                  ? L('Доглядає немовля', 'Caring for the baby')
                  : L(`Декрет ще ${formatDaysLeft(leave.daysLeft)}`, `Leave: ${formatDaysLeft(leave.daysLeft, 'en')} left`)}
              </div>
              <div className="text-slate-400">
                {L(`§${Math.round(lvl.salary * LEAVE_PAY)} за робочий день, посада чекає`, `§${Math.round(lvl.salary * LEAVE_PAY)} per working day, the post is kept`)}
              </div>
            </div>
            {leave.baby && (
              <button
                type="button"
                onClick={() => onEndLeave(sim.id)}
                className="hud-press shrink-0 h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 font-bold cursor-pointer"
              >
                {L('Вийти раніше', 'Return early')}
              </button>
            )}
          </div>
        ) : (
          <>
        {/* Small daily task */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/10 text-[11px]">
          <span className="min-w-0 flex-1 truncate text-slate-400">
            {L('Сьогодні', 'Today')}:{' '}
            <span className={dailyState.done ? 'text-slate-400' : 'font-bold text-white'}>{careerTaskLabel(daily, tr.lang)}</span>
          </span>
          <span className={`shrink-0 font-bold font-mono-num ${dailyState.done ? 'text-emerald-300' : 'text-slate-300'}`}>
            {dailyState.done ? `✓ +${PERF.daily}%` : careerTaskProgress(daily, dailyState.progress, tr.lang)}
          </span>
        </div>

        {/* Days off */}
        <div className="flex items-center gap-2 text-[11px]">
          <div className="min-w-0 flex-1 truncate text-slate-400">
            {L('Відпустка', 'Vacation')}: <span className="font-bold text-white">{vacation} {L('дн.', 'd')}</span>
            {daysOff.length > 0 && (
              <span className="text-amber-300">
                {' · '}
                {L('вільні', 'off')}: {daysOff.map((d) => weekdayName(d.day, tr.lang, true) + (d.paid ? '' : '*')).join(', ')}
              </span>
            )}
          </div>
          {daysOff.length > 0 && (
            <button
              type="button"
              onClick={() => onDayOff(sim.id, 'cancel')}
              className="hud-press shrink-0 h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 font-bold cursor-pointer"
            >
              {L('Скасувати', 'Cancel')}
            </button>
          )}
          {canBook && (
            <button
              type="button"
              onClick={() => onDayOff(sim.id, 'book')}
              className="hud-press shrink-0 h-8 px-2.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 font-bold cursor-pointer"
            >
              {vacation > 0 ? L('Взяти день', 'Take a day') : L('Без оплати', 'Unpaid day')}
            </button>
          )}
        </div>
          </>
        )}
      </div>
    );
    }
  }

  if (section === 'relationships') {
    action = { label: t('phone'), run: onOpenPhone };
    if (onOpenFamilyTree) {
      secondaryAction = { label: t('familyTree'), run: onOpenFamilyTree };
    }
    // Portraits only; everything one can do with a contact lives on their card
    const relOf = (a: string, b: string) => getRelationship(state.relationships, a, b);
    const people = (ids: string[]) =>
      ids
        .map((id) => getContact(state, sim, id, relOf))
        .filter((c): c is NonNullable<typeof c> => c !== null)
        .sort((a, b) => b.rel.friendship - a.rel.friendship);
    const groups = [
      { label: t('familyGroup'), list: people(state.sims.filter((s) => !s.isVisitor && s.id !== sim.id).map((s) => s.id)) },
      { label: t('friendsGroup'), list: people(state.friends.map((f) => visitorIdOf(f.id))) },
    ].filter((g) => g.list.length > 0);
    body =
      groups.length === 0 ? (
        <div className="text-[12px] text-slate-400 text-center py-2">{t('noRelations')}</div>
      ) : (
        <div className="flex gap-3 overflow-x-auto thin-scroll pb-1">
          {groups.map((g) => (
            <section key={g.label} className="shrink-0" aria-label={g.label}>
              <div className="flex">
                {g.list.map((c) => {
                  const status = getRelationshipStatus(c.rel.friendship, c.rel.romance);
                  const role = getDirectionalFamilyLabel(sim, c.sim, c.rel) ?? tr.rel(status.label);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onOpenContact(c.id)}
                      className="hud-press w-[70px] flex flex-col items-center gap-1 rounded-xl hover:bg-white/8 px-0.5 py-1 cursor-pointer"
                      aria-label={`${c.sim.name}: ${role}`}
                    >
                      <SimPortrait appearance={c.sim.appearance} name={c.sim.name} size={40} />
                      <span className="text-[11px] leading-none font-bold text-white truncate max-w-full">{c.sim.name.split(' ')[0]}</span>
                      <span className="text-[10px] leading-none truncate max-w-full" style={{ color: status.color }}>
                        {role}
                        {c.rel.romance >= 20 ? ' ♥' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      );
  }

  if (section === 'personality') {
    if (onOpenFamilyTree) {
      action = { label: t('familyTree'), run: onOpenFamilyTree };
    }
    const emo = getSimEmotion(sim, dayTime);
    const EmoIcon = EMOTION_ICON[emo.id];
    const moodlets = (sim.moodlets ?? []).filter((m) => m.expiresAtDayTime > dayTime);
    const memories = (sim.memories ?? []).slice(-3).reverse();
    const agingOn = state.agingEnabled ?? DEFAULT_AGING_ENABLED;
    const lifespan = state.lifespan ?? DEFAULT_LIFESPAN;
    const life = getSimLifeProgress(sim, lifespan);
    const stageLabel = tr.lang === 'en' ? life.meta.labelEn : life.meta.label;
    const nextLabel = life.nextStage
      ? tr.lang === 'en'
        ? AGE_STAGE_META[life.nextStage].labelEn
        : AGE_STAGE_META[life.nextStage].label
      : null;

    body = (
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {/* Life stage & aging bar */}
        <div className="col-span-2 flex items-center gap-2.5 pb-1.5 border-b border-white/8">
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
              <span className="font-bold truncate" style={{ color: life.meta.accentColor }}>
                {stageLabel}
              </span>
              <span className="text-[10px] text-slate-400 font-mono-num shrink-0">
                {!agingOn
                  ? tr.lang === 'en'
                    ? 'Aging off'
                    : t('agingOff')
                  : nextLabel
                  ? `${formatDaysLeft(life.remainingDays, tr.lang)} → ${nextLabel}`
                  : `${formatDaysLeft(life.remainingDays, tr.lang)}`}
              </span>
            </div>
            <Bar value={life.percent} color={life.meta.accentColor} low={life.stage === 'elder' && life.isFinalDays} thin />
          </div>
          {life.nextStage && (
            <button
              type="button"
              onClick={() => onCelebrateBirthday(sim.id)}
              title={`${t('birthday')} → ${nextLabel}`}
              className="hud-press h-7 px-2 rounded-lg bg-white/8 hover:bg-amber-400/20 text-amber-200 text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Cake className="w-3 h-3" />
              {t('ageUpShort')}
            </button>
          )}
        </div>

        {sim.ill && (
          <div className="col-span-2 flex items-center gap-2.5 pb-1.5 border-b border-white/8">
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                <span className="font-bold text-rose-300 truncate">
                  {ILLNESSES[sim.ill.id].icon} {ILLNESSES[sim.ill.id].label}
                </span>
                <span className="text-[10px] text-slate-300 font-mono-num shrink-0">{illTimeLeft(sim, dayTime)}</span>
              </div>
              <Bar value={Math.max(3, Math.min(100, ((dayTime - sim.ill.since) / Math.max(1, sim.ill.until - sim.ill.since)) * 100))} color="#fb7185" thin />
            </div>
          </div>
        )}
        {/* Active Pregnancy tracker */}
        {(() => {
          const preg = getPregnancyProgress(sim, dayTime);
          if (!preg) return null;
          return (
            <div className="col-span-2 flex items-center gap-2.5 pb-1.5 border-b border-white/8">
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                  <span className="font-bold text-pink-300 truncate">
                    {sim.pregnancy?.babies === 2 && preg.trimester >= 2 ? L('Двійня', 'Twins') : t('pregnancy')} · {tr.lang === 'en' ? `${t('trimester')} ${preg.trimester}` : `${preg.trimester}-й ${t('trimester')}`}
                  </span>
                  <span className="text-[10px] text-slate-300 font-mono-num shrink-0">
                    {preg.isReadyForBirth ? t('birthNow') : formatDaysLeft(preg.remainingDays, tr.lang)}
                  </span>
                </div>
                <Bar value={preg.percent} color="#f472b6" thin />
              </div>
              {(preg.isReadyForBirth || preg.percent >= 88) && onDeliverBaby && (
                <button
                  type="button"
                  onClick={() => onDeliverBaby(sim.id)}
                  className="hud-press h-7 px-2.5 rounded-lg bg-pink-400 hover:bg-pink-300 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {t('giveBirth')}
                </button>
              )}
            </div>
          );
        })()}

        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: emo.color }}
            >
              <EmoIcon className="w-4 h-4 text-white" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold text-white leading-tight">{L(emo.label, tr.emotion(emo.id))}</div>
              <div className="text-[10px] text-slate-400 leading-tight truncate">{emo.hint}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-slate-200 truncate" title={`${t('aspiration')}: ${sim.aspiration}`}>
              {sim.aspiration}
            </span>
          </div>
        </div>
        <div className="min-w-0 flex flex-wrap content-start gap-1">
          {sim.traits.map((id) => (
            <button
              key={id}
              type="button"
              aria-expanded={trait === id}
              onClick={() => setTrait(trait === id ? null : id)}
              className={`hud-press px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${trait === id ? 'bg-violet-500/45 text-white' : 'bg-violet-500/18 text-violet-200'}`}
            >
              {TRAITS[id]?.icon} {tr.trait(id)}
            </button>
          ))}
          {trait && sim.traits.includes(trait) && <span className="w-full px-0.5 text-[11px] leading-snug text-violet-100">{TRAITS[trait].description}</span>}
          {!isLittleOne(sim) && (
            <span className="w-full px-0.5 text-[11px] leading-snug text-slate-300">
              {L('Любить', 'Likes')}: {getPersonality(sim).likes.map((x) => TOPICS[x][tr.lang].toLowerCase()).join(', ')}
              <span className="text-slate-500"> · {L('не любить', 'dislikes')}: {TOPICS[getPersonality(sim).dislikes][tr.lang].toLowerCase()}</span>
              {sim.knowsDish && <span className="block">{L('Улюблена страва', 'Favourite dish')}: {recipeOf(favoriteDish(sim)).label}</span>}
            </span>
          )}
          {moodlets.map((m) => {
            const I = EMOTION_ICON[m.emotion];
            return (
              <span key={m.id} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/6 text-[10px] text-slate-200">
                <I className="w-3 h-3" />
                {m.label}
              </span>
            );
          })}
        </div>
        {memories.length > 0 && (
          <ul className="col-span-2 space-y-0.5 pt-1 border-t border-white/8" aria-label={t('memories')}>
            {memories.map((m) => (
              <li key={m.id} className="text-[10px] text-slate-300 leading-snug flex gap-1.5">
                <span className="text-slate-500 font-mono-num shrink-0">{m.day}</span>
                <span className="truncate">{m.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (section === 'wishes') body = <WishesPanel sim={sim} state={state} onDropWish={onDropWish} onBuyReward={onBuyReward} />;

  if (section === 'inventory') {
    action = { label: L('Сумка й колекції', 'Bag and collections'), run: onOpenBag };
    const rewards = state.unlockedRewardItemIds.map((id) => CATALOG_MAP[id]).filter(Boolean);
    const s = state.stats;
    const made: Array<[string, number]> = [
      [t('paintings'), s.paintingsCreated],
      [t('meals'), s.mealsCooked],
      [t('plants'), s.plantsTended],
      [t('books'), s.booksRead],
      [t('workouts'), s.workoutsDone],
    ];
    body = (
      <div className="space-y-2">
        {isPupil(sim) && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!onDoHomework || Boolean(sim.school?.homeworkReady)}
              onClick={() => onDoHomework?.(sim.id)}
              className="hud-press min-h-[40px] px-2.5 rounded-xl bg-sky-400/20 text-sky-50 text-[12px] font-bold text-left truncate cursor-pointer disabled:opacity-60"
            >
              📘 {sim.school?.homeworkReady ? L('Уроки зроблено ✓', 'Homework done ✓') : L('Зошит: уроки', 'Notebook: homework')}
            </button>
            <button type="button" onClick={onOpenBag} className="hud-press min-h-[40px] px-2.5 rounded-xl bg-violet-400/20 text-violet-50 text-[12px] font-bold text-left truncate cursor-pointer">
              🧪 {L('Проєкт', 'Project')}{sim.school?.projectKind ? ` · ${sim.school.projectProgress}%` : ''}
            </button>
          </div>
        )}
        {mobile ? (
          <div className="space-y-1.5">
            <div className="rounded-xl bg-white/5 px-2.5 py-1.5 flex items-center gap-2 min-w-0" title={t('carrying')}>
              <Hand className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[11px] font-semibold text-white truncate">
                {sim.carryingProp === 'ingredients'
                  ? t('ingredients')
                  : sim.carryingProp === 'plate'
                  ? t('plate')
                  : t('nothingCarried')}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {made.map(([label, n]) => (
                <div key={label} className="rounded-xl bg-white/5 py-1 text-center min-w-0" title={label}>
                  <div className="text-[13px] font-extrabold text-white font-mono-num leading-none">{n}</div>
                  <div className="text-[9px] text-slate-400 truncate px-0.5 mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[1.9fr_repeat(5,1fr)] gap-1.5">
            <div className="rounded-xl bg-white/5 px-2 py-1 flex items-center gap-1.5 min-w-0" title={t('carrying')}>
              <Hand className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[10px] font-semibold text-white leading-tight line-clamp-2">
                {sim.carryingProp === 'ingredients'
                  ? t('ingredients')
                  : sim.carryingProp === 'plate'
                  ? t('plate')
                  : t('nothingCarried')}
              </span>
            </div>
            {made.map(([label, n]) => (
              <div key={label} className="rounded-xl bg-white/5 py-1 text-center min-w-0" title={label}>
                <div className="text-[13px] font-extrabold text-white font-mono-num leading-none">{n}</div>
                <div className="text-[9px] text-slate-400 truncate px-0.5 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 min-h-[32px]">
          <Gift className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-label={t('rewardItems')} />
          {rewards.length === 0 ? (
            <span className="text-[10px] text-slate-500">{t('noRewardItems')}</span>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto thin-scroll">
              {rewards.map((item) => (
                <span
                  key={item.id}
                  className="w-8 h-8 shrink-0 rounded-lg bg-white/6 flex items-center justify-center"
                  title={item.name}
                >
                  <FurnitureIcon catalogId={item.id} color={item.defaultColor} className="w-6 h-6" />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Every section follows the height the player set; tall content scrolls. Never taller than the screen allows
  const panelHeight = fixedLow
    ? mobile
      ? 154
      : PANEL_MIN_H
    : Math.min(section === 'wishes' ? Math.max(height, 236) : height, Math.max(PANEL_MIN_H, window.innerHeight / hudScale - (mobile ? 190 : 90)));

  return (
    <section
      className="relative flex flex-col overflow-hidden"
      style={{ width, height: panelHeight }}
      aria-label={t(section)}
    >
      {!fixedLow && (
        <button
          type="button"
          onPointerDown={onGripDown}
          onPointerMove={onGripMove}
          onPointerUp={onGripUp}
          onPointerCancel={() => (drag.current = null)}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 flex items-start justify-center pt-1.5 cursor-ns-resize touch-none"
          aria-label={`${t('panelHeight')} (${PANEL_MIN_H}–${PANEL_MAX_H})`}
          title={t('panelHeight')}
        >
          <span className="block w-9 h-1 rounded-full bg-white/25" />
        </button>
      )}
      <header className={`flex items-center justify-between gap-2 ${mobile ? 'pl-3.5 pr-1.5 pt-1.5 h-7' : 'pl-4 pr-2 pt-1.5 h-6'} shrink-0`}>
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          {section === 'relationships' && <Heart className="w-3 h-3 text-pink-400" />}
          {pupilStage === 'child' || pupilStage === 'teen' ? t('school') : pupilStage && isLittleOne(sim) ? t('care') : t(section)}
        </h2>
        <div className="flex items-center gap-1">
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.run}
              className="hud-press h-6 px-2 rounded-full text-[10px] font-semibold text-amber-200 bg-amber-400/12 hover:bg-amber-400/22 flex items-center gap-0.5 cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}
          {action && (
            <button
              type="button"
              onClick={action.run}
              className="hud-press h-6 px-2 rounded-full text-[10px] font-semibold text-slate-300 hover:text-white hover:bg-white/8 flex items-center gap-0.5 cursor-pointer"
            >
              {action.label}
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="hud-press w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              aria-label={t('collapsePanel')}
              title={t('collapsePanel')}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>
      <div
        key={section}
        className={`hud-fade flex-1 min-h-0 ${mobile ? 'px-3.5 pt-1.5 pb-2.5' : 'px-4 pt-1 pb-2.5'} ${
          section === 'needs' ? 'overflow-hidden' : 'overflow-y-auto thin-scroll'
        }`}
      >
        {body}
      </div>
    </section>
  );
};
