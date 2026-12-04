// Notes de mise à jour : quelques points d'une phrase par version.
// À compléter à chaque nouvelle version (la plus récente en haut).
export const CHANGELOG = {
  '1.10.0': [
    '🧩 Widget WidBar : score plus gros, « BUT !! » qui clignote 5 secondes (le logo ne clignote plus à chaque dessin), « Début du match… » quand l’heure est passée, barre de progression, dernier but sur la carte, match épinglable 📌, « 🏆 MTL gagne » / « ❌ MTL perd » à la fin d’un match, et l’onglet À venir montre aussi les matchs de ce soir.',
    '🐛 Un même but n’est plus annoncé deux fois (ESPN renvoyait parfois un instant l’ancien score).',
  ],
  '1.9.0': [
    '🧩 Widget WidBar, version 2 : un panneau refait (onglets Aujourd’hui, À venir, Mes équipes ; cartes aux couleurs des deux équipes avec grands logos et score), le compte à rebours avant un match, ton pilote de F1 et son écart dans la barre, une équipe ou une ligue différente par copie du widget, et des tuiles pour le Tableau des widgets de WidBar.',
  ],
  '1.8.1': [
    '🚨 Widget WidBar : quand ton équipe ou une autre marque, la barre des tâches passe 5 secondes en « BUT !! » aux couleurs de l’équipe, avec le buteur et le nouveau score (les passes sont dans le panneau). La largeur de l’aperçu suit le contenu : les logos ne sont plus coupés.',
  ],
  '1.8.0': [
    '🧩 Widget WidBar : ton match en direct dans la barre des tâches de Windows 11, avec un panneau de tous tes matchs au clic (il ouvre la fenêtre Match). L’app lui donne ses scores ; installation dans le dossier widbar/ du projet.',
    '🐛 En anglais, une heure comme « 7:25 PM » ne devient plus « 7:25 ER ».',
  ],
  '1.7.0': [
    '🇬🇧 L’app existe maintenant en anglais ! Réglages → Général → Langue : Automatique (la langue de l’ordinateur), Français ou English. Tout suit : le widget, les notifications, la fenêtre Match, le calendrier et le menu de l’icône.',
  ],
  '1.6.0': [
    '🍎 Version Mac : l’app existe maintenant pour Mac (Intel et puce Apple), avec le verre Liquid Glass de macOS 26 sur toutes ses fenêtres (verre flou sur les versions d’avant). Sur Mac, elle vit dans la barre des menus ; le mode fond d’écran et « Cacher en plein écran » restent propres à Windows.',
    '⚡ Plus léger en arrière-plan : moins de relevés quand le widget est caché, le fond d’écran redessiné moins souvent, et la mémoire écrite sur le disque une seule fois par seconde au plus.',
  ],
  '1.5.0': [
    '🏈 LCF réparée : ESPN ne suit plus la LCF (son tableau était figé sur la Coupe Grey 2022). L’app lit maintenant le tableau des scores officiel de la ligue : tous les matchs de 2026, les séries (finales de division, 113e Coupe Grey), le pointage en direct avec le quart et le temps, et le classement par division. Tes équipes cochées restent cochées.',
  ],
  '1.4.4': [
    '🏎️ F1 : en essais 1, les jeunes pilotes (souvent de F2) qui remplacent un titulaire sont marqués « réserviste », dans le widget et la fenêtre Match. Le règlement oblige chaque écurie à leur prêter sa voiture quelques fois par saison.',
  ],
  '1.4.3': [
    '🪟 Transparence refaite : le « verre » de Windows restait noir sur Windows 11 et faisait apparaître ses boutons (réduire, agrandir, fermer). L’app dessine maintenant elle-même ton fond d’écran, flou, derrière ses fenêtres, à leur place exacte sur l’écran : un vrai effet de vitre, et plus aucun bouton de Windows.',
  ],
  '1.4.2': [
    '🪟 Transparence « Verre » (nouvelle, par défaut) : beaucoup plus translucide, comme l’Explorateur de fichiers en verre. Ton fond d’écran se voit nettement en flou derrière toutes les fenêtres de l’app. L’acrylique et le mica sont aussi plus transparents.',
  ],
  '1.4.1': [
    '🪟 Fenêtres translucides : les boutons gris de Windows (réduire, agrandir, fermer) n’apparaissent plus en haut du widget et des fenêtres.',
  ],
  '1.4.0': [
    '🪟 Fenêtres translucides : l’effet de verre de Windows (acrylique) sur le widget, les réglages, la fenêtre Match, les notes et les notifications. Le bureau se devine en flou derrière. Réglages → Transparence : Acrylique, Mica (Windows 11) ou Aucune.',
  ],
  '1.3.0': [
    '🏐 Volleyball international : Ligue des nations (VNL) et championnats du monde, hommes et femmes, et le Mondial des clubs. Le pointage en sets dans le widget, une notification à chaque set, et les points de chaque set en cliquant. (Données de la FIVB, ESPN n’a pas ces tournois.)',
  ],
  '1.2.1': [
    '🏎️ F1 : pendant la course, le tour en cours et le total (« Tour 54 / 56 ») au lieu de « En cours ». Au sprint : le tour en cours.',
  ],
  '1.2.0': [
    '⛷️ Sports d’hiver : ski alpin, ski de fond, saut à ski, combiné nordique, snowboard et ski acrobatique. Coupe du monde, championnats du monde et Jeux olympiques, avec le podium dans le widget et le classement complet en cliquant. (Données du site de la FIS, ESPN n’a pas ces sports.)',
    '🎯 Biathlon : toutes les courses de la Coupe du monde, avec le classement en direct pendant la course.',
    '🏃 Marathons majeurs : Tokyo, Boston, Londres, Sydney, Berlin, Chicago et New York, avec les gagnants et leur temps.',
    '🏅 Jeux olympiques : hockey et basketball olympiques, hommes et femmes (pendant les Jeux).',
    '🔔 Une notification au départ de chaque course suivie, puis au gagnant.',
  ],
  '1.1.4': [
    '🖱️ Fond d’écran : fermer une app avec son X (ou cliquer dans une fenêtre) n’ouvre plus la fenêtre Match quand un match du fond d’écran est juste derrière. Seul un clic directement sur le bureau compte.',
  ],
  '1.1.3': [
    '🖼️ Fond d’écran : le pointage d’un match en cours s’affiche (il restait parfois « – – – »).',
    '🔍 Fond d’écran : les matchs en grand sont beaucoup plus gros, placés dans la grille qui prend le plus de place.',
    '🔴 Fond d’écran : pendant un match, seuls les matchs en cours sont montrés ; les prochains reviennent quand c’est fini.',
    '⚡ Pendant un match : le widget se rafraîchit toutes les 10 s (au lieu de 25 s), et le fond d’écran toutes les 15 s (au lieu d’une minute).',
  ],
  '1.1.2': [
    '🖼️ Fond d’écran : tous tes matchs du jour en grand (en direct d’abord), pas seulement un. Réglage « Matchs en grand » : 1, 2, 3, 4 ou 6.',
    '↔️ Plus de défilement de gauche à droite dans les fenêtres : les barres d’outils passent à la ligne quand la fenêtre est étroite.',
    '🧊 Fini l’app figée : une connexion bloquée (souvent après une mise en veille) arrêtait tous les relevés, et le fond d’écran restait sur une vieille date. Chaque requête abandonne maintenant après 15 s, un relevé bloqué est relancé, et tout est relu au réveil de l’ordinateur.',
    '🖼️ Fond d’écran : Windows ne garde plus une vieille image après le redémarrage de l’app.',
    '⚾ Séries éliminatoires : un adversaire pas encore connu s’affiche « À déterminer » ou « Phillies ou Brewers », avec un « ? » dans le logo (le texte débordait).',
  ],
  '1.1.1': [
    '🩺 Diagnostic : une ligue complète dont ESPN n’a pas tous les logos (petites universités au volleyball) affiche ⚠️ au lieu de ❌. Ces équipes gardent leur pastille de couleur avec leur sigle.',
  ],
  '1.1.0': [
    '🏐 Volleyball : le volleyball universitaire américain (NCAA féminin et masculin), avec les points du set en cours, une notification à chaque set gagné, le pointage par set et le classement. (ESPN n’a pas de ligue professionnelle de volleyball.)',
    '⚽ Ligue Europa : les 36 équipes (deux clubs étaient écartés à tort).',
    '🏈 Football universitaire : seulement les ~130 équipes de 1re division, au lieu de plus de 700.',
    '👤 Fiche joueur : bonne date de naissance (ESPN l’écrit jour/mois), taille et poids enfin affichés.',
  ],
  '1.0.0': [
    '🎉 Version 1.0 de Sports Counter !',
    '📢 Klaxon de but : quand ton équipe ou un de tes joueurs marque, un son (klaxon au hockey et au football, sifflet au soccer, sirène au basket, orgue au baseball). Son et volume dans Réglages → Notifications, avec un bouton « Essayer ».',
    '🌙 Heures silencieuses : aucune notification pendant les heures choisies (par exemple la nuit), puis un seul résumé de ce que tu as manqué.',
    '📺 Où regarder : les chaînes (RDS, TVA Sports, Sportsnet, TSN…) dans le widget avant le match et dans la fenêtre Match.',
    '🤝 Fenêtre Match : le face-à-face de la saison (« MTL mène la série 2-1 ») avec chaque rencontre.',
    '📰 Fenêtre Match : les nouvelles d’ESPN sur le match, sinon sur ton équipe. Un clic ouvre l’article.',
    '🏒 Trios corrigés : ESPN donnait parfois un alignement vieux de 20 ans (Koivu, Kovalev, Markov…). Les trios viennent maintenant du temps de glace du match (ou du dernier match), et la grille d’ESPN n’est gardée que si elle correspond à l’équipe actuelle.',
    '🏁 F1 dans le widget : une ligne au-dessus du podium dit ce qu’il montre (« Résultat de la course · sam. 26 », « Qualifs : grille de départ »…). Entre les qualifs et la course, la grille de départ reste affichée.',
    '📅 Calendrier : choisis « Toute la LNH » (ou n’importe quelle ligue) pour voir tous ses matchs, pas seulement ceux de tes équipes. Tes équipes restent surlignées.',
    '👤 Classements : clique sur un joueur pour sa fiche (âge, taille en cm et en pieds, poids en kg et en livres, repêchage, stats de la saison, derniers matchs) et l’ajouter à tes favoris.',
    '🏒 Clique sur une équipe (classement ou liste des équipes) pour sa fiche : derniers et prochains matchs, nouvelles, alignement. Dans la liste, c’est maintenant le crochet ✓ qui suit l’équipe.',
    '📜 Bandeau défilant : les scores défilent sur une mince bande en haut ou en bas de l’écran (Réglages → Widget).',
    '🏀 WNBA : les équipes nationales des matchs préparatoires (Japon, Nigeria…) ne se mêlent plus à la liste des équipes.',
    '🐛 Chasse aux bugs : le Calendrier ne reste plus bloqué sur « Chargement » quand on change vite de ligue ; notifications F1 mieux écrites (« Qualifications terminées », « Pole position pour… ») ; la fiche d’équipe s’affiche même quand ESPN ne donne pas le classement ; logos de secours réparés dans les fiches ; bandeau lisible en cas d’erreur ; liens d’articles espn.ca acceptés.',
    '✅ Avant chaque publication, GitHub vérifie que l’app lit toujours bien les vraies données d’ESPN et d’OpenF1.',
  ],
  '0.9.9': [
    '🖼️ Nouvelle icône du tray, nette à toutes les échelles d’écran (100 % à 300 %).',
    '⚡ Plus léger : la fenêtre Match ne relit plus rien quand elle est réduite, les logos se décodent en arrière-plan, et le widget oublie les vieux matchs.',
    '🩹 Fenêtre Match : les blessés de chaque équipe ; au hockey, la carte des tirs sur la patinoire.',
    '📋 Réglages : la fiche de tes joueurs favoris (stats de la saison et 5 derniers matchs).',
    '🏁 F1 (OpenF1) : carte du circuit, arrêts aux stands, direction de course (et notification si ton pilote est pénalisé), radio des équipes, météo, meilleurs tours, télémétrie de ton pilote.',
    '⭕ Widget : des coins arrondis nets (plus de petit carré aux coins).',
    '⏱️ Alerte « fin de match serrée » quand un match de tes équipes se joue à 1 but (ou quelques points) dans les dernières minutes.',
    '🔥 Séries de victoires (🔥) et de défaites (❄️) à côté de tes équipes, et dans la notification de fin de match.',
    '📈 Fenêtre Match : la courbe des chances de victoire pendant tout le match.',
    '🏎️ F1 : Q1, Q2, Q3 en qualifications (temps, éliminés, zone d’élimination, notification si ton pilote passe ou tombe), l’écart avec le pilote devant, et les pneus (OpenF1).',
    '⚡ Démarrage plus rapide et moins de requêtes à ESPN (réponses partagées entre les fenêtres).',
    '🧹 La mémoire de l’app se nettoie seule ; bouton « Vider » dans Diagnostic.',
    '🖼️ Fond d’écran : la fiche ne passe plus sous les pastilles de forme.',
  ],
  '0.9.8': [
    '📐 Forme du widget : tire le coin en bas à droite pour choisir sa taille ; coins arrondis, très arrondis, légers ou carrés (Réglages → Widget). Le bouton ⤡ du widget remet la forme de base.',
    '🏈 LCF : les logos viennent maintenant de Wikipédia (Hamilton et Ottawa compris).',
    '🥅 Tirs de barrage au hockey en direct : chaque tir ✅ ou ❌ dans le widget, une notification par tir, et la liste des tireurs dans la fenêtre Match.',
    '📊 La fiche des équipes (victoires-défaites) est maintenant dans la fenêtre Match, quand tu cliques sur un match. Pour la remettre dans le widget : Réglages → Widget → Fiche des équipes dans le widget.',
  ],
  '0.9.7': [
    '⚾ Baseball : le lanceur au monticule et ses stats du match (manches, retraits au bâton, lancers) dans le widget, avec le compte et les buts occupés.',
    '⚾ Fenêtre Match : « Au monticule » (lanceur et frappeur), les partants annoncés avant le match, et les stats de chaque lanceur dans l’Alignement.',
    '📊 Fiche des équipes (victoires-défaites) aussi en mode compact, sous chaque logo.',
    '🏈 LCF : les joueurs apparaissent (nouvelle adresse d’ESPN).',
    '⏱️ Compte à rebours écrit « dans 4 h 19 » : on ne le confond plus avec une heure.',
  ],
  '0.9.6': [
    '🖼️ Fond d’écran : « Remettre mon fond d’écran » (Réglages → Fond d’écran) remet vraiment le tien. L’app en garde maintenant une copie.',
    '🖼️ Si tu choisis un autre fond d’écran dans Windows, l’app ne l’écrase plus : le mode s’arrête et le widget revient.',
    '🖼️ Quitter l’app remet ton fond d’écran (tes infos seraient devenues périmées).',
    '🏈 LCF : les derniers logos manquants (équipes renommées, comme Eskimos → Elks).',
  ],
  '0.9.5': [
    '🖼️ Nouveau mode Fond d’écran : tes matchs, résultats, la forme et le classement de tes équipes deviennent ton fond d’écran. Clique sur un match pour l’ouvrir.',
    '🎨 Fond d’écran personnalisable : couleur, photo, côté du panneau, sections affichées (Réglages → Fond d’écran).',
    '🪟 Mode « Widget + fond d’écran » : le widget se cache quand tu vas sur le bureau.',
    '🌈 Couleur « Équipe qui joue » : la couleur de ton équipe en match ; deux équipes : elles alternent toutes les 5 min, en fondu.',
    '⛔ Notifications de pénalités au hockey : qui, pour quoi, combien de minutes, avantage numérique.',
    '🧭 Calendrier, Classements, Réglages et Diagnostic en haut de la colonne.',
    '🏈 Logos LCF : nouvelle méthode, et le Diagnostic dit pourquoi s’il en manque. Photos de secours pour les joueurs sans portrait ESPN.',
    '🎾 Icônes ATP, WTA, golf et UFC partout dans le widget ; barres de statistiques de couleurs différentes ; nouvelle icône de l’app.',
  ],
  '0.9.4': [
    '🏈 LCF : les vrais logos des équipes (pris chez TheSportsDB quand ESPN n’en a pas), partout dans l’app.',
    '📊 Classement en pré-saison : les matchs préparatoires ne comptent plus. Tout le monde part de zéro.',
    '🎯 Plus de faux « 0 » : les statistiques qu’ESPN ne donne pas pour un match (tirs, possession…) sont masquées.',
    '🧩 Listes d’équipes : si une source d’ESPN en oublie, les autres complètent la liste.',
    '🩺 Diagnostic : le nombre d’équipes trouvées sur le nombre attendu, et celles sans logo.',
  ],
  '0.9.3': [
    '⬇️ Nouveau bouton dans le widget (à gauche de ↻) : cherche une mise à jour en un clic.',
    '⛳ Golfeurs favoris : choisis-les dans Réglages → PGA/LPGA. Leur rang dans le widget ⭐, et une notification quand ils prennent la tête, entrent dans le top 10 ou terminent.',
    '🎾 Tennis : une notification à chaque manche gagnée ou perdue par tes joueurs.',
    '🔔 Widget « Sur le bureau » : les notifications passent quand même devant toutes les fenêtres.',
    '🖥️ Cliquer sur le bureau de Windows n’est plus pris pour un jeu en plein écran (les notifications ne sont plus bloquées).',
  ],
  '0.9.2': [
    '🏈 LCF, Coupe du monde, NCAA… : les équipes se chargent par une autre adresse d’ESPN, celle qui n’est pas bloquée.',
    '🩺 Nouveau : Réglages → Diagnostic teste chaque ligue depuis ton ordi. Envoie une capture si une ligue ne marche pas.',
    '🛡️ Fenêtre Match : une partie illisible n’empêche plus d’afficher le reste, et l’erreur exacte s’affiche.',
    '🎾 Icônes pour l’ATP, la WTA, le golf et les compétitions internationales ; drapeaux corrigés.',
    '⛳ Les tournois de golf affichent leur jour (plus de « 0 h 00 ») ; la Coupe des Présidents montre le pointage des équipes.',
  ],
  '0.9.1': [
    '⭐ Joueurs favoris dans tous les sports : Réglages → Joueurs favoris, choisis la ligue puis cherche dans toute la ligue.',
    '🏈 Notification quand ton joueur marque un touché, ⚾ frappe un circuit ou fait marquer.',
    '📋 À la fin du match, la fiche de tes joueurs : « 32 points, 8 rebonds », « 1 but, 2 passes », « 2 en 4, 1 circuit »…',
  ],
  '0.9.0': [
    '🌍 Compétitions internationales : Coupe du monde, Euro, Copa América, Gold Cup… Suis ton pays ou toute la compétition.',
    '⛳ Golf (PGA, LPGA) : le tableau des meneurs en direct, et une notification quand le meneur change.',
    '🎾 Tennis (ATP, WTA) : choisis tes joueurs ; leurs matchs, manche par manche, et le résultat en notification.',
    '🏈 Nouvelles ligues : LCF et football universitaire (NCAA).',
    '🏎️ F1 : le classement de chaque séance (essais, qualifs, sprint, course) et le championnat, dans la fenêtre Match.',
    '🏒 Alignement : les trios et paires de défense au hockey, l’ordre des frappeurs et les lanceurs au baseball.',
    '🔎 Recherche parmi tous les joueurs de la LNH ; tes joueurs favoris te préviennent même si leur équipe n’est pas suivie.',
    '🎨 La couleur de ton équipe est bien plus présente, dans le widget et dans toutes les fenêtres.',
    '🐛 Chances de victoire toujours à 100 % au total ; logo de ton équipe dans les notifications ; « But pour CF Montréal ».',
  ],
  '0.8.3': [
    '✅ « Tout décocher » décoche aussi tes pilotes (F1) et tes combattants (UFC).',
  ],
  '0.8.2': [
    '📅 Le calendrier s’ouvre toujours sur aujourd’hui ; remonte pour voir les résultats des 14 derniers jours.',
    '⬆️ Le bouton « Voir 14 jours plus tôt » charge des résultats plus anciens, sans perdre ta place.',
  ],
  '0.8.1': [
    '📍 Le widget reste collé à ses bords (par exemple en bas à gauche, sur la barre des tâches) : il ne remonte plus après une mise à jour.',
    '🏆 Classement des joueurs : la saison régulière en cours (ou la dernière), plus les records de tous les temps.',
    '🇫🇷 Catégories bien traduites (« Buts », « Matchs joués »…) et une seule sélectionnée à la fois.',
    '👤 Photos retrouvées pour bien plus de joueurs ; sinon, leurs initiales au lieu d’un cercle vide.',
    '🏎️ F1 dans Classements : boutons Pilotes et Constructeurs.',
    '✨ Icône nette à toutes les tailles (zone de notification, barre des tâches, menu Démarrer).',
  ],
  '0.8.0': [
    '🎩 Notification quand un joueur réussit un tour du chapeau (3 buts dans le match).',
    '🥅 Filet désert : tu sais quand une équipe retire son gardien en fin de match.',
    '⏱️ Prolongation, tirs de barrage, tirs au but et manches supplémentaires sont annoncés.',
    '🏆 Séries : match 7, série gagnée, élimination de ton équipe et championnat.',
    '🏎️ F1 : drapeau rouge, voiture de sécurité et arrêts aux puits de tes pilotes.',
    '☀️ Le matin, un résumé des résultats d’hier de tes équipes (désactivable dans Réglages).',
  ],
  '0.7.2': [
    '🏒 Au hockey, le statut ne s’affiche plus en anglais (« 20:00 - 3rd ») : il devient « Début de la 3e période ».',
    '⏱️ L’horloge ne s’affiche plus deux fois de suite, au hockey comme au basket et au football.',
  ],
  '0.7.1': [
    '🅰️ Notification quand un de tes joueurs favoris fait une passe sur un but.',
    '⬆️ En course, notification quand un de tes pilotes favoris dépasse quelqu’un.',
    '📄 L’app a maintenant une licence : tu peux la télécharger et l’utiliser, mais pas copier son code.',
  ],
  '0.7.0': [
    '📊 Fenêtre Match → onglet Joueurs : les stats de chaque joueur (buts, passes, tirs, temps de jeu, arrêts…).',
    '📜 Onglet Jeux : tous les jeux du match, les plus récents en haut, traduits en français.',
    '🏆 Classements → Séries : le tableau des séries éliminatoires (LNH, NBA, WNBA, MLB, NFL).',
    '⭐ Ton équipe et tes joueurs favoris sont mis en évidence partout.',
  ],
  '0.6.4': [
    '🇫🇷 La traduction passe par un nouveau service de Google, plus fiable : l’ancien reste en secours.',
    '🔤 Les textes anglais qui restaient (statuts rares, résultats UFC, catégories, séances F1…) sont maintenant traduits aussi.',
    '🏎️ En F1, « Lap 23 of 57 » devient « Tour 23 / 57 ».',
  ],
  '0.6.3': [
    '🥊 Tu peux choisir tes combattants favoris à l’UFC, avec leur photo, comme tes pilotes en F1.',
    '⭐ Leur combat est mis en évidence dans le widget, la fenêtre Match et le calendrier.',
    '🔔 Un rappel avant leur combat, puis une notification quand il commence et quand ils gagnent ou perdent.',
    '🐛 Deux personnes avec le même nom de famille ne sont plus confondues.',
  ],
  '0.6.2': [
    '🌙 Les barres de défilement sont maintenant sombres et fines, au lieu de blanches.',
  ],
  '0.6.1': [
    '👤 Le classement des joueurs est arrivé : Classements → Joueurs, avec les 10 meilleurs de chaque catégorie.',
    '🏒 Au hockey : points, buts, passes, +/- et gardiens (victoires, % d’arrêts, moyenne, blanchissages).',
    '⭐ Les joueurs de tes équipes et tes joueurs favoris sont mis en évidence.',
  ],
  '0.6.0': [
    '🏆 Un nouvel onglet Classements montre la LNH, les autres ligues et le championnat de F1 (pilotes et constructeurs).',
    '⭐ La fenêtre Match affiche les 3 étoiles et les meneurs du match avec leur photo.',
    '📊 Une barre montre les chances de victoire de chaque équipe, avant et pendant le match.',
    '🎬 Les faits saillants vidéo s’ouvrent d’un clic depuis la fenêtre Match.',
    '⚡ Au démarrage, le widget affiche tout de suite les derniers scores connus.',
    '💾 L’app garde calendriers, classements et résultats en mémoire : elle démarre plus vite et utilise moins Internet.',
  ],
  '0.5.1': [
    '🇫🇷 Les descriptions des jeux d’ESPN sont traduites en français avec Google Traduction, sans compte.',
    '⚾ Les statuts sont en français dans tous les sports : « Haut de la 4e », « 3e quart », « Mi-temps »…',
    '🏎️ En mode compact, la F1 indique la séance (Essais 1, Qualifications, Course) au-dessus de l’heure.',
    '🧹 Les jeux en double d’ESPN ne s’affichent plus qu’une fois dans la fenêtre Match.',
  ],
  '0.5.0': [
    '⚽ La Liga, la Serie A, la Bundesliga, la Ligue 1 et la Ligue Europa sont maintenant disponibles.',
    '🥊 Tu peux suivre les galas de l’UFC : combat principal avec photos, combat en cours et vainqueur.',
    '🏎️ Tu peux choisir plusieurs pilotes favoris en F1.',
    '📅 Quand une équipe a plusieurs matchs à venir, le widget montre seulement le prochain.',
    '🎨 Le dégradé aux couleurs de ton équipe est plus visible en haut du widget.',
    '🗂️ Les ligues sont rangées par sport dans les réglages.',
  ],
  '0.4.4': [
    '◀️ Dans cet écran, les flèches permettent de revoir les notes des versions précédentes.',
    '🔋 En mode « Jamais (notifications) », le widget ne dessine plus rien pour rien : l’app travaille moins.',
    '🧹 Le code de l’app a été rangé pour que les prochaines nouveautés arrivent plus vite et avec moins de bugs.',
  ],
  '0.4.3': [
    '📝 Après chaque mise à jour, cet écran résume les nouveautés en quelques points.',
    '🔎 Tu peux le rouvrir quand tu veux en cliquant sur le numéro de version dans les réglages.',
  ],
  '0.4.2': [
    "📅 Le calendrier commence maintenant aujourd'hui au lieu du début du mois.",
    '📡 Sans Internet, le widget te demande de vérifier ta connexion et garde les derniers scores.',
  ],
  '0.4.1': [
    '⌨️ Tu peux choisir tes propres raccourcis clavier dans les réglages.',
    '🏎️ La liste des pilotes ne montre plus que les titulaires de la dernière course.',
    "🎨 La couleur de ton équipe est plus discrète : un fin liseré en haut au lieu d'un cadre.",
  ],
  '0.4.0': [
    '🏁 Le mode Grand Prix affiche le top 5 et les écarts pendant les courses.',
    '📅 Un nouvel onglet Calendrier montre les matchs de tes équipes et les Grands Prix.',
    '✅ Les 5 derniers résultats de tes équipes s’affichent à côté de leur nom.',
    '🚨 Tes joueurs favoris au hockey ont une notification spéciale quand ils marquent.',
    '☀️ Un thème clair est disponible pour le widget et les notifications.',
    '⌨️ Ctrl + Alt + M ouvre la fenêtre du match en cours.',
  ],
};

