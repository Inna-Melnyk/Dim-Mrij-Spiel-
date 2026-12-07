import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { CornerUpLeft, Lock, X } from 'lucide-react';

/**
 * Round interaction menu: short action "pills" laid out in a ring around what was clicked.
 * A node with children opens a sub-ring (categories, "More…"); the centre button goes back or closes.
 */
export type PieTone = 'default' | 'romantic' | 'funny' | 'conflict' | 'money' | 'build' | 'danger' | 'skill';

export interface PieNode {
  id: string;
  label: string;
  /** Small text after the label: a duration, a price, a lock reason. */
  hint?: string;
  /** Longer tooltip (effects, details). */
  title?: string;
  icon?: string;
  tone?: PieTone;
  /** When set, the pill is greyed out and shows this reason. */
  locked?: string;
  onSelect?: () => void;
  children?: PieNode[];
}

interface PieMenuProps {
  x: number;
  y: number;
  title: string;
  /** One short status line under the title (progress, relationship…). */
  info?: string;
  infoColor?: string;
  nodes: PieNode[];
  onClose: () => void;
}

const PAGE_SIZE = 6;
const PILL_MAX_W = 220;

/** More than 6 actions: show 5 and put the rest behind "Ще…" (recursively). */
function paginate(nodes: PieNode[]): PieNode[] {
  if (nodes.length <= PAGE_SIZE) return nodes;
  return [
    ...nodes.slice(0, PAGE_SIZE - 1),
    { id: '__more', label: 'Ще…', tone: 'default', children: nodes.slice(PAGE_SIZE - 1) },
  ];
}

const TONE_CLASS: Record<PieTone, string> = {
  default: 'bg-white text-slate-800 border-teal-100 hover:bg-teal-50',
  skill: 'bg-white text-slate-800 border-sky-200 hover:bg-sky-50',
  romantic: 'bg-pink-50 text-pink-900 border-pink-200 hover:bg-pink-100',
  funny: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
  conflict: 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100',
  money: 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100',
  build: 'bg-slate-800 text-amber-100 border-amber-400/60 hover:bg-slate-700',
  danger: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50',
};

export default function PieMenu({ x, y, title, info, infoColor, nodes, onClose }: PieMenuProps) {
  const [stack, setStack] = useState<PieNode[]>([]);
  const [shown, setShown] = useState(false);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);

  useEffect(() => {
    const onResize = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack.length) {
        // Step back one ring instead of letting the app close the whole menu
        e.stopImmediatePropagation();
        setStack((s) => s.slice(0, -1));
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [stack.length, onClose]);

  // Re-run the "fly out" animation on every ring change
  const level = stack.length ? stack[stack.length - 1] : null;
  useLayoutEffect(() => {
    setShown(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(id);
  }, [level]);

  const ring = useMemo(() => paginate(level?.children ?? nodes), [level, nodes]);

  // Geometry: an ellipse that always fits on screen
  const narrow = vw < 560;
  const pillMax = narrow ? Math.min(PILL_MAX_W, Math.floor(vw / 2) - 34) : PILL_MAX_W;
  const rx = Math.max(92, Math.min(176, vw / 2 - pillMax / 2 - 10));
  const ry = ring.length > 4 ? 100 : 82;
  const titleH = 52;
  const cx = Math.min(Math.max(x, rx + pillMax / 2 + 8), vw - rx - pillMax / 2 - 8);
  const cy = Math.min(Math.max(y, 64 + titleH + ry + 22), vh - ry - 22 - 96);

  const angleFor = (i: number, n: number) => {
    if (n === 1) return -90;
    if (n === 2) return i === 0 ? 180 : 0;
    return -90 + (360 / n) * i;
  };

  const select = (node: PieNode) => {
    if (node.locked) return;
    if (node.children) {
      setStack((s) => [...s, node]);
      return;
    }
    node.onSelect?.();
  };

  const headerTitle = level && level.id !== '__more' ? `${title} · ${level.label.replace(/…$/, '')}` : title;

  return (
    <div
      className="fixed inset-0 z-30"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {/* Title chip above the ring */}
      <div
        className={`absolute -translate-x-1/2 px-3.5 py-1.5 rounded-2xl bg-[#101b1a]/92 border border-white/15 text-center shadow-xl pointer-events-none transition-opacity duration-150 ${
          shown ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ left: cx, top: cy - ry - titleH - 14, maxWidth: Math.min(320, vw - 24) }}
      >
        <div className="text-[13px] font-bold text-white truncate">{headerTitle}</div>
        {info && (
          <div className="text-[11px] leading-tight truncate" style={{ color: infoColor ?? '#94a3b8' }}>
            {info}
          </div>
        )}
      </div>

      {/* Centre: back / close */}
      <button
        type="button"
        onClick={() => (stack.length ? setStack((s) => s.slice(0, -1)) : onClose())}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full grid place-items-center bg-[#101b1a]/90 border-2 border-white/70 text-white shadow-xl hover:bg-teal-700 cursor-pointer"
        style={{ left: cx, top: cy }}
        aria-label={stack.length ? 'Назад' : 'Закрити меню'}
        title={stack.length ? 'Назад' : 'Закрити'}
      >
        {stack.length ? <CornerUpLeft className="w-5 h-5" /> : <X className="w-5 h-5" />}
      </button>

      {/* Ring of pills */}
      {ring.map((node, i) => {
        const a = (angleFor(i, ring.length) * Math.PI) / 180;
        const px = cx + Math.cos(a) * rx;
        const py = cy + Math.sin(a) * ry;
        const tone = node.tone ?? 'default';
        const isMore = node.id === '__more' || !!node.children;
        return (
          <button
            key={`${level?.id ?? 'root'}-${node.id}`}
            type="button"
            onClick={() => select(node)}
            title={node.locked ?? node.title}
            className={`absolute flex items-center gap-1.5 px-3.5 py-2 rounded-full border-2 shadow-[0_4px_14px_rgba(0,0,0,0.35)] font-semibold text-[13px] leading-tight whitespace-nowrap transition-[transform,opacity,left,top] duration-200 ease-out ${
              node.locked
                ? 'bg-slate-200/90 text-slate-500 border-slate-300 cursor-not-allowed'
                : isMore && tone === 'default'
                ? 'bg-[#123a36] text-teal-50 border-teal-400 hover:bg-[#17504a] cursor-pointer'
                : `${TONE_CLASS[tone]} cursor-pointer`
            }`}
            style={{
              left: shown ? px : cx,
              top: shown ? py : cy,
              transform: `translate(-50%, -50%) scale(${shown ? 1 : 0.4})`,
              opacity: shown ? 1 : 0,
              // top and bottom pills have the whole width; side pills must clear the centre
              maxWidth: Math.abs(Math.cos(a)) < 0.35 ? Math.min(vw - 24, 260) : pillMax,
              transitionDelay: shown ? `${i * 18}ms` : '0ms',
            }}
          >
            {node.icon && <span className="text-[15px] leading-none shrink-0">{node.icon}</span>}
            <span className="truncate">{node.label}</span>
            {node.locked ? (
              <span className="flex items-center gap-0.5 text-[11px] font-medium shrink-0">
                <Lock className="w-3 h-3" />
                {node.locked}
              </span>
            ) : (
              node.hint && <span className="text-[11px] font-medium opacity-60 shrink-0">{node.hint}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
