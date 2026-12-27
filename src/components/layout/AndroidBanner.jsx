import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X, Share, PlusSquare, Check } from 'lucide-react';
import { t } from '../../i18n/index.js';
import { isNativeAndroid, isIOSWeb } from '../../utils/platform';
import { androidIntent } from '../../utils/androidLink';

const key = isIOSWeb ? 'trusti.iosBannerDismissedAt' : 'trusti.androidBannerDismissedAt';
const day = 86400000;
let dismissedAt = 0;

export default function AndroidBanner({ appId, tab, aboveNav, view }) {
  const guide = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (isIOSWeb) {
      if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) return;
    } else if (isNativeAndroid || !/\bAndroid\b/i.test(navigator.userAgent)) return;
    try {
      // L'ancienne version stockait une échéance à 30 jours.
      const saved = localStorage.getItem(key);
      const closedAt = !isIOSWeb && saved === null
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
    <div className="h-40">
      <aside
        className="fixed inset-x-3 z-30 mx-auto max-w-sm rounded-3xl border border-white/80 bg-white/95 p-3 shadow-[0_8px_32px_rgba(30,41,59,0.16)] ring-1 ring-indigo-100/70 backdrop-blur-md motion-safe:animate-[slide-up_250ms_ease-out]"
        style={{ bottom: aboveNav ? '6rem' : 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-2xl" />
          <div className="flex-1">
            <strong className="block text-base font-extrabold text-slate-900">Trusti</strong>
            <p className="text-xs leading-4 text-slate-600">{isIOSWeb ? t('common.iosPitch') : t('common.androidPitch')}</p>
          </div>
          <button type="button" onClick={close} className="-mr-1 grid h-11 w-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label={t('modals.common.close')}>
            <X size={18} />
          </button>
        </div>
        {isIOSWeb ? (
          <button type="button" aria-haspopup="dialog" onClick={() => guide.current.showModal()} className="w-full mt-3 flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-3 text-center text-sm font-bold text-white hover:bg-indigo-700 active:bg-indigo-800">
            {t('common.iosInstall')}
          </button>
        ) : (
            <a href={androidIntent(appId, tab, view)} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-3 text-center text-sm font-bold text-white hover:bg-indigo-700 active:bg-indigo-800">
              {t('common.openTrusti')}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
        )}
      </aside>
      {isIOSWeb && (
        <dialog ref={guide} aria-labelledby="ios-install-title"
          className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
          <div className="mb-4 flex items-center gap-3">
            <img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-xl" />
            <h2 id="ios-install-title" className="flex-1 text-lg font-extrabold">{t('common.iosInstall')}</h2>
            <button type="button" aria-label={t('modals.common.close')} onClick={() => guide.current.close()}
              className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-600">
              <X size={20} />
            </button>
          </div>
          <ol className="space-y-4 text-sm leading-5">
            {[[Share, t('common.iosShare')], [PlusSquare, t('common.iosHome')], [Check, t('common.iosAdd')]].map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon size={22} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ol>
        </dialog>
      )}
    </div>
  );
}
