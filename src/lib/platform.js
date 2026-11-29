// Sur quel système tourne l'app. Le Mac n'a pas les fonctions propres à
// Windows (fond d'écran, widget sur le bureau, jeux en plein écran) et
// prend le verre Liquid Glass de macOS au lieu du fond d'écran flou.
export const isMac = typeof navigator !== 'undefined'
  && /Macintosh|Mac OS X/.test(navigator.userAgent ?? '');

/** Modes d'affichage du widget qui n'existent que sur Windows. */
export const WINDOWS_ONLY_MODES = ['desktop', 'wallpaper', 'both'];

/** Mode d'affichage valable sur ce système (Mac : « Toujours devant » à la place). */
export const widgetModeFor = (mode, mac = isMac) => (mac && WINDOWS_ONLY_MODES.includes(mode) ? 'always' : mode ?? 'always');
