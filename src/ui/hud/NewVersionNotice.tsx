import React, { useSyncExternalStore } from 'react';
import { RefreshCw } from 'lucide-react';
import { newVersionReady, onNewVersion, takeNewVersion } from '../../newVersion';
import { useT } from '../i18n';

/** A new version has arrived in the middle of the play: one tap takes it */
export const NewVersionNotice: React.FC = () => {
  const { t } = useT();
  const ready = useSyncExternalStore(onNewVersion, newVersionReady);
  if (!ready) return null;
  return (
    <button
      type="button"
      onClick={takeNewVersion}
      data-new-version
      className="hud-press fixed z-[90] left-1/2 -translate-x-1/2 top-[calc(env(safe-area-inset-top)+4.5rem)] min-h-[44px] px-4 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
    >
      <RefreshCw className="w-4 h-4" />
      {t('newVersion')}
    </button>
  );
};
