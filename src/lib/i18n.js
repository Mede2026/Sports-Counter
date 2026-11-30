// Langue de l'app : français ou anglais.
//
// L'app est écrite en français. En anglais, chaque texte affiché passe par le
// dictionnaire (lib/i18n-en.js, clé = texte français) : les pages sont
// traduites au fur et à mesure qu'elles se dessinent (MutationObserver), sans
// toucher au code qui les dessine. Les textes avec des valeurs (« dans 5 min »)
// ont des gabarits : « dans {} min » → « in {} min ».
//
// Réglage : prefs.lang = 'auto' (langue de l'ordinateur), 'fr' ou 'en'.
import { EN } from './i18n-en.js';

const PREFS_KEY = 'sports-counter.prefs.v1';

/** Langue choisie dans les réglages ('auto', 'fr' ou 'en'). */
export function langSetting() {
  try {
    const v = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}')?.lang;
    return v === 'fr' || v === 'en' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

/** 'fr' ou 'en' : « auto » suit la langue de l'ordinateur (anglais si ce n'est pas le français). */
export function resolveLang(setting = langSetting(), nav = typeof document !== 'undefined' && typeof navigator !== 'undefined' ? navigator.language : 'fr') {
  if (setting === 'fr' || setting === 'en') return setting;
  return /^fr\b/i.test(nav ?? 'fr') ? 'fr' : 'en';
}

export const LANG = resolveLang();
export const isEn = LANG === 'en';
/** Pour Intl (dates, heures, nombres) et localeCompare. */
export const LOCALE = isEn ? 'en-US' : 'fr-CA';
/** Séparateur décimal : « 2,1 » en français, « 2.1 » en anglais. */
export const DEC = isEn ? '.' : ',';

/* ---------- Dictionnaire ---------- */

// Apostrophes, espaces insécables (Intl en met dans « 19 h 00 ») : une seule forme.
const norm = (s) => String(s).replace(/[\u2019\u2018]/g, "'").replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();

const EXACT = new Map();
const PATTERNS = [];
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const [fr, en] of Object.entries(EN)) {
  const key = norm(fr);
  if (!/\{n?\}/.test(key)) { EXACT.set(key, en); continue; }
  // {n} : un nombre seulement ; {} : n'importe quoi, sans déborder sur un
  // séparateur (« · », « → ») que le gabarit n'a pas lui-même.
  const re = new RegExp(`^${key.split(/(\{n?\})/).map((p) => (p === '{}' ? '(.*?)' : p === '{n}' ? '(\\d+(?:[.,]\\d+)?)' : escRe(p))).join('')}$`, 's');
  const seps = [' · ', ' → '].filter((s) => !key.includes(s));
  PATTERNS.push([re, en, key.length, seps]);
}
// Le gabarit le plus précis (le plus long) d'abord.
PATTERNS.sort((a, b) => b[2] - a[2]);

/** « 2 » ou « 2e » → « 2nd ». */
export const enOrdinal = (v) => {
  const n = parseInt(String(v), 10);
  if (!Number.isFinite(n)) return String(v);
  const k = n % 100;
  return `${n}${k >= 11 && k <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

const fill = (en, groups) => {
  let i = 0;
  // {} : valeur suivante (traduite si elle est connue) ; {1} : la 2e ;
  // {o} : la suivante en ordinal anglais (« 2 » → « 2nd »).
  return en.replace(/\{(\d?|o)\}/g, (_, n) => {
    const g = groups[n === '' || n === 'o' ? i++ : Number(n)] ?? '';
    if (n === 'o') return enOrdinal(g);
    return lookup(g) ?? g;
  });
};

// Morceaux traduits un à un quand le texte entier est inconnu.
const SEPS = [[' · ', ' · '], [' → ', ' → '], [' — ', ' — '], [' | ', ' | '], [' : ', ': '], [', ', ', ']];

const memo = new Map();
const MEMO_MAX = 6000;

/** Traduction d'un texte (sans les espaces autour), ou null si inconnu. */
function lookup(text) {
  const key = norm(text);
  if (!key || !/[A-Za-zÀ-ÿ]/.test(key)) return null;
  if (EXACT.has(key)) return EXACT.get(key);
  if (memo.has(key)) return memo.get(key);
  let out = null;
  for (const [re, en, , seps] of PATTERNS) {
    const m = re.exec(key);
    if (!m) continue;
    const groups = m.slice(1);
    if (groups.some((g) => seps.some((s) => g.includes(s)))) continue;
    out = fill(en, groups);
    break;
  }
  // Inconnu en entier : morceau par morceau (« 2e période · 7:42 »).
  if (out == null) {
    for (const [sep, join] of SEPS) {
      if (!key.includes(sep)) continue;
      const parts = key.split(sep);
      const done = parts.map((p) => lookup(p));
      if (done.some((d) => d != null)) { out = parts.map((p, j) => done[j] ?? p).join(join); break; }
    }
  }
  // Émoji ou symbole devant (« ✅ démo », « 🏁 Slalom géant ») : le reste seul.
  if (out == null) {
    const m = /^([^\p{L}\p{N}(«“"']+)(\p{L}.*)$/u.exec(key);
    if (m) { const rest = lookup(m[2]); if (rest != null) out = m[1] + rest; }
  }
  if (memo.size > MEMO_MAX) memo.clear();
  memo.set(key, out);
  return out;
}

/**
 * Texte dans la langue de l'app. En français : tel quel. En anglais : la
 * traduction du dictionnaire (ligne par ligne), sinon le texte tel quel.
 * Les espaces autour sont gardés.
 */
export function tr(text) {
  if (!isEn || text == null) return text;
  const s = String(text);
  if (s.includes('\n')) return s.split('\n').map(tr).join('\n');
  const lead = s.match(/^\s*/)[0];
  const trail = s.slice(lead.length).match(/\s*$/)[0];
  const hit = lookup(s);
  return hit == null ? s : lead + hit + trail;
}

/** Choix direct entre deux textes, pour ce qui n'est pas dans le dictionnaire. */
export const fr_en = (fr, en) => (isEn ? en : fr);

/* ---------- Pages ---------- */

const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);

function translateText(node) {
  const v = node.nodeValue;
  if (!v || !/[A-Za-zÀ-ÿ]/.test(v)) return;
  const t = tr(v);
  if (t !== v) node.nodeValue = t;
}

function translateAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); }
  }
}

/** Traduit un morceau de page (et tout ce qu'il contient). */
export function translateTree(root) {
  if (!isEn || !root) return;
  if (root.nodeType === 3) { translateText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) {
    if (SKIP.has(root.nodeName) || root.closest?.('[data-no-tr]')) return;
    translateAttrs(root);
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && (SKIP.has(n.nodeName) || n.hasAttribute('data-no-tr')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === 3) translateText(n); else translateAttrs(n);
  }
}

function start() {
  document.documentElement.lang = LANG;
  if (!isEn) return;
  document.title = tr(document.title);
  translateTree(document.body ?? document.documentElement);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') translateText(m.target);
      else if (m.type === 'attributes') translateAttrs(m.target);
      else m.addedNodes.forEach(translateTree);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  // Langue changée dans les réglages : chaque fenêtre se redessine dans la nouvelle.
  window.addEventListener('storage', (e) => {
    if (e.key === PREFS_KEY && resolveLang() !== LANG) location.reload();
  });
  // Le menu de l'icône (zone de notification) suit la langue.
  try { window.__TAURI__?.core?.invoke('set_language', { lang: LANG }).catch(() => {}); } catch { /* hors de l'app */ }
}
