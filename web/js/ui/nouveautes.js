"use strict";

/* ============================================================
   Nouveautés de chaque version

   Après une mise à jour, une fenêtre présente la nouvelle version, une
   seule fois par poste (mémorisé dans ce navigateur). L'historique reste
   dans Réglages › Nouveautés.

   À CHAQUE MISE À JOUR : ajouter la version en tête de VERSIONS et
   reporter le même numéro dans rust/tooth/Cargo.toml et web/package.json
   (un test vérifie qu'ils concordent).
   ============================================================ */

import { escapeHtml } from '../core/utils.js';

export const VERSIONS = [
    {
        version: "2.7.1",
        date: "28 décembre 2026",
        changements: [
            { type: "corrige", titre: "Carnet d'adresses à plusieurs postes", texte: "Si deux postes modifient le même contact, le second enregistrement n'efface plus le premier : les changements de l'autre poste sont repris dans la fiche, votre saisie est gardée, et un message liste ce qui a changé avant d'enregistrer. Exemple : l'un change le téléphone, l'autre la ville, les deux sont conservés." },
            { type: "ameliore", titre: "Placard plus rapide", texte: "« + » et « − » ne redessinent plus que la ligne cliquée : environ deux fois moins d'attente dans « Tous les espaces »." },
            { type: "corrige", titre: "Notes de l'équipe", texte: "Quand toutes les notes sont épinglées et la liste pleine, un message le dit et le texte saisi reste affiché, au lieu de disparaître." },
        ]
    },
    {
        version: "2.7.0",
        date: "27 décembre 2026",
        changements: [
            { type: "ameliore", titre: "Planning : Semaine A et Semaine B", texte: "Le planning des binômes alterne maintenant chaque lundi, sans exception. Avant, il suivait le numéro de semaine : la semaine 53 et la semaine 1 étant impaires toutes les deux, le même planning serait revenu deux semaines de suite début janvier. L'ancienne « Paire » s'appelle Semaine A, l'ancienne « Impaire » Semaine B ; vos plannings ne changent pas. La semaine du 28 décembre est une semaine B, celle du 4 janvier une semaine A." },
            { type: "corrige", titre: "Placard", texte: "Une ligne qui n'a qu'une date de péremption, sans numéro de lot, n'affiche plus « sans n° » dans la colonne Lot. « Tous les espaces » réagit plus vite à chaque clic. Scanner un produit pendant un import de facture ne ferme plus la fenêtre d'import. Une quantité négative saisie dans une fiche ne fausse plus les statistiques." },
            { type: "ameliore", titre: "Liste de courses", texte: "La liste de courses Excel suit la même règle que le post-it des ruptures : un produit épuisé partout y figure, même si son alerte de stock n'est pas cochée. La moyenne mensuelle des statistiques compte aussi les mois sans aucune sortie." },
            { type: "corrige", titre: "Rappels", texte: "Après « Ignorer pour l'instant », un rappel mire ou fauteuil revient quand un autre appareil arrive à échéance. Les rappels s'ouvrent un par un au lieu de s'empiler." },
            { type: "ameliore", titre: "Heure commune à tous les postes", texte: "Les minuteurs et la checklist du jour suivent l'heure du poste serveur : un poste dont l'horloge retarde n'affiche plus un temps restant faux." },
            { type: "ameliore", titre: "Tablette", texte: "« Déplacer les éléments » fonctionne au doigt." },
            { type: "corrige", titre: "Plan du cabinet animé", texte: "Une personne absente n'apparaît plus au travail dans l'animation. L'écran de veille ne tourne plus en permanence en arrière-plan." },
            { type: "corrige", titre: "Divers", texte: "Les couleurs d'« Anne » ne s'appliquent plus à « Jeanne ». Un double-clic sur « Enregistrer » ne crée plus deux contacts. Un PC rapide n'est plus pris pour un PC lent quand la page s'ouvre dans un onglet caché. Sur une installation sans git, les Réglages affichent le numéro de version et un poste resté ouvert est prévenu après une mise à jour. Sous Windows, la fenêtre du lanceur se ferme bien après une erreur." },
        ]
    },
    {
        version: "2.6.0",
        date: "27 décembre 2026",
        changements: [
            { type: "corrige", titre: "Stock compté deux fois ou effacé", texte: "Trois cas rares entre plusieurs postes sont corrigés : après une coupure du serveur, l'écran gardait une sortie non enregistrée ; un clic pendant un rechargement disparaissait de l'écran ; la fiche d'un produit pouvait s'ouvrir sur une ancienne quantité et la remettre en place. L'écran se remet maintenant à jour tout seul et la fiche s'ouvre toujours sur les chiffres du moment." },
            { type: "corrige", titre: "Planning et tâches", texte: "« Sauvegardé avec succès » ne s'affiche plus que si le serveur a bien enregistré. Si un autre poste a modifié le planning entre-temps, la fenêtre reste ouverte avec votre saisie. Repousser le début d'une absence ne l'allonge plus vers le passé, et l'aperçu de l'autre semaine est juste autour de la semaine 53." },
            { type: "corrige", titre: "Deux postes sur la même fiche", texte: "Checklist, rotatifs, lunettes VR et dosimètres : enregistrer une fiche qu'un autre poste vient de modifier ne remplace plus son travail. La fiche est rechargée et un message le dit." },
            { type: "nouveau", titre: "Alerte de sauvegarde", texte: "Si la base n'a pas été sauvegardée depuis 3 jours (disque plein, dossier retiré), un bouton rouge apparaît sur l'accueil." },
            { type: "ameliore", titre: "Commandes reçues", texte: "Importer une facture retire la mention « en commande » des produits reçus : ils reviennent dans le post-it des ruptures et la liste de courses s'ils manquent de nouveau." },
            { type: "corrige", titre: "Rappels et minuteurs", texte: "Un rappel (mire, fauteuil, dosimètres) apparaît dès le matin de son jour, plus seulement l'après-midi. « Tout appliquer » ne recopie plus la note d'un fauteuil sur les autres. Un minuteur en cours n'est plus retiré quand la liste est pleine." },
            { type: "corrige", titre: "Fiche produit", texte: "Renommer une référence ne laisse plus l'ancienne en double et garde sa date d'import ; on peut vider le groupe ou le dernier code-barres. Une date de péremption sans numéro de lot est suivie comme un lot « sans n° » partout." },
            { type: "ameliore", titre: "Démarrage et mises à jour", texte: "Lancer l'outil une seconde fois ouvre celui qui tourne déjà au lieu d'en démarrer un deuxième. Chaque version publiée est démarrée et testée avant d'être proposée aux postes." }
        ]
    },
    {
        version: "2.5.0",
        date: "23 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Plan du cabinet en relief", texte: "Maintenance & Cabinet montre le cabinet en 3D légère, ambiance soir : murs en relief, façade de devant en verre pour voir toutes les pièces, appareils dessinés à leur place et noms en pastilles. Un clic sur une pièce ouvre toujours ses appareils ; une pièce avec un rappel en retard (mire, fauteuil) clignote en rouge." }
        ]
    },
    {
        version: "2.4.2",
        date: "23 décembre 2026",
        changements: [
            { type: "corrige", titre: "Coupure du serveur", texte: "Une modification du planning, des notes, des tâches ou de la checklist faite pendant que le serveur ne répond pas (redémarrage, mise à jour) n'est plus perdue : elle est gardée sur le poste et enregistrée toute seule dès qu'il revient." },
            { type: "ameliore", titre: "Place sur le disque", texte: "Réglages › Sauvegardes affiche la taille de la base, la place prise par les sauvegardes et l'espace libre du disque, avec une alerte s'il reste moins de 1 Go." },
            { type: "ameliore", titre: "Signalement de bug", texte: "Le journal joint ne contient plus les vérifications de routine (météo, mises à jour) : il remonte plus loin et les erreurs ressortent." }
        ]
    },
    {
        version: "2.4.1",
        date: "23 décembre 2026",
        changements: [
            { type: "corrige", titre: "Mise à jour trop tôt", texte: "Un poste qui se mettait à jour juste après la sortie d'une version pouvait garder l'ancien programme serveur (« Route inconnue »). La mise à jour attend maintenant que le programme de la nouvelle version soit prêt sur GitHub (quelques minutes)." }
        ]
    },
    {
        version: "2.4.0",
        date: "23 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Base de données sur Discord", texte: "Sur le poste serveur, Réglages › Signaler un bug : le bouton « Envoyer la base de données sur Discord » envoie une copie du jour dans le salon des signalements (en plusieurs morceaux si elle dépasse 9 Mo)." }
        ]
    },
    {
        version: "2.3.1",
        date: "23 décembre 2026",
        changements: [
            { type: "ameliore", titre: "Signalement de bug", texte: "Le fichier joint contient maintenant les 500 dernières lignes du journal du serveur (et plus seulement ses erreurs), pour voir ce qui s'est passé juste avant le bug. Le code d'appairage y est masqué." }
        ]
    },
    {
        version: "2.3.0",
        date: "23 décembre 2026",
        changements: [
            { type: "ameliore", titre: "Signalement de bug", texte: "Un bug ou une idée part maintenant directement sur Discord, avec les journaux en fichier joint : plus besoin d'envoyer un mail. Sans internet, il est gardé et part tout seul plus tard. L'adresse du salon (webhook Discord) se colle dans les Réglages du poste serveur." }
        ]
    },
    {
        version: "2.2.0",
        date: "23 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Absences dans le planning", texte: "Planning › onglet « Absences » : indiquez qui est absent, du… au…, et pourquoi (congés, formation…). Pendant ces dates, la personne apparaît barrée avec le motif dans le planning de l'accueil, sans toucher au planning habituel. Les absences passées restent dans la liste, grisées." },
            { type: "ameliore", titre: "Recherche de produit", texte: "Le nom du produit et la quantité sont maintenant les premières colonnes ; référence, lot et le reste viennent après." }
        ]
    },
    {
        version: "2.1.1",
        date: "22 décembre 2026",
        changements: [
            { type: "ameliore", titre: "Plus rapide", texte: "Quand un collègue enregistre, chaque poste ne recharge plus tout l'historique des mouvements (jusqu'à dix fois moins de données). L'outil s'ouvre plus vite : les fichiers déjà reçus ne sont plus retéléchargés." },
            { type: "ameliore", titre: "Postes lents", texte: "Le décor animé (fond, neige, guirlande) se fige quand une fenêtre est ouverte, et tout seul sur un poste qui n'arrive pas à suivre. Le placard n'est redessiné que si son contenu a changé." },
            { type: "corrige", titre: "Suppression d'une référence", texte: "Si un collègue vient de modifier le stock d'une référence, sa suppression depuis un autre poste est refusée au lieu d'effacer cette saisie sans trace." },
            { type: "corrige", titre: "Alerte de péremption", texte: "Un délai d'alerte de 0 jour est maintenant gardé (il redevenait 30)." },
            { type: "corrige", titre: "Signalement de bug", texte: "Le journal joint ne contient plus que les lignes d'erreur du serveur. Sans clé GitHub, l'adresse du développeur se saisit dans les Réglages du poste serveur." }
        ]
    },
    {
        version: "2.1.0",
        date: "8 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Thème de Noël", texte: "Guirlande lumineuse, neige qui tombe, sapin, compte à rebours avant Noël et « Joyeux Noël » les 24 et 25 décembre. Le fond « Paysage » se décore (neige, guirlande sur le toit, sapins) et le traîneau du Père Noël traverse le ciel une fois par heure. Automatique du 1er décembre au 6 janvier ; Réglages › Apparence › Thème de saison pour le garder ou le désactiver." }
        ]
    },
    {
        version: "2.0.0",
        date: "8 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Rotatifs", texte: "Inventaire des turbines, contre-angles, pièces à main, détartreurs et moteurs de chaque cabinet : marque, n° de série, état, garantie, date de révision et historique des réparations. Une révision proche apparaît dans les alertes de l'accueil." },
            { type: "nouveau", titre: "Lunettes de réalité virtuelle", texte: "Dans le Cabinet 2 : date de fin de licence et alerte sur l'accueil, au nombre de jours avant la fin que vous choisissez." },
            { type: "nouveau", titre: "Nouveautés", texte: "Cette fenêtre s'ouvre après chaque mise à jour ; l'historique des versions est dans Réglages." },
            { type: "nouveau", titre: "Tutoriel", texte: "Un guide complet de l'outil, chapitre par chapitre : bouton « ? » en bas à droite ou Réglages." },
            { type: "ameliore", titre: "Scan code-barres", texte: "Le seuil de ressemblance d'un code inconnu (autres lots) se règle dans Réglages." }
        ]
    }
];

