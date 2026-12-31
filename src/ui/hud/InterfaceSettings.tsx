import React from 'react';
import { Languages, Maximize, Minimize, RotateCcw, ScanFace, SlidersHorizontal, Sparkles } from 'lucide-react';
import { setUiPrefs, UiLang, useUiPrefs } from '../uiPrefs';
import { useFullscreen } from '../../hooks/useFullscreen';
import { BUILT_AT } from '../../newVersion';
import { useT } from '../i18n';

const Slider: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}> = ({ icon, label, value, min, max, onChange }) => (
  <label className="block">
    <span className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
      <span className="flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      <span className="font-mono-num text-slate-400">{Math.round(value * 100)}%</span>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step={0.05}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-8 accent-emerald-500 cursor-pointer"
    />
  </label>
);

/** Interface size and language, stored on this device. */
export const InterfaceSettings: React.FC = () => {
  const prefs = useUiPrefs();
  const { t } = useT();
  const full = useFullscreen();
  const langs: Array<{ id: UiLang; label: string }> = [
    { id: 'uk', label: 'Українська' },
    { id: 'en', label: 'English' },
  ];
  return (
    <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-200">{t('uiSettings')}</h3>
        <button
          type="button"
          onClick={() => setUiPrefs({ hudScale: 1, portraitScale: 1 })}
          className="hud-press w-9 h-9 rounded-xl bg-white/6 hover:bg-white/12 flex items-center justify-center text-slate-300 cursor-pointer"
          aria-label="Reset"
          title="100%"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
      {full.can && (
        <button
          type="button"
          onClick={full.toggle}
          aria-pressed={full.on}
          className="hud-press w-full min-h-[44px] rounded-xl bg-white/6 hover:bg-white/12 flex items-center justify-center gap-2 text-sm font-bold text-slate-100 cursor-pointer"
        >
          {full.on ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          {t(full.on ? 'fullscreenOff' : 'fullscreenOn')}
        </button>
      )}
      <Slider
        icon={<SlidersHorizontal className="w-3.5 h-3.5 text-emerald-300" />}
        label={t('uiScale')}
        value={prefs.hudScale}
        min={0.85}
        max={1.3}
        onChange={(v) => setUiPrefs({ hudScale: v })}
      />
      <Slider
        icon={<ScanFace className="w-3.5 h-3.5 text-sky-300" />}
        label={t('portraitScale')}
        value={prefs.portraitScale}
        min={0.8}
        max={1.4}
        onChange={(v) => setUiPrefs({ portraitScale: v })}
      />
      <button
        type="button"
        role="switch"
        aria-checked={prefs.enhancedGraphics}
        onClick={() => setUiPrefs({ enhancedGraphics: !prefs.enhancedGraphics })}
        className="hud-press w-full flex items-center gap-3 text-left cursor-pointer"
      >
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {t('enhancedGraphics')}
          </span>
          <span className="block text-[11px] text-slate-500 mt-0.5">{t('enhancedGraphicsHint')}</span>
        </span>
        <span
          className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${
            prefs.enhancedGraphics ? 'bg-emerald-500' : 'bg-white/15'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white transition-transform ${
              prefs.enhancedGraphics ? 'translate-x-5' : ''
            }`}
          />
        </span>
      </button>
      <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-1.5">
          <Languages className="w-3.5 h-3.5 text-violet-300" />
          {t('language')}
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5">
          {langs.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setUiPrefs({ lang: l.id })}
              aria-pressed={prefs.lang === l.id}
              className={`hud-press min-h-[40px] rounded-lg text-xs font-bold cursor-pointer ${
                prefs.lang === l.id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-slate-500">
        {t('version')} {BUILT_AT.toLocaleString(prefs.lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
      </p>
    </div>
  );
};
