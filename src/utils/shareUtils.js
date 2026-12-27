/**
 * Utilitaires pour le partage de contenu
 */

import { Share } from '@capacitor/share';
import { isNativeAndroid } from './platform';
import { getShareBaseUrl, parseSharedAppId, SHARED_APP_PARAM, joinShareMessage } from './appShareLink';
import { t } from '../i18n/index.js';

/**
 * Partage du texte (et éventuellement un lien) via le vrai menu de partage
 * du système : plugin natif Capacitor dans l'APK Android, sinon API Web
 * Share du navigateur, avec copie dans le presse-papiers en dernier recours.
 *
 * @param {string} title - Titre du partage
 * @param {string} text - Texte lisible (fallback pour les canaux sans lien)
 * @param {string} [url] - Lien profond permettant de réimporter la sélection
 */
export const shareText = async (title, text, url) => {
  // Le lien est intégré au texte, sur sa propre ligne : passé à part (champ
  // `url`), Android et la plupart des messageries le collent au texte sans
  // retour à la ligne.
  const message = joinShareMessage(text, url);

  if (isNativeAndroid) {
    try {
      await Share.share({ title, text: message });
    } catch (err) {
      // Partage annulé par l'utilisateur
    }
    return;
  }

  if (navigator.share) {
    try {
      await navigator.share({ title, text: message });
    } catch (err) {
      // Partage annulé par l'utilisateur
    }
  } else {
    try {
      await navigator.clipboard.writeText(message);
      alert(t('main.share.copied'));
    } catch (err) {
      console.error('Erreur lors de la copie', err);
    }
  }
};

/**
 * Construit un lien profond (deep link) partageable à partir de l'origine
 * courante. Le destinataire qui l'ouvre pourra réimporter la sélection.
 *
 * @param {Object} params
 * @param {Array<string|number>} [params.apps] - IDs des apps sélectionnées
 * @param {Array<{id: string|number, customAlt?: string}>} [params.migrations]
 *   - Migrations (app → alternative). `customAlt` est optionnel : sans lui,
 *     l'alternative par défaut de la base est utilisée côté destinataire.
 * @returns {string} URL absolue partageable
 */
export const buildShareUrl = ({ apps = [], migrations = [] } = {}) => {
  // Dans l'APK, l'origine est https://localhost : on partage le site public.
  const base = getShareBaseUrl({ isNative: isNativeAndroid, location: window.location });
  const query = new URLSearchParams();

  if (apps.length > 0) {
    query.set('apps', apps.map(String).join(','));
  }

  if (migrations.length > 0) {
    // Chaque entrée : "id" ou "id~<nom encodé>" pour une alternative personnalisée
    const encoded = migrations.map(({ id, customAlt }) =>
      customAlt ? `${id}~${encodeURIComponent(customAlt)}` : String(id)
    );
    query.set('mig', encoded.join(','));
  }

  const qs = query.toString();
  return qs ? `${base}?${qs}` : base;
};

/**
 * Lit les paramètres de partage présents dans l'URL courante.
 *
 * @returns {{ appIds: string[], migrations: Array<{id: string, customAlt?: string}> }}
 *   Structure vide si aucun paramètre de partage n'est présent.
 */
export const parseShareParams = (search = window.location.search) => {
  const params = new URLSearchParams(search);
  const result = { appIds: [], migrations: [] };

  const appsParam = params.get('apps');
  if (appsParam) {
    result.appIds = appsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const migParam = params.get('mig');
  if (migParam) {
    result.migrations = migParam
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const sepIndex = entry.indexOf('~');
        if (sepIndex === -1) {
          return { id: entry };
        }
        const id = entry.slice(0, sepIndex);
        const customAlt = decodeURIComponent(entry.slice(sepIndex + 1));
        return { id, customAlt };
      })
      .filter(({ id }) => Boolean(id));
  }

  return result;
};

/**
 * Indique si l'URL courante contient des paramètres de partage à importer.
 */
export const hasShareParams = () => {
  const { appIds, migrations } = parseShareParams();
  return appIds.length > 0 || migrations.length > 0 || Boolean(getSharedAppIdFromUrl());
};

/**
 * ID de la fiche app partagée (?app=<id>) présente dans l'URL courante.
 *
 * @returns {string|null}
 */
export const getSharedAppIdFromUrl = () => parseSharedAppId(window.location.search);

/**
 * Retire les paramètres de partage de l'URL sans recharger la page.
 */
export const clearShareParams = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete('apps');
  url.searchParams.delete('mig');
  if (url.searchParams.has(SHARED_APP_PARAM)) url.searchParams.delete('view');
  url.searchParams.delete(SHARED_APP_PARAM);
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
};