export const VERSION_ACTUELLE = VERSIONS[0].version;
export const CLE_VUE = "nouveautes-vue";
const TYPES = { nouveau: "Nouveau", ameliore: "Amélioré", corrige: "Corrigé" };

export function doitAfficher(vue) {
    return vue !== VERSION_ACTUELLE;
}

function lireVue() {
    try { return localStorage.getItem(CLE_VUE); } catch (e) { return VERSION_ACTUELLE; }
}

function marquerVue() {
    try { localStorage.setItem(CLE_VUE, VERSION_ACTUELLE); } catch (e) { /* navigateur sans stockage */ }
}

const $ = id => document.getElementById(id);
const etiquette = t => `<span class="nouv-tag nouv-${t}">${TYPES[t] || ""}</span>`;

export function changementsHtml(v) {
    return v.changements.map(c =>
        `<li>${etiquette(c.type)} <b>${escapeHtml(c.titre)}</b><p>${escapeHtml(c.texte)}</p></li>`).join("");
}

export function ouvrirNouveautes() {
    const v = VERSIONS[0];
    $("nouveautes-version").textContent = `Version ${v.version}`;
    $("nouveautes-date").textContent = `Installée le ${v.date}`;
    $("nouveautes-liste").innerHTML = changementsHtml(v);
    $("nouveautes-overlay").classList.remove("hidden");
    $("nouveautes-ok").focus();
}

function fermer() {
    $("nouveautes-overlay").classList.add("hidden");
    marquerVue();
}

export function initNouveautes() {
    if (!$("nouveautes-overlay")) return;
    const histo = $("nouveautes-historique");
    if (histo) {
        histo.innerHTML = VERSIONS.map((v, i) => `<details class="nouv-version"${i === 0 ? " open" : ""}>
            <summary>Version ${escapeHtml(v.version)} <small>${escapeHtml(v.date)}</small></summary>
            <ul class="nouv-liste">${changementsHtml(v)}</ul></details>`).join("");
    }
    $("nouveautes-ok").addEventListener("click", fermer);
    $("nouveautes-fermer").addEventListener("click", fermer);
    $("nouveautes-tuto").addEventListener("click", () => { fermer(); window.ouvrirTutoriel?.(); });
    $("nouveautes-revoir")?.addEventListener("click", ouvrirNouveautes);
    if (doitAfficher(lireVue())) ouvrirNouveautes();
}
