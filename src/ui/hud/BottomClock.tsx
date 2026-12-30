import React, { useState } from 'react';
import { CalendarCard } from './CalendarCard';
import { Cloud, CloudMoon, CloudRain, Moon, Pause, Play, Snowflake, Sun } from 'lucide-react';
import { FriendProfile, WeatherType } from '../../types/game';
import type { OwnHoliday } from '../../data/holidays';
import { useT } from '../i18n';
import { isWeekend, weekdayName } from '../../engine/weekdays';

/** The weekday name; Saturday and Sunday are tinted warm. */
const DayLabel: React.FC<{ day: number; lang: 'uk' | 'en' }> = ({ day, lang }) => (
  <span className={isWeekend(day) ? 'font-bold text-amber-300' : 'font-semibold text-slate-300'}>
    {weekdayName(day, lang)}
  </span>
);

interface Props {
  day: number;
  clock: string;
  timeOfDay: number;
  speed: number;
  money: number;
  weather: WeatherType;
  weatherNext?: WeatherType;
  variant?: 'default' | 'compact' | 'mobile';
  holidays?: OwnHoliday[];
  friends?: FriendProfile[];
  onHolidays?: () => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 3) => void;
}

/** Bottom clock strip: weather & day/night icon, day and time, game speed, household money. */
export const BottomClock: React.FC<Props> = ({
  day,
  clock,
  timeOfDay,
  speed,
  money,
  weather,
  weatherNext,
  variant = 'default',
  holidays,
  friends,
  onHolidays,
  onTogglePause,
  onSetSpeed,
}) => {
  const { t, lang } = useT();
  const [calendar, setCalendar] = useState(false);
  const card = calendar && <CalendarCard day={day} weather={weather} next={weatherNext} lang={lang} own={holidays} friends={friends} onHolidays={onHolidays && (() => (setCalendar(false), onHolidays()))} onClose={() => setCalendar(false)} />;
  const isNight = timeOfDay >= 20 || timeOfDay < 5.5;
  const isTwilight = (timeOfDay >= 18 && timeOfDay < 20) || (timeOfDay >= 5.5 && timeOfDay < 7);
  const WeatherIcon =
    weather === 'snow'
      ? Snowflake
      : weather === 'rain'
      ? CloudRain
      : weather === 'cloudy'
      ? isNight
        ? CloudMoon
        : Cloud
      : isNight
      ? Moon
      : Sun;
  const weatherColor =
    weather === 'snow'
      ? '#e0f2fe'
      : weather === 'rain'
      ? isNight
        ? '#818cf8'
        : '#7dd3fc'
      : weather === 'cloudy'
      ? isNight
        ? '#a5b4fc'
        : '#cbd5e1'
      : isNight
      ? '#c7d2fe'
      : isTwilight
      ? '#fb923c'
      : '#fcd34d';
  const paused = speed === 0;
  const formattedMoney = `§${money.toLocaleString(lang === 'en' ? 'en-US' : 'uk-UA')}`;

  if (variant === 'mobile') {
    return (
      <div className="w-full px-2 py-1.5 flex items-center justify-between gap-1.5 whitespace-nowrap">
        {card}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setCalendar(true)}
            className="hud-press w-9 h-9 min-[390px]:w-10 min-[390px]:h-10 rounded-xl bg-white/6 hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={lang === 'uk' ? 'Календар і погода' : 'Calendar and weather'}
            title={lang === 'uk' ? 'Календар і погода' : 'Calendar and weather'}
          >
            <WeatherIcon className="w-[18px] h-[18px]" style={{ color: weatherColor }} />
          </button>
          <div className="leading-none min-w-0">
            <div className="text-[15px] min-[390px]:text-[16px] font-extrabold text-white font-mono-num">{clock}</div>
            <div className="mt-0.5 text-[10px] text-slate-400 truncate">
              <DayLabel day={day} lang={lang} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/8 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={paused}
            aria-label={paused ? t('play') : t('pause')}
            title={paused ? t('play') : t('pause')}
            className={`hud-press w-9 h-9 min-[390px]:w-10 min-[390px]:h-10 rounded-full flex items-center justify-center cursor-pointer ${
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
                data-guide={n === 3 ? 'speed' : undefined}
                type="button"
                onClick={() => onSetSpeed(n)}
                aria-pressed={on}
                aria-label={`${t('speed')} ${n}×`}
                title={`${t('speed')} ${n}×`}
                className={`hud-press w-8 h-9 min-[390px]:w-9 min-[390px]:h-10 rounded-full flex items-center justify-center text-[12px] font-extrabold font-mono-num cursor-pointer ${
                  on ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {n}×
              </button>
            );
          })}
        </div>

        <div
          className="h-9 min-[390px]:h-10 px-2.5 rounded-xl bg-emerald-500/14 flex items-center text-[13px] min-[390px]:text-[14px] font-extrabold text-emerald-300 font-mono-num shrink-0"
          title={t('money')}
        >
          {formattedMoney}
        </div>
      </div>
    );
  }

  const compact = variant === 'compact';

  return (
    <div
      className={`hud-panel rounded-full flex items-center whitespace-nowrap ${
        compact ? 'gap-0.5 p-1 pl-1' : 'gap-1 p-1 pl-1.5'
      }`}
    >
      {card}
      <button
        type="button"
        onClick={() => setCalendar(true)}
        className={`hud-press rounded-full flex items-center justify-center hover:bg-white/8 cursor-pointer ${
          compact ? 'w-8 h-8' : 'w-10 h-10'
        }`}
        aria-label={lang === 'uk' ? 'Календар і погода' : 'Calendar and weather'}
        title={lang === 'uk' ? 'Календар і погода' : 'Calendar and weather'}
      >
        <WeatherIcon className={compact ? 'w-4 h-4' : 'w-5 h-5'} style={{ color: weatherColor }} />
      </button>
      <div className={`${compact ? 'px-1' : 'px-1.5'} leading-none text-center`}>
        <div className={`${compact ? 'text-[14px]' : 'text-[17px]'} font-extrabold text-white font-mono-num`}>
          {clock}
        </div>
        <div className="mt-0.5 text-[10px] text-slate-400">
          <DayLabel day={day} lang={lang} />
        </div>
      </div>
      <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/6">
        <button
          type="button"
          onClick={onTogglePause}
          aria-pressed={paused}
          aria-label={paused ? t('play') : t('pause')}
          title={paused ? t('play') : t('pause')}
          className={`hud-press rounded-full flex items-center justify-center cursor-pointer ${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          } ${paused ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-white/10'}`}
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        {([1, 2, 3] as const).map((n) => {
          const on = speed === n;
          return (
            <button
              key={n}
                data-guide={n === 3 ? 'speed' : undefined}
              type="button"
              onClick={() => onSetSpeed(n)}
              aria-pressed={on}
              aria-label={`${t('speed')} ${n}×`}
              title={`${t('speed')} ${n}×`}
              className={`hud-press rounded-full flex items-center justify-center text-[12px] font-extrabold font-mono-num cursor-pointer ${
                compact ? 'w-7 h-8' : 'w-9 h-10'
              } ${on ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}
            >
              {n}×
            </button>
          );
        })}
      </div>
      <div
        className={`ml-0.5 rounded-full bg-emerald-500/14 flex items-center font-extrabold text-emerald-300 font-mono-num ${
          compact ? 'h-8 px-2.5 text-[13px]' : 'h-10 px-3.5 text-[15px]'
        }`}
        title={t('money')}
      >
        {formattedMoney}
      </div>
    </div>
  );
};
