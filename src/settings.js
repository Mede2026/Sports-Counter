import { LEAGUES, LEAGUES_BY_ID, isWholeLeague, sportOf } from './lib/leagues.js';
import { loadPrefs, savePrefs } from './lib/store.js';
import { fetchTeams, fetchDrivers, fetchFighters, fetchRoster, fetchAllPlayers, fetchTennisPlayers, fetchGolfers, fetchTeamGames, fetchLeagueCalendar, fetchLeagueRange, fetchStandingsTable, fetchF1Standings, fetchLeagueLeaders, fetchAthlete, fetchPlayerOverview, fetchBracket, hasBracket, probeLeague, STANDING_COLS, demoEvents, sameDriver } from './lib/api.js';
import { untilText, isDate, dayName, TIME_FMT, isDateOnly } from './lib/time.js';
import { DEFAULT_SHORTCUTS, comboFromEvent, shortcutLabel } from './lib/shortcut.js';
import { DEMO_TEAMS } from './lib/demo.js';
import { crestHtml, bindCrests } from './lib/crest.js';
import { errText, isOffline, OFFLINE_TITLE, OFFLINE_HINT } from './lib/err.js';
import { visibleTeamColor, applyTeamAccent } from './lib/color.js';
import { NHL_TEAMS } from './lib/teams-nhl.js';
import { autoFr, TRANSLATED_EVENT } from './lib/translate.js';
import { faceHtml, bindFaces } from './lib/face.js';
import { esc } from './lib/format.js';
import { ofTeam } from './lib/events.js';
import { clearCaches, storageSize } from './lib/cache.js';
import { wallpaperOptions, renderWallpaper, readModel, buildModel, heroesOf } from './lib/wallpaper.js';
import { SOUNDS, soundFor, playSound } from './lib/sound.js';
import { initSheet, openTeamSheet, openPlayerSheet } from './sheet.js';
import { applyGlass, glassMode } from './lib/glass.js';
import { isMac, WINDOWS_ONLY_MODES } from './lib/platform.js';
import { LOCALE, LANG, isEn, langSetting, resolveLang, DEC } from './lib/i18n.js';

const IS_DEMO = new URLSearchParams(location.search).has('demo');
const inTauri = () => !!window.__TAURI__;

const el = {
  leagues: document.getElementById('leagues'),
  teams: document.getElementById('teams'),
  search: document.getElementById('search'),
  summary: document.getElementById('summary'),
  teamsView: document.getElementById('teamsView'),
  prefsView: document.getElementById('prefsView'),
  calendarView: document.getElementById('calendarView'),
  standingsView: document.getElementById('standingsView'),
  standings: document.getElementById('standings'),
  navStandings: document.getElementById('navStandings'),
  playersView: document.getElementById('playersView'),
  navPrefs: document.getElementById('navPrefs'),
  navCalendar: document.getElementById('navCalendar'),
  calendar: document.getElementById('calendar'),
  players: document.getElementById('players'),
};

let prefs = loadPrefs();
let current = LEAGUES[0].id;
// Textes d'ESPN traduits entre-temps : on redessine le classement affiché.
window.addEventListener(TRANSLATED_EVENT, () => { if (view === 'standings') loadStandings(); });

let view = 'teams'; // 'teams' (une ligue), 'prefs' (Réglages), 'calendar', 'players'
let teams = [];
let query = '';
const cache = new Map(); // idLigue -> équipes
let drivers = null; // pilotes de F1 : null = pas encore chargés
let driversErr = null;

