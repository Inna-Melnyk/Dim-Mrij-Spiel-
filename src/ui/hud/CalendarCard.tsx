import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, CloudRain, Snowflake, Sun, X } from 'lucide-react';
import { familyHolidayOn, nextHoliday, SEASON_DAYS, SEASON_META, seasonOf } from '../../engine/seasons';
import { getWeekday, isWeekendIndex, weekdayShortByIndex } from '../../engine/weekdays';
import { weatherAdvice } from '../../engine/weather';
import { TRADITION_MAP, type OwnHoliday } from '../../data/holidays';
import { birthdaysOn } from '../../engine/neighbours';
import { FriendProfile, WeatherType } from '../../types/game';

const SKY: Record<WeatherType, { icon: typeof Sun; uk: string; en: string; color: string }> = {
  sunny: { icon: Sun, uk: 'Сонячно', en: 'Sunny', color: '#fcd34d' },
  cloudy: { icon: Cloud, uk: 'Хмарно', en: 'Cloudy', color: '#cbd5e1' },
  rain: { icon: CloudRain, uk: 'Дощ', en: 'Rain', color: '#7dd3fc' },
  snow: { icon: Snowflake, uk: 'Сніг', en: 'Snow', color: '#e0f2fe' },
};

/** This week at a glance: the season, today's sky and the next holiday */
export const CalendarCard: React.FC<{ day: number; weather: WeatherType; next?: WeatherType; lang: 'uk' | 'en'; own?: OwnHoliday[]; friends?: FriendProfile[]; onHolidays?: () => void; onClose: () => void }> = ({
  day,
  weather,
  next,
  lang,
  own,
  friends = [],
  onHolidays,
  onClose,
}) => {
  const uk = lang === 'uk';
  const season = SEASON_META[seasonOf(day)];
  const sky = SKY[weather];
  const later = next && SKY[next];
  const { holiday, day: at } = nextHoliday(day, own);
  const left = at - day;
  const today = getWeekday(day);
  const soon = Array.from({ length: 14 }, (_, i) => day + i).flatMap((d) => birthdaysOn(friends, d).map((f) => ({ f, d }))).slice(0, 2);
  const week = Array.from({ length: SEASON_DAYS }, (_, i) => day - today + i);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <section
        role="dialog"
        aria-label={uk ? 'Календар' : 'Calendar'}
        onClick={(e) => e.stopPropagation()}
        className="absolute left-1/2 -translate-x-1/2 bottom-[150px] md:bottom-[84px] w-[min(340px,calc(100vw-24px))] rounded-2xl bg-[#101b1a] border border-white/14 p-3.5 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-2xl leading-none" aria-hidden>
            {season.icon}
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="text-[16px] font-extrabold leading-tight" style={{ color: season.color }}>
              {uk ? season.name : season.nameEn}
            </h2>
            <div className="flex items-center gap-1 text-[12px] text-slate-300">
              <sky.icon className="w-3.5 h-3.5" style={{ color: sky.color }} />
              {uk ? sky.uk : sky.en}
              {later && (
                <>
                  <span className="mx-0.5 text-slate-500">·</span>
                  {uk ? 'завтра' : 'tomorrow'}
                  <later.icon className="w-3.5 h-3.5" style={{ color: later.color }} />
                  {(uk ? later.uk : later.en).toLowerCase()}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={uk ? 'Закрити' : 'Close'}
            className="hud-press w-10 h-10 rounded-xl bg-white/6 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {uk && <p className="mt-2 text-[12px] leading-snug text-slate-300">{weatherAdvice(day, weather)}</p>}
        <div className="mt-3 grid grid-cols-7 gap-1 text-center">
          {week.map((d, i) => (
            <div
              key={d}
              className={`h-11 rounded-lg flex flex-col items-center justify-center text-[12px] font-bold ${
                i === today
                  ? 'bg-emerald-500 text-slate-950'
                  : isWeekendIndex(i)
                  ? 'bg-white/5 text-amber-300'
                  : 'bg-white/5 text-slate-300'
              }`}
            >
              <span>{weekdayShortByIndex(i, lang)}</span>
              {(familyHolidayOn(d, own) || birthdaysOn(friends, d).length > 0) && (
                <span className="text-[12px] leading-none" aria-hidden>
                  {familyHolidayOn(d, own)?.icon ?? '🎂'}
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-white/5 p-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-bold">
              {holiday.icon} {uk || !('nameEn' in holiday) ? holiday.name : holiday.nameEn}
            </span>
            <span className="text-[12px] text-amber-300 shrink-0">
              {left === 0
                ? uk
                  ? 'сьогодні'
                  : 'today'
                : left === 1
                ? uk
                  ? 'завтра'
                  : 'tomorrow'
                : uk
                ? `через ${left} дн.`
                : `in ${left} days`}
            </span>
          </div>
          {uk && (
            <p className="mt-1 text-[12px] leading-snug text-slate-300">
              {'about' in holiday && `${holiday.about}. `}Традиції: {holiday.traditions.map((t) => TRADITION_MAP[t].label.toLowerCase()).join(', ')}
            </p>
          )}
        </div>
        {uk && soon.length > 0 && (
          <ul className="mt-2 rounded-xl bg-white/5 px-3 py-2 space-y-1 text-[12px]">
            {soon.map(({ f, d }) => (
              <li key={f.id} className="flex items-baseline justify-between gap-2">
                <span className="truncate">🎂 {f.name}: день народження</span>
                <span className="text-amber-300 shrink-0">{d === day ? 'сьогодні' : d === day + 1 ? 'завтра' : `через ${d - day} дн.`}</span>
              </li>
            ))}
          </ul>
        )}
        {onHolidays && (
          <button type="button" onClick={onHolidays} className="hud-press mt-2 w-full min-h-[42px] rounded-xl bg-emerald-500 text-slate-950 text-[13px] font-extrabold cursor-pointer">
            {uk ? 'Свята родини' : 'Family holidays'}
          </button>
        )}
      </section>
    </div>,
    document.body
  );
};
