// Où en est un match en direct, de 0 à 1 (la barre de progression du widget
// WidBar). null quand on ne peut pas le dire (sport sans horloge, données
// manquantes).
import { sportOf } from './leagues.js';

const mmss = (s) => {
  const m = /^(\d+):(\d{2})/.exec(String(s ?? ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const clamp = (x) => Math.max(0, Math.min(1, x));

// Durée d'une période en secondes : hockey 20 min, basket NBA 12 min (autres
// ligues 10), football 15 min. L'horloge d'ESPN compte le temps qui reste.
function byClock(period, left, count, len) {
  if (period > count) return 1; // prolongation : la barre est pleine
  if (!period || left == null) return null;
  return clamp(((period - 1) * len + (len - left)) / (count * len));
}

export function gameProgress(g) {
  if (g?.kind !== 'match' || g.state !== 'in') return null;
  const p = Number(g.period) || 0;
  switch (sportOf(g.leagueId)) {
    case 'hockey': return byClock(p, mmss(g.clock), 3, 1200);
    case 'basketball': return byClock(p, mmss(g.clock), 4, g.leagueId === 'nba' ? 720 : 600);
    case 'football': return byClock(p, mmss(g.clock), 4, 900);
    case 'soccer': {
      const m = /^(\d+)/.exec(String(g.clock ?? ''));
      return m ? clamp(Number(m[1]) / 90) : null;
    }
    case 'baseball': return p ? clamp(p / 9) : null;
    default: return null;
  }
}
