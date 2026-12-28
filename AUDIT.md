Dernier commit audité : 75bb17942f0f8e139dbd9df84d37a4d8a7f7769e

# Journal des audits (bugs et sécurité)

## 2026-12-28 — Points restants (version 2.7.1)

| Gravité | Type | Fichier:ligne | Description | Statut |
|---|---|---|---|---|
| Moyenne | Concurrence | rust/tooth/src/base.rs (enregistrer_contact), web/html/annuaire.html (reprendreConflit) | Deux postes modifiant le même contact : le dernier enregistrement effaçait le premier sans message ; un contact supprimé ailleurs était recréé en silence. Le poste envoie le contact tel qu'il l'a ouvert, le serveur refuse (409) s'il a changé ; la fiche reprend les changements de l'autre poste et garde la saisie. | Corrigé |
| Faible | Concurrence | rust/tooth/src/base.rs (supprimer_contact) | Supprimer un contact qu'un autre poste vient de modifier ne prévient pas. | Non traité |
| Faible | Performance | web/js/features/placard.js (refreshPlacardTable, creerLigne) | Chaque clic reconstruisait tout le tableau. Seules les lignes changées le sont : sur 2 000 lignes, clic d'environ 540 à 230 ms (script 84 à 19 ms) ; le reste est la mise en page du tableau par le navigateur. | Corrigé |
| Très faible | Bug | web/js/features/notes.js (ajouterNote) | Liste pleine de notes épinglées : la nouvelle note s'effaçait elle-même. Refus avec message, saisie gardée. | Corrigé |

## 2026-12-27 — Petits points de la revue (version 2.7.0)

Suite de la revue complète : alternance des semaines du planning, affichage des lots sans numéro, et les petits points laissés de côté en 2.6.0.

