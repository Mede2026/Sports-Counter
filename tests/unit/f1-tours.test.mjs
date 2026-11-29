// F1 : « Tour 54 / 56 » pendant la course (ESPN ne donne que le tour en cours).
import assert from 'node:assert/strict';
import './_env.mjs';
const { lapsText, normalizeEvents } = await import('../../src/lib/espn/scoreboard.js');
assert.equal(lapsText('MSC Cruises United States GP', 'Course', 'in', 54), 'Tour 54 / 56');
assert.equal(lapsText('Singapore Airlines Singapore GP', 'Course', 'in', 63), 'Tour 62 / 62');
assert.equal(lapsText('Some New GP', 'Course', 'in', 12), 'Tour 12');
assert.equal(lapsText('Singapore GP', 'Sprint', 'in', 8), 'Tour 8');
assert.equal(lapsText('Monaco GP', 'Essais 1', 'in', 20), '');
assert.equal(lapsText('Monaco GP', 'Qualifications', 'in', 18), '');
assert.equal(lapsText('Monaco GP', 'Course', 'post', 78), '');
assert.equal(lapsText('Monaco GP', 'Course', 'in', 0), '');
// Réponse réelle d'ESPN (Austin, course en cours).
const comp = (abbr, state, period, date) => ({ id: abbr, date, type: { abbreviation: abbr }, competitors: [], status: { period, type: { state, shortDetail: state === 'in' ? 'In Progress' : 'Final' } } });
const ev = { id: '1', name: 'MSC Cruises United States GP', shortName: 'MSC Cruises United States GP', date: '2026-10-25T19:00Z',
  competitions: [comp('QUAL', 'post', 18, '2026-10-24T21:00Z'), comp('Race', 'in', 54, '2026-10-25T19:00Z')] };
const [g] = normalizeEvents(ev, 'f1', '');
assert.equal(g.session, 'Course');
assert.equal(g.laps, 'Tour 54 / 56');
assert.equal(g.statusText, 'Tour 54 / 56');
console.log('f1-tours OK');