const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4"
  stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>`;

/* ---------- Colonne des ligues ---------- */

function countFor(id) {
  const whole = prefs.leagues.includes(id) ? 1 : 0;
  if (LEAGUES_BY_ID[id]?.kind === 'tennis') return whole + (prefs.favTennis ?? []).filter((p) => p.leagueId === id).length;
  if (LEAGUES_BY_ID[id]?.kind === 'golf') return whole + (prefs.favGolfers ?? []).filter((p) => p.leagueId === id).length;
  if (isWholeLeague(id)) return whole;
  // Compétition internationale : ses équipes nationales, et « toute la compétition ».
  return prefs.favorites.filter((f) => f.startsWith(`${id}:`)).length + whole;
}

function renderLeagues() {
  el.navPrefs.classList.toggle('league--on', view === 'prefs' || view === 'players');
  el.navCalendar.classList.toggle('league--on', view === 'calendar');
  el.navStandings.classList.toggle('league--on', view === 'standings');
  // Rangées par sport : un petit titre au début de chaque groupe.
  el.leagues.innerHTML = LEAGUES.map((l, i) => {
    const n = countFor(l.id);
    const title = l.group !== LEAGUES[i - 1]?.group ? `<div class="league-group">${l.group}</div>` : '';
    return `${title}<button class="league${view === 'teams' && l.id === current ? ' league--on' : ''}" data-id="${l.id}">
      <span class="league__dot" style="background:${l.accent}"></span>
      <span>${l.label}</span>
      ${n ? `<span class="league__count">${n}</span>` : ''}
    </button>`;
  }).join('');

  el.leagues.querySelectorAll('.league').forEach((b) => {
    b.addEventListener('click', () => showLeague(b.dataset.id));
  });

  const total = prefs.favorites.length + prefs.leagues.length
    + (prefs.favTennis ?? []).length + (prefs.favGolfers ?? []).length;
  el.summary.textContent = total ? `${total} sélection${total > 1 ? 's' : ''}` : 'aucune sélection';
}

/* ---------- Liste des équipes ---------- */

function renderTeams() {
  const league = LEAGUES_BY_ID[current];

  // Les ligues « évènement » (F1) se suivent en entier ; on y choisit son pilote.
  if (league.kind === 'event') {
    renderF1(league);
    return;
  }
  // UFC : on suit tous les galas.
  if (league.kind === 'card') {
    renderWhole(league);
    return;
  }
  if (league.kind === 'golf') {
    renderGolf(league);
    return;
  }
  if (league.kind === 'tennis') {
    renderTennis(league);
    return;
  }
  if (league.kind === 'race') {
    renderRace(league);
    return;
  }

  const q = query.trim().toLowerCase();
  const list = q ? teams.filter((t) => `${t.name} ${t.abbr}`.toLowerCase().includes(q)) : teams;

  // Compétition internationale : tous ses matchs d'un coup, ou tes pays.
  const whole = league.tournament ? `
    <div class="team-row${prefs.leagues.includes(current) ? ' team-row--on' : ''}" id="rowFollowWhole">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">Suivre toute la compétition <small class="st__muted">tous les matchs, une notification à chaque but</small></span>
    </div>
    <div class="subhead">Ou seulement tes pays <small>par exemple le Canada : ses matchs, ses buts et ses résultats</small></div>` : '';

  if (!list.length) {
    el.teams.innerHTML = `${whole}<div class="state">${q ? `Aucune équipe ne correspond à « ${query} ».` : 'ESPN ne donne pas encore les équipes de cette compétition.'}</div>`;
    document.getElementById('rowFollowWhole')?.addEventListener('click', toggleLeague);
    return;
  }

  el.teams.innerHTML = whole + list.map((t) => {
    const on = prefs.favorites.includes(`${current}:${t.id}`);
    const crest = crestHtml(t, 'crest-sm');
    return `<div class="team-row${on ? ' team-row--on' : ''}" data-id="${t.id}" title="Cliquer pour la fiche de l'équipe">
      <span class="check" title="${on ? 'Ne plus suivre' : 'Suivre cette équipe'}">${CHECK}</span>
      ${crest}
      <span class="team-row__name">${t.name}</span>
      <span class="team-row__abbr">${t.abbr}</span>
    </div>`;
  }).join('');

  bindCrests(el.teams);
  // Le crochet suit l'équipe ; le reste de la ligne ouvre sa fiche.
  el.teams.querySelectorAll('.team-row[data-id]').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.check')) { toggleTeam(row.dataset.id); return; }
      const t = teams.find((x) => x.id === row.dataset.id);
      if (t) openTeamSheet(current, t);
    });
  });
  document.getElementById('rowFollowWhole')?.addEventListener('click', toggleLeague);
}

/* ---------- Golf : suivre les tournois ---------- */

const golfers = new Map(); // idLigue -> golfeurs | Error

async function loadGolfers(leagueId) {
  if (golfers.has(leagueId)) return;
  renderTeams();
  try {
    golfers.set(leagueId, IS_DEMO ? demoGolfers(leagueId) : await fetchGolfers(leagueId));
  } catch (err) {
    golfers.set(leagueId, err instanceof Error ? err : new Error(String(err)));
  }
  if (current === leagueId && view === 'teams') renderTeams();
}

function renderGolf(league) {
  const on = prefs.leagues.includes(league.id);
  const favs = (prefs.favGolfers ?? []).filter((p) => p.leagueId === league.id);
  const players = golfers.get(league.id);
  const q = query.trim().toLowerCase();
  let list;
  if (players instanceof Error) {
    list = errorBlock('Impossible de charger les golfeurs.', players, '<br /><button class="ghost" id="btnRetryGolf">Réessayer</button>');
  } else if (!players) {
    list = '<div class="state">Chargement des golfeurs…</div>';
  } else {
    const all = [...favs.filter((f) => !players.some((p) => sameDriver(p, f))), ...players];
    list = all
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => ({ p, mine: favs.some((f) => sameDriver(p, f)) }))
      .sort((a, b) => Number(b.mine) - Number(a.mine))
      .map(({ p, mine }) => `
        <div class="team-row driver-row${mine ? ' team-row--on' : ''}" data-golfer="${p.id}">
          <span class="check">${CHECK}</span>
          ${faceHtml(p, 'face-sm')}
          <span class="team-row__name">${p.name}</span>
          ${p.flag ? `<img class="flag-sm" src="${p.flag}" alt="" data-flagimg />` : ''}
        </div>`).join('') || `<div class="state">Aucun golfeur ne correspond à « ${query} ».</div>`;
  }
  el.teams.innerHTML = `
    <div class="team-row${on ? ' team-row--on' : ''}" id="rowFollowWhole">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">Suivre tous les tournois du ${league.label} <small class="st__muted">les 5 premiers, le meneur, le vainqueur</small></span>
    </div>
    <div class="subhead">Tes golfeurs favoris <small>leur rang dans le widget, et une notification quand ils prennent la tête, entrent dans le top 10 ou terminent le tournoi</small></div>
    ${list}`;
  bindFaces(el.teams);
  bindCrests(el.teams);
  document.getElementById('rowFollowWhole').addEventListener('click', toggleLeague);
  document.getElementById('btnRetryGolf')?.addEventListener('click', () => { golfers.delete(league.id); loadGolfers(league.id); });
  el.teams.querySelectorAll('img[data-flagimg]').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
  el.teams.querySelectorAll('[data-golfer]').forEach((row) => row.addEventListener('click', () => pickGolfer(league.id, row.dataset.golfer)));
}

function pickGolfer(leagueId, id) {
  const players = golfers.get(leagueId);
  const pool = [...(Array.isArray(players) ? players : []), ...(prefs.favGolfers ?? [])];
  const p = pool.find((x) => x.id === id);
  if (!p) return;
  prefs.favGolfers ??= [];
  const i = prefs.favGolfers.findIndex((x) => sameDriver(p, x));
  if (i === -1) prefs.favGolfers.push({ id: p.id, name: p.name, short: p.short, photo: p.photo, leagueId });
  else prefs.favGolfers.splice(i, 1);
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
}

function demoGolfers(leagueId) {
  const names = leagueId === 'lpga' ? ['Nelly Korda', 'Brooke Henderson', 'Jeeno Thitikul', 'Lydia Ko'] : ['Scottie Scheffler', 'Rory McIlroy', 'Corey Conners', 'Nick Taylor', 'Taylor Pendrith'];
  return names.map((name, i) => ({ id: `${leagueId}${i}`, name, short: name, photo: '', flag: '', leagueId }));
}

/* ---------- Tennis : joueurs favoris, et tout le direct ---------- */

const tennisPlayers = new Map(); // idLigue -> joueurs | Error

async function loadTennis(leagueId) {
  if (tennisPlayers.has(leagueId)) return;
  renderTeams();
  try {
    tennisPlayers.set(leagueId, IS_DEMO ? demoTennis(leagueId) : await fetchTennisPlayers(leagueId));
  } catch (err) {
    tennisPlayers.set(leagueId, err instanceof Error ? err : new Error(String(err)));
  }
  if (current === leagueId && view === 'teams') renderTeams();
}

function renderTennis(league) {
  const on = prefs.leagues.includes(league.id);
  const favs = (prefs.favTennis ?? []).filter((p) => p.leagueId === league.id);
  const players = tennisPlayers.get(league.id);
  const q = query.trim().toLowerCase();
  let list;
  if (players instanceof Error) {
    list = errorBlock('Impossible de charger les joueurs.', players, '<br /><button class="ghost" id="btnRetryTennis">Réessayer</button>');
  } else if (!players) {
    list = '<div class="state">Chargement des joueurs…</div>';
  } else {
    // Tes favoris d'abord (même s'ils ne jouent pas cette semaine), puis les autres.
    const all = [...favs.filter((f) => !players.some((p) => sameDriver(p, f))), ...players];
    list = all
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => ({ p, mine: favs.some((f) => sameDriver(p, f)) }))
      .sort((a, b) => Number(b.mine) - Number(a.mine))
      .map(({ p, mine }) => `
        <div class="team-row driver-row${mine ? ' team-row--on' : ''}" data-tennis="${p.id}">
          <span class="check">${CHECK}</span>
          ${faceHtml(p, 'face-sm')}
          <span class="team-row__name">${p.name}</span>
          ${p.flag ? `<img class="flag-sm" src="${p.flag}" alt="" data-flagimg />` : ''}
        </div>`).join('') || `<div class="state">Aucun joueur ne correspond à « ${query} ».</div>`;
  }
  el.teams.innerHTML = `
    <div class="team-row${on ? ' team-row--on' : ''}" id="rowFollowWhole">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">Tous les matchs en direct <small class="st__muted">de la ${league.label}, pendant qu'ils se jouent</small></span>
    </div>
    <div class="subhead">Tes joueurs favoris <small>leurs matchs dans le widget, un rappel avant, puis une notification quand ils gagnent ou perdent</small></div>
    ${list}`;
  bindFaces(el.teams);
  document.getElementById('rowFollowWhole').addEventListener('click', toggleLeague);
  document.getElementById('btnRetryTennis')?.addEventListener('click', () => { tennisPlayers.delete(league.id); loadTennis(league.id); });
  el.teams.querySelectorAll('[data-tennis]').forEach((row) => row.addEventListener('click', () => pickTennis(league.id, row.dataset.tennis)));
  el.teams.querySelectorAll('img[data-flagimg]').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
}

/** Coche ou décoche un joueur de tennis favori. */
function pickTennis(leagueId, id) {
  const players = tennisPlayers.get(leagueId);
  const pool = [...(Array.isArray(players) ? players : []), ...(prefs.favTennis ?? [])];
  const p = pool.find((x) => x.id === id);
  if (!p) return;
  prefs.favTennis ??= [];
  const i = prefs.favTennis.findIndex((x) => sameDriver(p, x));
  if (i === -1) prefs.favTennis.push({ id: p.id, name: p.name, short: p.short, photo: p.photo, leagueId });
  else prefs.favTennis.splice(i, 1);
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
}

function demoTennis(leagueId) {
  const names = leagueId === 'wta'
    ? ['Aryna Sabalenka', 'Iga Swiatek', 'Coco Gauff', 'Leylah Fernandez', 'Victoria Mboko']
    : ['Jannik Sinner', 'Carlos Alcaraz', 'Novak Djokovic', 'Félix Auger-Aliassime', 'Denis Shapovalov'];
  return names.map((name, i) => ({ id: `${leagueId}${i}`, name, short: name, photo: '', flag: '', leagueId }));
}

/** Bloc d'erreur : message clair quand c'est la connexion Internet. */
function errorBlock(title, err, extra = '') {
  if (isOffline(err)) {
    return `<div class="state"><div class="state__icon">📡</div><strong>${OFFLINE_TITLE}</strong><br />${OFFLINE_HINT}${extra}</div>`;
  }
  return `<div class="state state--err"><strong>${title}</strong><br />
    <code class="state__code">${errText(err)}</code>${extra}</div>`;
}

/* ---------- UFC : suivre les galas, choisir ses combattants ---------- */

let fighters = null; // null = pas encore chargés
let fightersErr = null;

function renderWhole(league) {
  const on = prefs.leagues.includes(league.id);
  const q = query.trim().toLowerCase();
  const favs = prefs.favFighters ?? [];
  let list = '';
  if (fightersErr) {
    list = errorBlock('Impossible de charger les combattants.', fightersErr,
      '<br /><button class="ghost" id="btnRetryFighters">Réessayer</button>');
  } else if (!fighters) {
    list = '<div class="state">Chargement des combattants…</div>';
  } else {
    // Tes favoris d'abord, puis tous les autres (filtrés par la recherche).
    const shown = (q ? fighters.filter((f) => `${f.name} ${f.weight}`.toLowerCase().includes(q)) : fighters)
      .map((f) => ({ f, mine: favs.some((x) => sameDriver(f, x)) }))
      .sort((a, b) => Number(b.mine) - Number(a.mine));
    list = shown.map(({ f, mine }) => `
      <div class="team-row driver-row${mine ? ' team-row--on' : ''}" data-fighter="${f.id}">
        <span class="check">${CHECK}</span>
        ${faceHtml(f, 'face-sm')}
        <span class="team-row__name">${f.name}${f.record ? ` <small class="st__muted">${f.record}</small>` : ''}</span>
        <span class="team-row__abbr">${autoFr(f.weight)}</span>
      </div>`).join('') || `<div class="state">Aucun combattant ne correspond à « ${query} ».</div>`;
  }

  el.teams.innerHTML = `
    <div class="team-row${on ? ' team-row--on' : ''}" id="rowFollowWhole">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">Suivre tous les galas de l'${league.label}</span>
    </div>
    <div class="subhead">Tes combattants favoris <small>coche-en autant que tu veux : leur combat est mis en évidence, avec un rappel avant et une notification quand ils gagnent ou perdent</small></div>
    ${list}`;
  bindFaces(el.teams);
  document.getElementById('rowFollowWhole').addEventListener('click', toggleLeague);
  document.getElementById('btnRetryFighters')?.addEventListener('click', () => { fightersErr = null; loadFighters(); });
  el.teams.querySelectorAll('[data-fighter]').forEach((row) => row.addEventListener('click', () => pickFighter(row.dataset.fighter)));
}

/* ---------- Ski, biathlon, marathons : toutes les courses ---------- */

// Prochaines courses de chaque sport, pour l'aperçu sous la case à cocher.
const raceLists = new Map(); // idLigue -> courses | Error

function renderRace(league) {
  const on = prefs.leagues.includes(league.id);
  const matches = league.source === 'fivb'; // volleyball : des matchs, pas des courses
  const what = matches ? { one: 'match', next: 'Prochains matchs', loading: 'prochains matchs', none: 'Aucun match' }
    : { one: 'course', next: 'Prochaines courses', loading: 'prochaines courses', none: 'Aucune course' };
  const list = raceLists.get(league.id);
  let body;
  if (!list) body = `<div class="state">Chargement des ${what.loading}…</div>`;
  else if (list instanceof Error) {
    body = errorBlock('Impossible de charger le calendrier.', list,
      '<br /><button class="ghost" id="btnRetryRaces">Réessayer</button>');
  } else if (!list.length) body = `<div class="state">${what.none} dans les 30 prochains jours (hors saison).</div>`;
  else {
    body = list.slice(0, 12).map((g) => `
      <div class="team-row race-row">
        ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
        <span class="team-row__name">${esc(g.kind === 'match' ? `${g.away.name} – ${g.home.name}` : g.title)} <small class="st__muted">${esc(g.session)}</small></span>
        <span class="team-row__abbr">${esc(dayName(g.startsAt))} ${esc(TIME_FMT.format(g.startsAt))}</span>
      </div>`).join('');
  }
  const source = league.source === 'fis' ? 'la FIS (Coupe du monde, Mondiaux et Jeux olympiques)'
    : league.source === 'ibu' ? 'l’IBU (Coupe du monde, avec les résultats en direct)'
      : matches ? 'la FIVB (pointage en direct, set par set)'
        : 'Wikipédia (Tokyo, Boston, Londres, Sydney, Berlin, Chicago, New York)';
  const follow = matches
    ? 'Suivre tous les matchs <small class="st__muted">le pointage dans le widget, une notification à chaque set</small>'
    : `Suivre toutes les courses <small class="st__muted">${esc(league.label)} : le podium dans le widget, une notification au gagnant</small>`;
  el.teams.innerHTML = `
    <div class="team-row${on ? ' team-row--on' : ''}" id="rowFollowWhole">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">${follow}</span>
    </div>
    <div class="subhead">${what.next} <small>données de ${source}</small></div>
    ${body}`;
  bindCrests(el.teams);
  document.getElementById('rowFollowWhole').addEventListener('click', toggleLeague);
  document.getElementById('btnRetryRaces')?.addEventListener('click', () => { raceLists.delete(league.id); loadRaces(league.id); });
}

async function loadRaces(leagueId) {
  if (raceLists.has(leagueId)) return;
  try {
    const all = IS_DEMO ? [] : await fetchLeagueRange(leagueId, 0, 30);
    raceLists.set(leagueId, all.filter((g) => g.state !== 'post'));
  } catch (err) {
    raceLists.set(leagueId, err instanceof Error ? err : new Error(String(err)));
  }
  if (current === leagueId && view === 'teams') renderTeams();
}

async function loadFighters() {
  if (fighters) return;
  renderTeams();
  try {
    fighters = IS_DEMO ? demoFighters() : await fetchFighters();
  } catch (err) {
    fightersErr = err;
  }
  if (current === 'ufc' && view === 'teams') renderTeams();
}

/** Coche ou décoche un combattant favori ; en choisir un, c'est suivre l'UFC. */
function pickFighter(id) {
  const f = fighters?.find((x) => x.id === id);
  if (!f) return;
  prefs.favFighters ??= [];
  const i = prefs.favFighters.findIndex((x) => sameDriver(f, x));
  if (i === -1) prefs.favFighters.push({ id: f.id, name: f.name, short: f.short, photo: f.photo });
  else prefs.favFighters.splice(i, 1);
  if (prefs.favFighters.length && !prefs.leagues.includes('ufc')) prefs.leagues.push('ufc');
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
  renderFavFighters();
}

function renderFavFighters() {
  const favs = prefs.favFighters ?? [];
  const box = document.getElementById('favFightersTxt');
  if (!box) return;
  box.innerHTML = favs.length
    ? `<b>Combattants favoris</b><span class="chips">${favs.map((f) => `<span class="chip-player">${f.photo ? `<img class="face-xs" src="${f.photo}" alt="" />` : ''}${f.name}</span>`).join('')}</span>`
    : '<b>Combattants favoris</b><small>Aucun</small>';
}

function demoFighters() {
  return [['Alex Pereira', '12-2-0', 'Mi-lourds'], ['Magomed Ankalaev', '20-1-1', 'Mi-lourds'], ['Islam Makhachev', '27-1-0', 'Poids légers'],
    ['Merab Dvalishvili', '19-4-0', 'Poids coqs'], ['Jiri Prochazka', '31-5-1', 'Mi-lourds']]
    .map(([name, record, weight], i) => ({ id: `f${i}`, name, short: name, record, weight, photo: '' }));
}

/* ---------- F1 : suivre la saison, choisir son pilote ---------- */

function renderF1(league) {
  const on = prefs.leagues.includes(current);
  const q = query.trim().toLowerCase();
  const favs = prefs.favDrivers ?? [];
  let list = '';
  if (driversErr) {
    list = errorBlock('Impossible de charger les pilotes.', driversErr,
      '<br /><button class="ghost" id="btnRetryDrivers">Réessayer</button>');
  } else if (!drivers) {
    list = '<div class="state">Chargement des pilotes…</div>';
  } else {
    const shown = q ? drivers.filter((d) => `${d.name} ${d.team}`.toLowerCase().includes(q)) : drivers;
    list = shown.map((d) => {
      const mine = favs.some((f) => sameDriver(d, f));
      return `<div class="team-row driver-row${mine ? ' team-row--on' : ''}" data-driver="${d.id}">
        <span class="check">${CHECK}</span>
        ${faceHtml(d, 'face-sm')}
        <span class="team-row__name">${d.name}</span>
        <span class="team-row__abbr">${d.team ?? ''}</span>
      </div>`;
    }).join('') || `<div class="state">Aucun pilote ne correspond à « ${query} ».</div>`;
  }

  el.teams.innerHTML = `
    <div class="team-row${on ? ' team-row--on' : ''}" id="rowFollowF1">
      <span class="check">${CHECK}</span>
      ${crestHtml({ logo: league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="team-row__name">Suivre toute la ${league.label}</span>
    </div>
    <div class="subhead">Tes pilotes favoris <small>coche-en autant que tu veux : mis en évidence dans le widget, avec des notifications s'ils prennent la tête ou montent sur le podium</small></div>
    ${list}`;
  bindCrests(el.teams);
  bindFaces(el.teams);
  document.getElementById('rowFollowF1').addEventListener('click', toggleLeague);
  document.getElementById('btnRetryDrivers')?.addEventListener('click', () => { driversErr = null; loadDrivers(); });
  el.teams.querySelectorAll('.driver-row').forEach((row) => {
    row.addEventListener('click', () => pickDriver(row.dataset.driver));
  });
}

async function loadDrivers() {
  if (drivers) return;
  renderTeams();
  try {
    drivers = IS_DEMO
      ? demoEvents().find((e) => e.leagueId === 'f1').results
      : await fetchDrivers();
  } catch (err) {
    driversErr = err;
  }
  if (current === 'f1' && view === 'teams') renderTeams();
}

/** Coche ou décoche un pilote favori (autant qu'on veut). */
function pickDriver(id) {
  const d = drivers?.find((x) => x.id === id);
  if (!d) return;
  prefs.favDrivers ??= [];
  const i = prefs.favDrivers.findIndex((f) => sameDriver(d, f));
  if (i === -1) prefs.favDrivers.push({ id: d.id, name: d.name, short: d.short, photo: d.photo, team: d.team ?? '' });
  else prefs.favDrivers.splice(i, 1);
  // Choisir un pilote, c'est aussi suivre la F1.
  if (prefs.favDrivers.length && !prefs.leagues.includes('f1')) prefs.leagues.push('f1');
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
  renderFavDriver();
}

function renderFavDriver() {
  const favs = prefs.favDrivers ?? [];
  const title = `<b>Pilote${favs.length > 1 ? 's' : ''} favori${favs.length > 1 ? 's' : ''}</b>`;
  document.getElementById('favDriverTxt').innerHTML = favs.length
    ? `${title}<span class="chips">${favs.map((f) => `<span class="chip-player">${f.photo ? `<img class="face-xs" src="${f.photo}" alt="" />` : ''}${f.name}</span>`).join('')}</span>`
    : `${title}<small>Aucun</small>`;
}

/* ---------- Navigation ---------- */

/** Affiche un seul des panneaux de droite. */
function setView(name) {
  view = name;
  el.teamsView.hidden = name !== 'teams';
  el.prefsView.hidden = name !== 'prefs';
  el.calendarView.hidden = name !== 'calendar';
  el.standingsView.hidden = name !== 'standings';
  el.playersView.hidden = name !== 'players';
  renderLeagues();
}

function showLeague(id) {
  current = id;
  query = '';
  el.search.value = '';
  const kind = LEAGUES_BY_ID[id]?.kind;
  el.search.placeholder = kind === 'event' ? 'Rechercher un pilote…' : kind === 'card' ? 'Rechercher un combattant…'
    : kind === 'tennis' ? 'Rechercher un joueur…' : kind === 'golf' ? 'Rechercher un golfeur…' : 'Rechercher une équipe…';
  // Ski, biathlon, marathons : rien à chercher, on suit toutes les courses.
  el.search.hidden = kind === 'race';
  setView('teams');
  selectLeague();
}

function showPrefs() {
  setView('prefs');
}

function forgetFavorite(key) {
  delete prefs.favInfo[key];
  if (prefs.theme === key) prefs.theme = '';
}

function toggleTeam(id) {
  toggleFavTeam(current, teams.find((x) => x.id === id) ?? { id });
}

/** Suit ou ne suit plus une équipe, de n'importe quelle ligue (fiche d'équipe comprise). */
function toggleFavTeam(leagueId, t) {
  const key = `${leagueId}:${t.id}`;
  const i = prefs.favorites.indexOf(key);
  if (i === -1) {
    prefs.favorites.push(key);
    // Nom et couleurs gardés maintenant : le widget en a besoin pour se
    // colorer, sans redemander la liste des équipes à ESPN.
    if (t.name) prefs.favInfo[key] = { name: t.name, abbr: t.abbr, color: t.color, alt: t.alt ?? null, logo: t.logo ?? '' };
  } else {
    prefs.favorites.splice(i, 1);
    forgetFavorite(key);
  }
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
  renderThemeOptions();
}

/**
 * Favoris cochés avant l'arrivée des couleurs d'équipe : on complète leur
 * nom et leurs couleurs dès que la liste de leur ligue est chargée.
 */
function backfillFavInfo(leagueId, list) {
  let changed = false;
  for (const key of prefs.favorites) {
    // Équipe sans fiche, ou fiche d'avant la 0.9 sans logo : on la complète.
    if (!key.startsWith(`${leagueId}:`) || (prefs.favInfo[key] && prefs.favInfo[key].logo)) continue;
    const t = list.find((x) => `${leagueId}:${x.id}` === key);
    if (!t) continue;
    prefs.favInfo[key] = { ...prefs.favInfo[key], name: t.name, abbr: t.abbr, color: t.color, alt: t.alt ?? null, logo: t.logo ?? '' };
    changed = true;
  }
  if (changed) { savePrefs(prefs); renderThemeOptions(); }
}

function renderThemeOptions() {
  // La couleur de l'équipe choisie devient celle des réglages aussi.
  applyTeamAccent(prefs);
  const select = document.getElementById('optTheme');
  const favs = prefs.favorites.filter((k) => prefs.favInfo[k]?.color);
  select.innerHTML = [
    `<option value="">Aucune (neutre)</option>`,
    `<option value="live">Équipe qui joue (2 équipes : alterne toutes les 5 min)</option>`,
    ...favs.map((k) => `<option value="${k}">${prefs.favInfo[k].name}</option>`),
  ].join('');
  select.value = favs.includes(prefs.theme) || prefs.theme === 'live' ? prefs.theme : '';
  select.disabled = !favs.length;
}

function toggleLeague() {
  const i = prefs.leagues.indexOf(current);
  if (i === -1) prefs.leagues.push(current);
  else prefs.leagues.splice(i, 1);
  savePrefs(prefs);
  renderLeagues();
  renderTeams();
}

async function selectLeague() {
  renderLeagues();
  const league = LEAGUES_BY_ID[current];

  if (league.kind === 'event') { renderTeams(); loadDrivers(); return; }
  if (league.kind === 'card') { renderTeams(); loadFighters(); return; }
  if (league.kind === 'golf') { renderTeams(); loadGolfers(current); return; }
  if (league.kind === 'tennis') { renderTeams(); loadTennis(current); return; }
  if (league.kind === 'race') { renderTeams(); loadRaces(current); return; }

  if (cache.has(current)) { teams = cache.get(current); renderTeams(); return; }

  if (IS_DEMO) { teams = DEMO_TEAMS; cache.set(current, teams); renderTeams(); return; }

  el.teams.innerHTML = `<div class="state">Chargement des équipes…</div>`;
  try {
    teams = await fetchTeams(current);
    cache.set(current, teams);
    backfillFavInfo(current, teams);
    renderTeams();
  } catch (err) {
    teams = [];
    el.teams.innerHTML = errorBlock('Impossible de charger les équipes.', err,
      '<br /><button class="ghost" id="btnRetryTeams">Réessayer</button>');
    document.getElementById('btnRetryTeams')?.addEventListener('click', () => {
      cache.delete(current);
      selectLeague();
    });
  }
}

/* ---------- Options ---------- */

function bindOptions() {
  const compact = document.getElementById('optCompact');
  const hideOld = document.getElementById('optHideOld');
  const max = document.getElementById('optMax');
  const opacity = document.getElementById('optOpacity');

  compact.checked = prefs.compact;
  hideOld.checked = prefs.hideOldFinals;
  max.value = prefs.maxGames;
  opacity.value = Math.round((prefs.opacity ?? 1) * 100);

  compact.addEventListener('change', () => { prefs.compact = compact.checked; savePrefs(prefs); });
  hideOld.addEventListener('change', () => { prefs.hideOldFinals = hideOld.checked; savePrefs(prefs); });
  max.addEventListener('change', () => {
    prefs.maxGames = Math.min(10, Math.max(1, Number(max.value) || 4));
    max.value = prefs.maxGames;
    savePrefs(prefs);
  });
  opacity.addEventListener('input', () => { prefs.opacity = Number(opacity.value) / 100; savePrefs(prefs); });

  // Effet de verre : appliqué tout de suite ici ; les autres fenêtres le
  // voient passer dans les réglages enregistrés.
  const glass = document.getElementById('optGlass');
  glass.value = glassMode(prefs);
  glass.addEventListener('change', () => { prefs.glass = glass.value; savePrefs(prefs); applyGlass(glass.value); });

  const theme = document.getElementById('optTheme');
  renderThemeOptions();
  theme.addEventListener('change', () => { prefs.theme = theme.value; savePrefs(prefs); applyTeamAccent(prefs); });

  const fullscreen = document.getElementById('optHideFullscreen');
  fullscreen.checked = prefs.hideFullscreen !== false;
  fullscreen.addEventListener('change', () => { prefs.hideFullscreen = fullscreen.checked; savePrefs(prefs); });

  const mode = document.getElementById('optWidgetMode');
  mode.value = prefs.widgetMode ?? 'always';
  mode.addEventListener('change', () => {
    prefs.widgetMode = mode.value;
    syncWallRows();
    // Sans widget ni notifications, l'app ne montrerait plus rien.
    if (mode.value === 'never' && prefs.notifications === false) {
      prefs.notifications = true;
      document.getElementById('optNotify').checked = true;
    }
    savePrefs(prefs);
  });

  const ticker = document.getElementById('optTicker');
  ticker.value = prefs.ticker ?? '';
  ticker.addEventListener('change', () => { prefs.ticker = ticker.value; savePrefs(prefs); });

  const size = document.getElementById('optSize');
  const paintSize = () => size.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('seg--on', b.dataset.size === (prefs.widgetSize ?? 'm'));
  });
  paintSize();
  size.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-size]');
    if (!b) return;
    prefs.widgetSize = b.dataset.size;
    savePrefs(prefs);
    paintSize();
  });

  const reminder = document.getElementById('optReminder');
  reminder.value = String(prefs.reminderMinutes ?? 15);
  reminder.addEventListener('change', () => { prefs.reminderMinutes = Number(reminder.value); savePrefs(prefs); });
  initSoundAndQuiet();

  renderFavDriver();
  document.getElementById('btnPickDriver').addEventListener('click', () => showLeague('f1'));
  renderFavFighters();
  document.getElementById('btnPickFighters').addEventListener('click', () => showLeague('ufc'));

  const look = document.getElementById('optWidgetTheme');
  look.value = prefs.widgetTheme ?? 'dark';
  look.addEventListener('change', () => { prefs.widgetTheme = look.value; savePrefs(prefs); });

  bindSwitch('optShowForm', 'showForm');
  bindSwitch('optShowRecords', 'widgetRecords');
  const corners = document.getElementById('optCorners');
  corners.value = prefs.widgetCorners ?? 'round';
  corners.addEventListener('change', () => {
    if (corners.value === 'round') delete prefs.widgetCorners;
    else prefs.widgetCorners = corners.value;
    savePrefs(prefs);
  });
  bindSwitch('optTranslate', 'translate');
  // Langue : toutes les fenêtres se redessinent dans la nouvelle (i18n.js).
  const lang = document.getElementById('optLang');
  lang.value = langSetting();
  lang.addEventListener('change', () => {
    if (lang.value === 'auto') delete prefs.lang; else prefs.lang = lang.value;
    savePrefs(prefs);
    if (resolveLang() !== LANG) location.reload();
  });
  // En anglais, ESPN l'est déjà : rien à traduire.
  if (isEn) { const r = document.getElementById('optTranslate')?.closest('.pref'); if (r) r.hidden = true; }
  bindSwitch('optDigest', 'morningDigest');
  bindSwitch('optPenalties', 'notifyPenalties');
  bindSwitch('optClose', 'notifyClose');
  initWallpaper();
  bindSwitch('optGpMode', 'gpMode');
  if (isMac) adaptToMac();

  renderPlayerChips();
  document.getElementById('btnPickPlayers').addEventListener('click', showPlayers);

  bindShortcuts();

  const notify = document.getElementById('optNotify');
  notify.checked = prefs.notifications !== false;
  notify.addEventListener('change', () => { prefs.notifications = notify.checked; savePrefs(prefs); });
  document.getElementById('btnTryToast').addEventListener('click', tryToast);
  document.getElementById('btnDiag').addEventListener('click', runDiagnostic);
  // Mémoire de l'app : sa taille, et un bouton pour la vider (réglages gardés).
  const memMsg = document.getElementById('memMsg');
  const showMem = () => {
    const kb = Math.round((storageSize() * 2) / 1024); // 2 octets par caractère
    memMsg.textContent = `${kb < 1024 ? `${kb} ko` : `${(kb / 1024).toFixed(1).replace('.', DEC)} Mo`} gardés sur le disque (scores, équipes, logos, photos). Tes réglages ne sont pas touchés.`;
  };
  showMem();
  document.getElementById('btnClearCache').addEventListener('click', () => {
    clearCaches();
    showMem();
    memMsg.textContent = `Mémoire vidée. ${memMsg.textContent}`;
  });

  bindAutostart();
}

/* ---------- Raccourcis clavier ---------- */

const KEY_IDS = { toggle: ['kbdToggle', 'msgToggle', ''], match: ['kbdMatch', 'msgMatch', 'Sinon le prochain match suivi.'] };
let recording = null; // 'toggle' | 'match' | null

const currentKeys = () => ({ ...DEFAULT_SHORTCUTS, ...prefs.shortcuts });

function renderKeys() {
  const keys = currentKeys();
  for (const [which, [kbdId]] of Object.entries(KEY_IDS)) {
    const kbd = document.getElementById(kbdId);
    kbd.textContent = recording === which ? 'Tape ta combinaison…' : shortcutLabel(keys[which]);
    kbd.classList.toggle('kbd--rec', recording === which);
  }
}

function keyMessage(which, text, isErr) {
  const msg = document.getElementById(KEY_IDS[which][1]);
  msg.textContent = text;
  msg.classList.toggle('kbd-msg--err', !!isErr);
}

/** Enregistre de nouveaux raccourcis : Rust d'abord, qui peut refuser. */
async function applyKeys(next, which) {
  if (inTauri()) {
    try {
      await window.__TAURI__.core.invoke('set_shortcuts', { toggle: next.toggle, matchKey: next.match });
    } catch (err) {
      keyMessage(which, errText(err), true);
      renderKeys();
      return;
    }
  }
  prefs.shortcuts = next;
  savePrefs(prefs);
  keyMessage(which, `Enregistré : ${shortcutLabel(next[which])}`, false);
  renderKeys();
}

function bindShortcuts() {
  renderKeys();
  document.querySelectorAll('[data-record]').forEach((b) => b.addEventListener('click', () => {
    recording = recording === b.dataset.record ? null : b.dataset.record;
    keyMessage(b.dataset.record, KEY_IDS[b.dataset.record][2], false);
    renderKeys();
  }));
  document.getElementById('btnKeysReset').addEventListener('click', () => {
    recording = null;
    applyKeys({ ...DEFAULT_SHORTCUTS }, 'toggle');
  });
  window.addEventListener('keydown', (e) => {
    if (!recording) return;
    e.preventDefault();
    const which = recording;
    if (e.code === 'Escape') { recording = null; renderKeys(); return; }
    const combo = comboFromEvent(e);
    if (combo === null) return; // seulement Ctrl, Alt ou Maj pour l'instant
    if (combo === '') { keyMessage(which, 'Ajoute Ctrl ou Alt à la touche.', true); return; }
    const next = { ...currentKeys(), [which]: combo };
    const other = which === 'toggle' ? 'match' : 'toggle';
    if (next[other] === combo) { keyMessage(which, "C'est déjà l'autre raccourci.", true); return; }
    recording = null;
    applyKeys(next, which);
  }, true);
}

/** Interrupteur lié à une préférence vraie par défaut. */
/** Klaxon de but (son, volume, essai) et heures silencieuses. */
function initSoundAndQuiet() {
  bindSwitch('optGoalSound', 'goalSound');
  const kind = document.getElementById('optSoundKind');
  kind.innerHTML = [['auto', 'Selon le sport'], ...Object.entries(SOUNDS)]
    .map(([v, label]) => `<option value="${v}">${esc(label)}</option>`).join('');
  kind.value = prefs.goalSoundKind ?? 'auto';
  kind.addEventListener('change', () => { prefs.goalSoundKind = kind.value; savePrefs(prefs); trySound(); });
  const vol = document.getElementById('optSoundVolume');
  vol.value = String(prefs.goalSoundVolume ?? 60);
  vol.addEventListener('change', () => { prefs.goalSoundVolume = Number(vol.value); savePrefs(prefs); trySound(); });
  // « Essayer » : le son de ta première équipe (ou celui choisi).
  function trySound() {
    const league = (prefs.favorites[0] ?? 'nhl').split(':')[0];
    playSound(soundFor(league, kind.value), Number(vol.value));
  }
  document.getElementById('btnTrySound').addEventListener('click', trySound);

  bindSwitch('optQuiet', 'quietHours');
  const quiet = document.getElementById('optQuiet');
  for (const [id, key] of [['optQuietFrom', 'quietFrom'], ['optQuietTo', 'quietTo']]) {
    const input = document.getElementById(id);
    input.value = prefs[key];
    input.disabled = !quiet.checked;
    input.addEventListener('change', () => { if (input.value) { prefs[key] = input.value; savePrefs(prefs); } });
    quiet.addEventListener('change', () => { input.disabled = !quiet.checked; });
  }
}

function bindSwitch(id, key) {
  const box = document.getElementById(id);
  box.checked = prefs[key] !== false;
  box.addEventListener('change', () => { prefs[key] = box.checked; savePrefs(prefs); });
}

/* ---------- Fond d'écran ---------- */

const wallEl = (id) => document.getElementById(id);

/** Enregistre une option du fond d'écran ; le widget redessine l'image. */
function setWall(patch) {
  prefs.wallpaper = { ...(prefs.wallpaper ?? {}), ...patch };
  savePrefs(prefs);
  syncWallRows();
  drawWallPreview();
}

/**
 * Mac : sans les fonctions propres à Windows (fond d'écran, widget sur le
 * bureau, jeux en plein écran) ; le verre Liquid Glass est toujours actif.
 */
function adaptToMac() {
  const row = (id) => document.getElementById(id)?.closest('.pref');
  for (const id of ['optHideFullscreen', 'optGlass']) { const r = row(id); if (r) r.hidden = true; }
  const wall = document.getElementById('wallGroup');
  if (wall) wall.hidden = true;
  const mode = document.getElementById('optWidgetMode');
  for (const opt of [...(mode?.options ?? [])]) if (WINDOWS_ONLY_MODES.includes(opt.value)) opt.remove();
  const modeHelp = row('optWidgetMode')?.querySelector('small');
  if (modeHelp) modeHelp.textContent = 'Toujours devant tes fenêtres, seulement pendant un match, ou jamais (notifications seulement).';
  const autostart = row('optAutostart')?.querySelector('b');
  if (autostart) autostart.textContent = 'Lancer avec le Mac';
  const auto = document.querySelector('#optWidgetTheme option[value="auto"]');
  if (auto) auto.textContent = 'Comme le Mac';
}

/** Lignes « Photo » selon l'arrière-plan, et bouton « Utiliser » selon le mode. */
function syncWallRows() {
  const o = wallpaperOptions(prefs);
  wallEl('wallPhotoRow').hidden = o.bg !== 'photo';
  wallEl('wallDimRow').hidden = o.bg !== 'photo';
  const on = ['wallpaper', 'both'].includes(prefs.widgetMode);
  wallEl('btnWallOn').textContent = on ? 'Actif ✓' : 'Utiliser';
  wallEl('btnWallOn').disabled = on;
}

let wallDrawing = null;

/** Aperçu avant la 1re image du widget : des matchs et des tableaux de démonstration. */
function demoWallModel() {
  const games = demoEvents();
  const hab = games.find((g) => g.home?.abbr === 'MTL');
  const teamGames = hab ? [{ key: `nhl:${hab.home.id}`, games: [
    ...['V', 'V', 'D', 'V', 'N'].map((r, i) => ({
      ...hab, id: `demo-past-${i}`, state: 'post', startsAt: new Date(Date.now() - (i + 2) * 864e5),
      home: { ...hab.home, winner: r === 'V' }, away: { ...hab.away, winner: r === 'D' },
    })),
  ] }] : [];
  const favInfo = hab ? { [`nhl:${hab.home.id}`]: { name: hab.home.name, abbr: hab.home.abbr, logo: hab.home.logo } } : {};
  const division = {
    title: 'Division Atlantique',
    rows: [['TOR', 14, 10], ['MTL', 12, 9], ['BOS', 11, 9], ['TB', 10, 8], ['FLA', 9, 8], ['DET', 8, 9], ['OTT', 7, 8], ['BUF', 5, 9]]
      .map(([abbr, points, gp], i) => ({ rank: i + 1, abbr, logo: '', points: String(points), gp: String(gp), fav: abbr === 'MTL' })),
  };
  const f1 = [['Andrea Kimi Antonelli', 312], ['George Russell', 298], ['Max Verstappen', 276], ['Lando Norris', 251], ['Charles Leclerc', 230]]
    .map(([name, points], i) => ({ rank: i + 1, name, points: String(points) }));
  return buildModel({ today: games, teamGames, favInfo, division, f1, now: new Date(), heroMax: wallpaperOptions(prefs).heroCount });
}

/** Aperçu : le dernier contenu du widget, ou des matchs de démonstration. */
async function drawWallPreview() {
  const run = async () => {
    const saved = readModel();
    // « Combien de matchs en grand » : l'aperçu suit le réglage tout de suite
    // (le widget refait sa propre image quelques secondes après).
    const model = saved ? { ...saved, heroes: heroesOf(saved).slice(0, wallpaperOptions(prefs).heroCount) } : demoWallModel();
    await renderWallpaper(wallEl('wallPreview'), model, prefs);
  };
  // Un dessin à la fois ; le dernier réglage l'emporte.
  wallDrawing = (wallDrawing ?? Promise.resolve()).then(run, run).catch(() => {});
}

function initWallpaper() {
  const o = wallpaperOptions(prefs);
  const pick = (id, key, read = (x) => x.value) => {
    const box = wallEl(id);
    if (box.type === 'checkbox') box.checked = o[key] !== false;
    else box.value = String(o[key] ?? '');
    box.addEventListener(box.type === 'range' ? 'input' : 'change', () => setWall({ [key]: box.type === 'checkbox' ? box.checked : read(box) }));
  };
  pick('wallBg', 'bg');
  pick('wallColor', 'color');
  pick('wallSide', 'side');
  pick('wallDim', 'dim', (x) => Number(x.value));
  pick('wallHero', 'hero');
  pick('wallHeroCount', 'heroCount', (x) => Number(x.value));
  pick('wallToday', 'today');
  pick('wallUpcoming', 'upcoming');
  pick('wallResults', 'results');
  pick('wallStandings', 'standings');
  pick('wallForm', 'form');
  pick('wallDivision', 'division');
  pick('wallF1', 'f1');

  wallEl('btnWallOff').addEventListener('click', async () => {
    // Le widget revient ; le fond d'origine est remis tout de suite.
    if (['wallpaper', 'both'].includes(prefs.widgetMode)) {
      prefs.widgetMode = 'always';
      document.getElementById('optWidgetMode').value = 'always';
      savePrefs(prefs);
    }
    syncWallRows();
    const msg = wallEl('wallOffMsg');
    if (!inTauri()) { msg.textContent = 'Dans l’app seulement.'; return; }
    try {
      await window.__TAURI__.core.invoke('restore_wallpaper');
      msg.textContent = 'Ton fond d’écran est revenu. S’il n’est pas le bon : Paramètres Windows → Personnalisation → Arrière-plan.';
    } catch (err) {
      msg.textContent = errText(err);
    }
  });
  wallEl('btnWallOn').addEventListener('click', () => {
    prefs.widgetMode = 'wallpaper';
    document.getElementById('optWidgetMode').value = 'wallpaper';
    savePrefs(prefs);
    syncWallRows();
  });

  const msg = wallEl('wallPhotoMsg');
  const sendPhoto = async (bytes) => {
    if (!inTauri()) { msg.textContent = 'Dans l’app seulement.'; return false; }
    try {
      await window.__TAURI__.core.invoke('save_wallpaper_photo', bytes);
      return true;
    } catch (err) {
      msg.textContent = errText(err);
      return false;
    }
  };
  wallEl('btnWallPhoto').addEventListener('click', () => wallEl('wallPhotoFile').click());
  wallEl('wallPhotoFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (await sendPhoto(new Uint8Array(await file.arrayBuffer()))) {
      msg.textContent = `Image choisie : ${file.name}`;
      setWall({ bg: 'photo', photoVer: Date.now() });
    }
  });
  wallEl('btnWallPhotoReset').addEventListener('click', async () => {
    if (await sendPhoto(new Uint8Array(0))) {
      msg.textContent = 'Ton fond d’écran d’origine.';
      setWall({ photoVer: Date.now() });
    }
  });

  syncWallRows();
  drawWallPreview();
}

/* ---------- Joueurs favoris (hockey) ---------- */

const rosters = new Map(); // "ligue:équipe" (ou "ligue:all") -> joueurs | Error
let playerLeague = 'nhl';
let playerTeam = null;
let playerQuery = '';
const rosterKey = (team = playerTeam) => `${playerLeague}:${team}`;
// Ligues où l'on peut choisir des joueurs : celles qui ont des équipes.
const PLAYER_LEAGUES = () => LEAGUES.filter((l) => l.kind === 'team' && l.id !== 'intl');

const isFavPlayer = (p) => (prefs.favPlayers ?? []).some((f) => (f.id && f.id === p.id) || sameDriver(f, p));

/* ---------- Fiche de tes joueurs : saison et derniers matchs ---------- */

const overviews = new Map(); // « ligue:joueur » -> fiche | null (en chargement) | Error
const GAME_DAY = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });

function renderPlayerCards() {
  const box = document.getElementById('favPlayerCards');
  const list = (prefs.favPlayers ?? []).filter((p) => p.id);
  if (!list.length) { box.innerHTML = ''; return; }
  box.innerHTML = list.map((p) => {
    const leagueId = p.leagueId ?? 'nhl';
    const key = `${leagueId}:${p.id}`;
    const o = overviews.get(key);
    if (!overviews.has(key)) loadOverview(leagueId, p.id);
    const head = `<div class="pcard__head">${faceHtml(p, 'face')}<b>${esc(p.name)}</b><small>${LEAGUES_BY_ID[leagueId]?.short ?? ''}</small></div>`;
    if (!o) return `<div class="pcard">${head}<small class="st__muted">Chargement…</small></div>`;
    if (o instanceof Error) return `<div class="pcard">${head}<small class="st__muted">Fiche indisponible.</small></div>`;
    const season = o.season.length
      ? `<div class="pcard__season">${o.season.map((x) => `<span><b>${esc(x.value)}</b><small>${esc(x.label)}</small></span>`).join('')}</div>` : '';
    const games = o.games.length ? `<table class="st__table pcard__games"><tbody>${o.games.map((gm) => `<tr>
        <td class="st__muted">${gm.date ? GAME_DAY.format(gm.date) : ''}</td><td>${esc(gm.opp)}</td>
        <td class="${/^V/.test(gm.result) ? 'win' : /^D/.test(gm.result) ? 'loss' : ''}">${esc(gm.result)}</td>
        <td class="pcard__line">${gm.stats.map((x) => `${esc(x.value)} ${esc(x.label)}`).join(' · ')}</td></tr>`).join('')}</tbody></table>` : '';
    return `<div class="pcard">${head}${season ? `<small class="st__muted">${esc(/regular/i.test(o.seasonName) ? 'Saison régulière' : /post/i.test(o.seasonName) ? 'Séries' : autoFr(o.seasonName) || 'Saison')}</small>${season}` : ''}${games ? `<small class="st__muted">Derniers matchs</small>${games}` : ''}${!season && !games ? '<small class="st__muted">Pas encore de stats cette saison.</small>' : ''}</div>`;
  }).join('');
  bindFaces(box);
}

async function loadOverview(leagueId, id) {
  const key = `${leagueId}:${id}`;
  overviews.set(key, null);
  await Promise.resolve();
  try {
    overviews.set(key, IS_DEMO ? demoOverview() : await fetchPlayerOverview(leagueId, id) ?? new Error('vide'));
  } catch (err) {
    overviews.set(key, err instanceof Error ? err : new Error(String(err)));
  }
  renderPlayerCards();
}

function demoOverview() {
  return {
    seasonName: 'Regular Season',
    season: [['PJ', '12'], ['B', '7'], ['A', '6'], ['PTS', '13'], ['+/-', '+4'], ['TB', '41']].map(([label, value]) => ({ label, value })),
    games: [['TOR', 'V 4-2', '1 B · 1 A'], ['@ BOS', 'D 2-3', '0 B · 1 A'], ['OTT', 'V 5-1', '2 B · 0 A']]
      .map(([opp, result, line], i) => ({ date: new Date(Date.now() - (i + 1) * 2 * 864e5), opp, result, stats: [{ label: '', value: line }] })),
  };
}

function renderPlayerChips() {
  const box = document.getElementById('favPlayersChips');
  const list = prefs.favPlayers ?? [];
  box.innerHTML = list.length
    ? list.map((p, i) => `<span class="chip-player">${p.photo ? `<img class="face-xs" src="${p.photo}" alt="" data-face />` : ''}${p.name}<small class="st__muted"> ${LEAGUES_BY_ID[p.leagueId ?? 'nhl']?.short ?? ''}</small>
        <button type="button" data-i="${i}" title="Retirer">×</button></span>`).join('')
    : '<small>Aucun</small>';
  bindFaces(box);
  renderPlayerCards();
  box.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    prefs.favPlayers.splice(Number(b.dataset.i), 1);
    savePrefs(prefs);
    renderPlayerChips();
  }));
}

function showPlayers() {
  setView('players');
  const leagueSel = document.getElementById('playerLeague');
  if (!leagueSel.options.length) {
    // Les ligues de tes équipes d'abord.
    const mine = new Set(prefs.favorites.map((k) => k.split(':')[0]));
    const list = PLAYER_LEAGUES();
    const sorted = [...list.filter((l) => mine.has(l.id)), ...list.filter((l) => !mine.has(l.id))];
    leagueSel.innerHTML = sorted.map((l) => `<option value="${l.id}">${mine.has(l.id) ? '★ ' : ''}${l.label}</option>`).join('');
    playerLeague = mine.has('nhl') || !sorted.length ? 'nhl' : sorted[0].id;
    leagueSel.value = playerLeague;
    fillPlayerTeams();
    return;
  }
  loadRoster(playerTeam);
}

/** Équipes de la ligue choisie : « Toute la ligue », tes équipes, puis les autres. */
async function fillPlayerTeams() {
  const select = document.getElementById('playerTeam');
  const league = LEAGUES_BY_ID[playerLeague];
  select.innerHTML = '<option value="all">Chargement…</option>';
  let teamsList = [];
  try {
    teamsList = playerLeague === 'nhl' ? NHL_TEAMS : IS_DEMO ? DEMO_TEAMS : await fetchTeams(playerLeague);
  } catch { /* la recherche dans toute la ligue affichera l'erreur */ }
  const mine = prefs.favorites.filter((k) => k.startsWith(`${playerLeague}:`)).map((k) => k.split(':')[1]);
  const sorted = [...teamsList].sort((a, b) => a.name.localeCompare(b.name, LOCALE));
  select.innerHTML = [
    `<option value="all">🔎 Toute la ${league?.label ?? 'ligue'}</option>`,
    ...sorted.filter((t) => mine.includes(t.id)).map((t) => `<option value="${t.id}">★ ${t.name}</option>`),
    ...sorted.filter((t) => !mine.includes(t.id)).map((t) => `<option value="${t.id}">${t.name}</option>`),
  ].join('');
  select.value = 'all';
  loadRoster('all');
}

async function loadRoster(teamId) {
  playerTeam = teamId;
  const key = rosterKey(teamId);
  const leagueId = playerLeague;
  if (!rosters.has(key)) {
    el.players.innerHTML = '<div class="state">Chargement des joueurs…</div>';
    const label = LEAGUES_BY_ID[leagueId]?.label ?? '';
    const progress = (done, total) => {
      if (rosterKey() === key) el.players.innerHTML = `<div class="state">Chargement des joueurs de la ${label}… ${done} / ${total} équipes</div>`;
    };
    try {
      const all = () => (IS_DEMO
        ? Promise.resolve(NHL_TEAMS.slice(0, 3).flatMap((t) => demoRoster(t.id).map((p) => ({ ...p, teamId: t.id, team: t.abbr }))))
        : fetchAllPlayers(leagueId, progress));
      rosters.set(key, teamId === 'all' ? await all() : IS_DEMO ? demoRoster(teamId) : await fetchRoster(leagueId, teamId));
    } catch (err) {
      rosters.set(key, err instanceof Error ? err : new Error(String(err)));
    }
  }
  if (rosterKey() === key && view === 'players') renderPlayers();
}

function renderPlayers() {
  const roster = rosters.get(rosterKey());
  if (roster instanceof Error) {
    const offline = isOffline(roster);
    el.players.innerHTML = offline
      ? errorBlock('', roster)
      : errorBlock("ESPN ne donne pas l'alignement de cette équipe à l'app.", roster,
        '<br />Ajoute ton joueur par son nom, juste au-dessus.');
    // Sans réseau, on retentera à la prochaine ouverture.
    if (offline) rosters.delete(rosterKey());
    return;
  }
  const q = playerQuery.trim().toLowerCase();
  // Toute la LNH : plus de 800 joueurs, on attend quelques lettres.
  const everyone = playerTeam === 'all';
  if (everyone && q.length < 2) {
    el.players.innerHTML = `<div class="state">Tape au moins 2 lettres du nom d'un joueur : la recherche couvre les ${(roster ?? []).length} joueurs de la ${LEAGUES_BY_ID[playerLeague]?.label ?? 'ligue'}.</div>`;
    return;
  }
  // Sans accents ni majuscules : « lafreniere » trouve « Lafrenière ».
  const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = (roster ?? []).filter((p) => !q || plain(p.name).includes(plain(q))).slice(0, everyone ? 60 : undefined);
  el.players.innerHTML = list.map((p) => `
    <div class="team-row${isFavPlayer(p) ? ' team-row--on' : ''}" data-player="${p.id}">
      <span class="check">${CHECK}</span>
      ${faceHtml(p, 'face-sm')}
      <span class="team-row__name">${p.name}</span>
      <span class="team-row__abbr">${[everyone ? p.team : '', p.jersey ? `#${p.jersey}` : '', p.pos].filter(Boolean).join(' · ')}</span>
    </div>`).join('') || `<div class="state">Aucun joueur ne correspond à « ${playerQuery} ».</div>`;
  bindFaces(el.players);
  el.players.querySelectorAll('.team-row').forEach((row) => row.addEventListener('click', () => {
    const p = roster.find((x) => x.id === row.dataset.player);
    togglePlayer({ id: p.id, name: p.name, photo: p.photo, teamId: p.teamId, leagueId: playerLeague });
  }));
}

function togglePlayer(p) {
  prefs.favPlayers ??= [];
  const i = prefs.favPlayers.findIndex((f) => (f.id && f.id === p.id) || sameDriver(f, p));
  if (i === -1) prefs.favPlayers.push(p);
  else prefs.favPlayers.splice(i, 1);
  savePrefs(prefs);
  renderPlayerChips();
  if (view === 'players') renderPlayers();
}

function demoRoster(teamId) {
  return [['1', 'Cole Caufield', '22', 'AD'], ['2', 'Nick Suzuki', '14', 'C'], ['3', 'Lane Hutson', '48', 'D'], ['4', 'Ivan Demidov', '93', 'AD']]
    .map(([id, name, jersey, pos]) => ({ id, name, jersey, pos, photo: '', teamId }));
}

/* ---------- Classements ---------- */

let standingsLeague = null;
let standingsMode = 'teams'; // 'teams', 'players' ou 'bracket' (séries)
let leaderCat = null; // catégorie choisie dans le classement des joueurs

function showStandings() {
  setView('standings');
  const select = document.getElementById('standingsLeague');
  if (!select.options.length) {
    // Les ligues de tes équipes d'abord (★), puis les autres ; F1 comprise.
    const mine = new Set(prefs.favorites.map((k) => k.split(':')[0]));
    if (prefs.leagues.includes('f1') || prefs.favDrivers?.length) mine.add('f1');
    const list = LEAGUES.filter((l) => l.kind === 'team' || l.id === 'f1');
    const sorted = [...list.filter((l) => mine.has(l.id)), ...list.filter((l) => !mine.has(l.id))];
    select.innerHTML = sorted.map((l) => `<option value="${l.id}">${mine.has(l.id) ? '★ ' : ''}${l.label}</option>`).join('');
    standingsLeague = sorted[0]?.id ?? 'nhl';
    select.value = standingsLeague;
  }
  loadStandings(false);
}

let standingsShown = null; // ligue affichée au dernier chargement

async function loadStandings() {
  const leagueId = standingsLeague;
  const f1 = leagueId === 'f1';
  // En arrivant sur la F1, le classement des pilotes d'abord.
  if (f1 && standingsShown !== 'f1') standingsMode = 'players';
  standingsShown = leagueId;
  // F1 : les boutons deviennent Pilotes / Constructeurs.
  const btn = (mode) => document.querySelector(`#standingsMode button[data-mode="${mode}"]`);
  btn('teams').textContent = f1 ? 'Constructeurs' : 'Équipes';
  btn('players').textContent = f1 ? 'Pilotes' : 'Joueurs';
  document.getElementById('modeBracket').hidden = !hasBracket(leagueId);
  if (standingsMode === 'bracket' && !hasBracket(leagueId)) standingsMode = f1 ? 'players' : 'teams';
  document.querySelectorAll('#standingsMode button').forEach((b) => b.classList.toggle('seg--on', b.dataset.mode === standingsMode));
  if (standingsMode === 'players' && !f1) { loadPlayerLeaders(leagueId); return; }
  if (standingsMode === 'bracket') { loadBracket(leagueId); return; }
  el.standings.innerHTML = '<div class="state">Chargement du classement…</div>';
  try {
    const groups = leagueId === 'f1' ? null : IS_DEMO ? demoStandings() : await fetchStandingsTable(leagueId);
    const html = leagueId === 'f1'
      ? f1StandingsHtml(IS_DEMO ? demoF1Standings() : await fetchF1Standings(), standingsMode === 'players' ? 'drivers' : 'teams')
      : teamStandingsHtml(leagueId, groups);
    if (standingsLeague !== leagueId) return; // autre ligue choisie entre-temps
    el.standings.innerHTML = html || '<div class="state">ESPN ne donne pas encore de classement pour cette ligue.</div>';
    bindCrests(el.standings);
    bindFaces(el.standings);
    // Un clic sur une équipe : sa fiche.
    const rows = (groups ?? []).flatMap((g) => g.rows);
    el.standings.querySelectorAll('tr[data-team]').forEach((tr) => tr.addEventListener('click', () => {
      const r = rows.find((x) => String(x.id) === tr.dataset.team);
      if (r) openTeamSheet(leagueId, { ...teamOf(leagueId, r.id), ...r, name: r.name || r.short });
    }));
    el.standings.querySelector('.st__row--fav')?.scrollIntoView({ block: 'center' });
  } catch (err) {
    if (standingsLeague === leagueId) el.standings.innerHTML = errorBlock('Classement indisponible.', err);
  }
}

/* ---------- Classement des joueurs (meneurs de la ligue) ---------- */

let leadersData = null; // { leagueId, cats, teams: Map id -> { abbr, logo } }

async function loadPlayerLeaders(leagueId) {
  el.standings.innerHTML = '<div class="state">Chargement des meneurs…</div>';
  try {
    const cats = IS_DEMO ? demoLeaders() : await fetchLeagueLeaders(leagueId);
    // Logos et sigles des équipes, repris du classement (souvent déjà en mémoire).
    let teams = new Map();
    try {
      const groups = IS_DEMO ? demoStandings() : await fetchStandingsTable(leagueId);
      teams = new Map(groups.flatMap((g) => g.rows).map((r) => [r.id, { abbr: r.abbr, logo: r.logo }]));
    } catch { /* sans logos */ }
    if (standingsLeague !== leagueId || standingsMode !== 'players') return;
    if (!cats.length) {
      el.standings.innerHTML = "<div class=\"state\">ESPN ne donne pas encore de meneurs pour cette ligue.</div>";
      return;
    }
    leadersData = { leagueId, cats, teams };
    if (!cats.some((c) => c.name === leaderCat)) leaderCat = cats[0].name;
    renderLeaders();
  } catch (err) {
    if (standingsLeague === leagueId) el.standings.innerHTML = errorBlock('Meneurs indisponibles.', err);
  }
}

/** Une catégorie : ses 10 meneurs, avec photo et équipe (chargés au besoin). */
async function renderLeaders() {
  const { leagueId, cats, teams } = leadersData;
  const cat = cats.find((c) => c.name === leaderCat) ?? cats[0];
  const chips = `<div class="cat-chips">${cats.map((c) => `
    <button type="button" class="cat-chip${c.name === cat.name ? ' cat-chip--on' : ''}" data-cat="${c.name}">${autoFr(c.label)}</button>`).join('')}</div>`;
  const draw = (players) => {
    const season = cat.season ? `<div class="st__season">Saison régulière ${cat.season}</div>` : '';
    el.standings.innerHTML = chips + season + `<table class="st__table st__table--players">
      <thead><tr><th class="st__rank">#</th><th class="st__team">Joueur</th><th>Équipe</th><th>${autoFr(cat.label)}</th></tr></thead>
      <tbody>${cat.leaders.map((l, i) => {
        const p = players[i];
        const t = teams.get(l.teamId);
        const fav = prefs.favorites.includes(`${leagueId}:${l.teamId}`) || (p?.name && isFavPlayer(p));
        return `<tr class="${fav ? 'st__row--fav' : ''}"${p?.id ? ` data-sheet data-i="${i}" title="Voir la fiche du joueur"` : ''}>
          <td class="st__rank">${({ 1: '🥇', 2: '🥈', 3: '🥉' })[l.rank] ?? l.rank}</td>
          <td class="st__team"><span class="st__cell">${faceHtml(p, 'face-sm')}
            <span>${p?.name ?? '…'}${p?.pos ? ` <small class="st__muted">${p.pos}</small>` : ''}</span></span></td>
          <td>${t ? `<span class="st__cell st__cell--c">${crestHtml({ logo: t.logo, abbr: t.abbr }, 'crest-sm')}${t.abbr}</span>` : ''}</td>
          <td><b>${l.value}</b></td>
        </tr>`;
      }).join('')}</tbody></table>`;
    bindCrests(el.standings);
    bindFaces(el.standings);
    el.standings.querySelectorAll('.cat-chip').forEach((b) => b.addEventListener('click', () => { leaderCat = b.dataset.cat; renderLeaders(); }));
    // Un clic sur un joueur : sa fiche.
    el.standings.querySelectorAll('tr[data-i]').forEach((tr) => tr.addEventListener('click', () => {
      const l = cat.leaders[Number(tr.dataset.i)];
      const p = players[Number(tr.dataset.i)];
      const t = teams.get(l.teamId);
      if (p?.id) openPlayerSheet(leagueId, { ...p, teamId: l.teamId, team: t ? { id: l.teamId, ...t } : null });
    }));
  };
  // D'abord les valeurs, puis les noms et photos dès qu'ils arrivent.
  draw([]);
  const players = IS_DEMO
    ? cat.leaders.map((l) => l.demo)
    : (await Promise.allSettled(cat.leaders.map((l) => fetchAthlete(l.ref)))).map((r) => (r.status === 'fulfilled' ? r.value : null));
  if (leadersData?.leagueId === leagueId && leaderCat === cat.name && standingsMode === 'players') draw(players);
}

function demoLeaders() {
  const p = (name, pos, teamId, value, i) => ({ rank: i + 1, value, ref: `demo${i}`, teamId, demo: { id: `demo${i}`, name, pos, photo: '' } });
  return [
    { name: 'points', label: 'Points', leaders: [['Nikita Kucherov', 'AD', '17', '21'], ['Nick Suzuki', 'C', '10', '18'], ['Auston Matthews', 'C', '21', '16'], ['Cole Caufield', 'AD', '10', '15']].map(([n, pos, t, v], i) => p(n, pos, t, v, i)) },
    { name: 'goals', label: 'Buts', leaders: [['Cole Caufield', 'AD', '10', '11'], ['Auston Matthews', 'C', '21', '9']].map(([n, pos, t, v], i) => p(n, pos, t, v, i)) },
    { name: 'wins', label: 'Victoires', leaders: [['Sam Montembeault', 'G', '10', '7']].map(([n, pos, t, v], i) => p(n, pos, t, v, i)) },
  ];
}

/** Tableau par groupe (association, division…), tes équipes en évidence. */
function teamStandingsHtml(leagueId, groups) {
  const cols = STANDING_COLS[sportOf(leagueId)] ?? [['wins', 'V'], ['losses', 'D']];
  const fav = (id) => prefs.favorites.includes(`${leagueId}:${id}`);
  const note = groups.some((g) => g.preseason)
    ? '<div class="st__note">Pré-saison : les matchs préparatoires ne comptent pas. Le classement part de zéro au premier match de la saison régulière.</div>'
    : '';
  return note + groups.map((g) => `
    <div class="st">
      <div class="st__group">${autoFr(g.name)}</div>
      <table class="st__table">
        <thead><tr><th class="st__rank">#</th><th class="st__team">Équipe</th>${cols.map(([, h]) => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${g.rows.map((r) => `
          <tr class="${fav(r.id) ? 'st__row--fav' : ''}" data-sheet data-team="${r.id}" title="Voir la fiche de l'équipe">
            <td class="st__rank">${g.preseason ? '–' : r.rank}</td>
            <td class="st__team"><span class="st__cell">${crestHtml({ logo: r.logo, abbr: r.abbr }, 'crest-sm')}<span>${r.short || r.name}</span></span></td>
            ${cols.map(([k]) => `<td>${r.stats[k] ?? '–'}</td>`).join('')}
          </tr>`).join('')}</tbody>
      </table>
    </div>`).join('');
}

/* ---------- Séries éliminatoires : le tableau ---------- */

const SERIES_DATE = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });

