import React, { useEffect, useState } from 'react';
import { AwayPlace } from '../../engine/gameTime';
import { Angry, Frown, Heart, LucideIcon, Meh, Smile, Sparkles, Star, UserX, Zap, Briefcase, GraduationCap, MapPin, Baby, Thermometer } from 'lucide-react';
import { SimAppearance, SimEmotionId } from '../../types/game';
import { isRealistic, whenHumansReady } from '../../three/humanData';
import { getCachedPortrait, PortraitView, requestPortrait } from '../../three/portraits';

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
export function usePortrait(appearance: SimAppearance, view: PortraitView = 'face'): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(() => getCachedPortrait(appearance, view));
  // A new picture once the realistic people have arrived
  const [, arrived] = useState(false);
  const real = isRealistic(appearance);
  useEffect(() => whenHumansReady(() => arrived(true)), []);
  useEffect(() => {
    let alive = true;
    const cached = getCachedPortrait(appearance, view);
    if (cached) {
      setUrl(cached);
      return;
    }
    setUrl(undefined);
    const forget = requestPortrait(
      appearance,
      (u) => {
        if (alive) setUrl(u);
      },
      view
    );
    return () => {
      alive = false;
      forget();
    };
  }, [appearance, view, real]);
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
  /** Off the lot: grey portrait with a briefcase or school badge instead of the mood */
  away?: AwayPlace | null;
  /** A thermometer instead of the mood */
  ill?: boolean;
}

export const SimPortrait: React.FC<Props> = ({ appearance, name, size, emotionId, emotionColor, active, dimmed, away, ill }) => {
  const url = usePortrait(appearance);
  const EmoIcon = away ? (away === 'school' ? GraduationCap : away === 'daycare' ? Baby : away === 'town' ? MapPin : Briefcase) : ill ? Thermometer : emotionId ? EMOTION_ICON[emotionId] : null;
  const ring = away ? '#64748b' : emotionColor;
  const badge = Math.max(18, Math.round(size * 0.34));
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <span
        className={`absolute inset-0 rounded-full overflow-hidden transition-[box-shadow,opacity] duration-200 ${
          away ? 'opacity-60 grayscale' : dimmed ? 'opacity-80' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 50% 35%, ${appearance.topColor}55, #0f1b1a 75%)`,
          boxShadow: active
            ? `0 0 0 3px ${ring ?? '#34d399'}, 0 6px 18px rgba(0,0,0,0.45)`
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
          style={{ width: badge, height: badge, backgroundColor: away ? '#f59e0b' : ill ? '#e11d48' : emotionColor ?? '#10b981' }}
          aria-hidden="true"
        >
          <EmoIcon className={away ? 'text-slate-950' : 'text-white'} style={{ width: badge * 0.6, height: badge * 0.6 }} strokeWidth={2.4} />
        </span>
      )}
    </span>
  );
};
