import React from 'react';
import {
  Award,
  Briefcase,
  ChevronRight,
  Clock,
  Gift,
  Hand,
  Heart,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CATALOG_MAP, NEED_META, SKILL_META } from '../../data/catalog';
import {
  getCareerDef,
  getCareerLevelDef,
  getRelationship,
  getRelationshipStatus,
  getSimEmotion,
} from '../../engine/gameLogic';
import { GameState, NeedKey, SimCharacter, SkillKey } from '../../types/game';
import { FurnitureIcon } from '../../components/FurnitureIcon';
import { HudSection } from '../uiPrefs';
import { useT } from '../i18n';
import { EMOTION_ICON, SimPortrait } from './SimPortrait';

interface Props {
  section: HudSection;
  sim: SimCharacter;
  state: GameState;
  dayTime: number;
  onClose: () => void;
  onOpenSkillsDrawer: () => void;
  onOpenSocialDrawer: () => void;
  onGoToWork: (simId: string) => void;
  onSelectSim: (id: string) => void;
}

const pad = (h: number) => `${String(h).padStart(2, '0')}:00`;

const Bar: React.FC<{ value: number; color: string; low?: boolean }> = ({ value, color, low }) => (
  <span className="block h-2 rounded-full bg-white/10 overflow-hidden">
    <span
      className="block h-full rounded-full transition-[width] duration-300"
      style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: low ? '#ef4444' : color }}
    />
  </span>
);

const SectionLink: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="hud-press mt-2 w-full min-h-[40px] rounded-xl bg-white/6 hover:bg-white/12 text-[12px] font-semibold text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
  >
    {label}
    <ChevronRight className="w-3.5 h-3.5" />
  </button>
);