async function loadBracket(leagueId) {
  el.standings.innerHTML = '<div class="state">Chargement des séries…</div>';
  try {
    const bracket = IS_DEMO ? demoBracket() : await fetchBracket(leagueId);
    if (standingsLeague !== leagueId || standingsMode !== 'bracket') return;
    el.standings.innerHTML = bracket
      ? bracketHtml(leagueId, bracket)
      : '<div class="state">ESPN ne donne pas encore de séries éliminatoires pour cette ligue.</div>';
    bindCrests(el.standings);
    el.standings.querySelector('.br__series--fav')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  } catch (err) {
    if (standingsLeague === leagueId) el.standings.innerHTML = errorBlock('Séries indisponibles.', err);
  }
}

/** Où en est la série : « MTL gagne 4-2 », « TOR mène 2-1 », « Match 3 · sam. 26 avr. »… */
function seriesStatus(s) {
  const [t1, t2] = s.teams;
  const w1 = s.wins[t1.id] ?? 0;
  const w2 = s.wins[t2.id] ?? 0;
  const hi = Math.max(w1, w2);
  const lo = Math.min(w1, w2);
  const lead = w1 > w2 ? t1 : w2 > w1 ? t2 : null;
  if (s.winnerId) return s.need > 1 ? `${lead.abbr} gagne ${hi}-${lo}` : 'Final';
  if (s.next?.state === 'in') return 'En cours';
  const score = !(w1 + w2) ? '' : lead ? `${lead.abbr} mène ${hi}-${lo}` : `Égalité ${w1}-${w2}`;
  const date = s.next?.date ? new Date(s.next.date) : null;
  const next = date && !Number.isNaN(date.getTime())
    ? `${s.need > 1 ? `Match ${s.games.indexOf(s.next) + 1} · ` : ''}${SERIES_DATE.format(date)}` : '';
  return [score, next].filter(Boolean).join(' · ');
}

