import React from 'react';
import { Camera, Hammer, Home, Layers, Maximize, Minimize } from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen';
import { useT } from '../i18n';

interface Props {
  isBuild: boolean;
  buildDisabled: boolean;
  onToggleBuild: () => void;
  onCycleWallMode: () => void;
  onCycleCamera: () => void;
}

/**
 * Top-bar group: walls and camera view plus the build-mode button.
 * In build mode the same button brings the player back to live mode.
 * Placeholder position until the top bar gets its own redesign.
 */
export const TopViewControls: React.FC<Props> = ({ isBuild, buildDisabled, onToggleBuild, onCycleWallMode, onCycleCamera }) => {
  const { t } = useT();
  const full = useFullscreen();
  const fullLabel = t(full.on ? 'fullscreenOff' : 'fullscreenOn');
  return (
    <div className="flex items-center gap-1.5">
      {(
        <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#101a19]/95 border border-white/12 shadow-lg">
          <button
            type="button"
            onClick={onCycleWallMode}
            className="hud-press w-[38px] h-[38px] rounded-[10px] flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label={t('walls')}
            title={t('walls')}
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCycleCamera}
            className="hud-press w-[38px] h-[38px] rounded-[10px] flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label={t('camera')}
            title={t('camera')}
          >
            <Camera className="w-4 h-4" />
          </button>
          {full.can && (
            // No room for it on a phone held upright: there it is in the settings
            <button
              type="button"
              onClick={full.toggle}
              aria-pressed={full.on}
              className={`hud-press w-[38px] h-[38px] rounded-[10px] hidden min-[480px]:flex items-center justify-center hover:bg-white/10 cursor-pointer ${full.on ? 'text-amber-300' : 'text-slate-200'}`}
              aria-label={fullLabel}
              title={fullLabel}
            >
              {full.on ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        data-guide="build"
        onClick={onToggleBuild}
        disabled={buildDisabled && !isBuild}
        aria-pressed={isBuild}
        aria-label={isBuild ? t('live') : t('build')}
        title={isBuild ? t('live') : t('build')}
        className={`hud-press w-[42px] h-[42px] rounded-full flex items-center justify-center shadow-lg border-2 ${
          buildDisabled && !isBuild
            ? 'bg-slate-700/90 border-white/10 text-slate-500 cursor-not-allowed'
            : isBuild
            ? 'bg-emerald-500 border-emerald-200/70 text-slate-950 cursor-pointer'
            : 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-200/70 text-slate-950 cursor-pointer'
        }`}
      >
        {isBuild ? <Home className="w-5 h-5" strokeWidth={2.3} /> : <Hammer className="w-5 h-5" strokeWidth={2.3} />}
      </button>
    </div>
  );
};
