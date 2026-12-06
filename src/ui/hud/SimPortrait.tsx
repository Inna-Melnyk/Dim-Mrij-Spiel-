import React, { useEffect, useState } from 'react';
import {
  Angry,
  Frown,
  Heart,
  LucideIcon,
  Meh,
  Smile,
  Sparkles,
  Star,
  UserX,
  Zap,
} from 'lucide-react';
import { SimAppearance, SimEmotionId } from '../../types/game';
import { getCachedPortrait, requestPortrait } from '../../three/portraits';

export const EMOTION_ICON: Record<SimEmotionId, LucideIcon> = {
  happy: Smile,
  excited: Sparkles,
  confident: Star,
  romantic: Heart,
  bored: Meh,
  lonely: UserX,
  sad: Frown,
  stressed: Zap,
  angry: Angry,
};

/** Face of the real 3D Sim, rendered once and cached. Falls back to an initial if WebGL is unavailable. */
export function usePortrait(appearance: SimAppearance): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(() => getCachedPortrait(appearance));
  useEffect(() => {
    let alive = true;
    const cached = getCachedPortrait(appearance);
    if (cached) {
      setUrl(cached);
      return;
    }
    setUrl(undefined);
    requestPortrait(appearance, (u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [appearance]);
  return url;
}

interface Props {
  appearance: SimAppearance;
  name: string;
  size: number;
  emotionId?: SimEmotionId;
  emotionColor?: string;
  active?: boolean;
  dimmed?: boolean;
}

export const SimPortrait: React.FC<Props> = ({ appearance, name, size, emotionId, emotionColor, active, dimmed }) => {
  const url = usePortrait(appearance);
  const EmoIcon = emotionId ? EMOTION_ICON[emotionId] : null;
  const badge = Math.max(18, Math.round(size * 0.34));
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <span
        className={`absolute inset-0 rounded-full overflow-hidden transition-[box-shadow,opacity] duration-200 ${
          dimmed ? 'opacity-80' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 50% 35%, ${appearance.topColor}55, #0f1b1a 75%)`,
          boxShadow: active
            ? `0 0 0 3px ${emotionColor ?? '#34d399'}, 0 6px 18px rgba(0,0,0,0.45)`
            : '0 0 0 2px rgba(255,255,255,0.16), 0 3px 10px rgba(0,0,0,0.35)',
        }}
      >
        {url ? (
          <img src={url} alt="" className="w-full h-full object-cover" draggable={false} />
        ) : url === null ? (
          <span
            className="w-full h-full flex items-center justify-center font-extrabold text-white"
            style={{ fontSize: size * 0.4, backgroundColor: appearance.topColor }}
          >
            {name[0]}
          </span>
        ) : (
          <span className="w-full h-full block animate-pulse bg-white/10" />
        )}
      </span>
      {EmoIcon && (
        <span
          className="absolute -right-0.5 -bottom-0.5 rounded-full flex items-center justify-center border-2 border-[#0f1b1a]"
          style={{ width: badge, height: badge, backgroundColor: emotionColor ?? '#10b981' }}
          aria-hidden="true"
        >
          <EmoIcon className="text-white" style={{ width: badge * 0.6, height: badge * 0.6 }} strokeWidth={2.4} />
        </span>
      )}
    </span>
  );
};
