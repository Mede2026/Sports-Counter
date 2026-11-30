<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Sports Counter" />

# Sports Counter

**Tes scores en direct, toujours sous les yeux.**<br />
**Your live scores, always in sight.**

[![Version](https://img.shields.io/github/v/release/Mede2026/Sports-Counter?label=version&color=4aa3ff)](https://github.com/Mede2026/Sports-Counter/releases/latest)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4?logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-11%2B-111?logo=apple&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![Langues](https://img.shields.io/badge/fran%C3%A7ais%20%7C%20English-ff7a45)

### [🇫🇷 Français](#-français) · [🇬🇧 English](#-english)

<img src="docs/images/hero-fr.png" alt="Sports Counter" />

</div>

---

## 🇫🇷 Français

Un petit widget flottant pour Windows et Mac qui suit seulement tes équipes,
tes pilotes et tes joueurs, et te prévient à chaque but.

### ✨ En bref

|  |  |
|---|---|
| 🪟 **Toujours visible** | Le widget flotte au-dessus de tes fenêtres (ou se pose sur le bureau), se déplace à la souris et se colle aux bords. |
| 🔔 **Notifications** | Buts, passes, tours du chapeau, prolongations, fin de match serrée, séries, F1, UFC… avec la photo du joueur et un klaxon de but. |
| 📊 **Fenêtre Match** | Un clic sur un match : chances de victoire, 3 étoiles, alignement, stats de chaque joueur, tous les jeux, carte des tirs. |
| 🏎️ **Formule 1** | Classement en direct, écarts, pneus, carte du circuit, télémétrie, direction de course et championnat. |
| 📅 **Calendrier et classements** | Les 30 prochains jours de tes équipes, les classements, les meneurs et le tableau des séries. |
| 🖼️ **Fond d'écran d'infos** | Sur Windows, tes matchs et tes classements peuvent devenir ton fond d'écran. |
| 🧩 **Dans la barre des tâches** | Un widget pour [WidBar](https://apps.microsoft.com/detail/9PKLDNM83TP9) met ton match en direct dans la barre des tâches de Windows 11 ([`widbar/`](widbar/README.md)). |
| 🍎 **Liquid Glass sur Mac** | Le verre de macOS 26 sur toutes les fenêtres ; l'app vit dans la barre des menus. |
| 🇬🇧 **Français ou anglais** | Toute l'app, dans la langue de ton choix (ou celle de ton ordi). |

<div align="center">
<img src="docs/images/gallery-fr.png" alt="Fenêtres Match : F1, ski alpin et UFC" />
</div>

### 🏆 Sports et ligues

| Sport | Ligues et compétitions |
|---|---|
| 🏒 Hockey | LNH · hockey olympique |
| 🏀 Basketball | NBA · WNBA · basketball olympique |
| 🏈 Football | NFL · LCF · football universitaire (NCAA) |
| ⚾ Baseball | MLB |
| ⚽ Soccer | Premier League · La Liga · Serie A · Bundesliga · Ligue 1 · Ligue des champions · Ligue Europa · MLS |
| 🌍 International | Coupe du monde (et féminine) · Euro · Copa América · Ligue des nations · Gold Cup · matchs amicaux |
| 🏎️ Course | Formule 1 |
| 🥊 Combat | UFC |
| ⛳ Golf | PGA Tour · LPGA |
| 🎾 Tennis | ATP · WTA |
| 🏐 Volleyball | VNL · championnats du monde · Mondial des clubs · NCAA |
| ⛷️ Sports d'hiver | Ski alpin · ski de fond · saut à ski · combiné nordique · snowboard · ski acrobatique · biathlon |
| 🏃 Course à pied | Marathons majeurs (Tokyo, Boston, Londres, Sydney, Berlin, Chicago, New York) |

Les données viennent d'ESPN, d'OpenF1, de la LCF, de la FIS, de l'IBU, de la FIVB
et de Wikipédia. **Aucun compte, aucune clé à créer.**

### 📥 Installer

Télécharge la dernière version dans les
**[Releases](https://github.com/Mede2026/Sports-Counter/releases/latest)**.

<table>
<tr><th>🪟 Windows</th><th>🍎 Mac</th></tr>
<tr valign="top"><td>

1. Télécharge le fichier **`…_x64-setup.exe`**
2. Lance-le, c'est tout

Windows 10 ou 11.

</td><td>

1. Télécharge le fichier **`.dmg`**
2. Ouvre-le et glisse l'app dans **Applications**
3. Premier lancement : **clic droit → Ouvrir**

macOS 11 ou plus récent (Intel et puce Apple).

</td></tr>
</table>

> [!NOTE]
> **Sur Mac**, l'app n'est pas signée par un compte développeur Apple payant :
> macOS affiche un avertissement au premier lancement. Fais **clic droit →
> Ouvrir**, ou va dans **Réglages Système → Confidentialité et sécurité →
> Ouvrir quand même**.

Ensuite, **l'app se met à jour toute seule** : elle cherche une nouvelle
version au démarrage puis toutes les 6 heures, vérifie sa signature et te
demande avant de l'installer.

### ⌨️ Raccourcis

| Raccourci | Action |
|---|---|
| `Ctrl` + `Alt` + `S` | Afficher / masquer le widget |
| `Ctrl` + `Alt` + `M` | Ouvrir le match en cours (sinon le prochain) |
| Clic sur l'icône | Ouvrir les réglages |
| Clic droit sur l'icône | Afficher / masquer · Réglages · Quitter |

Les deux raccourcis se changent dans **Réglages → Raccourcis clavier**.

### ⚙️ Réglages

<div align="center">
<img src="docs/images/settings-fr.png" width="49%" alt="Réglages" />
<img src="docs/images/calendar-fr.png" width="49%" alt="Calendrier" />
</div>

- **Langue** : automatique, français ou anglais.
- **Affichage** : toujours devant, sur le bureau, pendant un match seulement, ou jamais (notifications seulement).
- **Taille, thème, coins, mode compact, bandeau défilant**, couleur de ton équipe.
- **Notifications** : rappel avant le match, résumé du matin, pénalités, fin de match serrée, klaxon de but, heures silencieuses.
- **Favoris** : équipes, pilotes, combattants, golfeurs, joueurs de tennis et joueurs de tous les sports.
- **Diagnostic** : teste chaque ligue depuis ton ordinateur.

<details>
<summary><b>❓ Le widget a disparu ?</b></summary>

1. Appuie sur **`Ctrl + Alt + S`**.
2. Ou relance l'app : elle ne s'ouvre pas en double, elle réaffiche le widget.
3. Ou clique sur **Afficher le widget** dans les réglages.

Sur Windows, l'icône est souvent cachée derrière la petite flèche `^` à côté de
l'horloge. Pour l'épingler : *Paramètres → Personnalisation → Barre des tâches
→ Autres icônes de la barre d'état système*.
</details>

### 🛠️ Pour les développeurs

<details>
<summary><b>Compiler sans rien installer (GitHub Actions)</b></summary>

1. Onglet **Actions** → **Compiler pour Windows et Mac** → dernière exécution
2. Section **Artifacts** : `Sports-Counter-Windows` ou `Sports-Counter-Mac`

Pour publier une version : monter la version dans `package.json`,
`src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`, pousser, puis lancer le
workflow avec **Publier une version signée**. Les versions sont signées avec
une clé privée gardée seulement dans le secret GitHub
`TAURI_SIGNING_PRIVATE_KEY` ; elle ne doit **jamais** entrer dans le dépôt.
</details>

<details>
<summary><b>Compiler sur ton ordinateur</b></summary>

Il faut [Rust](https://rustup.rs), [Node.js](https://nodejs.org) et, sur
Windows, les *Visual Studio Build Tools* (C++).

```bash
npm install
npm run dev      # l'app en mode développement
npm run build    # l'installateur, dans src-tauri/target/release/bundle/
npm test         # les tests
```

Sans rien compiler, `src/index.html?demo` (et `match.html?demo`,
`settings.html?demo`) s'ouvrent dans un navigateur avec des données de démo.
`node tools/readme-images.js` refait les images de ce README.
</details>

<details>
<summary><b>Organisation du code</b></summary>

| Chemin | Rôle |
|---|---|
| `src/index.html`, `widget.js` | le widget |
| `src/match.html`, `match.js` | la fenêtre Match |
| `src/settings.html`, `settings.js` | réglages, calendrier, classements |
| `src/toast.html`, `toast.js` | les notifications |
| `src/lib/espn/` | lecture des données d'ESPN |
| `src/lib/openf1.js`, `races.js`, `cfl.js` | F1, sports d'hiver, marathons, volleyball, LCF |
| `src/lib/events.js` | ce qui mérite une notification |
| `src/lib/i18n.js`, `i18n-en-*.js` | la langue de l'app et le dictionnaire anglais |
| `src/lib/changelog.js` | les notes de mise à jour |
| `src-tauri/src/lib.rs` | fenêtres, icône, raccourcis, relais réseau, mises à jour |
| `tests/` | tests unitaires et test dans le navigateur |
</details>

### 📄 Licence

**Tous droits réservés.** Tu peux télécharger l'app depuis les versions
officielles et l'utiliser pour toi. Copier, modifier, redistribuer ou
réutiliser le code, les images ou la conception est interdit sans autorisation
écrite. Le code est visible sur GitHub, mais ce n'est **pas** un logiciel
libre. Détails : [`LICENSE`](LICENSE).

<div align="right"><a href="#sports-counter">⬆ Haut de la page</a></div>

---

## 🇬🇧 English

A small floating widget for Windows and Mac that follows only your teams,
drivers and players, and tells you about every goal.

<div align="center">
<img src="docs/images/hero-en.png" alt="Sports Counter in English" />
</div>

### ✨ At a glance

|  |  |
|---|---|
| 🪟 **Always visible** | The widget floats above your windows (or sits on the desktop), moves with the mouse and snaps to screen edges. |
| 🔔 **Notifications** | Goals, assists, hat tricks, overtime, close games, playoffs, F1, UFC… with the player's photo and a goal horn. |
| 📊 **Game window** | Click a game: win probability, three stars, lineups, every player's stats, play-by-play, shot map. |
| 🏎️ **Formula 1** | Live standings, gaps, tyres, track map, telemetry, race control and the championship. |
| 📅 **Calendar and standings** | Your teams' next 30 days, standings, league leaders and the playoff bracket. |
| 🖼️ **Info wallpaper** | On Windows, your games and standings can become your desktop wallpaper. |
| 🧩 **In the taskbar** | A [WidBar](https://apps.microsoft.com/detail/9PKLDNM83TP9) widget puts your live game in the Windows 11 taskbar ([`widbar/`](widbar/README.md)). |
| 🍎 **Liquid Glass on Mac** | macOS 26 glass on every window; the app lives in the menu bar. |
| 🇫🇷 **English or French** | The whole app, in the language you choose (or your computer's). |

<div align="center">
<img src="docs/images/gallery-en.png" alt="Game windows: F1, alpine skiing and UFC" />
</div>

### 🏆 Sports and leagues

| Sport | Leagues and competitions |
|---|---|
| 🏒 Hockey | NHL · Olympic hockey |
| 🏀 Basketball | NBA · WNBA · Olympic basketball |
| 🏈 Football | NFL · CFL · college football (NCAA) |
| ⚾ Baseball | MLB |
| ⚽ Soccer | Premier League · La Liga · Serie A · Bundesliga · Ligue 1 · Champions League · Europa League · MLS |
| 🌍 International | World Cup (men's and women's) · Euro · Copa América · Nations League · Gold Cup · friendlies |
| 🏎️ Racing | Formula 1 |
| 🥊 Fighting | UFC |
| ⛳ Golf | PGA Tour · LPGA |
| 🎾 Tennis | ATP · WTA |
| 🏐 Volleyball | VNL · World Championships · Club World Championship · NCAA |
| ⛷️ Winter sports | Alpine · cross-country · ski jumping · Nordic combined · snowboard · freestyle · biathlon |
| 🏃 Running | Major marathons (Tokyo, Boston, London, Sydney, Berlin, Chicago, New York) |

Data comes from ESPN, OpenF1, the CFL, FIS, IBU, FIVB and Wikipedia.
**No account, no API key.**

### 📥 Install

Download the latest version from the
**[Releases](https://github.com/Mede2026/Sports-Counter/releases/latest)**.

<table>
<tr><th>🪟 Windows</th><th>🍎 Mac</th></tr>
<tr valign="top"><td>

1. Download the **`…_x64-setup.exe`** file
2. Run it, that's it

Windows 10 or 11.

</td><td>

1. Download the **`.dmg`** file
2. Open it and drag the app into **Applications**
3. First launch: **right-click → Open**

macOS 11 or later (Intel and Apple silicon).

</td></tr>
</table>

> [!NOTE]
> **On Mac**, the app isn't signed with a paid Apple developer account, so
> macOS shows a warning the first time. **Right-click → Open**, or go to
> **System Settings → Privacy & Security → Open Anyway**.

After that, **the app updates itself**: it checks for a new version at startup
and every 6 hours, verifies its signature and asks you before installing.

To switch languages: **Settings → General → Language**.

### ⌨️ Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl` + `Alt` + `S` | Show / hide the widget |
| `Ctrl` + `Alt` + `M` | Open the current game (otherwise the next one) |
| Click the icon | Open settings |
| Right-click the icon | Show / hide · Settings · Quit |

Both shortcuts can be changed in **Settings → Keyboard shortcuts**.

### ⚙️ Settings

<div align="center">
<img src="docs/images/settings-en.png" width="49%" alt="Settings" />
<img src="docs/images/calendar-en.png" width="49%" alt="Calendar" />
</div>

- **Language**: automatic, French or English.
- **Display**: always on top, on the desktop, only during a game, or never (notifications only).
- **Size, theme, corners, compact mode, scrolling ticker**, your team's color.
- **Notifications**: pre-game reminder, morning recap, penalties, close-game alerts, goal horn, quiet hours.
- **Favorites**: teams, drivers, fighters, golfers, tennis players and players from every sport.
- **Diagnostics**: tests every league from your computer.

<details>
<summary><b>❓ The widget disappeared?</b></summary>

1. Press **`Ctrl + Alt + S`**.
2. Or launch the app again: it doesn't open twice, it brings the widget back.
3. Or click **Show the widget** in the settings.

On Windows, the icon is often hidden behind the small `^` arrow next to the
clock. To pin it: *Settings → Personalization → Taskbar → Other system tray
icons*.
</details>

### 🛠️ For developers

<details>
<summary><b>Build without installing anything (GitHub Actions)</b></summary>

1. **Actions** tab → **Compiler pour Windows et Mac** → latest run
2. **Artifacts** section: `Sports-Counter-Windows` or `Sports-Counter-Mac`

To publish a release: bump the version in `package.json`,
`src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, push, then run the
workflow with **Publier une version signée**. Releases are signed with a
private key kept only in the `TAURI_SIGNING_PRIVATE_KEY` GitHub secret; it must
**never** enter the repository.
</details>

<details>
<summary><b>Build on your computer</b></summary>

You need [Rust](https://rustup.rs), [Node.js](https://nodejs.org) and, on
Windows, the *Visual Studio Build Tools* (C++).

```bash
npm install
npm run dev      # the app in development mode
npm run build    # the installer, in src-tauri/target/release/bundle/
npm test         # the tests
```

Without building anything, `src/index.html?demo` (and `match.html?demo`,
`settings.html?demo`) open in a browser with demo data.
`node tools/readme-images.js` regenerates this README's images.
</details>

<details>
<summary><b>How the code is organized</b></summary>

| Path | Role |
|---|---|
| `src/index.html`, `widget.js` | the widget |
| `src/match.html`, `match.js` | the Game window |
| `src/settings.html`, `settings.js` | settings, calendar, standings |
| `src/toast.html`, `toast.js` | notifications |
| `src/lib/espn/` | reading ESPN data |
| `src/lib/openf1.js`, `races.js`, `cfl.js` | F1, winter sports, marathons, volleyball, CFL |
| `src/lib/events.js` | what deserves a notification |
| `src/lib/i18n.js`, `i18n-en-*.js` | the app's language and the English dictionary |
| `src/lib/changelog.js` | release notes |
| `src-tauri/src/lib.rs` | windows, tray icon, shortcuts, network relay, updates |
| `tests/` | unit tests and an in-browser test |

The app is written in French; in English, every displayed text goes through
the dictionary in `src/lib/i18n-en-*.js` (key = French text).
</details>

### 📄 License

**All rights reserved.** You may download the app from the official releases
and use it yourself. Copying, modifying, redistributing or reusing the code,
images or design is not allowed without written permission. The code is
visible on GitHub, but it is **not** open-source software. Details:
[`LICENSE`](LICENSE).

<div align="right"><a href="#sports-counter">⬆ Back to top</a></div>

---

<div align="center"><sub>Fait au Québec 🍁 Made in Québec · ESPN · OpenF1 · LCF/CFL · FIS · IBU · FIVB · Wikipédia</sub></div>