| Gravité | Type | Fichier:ligne | Description | Statut |
|---|---|---|---|---|
| Moyenne | Bug | web/js/planning/clock.js (numeroAlternance), team-planning.js, web/html/cabinet-dentaire.html | Le planning suivait la parité du numéro de semaine ISO : la semaine 53 de 2026 et la semaine 1 de 2027, impaires toutes les deux, donnaient le même planning deux semaines de suite. Il alterne maintenant chaque lundi (compteur continu, égal au numéro de semaine en 2026) ; onglets renommés « Semaine A » (ancienne paire) et « Semaine B ». Décision du cabinet. | Corrigé |
| Faible | Affichage | web/js/features/stock.js (getStock) | Depuis la 2.6.0, une ligne avec une seule date de péremption sans numéro de lot affichait « sans n° ×N » dans la colonne Lot. La colonne reste vide ; la date est toujours suivie. | Corrigé |
| Moyenne | Bug | rust/tooth/src/exports.rs (liste_courses) | Le post-it des ruptures montrait un produit épuisé sans alerte cochée, la liste de courses Excel non. Même règle des deux côtés (décision du cabinet). | Corrigé |
| Faible | Bug | rust/tooth/src/exports.rs (stats_consommation) | La moyenne mensuelle ne comptait que les mois où quelque chose était sorti : elle sortait trop haute. Tous les mois de la période comptent. | Corrigé |
| Moyenne | Bug | web/js/features/barcode-scanner.js | Un scan hors d'un champ pendant un import de facture (ou une fiche, un transfert, un mouvement de lot) fermait la fenêtre et perdait la saisie. | Corrigé |
| Faible | Bug | web/js/features/stock.js (ajouterStock, setStockAbsolu) | Prix moyen dilué quand l'ancien prix valait 0 (inconnu) ; une quantité négative saisie dans la fiche enregistrait un mouvement plus grand que le stock. | Corrigé |
| Faible | Concurrence | web/js/core/database.js (ajouterProduit) | Chaque entrée en stock renvoyait la fiche produit entière depuis la copie du poste, même inchangée : elle pouvait écraser la modification toute récente d'un autre poste. Rien n'est renvoyé si rien n'a changé. | Corrigé |
| Faible | Performance | web/js/features/stock.js (getStock) | Chaque ligne cherchait son produit dans toute la liste (2 000 lignes × 1 200 produits, huit fois par clic). Index construit une fois. Le tableau du placard est toujours redessiné en entier à chaque clic. | Corrigé en partie |
| Moyenne | Bug | web/js/machines/mire-alert.js, fauteuil-alert.js | Après un « Ignorer pour l'instant », le rappel automatique ne revenait plus jamais sur ce poste, même pour un autre appareil des semaines plus tard. Seules les échéances ignorées restent silencieuses. | Corrigé |
| Faible | Ergonomie | web/js/machines/mire-alert.js (rappelOuvert), fauteuil-alert.js, dosi-alert.js | Sur une base neuve, les rappels mire, fauteuils et dosimètres s'ouvraient les uns sur les autres. Un seul à la fois ; le suivant s'ouvre à la fermeture. | Corrigé |
| Moyenne | Fiabilité | rust/tooth/src/serveur.rs (/api/revision), web/js/core/api.js (maintenantServeur), minuteurs.js, checklist.js | Minuteurs et checklist du jour prenaient l'horloge de chaque poste comme vérité commune : un poste en retard affichait un temps faux, un poste à la mauvaise date vidait les coches. Les postes suivent l'heure du serveur. | Corrigé |
| Faible | Bug | web/html/cabinet-dentaire.html | L'animation du cabinet montrait au travail une personne absente, et se rechargeait à 13 h et à minuit sans vérifier que le serveur répondait (page d'erreur en fond). | Corrigé |
| Faible | Bug | web/html/annuaire.html (saveContact) | Un double-clic sur « Enregistrer » créait deux contacts. | Corrigé |
| Faible | Bug | web/js/planning/couleurs.js (contientNom) | Une règle de couleur pour « Anne » colorait aussi « Jeanne » (recherche par morceau de texte). | Corrigé |
| Faible | Bug | web/js/ui/bonjourr.js (allegerSiLent) | Page ouverte dans un onglet caché : la première image arrivait après la fenêtre de mesure et un PC rapide était classé lent (décor figé pour la session). | Corrigé |
| Faible | Performance | web/js/ui/meteo.js, screensaver.js, web/index.html, web/css/bonjourr.css | La pluie ou la neige continuait d'être dessinée sous une fenêtre ouverte ; l'animation de l'écran de veille tournait en permanence, cachée ; le plan en relief restait animé sur un PC lent. | Corrigé |
| Moyenne | Bug | web/js/ui/customization.js, web/css/style.css | « Déplacer les éléments » ne fonctionnait pas au doigt (événements souris seulement). Vérifié avec un toucher simulé dans Chromium, pas sur une vraie tablette. | Corrigé |
| Faible | Bug | rust/tooth/src/mise_a_jour.rs | Copie de production (sans git) : « Version installée : inconnue », message « mises à jour indisponibles » faux, et aucun bandeau « L'outil a été mis à jour » sur un poste resté ouvert. | Corrigé |
| Faible | Fiabilité | rust/tooth/src/journal.rs (tourner) | Le journal du serveur n'était limité à 1 Mo qu'au démarrage : un serveur jamais relancé le laissait grossir sans fin. | Corrigé |
| Faible | Fiabilité | rust/tooth/src/serveur.rs (etat_signalements, /api/mise-a-jour/installer) | Ouvrir les Réglages renvoyait les signalements en attente vers Discord avant de répondre (attente sans internet) : renvoi en fond. Mise à jour installée sans le lanceur : l'outil s'arrêtait sans que personne le relance ; il reste allumé et demande une relance. | Corrigé |
| Moyenne | Fiabilité | demarrer_TOOTH_DENTAIRE.cmd, .github/actions/essai-production | « exit /b » dans la boucle sans fin du lanceur Windows ne terminait pas la fenêtre (console noire, un cœur occupé) après une erreur ou « --help ». Remplacé par « exit » ; un essai de la CI Windows vérifie que le lanceur rend la main. | Corrigé |
| Faible | Bug | web/js/machines/machines.js | La date proposée pour une maintenance était celle de la veille entre minuit et 1 h ou 2 h (date UTC). | Corrigé |
| Faible | Fiabilité | scripts/binaires.sh, scripts/binaires.cmd | Le chemin téléchargement + empreinte des lanceurs n'a toujours pas d'essai automatique. | À faire |
| Faible | Bug | web/js/features/notes.js | Avec 60 notes épinglées, une nouvelle note se retire toute seule. Volume irréaliste. | Non traité |

## 2026-12-27 — Revue complète et corrections (version 2.6.0)

Revue de tout le dépôt (serveur Rust, pages, scripts, CI), puis correction des 20 points relevés. Les trois premiers ont été reproduits avec un vrai serveur et un vrai navigateur avant correction.