/** Compact card with one information section about the active Sim. Only one is open at a time. */
export const SimInfoPanel: React.FC<Props> = ({
  section,
  sim,
  state,
  dayTime,
  onClose,
  onOpenSkillsDrawer,
  onOpenSocialDrawer,
  onGoToWork,
  onSelectSim,
}) => {
  const tr = useT();
  const { t } = tr;
  const title = t(section);

  let body: React.ReactNode = null;

  if (section === 'needs') {
    body = (
      <div className="grid grid-cols-1 gap-2">
        {(Object.keys(NEED_META) as NeedKey[]).map((key) => {
          const val = Math.round(sim.needs[key] ?? 85);
          const low = val < 30;
          return (
            <div key={key} className="grid grid-cols-[88px_1fr_28px] items-center gap-2">
              <span className={`text-[12px] truncate ${low ? 'text-rose-300 font-semibold' : 'text-slate-300'}`}>
                {tr.need(key)}
              </span>
              <Bar value={val} color={NEED_META[key].color} low={low} />
              <span className="text-[11px] text-right text-slate-400 font-mono-num">{val}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (section === 'skills') {
    const skills = (Object.keys(SKILL_META) as SkillKey[])
      .map((k) => ({ k, ...sim.skills[k] }))
      .sort((a, b) => b.level - a.level || b.xp - a.xp);
    body = (
      <>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {skills.map((s) => (
            <div key={s.k} className="min-w-0">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-slate-200 truncate">{tr.skill(s.k)}</span>
                <span className="text-slate-400 font-mono-num shrink-0">
                  {s.level}
                  <span className="text-slate-600">/10</span>
                </span>
              </div>
              <span className="mt-1 flex gap-[2px]" aria-label={`${t('level')} ${s.level}`}>
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className="h-1.5 flex-1 rounded-full"
                    style={{
                      backgroundColor:
                        i < s.level
                          ? SKILL_META[s.k].color
                          : i === s.level
                          ? `color-mix(in srgb, ${SKILL_META[s.k].color} ${Math.round(s.xp)}%, rgba(255,255,255,0.1))`
                          : 'rgba(255,255,255,0.1)',
                    }}
                  />
                ))}
              </span>
            </div>
          ))}
        </div>
        <SectionLink label={t('more')} onClick={onOpenSkillsDrawer} />
      </>
    );
  }

  if (section === 'career') {
    const career = getCareerDef(sim.careerId);
    const tier = getCareerLevelDef(sim.careerId, sim.careerLevel);
    const next = career.levels[sim.careerLevel] ?? null;
    const isChild = sim.appearance.ageGroup === 'child';
    const atWork = sim.currentAction?.hobbyKind === 'work_shift';
    const perf = Math.round(sim.careerPerformance ?? 0);
    const skillNow = sim.skills[career.primarySkill]?.level ?? 1;
    body = (
      <div className="space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-emerald-500/18 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5 text-emerald-300" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] text-emerald-300 truncate">
              {career.name} · {t('levelShort')} {sim.careerLevel}/{career.levels.length}
            </div>
            <div className="text-[15px] font-extrabold text-white leading-tight truncate">{tier.title}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl bg-white/5 px-2.5 py-1.5">
            <div className="text-slate-400 text-[11px]">{t('salary')}</div>
            <div className="font-bold text-amber-300 font-mono-num">§{tier.salary}</div>
          </div>
          <div className="rounded-xl bg-white/5 px-2.5 py-1.5">
            <div className="text-slate-400 text-[11px] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {t('schedule')}
            </div>
            <div className="font-bold text-slate-100 font-mono-num">
              {pad(career.shiftStart)}–{pad(career.shiftEnd)}
            </div>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span>{t('performance')}</span>
            <span className="font-mono-num">{perf}%</span>
          </div>
          <Bar value={perf} color="#34d399" />
        </div>
        <div className="rounded-xl bg-white/5 px-2.5 py-2 text-[12px]">
          {next ? (
            <>
              <div className="text-[11px] text-slate-400">{t('nextPromotion')}</div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white truncate">{next.title}</span>
                <span className="text-amber-300 font-mono-num shrink-0">§{next.salary}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {tr.skill(career.primarySkill)}: {skillNow}/{next.reqSkillLevel}
                {skillNow >= next.reqSkillLevel ? ' ✓' : ''}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
              <Star className="w-4 h-4" />
              {t('topOfCareer')}
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={isChild || atWork}
          onClick={() => onGoToWork(sim.id)}
          className={`hud-press w-full min-h-[44px] rounded-xl text-[13px] font-bold flex items-center justify-center gap-2 ${
            isChild || atWork
              ? 'bg-white/8 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          {isChild ? t('childStudies') : atWork ? t('atWork') : t('goToWork')}
        </button>
      </div>
    );
  }

  if (section === 'relationships') {
    const family = state.sims.filter((s) => !s.isVisitor && s.id !== sim.id);
    const visitors = state.sims.filter((s) => s.isVisitor && s.id !== sim.id);
    const rows = [...family, ...visitors].map((other) => {
      const rel = getRelationship(state.relationships, sim.id, other.id);
      return { other, rel, status: getRelationshipStatus(rel.friendship, rel.romance) };
    });
    const friends = [...state.friends].sort((a, b) => b.friendship - a.friendship);
    body = (
      <div className="space-y-2.5">
        {rows.length === 0 && friends.length === 0 && (
          <div className="text-[12px] text-slate-400 text-center py-3">{t('noRelations')}</div>
        )}
        {rows.length > 0 && (
          <div className="space-y-1.5">
            {rows.map(({ other, rel, status }) => (
              <button
                key={other.id}
                type="button"
                onClick={() => !other.isVisitor && onSelectSim(other.id)}
                className="hud-press w-full flex items-center gap-2.5 rounded-xl bg-white/4 hover:bg-white/8 px-2 py-1.5 text-left cursor-pointer"
                aria-label={`${t('switchTo')}: ${other.name}`}
              >
                <SimPortrait appearance={other.appearance} name={other.name} size={36} />
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-white truncate">{other.name.split(' ')[0]}</span>
                    <span className="text-[11px] font-semibold shrink-0" style={{ color: status.color }}>
                      {other.isVisitor ? t('visitor') : tr.rel(status.label)}
                    </span>
                  </span>
                  <span className="mt-1 grid grid-cols-2 gap-1.5">
                    <span title={`${t('friendship')} ${Math.round(rel.friendship)}`}>
                      <Bar value={(rel.friendship + 100) / 2} color="#34d399" />
                    </span>
                    <span title={`${t('romance')} ${Math.round(rel.romance)}`}>
                      <Bar value={rel.romance} color="#f472b6" />
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        {friends.length > 0 && (
          <div>
            <div className="text-[11px] text-slate-400 mb-1.5">{t('friends')}</div>
            <div className="flex gap-2 overflow-x-auto thin-scroll pb-1">
              {friends.map((f) => (
                <div key={f.id} className="flex flex-col items-center gap-1 w-[54px] shrink-0" title={f.name}>
                  <SimPortrait appearance={f.appearance} name={f.name} size={42} />
                  <span className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                    <span className="block h-full bg-emerald-400" style={{ width: `${f.friendship}%` }} />
                  </span>
                  <span className="text-[10px] text-slate-300 truncate max-w-full">{f.name.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-3 text-[10px] text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {t('friendship')}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="w-2.5 h-2.5 text-pink-400" />
            {t('romance')}
          </span>
        </div>
        <SectionLink label={t('community')} onClick={onOpenSocialDrawer} />
      </div>
    );
  }

  if (section === 'personality') {
    const emo = getSimEmotion(sim, dayTime);
    const EmoIcon = EMOTION_ICON[emo.id];
    const moodlets = (sim.moodlets ?? []).filter((m) => m.expiresAtDayTime > dayTime);
    const memories = (sim.memories ?? []).slice(-3).reverse();
    body = (
      <div className="space-y-2.5">
        <div className="flex items-center gap-3 rounded-xl px-2.5 py-2" style={{ backgroundColor: `${emo.color}22` }}>
          <span
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: emo.color }}
          >
            <EmoIcon className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <div className="text-[14px] font-extrabold text-white">{tr.emotion(emo.id)}</div>
            <div className="text-[11px] text-slate-300 leading-snug">{emo.hint}</div>
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 mb-1">{t('traits')}</div>
          <div className="flex flex-wrap gap-1.5">
            {sim.traits.map((tr0) => (
              <span key={tr0} className="px-2.5 py-1 rounded-full bg-violet-500/18 text-violet-200 text-[11px] font-semibold">
                {tr.trait(tr0)}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-start gap-2 text-[12px]">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span className="text-slate-200">
            <span className="text-slate-400">{t('aspiration')}: </span>
            {sim.aspiration}
          </span>
        </div>
        {moodlets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {moodlets.map((m) => {
              const I = EMOTION_ICON[m.emotion];
              return (
                <span key={m.id} className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/6 text-[11px] text-slate-200">
                  <I className="w-3 h-3" />
                  {m.label}
                </span>
              );
            })}
          </div>
        )}
        {memories.length > 0 && (
          <div>
            <div className="text-[11px] text-slate-400 mb-1">{t('memories')}</div>
            <ul className="space-y-1">
              {memories.map((m) => (
                <li key={m.id} className="text-[11px] text-slate-300 leading-snug flex gap-1.5">
                  <span className="text-slate-500 font-mono-num shrink-0">{m.day}</span>
                  <span className="line-clamp-2">{m.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (section === 'inventory') {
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
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-2.5 py-2">
          <span className="w-9 h-9 rounded-xl bg-amber-500/18 flex items-center justify-center shrink-0">
            <Hand className="w-4.5 h-4.5 text-amber-300" />
          </span>
          <div className="text-[12px]">
            <div className="text-[11px] text-slate-400">{t('carrying')}</div>
            <div className="font-semibold text-white">
              {sim.carryingProp === 'ingredients'
                ? t('ingredients')
                : sim.carryingProp === 'plate'
                ? t('plate')
                : t('nothingCarried')}
            </div>
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
            <Gift className="w-3 h-3" />
            {t('rewardItems')}
          </div>
          {rewards.length === 0 ? (
            <div className="text-[11px] text-slate-500">{t('noRewardItems')}</div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {rewards.map((item) => (
                <div
                  key={item.id}
                  className="aspect-square rounded-xl bg-white/6 flex items-center justify-center"
                  title={item.name}
                >
                  <FurnitureIcon catalogId={item.id} color={item.defaultColor} className="w-7 h-7" />
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
            <Award className="w-3 h-3" />
            {t('created')}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {made.map(([label, n]) => (
              <div key={label} className="rounded-xl bg-white/5 py-1.5 text-center" title={label}>
                <div className="text-[14px] font-extrabold text-white font-mono-num">{n}</div>
                <div className="text-[9px] text-slate-400 truncate px-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="hud-panel hud-pop rounded-[24px] w-[300px] max-h-[min(440px,calc(100vh-200px))] flex flex-col overflow-hidden">
      <header className="flex items-center justify-between pl-4 pr-1.5 pt-1.5">
        <h2 className="text-[13px] font-extrabold text-white tracking-wide">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="hud-press w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          aria-label={t('close')}
        >
          <X className="w-4 h-4" />
        </button>
      </header>
      <div className="px-4 pb-4 overflow-y-auto thin-scroll">{body}</div>
    </section>
  );
};
