Dernier commit audité : d88396aa6b5ca879859911bddbc305dc5f92c97b

# Journal des audits (bugs et sécurité)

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