| Gravité | Type | Fichier:ligne | Description | Statut |
|---|---|---|---|---|
| Haute | Bug | web/js/core/api.js (apresEchec, setDocument) | Serveur injoignable pendant une sortie de stock : l'écran gardait la sortie refusée et ne se rechargeait jamais (la révision du serveur n'avait pas bougé). La même sortie refaite était comptée deux fois (stock 5, écran 4, serveur 3 après une seule sortie voulue). L'écran est maintenant rechargé au premier contact. | Corrigé |
| Haute | Bug | web/js/features/product-edit.js (openEditDialog) | La fiche produit lisait la quantité dans la ligne du tableau (parfois ancienne) mais la version dans les données à jour : elle remettait l'ancienne quantité sans conflit (10 → 7 par un poste, remis à 10 par l'autre). La fiche part des données à jour ; le placard est redessiné à la fermeture d'une saisie. | Corrigé |
| Haute | Bug | web/js/core/api.js (chargerEtat, verifierRevision) | Un rechargement reçu pendant qu'une écriture partait effaçait cette écriture de l'écran sans jamais la rétablir (écran 5, serveur 4). Un état reçu pendant une écriture est écarté et redemandé. | Corrigé |
| Haute | Bug | web/js/planning/team-planning.js, tasks-planning.js | « Sauvegardé avec succès » s'affichait avant la réponse du serveur, et la saisie était perdue en cas de refus. On attend la réponse ; en cas de refus la fenêtre garde la saisie. | Corrigé |
| Moyenne | Bug | web/js/features/checklist.js, rotatifs.js, lunettes-vr.js, dosimetres.js | Ces fenêtres réécrivaient le document entier depuis une copie prise à l'ouverture : le travail d'un autre poste fait entre-temps disparaissait (dosimètres : simplement en sortant d'un champ). Contrôle à l'enregistrement, fiche rechargée, message. | Corrigé |
| Moyenne | Bug | web/js/planning/team-planning.js (updateAbsence) | Repousser le début d'une absence neuve l'étirait vers le passé (dates inversées « remises dans l'ordre »). | Corrigé |
| Moyenne | Bug | web/js/features/stock.js (ajouterStock) | « En commande » n'était jamais levé à la réception : la référence disparaissait pour toujours du post-it des ruptures et de la liste de courses. Levé à l'import d'une facture. | Corrigé |
| Moyenne | Fiabilité | .github/workflows/binaires.yml | Deux envois rapprochés pouvaient mélanger leurs fichiers dans la publication (exécutable d'un commit, fichier « commit » de l'autre) ; un lancement à la main depuis une autre branche publiait ses exécutables. File d'attente, et publication depuis main seulement. | Corrigé |
| Moyenne | Bug | rust/tooth/src/serveur.rs (main) | Un second lancement mettait à jour les fichiers sous le serveur en marche puis démarrait un deuxième serveur sur le port suivant, sur la même base. Il ouvre maintenant celui qui tourne et s'arrête. | Corrigé |
| Moyenne | Fiabilité | scripts/binaires.cmd, binaires.sh | L'archive était décompressée directement dans bin/ : si l'exécutable ne pouvait pas être remplacé, le fichier « commit » neuf restait et l'ancien programme n'était plus jamais remplacé (« Route inconnue »). Décompression à part, « commit » écrit en dernier. binaires.cmd non exécuté ici (pas de Windows). | Corrigé |
| Moyenne | Fiabilité | .github/workflows/binaires.yml, .github/actions/essai-production | L'archive publiée n'était jamais démarrée avant publication (seul ci.yml le faisait, sans bloquer). Même essai, partagé, avant « Publication ». | Corrigé |
| Moyenne | Bug | web/js/features/lots.js (lotsDeLaLigne), stock.js, transfer.js, product-edit.js | Trois lectures différentes des lots d'une ligne : une date de péremption sans numéro de lot était un lot pour la fiche, pas pour les sorties ni les transferts. Une seule lecture, partout. | Corrigé |
| Basse | Bug | web/js/machines/fauteuil-alert.js | « Tout appliquer » recopiait la note du fauteuil affiché sur les quatre autres. | Corrigé |
| Basse | Bug | web/js/machines/mire-alert.js, fauteuil-alert.js, dosi-alert.js, dosimetres.js | Rappels enregistrés à midi : dus seulement l'après-midi du jour prévu. Dus dès le matin. | Corrigé |
| Basse | Bug | web/js/features/product-edit.js, core/database.js | Renommer une référence laissait l'ancien produit en double et perdait la date d'import ; impossible de vider le groupe ou le dernier code-barres. | Corrigé |
| Basse | Bug | web/js/core/api.js (envoyerLot) | Une ligne écrite deux fois dans un lot (deux lignes de facture, même référence) gardait une version en retard : l'action suivante passait pour un conflit. | Corrigé |
| Basse | Fiabilité | web/js/ui/alerte-sauvegarde.js | Une sauvegarde quotidienne en échec n'était dite que dans la console du serveur. Alerte sur l'accueil après 3 jours. | Corrigé |
| Basse | Bug | web/js/planning/team-planning.js (aperçu) | Semaine 53 : l'aperçu de « l'autre semaine » montrait la semaine 1 (impaire aussi) avec le planning pair. L'alternance elle-même (53 puis 1, deux semaines impaires de suite fin 2026) reste telle quelle : c'est un choix du cabinet. | Corrigé (aperçu) |
| Basse | Bug | web/js/features/minuteurs.js | Liste pleine : le plus ancien minuteur partait même s'il tournait encore, sans sonner ; un préréglage « 1:20 » devenait 1 min 18. | Corrigé |
| Basse | Ménage | rust/tooth/src/serveur.rs, web/js/ui | 7 routes d'écriture une par une (sans contrôle de version) que l'interface n'appelait plus ; indicateur de zoom qui affichait toujours 100 % ; fonds redimensionnables d'une ancienne page. Retirés (environ 400 lignes). | Corrigé |
| Basse | Bug | web/js/ui/bonjourr.js, web/js/features/placard.js | Prénom avec espace impossible à saisir ; « + » sur un lot périmé refusé sans message. | Corrigé |
| Basse | Bug | demarrer_TOOTH_DENTAIRE.cmd | `exit /b` dans une boucle `for /l` sans fin : à vérifier sur un vrai Windows (la fenêtre du lanceur pourrait ne pas se fermer). Non modifié faute de pouvoir l'essayer. | À vérifier |

## 2026-12-22 — Revue sécurité, bugs et performances (version 2.1.1)

Mesures faites sur une base d'essai de 1 200 produits, 2 070 lignes de stock et 35 000 mouvements (environ 2 ans), serveur compilé en production, Chromium sans accélération graphique.

| Gravité | Type | Fichier:ligne | Description | Statut |
|---|---|---|---|---|
| Haute | Sécurité | rust/tooth/src/signalements.rs, journal.rs | Un signalement de bug publiait sur GitHub (dépôt public) les 200 dernières lignes du journal du serveur : chemin de la base, code d'appairage, adresses des postes, communes cherchées. Seules les lignes d'erreur partent maintenant, sans paramètres d'adresse. | Corrigé |
| Haute | Bug | rust/tooth/src/base.rs (deleteProduit, deleteStockItem) | Une suppression n'était pas soumise au contrôle de version : supprimer une référence juste après l'entrée en stock d'un collègue effaçait cette entrée sans trace. La suppression porte maintenant les versions lues ; le serveur la refuse si une ligne a changé ou est apparue. | Corrigé |
| Moyenne | Bug | web/js/core/api.js | Après la suppression d'une référence, la recréer dans la même session pouvait être prise pour un conflit (suivi de version non effacé). | Corrigé |
| Moyenne | Bug | rust/tooth/src/serveur.rs (/api/etat) | La révision était lue après les données, et documents et versions en deux requêtes : une écriture tombant entre les deux pouvait laisser un poste sur un écran périmé. Révision lue avant, documents et versions lus ensemble. | Corrigé |
| Moyenne | Fiabilité | .github/workflows/binaires.yml, ci.yml | Les exécutables étaient publiés à chaque envoi sur main sans aucun essai, et les 830 essais Jest ne tournaient nulle part. La publication attend maintenant les essais Rust et Jest ; Jest tourne dans la CI. | Corrigé |
| Basse | Bug | web/js/features/product-edit.js | Un délai d'alerte de péremption de 0 jour redevenait 30. | Corrigé |
| Haute | Performance | rust/tooth/src/base.rs (charger_etat) | Chaque enregistrement faisait recharger par tous les postes toute la base avec tout l'historique : 8 Mo à 2 ans, 18,7 Mo à 5 ans. /api/etat n'envoie plus que les 500 derniers mouvements, sans l'historique des prix : 8 Mo → 1,35 Mo, rechargement dans le navigateur 501 ms → 67 ms. Les exports gardent tout. | Corrigé |
| Haute | Performance | web/css/bonjourr.css, web/js/ui/bonjourr.js | Sans accélération graphique, le décor animé occupait un cœur entier : 4 images/s à l'accueil, 1,1 s par touche dans le filtre du placard. Décor figé quand une fenêtre est ouverte, et automatiquement sur un poste sous 20 images/s : 46 images/s à l'accueil, 0,2 s par touche. | Corrigé |
| Moyenne | Performance | rust/tooth/src/serveur.rs (fichier) | Rien n'était gardé par le navigateur : 58 fichiers (1,2 Mo) retéléchargés à chaque ouverture. Réponse 304 pour un fichier inchangé (47 fichiers sur 57), PDF.js (388 Ko) chargé au premier import de facture seulement. | Corrigé |
| Basse | Performance | web/js/features/placard.js, minuteurs.js | Placard redessiné en entier à chaque modification d'un autre poste même sans changement ; filtre relancé à chaque touche ; ménage des minuteurs tenté par tous les postes à la même seconde. | Corrigé |
| Basse | Sécurité | web/package-lock.json | `npm audit fix` : 7 alertes → 4 (parse5 via jsdom, sans correctif hors changement majeur de Jest). Dépendances de test seulement. | Corrigé en partie |
| Moyenne | Sécurité | caisse commune (appairage) | En mode réseau, HTTPS n'est actif que si la commande `openssl` existe sur le poste serveur ; sinon tout passe en clair. À vérifier sur le PC serveur. | À vérifier |
| Basse | Confidentialité | web/js/ui/signalement.js:17 | Adresse de messagerie personnelle en clair dans un dépôt public (repli « Gmail » des signalements). Elle se saisit maintenant sur le poste serveur (`donnees/config.json`) et n'est plus dans le code ; l'ancienne reste visible dans l'historique git. | Corrigé |
| Basse | Performance | caisse commune (serveur) | Aucune compression (1,35 Mo de données tiendraient en 0,1 Mo avec gzip) et une connexion par fichier. À faire dans web_suite. | Non fait |

## 2026-11-03 — Audit complet (100 fichiers de code analysés)

| Gravité | Type | Fichier:ligne | Description | Statut |
|---|---|---|---|---|
| Basse | Bug | python/signalements.py:150 | Si l'écriture du fichier des signalements en attente échouait (disque plein, droits), le fil de renvoi automatique s'arrêtait pour de bon jusqu'au redémarrage. L'erreur est maintenant affichée et le fil continue. | Corrigé |
| Basse | Bug | python/mise_a_jour.py:163 | Même problème pour la recherche de mises à jour toutes les 4 heures : une erreur inattendue (ex. git sans droit d'exécution) arrêtait définitivement les vérifications. | Corrigé |
| Basse | Sécurité | web/vendor/pdf.min.mjs | PDF.js 3.11.174 est concerné par la faille CVE-2024-4367 (code exécuté via un PDF piégé). Elle est neutralisée ici par l'option `isEvalSupported: false` (js/parsers/pdf-parser.js:25). Corrigé le 2026-11-03 à la demande de Pilou : PDF.js passé en 4.10.38 (build « legacy », compatible navigateurs plus anciens), import de facture retesté dans Chromium (texte extrait, aucune erreur). | Corrigé |
| Basse | Sécurité | web/package-lock.json | Dépendances de test seulement (Jest) signalées par `npm audit` : brace-expansion, minimatch, deepmerge (déni de service / pollution d'objet). Non livrées aux postes du cabinet, aucun risque en production. 2026-11-03 : brace-expansion (gravité haute) corrigé par `npm audit fix` ; minimatch et deepmerge restent, car Jest, même en version 30, n'a pas de version corrigée. | Corrigé en partie |
| Basse | Bug | web/js/planning/tasks-planning.js:56, settings.js:278, web/js/features/dosimetres.js:94 | Une valeur non textuelle reçue de l'API (nombre au lieu de texte) ferait planter l'aperçu des tâches, l'aperçu d'export ou la recherche des dosimètres. L'interface n'écrit que du texte : risque très faible. Corrigé le 2026-11-03 à la demande de Pilou : valeurs converties en texte (test ajouté). | Corrigé |

Points vérifiés sans problème : aucune faille XSS dans l'interface (toutes les données passent par escapeHtml ou textContent), requêtes SQL paramétrées, protection DNS rebinding (Host) et CSRF (Origin), chemins des fichiers statiques confinés à web/, changement de base et clé GitHub réservés au poste serveur, neutralisation des formules dans les exports Excel, JSON NaN/Infinity refusés, taille des requêtes limitée, mises à jour en avance rapide seulement (rien d'écrasé), aucun secret ni donnée du cabinet commités.
