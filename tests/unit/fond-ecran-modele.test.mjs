// Fond d'écran : pointage d'un match en direct, matchs en cours seulement.
import assert from 'node:assert/strict';
import './_env.mjs';
const w = await import('../../src/lib/wallpaper.js');
const now = new Date(2026, 8, 29, 20, 0);
const at = (h) => new Date(2026, 8, 29, h, 0);
const side = (id, score) => ({ id, abbr: id, name: id, score });
const g = (id, state, startsAt, hs, as, extra = {}) => ({ id, leagueId: 'nhl', kind: 'match', state, startsAt, statusText: '', clock: '', home: side('MTL', hs), away: side('TOR', as), ...extra });
// Match en direct connu seulement par le calendrier (sans pointage) : le tableau du moment le remplace.
const stale = g('m1', 'in', at(19), '–', '–', { clock: '9:55' });
const board = g('m1', 'in', at(19), '2', '1', { clock: '4:10' });
let m = w.buildModel({ today: [], teamGames: [{ key: 'nhl:MTL', games: [stale] }], fresh: [board], now });
assert.deepEqual([m.hero.home.score, m.hero.away.score], ['2', '1']);
m = w.buildModel({ today: [], teamGames: [], fresh: [board], now });
assert.equal(m.heroes.length, 0, '`fresh` n\'ajoute pas de match non suivi');
m = w.buildModel({ today: [g('m1', 'pre', at(19), '–', '–')], teamGames: [{ key: 'nhl:MTL', games: [board] }], now });
assert.deepEqual([m.hero.state, m.hero.home.score], ['in', '2']);
const swapped = { ...board, home: board.away, away: board.home };
m = w.buildModel({ today: [], teamGames: [{ key: 'nhl:MTL', games: [swapped] }], fresh: [stale], now });
assert.match(m.hero.when, /9:55/);
assert.deepEqual([m.hero.home.score, m.hero.away.score], ['2', '1']);
// Un match fini ne prend pas le pointage d'une vieille copie en direct.
m = w.buildModel({ today: [g('m2', 'post', at(13), '', '')], teamGames: [{ key: 'nhl:MTL', games: [g('m2', 'in', at(13), '1', '0')] }], now });
assert.equal(m.hero.home.score, '');
// Matchs en cours : ni prochain match en grand, ni liste « À venir ».
const later = g('m3', 'pre', new Date(2026, 9, 2, 19), '–', '–');
const tonight = g('m4', 'pre', at(22), '–', '–');
m = w.buildModel({ today: [board, tonight], teamGames: [{ key: 'nhl:MTL', games: [later] }], now, heroMax: 4 });
assert.deepEqual([m.heroes.map((h) => h.id), m.upcoming, m.today], [['m1'], [], []]);
m = w.buildModel({ today: [tonight], teamGames: [{ key: 'nhl:MTL', games: [later] }], now, heroMax: 4 });
assert.deepEqual([m.heroes.map((h) => h.id), m.upcoming.map((r) => r.id)], [['m4'], ['m3']]);
// Redessin : l'horloge seule ne change pas la clé « calme » ; un but, oui.
const k = (clock, hs) => {
  const md = w.buildModel({ today: [g('m9', 'in', at(19), hs, '1', { clock, statusText: '2e période' })], now });
  return [w.modelKey(md), w.modelKey(md, { clock: false })];
};
const [a1, c1] = k('12:00', '2');
const [a2, c2] = k('11:30', '2');
const [, c3] = k('11:30', '3');
assert.notEqual(a1, a2);
assert.equal(c1, c2);
assert.notEqual(c2, c3);
console.log('fond-ecran-modele OK');
