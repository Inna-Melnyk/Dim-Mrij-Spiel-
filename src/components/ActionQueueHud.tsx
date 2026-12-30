import React from 'react';
import {
  Armchair,
  Baby,
  Bath,
  Bed,
  BookOpen,
  Briefcase,
  Cake,
  ChefHat,
  Coffee,
  Droplets,
  Dumbbell,
  Flower2,
  Footprints,
  Gamepad2,
  GraduationCap,
  Guitar,
  Heart,
  LucideIcon,
  Mail,
  MessageCircle,
  Monitor,
  Music,
  Palette,
  PenLine,
  Wrench,
  Piano,
  ShowerHead,
  Sofa,
  Sparkles,
  Sprout,
  Store,
  Telescope,
  Toilet,
  Trash2,
  Tv,
  Utensils,
  Waves,
} from 'lucide-react';
import { HouseLayout, SimAction, SimCharacter } from '../types/game';

const BY_CATALOG: Record<string, LucideIcon> = {
  sofa_modern: Sofa,
  sofa_lshape: Sofa,
  armchair_fjord: Armchair,
  outdoor_bench: Armchair,
  sun_lounger: Armchair,
  bed_double: Bed,
  bed_single: Bed,
  bed_child: Bed,
  shower_cabin: ShowerHead,
  bathtub_spa: Bath,
  vanity_sink: Droplets,
  kitchen_sink: Droplets,
  toilet_modern: Toilet,
  desk_computer: Monitor,
  decor_computer: Monitor,
  decor_laptop: Monitor,
  tv_console: Tv,
  tv_wall: Tv,
  bookshelf_tall: BookOpen,
  office_shelf: BookOpen,
  coffee_bar: Coffee,
  guitar_stand: Guitar,
  piano_grand: Piano,
  music_speaker: Music,
  treadmill_pro: Dumbbell,
  yoga_mat: Flower2,
  outdoor_pool: Waves,
  pool_ladder: Waves,
  pool_board: Waves,
  pool_slide: Waves,
  pool_ring: Waves,
  pool_mattress: Waves,
  pool_ball: Waves,
  mailbox: Mail,
  trash_container: Trash2,
  easel_art: Palette,
  baby_bassinet: Baby,
  baby_crib: Bed,
  toddler_potty: Toilet,
  toddler_blocks: Gamepad2,
  school_desk: GraduationCap,
};

const BY_ANIMATION: Partial<Record<SimAction['animation'], LucideIcon>> = {
  sleep: Bed,
  sit: Armchair,
  cook: ChefHat,
  eat: Utensils,
  type: Monitor,
  paint: Palette,
  workout: Dumbbell,
  talk: MessageCircle,
  hug: Heart,
  flirt: Heart,
  argue: MessageCircle,
  wash: ShowerHead,
  garden: Sprout,
  play: Gamepad2,
  dance: Music,
  swim: Waves,
  meditate: Flower2,
  stargaze: Telescope,
  walk: Footprints,
};

/** Picks a small pictogram for what the Sim is doing: food, computer, chair, sofa, bed, shower, work… */
export function getActionIcon(action: SimAction, house: HouseLayout): LucideIcon {
  if (action.hobbyKind === 'daycare' || action.hobbyKind === 'escort' || action.hobbyKind === 'escorted' || action.hobbyKind === 'baby_care' || action.hobbyKind === 'teach_toddler' || (action.hobbyKind === 'toddler_lesson' && !action.toddlerSkill)) return Baby;
  if (action.hobbyKind === 'toddler_practice' || action.hobbyKind === 'toddler_lesson') {
    if (action.toddlerSkill === 'potty') return Toilet;
    if (action.toddlerSkill === 'walking') return Footprints;
    if (action.toddlerSkill === 'talking') return MessageCircle;
    return Gamepad2;
  }
  if (action.hobbyKind === 'blow_candles' || action.recipeId === 'birthday_cake') return Cake;
  if (
    action.hobbyKind === 'school_day' ||
    action.hobbyKind === 'do_homework' ||
    action.hobbyKind === 'school_project' ||
    action.hobbyKind === 'help_homework' ||
    action.hobbyKind === 'mentor' ||
    action.hobbyKind === 'pupil' ||
    /^(book|course)_/.test(action.id)
  ) {
    return GraduationCap;
  }
  if (action.hobbyKind === 'work_shift' || action.hobbyKind === 'part_time_shift') return Briefcase;
  if (action.isWalkOnly || action.teenTrip) return Footprints;
  if (action.hobbyKind === 'eat_meal' || action.hobbyKind === 'serve_meal') return Utensils;
  if (action.hobbyKind?.startsWith('cook')) return ChefHat;
  if (/^biz_(tend|serve)/.test(action.id)) return Store;
  if (action.craft || action.id.startsWith('repair_')) return Wrench;
  if (action.hobbyKind === 'writing') return PenLine;
  if (action.hobbyKind === 'code_project') return Monitor;
  if (action.hobbyKind === 'paint_easel') return Palette;
  if (action.hobbyKind?.includes('garden')) return Sprout;
  // Watching TV: the Sim sits on a sofa but looks at the TV
  const lookAt = action.lookAtFurnitureId
    ? house.furniture.find((f) => f.instanceId === action.lookAtFurnitureId)
    : undefined;
  if (lookAt?.catalogId.startsWith('tv_')) return Tv;
  const furn = action.furnitureId ? house.furniture.find((f) => f.instanceId === action.furnitureId) : undefined;
  if (furn && action.animation !== 'eat' && BY_CATALOG[furn.catalogId]) return BY_CATALOG[furn.catalogId];
  return BY_ANIMATION[action.animation] ?? Sparkles;
}

