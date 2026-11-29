// Effet de verre : placement du fond d'écran derrière la fenêtre.
import assert from 'node:assert/strict';
const { wallpaperPlacement, glassMode } = await import('../../src/lib/glass.js');
const scr = { width: 1920, height: 1080, left: 0, top: 0 };
let p = wallpaperPlacement(3840, 2160, '10', '0', scr, { x: 100, y: 200 });
assert.deepEqual(p, { size: '1920px 1080px', pos: '-100px -200px', repeat: 'no-repeat' });
p = wallpaperPlacement(2520, 1080, '10', '0', scr, { x: 0, y: 0 });
assert.equal(p.size, '2520px 1080px');
assert.equal(p.pos, '-300px 0px');
p = wallpaperPlacement(1920, 1200, '6', '0', scr, { x: 0, y: 0 });
assert.deepEqual([p.size, p.pos], ['1728px 1080px', '96px 0px']);
assert.equal(wallpaperPlacement(800, 600, '2', '0', scr, { x: 0, y: 0 }).size, '1920px 1080px');
assert.equal(wallpaperPlacement(256, 256, '0', '1', scr, { x: 10, y: 10 }).repeat, 'repeat');
p = wallpaperPlacement(1920, 1080, '10', '0', { ...scr, left: 1920 }, { x: 2020, y: 50 });
assert.equal(p.pos, '-100px -50px');
assert.equal(glassMode({}), 'blur');
assert.equal(glassMode({ glass: 'acrylic' }), 'blur');
assert.equal(glassMode({ glass: 'off' }), 'off');
console.log('verre-placement OK');
