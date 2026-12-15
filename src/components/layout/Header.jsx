import React from 'react';
import { HelpCircle, PieChart, Building2, Bell } from 'lucide-react';
import { useIsMobile } from '../../contexts/ViewModeContext';
import { STANDALONE_URLS } from '../../utils/standalonePage';
import HostingCredit from '../ui/HostingCredit';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import { t } from '../../i18n/index.js';

const Header = ({
  onOpenStorageManager,
  onShowLandingPage,
  onOpenInbox,
  unreadCount = 0,
}) => {
  const isMobile = useIsMobile();

  return (
    <header className="min-h-14 bg-white/75 backdrop-blur-md border-b border-white/60 sticky top-0 z-30 shadow-sm">
      <div className="min-h-14 max-w-full md:max-w-none px-2 min-[380px]:px-4 md:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-[380px]:gap-2 min-w-0">
          <img
            src="/assets/logo.png"
            alt="Trusti"
            className="w-8 h-8 min-[380px]:w-11 min-[380px]:h-11 shrink-0 object-contain"
          />
          <div className="flex flex-col min-w-0">
            <h1 className="text-sm font-black tracking-tight text-slate-900 leading-none">
              Trusti
            </h1>
            {/* Mention d'hébergement (build Hyperfluid uniquement) */}
            <HostingCredit size="text-[10px]" compactOnMobile className="leading-tight mt-1" />
          </div>
        </div>

        <div className="flex items-center min-[350px]:gap-1 md:gap-2 shrink-0">
          {/* Rubrique « Organisations » : page autonome ?organisations (évaluer / créer) */}
          <a
            href={STANDALONE_URLS.ORGANISATIONS}
            className="flex items-center gap-1.5 p-1.5 md:px-3 md:py-2 rounded-full text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all"
            aria-label={t('header.organisations')}
            title={t('header.organisationsTitle')}
          >
            <Building2 size={18} className="shrink-0" />
            {!isMobile && <span className="text-xs font-black whitespace-nowrap">{t('header.organisations')}</span>}
          </a>

          <LanguageSwitcher />

          {/* Boîte de réception des notifications (voir NotificationInboxPage) */}
          {onOpenInbox && (
            <button
              onClick={onOpenInbox}
              className="relative p-1.5 md:p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
              aria-label={unreadCount > 0 ? t('header.notificationsUnread', { count: unreadCount }) : t('header.notifications')}
              title={t('header.notifications')}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black leading-4 text-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          <button
            onClick={onOpenStorageManager}
            className="p-1.5 md:p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
            aria-label={t('header.storage')}
            title={t('header.storage')}
          >
            <PieChart size={18} />
          </button>

          <button
            onClick={onShowLandingPage}
            className="p-1.5 md:p-2.5 rounded-full transition-all duration-300 shadow-sm bg-indigo-500 text-white hover:bg-indigo-600"
            aria-label={t('header.help')}
            title={t('header.about')}
          >
            <HelpCircle size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
