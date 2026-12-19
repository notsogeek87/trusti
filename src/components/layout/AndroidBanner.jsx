import React, { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { t } from '../../i18n/index.js';
import { isNativeAndroid } from '../../utils/platform';
import { androidIntent, PLAY_STORE } from '../../utils/androidLink';

const key = 'trusti.androidBannerDismissedAt';
const day = 86400000;
let dismissedAt = 0;

export default function AndroidBanner({ appId, tab, aboveNav }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (isNativeAndroid || !/\bAndroid\b/i.test(navigator.userAgent)) return;
    try {
      // L'ancienne version stockait une échéance à 30 jours.
      const saved = localStorage.getItem(key);
      const closedAt = saved === null
        ? Number(localStorage.getItem('trusti.androidBannerUntil')) - 30 * day
        : Number(saved);
      dismissedAt = Math.max(dismissedAt, closedAt || 0);
    } catch { /* Stockage désactivé */ }
    if (Date.now() < dismissedAt + 2 * day) return;
    const timer = setTimeout(() => setVisible(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;
  function close() {
    dismissedAt = Date.now();
    setVisible(false);
    try {
      localStorage.setItem(key, String(dismissedAt));
    } catch { /* La fermeture reste valable pour cette visite. */ }
  }

  return (
    <div className="h-20">
      <aside className="fixed inset-x-3 z-30 mx-auto flex max-w-sm items-center rounded-2xl bg-slate-900 p-1 text-white shadow-xl ring-1 ring-white/20"
        style={{ bottom: aboveNav ? '6rem' : 'calc(12px + env(safe-area-inset-bottom))' }}>
        <a href={androidIntent(appId, tab)} className="flex min-h-12 flex-1 items-center gap-2 pl-3 text-sm font-bold">
          <Smartphone size={20} aria-hidden="true" />
          {t('common.openTrusti')}
        </a>
        <a href={PLAY_STORE} className="rounded-xl bg-indigo-600 px-3 py-3 text-xs font-bold">Google Play</a>
        <button type="button" onClick={close} className="grid h-11 w-11 place-items-center" aria-label={t('modals.common.close')}>
          <X size={18} />
        </button>
      </aside>
    </div>
  );
}