function seriesHtml(leagueId, s) {
  const fav = (t) => prefs.favorites.includes(`${leagueId}:${t.id}`);
  // Un seul match (NFL) : le pointage ; sinon, les victoires dans la série.
  const value = (t) => {
    if (s.need > 1) return s.wins[t.id] ?? 0;
    if (!s.last) return '';
    return t.id === s.last.homeId ? s.last.home : s.last.away;
  };
  const row = (t) => `<div class="br__team${s.winnerId && s.winnerId !== t.id ? ' br__team--out' : ''}${s.winnerId === t.id ? ' br__team--win' : ''}">
    ${crestHtml(t, 'crest-sm')}<span>${t.abbr}</span><b>${value(t)}</b></div>`;
  const mine = s.teams.some(fav);
  return `<div class="br__series${mine ? ' br__series--fav' : ''}">
    ${row(s.teams[0])}${row(s.teams[1])}
    <div class="br__status">${[s.conf, seriesStatus(s)].filter(Boolean).join(' · ')}</div>
  </div>`;
}

function bracketHtml(leagueId, { year, rounds }) {
  const season = leagueId === 'nfl' ? `saison ${year - 1}` : String(year);
  return `<div class="br__title">Séries éliminatoires · ${season}</div>
    <div class="br">${rounds.map((r) => `
      <div class="br__col">
        <div class="br__round">${r.label}</div>
        <div class="br__list">${r.series.map((s) => seriesHtml(leagueId, s)).join('')}</div>
      </div>`).join('')}</div>`;
}

