// L'évènement « but » porte le score après le but (pour le widget WidBar).
import assert from 'node:assert/strict';
import './_env.mjs';
const { remember, detectEvents } = await import('../../src/lib/events.js');
{
  const team = (id, abbr, score) => ({ id, abbr, name: abbr, score: String(score), winner: false });
  const game = (a, h) => ({ id: '1', leagueId: 'nhl', kind: 'match', state: 'in', statusText: '2e période', clock: '07:42', away: team('10', 'TOR', a), home: team('8', 'MTL', h), scorers: { 8: 'Cole Caufield' } });
  const before = remember(new Map(), [game(2, 2)], {});
  const goal = detectEvents(before, [game(2, 3)], {}).find((e) => e.goal);
  assert.ok(goal, 'un évènement but');
  assert.equal(goal.goal.home.score, '3');
  assert.equal(goal.goal.away.abbr, 'TOR');
}
console.log('but-widbar OK');
