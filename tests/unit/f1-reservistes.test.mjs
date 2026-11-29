// F1 : jeunes pilotes des essais 1, absents du championnat → « réserviste ».
import assert from 'node:assert/strict';
import './_env.mjs';
const regulars = ['Kimi Antonelli', 'George Russell', 'Lewis Hamilton', 'Max Verstappen', 'Charles Leclerc', 'Lando Norris', 'Oscar Piastri', 'Isack Hadjar', 'Liam Lawson', 'Pierre Gasly', 'Arvid Lindblad', 'Franco Colapinto', 'Oliver Bearman', 'Nico Hülkenberg', 'Gabriel Bortoleto', 'Esteban Ocon', 'Fernando Alonso', 'Carlos Sainz', 'Alexander Albon', 'Yuki Tsunoda', 'Lance Stroll', 'Valtteri Bottas', 'Sergio Pérez'];
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ children: [{ standings: { entries: regulars.map((n, i) => ({ athlete: { id: String(100 + i), displayName: n }, stats: [{ name: 'rank', value: i + 1 }] })) } }] }) });
const api = await import('../../src/lib/api.js');
const d = (id, name, pos) => ({ id, name, short: name, pos });
const fp1 = [d('900', 'Frederik Vesti', 1), d('103', 'Max Verstappen', 2), d('901', 'Colton Herta', 3), d('100', 'Kimi Antonelli', 4)];
const g = { leagueId: 'f1', kind: 'event', session: 'Essais 1', results: fp1, top3: fp1.slice(0, 3), sessions: [{ label: 'Essais 1', results: fp1 }] };
await api.markReserves([g, { leagueId: 'nhl', kind: 'match' }]);
assert.deepEqual(g.results.map((x) => x.reserve), [true, false, true, false]);
assert.equal(g.top3[0].reserve, true);
// Même pilote sous un autre nom : reconnu par son identifiant.
const g2 = { leagueId: 'f1', kind: 'event', results: [d('100', 'Andrea Kimi Antonelli', 1)], top3: [], sessions: [] };
await api.markReserves([g2]);
assert.equal(g2.results[0].reserve, false);
console.log('f1-reservistes OK');
