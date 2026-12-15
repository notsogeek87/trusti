import React, { useEffect, useState } from 'react';
import { HardDrive } from 'lucide-react';
import { t } from '../i18n/index.js';
import { takeStorageReminder } from '../utils/storageReminder';

export default function StorageReminder({ onOpen }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (takeStorageReminder()) setVisible(true);
  }, []);

  if (!visible) return null;
  return (
    <section className="mb-4 rounded-2xl border border-cyan-100 bg-cyan-50 p-4">
      <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
        <HardDrive size={18} className="text-cyan-700" />
        {t('storage.page.reviewTitle')}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-700">{t('storage.page.reviewBody')}</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs font-bold">
        <button className="rounded-xl bg-cyan-800 px-4 py-3 text-white" onClick={onOpen}>
          {t('header.storage')}
        </button>
        <button className="p-2 text-slate-600" onClick={() => setVisible(false)}>
          {t('cards.notifPrompt.later')}
        </button>
      </div>
    </section>
  );
}
