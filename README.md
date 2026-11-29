<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Icône de Sports Counter" />

# Sports Counter

**Tes scores en direct, toujours sous les yeux.**<br />
Un petit widget flottant pour Windows et Mac qui suit seulement tes équipes,
tes pilotes et tes joueurs, et te prévient à chaque but.

[![Version](https://img.shields.io/github/v/release/Mede2026/Sports-Counter?label=version&color=4aa3ff)](https://github.com/Mede2026/Sports-Counter/releases/latest)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4?logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-11%2B-111?logo=apple&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![Langues](https://img.shields.io/badge/langues-fran%C3%A7ais%20%7C%20English-ff7a45)

**Français** · [English](README.en.md)

<img src="docs/images/hero-fr.png" alt="Le widget, la fenêtre Match, une notification et les notes de mise à jour" />

</div>

## ✨ En bref

|  |  |
|---|---|
| 🪟 **Toujours visible** | Le widget flotte au-dessus de tes fenêtres (ou se pose sur le bureau), se déplace à la souris et se colle aux bords. |
| 🔔 **Notifications** | Buts, passes, tours du chapeau, prolongations, fin de match serrée, séries, F1, UFC… avec la photo du joueur et un klaxon de but. |
| 📊 **Fenêtre Match** | Un clic sur un match : chances de victoire, 3 étoiles, alignement, stats de chaque joueur, tous les jeux, carte des tirs. |
| 🏎️ **Formule 1** | Classement en direct, écarts, pneus, carte du circuit, télémétrie, direction de course et championnat. |
| 📅 **Calendrier et classements** | Les 30 prochains jours de tes équipes, les classements, les meneurs et le tableau des séries. |
| 🖼️ **Fond d'écran d'infos** | Sur Windows, tes matchs et tes classements peuvent devenir ton fond d'écran. |
| 🍎 **Liquid Glass sur Mac** | Le verre de macOS 26 sur toutes les fenêtres ; l'app vit dans la barre des menus. |
| 🇬🇧 **Français ou anglais** | Toute l'app, dans la langue de ton choix (ou celle de ton ordi). |

<div align="center">
<img src="docs/images/gallery-fr.png" alt="Fenêtres Match : F1, ski alpin et UFC" />
</div>

## 🏆 Sports et ligues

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

## 📥 Installer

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

## ⌨️ Raccourcis

| Raccourci | Action |
|---|---|
| `Ctrl` + `Alt` + `S` | Afficher / masquer le widget |
| `Ctrl` + `Alt` + `M` | Ouvrir le match en cours (sinon le prochain) |
| Clic sur l'icône | Ouvrir les réglages |
| Clic droit sur l'icône | Afficher / masquer · Réglages · Quitter |

Les deux raccourcis se changent dans **Réglages → Raccourcis clavier**.

## ⚙️ Réglages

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

## 🛠️ Pour les développeurs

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

## 📄 Licence

**Tous droits réservés.** Tu peux télécharger l'app depuis les versions
officielles et l'utiliser pour toi. Copier, modifier, redistribuer ou
réutiliser le code, les images ou la conception est interdit sans autorisation
écrite. Le code est visible sur GitHub, mais ce n'est **pas** un logiciel
libre. Détails : [`LICENSE`](LICENSE).

<div align="center"><sub>Fait au Québec 🍁 · Données d'ESPN, OpenF1, LCF, FIS, IBU, FIVB et Wikipédia</sub></div>
