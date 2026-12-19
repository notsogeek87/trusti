import { parseSharedAppId } from './appShareLink.js';
import { TABS } from '../constants/tabs.js';

export const PLAY_STORE = 'https://play.google.com/store/apps/details?id=eu.trusti.app';
const tabs = [TABS.APPLICATIONS, TABS.MY_APPS, TABS.TOP_ALTERNATIVES];

export function androidIntent(appId, tab) {
  const params = new URLSearchParams(appId != null ? { app: appId } : { tab });
  return `intent://open/?${params}#Intent;scheme=trusti;package=eu.trusti.app;S.browser_fallback_url=${encodeURIComponent(PLAY_STORE)};end`;
}

export function androidDestination(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'trusti:' || url.host !== 'open' || url.pathname !== '/') return null;
    const appId = parseSharedAppId(value);
    if (appId) return { appId };
    const tab = url.searchParams.get('tab');
    return tabs.includes(tab) ? { tab } : null;
  } catch {
    return null;
  }
}
