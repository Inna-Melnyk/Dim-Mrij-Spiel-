import React from 'react';
import { Cloud, CloudRain, Pause, Play, Sun } from 'lucide-react';
import { WeatherType } from '../../types/game';
import { useT } from '../i18n';

interface Props {
  day: number;
  clock: string;
  speed: number;
  money: number;
  weather: WeatherType;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 3) => void;
  onCycleWeather: () => void;
}

/** Bottom-centre strip: weather, day and time, game speed, household money. */
export const BottomClock: React.FC<Props> = ({
  day,
  clock,
  speed,
  money,
  weather,
  onTogglePause,
  onSetSpeed,
  onCycleWeather,
}) => {
  const { t, lang } = useT();
  const WeatherIcon = weather === 'rain' ? CloudRain : weather === 'cloudy' ? Cloud : Sun;
  const weatherColor = weather === 'rain' ? '#7dd3fc' : weather === 'cloudy' ? '#cbd5e1' : '#fcd34d';
  const paused = speed === 0;
  return (
    <div className="hud-panel rounded-full flex items-center gap-1 p-1 pl-1.5 whitespace-nowrap">
      <button
        type="button"
        onClick={onCycleWeather}
        className="hud-press w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/8 cursor-pointer"
        aria-label={t('weather')}
        title={t('weather')}
      >
        <WeatherIcon className="w-5 h-5" style={{ color: weatherColor }} />
      </button>
      <div className="px-1.5 leading-none text-center">
        <div className="text-[17px] font-extrabold text-white font-mono-num">{clock}</div>
        <div className="mt-0.5 text-[10px] text-slate-400">
          {t('day')} {day}
        </div>
      </div>
      <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/6">
        <button
          type="button"
          onClick={onTogglePause}
          aria-pressed={paused}
          aria-label={paused ? t('play') : t('pause')}
          title={paused ? t('play') : t('pause')}
          className={`hud-press w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
            paused ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        {([1, 2, 3] as const).map((n) => {
          const on = speed === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onSetSpeed(n)}
              aria-pressed={on}
              aria-label={`${t('speed')} ${n}×`}
              title={`${t('speed')} ${n}×`}
              className={`hud-press w-9 h-10 rounded-full flex items-center justify-center text-[12px] font-extrabold font-mono-num cursor-pointer ${
                on ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {n}×
            </button>
          );
        })}
      </div>
      <div
        className="ml-0.5 h-10 px-3.5 rounded-full bg-emerald-500/14 flex items-center text-[15px] font-extrabold text-emerald-300 font-mono-num"
        title={t('money')}
      >
        §{money.toLocaleString(lang === 'en' ? 'en-US' : 'uk-UA')}
      </div>
    </div>
  );
};
