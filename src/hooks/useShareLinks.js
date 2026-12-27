import { App as CapacitorApp } from '@capacitor/app';
import { isNativeAndroid } from '../utils/platform';
import { parseAppView } from '../utils/appShareLink';
import { androidDestination } from '../utils/androidLink';
import { useState, useEffect, useCallback } from 'react';
import { TABS } from '../constants/tabs';
import { API_URL, appsUrl } from '../utils/apiConfig';
import { parseShareParams, clearShareParams, getSharedAppIdFromUrl } from '../utils/shareUtils';
import { t } from '../i18n/index.js';

/**
 * Liens de partage reçus au chargement : `?app=<id>` ouvre la fiche de l'app,
 * `?apps=...` et/ou `?mig=...` proposent l'import d'une sélection. L'URL est
 * nettoyée ensuite.
 */
export const useShareLinks = ({ onAndroidDestination, openAppDetail, closeStorageManager, addMyApps, importMigrations, setActiveTab, toast }) => {
  const [pendingImport, setPendingImport] = useState(null);

  // L'app partagée n'est pas forcément dans la page de liste déjà chargée :
  // on la charge par son ID.
  const openSharedApp = useCallback(async (appId, linkView) => {
    try {
      const response = await fetch(appsUrl(`ids=${encodeURIComponent(appId)}`));
      const data = await response.json();
      const found = data.success && Array.isArray(data.apps) ? data.apps[0] : null;
      if (!found) {
        toast.error(t('main.share.appGone'));
        return;
      }
      closeStorageManager();
      openAppDetail({
        ...found,
        linkView,
        id: String(found.id),
        replacesAppId: found.replacesAppId ? String(found.replacesAppId) : undefined,
        replacesAppIds: found.replacesAppIds ? found.replacesAppIds.map(String) : undefined,
      });
    } catch (error) {
      console.error("Erreur lors de l'ouverture de l'app partagée:", error);
      toast.error(t('main.share.openFailed'));
    }
  }, [openAppDetail, closeStorageManager, toast]);

  useEffect(() => {
    const sharedAppId = getSharedAppIdFromUrl();
    const { appIds, migrations } = parseShareParams();
    if (sharedAppId) {
      openSharedApp(sharedAppId, parseAppView(window.location.search));
    } else if (appIds.length > 0 || migrations.length > 0) {
      setPendingImport({ appIds, migrations });
    }
    if (sharedAppId || appIds.length > 0 || migrations.length > 0) {
      clearShareParams();
    }
  }, []);

  useEffect(() => {
    if (!isNativeAndroid) return;
    let active = true;
    let received = false;
    const open = (event) => {
      const destination = androidDestination(event?.url);
      if (!active || !destination) return;
      received = true;
      onAndroidDestination(destination);
      if (destination.appId) openSharedApp(destination.appId, destination.view);
    };
    const listener = CapacitorApp.addListener('appUrlOpen', open);
    CapacitorApp.getLaunchUrl().then(event => {
      if (!received) open(event);
    }).catch(console.warn);
    return () => {
      active = false;
      listener.then(handle => handle.remove()).catch(console.warn);
    };
  }, []);

  // Confirmation de l'import : la sélection est appliquée sur cet appareil
  const confirmImport = ({ appIds = [], migrations = [] }) => {
    if (appIds.length > 0) addMyApps(appIds.map(String));
    if (migrations.length > 0) importMigrations(migrations);
    setActiveTab(TABS.MY_APPS);
    setPendingImport(null);
  };

  const cancelImport = () => setPendingImport(null);

  return { pendingImport, confirmImport, cancelImport };
};