function demoBracket() {
  const t = (id, abbr) => ({ id, abbr, name: abbr, logo: '' });
  const s = (conf, a, b, wa, wb, need = 4) => ({
    conf, teams: [a, b], wins: { [a.id]: wa, [b.id]: wb }, need, games: [],
    winnerId: wa >= need ? a.id : wb >= need ? b.id : null, next: null, last: null,
  });
  const [MTL, TOR, TBL, FLA, WSH, CAR, NJD, OTT] = [['10', 'MTL'], ['21', 'TOR'], ['17', 'TBL'], ['26', 'FLA'], ['23', 'WSH'], ['7', 'CAR'], ['1', 'NJD'], ['9', 'OTT']].map(([id, a]) => t(id, a));
  return { year: 2026, rounds: [
    { label: '1re ronde', series: [s('Est', MTL, OTT, 4, 2), s('Est', TOR, TBL, 3, 4), s('Est', WSH, NJD, 4, 1), s('Est', CAR, FLA, 2, 4)] },
    { label: '2e ronde', series: [s('Est', MTL, TBL, 4, 3), s('Est', WSH, FLA, 1, 4)] },
    { label: "Finales d'association", series: [s('Est', MTL, FLA, 2, 1)] },
  ] };
}

/** Championnat de F1 : pilotes (tes favoris en évidence) et constructeurs. */
/** Championnat de F1 : `which` = 'drivers' (pilotes) ou 'teams' (constructeurs). */
function f1StandingsHtml({ drivers, teams }, which = 'drivers') {
  if (which === 'drivers') teams = [];
  else drivers = [];
  if (!drivers?.length && !teams?.length) return '';
  const favs = prefs.favDrivers ?? [];
  const medal = (n) => ({ 1: '🥇', 2: '🥈', 3: '🥉' }[n] ?? n);
  const driverRows = drivers.map((d) => `
    <tr class="${favs.some((f) => sameDriver(d, f)) ? 'st__row--fav' : ''}">
      <td class="st__rank">${medal(d.rank)}</td>
      <td class="st__team"><span class="st__cell">${faceHtml(d, 'face-sm')}<span>${d.name}</span></span></td>
      <td class="st__muted">${d.team}</td>
      <td><b>${d.points}</b></td>
    </tr>`).join('');
  const teamRows = teams.map((t) => `
    <tr><td class="st__rank">${medal(t.rank)}</td><td class="st__team"><span>${t.name}</span></td><td><b>${t.points}</b></td></tr>`).join('');
  return `
    ${driverRows ? `<div class="st"><div class="st__group">Pilotes</div>
      <table class="st__table"><thead><tr><th class="st__rank">#</th><th class="st__team">Pilote</th><th>Écurie</th><th>PTS</th></tr></thead>
      <tbody>${driverRows}</tbody></table></div>` : ''}
    ${teamRows ? `<div class="st"><div class="st__group">Constructeurs</div>
      <table class="st__table"><thead><tr><th class="st__rank">#</th><th class="st__team">Écurie</th><th>PTS</th></tr></thead>
      <tbody>${teamRows}</tbody></table></div>` : ''}`;
}

