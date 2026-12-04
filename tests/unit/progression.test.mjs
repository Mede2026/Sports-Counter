// Barre de progression d'un match en direct.
import assert from 'node:assert/strict';
import './_env.mjs';
const { gameProgress } = await import('../../src/lib/progress.js');
const g = (leagueId, period, clock, state = 'in') => ({ kind: 'match', leagueId, period, clock, state });
assert.equal(gameProgress(g('nhl', 1, '20:00')), 0);
assert.equal(gameProgress(g('nhl', 2, '10:00')), 0.5);
assert.equal(gameProgress(g('nhl', 3, '00:00')), 1);
assert.equal(gameProgress(g('nhl', 4, '03:12')), 1, 'prolongation');
assert.equal(gameProgress(g('nba', 3, '12:00')), 0.5);
assert.equal(gameProgress(g('epl', 2, "67'")), 67 / 90);
assert.equal(gameProgress(g('mlb', 3, '')), 3 / 9);
assert.equal(gameProgress(g('nhl', 1, '10:00', 'pre')), null);
assert.equal(gameProgress(g('nhl', null, '')), null);
console.log('progression OK');
