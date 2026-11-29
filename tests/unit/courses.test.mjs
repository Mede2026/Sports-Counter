// Ski et snowboard (FIS), biathlon (IBU), marathons (Wikipédia).
import assert from 'node:assert/strict';
import './_env.mjs';
const R = await import('../../src/lib/races.js');

assert.deepEqual(R.personName('HROBAT Miha'), { name: 'Miha Hrobat', short: 'M. Hrobat' });
assert.equal(R.personName('VAN DER POEL Anna').name, 'Anna Van Der Poel');
assert.equal(R.personName('FRANCE').name, 'France');
assert.equal(R.raceLabel("Women's 10km Interval Start Classic"), '10 km départ par intervalles classique');
assert.equal(R.raceLabel("Men's Giant Slalom"), 'Slalom géant');
assert.equal(R.raceLabel("Women's 7.5km Sprint"), '7,5 km Sprint');
assert.equal(R.raceLabel('Mixed Relay'), 'Relais mixte');
assert.equal(R.genderOf("Women's 4x6km Relay"), 'Femmes');
assert.equal(R.genderOf('Giant Slalom', 'W'), 'Femmes');
assert.equal(R.fisSeason(new Date(2026, 9, 14)), 2027);
assert.equal(R.ibuSeason(new Date(2027, 1, 1)), '2627');
assert.equal(R.fisDisciplines('2xGS'), '2 × Slalom géant');
assert.equal(R.fisDisciplines('DH • SG'), 'Descente, Super-G');
const d = (x) => `${x.start.getFullYear()}-${x.start.getMonth() + 1}-${x.start.getDate()}/${x.end.getFullYear()}-${x.end.getMonth() + 1}-${x.end.getDate()}`;
assert.equal(d(R.fisDates('24-25 Oct 2026')), '2026-10-24/2026-10-25');
assert.equal(d(R.fisDates('29 Nov-01 Dec 2025')), '2025-11-29/2025-12-1');
assert.equal(d(R.fisDates('31 Dec 2025-01 Jan 2026')), '2025-12-31/2026-1-1');

// Pages de la FIS (extraits réels, raccourcis).
const calRow = (id, date, place, disc, nat) => `<div class="table-row reset-padding" data-navmonth="10" id="${id}"> <a href="x" target="_self"> <span class="status__item" title="Not cancelled">C</span> </a> <a class="pl-1" href="x" target="_self">${date}</a> <a href="x"> <div><span class="bold clip-xs">${place}</span></div> <div><span class="gray clip">WC</span></div> <div><span class="gray clip">${disc}</span></div> </a> <span class="country__name-short">${nat}</span> </div>`;
const cal = `<div id="calendardata">${calRow('62771', '24-25 Oct 2026', 'Soelden', '2xGS', 'AUT')}${calRow('62772', '14-15 Nov 2026', 'Levi', '2xSL', 'FIN')}</div>`;
const evs = R.parseFisCalendar(cal);
assert.deepEqual([evs.length, evs[0].place, evs[0].nation, evs[0].cancelled], [2, 'Soelden', 'AUT', false]);
const raceRow = (id, iso, disc, gl, status) => `<div class="table-row reset-padding "> <a href="https://www.fis-ski.com/DB/general/results.html?sectorcode=AL&raceid=${id}"> <span class="status__item" title="Not cancelled">C</span> </a> <div class="timezone-date" data-iso-date="${iso}"> 24 Oct</div> <div class="clip"> ${disc} </div> <div class="gender__item gender__item_l">${gl}</div> <div class="g-lg-5"> ${status} </div> </div>`;
const det = `<div>${raceRow('131577', '2026-10-24T10:00:00+02:00', 'Giant Slalom', 'W', 'Official results')}${raceRow('131578', '2026-10-25T10:00:00+01:00', 'Giant Slalom', 'M', '')}${raceRow('131570', '2026-10-23T10:00:00+02:00', 'Downhill Training', 'M', '')}</div>`;
const races = R.parseFisEvent(det);
assert.deepEqual([races.length, races[0].gender, races[0].status, races[0].cancelled, races[1].gender], [3, 'Femmes', 'Official results', false, 'Hommes']);
const resRow = (rank, code, name, nat, time, diff) => `<a class="table-row" href="https://www.fis-ski.com/DB/general/athlete-biography.html?sectorcode=al&amp;competitorid=${code}"> <div class="g-row"> <div class="g-lg-1"> ${rank} </div> <div class="g-lg-1">2</div> <div class="pr-1">${code}</div> <div class="g-lg-14"> ${name} </div> <!-- <div class="x">--> <div class="g-lg-1">1995</div> <span class="country__name-short">${nat}</span> <div class="g-lg-2"> ${time} </div> <div class="g-lg-2"> ${diff} </div> </div> </a>`;
const res = `<h1 class="heading">Soelden (AUT)</h1><div class="event-header__kind"> Women's Giant Slalom </div> Official results ${resRow(1, '561310', 'SHIFFRIN Mikaela', 'USA', '2:01.34', '<span>2:01.34</span>')}${resRow(2, '104537', 'GUT-BEHRAMI Lara', 'SUI', '2:01.48', '+0.14')}`;
const parsed = R.parseFisResults(res);
assert.deepEqual([parsed.kind, parsed.place, parsed.official], ["Women's Giant Slalom", 'Soelden (AUT)', true]);
assert.deepEqual(parsed.results.map((x) => [x.pos, x.name, x.nat, x.time, x.gap]), [[1, 'Mikaela Shiffrin', 'USA', '2:01.34', ''], [2, 'Lara Gut-Behrami', 'SUI', '2:01.48', '+0.14']]);

