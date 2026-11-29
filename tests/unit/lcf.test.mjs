// LCF : tableau des scores officiel de la ligue (ESPN ne la suit plus).
import assert from 'node:assert/strict';
import './_env.mjs';
const sq = (id, name, shortName, score) => ({ id, name, shortName, score });
const MTL = (s) => sq(86680, 'Montreal Alouettes', 'MTL', s); const TOR = (s) => sq(122345, 'Toronto Argonauts', 'TOR', s);
const WPG = (s) => sq(110380, 'Winnipeg Blue Bombers', 'WPG', s); const HAM = (s) => sq(83579, 'Hamilton Tiger-Cats', 'HAM', s);
const TBD = () => sq(0, 'TBD', 'TBD', 0);
const g = (id, date, status, home, away, extra = {}) => ({ id, date, status, homeSquad: home, awaySquad: away, activePeriod: null, clock: null, winner: null, isHidden: false, ...extra });
const ROUNDS = [
  { id: 1, status: 'complete', name: 'Preseason Week 1', type: 'PRE', number: 0, tournaments: [g(10, '2026-05-18T19:00:00+00:00', 'complete', MTL(30), TOR(10), { winner: 86680 })] },
  { id: 2, status: 'complete', name: 'Week 21', type: 'REG', number: 21, tournaments: [
    g(11, '2026-10-23T23:00:00+00:00', 'complete', TOR(16), MTL(33), { winner: 86680 }),
    g(12, '2026-10-24T23:00:00+00:00', 'complete', HAM(20), WPG(20), {}),
  ] },
  { id: 3, status: 'complete', name: 'Semi-Finals', type: 'POST', number: 22, tournaments: [g(13, '2026-10-31T17:00:00+00:00', 'complete', TOR(22), WPG(25), { winner: 110380 })] },
  { id: 4, status: 'scheduled', name: 'Conference Finals', type: 'POST', number: 24, tournaments: [g(14, '2026-11-07T20:00:00+00:00', 'scheduled', MTL(0), WPG(0))] },
  { id: 5, status: 'scheduled', name: '113th Grey Cup', type: 'POST', number: 26, tournaments: [g(15, '2026-11-15T23:00:00+00:00', 'scheduled', TBD(), TBD())] },
];
let calls = 0;
globalThis.fetch = async (url) => {
  calls += 1;
  if (String(url).includes('cflscoreboard')) return { ok: true, status: 200, text: async () => JSON.stringify(ROUNDS), json: async () => ROUNDS };
  return { ok: false, status: 404, text: async () => '', json: async () => ({}) };
};
const C = await import('../../src/lib/cfl.js');
assert.equal(C.cflRoundFr({ name: 'Semi-Finals', type: 'POST' }), 'Demi-finale de division');
assert.equal(C.cflRoundFr({ name: 'Conference Finals', type: 'POST' }), 'Finale de division');
assert.equal(C.cflRoundFr({ name: '113th Grey Cup', type: 'POST' }), '113e Coupe Grey');
assert.equal(C.cflRoundFr({ name: 'Week 21', type: 'REG', number: 21 }), 'Semaine 21');
const now = new Date('2026-11-06T18:00:00Z');
const season = await C.fetchCflSeason(now);
assert.equal(season.length, 6);
const fin = season.find((x) => x.id === 'cfl-11');
assert.deepEqual([fin.away.id, fin.away.abbr, fin.away.score, fin.away.winner, fin.home.id, fin.home.score, fin.state], ['83', 'MTL', '33', true, '85', '16', 'post']);
const df = season.find((x) => x.id === 'cfl-14');
assert.deepEqual([df.state, df.playoffs, df.session, df.home.score, df.away.abbr], ['pre', true, 'Finale de division', '–', 'WPG']);
const gc = season.find((x) => x.id === 'cfl-15');
assert.deepEqual([gc.home.name, gc.home.abbr, gc.home.tbd, gc.session], ['À déterminer', '?', true, '113e Coupe Grey']);
const live = C.cflGame({ type: 'POST', name: 'Conference Finals' }, g(16, '2026-11-07T20:00:00Z', 'in_progress', MTL(14), WPG(10), { activePeriod: 3, clock: '08:21' }));
assert.deepEqual([live.state, live.statusText, live.clock, live.home.score], ['in', '3e quart', '08:21', '14']);
const before = calls;
assert.deepEqual((await C.cflBoard(now)).map((x) => x.id), ['cfl-14']);
assert.equal(calls, before, 'la saison vient du cache');
assert.deepEqual((await C.cflTeamGames('83', now)).map((x) => x.id), ['cfl-10', 'cfl-11', 'cfl-14']);
const st = await C.cflStandings(now);
const est = st.find((x) => x.name === 'Division Est');
assert.deepEqual(est.rows.map((r) => `${r.abbr}:${r.stats.wins}-${r.stats.losses}-${r.stats.ties}:${r.stats.points}`).slice(0, 3), ['MTL:1-0-0:2', 'HAM:0-0-1:1', 'TOR:0-1-0:0']);
const ouest = st.find((x) => x.name === 'Division Ouest');
assert.deepEqual([ouest.rows[0].abbr, ouest.rows[0].stats.ties], ['WPG', '1']);
console.log('lcf OK');
