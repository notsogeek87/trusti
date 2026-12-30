import React from 'react';
import { ShieldCheck, ArrowRight, Lock, Globe, Eye, CheckCircle, BookOpen, X, Building2, Smartphone } from 'lucide-react';
import { GRADE_INFO } from '../constants/grades';
import { isNativeAndroid, isIOSWeb } from '../utils/platform';
import { STANDALONE_URLS } from '../utils/standalonePage';
import HostingCredit from './ui/HostingCredit';
import { t } from '../i18n/index.js';

/**
 * Écran À propos ouvert depuis le bouton d’aide
 */
const LandingPage = ({ onClose }) => {
  const gradeInfo = GRADE_INFO;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 overflow-y-auto">
      {/* Bouton fermer */}
      <button
        onClick={onClose}
        className="fixed top-4 right-4 z-50 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white"
        aria-label={t('onboarding.landing.close')}
      >
        <X size={24} />
      </button>
      
      <div className="min-h-screen flex flex-col">
        {/* Hero Section */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="max-w-md animate-in slide-in-from-bottom duration-700 delay-300">
            <div className="flex justify-center mb-6">
              <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-500/40 px-4 py-1.5 rounded-full">
                <ShieldCheck size={14} className="text-indigo-400" />
                <span className="font-black text-xs uppercase tracking-widest text-indigo-300">Trusti</span>
              </div>
            </div>

            <h1 className="text-4xl font-black mb-4 text-white leading-tight">
              {t('onboarding.landing.title')}
            </h1>

            <p className="text-base leading-relaxed text-slate-400 font-medium mb-8">
              {t('onboarding.landing.intro1')} <span className="text-white font-bold">{t('onboarding.landing.sovereignty')}</span>{' '}
              {t('onboarding.landing.intro2')} <span className="text-white font-bold">{t('onboarding.landing.privacy')}</span>{t('onboarding.landing.intro3')}
            </p>

            <div className="mb-10">
              <a
                href="https://trusti-score.eu/association"
                hrefLang="fr"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-105 group"
              >
                <BookOpen size={20} className="text-indigo-100" />
                {t('common.aboutScore')}
                <ArrowRight size={18} className="text-indigo-100 group-hover:translate-x-1 transition-transform" />
              </a>

              {!isNativeAndroid && !isIOSWeb && (
                <a
                  href="https://play.google.com/store/apps/details?id=eu.trusti.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full mt-3 bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 hover:border-slate-500 text-white font-bold py-4 px-6 rounded-2xl transition-colors flex items-center justify-center gap-2"
                >
                  <Smartphone size={20} aria-hidden="true" />
                  Google Play
                </a>
              )}
            </div>

            {/* Fonctionnalités clés */}
            <div className="grid gap-4 mb-10 text-left">
              <div className="flex items-start gap-3">
                <div className="bg-blue-600 rounded-lg p-2 shrink-0">
                  <Globe size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm mb-1">
                    {t('onboarding.landing.f1Title')}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    {t('onboarding.landing.f1Body')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-emerald-600 rounded-lg p-2 shrink-0">
                  <Lock size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm mb-1">
                    {t('onboarding.landing.f2Title')}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    {t('onboarding.landing.f2Body')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-indigo-600 rounded-lg p-2 shrink-0">
                  <Eye size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm mb-1">
                    {t('onboarding.landing.f3Title')}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    {t('onboarding.landing.f3Body')}
                  </p>
                </div>
              </div>
            </div>

            {/* Échelle des notes */}
            <div className="bg-slate-800/50 rounded-2xl p-6 mb-8 border border-slate-700">
              <h3 className="font-black text-xs uppercase tracking-widest mb-4 text-slate-400 text-center">
                {t('onboarding.landing.scale')}
              </h3>

              <div className="space-y-3">
                {gradeInfo.map(({ grade, title, description, bgColor, shadowColor, textColor }) => (
                  <div key={grade} className="flex gap-3 items-start">
                    <div className={`${bgColor} w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-black text-sm shadow-md ${shadowColor} ${textColor || ''}`}>
                      {grade}
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold text-white">{title}</span>
                      <p className="text-[11px] leading-tight text-slate-400 mt-0.5">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 shadow-xl hover:shadow-2xl hover:scale-105"
            >
              {t('onboarding.landing.start')}
              <ArrowRight size={20} />
            </button>

            {/* Rubrique « Organisations » : page autonome (?organisations) */}
            <a
              href={STANDALONE_URLS.ORGANISATIONS}
              className="w-full mt-4 bg-slate-800 hover:bg-slate-700 border-2 border-emerald-500/30 hover:border-emerald-500 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-105 group"
            >
              <Building2 size={20} className="text-emerald-400 group-hover:text-emerald-300" />
              {t('onboarding.landing.organisations')}
              <ArrowRight size={18} className="text-emerald-400 group-hover:text-emerald-300 group-hover:translate-x-1 transition-transform" />
            </a>

            <p className="text-[11px] text-slate-500 mt-6 italic">
              {t('onboarding.landing.basis')}
            </p>
            <HostingCredit className="mt-2" />

            {/* Pages légales : URL absolues, pour qu'elles s'ouvrent dans le navigateur depuis l'APK */}
            <nav aria-label={t('onboarding.landing.legalNav')} className="mt-3 flex items-center justify-center gap-3 text-[11px] text-slate-500">
              <a
                href={t('onboarding.legal.privacyUrl')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
              >
                {t('onboarding.landing.privacyLink')}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={t('onboarding.legal.legalUrl')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
              >
                {t('onboarding.landing.legalLink')}
              </a>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