function demoStandings() {
  const row = (rank, id, abbr, short, stats) => ({ id, rank, abbr, short, name: short, logo: '', stats });
  return [{ name: 'Atlantique', rows: [
    row(1, '17', 'TBL', 'Lightning', { gamesPlayed: '10', wins: '8', losses: '1', otLosses: '1', points: '17' }),
    row(2, '10', 'MTL', 'Canadiens', { gamesPlayed: '10', wins: '7', losses: '2', otLosses: '1', points: '15' }),
    row(3, '21', 'TOR', 'Maple Leafs', { gamesPlayed: '10', wins: '6', losses: '3', otLosses: '1', points: '13' }),
  ] }];
}

/** Couleurs de l'équipe (liste de la ligue ou favoris), pour sa fiche. */
function teamOf(leagueId, id) {
  const key = `${leagueId}:${id}`;
  const fromList = leagueId === current ? teams.find((x) => x.id === String(id)) : null;
  return fromList ?? prefs.favInfo?.[key] ?? {};
}

/** Aperçu : quelques matchs passés et à venir d'une équipe. */
function demoTeamGames(team) {
  const opp = [['21', 'TOR'], ['17', 'TBL'], ['6', 'BOS'], ['9', 'OTT'], ['3', 'NYR'], ['26', 'FLA'], ['7', 'CAR']];
  return opp.map(([id, abbr], i) => {
    const days = i - 4;
    const post = days < 0;
    const me = { id: String(team.id), abbr: team.abbr, logo: team.logo ?? '', score: post ? String(2 + (i % 3)) : '', winner: post && i % 2 === 0 };
    const other = { id, abbr, logo: '', score: post ? String(1 + (i % 2) * 3) : '', winner: post && i % 2 === 1 };
    const d = new Date(); d.setDate(d.getDate() + days * 2); d.setHours(19, 0, 0, 0);
    return { id: `demo-${i}`, kind: 'match', state: post ? 'post' : 'pre', startsAt: d, home: i % 2 ? other : me, away: i % 2 ? me : other };
  });
}

function demoF1Standings() {
  return {
    drivers: [['Lando Norris', 'McLaren', '390'], ['Oscar Piastri', 'McLaren', '366'], ['Max Verstappen', 'Red Bull', '341'],
      ['George Russell', 'Mercedes', '276'], ['Andrea Kimi Antonelli', 'Mercedes', '150']]
      .map(([name, team, points], i) => ({ rank: i + 1, id: '', name, team, points, photo: '' })),
    teams: [['McLaren', '756'], ['Mercedes', '426'], ['Ferrari', '378']].map(([name, points], i) => ({ rank: i + 1, name, points })),
  };
}

/* ---------- Calendrier ---------- */

const DAY_MS = 24 * 3600 * 1000;
const CAL_AHEAD = 30;
// Jours passés chargés au-dessus d'aujourd'hui : 14 au départ, 14 de plus à
// chaque clic sur « Voir 14 jours plus tôt », jusqu'à environ 4 mois.
const CAL_PAST_STEP = 14;
const CAL_PAST_MAX = 126;
let calPast = CAL_PAST_STEP;
let calGen = 0; // chargement en cours : seul le plus récent s'affiche

function showCalendar() {
  setView('calendar');
  const select = document.getElementById('calLeague');
  if (!select.options.length) {
    // Tes ligues d'abord (★), puis toutes les autres.
    const mine = new Set([...prefs.favorites.map((k) => k.split(':')[0]), ...prefs.leagues]);
    if (prefs.favDrivers?.length) mine.add('f1');
    const sorted = [...LEAGUES.filter((l) => mine.has(l.id)), ...LEAGUES.filter((l) => !mine.has(l.id))];
    select.innerHTML = '<option value="">⭐ Mes équipes</option>'
      + sorted.map((l) => `<option value="${l.id}">${mine.has(l.id) ? '★ ' : ''}${esc(l.label)} : tout le calendrier</option>`).join('');
    select.value = LEAGUES_BY_ID[prefs.calendarLeague] ? prefs.calendarLeague : '';
    select.addEventListener('change', () => {
      prefs.calendarLeague = select.value;
      savePrefs(prefs);
      calPast = CAL_PAST_STEP;
      loadCalendar(true);
    });
  }
  loadCalendar(false);
}

