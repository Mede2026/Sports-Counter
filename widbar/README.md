# Sports Counter pour WidBar

Tes scores **dans la barre des tâches de Windows 11**, avec
[WidBar](https://apps.microsoft.com/detail/9PKLDNM83TP9).
*Your scores **in the Windows 11 taskbar**, with WidBar.*

| | |
|---|---|
| **Barre des tâches** | Le match en direct (logos et pointage). Plusieurs matchs en direct défilent. Sinon, le prochain match. |
| **Clic** | Un panneau avec tous tes matchs. Un clic sur un match ouvre sa fenêtre Match dans Sports Counter. |
| **Réglages** | Seulement le direct, logos, vitesse du défilement. |
| **Langue** | Celle de l'app (français ou anglais). |

Le widget montre **exactement les matchs de l'app** : mêmes équipes, mêmes
ligues, même langue. L'app écrit ce qu'elle affiche dans
`%LOCALAPPDATA%\SportsCounter\widbar.json` ; le widget le relit toutes les
4 secondes. **Garde donc Sports Counter ouvert** (il peut être caché).

## Installer

1. Installe **WidBar** depuis le Microsoft Store, et **Sports Counter 1.8 ou plus récent**.
2. Active le **Mode développeur** : *Paramètres → Système → Espace développeurs*.
   (Le widget n'est pas sur le Store : Windows l'installe ainsi, sans certificat.)
3. GitHub → **Actions** → **Widget WidBar** → dernière exécution → **Artifacts** →
   télécharge **Sports-Counter-WidBar** et décompresse-le.
4. Double-clique sur **`Installer.cmd`**.
5. Ouvre WidBar et glisse **Sports Counter** sur la barre des tâches.

Pour le retirer : **`Desinstaller.cmd`**.

## Code

| Chemin | Rôle |
|---|---|
| `SportsCounterWidget/MainPlugin.cs` | aperçu, panneau et réglages (WinUI 3, `WidBar.SDK`) |
| `SportsCounterWidget/Snapshot.cs` | lecture de `widbar.json`, textes français et anglais |
| `SportsCounterWidget.Package/` | paquet MSIX (extension `com.widbar.widget`) |
| `install.ps1` | installation en mode développeur |

Côté app : `publishSnapshot()` dans `src/widget.js` et la commande Rust
`write_widbar_snapshot`. L'app accepte aussi `--match <ligue> <match>` pour
ouvrir un match.

Fait à partir du modèle [andelby/widbar-widget-template](https://github.com/andelby/widbar-widget-template) (licence MIT).
