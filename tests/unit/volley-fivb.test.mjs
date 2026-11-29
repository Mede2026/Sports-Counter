// Volleyball de la FIVB (VNL, championnats du monde, Mondial des clubs).
import assert from 'node:assert/strict';
import './_env.mjs';
const R = await import('../../src/lib/races.js');
const { LEAGUES_BY_ID } = await import('../../src/lib/leagues.js');
assert.equal(R.roundFr('Pool 3 - Preliminary Phase'), 'Poule 3 · phase préliminaire');
assert.equal(R.roundFr('Final 1-2'), 'Finale');
assert.equal(R.roundFr('Final 3-4'), 'Match pour la 3e place');
assert.equal(R.roundFr('Semifinals'), 'Demi-finale');
assert.equal(R.roundFr('Final 5-6'), 'Match de classement');
const lg = LEAGUES_BY_ID.vnlm;
const fin = R.fivbGame(lg, { no: 21552, dateTimeUtc: '2025-08-03T11:00:00Z', teamAName: 'Poland', teamBName: 'Italy', teamACode: 'POL', teamBCode: 'ITA', matchPointsA: 3, matchPointsB: 0, status: 25, poolName: 'Final 1-2', city: 'Ningbo Beilun', countryName: 'China', pointsTeamASet1: 25, pointsTeamBSet1: 22, pointsTeamASet2: 25, pointsTeamBSet2: 21, pointsTeamASet3: 25, pointsTeamBSet3: 23, pointsTeamASet4: 0, pointsTeamBSet4: 0 });
assert.deepEqual([fin.kind, fin.state, fin.away.name, fin.away.score, fin.home.score, fin.away.winner, fin.home.winner], ['match', 'post', 'Poland', '3', '0', true, false]);
assert.equal(fin.away.logo, 'https://a.espncdn.com/i/teamlogos/countries/500/pol.png');
assert.equal(fin.statusText, 'Final · Finale');
assert.equal(fin.playoffs, true);
assert.deepEqual(fin.sets, [[25, 22], [25, 21], [25, 23]]);
assert.equal(fin.venue, 'Ningbo Beilun, China');
const pre = R.fivbGame(LEAGUES_BY_ID.vclub, { no: 29131, dateTimeUtc: '2026-12-08T13:00:00Z', teamAName: 'NEC Red Rockets Kawasaki (JPN)', teamBName: 'Eczacıbaşı Peron Istanbul (TUR)', teamACode: 'NRR', matchPointsA: null, status: 1 }, new Date('2026-10-26'), 'Femmes');
assert.deepEqual([pre.state, pre.away.score, pre.away.logo, pre.session], ['pre', '–', '', 'Femmes']);
const live = R.fivbGame(lg, { no: 1, dateTimeUtc: '2025-07-01T10:00:00Z', teamAName: 'Canada', teamBName: 'Brazil', teamACode: 'CAN', teamBCode: 'BRA', matchPointsA: 2, matchPointsB: 1, status: 5, poolName: 'Pool 1 - Preliminary Phase' });
assert.deepEqual([live.state, live.clock, live.away.score], ['in', '4e set', '2']);
// Bout en bout, faux réseau : tournois de test et de l'autre sexe ignorés.
const hits = [];
globalThis.fetch = async (url) => {
  const u = decodeURIComponent(url);
  hits.push(u);
  const data = u.includes('GetVolleyTournamentList')
    ? [{ no: 1542, code: 'MVNL2025', startDate: '2025-06-11', endDate: '2025-08-03', gender: 0 }, { no: 1592, code: 'MVNL25XX', startDate: '2025-06-11', endDate: '2025-08-03', gender: 0 }, { no: 1543, code: 'WVNL2025', startDate: '2025-06-04', endDate: '2025-07-27', gender: 1 }]
    : u.includes('NoTournament="1542"') ? [{ no: 21552, dateTimeUtc: '2025-08-03T11:00:00Z', teamAName: 'Poland', teamBName: 'Italy', teamACode: 'POL', teamBCode: 'ITA', matchPointsA: 3, matchPointsB: 0, status: 25, poolName: 'Final 1-2' }] : [];
  return { ok: true, status: 200, text: async () => JSON.stringify({ data }) };
};
const games = await R.fetchRaceRange('vnlm', -2, 0, new Date('2025-08-04T12:00:00Z'));
assert.deepEqual(games.map((g) => g.id), ['fivb-21552']);
assert.ok(!hits.some((h) => h.includes('NoTournament="1592"')));
assert.ok(!hits.some((h) => h.includes('NoTournament="1543"')));
console.log('volley-fivb OK');
