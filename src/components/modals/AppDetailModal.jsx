import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, X, CheckCircle, Route, PlusCircle, ShieldCheck, ArrowRight, Calendar, Shield, ExternalLink, Trash2, StickyNote, Star, Share2 } from 'lucide-react';
import ScoreIndicator from '../ui/ScoreIndicator';
import { GRADE_INFO } from '../../constants/grades';
import { useIsMobile } from '../../contexts/ViewModeContext';
import { API_URL, appsUrl } from '../../utils/apiConfig';
import { isNativeAndroid } from '../../utils/platform';
import { extractPackageId } from '../../utils/androidPackage';
import InstalledApps from '../../native/InstalledApps';
import { requestUninstall } from '../../utils/uninstallWatcher';
import TechnicalAnalysisSection from '../technical/TechnicalAnalysisSection';
import useTechnicalAnalysis from '../../hooks/useTechnicalAnalysis';
import useAssessment from '../../hooks/useAssessment';
import AssessmentDetail from '../assessment/AssessmentDetail';
import AppEventsList from '../assessment/AppEventsList';
import { getNote, setNote as saveNote } from '../../utils/notesStorage';
import { compareAlternatives } from '../../utils/alternatives';
import { canStartMigration } from '../../utils/migrationGuide';
import MigrationGuideModal from './MigrationGuideModal';
import AppIconImage from '../ui/AppIconImage';
import { shareText } from '../../utils/shareUtils';
import { buildAppShareUrl, buildAppShareText } from '../../utils/appShareLink';
import { categoryLabel } from '../../constants/categories';
import { formatDate, t } from '../../i18n/index.js';

const ANIM_STYLES = `
  @keyframes detailSlideUp {
    from { opacity: 0; transform: translateY(40px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes detailSlideDown {
    from { opacity: 1; transform: translateY(0); }
    to   { opacity: 0; transform: translateY(40px); }
  }
  @keyframes detailFadeIn {
    from { opacity: 0; transform: scale(0.97); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes detailFadeOut {
    from { opacity: 1; transform: scale(1); }
    to   { opacity: 0; transform: scale(0.97); }
  }
  @keyframes sectionFadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`;

const sectionAnim = (delay = 0) => ({
  animation: `sectionFadeUp 0.3s ease-out ${delay}ms both`,
});

/**
 * Modal des détails d'une application
 */
