import React, { useEffect, useRef, useState } from 'react';
import { FurnitureIcon } from '../../components/FurnitureIcon';
import { coveringPicture } from '../../three/coverings';
import { getCachedThumb, requestThumb } from '../../three/thumbnails';
import { FloorPattern, WallPattern } from '../../types/game';

/** Real 3D picture of a catalog item; the flat icon is shown while it renders or without WebGL. */
export function useThumb(catalogId: string, color: string): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(() => getCachedThumb(catalogId, color));
  useEffect(() => {
    let alive = true;
    const hit = getCachedThumb(catalogId, color);
    if (hit) {
      setUrl(hit);
      return;
    }
    setUrl(undefined);
    requestThumb(catalogId, color, (u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [catalogId, color]);
  return url;
}

export const FurnitureThumb: React.FC<{ catalogId: string; color: string; size: number }> = ({ catalogId, color, size }) => {
  const url = useThumb(catalogId, color);
  if (url) return <img src={url} alt="" draggable={false} style={{ width: size, height: size }} className="object-contain" />;
  return <FurnitureIcon catalogId={catalogId} color={color} className={url === undefined ? 'opacity-60' : ''} />;
};

/** CSS impression of a floor or wall finish for the tiles. */
export function surfaceBackground(pattern: FloorPattern | WallPattern, color: string, accent: string): string {
  const drawn = coveringPicture(pattern, color, accent);
  if (drawn) return drawn;
  switch (pattern) {
    case 'wood':
    case 'deck':
      return `repeating-linear-gradient(90deg, ${color} 0 9px, ${accent} 9px 10px)`;
    case 'herringbone':
      return `repeating-linear-gradient(45deg, ${color} 0 6px, ${accent} 6px 7px), ${color}`;
    case 'checker':
      return `repeating-conic-gradient(${color} 0 25%, ${accent} 0 50%) 0 0 / 16px 16px`;
    case 'tile':
    case 'subway':
      return `linear-gradient(${accent} 1px, transparent 1px) 0 0 / 12px 12px, linear-gradient(90deg, ${accent} 1px, ${color} 1px) 0 0 / 12px 12px`;
    case 'stone':
    case 'stonewall':
    case 'terracotta':
      return `linear-gradient(${accent} 1px, transparent 1px) 0 0 / 18px 14px, linear-gradient(90deg, ${accent} 1px, ${color} 1px) 0 0 / 22px 14px`;
    case 'brick':
      return `linear-gradient(${accent} 2px, transparent 2px) 0 0 / 20px 9px, ${color}`;
    case 'panel':
    case 'stripes':
      return `repeating-linear-gradient(90deg, ${color} 0 7px, ${accent} 7px 9px)`;
    case 'botanical':
      return `radial-gradient(circle at 30% 30%, ${accent} 2px, transparent 3px) 0 0 / 12px 12px, ${color}`;
    case 'carpet':
    case 'plaster':
    default:
      return `radial-gradient(circle at 30% 20%, rgba(255,255,255,0.18), transparent 60%), ${color}`;
  }
}

export type PullStep = { kind: 'start' } | { kind: 'move'; x: number; y: number } | { kind: 'end'; dropped: boolean };

/** Up out of the row pulls the thing onto the lot, sideways the row scrolls */
function usePull(pull: ((step: PullStep) => void) | undefined, onClick: () => void) {
  const from = useRef<{ x: number; y: number; out: boolean } | null>(null);
  const endedAt = useRef(0);
  if (!pull) return { onClick };
  const end = (dropped: boolean) => {
    if (from.current?.out) {
      endedAt.current = performance.now();
      pull({ kind: 'end', dropped });
    }
    from.current = null;
  };
  return {
    style: { touchAction: 'pan-x' } as React.CSSProperties,
    onClick: () => {
      if (performance.now() - endedAt.current > 350) onClick();
    },
    onPointerDown: (e: React.PointerEvent) => {
      if (e.isPrimary && e.button === 0) from.current = { x: e.clientX, y: e.clientY, out: false };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const f = from.current;
      if (!f || !e.isPrimary) return;
      if (!f.out) {
        const up = f.y - e.clientY;
        if (up < 14 || up < Math.abs(e.clientX - f.x) * 1.2) return;
        f.out = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        pull({ kind: 'start' });
      }
      pull({ kind: 'move', x: e.clientX, y: e.clientY });
    },
    onPointerUp: () => end(true),
    onPointerCancel: () => end(false),
  };
}

interface TileProps {
  active?: boolean;
  disabled?: boolean;
  price?: string;
  priceTone?: 'normal' | 'bad' | 'good';
  title: string;
  onClick: () => void;
  /** The thing can be pulled out onto the lot */
  pull?: (step: PullStep) => void;
  children: React.ReactNode;
}

/** Square catalog tile: picture on top, price underneath. The name is in the tooltip and the header. */
export const CatalogTile: React.FC<TileProps> = ({ active, disabled, price, priceTone = 'normal', title, onClick, pull, children }) => {
  const hand = usePull(pull, onClick);
  return (
  <button
    type="button"
    {...hand}
    disabled={disabled}
    title={title}
    aria-label={price ? `${title}, ${price}` : title}
    aria-pressed={active}
    className={`hud-press w-[68px] h-[68px] rounded-2xl flex flex-col items-center justify-center gap-0.5 border transition-colors ${
      active
        ? 'bg-amber-400/20 border-amber-300'
        : 'bg-white/[0.05] border-white/8 hover:bg-white/10'
    } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
  >
    <span className="w-11 h-11 flex items-center justify-center">{children}</span>
    {price !== undefined && (
      <span
        className={`text-[10px] leading-none font-bold font-mono-num ${
          priceTone === 'bad' ? 'text-rose-400' : priceTone === 'good' ? 'text-emerald-300' : 'text-amber-200'
        }`}
      >
        {price}
      </span>
    )}
  </button>
  );
};