// Ligue entière déjà chargée : « ligue:jours passés » -> { at, games }.
const leagueCal = new Map();
const LEAGUE_CAL_TTL = 5 * 60 * 1000;

async function leagueCalendar(leagueId, back, force) {
  const key = `${leagueId}:${back}`;
  const hit = leagueCal.get(key);
  if (!force && hit && Date.now() - hit.at < LEAGUE_CAL_TTL) return hit.games;
  const games = await fetchLeagueRange(leagueId, -back, CAL_AHEAD);
  leagueCal.set(key, { at: Date.now(), games });
  return games;
}

/**
 * Matchs des équipes favorites, Grands Prix et galas : les jours passés
 * (résultats) au-dessus, puis d'aujourd'hui à dans 30 jours. La liste
 * s'ouvre sur aujourd'hui ; on remonte pour voir les résultats.
 * `keepDay` : jour à garder en haut de l'écran (après « Voir plus tôt »).
 */
async function loadCalendar(force, keepDay = null) {
  // Un nouveau chargement (autre ligue, « Actualiser »…) remplace l'ancien :
  // la réponse de l'ancien, arrivée plus tard, est ignorée.
  const gen = ++calGen;
  const stale = () => gen !== calGen;
  const first = new Date(); first.setHours(0, 0, 0, 0);
  first.setDate(first.getDate() - calPast);
  const back = calPast + 1;
  const end = Date.now() + CAL_AHEAD * DAY_MS;
  document.getElementById('calRange').textContent = `du ${first.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })} au ${new Date(end).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })}`;
  if (force || !el.calendar.innerHTML) el.calendar.innerHTML = '<div class="state">Chargement du calendrier…</div>';

  // « Toute la LNH », « Toute la NBA »… : tous les matchs d'une ligue.
  const wholeId = LEAGUES_BY_ID[prefs.calendarLeague] ? prefs.calendarLeague : '';
  if (wholeId) {
    let games = [];
    const errors = [];
    try {
      games = IS_DEMO ? demoLeagueCalendar(wholeId) : await leagueCalendar(wholeId, back, force);
    } catch (err) {
      if (!stale()) el.calendar.innerHTML = errorBlock('Calendrier indisponible.', err);
      return;
    }
    if (!stale()) {
      renderCalendar(games.filter((g) => isDate(g.startsAt) && g.startsAt >= first && g.startsAt.getTime() <= end)
        .sort((a, b) => a.startsAt - b.startsAt), errors, keepDay);
    }
    return;
  }

  const teamKeys = prefs.favorites.filter((k) => LEAGUES_BY_ID[k.split(':')[0]]?.kind === 'team');
  const wantF1 = prefs.leagues.includes('f1') || !!prefs.favDrivers?.length;
  const wantUfc = prefs.leagues.includes('ufc') || !!prefs.favFighters?.length;
  // Tournois de golf, compétitions suivies en entier, circuits de tes joueurs de tennis.
  const wholeLeagues = prefs.leagues.filter((id) => ['golf', 'team'].includes(LEAGUES_BY_ID[id]?.kind));
  const tennisLeagues = [...new Set((prefs.favTennis ?? []).map((p) => p.leagueId))].filter((id) => LEAGUES_BY_ID[id]);
  if (!IS_DEMO && !teamKeys.length && !wantF1 && !wantUfc && !wholeLeagues.length && !tennisLeagues.length) {
    el.calendar.innerHTML = '<div class="state">Choisis des équipes (ou la F1) pour remplir ton calendrier, ou une ligue entière dans le menu.</div>';
    return;
  }

  let games = [];
  const errors = [];
  let lastErr = null;
  if (IS_DEMO) {
    games = demoCalendar();
  } else {
    const jobs = teamKeys.map((k) => {
      const [leagueId, teamId] = k.split(':');
      return fetchTeamGames(leagueId, teamId, { back, ahead: CAL_AHEAD });
    });
    if (wantF1) jobs.push(fetchLeagueCalendar('f1', -back, CAL_AHEAD));
    if (wantUfc) jobs.push(fetchLeagueCalendar('ufc', -back, CAL_AHEAD));
    for (const id of wholeLeagues) jobs.push(fetchLeagueCalendar(id, -back, CAL_AHEAD));
    // Tennis : seulement les matchs de tes joueurs.
    const mine = (g) => (prefs.favTennis ?? []).some((f) => sameDriver(f, g.a) || sameDriver(f, g.b));
    for (const id of tennisLeagues) jobs.push(fetchLeagueCalendar(id, -back, CAL_AHEAD).then((list) => list.filter(mine)));
    for (const r of await Promise.allSettled(jobs)) {
      if (r.status === 'fulfilled') games.push(...r.value);
      else { errors.push(errText(r.reason)); lastErr = r.reason; }
    }
  }

  const seen = new Set();
  games = games
    .filter((g) => isDate(g.startsAt) && g.startsAt >= first && g.startsAt.getTime() <= end)
    .filter((g) => (seen.has(g.id) ? false : seen.add(g.id)))
    .sort((a, b) => a.startsAt - b.startsAt);
  if (stale()) return;
  if (!games.length && lastErr && isOffline(lastErr)) {
    el.calendar.innerHTML = errorBlock('', lastErr);
  } else {
    renderCalendar(games, errors, keepDay);
  }
}

/** Charge 14 jours de plus dans le passé, sans perdre sa place. */
function calendarEarlier() {
  const top = el.calendar.querySelector('.cal__day')?.dataset.day ?? null;
  calPast = Math.min(CAL_PAST_MAX, calPast + CAL_PAST_STEP);
  loadCalendar(false, top);
}

function calRow(g) {
  const league = LEAGUES_BY_ID[g.leagueId];
  const chip = `<span class="cal__chip" style="color:${league?.accent ?? 'inherit'}">${league?.short ?? ''}</span>`;
  const state = g.kind === 'match' ? g.state : g.raceState ?? g.state;
  let when = g.allDay || isDateOnly(g.startsAt) ? 'Journée' : TIME_FMT.format(g.startsAt);
  if (state === 'in') when = '<span class="cal__live">En direct</span>';
  else if (state === 'post') when = '<span class="cal__done">Final</span>';

  let body;
  if (g.kind === 'golf') {
    const lead = state !== 'pre' ? g.players?.[0] : null;
    body = `${crestHtml({ logo: g.logo || league.logo, abbr: league.short, color: league.accent }, 'crest-sm')}
      <span class="cal__title">${g.title}</span>
      ${lead ? `<span class="cal__res">${state === 'post' ? '🏆' : '1.'} ${lead.short || lead.name} ${lead.score}</span>` : ''}`;
  } else if (g.kind === 'tennis') {
    const w = g.a.winner ? g.a : g.b.winner ? g.b : null;
    const star = (x) => ((prefs.favTennis ?? []).some((f) => sameDriver(f, x)) ? '⭐ ' : '');
    body = `<span class="cal__chip">${g.round || ''}</span>
      <span class="cal__title">${star(g.a)}${g.a.short || g.a.name} – ${star(g.b)}${g.b.short || g.b.name}</span>
      ${w ? `<span class="cal__res">🏆 ${w.short || w.name}</span>` : ''}`;
  } else if (g.kind === 'card') {
    const m = g.main;
    const w = state === 'post' && m ? (m.a.winner ? m.a : m.b.winner ? m.b : null) : null;
    // Tes combattants à l'affiche de ce gala.
    const mine = (g.fights ?? []).flatMap((f) => [f.a, f.b])
      .filter((x) => (prefs.favFighters ?? []).some((fav) => sameDriver(x, fav)));
    body = `${crestHtml({ logo: g.logo || league.logo, abbr: 'UFC', color: league.accent }, 'crest-sm')}
      <span class="cal__title">${g.title}</span>
      ${mine.length ? `<span class="cal__fav">⭐ ${mine.map((x) => x.name).join(', ')}</span>` : ''}
      ${w ? `<span class="cal__res">🏆 ${w.name}</span>` : ''}`;
  } else if (g.kind === 'event') {
    const winner = state === 'post' ? g.top3?.[0] : null;
    body = `${crestHtml({ logo: league.logo, abbr: 'F1', color: league.accent }, 'crest-sm')}
      <span class="cal__title">${g.title}</span>
      ${winner ? `<span class="cal__res">🥇 ${winner.short || winner.name}</span>` : ''}`;
  } else {
    const fav = (t) => prefs.favorites.includes(`${g.leagueId}:${t.id}`);
    const me = fav(g.home) ? g.home : fav(g.away) ? g.away : null;
    const opp = me === g.home ? g.away : g.home;
    let res = '';
    if (state === 'post' && me) {
      const r = me.winner ? 'V' : opp.winner ? 'D' : 'N';
      res = `<span class="cal__badge cal__badge--${r}">${r}</span>`;
    }
    const score = state === 'pre' ? '' : `<span class="cal__score">${g.away.score} – ${g.home.score}</span>`;
    body = `${crestHtml(g.away, 'crest-sm')}<span class="cal__abbr">${g.away.abbr}</span>
      <span class="cal__at">@</span>
      ${crestHtml(g.home, 'crest-sm')}<span class="cal__abbr">${g.home.abbr}</span>
      ${score}${res}`;
  }
  const until = state === 'pre' && g.startsAt.getTime() - Date.now() < 2 * DAY_MS ? untilText(g.startsAt) : '';
  const mine = g.kind === 'match' && [g.home, g.away].some((t) => prefs.favorites.includes(`${g.leagueId}:${t?.id}`));
  return `<div class="cal__row${state === 'post' ? ' cal__row--past' : ''}${mine && prefs.calendarLeague ? ' cal__row--fav' : ''}" data-league="${g.leagueId}" data-event="${g.id}">
    <span class="cal__when">${when}</span>${chip}${body}
    ${until ? `<span class="cal__until">${until}</span>` : ''}
  </div>`;
}

function renderCalendar(games, errors, keepDay = null) {
  const earlier = calPast < CAL_PAST_MAX
    ? `<button class="ghost cal__more" id="btnCalEarlier" type="button">⬆ Voir ${CAL_PAST_STEP} jours plus tôt</button>`
    : '';
  if (!games.length) {
    el.calendar.innerHTML = `${earlier}<div class="state">Aucun match trouvé pour cette période.${
      errors.length ? `<br /><code class="state__code">${errors[0]}</code>` : ''}</div>`;
    document.getElementById('btnCalEarlier')?.addEventListener('click', calendarEarlier);
    return;
  }
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const past = games.filter((g) => g.startsAt < today);
  let html = earlier;
  if (!past.length) html += `<div class="cal__none">Aucun match dans les ${calPast} derniers jours.</div>`;
  let day = '';
  const todayKey = today.toDateString();
  // Pas de match aujourd'hui : un repère quand même, entre hier et demain.
  const hasToday = games.some((g) => g.startsAt.toDateString() === todayKey);
  const todayMark = `<div class="cal__day cal__day--today" data-day="${today.getTime()}">Aujourd'hui</div><div class="cal__none">Aucun match aujourd'hui.</div>`;
  let marked = hasToday;
  for (const g of games) {
    const key = g.startsAt.toDateString();
    if (!marked && g.startsAt >= today) { html += todayMark; marked = true; }
    if (key !== day) {
      day = key;
      const start = new Date(g.startsAt); start.setHours(0, 0, 0, 0);
      const cls = key === todayKey ? ' cal__day--today' : start < today ? ' cal__day--past' : '';
      html += `<div class="cal__day${cls}" data-day="${start.getTime()}">${dayName(g.startsAt)}</div>`;
    }
    html += calRow(g);
  }
  if (!marked) html += todayMark;
  if (errors.length) html += `<div class="state state--err">Une partie du calendrier n'a pas pu être chargée.<br /><code class="state__code">${errors[0]}</code></div>`;
  el.calendar.innerHTML = html;
  bindCrests(el.calendar);
  document.getElementById('btnCalEarlier')?.addEventListener('click', calendarEarlier);
  // Ouverture sur aujourd'hui (ou le prochain jour de match) ; après « Voir
  // plus tôt », on garde en haut le jour qui y était.
  const heads = [...el.calendar.querySelectorAll('.cal__day')];
  const target = keepDay
    ? heads.find((h) => h.dataset.day === keepDay)
    : heads.find((h) => Number(h.dataset.day) >= today.getTime());
  if (target) target.scrollIntoView({ block: 'start' });
  else if (!keepDay) el.calendar.lastElementChild?.scrollIntoView({ block: 'end' });
  el.calendar.querySelectorAll('.cal__row').forEach((row) => row.addEventListener('click', async () => {
    const { league, event } = row.dataset;
    if (!inTauri()) { window.open(`match.html?league=${league}&event=${encodeURIComponent(event)}`, '_blank'); return; }
    try { await window.__TAURI__.core.invoke('open_match', { league, event }); } catch { /* indisponible */ }
  }));
}

