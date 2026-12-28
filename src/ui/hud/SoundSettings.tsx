import React from 'react';
import { AudioLines, MessageCircle, Music, Volume2, VolumeX } from 'lucide-react';
import { mixer } from '../../audio/mixer';
import { sceneSound } from '../../audio/sceneSound';
import { soundEngine } from '../../audio/soundEngine';
import { useT } from '../i18n';
import { setUiPrefs, useUiPrefs } from '../uiPrefs';

/** Sound on or off, and how loud music, voices and everything else are */
export const SoundSettings: React.FC = () => {
  const prefs = useUiPrefs();
  const { t } = useT();
  const rows = [
    { key: 'volMusic' as const, label: t('volMusic'), icon: <Music className="w-3.5 h-3.5 text-violet-300" />, hear: undefined },
    {
      key: 'volVoice' as const,
      label: t('volVoice'),
      icon: <MessageCircle className="w-3.5 h-3.5 text-amber-300" />,
      hear: () => sceneSound.sample(),
    },
    {
      key: 'volFx' as const,
      label: t('volFx'),
      icon: <AudioLines className="w-3.5 h-3.5 text-sky-300" />,
      hear: () => mixer.shot('step_wood', { gain: 0.8 }),
    },
  ];
  return (
    <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
      <button
        type="button"
        role="switch"
        aria-checked={prefs.sound}
        onClick={() => {
          setUiPrefs({ sound: !prefs.sound });
          if (!prefs.sound) {
            mixer.start();
            soundEngine.playTap();
          }
        }}
        className="hud-press w-full min-h-[40px] flex items-center gap-2 text-left cursor-pointer"
      >
        {prefs.sound ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-rose-300" />}
        <span className="flex-1 text-xs font-bold text-slate-200">{t('sound')}</span>
        <span
          className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${prefs.sound ? 'bg-emerald-500' : 'bg-white/15'}`}
        >
          <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${prefs.sound ? 'translate-x-5' : ''}`} />
        </span>
      </button>
      {prefs.sound &&
        rows.map((r) => (
          <label key={r.key} className="block">
            <span className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                {r.icon}
                {r.label}
              </span>
              <span className="font-mono-num text-slate-400">{Math.round(prefs[r.key] * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={prefs[r.key]}
              onChange={(e) => setUiPrefs({ [r.key]: Number(e.target.value) })}
              onPointerUp={r.hear}
              className="w-full h-8 accent-emerald-500 cursor-pointer"
            />
          </label>
        ))}
    </div>
  );
};
