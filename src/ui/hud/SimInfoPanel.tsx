import React, { useRef } from 'react';
import { Briefcase, ChevronRight, Clock, Gift, Hand, Heart, Sparkles, Star } from 'lucide-react';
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
import { HudSection, PANEL_MAX_H, PANEL_MIN_H } from '../uiPrefs';
import { useT } from '../i18n';
import { EMOTION_ICON, SimPortrait } from './SimPortrait';

interface Props {
  section: HudSection;
  sim: SimCharacter;
  state: GameState;
  dayTime: number;
  width: string;
  height: number;
  hudScale: number;
  onResize: (h: number) => void;
  onOpenSkillsDrawer: () => void;
  onOpenSocialDrawer: () => void;
  onGoToWork: (simId: string) => void;
  onSelectSim: (id: string) => void;
}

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
  onResize,
  onOpenSkillsDrawer,
  onOpenSocialDrawer,
  onGoToWork,
  onSelectSim,
}) => {
  const tr = useT();
  const { t } = tr;
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  // Needs always fit the low panel and never grow; the other sections share the adjustable height
  const fixedLow = section === 'needs';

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
    if (d && !d.moved) onResize(height > PANEL_MIN_H + 20 ? PANEL_MIN_H : 240);
  };

  let action: { label: string; run: () => void } | null = null;
  let body: React.ReactNode = null;

  if (section === 'needs') {
    body = (
      <div className="grid grid-cols-2 gap-x-5 gap-y-[6px]">
        {(Object.keys(NEED_META) as NeedKey[]).map((key) => {
          const val = Math.round(sim.needs[key] ?? 85);
          const low = val < 30;
          return (
            <div key={key} className="grid grid-cols-[84px_1fr_22px] items-center gap-2 h-[13px]">
              <span className={`text-[11px] leading-none truncate ${low ? 'text-rose-300 font-semibold' : 'text-slate-300'}`}>
                {tr.need(key)}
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
    const skills = (Object.keys(SKILL_META) as SkillKey[])
      .map((k) => ({ k, ...sim.skills[k] }))
      .sort((a, b) => b.level - a.level || b.xp - a.xp);
    body = (
      <div className="grid grid-cols-4 gap-x-3 gap-y-2.5">
        {skills.map((s) => (
          <div key={s.k} className="min-w-0">
            <div className="flex items-center justify-between text-[11px] leading-none">
              <span className="text-slate-200 truncate">{tr.skill(s.k)}</span>
              <span className="text-slate-400 font-mono-num shrink-0 ml-1">{s.level}</span>
            </div>
            <span className="mt-1.5 flex gap-[2px]" aria-label={`${t('level')} ${s.level}/10`}>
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
      <div className="grid grid-cols-2 gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold text-white leading-tight truncate">{tier.title}</div>
              <div className="text-[10px] text-emerald-300 truncate">
                {career.name} · {t('levelShort')} {sim.careerLevel}/{career.levels.length}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="font-bold text-amber-300 font-mono-num" title={t('salary')}>
              §{tier.salary}
            </span>
            <span className="flex items-center gap-1 text-slate-300 font-mono-num" title={t('schedule')}>
              <Clock className="w-3 h-3" />
              {pad(career.shiftStart)}–{pad(career.shiftEnd)}
            </span>
          </div>
          <div title={`${t('performance')} ${perf}%`}>
            <Bar value={perf} color="#34d399" />
          </div>
        </div>
        <div className="min-w-0 flex flex-col gap-1.5">
          {next ? (
            <div className="text-[11px] leading-tight min-w-0" title={t('nextPromotion')}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white truncate">
                  <span className="text-slate-500">↑ </span>
                  {next.title}
                </span>
                <span className="text-amber-300 font-mono-num shrink-0">§{next.salary}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                {tr.skill(career.primarySkill)} {skillNow}/{next.reqSkillLevel}
                {skillNow >= next.reqSkillLevel ? ' ✓' : ''}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-200 font-semibold">
              <Star className="w-3.5 h-3.5" />
              {t('topOfCareer')}
            </div>
          )}
          <button
            type="button"
            disabled={isChild || atWork}
            onClick={() => onGoToWork(sim.id)}
            className={`hud-press w-full min-h-[30px] rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 ${
              isChild || atWork
                ? 'bg-white/8 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            {isChild ? t('childStudies') : atWork ? t('atWork') : t('goToWork')}
          </button>
        </div>
      </div>
    );
  }

  if (section === 'relationships') {
    action = { label: t('community'), run: onOpenSocialDrawer };
    const others = state.sims.filter((s) => s.id !== sim.id);
    const rows = others.map((other) => {
      const rel = getRelationship(state.relationships, sim.id, other.id);
      return { other, rel, status: getRelationshipStatus(rel.friendship, rel.romance) };
    });
    const friends = [...state.friends].sort((a, b) => b.friendship - a.friendship);
    body =
      rows.length === 0 && friends.length === 0 ? (
        <div className="text-[12px] text-slate-400 text-center py-2">{t('noRelations')}</div>
      ) : (
        <div className="flex gap-1.5 overflow-x-auto thin-scroll pb-1">
          {rows.map(({ other, rel, status }) => (
            <button
              key={other.id}
              type="button"
              onClick={() => !other.isVisitor && onSelectSim(other.id)}
              className="hud-press w-[78px] shrink-0 flex flex-col items-center gap-1 rounded-xl bg-white/5 hover:bg-white/10 px-1.5 py-1 cursor-pointer"
              aria-label={`${other.name}: ${other.isVisitor ? t('visitor') : tr.rel(status.label)}`}
              title={`${other.name} · ${other.isVisitor ? t('visitor') : tr.rel(status.label)} · ${t('friendship')} ${Math.round(rel.friendship)} · ${t('romance')} ${Math.round(rel.romance)}`}
            >
              <SimPortrait appearance={other.appearance} name={other.name} size={34} />
              <span className="text-[10px] leading-none font-bold truncate max-w-full" style={{ color: status.color }}>
                {other.name.split(' ')[0]}
              </span>
              <span className="w-full space-y-[3px]">
                <Bar value={(rel.friendship + 100) / 2} color="#34d399" thin />
                <Bar value={rel.romance} color="#f472b6" thin />
              </span>
            </button>
          ))}
          {rows.length > 0 && friends.length > 0 && (
            <span className="w-px shrink-0 self-stretch my-2 bg-white/10" aria-hidden="true" />
          )}
          {friends.map((f) => (
            <div
              key={f.id}
              className="w-[62px] shrink-0 flex flex-col items-center gap-1 px-1 py-1"
              title={`${f.name} · ${t('friendship')} ${f.friendship}`}
            >
              <SimPortrait appearance={f.appearance} name={f.name} size={34} />
              <span className="text-[10px] leading-none text-slate-300 truncate max-w-full">{f.name.split(' ')[0]}</span>
              <span className="w-full">
                <Bar value={f.friendship} color="#34d399" thin />
              </span>
            </div>
          ))}
        </div>
      );
  }

  if (section === 'personality') {
    const emo = getSimEmotion(sim, dayTime);
    const EmoIcon = EMOTION_ICON[emo.id];
    const moodlets = (sim.moodlets ?? []).filter((m) => m.expiresAtDayTime > dayTime);
    const memories = (sim.memories ?? []).slice(-3).reverse();
    body = (
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: emo.color }}
            >
              <EmoIcon className="w-4 h-4 text-white" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold text-white leading-tight">{tr.emotion(emo.id)}</div>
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
            <span key={id} className="px-2 py-0.5 rounded-full bg-violet-500/18 text-violet-200 text-[10px] font-semibold">
              {tr.trait(id)}
            </span>
          ))}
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
      <div className="space-y-2">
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

  return (
    <section
      className="hud-panel relative rounded-[22px] flex flex-col overflow-hidden"
      style={{ width, height: fixedLow ? PANEL_MIN_H : height }}
      aria-label={t(section)}
    >
      {!fixedLow && (
        <button
          type="button"
          onPointerDown={onGripDown}
          onPointerMove={onGripMove}
          onPointerUp={onGripUp}
          onPointerCancel={() => (drag.current = null)}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-5 flex items-start justify-center pt-1.5 cursor-ns-resize touch-none"
          aria-label={`${t('panelHeight')} (${PANEL_MIN_H}–${PANEL_MAX_H})`}
          title={t('panelHeight')}
        >
          <span className="block w-9 h-1 rounded-full bg-white/25" />
        </button>
      )}
      <header className="flex items-center justify-between gap-2 pl-4 pr-2 pt-1.5 h-6 shrink-0">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          {section === 'relationships' && <Heart className="w-3 h-3 text-pink-400" />}
          {t(section)}
        </h2>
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
      </header>
      <div
        key={section}
        className={`hud-fade flex-1 min-h-0 px-4 pt-1 pb-2.5 ${
          section === 'needs' ? 'overflow-hidden' : 'overflow-y-auto thin-scroll'
        }`}
      >
        {body}
      </div>
    </section>
  );
};
