import test from 'node:test';
import assert from 'node:assert/strict';
import { androidDestination, androidIntent, PLAY_STORE } from '../../src/utils/androidLink.js';

test('Android ouvre la fiche sélectionnée ou la fiche Play de Trusti', () => {
  const [uri, intent] = androidIntent('eko-42', 'applications').split('#Intent;');
  assert.equal(intent, 'scheme=trusti;package=eu.trusti.app;S.browser_fallback_url=' + encodeURIComponent(PLAY_STORE) + ';end');
  assert.deepEqual(androidDestination(uri.replace('intent:', 'trusti:')), { appId: 'eko-42' });
});

test('Android accepte les onglets publics et refuse les autres destinations', () => {
  assert.deepEqual(androidDestination('trusti://open/?tab=my_apps'), { tab: 'my_apps' });
  for (const url of [undefined, 'invalid', 'https://open/?app=eko', 'trusti://other/?app=eko',
    'trusti://open/?app=../eko', 'trusti://open/?tab=storage']) {
    assert.equal(androidDestination(url), null);
  }
});

test('les vues de fiche autorisées survivent au passage web vers Android', () => {
  for (const view of ['migration', 'alternatives']) {
    assert.deepEqual(androidDestination(androidIntent('gmail', null, view).split('#Intent;')[0].replace('intent:', 'trusti:')), { appId: 'gmail', view });
  }
  assert.deepEqual(androidDestination('trusti://open/?app=gmail&view=inconnue'), { appId: 'gmail' });
});
