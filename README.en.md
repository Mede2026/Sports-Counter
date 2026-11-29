<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Sports Counter icon" />

# Sports Counter

**Your live scores, always in sight.**<br />
A small floating widget for Windows and Mac that follows only your teams,
drivers and players, and tells you about every goal.

[![Version](https://img.shields.io/github/v/release/Mede2026/Sports-Counter?label=version&color=4aa3ff)](https://github.com/Mede2026/Sports-Counter/releases/latest)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4?logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-11%2B-111?logo=apple&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20fran%C3%A7ais-ff7a45)

[Français](README.md) · **English**

<img src="docs/images/hero-en.png" alt="The widget, the Game window, a notification and the release notes" />

</div>

## ✨ At a glance

|  |  |
|---|---|
| 🪟 **Always visible** | The widget floats above your windows (or sits on the desktop), moves with the mouse and snaps to screen edges. |
| 🔔 **Notifications** | Goals, assists, hat tricks, overtime, close games, playoffs, F1, UFC… with the player's photo and a goal horn. |
| 📊 **Game window** | Click a game: win probability, three stars, lineups, every player's stats, play-by-play, shot map. |
| 🏎️ **Formula 1** | Live standings, gaps, tyres, track map, telemetry, race control and the championship. |
| 📅 **Calendar and standings** | Your teams' next 30 days, standings, league leaders and the playoff bracket. |
| 🖼️ **Info wallpaper** | On Windows, your games and standings can become your desktop wallpaper. |
| 🍎 **Liquid Glass on Mac** | macOS 26 glass on every window; the app lives in the menu bar. |
| 🇫🇷 **English or French** | The whole app, in the language you choose (or your computer's). |

<div align="center">
<img src="docs/images/gallery-en.png" alt="Game windows: F1, alpine skiing and UFC" />
</div>

## 🏆 Sports and leagues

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

## 📥 Install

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

## ⌨️ Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl` + `Alt` + `S` | Show / hide the widget |
| `Ctrl` + `Alt` + `M` | Open the current game (otherwise the next one) |
| Click the icon | Open settings |
| Right-click the icon | Show / hide · Settings · Quit |

Both shortcuts can be changed in **Settings → Keyboard shortcuts**.

## ⚙️ Settings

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

## 🛠️ For developers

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

## 📄 License

**All rights reserved.** You may download the app from the official releases
and use it yourself. Copying, modifying, redistributing or reusing the code,
images or design is not allowed without written permission. The code is
visible on GitHub, but it is **not** open-source software. Details:
[`LICENSE`](LICENSE).

<div align="center"><sub>Made in Québec 🍁 · Data from ESPN, OpenF1, the CFL, FIS, IBU, FIVB and Wikipedia</sub></div>