function getProgressPct(action: SimAction, house: HouseLayout): number {
  const furn = action.furnitureId ? house.furniture.find((f) => f.instanceId === action.furnitureId) : undefined;
  if (action.hobbyKind === 'paint_easel' && furn?.easelState) return Math.round(furn.easelState.progress);
  if (action.hobbyKind === 'code_project' && furn?.computerState) return Math.round(furn.computerState.progress);
  if (action.durationSec <= 0) return 0;
  return Math.min(100, Math.round((action.elapsedSec / action.durationSec) * 100));
}

interface Props {
  sim: SimCharacter;
  house: HouseLayout;
  onCancelCurrent: () => void;
  onCancelQueued: (actionId: string) => void;
}

const RING_R = 25;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Compact action HUD: the current action is a round pictogram with a progress ring that fills up;
 * the next actions are smaller pictograms underneath. Tap a pictogram to cancel that action.
 */
export const ActionQueueHud: React.FC<Props> = ({ sim, house, onCancelCurrent, onCancelQueued }) => {
  const cur = sim.currentAction;
  const queue = sim.actionQueue ?? [];
  if (!cur && queue.length === 0) return null;

  const isWalking =
    Boolean(cur) &&
    ((sim.path?.length ?? 0) > 0 || Math.hypot(sim.targetX - sim.x, sim.targetZ - sim.z) > 0.2);
  const pct = cur && !isWalking ? getProgressPct(cur, house) : 0;
  const CurIcon = cur ? getActionIcon(cur, house) : null;

  return (
    <aside className="fixed top-16 sm:top-3 left-3 z-20 flex flex-col items-start gap-1.5" aria-label="Дії персонажа">
      {cur && CurIcon && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancelCurrent}
            className="relative w-[58px] h-[58px] shrink-0 rounded-full bg-[#101a19]/95 border border-white/12 shadow-xl flex items-center justify-center cursor-pointer group"
            title={`${cur.label} — торкніться, щоб скасувати`}
            aria-label={`${cur.label}. Скасувати`}
          >
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 58 58" aria-hidden="true">
              <circle cx="29" cy="29" r={RING_R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
              <circle
                cx="29"
                cy="29"
                r={RING_R}
                fill="none"
                stroke="#34d399"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - pct / 100)}
                className="transition-[stroke-dashoffset] duration-200"
              />
            </svg>
            <CurIcon
              className={`w-6 h-6 text-emerald-100 group-hover:text-rose-200 ${isWalking ? 'animate-pulse' : ''}`}
            />
          </button>
          <span className="max-w-[150px] px-2 py-0.5 rounded-full bg-[#101a19]/80 text-[10px] text-slate-200 truncate">
            {sim.waitsFor === cur.id ? 'Чекає: зайнято' : isWalking ? `Йде: ${cur.label}` : cur.label}
          </span>
        </div>
      )}

      {queue.slice(0, 5).map((qa) => {
        const Icon = getActionIcon(qa, house);
        return (
          <button
            key={qa.id}
            type="button"
            onClick={() => onCancelQueued(qa.id)}
            className="ml-[11px] w-9 h-9 rounded-full bg-[#101a19]/90 border border-white/12 shadow-lg flex items-center justify-center text-slate-300 hover:text-rose-200 hover:border-rose-400/50 cursor-pointer"
            title={`${qa.label} — торкніться, щоб прибрати з черги`}
            aria-label={`${qa.label}. Прибрати з черги`}
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}
      {queue.length > 5 && (
        <span className="ml-[11px] w-9 py-0.5 rounded-full bg-[#101a19]/90 text-center text-[10px] font-bold text-slate-200 font-mono-num">
          +{queue.length - 5}
        </span>
      )}
    </aside>
  );
};
