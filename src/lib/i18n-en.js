// Dictionnaire français → anglais de l'app (voir i18n.js).
// Clé : le texte français tel qu'il s'affiche ; « {} » remplace une valeur.
// Valeur : le texte anglais ; « {} » reprend les valeurs dans l'ordre,
// « {1} » la 2e, « {o} » la suivante en ordinal (« 2 » → « 2nd »).
import { EN_UI } from './i18n-en-ui.js';
import { EN_SPORT } from './i18n-en-sport.js';

export const EN = { ...EN_SPORT, ...EN_UI };
