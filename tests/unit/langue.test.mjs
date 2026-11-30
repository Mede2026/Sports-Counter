// App en anglais : dictionnaire, gabarits, heures et noms des ligues.
import assert from 'node:assert/strict';
import './_env.mjs';

localStorage.setItem('sports-counter.prefs.v1', JSON.stringify({ lang: 'en' }));
const I = await import('../../src/lib/i18n.js');
assert.equal(I.LANG, 'en');
assert.equal(I.LOCALE, 'en-US');

// Texte exact, apostrophes typographiques, espaces gardés autour.
assert.equal(I.tr('Réglages'), 'Settings');
assert.equal(I.tr("Aujourd’hui"), 'Today');
assert.equal(I.tr('  Calendrier '), '  Calendar ');
// Gabarits, valeurs traduites, ordinaux.
assert.equal(I.tr('3 matchs en direct'), '3 live games');
assert.equal(I.tr('2e période'), '2nd period');
assert.equal(I.tr('Haut de la 4th manche'), 'Top of the 4th inning');
assert.equal(I.tr('Tour 34 / 70'), 'Lap 34 / 70');
// {n} : un nombre seulement (« Tour Championship » reste tel quel).
assert.equal(I.tr('Tour Championship'), 'Tour Championship');
assert.equal(I.tr('7:25 PM'), '7:25 PM'); // pas « ER » (points mérités)
assert.equal(I.tr('6.0 ML'), '6.0 IP');
// Un gabarit ne mange pas un « · » qu'il n'a pas.
assert.equal(I.tr('07:42 · 2e période'), '07:42 · 2nd period');
// Morceaux, émoji devant, plusieurs lignes.
assert.equal(I.tr('MTL · 1 but, 2 passes'), 'MTL · 1 goal, 2 assists');
assert.equal(I.tr('✅ démo'), '✅ demo');
assert.equal(I.tr('Victoire\nDéfaite'), 'Win\nLoss');
// Inconnu (ESPN, noms) : intact.
assert.equal(I.tr('Montreal Canadiens'), 'Montreal Canadiens');
assert.equal(I.enOrdinal(11), '11th');
assert.equal(I.enOrdinal('22'), '22nd');

const T = await import('../../src/lib/time.js');
const now = new Date('2026-11-29T12:00:00');
assert.equal(T.untilText(new Date('2026-11-29T14:15:00'), now.getTime()), 'in 2h 15m');
assert.equal(T.untilText(new Date('2026-11-29T12:42:00'), now.getTime()), 'in 42 min');
assert.equal(T.dayName(new Date('2026-11-30T10:00:00'), now), 'Tomorrow');

const F = await import('../../src/lib/format.js');
assert.equal(F.ordinal(3), '3rd');
assert.equal(F.formTitle([{ res: 'V', score: '4-2', opp: 'TOR' }]), 'Win 4-2 vs TOR');

const { LEAGUES_BY_ID } = await import('../../src/lib/leagues.js');
assert.equal(LEAGUES_BY_ID.nhl.label, 'NHL');
assert.equal(LEAGUES_BY_ID.cfl.short, 'CFL');

// Statuts d'ESPN : gardés en anglais.
const S = await import('../../src/lib/status-fr.js');
assert.equal(S.statusFr('Top 4th'), 'Top 4th');

// Notes de mise à jour : en anglais quand elles existent.
const C = await import('../../src/lib/changelog.js');
assert.match(C.notesFor('1.7.0', true)[0], /English/);
assert.match(C.notesFor('0.5.0', true)[0], /maintenant/); // les vieilles restent en français
console.log('langue OK');