const AppDetailModal = ({ app, isInMyApps, onToggleMyApp, onClose, onSelectApp, onCompleteMigration, onChangeAlternative, allApps = [], resumeMigration = false, closeAsCross = false }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [showMigrationGuide, setShowMigrationGuide] = useState(false);
  // State pour stocker les apps chargées dynamiquement
  const [loadedApps, setLoadedApps] = useState([]);
  const [isLoadingRelations, setIsLoadingRelations] = useState(false);
  // Détection app installée sur l'appareil (Android natif uniquement)
  const [isInstalledOnDevice, setIsInstalledOnDevice] = useState(false);
  const packageName = extractPackageId(app.playStoreUrl);

  // Note personnelle sur l'app : stockée uniquement en local (voir
  // notesStorage.js), jamais envoyée au serveur. Rechargée à chaque
  // changement d'app affichée, sauvegardée avec un léger debounce pendant la
  // frappe pour éviter d'écrire à localStorage à chaque caractère.
  const [noteText, setNoteText] = useState(() => getNote(app.id));
  // Repliée par défaut, sauf si une note existe déjà pour cette app.
  const [isNoteOpen, setIsNoteOpen] = useState(() => Boolean(getNote(app.id)));
  useEffect(() => {
    const existing = getNote(app.id);
    setNoteText(existing);
    setIsNoteOpen(Boolean(existing));
  }, [app.id]);
  useEffect(() => {
    const timer = setTimeout(() => saveNote(app.id, noteText), 400);
    return () => clearTimeout(timer);
  }, [app.id, noteText]);

  // Vérifie si cette app précise fait partie des apps détectées sur le téléphone,
  // pour proposer sa désinstallation directement depuis le détail.
  useEffect(() => {
    if (!isNativeAndroid || !packageName) {
      setIsInstalledOnDevice(false);
      return;
    }
    let cancelled = false;
    InstalledApps.getInstalledPackages()
      .then(({ packages }) => {
        if (!cancelled) setIsInstalledOnDevice((packages || []).includes(packageName));
      })
      .catch(() => {
        if (!cancelled) setIsInstalledOnDevice(false);
      });
    return () => {
      cancelled = true;
    };
  }, [packageName]);

  // Analyse technique locale (permissions, Google, SDK, trackers...) — voir
  // src/technical/. Uniquement pour une app réellement installée sur
  // l'appareil ; totalement indépendante du Trusti-Score éditorial ci-dessus.
  const technicalAnalysis = useTechnicalAnalysis(isInstalledOnDevice ? packageName : null);

  const handleUninstall = () => {
    if (!packageName) return;
    requestUninstall(packageName).catch((error) => {
      console.error('Désinstallation impossible:', error);
      window.alert(t('appDetail.detail.uninstallFailed'));
    });
  };

  // Fusionner allApps avec les apps chargées dynamiquement
  // Dédoublonné par id : une app chargée dynamiquement peut aussi arriver
  // ensuite dans allApps, ce qui l'afficherait deux fois dans les relations.
  const availableApps = [...new Map(
    [...allApps, ...loadedApps].map(a => [String(a.id), a])
  ).values()];

  // Charger les apps manquantes pour les relations
  useEffect(() => {
    const loadMissingApps = async () => {
      if (!app.alternativeAppIds && !app.replacesAppIds) return;

      // Collecter tous les IDs des relations
      const allRelationIds = [
        ...(app.alternativeAppIds || []),
        ...(app.replacesAppIds || [])
      ];

      if (allRelationIds.length === 0) return;

      // Identifier les IDs qui ne sont pas dans allApps
      const existingIds = new Set(allApps.map(a => String(a.id)));
      const missingIds = allRelationIds
        .map(id => String(id))
        .filter(id => !existingIds.has(id));

      if (missingIds.length === 0) return;

      // Charger les apps manquantes
      setIsLoadingRelations(true);
      try {
        const response = await fetch(appsUrl(`ids=${missingIds.join(',')}`));
        const data = await response.json();
        
        if (data.success && data.apps) {
          setLoadedApps(data.apps);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des apps liées:', error);
      } finally {
        setIsLoadingRelations(false);
      }
    };

    loadMissingApps();
  }, [app.id, app.alternativeAppIds, app.replacesAppIds, allApps]);

  // Utiliser directement les relations calculées par le serveur
  // alternativeAppIds = apps avec meilleur score dans la même catégorie
  const alternatives = availableApps.filter(altApp =>
    app.alternativeAppIds && app.alternativeAppIds.includes(String(altApp.id))
  ).sort(compareAlternatives);

  const alternativesBlock = useRef(null);
  // « Reprendre » depuis « Migrations en cours » : le parcours s'ouvre dès que les
  // alternatives sont chargées (une seule fois).
  const resumeHandled = useRef(false);
  useEffect(() => {
    if (resumeHandled.current || isLoadingRelations || !alternatives.length) return;
    if (!resumeMigration && !app.linkView) return;
    // Attendre le premier chargement des relations, même en cas de liste partielle.
    const frame = requestAnimationFrame(() => {
      resumeHandled.current = true;
      if ((resumeMigration || app.linkView === 'migration') && canStartMigration(app, alternatives)) {
        setShowMigrationGuide(true);
      } else {
        alternativesBlock.current?.focus({ preventScroll: true });
        alternativesBlock.current?.scrollIntoView({ block: 'start' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [resumeMigration, app.linkView, isLoadingRelations, alternatives.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // replacesAppIds = apps avec pire score dans la même catégorie
  const replacedApps = availableApps.filter(replacedApp => 
    app.replacesAppIds && app.replacesAppIds.includes(String(replacedApp.id))
  );

  // Handler pour le clic sur une alternative
  const handleAlternativeClick = (e, alternative) => {
    e.preventDefault();
    e.stopPropagation();
    if (onSelectApp) {
      onSelectApp(alternative);
    }
  };

  // Formater la date de mise à jour
  const formatUpdateDate = (dateString) => {
    if (!dateString) return t('common.unavailable');
    try {
      return formatDate(new Date(dateString), { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return t('common.unavailable');
    }
  };

  // Traduire/formater les noms de permissions
  const formatPermissionName = (permission) => {
    // Mapper les permissions Android communes vers du texte français
    const permissionMap = t('appDetail.detail.permissionNames');
    
    return permissionMap[permission] || permission.replace(/_/g, ' ').toLowerCase();
  };

  const isMobile = useIsMobile();
  const gradeInfo = GRADE_INFO;
  // Détail d'évaluation chargé en ligne ; masqué en mode enfant pour l'instant.
  const assessmentState = useAssessment(app.id);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(onClose, 240);
  };

  // Partage de la fiche : lien public https://app.trusti-score.eu/?app=<id>,
  // qui ouvre cette fiche sur le web ou dans l'APK (menu de partage natif).
  const handleShare = () => {
    const url = buildAppShareUrl(app.id, {
      isNative: isNativeAndroid,
      location: typeof window !== 'undefined' ? window.location : undefined,
    });
    const { title, text } = buildAppShareText(app);
    shareText(title, text, url);
  };

  // Bloc réutilisable pour une app liée (alternative ou remplacée).
  // showTeamPick : entoure le « choix de l'équipe » (liste des alternatives uniquement)
  const RelatedAppRow = ({ app: relatedApp, showTeamPick = false }) => {
    const isTeamPick = showTeamPick && relatedApp.isTeamPick;
    return (
    <div
      onClick={(e) => handleAlternativeClick(e, relatedApp)}
      className={`rounded-xl p-3 flex items-center gap-2.5 shadow-sm hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer ${
        isTeamPick
          ? 'relative pt-4 bg-gradient-to-br from-amber-50 to-yellow-50 ring-2 ring-amber-400 shadow-[0_4px_18px_rgba(251,191,36,0.45)]'
          : 'bg-white'
      }`}
    >
      {isTeamPick && (
        <span className="absolute -top-3 left-3 inline-flex items-center gap-1 bg-gradient-to-r from-yellow-300 to-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-tight px-2.5 py-1 rounded-full shadow-md">
          <Star size={11} fill="currentColor" className="motion-safe:animate-sparkle" /> {t('appDetail.detail.easySwitch')}
        </span>
      )}
      <div className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 bg-slate-100">
        {relatedApp.icon && relatedApp.icon.startsWith('http') ? (
          <AppIconImage src={relatedApp.icon} name={relatedApp.name} />
        ) : (
          <div className={`${relatedApp.color || 'bg-slate-500'} w-full h-full flex items-center justify-center text-lg text-white`}>
            {relatedApp.icon || relatedApp.name?.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex-grow min-w-0">
        <h4 className="font-black text-sm text-slate-900">{relatedApp.name}</h4>
        <p className="text-[11px] text-slate-500 line-clamp-1">{relatedApp.reason?.trim() || relatedApp.description}</p>
        {isTeamPick && relatedApp.teamPickReason && (
          <p className="text-[11px] text-slate-700 mt-1.5 bg-white/70 rounded-lg px-2 py-1">🙌 <b>{t('appDetail.detail.weLoveIt')}</b> {relatedApp.teamPickReason}</p>
        )}
      </div>
      <div className="shrink-0"><ScoreIndicator grade={relatedApp.grade} /></div>
    </div>
    );
  };

  const SkeletonRow = () => (
    <div className="bg-white rounded-xl p-3 flex items-center gap-2.5 shadow-sm animate-pulse">
      <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0" />
      <div className="flex-grow space-y-2">
        <div className="h-3 bg-slate-200 rounded w-3/4" />
        <div className="h-2 bg-slate-100 rounded w-full" />
      </div>
      <div className="w-8 h-8 rounded-lg bg-slate-200 shrink-0" />
    </div>
  );

  const pageAnim = isExiting
    ? (isMobile ? 'detailSlideDown 0.24s ease-in forwards' : 'detailFadeOut 0.2s ease-in forwards')
    : (isMobile ? 'detailSlideUp 0.32s cubic-bezier(0.22, 1, 0.36, 1)' : 'detailFadeIn 0.22s ease-out');

  return (
    <div
      className="min-h-screen bg-transparent font-sans text-slate-900 pb-16 md:pb-0"
      style={{ animation: pageAnim }}
    >
      <style>{ANIM_STYLES}</style>

      {/* ── Header ── */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
          {/* closeAsCross : fiche affichée en panneau (ex. kit de démarrage), une croix « Fermer » plutôt qu'un retour */}
          <button
            onClick={handleClose}
            aria-label={closeAsCross ? t('appDetail.detail.closeSheet') : t('appDetail.detail.back')}
            title={closeAsCross ? t('appDetail.detail.close') : undefined}
            className={closeAsCross
              ? 'w-10 h-10 -ml-1 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors active:scale-90'
              : 'w-12 h-12 -ml-3 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors active:scale-90'}
          >
            {closeAsCross ? <X size={20} /> : <ChevronLeft size={24} />}
          </button>
          <div className="text-[11px] font-black uppercase text-slate-400 tracking-widest">{t('appDetail.detail.details')}</div>
          <div className="flex items-center gap-1 -mr-2">
            <button
              onClick={handleShare}
              aria-label={t('appDetail.detail.shareAria', { name: app.name })}
              title={t('appDetail.detail.share')}
              className="w-12 h-12 flex items-center justify-center rounded-full text-slate-400 hover:text-indigo-600 transition-colors active:scale-90"
            >
              <Share2 size={22} />
            </button>
            {/* Absent quand la fiche est ouverte hors de l'app principale (page ?organisation) */}
            {onToggleMyApp && (
              <button
                onClick={(e) => onToggleMyApp(e, app.id)}
                aria-label={isInMyApps ? t('appDetail.detail.removeMyApps') : t('appDetail.detail.addMyApps')}
                className={`w-12 h-12 flex items-center justify-center rounded-full transition-colors ${isInMyApps ? 'text-indigo-600 bg-indigo-50' : 'text-slate-200 hover:text-indigo-400'}`}
              >
                {isInMyApps ? <CheckCircle size={24} /> : <PlusCircle size={24} />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Contenu 2 colonnes sur desktop ── */}
      <main className={isMobile ? 'p-4' : 'max-w-5xl mx-auto p-6 flex gap-6 items-start'}>

        {/* ── Colonne gauche : identité ── */}
        <div className={isMobile ? '' : 'w-72 shrink-0 sticky top-[69px]'} style={sectionAnim(60)}>

          {/* Carte hero */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col items-center text-center mb-4">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-md mb-4 overflow-hidden">
              {app.icon && app.icon.startsWith('http') ? (
                <AppIconImage src={app.icon} name={app.name} />
              ) : (
                <div className={`${app.color} w-full h-full flex items-center justify-center text-4xl text-white`}>
                  {app.icon || app.name?.charAt(0)}
                </div>
              )}
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">{app.name}</h2>
            {app.category && (
              <div className="mb-4 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold uppercase tracking-wide">
                {categoryLabel(app.category)}
              </div>
            )}
            <ScoreIndicator grade={app.grade} size="large" />
          </div>

          {/* Ma note (locale uniquement, jamais envoyée au serveur) — repliée
              par défaut pour rester discrète, un simple lien suffit à l'ouvrir. */}
          <div className="mb-4 px-1">
            {isNoteOpen ? (
              <div>
                <button
                  type="button"
                  onClick={() => setIsNoteOpen(false)}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-slate-600 mb-1.5"
                >
                  <StickyNote size={12} /> {t('appDetail.detail.myNote')}
                </button>
                <textarea
                  autoFocus
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={t('appDetail.detail.notePlaceholder')}
                  rows={2}
                  className="w-full text-xs text-slate-600 placeholder:text-slate-300 bg-slate-50/70 rounded-lg p-2.5 border border-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-200 resize-none"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsNoteOpen(true)}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 hover:text-slate-500 transition-colors"
              >
                <StickyNote size={12} /> {t('appDetail.detail.addNote')}
              </button>
            )}
          </div>

          {/* Installée sur cet appareil */}
          {isInstalledOnDevice && (
            <div className="bg-red-50 rounded-2xl p-4 border border-red-200 mb-4">
              <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 mb-2 flex items-center gap-2">
                <Trash2 size={16} className="text-red-600" /> {t('appDetail.detail.installed')}
              </h3>
              <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                {t('appDetail.detail.installedBody')}
              </p>
              <button
                onClick={handleUninstall}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all active:scale-[0.98]"
              >
                <Trash2 size={14} /> {t('appDetail.detail.uninstall')}
              </button>
            </div>
          )}

          {/* Télécharger */}
          {(app.playStoreUrl || app.appleStoreUrl || app.fDroidUrl || app.website) && (
            <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl p-4 border border-emerald-200 mb-4">
              <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 mb-3 flex items-center gap-2">
                <ExternalLink size={16} className="text-emerald-600" /> {t('appDetail.detail.download')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {app.playStoreUrl && (
                  <a href={app.playStoreUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 bg-white hover:bg-emerald-100 text-emerald-700 font-bold text-xs py-2.5 px-3 rounded-xl transition-all border-2 border-emerald-200 hover:border-emerald-400 shadow-sm">
                    <img src="/assets/stores/play-store.png" alt="Play Store" className="w-5 h-5" />
                    Play Store
                  </a>
                )}
                {app.appleStoreUrl && (
                  <a href={app.appleStoreUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs py-2.5 px-3 rounded-xl transition-all border-2 border-slate-200 hover:border-slate-400 shadow-sm">
                    <img src="/assets/stores/app-store.png" alt="App Store" className="w-5 h-5" />
                    App Store
                  </a>
                )}
                {app.fDroidUrl && (
                  <a href={app.fDroidUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 bg-white hover:bg-blue-100 text-blue-700 font-bold text-xs py-2.5 px-3 rounded-xl transition-all border-2 border-blue-200 hover:border-blue-400 shadow-sm">
                    <img src="/assets/stores/f-droid.png" alt="F-Droid" className="w-5 h-5" />
                    F-Droid
                  </a>
                )}
                {app.website && (
                  <a href={app.website} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 bg-white hover:bg-purple-100 text-purple-700 font-bold text-xs py-2.5 px-3 rounded-xl transition-all border-2 border-purple-200 hover:border-purple-400 shadow-sm">
                    <span className="text-lg">🌐</span>
                    {t('appDetail.detail.website')}
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Bouton retour (desktop) */}
          {!isMobile && (
            <button onClick={handleClose}
              className="w-full py-3 bg-slate-900 hover:bg-slate-700 text-white rounded-xl font-black text-sm uppercase tracking-widest transition-colors active:scale-[0.98]">
              {t('appDetail.detail.backArrow')}
            </button>
          )}
        </div>

        {/* ── Colonne droite : analyse & relations ── */}
        <div className={isMobile ? '' : 'flex-1 min-w-0'} style={sectionAnim(isMobile ? 100 : 120)}>

          {/* Pourquoi cette note ? */}
          {(() => {
            const info = gradeInfo.find(g => g.grade === app.grade);
            return (
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
                <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 mb-3 flex items-center gap-2">
                  <ShieldCheck size={16} className="text-indigo-600" /> {t('appDetail.detail.whyGrade')}
                </h3>
                {info && (
                  <div className="mb-3 pb-3 border-b border-slate-100">
                    <p className={`text-xs font-black uppercase tracking-wider mb-1 ${
                      app.grade === 'C' || app.grade === 'D' ? 'text-slate-800' : 'text-indigo-700'
                    }`}>{info.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{info.description}</p>
                  </div>
                )}
                <p className="text-sm text-slate-600 leading-relaxed">{app.reason}</p>
                <a
                  href={t('common.siteUrl')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 text-xs text-indigo-600 hover:text-indigo-800 font-semibold transition-colors"
                >
                  <ExternalLink size={12} />
                  {t('appDetail.detail.methodology')}
                </a>
                <a
                  href="https://trusti-score.eu/association"
                  hrefLang="fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 w-fit py-2 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                >
                  <ExternalLink size={12} />
                  {t('common.aboutScore')}
                </a>
                {app.updatedAt && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                    <Calendar size={12} />
                    <span>{t('appDetail.detail.updatedOn', { date: formatUpdateDate(app.updatedAt) })}</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Détail de l'évaluation TrustiScore (critères, sources) — masqué en mode enfant */}
          <AssessmentDetail status={assessmentState.status} assessment={assessmentState.assessment} app={app} />
          <AppEventsList events={assessmentState.events} />

          {/* Alternatives */}
          {((isLoadingRelations && app.alternativeAppIds?.length > 0) || alternatives.length > 0) && (
            <div ref={alternativesBlock} tabIndex={-1} className="mb-4 relative scroll-mt-20">
              {!isLoadingRelations && (
                <div className="absolute -top-2 -right-2 z-10">
                  <div className="bg-indigo-600 text-white text-xs font-black px-2.5 py-1 rounded-full shadow-lg animate-bounce">
                    {t('appDetail.detail.alternatives', { count: alternatives.length })}
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-4 border-2 border-indigo-200 shadow-sm relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20 animate-shimmer pointer-events-none" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 flex items-center gap-2">
                      <ArrowRight size={16} className="text-indigo-600 animate-pulse" /> {t('appDetail.detail.alternativesTitle')}
                    </h3>
                    {!isLoadingRelations && (
                      <div className="bg-emerald-100 text-emerald-700 text-[11px] font-black px-2 py-0.5 rounded-full">
                        {t('appDetail.detail.betterGrades')}
                      </div>
                    )}
                  </div>
                  <div className="space-y-3">
                    {isLoadingRelations
                      ? [1, 2].map(i => <SkeletonRow key={i} />)
                      : alternatives.map(alt => <RelatedAppRow key={alt.id} app={alt} showTeamPick />)
                    }
                  </div>
                  {!isLoadingRelations && canStartMigration(app, alternatives) && (
                    <button
                      onClick={() => setShowMigrationGuide(true)}
                      className="w-full mt-3 min-h-[48px] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm py-3 px-3 rounded-xl transition-all active:scale-[0.98]"
                    >
                      <Route size={14} /> {t('appDetail.detail.migrateSteps')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Choisir une autre alternative (popup de sélection) */}
          {isInMyApps && onChangeAlternative && app.grade !== 'A' && (
            <button
              onClick={() => onChangeAlternative(app.id)}
              className="w-full mb-4 min-h-[48px] flex items-center justify-center gap-2 bg-white border-2 border-indigo-200 text-indigo-700 font-bold text-sm py-3 px-4 rounded-xl transition-all active:scale-[0.98]"
            >
              <ArrowRight size={16} /> {t('appDetail.detail.changeAlternative')}
            </button>
          )}

          {/* Remplace */}
          {((isLoadingRelations && app.replacesAppIds?.length > 0) || replacedApps.length > 0) && (
            <div className="mb-4">
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-4 border-2 border-orange-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-orange-600" /> {t('appDetail.detail.replaces')}
                  </h3>
                  {!isLoadingRelations && (
                    <div className="bg-orange-100 text-orange-700 text-[11px] font-black px-2 py-0.5 rounded-full">
                      {t('appDetail.detail.apps', { count: replacedApps.length })}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  {isLoadingRelations
                    ? [1].map(i => <SkeletonRow key={i} />)
                    : replacedApps.map(r => <RelatedAppRow key={r.id} app={r} />)
                  }
                </div>
              </div>
            </div>
          )}

          {/* Permissions Android */}
          {app.permissions && app.permissions.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
              <h3 className="font-black text-xs uppercase tracking-tight text-slate-800 mb-3 flex items-center gap-2">
                <Shield size={16} className="text-orange-600" /> {t('appDetail.detail.permissions')}
              </h3>
              <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 gap-1.5'}>
                {app.permissions.map((permission, index) => (
                  <div key={index} className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
                    <span className="text-[11px]">{formatPermissionName(permission)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 🔎 Analyse technique — tout en bas de la fiche, repliée par défaut
              (accordéon) : bloc secondaire et volumineux, indépendant du
              Trusti-Score. Visible uniquement si l'app est détectée installée
              sur l'appareil (app Android native). */}
          <TechnicalAnalysisSection
            status={technicalAnalysis.status}
            analysis={technicalAnalysis.analysis}
            error={technicalAnalysis.error}
          />

          {/* Bouton retour (mobile uniquement) */}
          {isMobile && (
            <button onClick={handleClose}
              className="w-full py-4 bg-slate-900 text-white rounded-xl font-black text-sm uppercase tracking-widest active:scale-[0.98] transition-transform">
              {t('appDetail.detail.back')}
            </button>
          )}
        </div>

      </main>

      {showMigrationGuide && (
        <MigrationGuideModal
          app={app}
          alternatives={alternatives}
          onComplete={onCompleteMigration}
          onClose={() => setShowMigrationGuide(false)}
        />
      )}
    </div>
  );
};

export default AppDetailModal;
