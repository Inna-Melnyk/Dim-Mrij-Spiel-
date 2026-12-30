import React, { useEffect, useState } from 'react';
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

interface TileProps {
  active?: boolean;
  disabled?: boolean;
  price?: string;
  priceTone?: 'normal' | 'bad' | 'good';
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}

/** Square catalog tile: picture on top, price underneath. The name is in the tooltip and the header. */
export const CatalogTile: React.FC<TileProps> = ({ active, disabled, price, priceTone = 'normal', title, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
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
