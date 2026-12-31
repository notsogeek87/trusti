import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../../android/app/' + path, import.meta.url), 'utf8');
const builds = read('build.gradle').split('buildTypes {')[1];

test('Le nettoyage avancé suit les variantes qui déclarent l’accès aux fichiers', () => {
  assert.match(read('src/main/AndroidManifest.xml'), /android.permission.MANAGE_EXTERNAL_STORAGE"/);
  assert.match(read('src/release/AndroidManifest.xml'), /android.permission.MANAGE_EXTERNAL_STORAGE"\s+tools:node="remove"/);
  for (const variant of ['debug', 'githubRelease', 'release']) {
    const block = builds.split(variant + ' {')[1].split('}')[0];
    assert.ok(block.includes(`"ADVANCED_CLEANER_ENABLED", "${variant !== 'release'}"`), variant);
  }
  const plugin = read('src/main/java/eu/trusti/app/SystemCleanerPlugin.java');
  assert.match(plugin, /return BuildConfig\.ADVANCED_CLEANER_ENABLED && Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.R/);
  assert.match(plugin, /void openAccessSettings\(PluginCall call\)\s*\{\s*if \(!isSupported\(\)\)/);
});

test('Le nettoyage reste masqué tant que le support natif n’est pas confirmé', () => {
  const section = readFileSync(new URL('../../src/components/SystemCleanerSection.jsx', import.meta.url), 'utf8');
  assert.match(section, /if \(!access\?\.supported\) return null;\s+return \(/);
  assert.doesNotMatch(section, /openStorageManager/);
  assert.doesNotMatch(read('src/main/java/eu/trusti/app/SystemCleanerPlugin.java'), /ACTION_MANAGE_STORAGE/);
});