// Les mêmes notes en anglais (app en anglais), depuis la 1.0. Les plus
// anciennes restent en français.
export const CHANGELOG_EN = {
  '1.10.0': [
    '🧩 WidBar widget: a bigger score, a “GOAL!!” that flashes for 5 seconds (the logo no longer flickers on every redraw), “Starting…” once the start time has passed, a progress bar, the last goal on the card, pinnable games 📌, “🏆 MTL wins” / “❌ MTL loses” at the end of a game, and the Upcoming tab now includes tonight’s games.',
    '🐛 The same goal is no longer announced twice (ESPN sometimes briefly sent back the old score).',
  ],
  '1.9.0': [
    '🧩 WidBar widget, version 2: a redesigned panel (Today, Upcoming and My teams tabs; cards in both teams’ colors with big logos and score), a countdown before games, your F1 driver and gap in the taskbar, a different team or league for each copy of the widget, and tiles for WidBar’s widget board.',
  ],
  '1.8.1': [
    '🚨 WidBar widget: when a goal is scored, the taskbar flashes “GOAL!!” for 5 seconds in the team’s colors, with the scorer and the new score (assists are in the panel). The preview’s width follows its content: logos are no longer cut off.',
  ],
  '1.8.0': [
    '🧩 WidBar widget: your live game in the Windows 11 taskbar, with a panel of all your games on click (it opens the Game window). The app feeds it the scores; setup is in the project’s widbar/ folder.',
    '🐛 In English, a time like “7:25 PM” no longer turns into “7:25 ER”.',
  ],
  '1.7.0': [
    '🇬🇧 The app now speaks English! Settings → General → Language: Automatic (your computer’s language), Français or English. Everything follows: the widget, notifications, the Game window, the calendar and the tray menu.',
  ],
  '1.6.0': [
    '🍎 Mac version: the app now runs on Mac (Intel and Apple silicon), with macOS 26 Liquid Glass on every window (frosted glass on older versions). On Mac it lives in the menu bar; wallpaper mode and “Hide in full screen” stay Windows-only.',
    '⚡ Lighter in the background: fewer checks while the widget is hidden, the wallpaper redrawn less often, and storage written to disk at most once per second.',
  ],
  '1.5.0': [
    '🏈 CFL fixed: ESPN no longer covers the CFL (its scoreboard was stuck on the 2022 Grey Cup). The app now reads the league’s official scoreboard: every 2026 game, the playoffs (division finals, 113th Grey Cup), the live score with quarter and clock, and the standings by division. Your checked teams stay checked.',
  ],
  '1.4.4': [
    '🏎️ F1: in practice 1, young drivers (often from F2) standing in for a race driver are marked “reserve”, in the widget and the Game window. The rules make every team lend them a car a few times a season.',
  ],
  '1.4.3': [
    '🪟 Transparency redone: Windows “glass” stayed black on Windows 11 and showed its buttons (minimize, maximize, close). The app now draws your wallpaper itself, blurred, behind its windows, exactly where they sit on screen: a real glass effect, and no more Windows buttons.',
  ],
  '1.4.2': [
    '🪟 “Glass” transparency (new, default): much more translucent, like the glass File Explorer. Your wallpaper shows clearly, blurred, behind every window of the app. Acrylic and mica are more transparent too.',
  ],
  '1.4.1': [
    '🪟 Translucent windows: the gray Windows buttons (minimize, maximize, close) no longer appear at the top of the widget and windows.',
  ],
  '1.4.0': [
    '🪟 Translucent windows: the Windows glass effect (acrylic) on the widget, settings, Game window, release notes and notifications. The desktop shows through, blurred. Settings → Transparency: Acrylic, Mica (Windows 11) or None.',
  ],
  '1.3.0': [
    '🏐 International volleyball: Nations League (VNL) and World Championships, men and women, plus the Club World Championship. The set score in the widget, a notification for every set, and each set’s points when you click. (FIVB data, ESPN doesn’t have these tournaments.)',
  ],
  '1.2.1': [
    '🏎️ F1: during the race, the current lap and the total (“Lap 54 / 56”) instead of “In progress”. In the sprint: the current lap.',
  ],
  '1.2.0': [
    '⛷️ Winter sports: alpine skiing, cross-country, ski jumping, Nordic combined, snowboard and freestyle. World Cup, World Championships and Olympics, with the podium in the widget and the full results when you click. (FIS data, ESPN doesn’t have these sports.)',
    '🎯 Biathlon: every World Cup race, with live standings during the race.',
    '🏃 Major marathons: Tokyo, Boston, London, Sydney, Berlin, Chicago and New York, with the winners and their times.',
    '🏅 Olympics: Olympic hockey and basketball, men and women (during the Games).',
    '🔔 A notification when each followed race starts, then for the winner.',
  ],
  '1.1.4': [
    '🖱️ Wallpaper: closing an app with its X (or clicking in a window) no longer opens the Game window when a wallpaper game is right behind. Only a click directly on the desktop counts.',
  ],
  '1.1.3': [
    '🖼️ Wallpaper: the score of a live game now shows (it sometimes stayed “– – –”).',
    '🔍 Wallpaper: big games are much bigger, placed in the grid that takes the most room.',
    '🔴 Wallpaper: during a game, only live games are shown; upcoming ones come back when it’s over.',
    '⚡ During a game: the widget refreshes every 10 s (instead of 25 s), and the wallpaper every 15 s (instead of a minute).',
  ],
  '1.1.2': [
    '🖼️ Wallpaper: all your games today in big (live ones first), not just one. “Big games” setting: 1, 2, 3, 4 or 6.',
    '↔️ No more side-scrolling in windows: toolbars wrap when the window is narrow.',
    '🧊 No more frozen app: a stuck connection (often after sleep) stopped every check, and the wallpaper stayed on an old date. Every request now gives up after 15 s, a stuck check is restarted, and everything is reloaded when the computer wakes up.',
    '🖼️ Wallpaper: Windows no longer keeps an old image after the app restarts.',
    '⚾ Playoffs: an opponent not known yet shows as “TBD” or “Phillies or Brewers”, with a “?” in the logo (the text used to overflow).',
  ],
  '1.1.1': [
    '🩺 Diagnostics: a complete league where ESPN lacks some logos (small colleges in volleyball) shows ⚠️ instead of ❌. Those teams keep their color badge with their abbreviation.',
  ],
  '1.1.0': [
    '🏐 Volleyball: US college volleyball (NCAA women and men), with the current set’s points, a notification for every set won, the score by set and the standings. (ESPN has no pro volleyball league.)',
    '⚽ Europa League: all 36 teams (two clubs were wrongly left out).',
    '🏈 College football: only the ~130 Division I teams, instead of over 700.',
    '👤 Player page: correct birth date (ESPN writes it day/month), height and weight finally shown.',
  ],
  '1.0.0': [
    '🎉 Sports Counter 1.0!',
    '📢 Goal horn: when your team or one of your players scores, a sound (horn in hockey and football, whistle in soccer, siren in basketball, organ in baseball). Sound and volume in Settings → Notifications, with a “Try it” button.',
    '🌙 Quiet hours: no notifications during the hours you choose (at night, for example), then a single recap of what you missed.',
    '📺 Where to watch: the channels (RDS, TVA Sports, Sportsnet, TSN…) in the widget before the game and in the Game window.',
    '🤝 Game window: the season head-to-head (“MTL leads the series 2-1”) with every meeting.',
    '📰 Game window: ESPN news about the game, otherwise about your team. One click opens the article.',
    '🏒 Lines fixed: ESPN sometimes gave a 20-year-old lineup (Koivu, Kovalev, Markov…). Lines now come from ice time in the game (or the last game), and ESPN’s depth chart is kept only if it matches the current team.',
    '🏁 F1 in the widget: a line above the podium says what it shows (“Race result · Sat 26”, “Qualifying: starting grid”…). Between qualifying and the race, the starting grid stays up.',
    '📅 Calendar: choose “All of the NHL” (or any league) to see all its games, not just your teams’. Your teams stay highlighted.',
    '👤 Standings: click a player for their page (age, height in cm and feet, weight in kg and pounds, draft, season stats, recent games) and add them to your favorites.',
    '🏒 Click a team (standings or team list) for its page: recent and upcoming games, news, roster. In the list, the ✓ check mark now follows the team.',
    '📜 Scrolling ticker: scores scroll along a thin strip at the top or bottom of the screen (Settings → Widget).',
    '🏀 WNBA: national teams from exhibition games (Japan, Nigeria…) no longer mix into the team list.',
    '🐛 Bug hunt: the Calendar no longer gets stuck on “Loading” when you switch leagues quickly; better-written F1 notifications; the team page shows even when ESPN has no standings; fallback logos fixed; ticker readable on errors; espn.ca article links accepted.',
    '✅ Before every release, GitHub checks that the app still reads real ESPN and OpenF1 data correctly.',
  ],
};

/** Notes d'une version dans la langue de l'app (sinon en français). */
export const notesFor = (v, en) => (en && CHANGELOG_EN[v]) || CHANGELOG[v] || [];

/** Compare deux numéros de version (« 0.4.2 » < « 0.4.10 »). */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

/**
 * Versions à présenter, de la plus récente à la plus ancienne : toutes celles
 * installées depuis `since` (exclue) jusqu'à `current` (incluse). Sans
 * `since`, seulement la version actuelle.
 */
export function notesSince(since, current) {
  return Object.keys(CHANGELOG)
    .filter((v) => compareVersions(v, current) <= 0 && (since ? compareVersions(v, since) > 0 : v === current))
    .sort((a, b) => compareVersions(b, a))
    .map((v) => ({ version: v, points: CHANGELOG[v] }));
}