// IBU.
const ibu = R.ibuResults({ Results: [
  { IsTeam: true, Name: 'FRANCE', Nat: 'FRA', Leg: 0, Rank: '1', TotalTime: '1:11:17.9', Behind: '0.0', ShootingTotal: '0+8' },
  { IsTeam: false, Name: 'RICHARD Jeanne', Nat: 'FRA', Leg: 1, Rank: '1', TotalTime: '17:24.6', Behind: '+12.6' },
  { IsTeam: true, Name: 'NORWAY', Nat: 'NOR', Leg: 0, Rank: '2', TotalTime: '1:11:30.1', Behind: '+12.2', ShootingTotal: '0+5' },
] });
assert.deepEqual(ibu.map((x) => [x.pos, x.name, x.gap, x.shooting]), [[1, 'France', '', '0+8'], [2, 'Norway', '+12.2', '0+5']]);

// Marathons (infobox réelle).
assert.deepEqual(R.parseMarathon("{{infobox sports competition event|dates={{start date|2025|09|21|df=y}}|men=[[Sabastian Sawe]]|women=[[Rosemary Wanjiru]]|men_win_value=2:02:16|women_win_value=2:21:05}}"),
  { date: [2025, 9, 21], men: 'Sabastian Sawe', menTime: '2:02:16', women: 'Rosemary Wanjiru', womenTime: '2:21:05' });
const london = R.parseMarathon('| date = 27 April 2025\n| men = [[Sabastian Sawe]]\n| men_win_value = 2:02:27\n| women = [[Tigst Assefa]]\n| women_win_value = 2:15:50\n');
assert.deepEqual([london.date, london.women], [[2025, 4, 27], 'Tigst Assefa']);
const boston = R.parseMarathon("| men = [[John Korir (runner, born 1996)|John Korir]]\n| men_win_value = 2:01:52\n| women = [[Sharon Lokedi]]<ref>x</ref>\n| date = Monday, {{start date|2026|04|20}}");
assert.deepEqual([boston.date, boston.men, boston.women], [[2026, 4, 20], 'John Korir', 'Sharon Lokedi']);

// Bout en bout, faux réseau : la course finie a son podium, aucune requête au deuxième appel.
const hits = [];
globalThis.fetch = async (url) => {
  hits.push(url);
  const body = url.includes('calendar-results') ? (url.includes('categorycode=WC') ? cal : '<html></html>')
    : url.includes('event-details') ? det : url.includes('raceid=131577') ? res : '';
  return { ok: !!body, status: body ? 200 : 404, text: async () => body };
};
const now = new Date('2026-10-24T13:00:00Z');
const board = await R.fetchRaceRange('skial', -2, 4, now);
assert.deepEqual(board.map((x) => x.id), ['fis-131577', 'fis-131578']);
assert.deepEqual([board[0].state, board[0].title, board[0].session, board[0].top3[0].short], ['post', 'Soelden', 'Slalom géant · Femmes', 'M. Shiffrin']);
assert.equal(board[1].state, 'pre');
const n = hits.length;
await R.fetchRaceRange('skial', -2, 4, now);
assert.equal(hits.length, n);
console.log('courses OK');
