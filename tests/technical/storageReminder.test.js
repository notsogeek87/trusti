import test from 'node:test';
import assert from 'node:assert/strict';
import { takeStorageReminder, postponeStorageReminder } from '../../src/utils/storageReminder.js';

test('Premier rappel après 30 jours, puis délai renouvelé après affichage ou visite', () => {
  const day = 86400000;
  let stored = null;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => stored,
    setItem: (_, value) => { stored = value; },
  } });
  try {
    assert.equal(takeStorageReminder(day), false);
    assert.equal(takeStorageReminder(30 * day), false);
    assert.equal(takeStorageReminder(31 * day), true);
    assert.equal(takeStorageReminder(31 * day), false);
    postponeStorageReminder(60 * day);
    assert.equal(takeStorageReminder(61 * day), false);
    assert.equal(takeStorageReminder(90 * day), true);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
