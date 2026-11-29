// Version Mac : verre Liquid Glass toujours actif, pas de fonctions propres à Windows.
import assert from 'node:assert/strict';
import './_env.mjs';
Object.defineProperty(globalThis, 'navigator', {
  value: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15' },
  configurable: true,
});
const { isMac, widgetModeFor } = await import('../../src/lib/platform.js');
const { glassMode } = await import('../../src/lib/glass.js');
const { loadPrefs } = await import('../../src/lib/store.js');
assert.equal(isMac, true);
assert.equal(glassMode({}), 'native');
assert.equal(glassMode({ glass: 'off' }), 'native');
for (const m of ['desktop', 'wallpaper', 'both']) assert.equal(widgetModeFor(m), 'always');
for (const m of ['always', 'live', 'never']) assert.equal(widgetModeFor(m), m);
assert.equal(widgetModeFor('wallpaper', false), 'wallpaper'); // Windows : inchangé
localStorage.setItem('sports-counter.prefs.v1', JSON.stringify({ widgetMode: 'both' }));
assert.equal(loadPrefs().widgetMode, 'always');
console.log('mac OK');