/** Aperçu : toute une ligue, 4 matchs par jour. */
function demoLeagueCalendar(leagueId) {
  const abbrs = ['MTL', 'TOR', 'BOS', 'TBL', 'OTT', 'FLA', 'NYR', 'CAR'];
  const out = [];
  for (let day = -5; day <= 10; day += 1) {
    for (let k = 0; k < 4; k += 1) {
      const d = new Date(); d.setDate(d.getDate() + day); d.setHours(19 + (k % 2), k * 15, 0, 0);
      const post = day < 0;
      const a = abbrs[(day + 20 + k * 2) % 8];
      const h = abbrs[(day + 21 + k * 2) % 8];
      const team = (abbr, win, score) => ({ id: String(abbrs.indexOf(abbr) + (abbr === 'MTL' ? 10 : 30)), abbr, name: abbr, logo: '', score: post ? score : '–', winner: post && win });
      out.push({ id: `dl-${day}-${k}`, leagueId, kind: 'match', state: post ? 'post' : 'pre', startsAt: d,
        away: team(a, k % 2 === 0, String(2 + k)), home: team(h, k % 2 === 1, String(1 + ((k + 1) % 4))) });
    }
  }
  return out;
}

/** Aperçu navigateur : un mois factice autour d'aujourd'hui. */
function demoCalendar() {
  const [live, done, next, f1] = demoEvents();
  const at = (days, h) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d; };
  const past = (g, days, hs, as, homeWin) => ({ ...g, id: `${g.id}-p${days}`, state: 'post', startsAt: at(days, 19),
    home: { ...g.home, score: hs, winner: homeWin }, away: { ...g.away, score: as, winner: !homeWin } });
  return [
    past(live, -6, '4', '1', true), past(live, -3, '2', '3', false), { ...live, startsAt: at(0, 19) },
    { ...next, id: 'demo-n2', state: 'pre', startsAt: at(2, 20) },
    { ...live, id: 'demo-l3', state: 'pre', startsAt: at(4, 19), home: { ...live.home, score: '–' }, away: { ...live.away, score: '–' } },
    { ...f1, id: 'demo-f1-cal', state: 'pre', raceState: 'pre', startsAt: at(9, 14), title: 'GP du Mexique' },
    { ...done, id: 'demo-d2', startsAt: at(-1, 19) },
  ];
}

/**
 * Notification d'exemple, pour voir le rendu sans attendre un vrai but. Elle
 * prend l'équipe choisie pour la couleur du widget, sinon les Canadiens.
 */
async function tryToast() {
  if (!inTauri()) return;
  const info = prefs.favInfo[prefs.theme];
  const mtl = NHL_TEAMS.find((t) => t.abbr === 'MTL');
  const team = info
    ? { abbr: info.abbr, name: info.name, color: info.color, alt: info.alt, logo: info.logo || teamLogo(prefs.theme) }
    : { abbr: mtl.abbr, name: 'Canadiens', color: mtl.color, alt: mtl.alt, logo: mtl.logo };
  const color = visibleTeamColor(team.color, team.alt) ?? '#4aa3ff';
  await window.__TAURI__.core.invoke('notify', {
    toast: {
      title: `But ${ofTeam(prefs.theme ? prefs.theme.split(':')[0] : 'nhl', team.name)} !`,
      body: 'Exemple de notification',
      link: '',
      color,
      team: { abbr: team.abbr, logo: team.logo, color },
    },
  });
}

/** Logo d'un favori s'il est connu (liste LNH intégrée, ou liste chargée). */
function teamLogo(key) {
  const [leagueId, id] = key.split(':');
  const list = leagueId === 'nhl' ? NHL_TEAMS : cache.get(leagueId) ?? [];
  return list.find((t) => t.id === id)?.logo ?? '';
}

/** L'état du démarrage automatique vit dans Windows, pas dans nos préférences. */
async function bindAutostart() {
  const box = document.getElementById('optAutostart');
  if (!inTauri()) { box.disabled = true; return; }
  const { invoke } = window.__TAURI__.core;
  try {
    box.checked = await invoke('get_autostart');
  } catch {
    box.disabled = true;
    return;
  }
  box.addEventListener('change', async () => {
    try {
      await invoke('set_autostart', { enabled: box.checked });
    } catch {
      box.checked = !box.checked; // Windows a refusé : on remet l'état réel
    }
  });
}

// « Tout décocher » : tout ce qui est coché dans la ligue affichée — équipes,
// ligue suivie en entier, et en F1 et à l'UFC, les pilotes et combattants.
document.getElementById('btnClear').addEventListener('click', () => {
  prefs.favInfo ??= {};
  prefs.favorites.filter((f) => f.startsWith(`${current}:`)).forEach(forgetFavorite);
  prefs.favorites = prefs.favorites.filter((f) => !f.startsWith(`${current}:`));
  prefs.leagues = prefs.leagues.filter((l) => l !== current);
  const kind = LEAGUES_BY_ID[current]?.kind;
  if (kind === 'event') prefs.favDrivers = [];
  if (kind === 'card') prefs.favFighters = [];
  if (kind === 'tennis') prefs.favTennis = (prefs.favTennis ?? []).filter((p) => p.leagueId !== current);
  if (kind === 'golf') prefs.favGolfers = (prefs.favGolfers ?? []).filter((p) => p.leagueId !== current);
  savePrefs(prefs);
  if (kind === 'event') renderFavDriver();
  if (kind === 'card') renderFavFighters();
  renderLeagues();
  renderTeams();
  renderThemeOptions();
});

/* ---------- Mises à jour ---------- */

async function showVersion() {
  if (!inTauri()) return;
  try {
    const v = await window.__TAURI__.core.invoke('app_version');
    document.getElementById('appVersion').textContent = `v${v}`;
  } catch { /* version antérieure sans cette commande */ }
}

const UPDATE_LABEL = 'Rechercher une mise à jour';
let pendingVersion = null; // version trouvée, en attente de « Installer »

function setUpdateButton(text, state = '', title = '') {
  const btn = document.getElementById('btnUpdate');
  btn.textContent = text;
  btn.title = title;
  btn.classList.remove('ghost--ok', 'ghost--busy', 'ghost--err');
  if (state) btn.classList.add(`ghost--${state}`);
}

function resetUpdateButton(delay = 0) {
  setTimeout(() => {
    pendingVersion = null;
    document.getElementById('btnUpdateLater').hidden = true;
    const btn = document.getElementById('btnUpdate');
    btn.disabled = false;
    setUpdateButton(UPDATE_LABEL);
  }, delay);
}

/** Premier clic : chercher. S'il y a une version, second clic : l'installer. */
async function onUpdateClick() {
  const btn = document.getElementById('btnUpdate');
  if (!inTauri() || btn.disabled) return;
  const { invoke } = window.__TAURI__.core;

  if (pendingVersion) {
    btn.disabled = true;
    document.getElementById('btnUpdateLater').hidden = true;
    setUpdateButton(`Installation de la v${pendingVersion}…`, 'busy', "L'app va redémarrer toute seule.");
    try {
      await invoke('install_update');
    } catch (err) {
      setUpdateButton('Installation impossible', 'err', errText(err));
      resetUpdateButton(4000);
    }
    return;
  }

  btn.disabled = true;
  setUpdateButton('Recherche…', 'busy');
  try {
    const r = await invoke('check_update');
    if (r.available) {
      // Rien n'est installé sans accord : on propose.
      pendingVersion = r.available;
      btn.disabled = false;
      setUpdateButton(`Installer la v${r.available}`, 'ok');
      document.getElementById('btnUpdateLater').hidden = false;
      return;
    }
    setUpdateButton(`À jour (v${r.current}) ✓`, 'ok');
  } catch (err) {
    setUpdateButton('Recherche impossible', 'err', errText(err));
  }
  resetUpdateButton(4000);
}

document.getElementById('btnUpdate').addEventListener('click', onUpdateClick);
// Clic sur le numéro de version : les notes de mise à jour de cette version.
document.getElementById('appVersion').addEventListener('click', async () => {
  if (!inTauri()) { window.open('notes.html', '_blank'); return; }
  try { await window.__TAURI__.core.invoke('open_notes', { since: '' }); } catch { /* ancienne version */ }
});
document.getElementById('btnUpdateLater').addEventListener('click', () => resetUpdateButton());
showVersion();

document.getElementById('btnReveal').addEventListener('click', async () => {
  if (inTauri()) await window.__TAURI__.core.invoke('reveal_widget');
});

document.getElementById('btnClose').addEventListener('click', async () => {
  if (inTauri()) await window.__TAURI__.window.getCurrentWindow().close();
  else window.location.href = 'index.html';
});

el.search.addEventListener('input', () => { query = el.search.value; renderTeams(); });
el.navPrefs.addEventListener('click', showPrefs);
// Diagnostic : sa propre entrée, qui mène à sa section et lance le test.
document.getElementById('navDiag').addEventListener('click', () => {
  showPrefs();
  document.getElementById('diagGroup').scrollIntoView({ block: 'start' });
  if (!document.getElementById('diag').innerHTML.trim()) runDiagnostic();
});
el.navCalendar.addEventListener('click', showCalendar);
el.navStandings.addEventListener('click', showStandings);
document.getElementById('standingsLeague').addEventListener('change', (e) => { standingsLeague = e.target.value; loadStandings(); });
document.getElementById('btnStandingsRefresh').addEventListener('click', () => loadStandings());
document.getElementById('standingsMode').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-mode]');
  if (!b || b.dataset.mode === standingsMode) return;
  standingsMode = b.dataset.mode;
  loadStandings();
});
document.getElementById('btnCalRefresh').addEventListener('click', () => loadCalendar(true));
document.getElementById('playerTeam').addEventListener('change', (e) => loadRoster(e.target.value));
document.getElementById('playerLeague').addEventListener('change', (e) => { playerLeague = e.target.value; fillPlayerTeams(); });
document.getElementById('playerSearch').addEventListener('input', (e) => { playerQuery = e.target.value; renderPlayers(); });
document.getElementById('playerAdd').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('playerFree');
  const name = input.value.trim().replace(/\s+/g, ' ');
  if (name.length < 3) return;
  if (!isFavPlayer({ name })) togglePlayer({ id: '', name, photo: '', teamId: '', leagueId: playerLeague });
  input.value = '';
});

initSheet({
  prefs: () => prefs,
  toggleTeam: toggleFavTeam,
  togglePlayer,
  isFavPlayer,
  openMatch: async (league, event) => {
    if (!inTauri()) { window.open(`match.html?league=${league}&event=${encodeURIComponent(event)}${IS_DEMO ? '&demo' : ''}`, '_blank'); return; }
    try { await window.__TAURI__.core.invoke('open_match', { league, event }); } catch { /* indisponible */ }
  },
  openLink: async (url) => {
    if (!url) return;
    if (!inTauri()) { window.open(url, '_blank', 'noopener'); return; }
    try { await window.__TAURI__.core.invoke('open_espn', { url }); } catch { /* refusé */ }
  },
  demo: IS_DEMO ? {
    standings: demoStandings,
    games: demoTeamGames,
    roster: demoRoster,
    news: () => [{ title: 'Le Canadien rappelle un attaquant de Laval', date: new Date(), link: 'https://www.espn.com/nhl/story/_/id/1' }],
    bio: (p) => ({ ...p, pos: 'Centre', age: 26, born: '10 juin 1999', place: 'London, ON, CAN', height: '180 cm (5 pi 11 po)', weight: '86 kg (190 lb)', hand: 'Gauche', draft: '2017, 1re ronde, 13e choix (VGK)', experience: '8e saison', team: p.team ?? { id: '10', abbr: 'MTL', name: 'Canadiens', logo: '' } }),
    overview: demoOverview,
  } : null,
});

bindOptions();
const startView = new URLSearchParams(location.search).get('view');
if (startView === 'prefs') showPrefs();
else if (startView === 'calendar') showCalendar();
else if (startView === 'standings') showStandings();
else if (startView === 'players') showPlayers();
else if (new URLSearchParams(location.search).get('league')) showLeague(new URLSearchParams(location.search).get('league'));
else selectLeague();

// Logos des équipes favorites choisies avant la 0.9 (la fiche n'avait que le
// nom et les couleurs) : complétés depuis la liste intégrée ou gardée en mémoire.
(async () => {
  if (IS_DEMO) return;
  const leagues = [...new Set(prefs.favorites.filter((k) => !prefs.favInfo?.[k]?.logo).map((k) => k.split(':')[0]))];
  for (const id of leagues) {
    try { backfillFavInfo(id, id === 'nhl' ? NHL_TEAMS : await fetchTeams(id)); } catch { /* sans logo */ }
  }
})();

/* ---------- Diagnostic ESPN ---------- */

/** Teste toutes les ligues (4 à la fois) et affiche ✅ / ❌ avec la réponse d'ESPN. */
async function runDiagnostic() {
  const box = document.getElementById('diag');
  const btn = document.getElementById('btnDiag');
  btn.disabled = true;
  const cell = (r) => (r ? `<td class="${!r.ok ? 'diag--err' : r.warn ? 'diag--warn' : 'diag--ok'}">${!r.ok ? '❌' : r.warn ? '⚠️' : '✅'} ${r.text}</td>` : '<td class="st__muted">—</td>');
  const rows = new Map(LEAGUES.map((l) => [l.id, `<tr><td>${l.label}</td><td colspan="2" class="st__muted">…</td></tr>`]));
  const draw = () => {
    box.innerHTML = `<table class="st__table diag"><thead><tr><th class="st__team">Ligue</th><th>Scores du jour</th><th>Équipes</th></tr></thead>
      <tbody>${[...rows.values()].join('')}</tbody></table>`;
  };
  draw();
  const queue = [...LEAGUES];
  const worker = async () => {
    while (queue.length) {
      const l = queue.shift();
      const r = IS_DEMO ? { scores: { ok: true, text: 'démo' }, teams: l.kind === 'team' ? { ok: true, text: 'démo' } : null } : await probeLeague(l.id);
      rows.set(l.id, `<tr><td class="st__team">${l.label}</td>${cell(r.scores)}${cell(r.teams)}</tr>`);
      draw();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  btn.disabled = false;
}
