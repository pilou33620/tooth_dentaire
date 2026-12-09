"use strict";

/* ============================================================
   Tutoriel de l'outil

   Chapitres pas à pas, ouverts par le bouton « ? » ou Réglages.
   « Montrer à l'écran » ferme le tutoriel un instant et fait
   clignoter l'élément concerné de l'accueil.
   ============================================================ */

import { escapeHtml } from '../core/utils.js';

export const CHAPITRES = [
    { titre: "Bienvenue", intro: "Ce tutoriel fait le tour de l'outil en 11 chapitres. Vous pouvez le quitter et le reprendre à tout moment.",
      etapes: ["L'outil tourne sur le poste principal du cabinet ; les autres postes (accueil, stérilisation, tablette) l'ouvrent dans leur navigateur.",
               "Toute modification faite sur un poste apparaît sur les autres en quelques secondes.",
               "Le tutoriel se rouvre avec le bouton « ? » en bas à droite, ou dans Réglages."],
      astuce: "L'adresse à taper sur les autres postes est dans Réglages › Accès depuis les autres postes." },
    { titre: "L'accueil", cible: ".bj-liens", intro: "La page d'accueil regroupe les accès rapides et les widgets du quotidien.",
      etapes: ["En haut : l'heure, la date, le numéro de semaine et la météo.",
               "Les accès rapides ouvrent le placard, le cabinet, les rotatifs, l'import de facture, l'export, les statistiques, l'annuaire et les dosimètres.",
               "Les widgets (planning, tâches, ruptures, notes, checklist, minuteurs) s'activent ou se masquent dans Réglages › Apparence.",
               "Le mode personnalisation permet de déplacer et redimensionner les éléments de l'accueil."],
      astuce: "Le fond (ciel, paysage, animation du cabinet) se choisit poste par poste." },
    { titre: "Le placard (stock)", cible: "#btn-placard", intro: "Le placard contient tous les produits, rangés par espace.",
      etapes: ["Cliquez « Placard », puis choisissez un espace ou « Tous les espaces ».",
               "Cherchez un produit par son nom ou son code ; modifiez la quantité avec + et −.",
               "« Ajouter » crée un produit : nom, conditionnement, seuil d'alerte, prix, fournisseur, code-barres.",
               "Chaque lot a sa date de péremption ; un lot peut être déplacé vers un autre espace."],
      astuce: "Le seuil d'alerte d'un produit l'ajoute à la liste « Ruptures / à commander »." },
    { titre: "Scanner et importer une facture", cible: "#main-global-search", intro: "Gagnez du temps à la réception d'une commande.",
      etapes: ["Scannez un code-barres dans la barre de recherche : le produit s'ouvre directement.",
               "Un code inconnu (autre lot) propose les articles dont le code commence pareil.",
               "« MAJ stock » : choisissez la facture PDF, vérifiez les lignes reconnues, puis validez.",
               "« Export » produit un fichier Excel du stock ; « Stats » montre les consommations."],
      astuce: "Le seuil de ressemblance des codes inconnus se règle dans Réglages › Scan code-barres." },
    { titre: "Les alertes", cible: ".bj-alertes", intro: "En haut à gauche, les boutons rouges et orange signalent ce qui demande une action.",
      etapes: ["Stock bas et péremptions proches.",
               "Mire des radios, maintenance des fauteuils, relevé des dosimètres.",
               "Révision des rotatifs (14 jours avant la date prévue, puis en rouge une fois dépassée).",
               "Licence des lunettes VR (au délai choisi avant la fin de licence).",
               "Cliquez une alerte pour ouvrir directement l'écran concerné."],
      astuce: "Une alerte traitée disparaît sur tous les postes." },
    { titre: "Le cabinet et ses appareils", cible: "#btn-maintenance-cabinet", intro: "« Cabinet » ouvre le plan du cabinet.",
      etapes: ["Cliquez une pièce du plan pour voir ses appareils (fauteuil, radio, autoclaves, DAC, thermolaveur...).",
               "« Lancer » démarre l'animation d'un cycle ; le titre d'un appareil ouvre son suivi de maintenance.",
               "Les boutons « Rappel maintenance » et « Alerte mire » règlent les rappels de chaque fauteuil et de chaque radio.",
               "« ← Retour au plan » revient au plan ; « Rotatifs du cabinet » ouvre les rotatifs de la salle affichée."],
      astuce: "Dans le Cabinet 2, la carte « Lunettes VR » suit la licence : indiquez la date de fin et le nombre de jours avant lesquels être prévenu." },
    { titre: "Les rotatifs", cible: "#btn-rotatifs", intro: "L'inventaire des turbines, contre-angles, pièces à main, détartreurs et moteurs.",
      etapes: ["« Rotatifs » ouvre la liste, cabinet par cabinet ; le menu en haut filtre un cabinet.",
               "« Ajouter un rotatif » : type, marque, n° de série, cabinet, dates d'achat et de fin de garantie.",
               "Indiquez la date de la prochaine révision : l'alerte apparaît 14 jours avant.",
               "Pour un renvoi au SAV, notez la date, la raison et le réparateur : le rotatif passe « En réparation ». « Revenu aujourd'hui » le remet en service."],
      astuce: "Un rotatif « Hors service » reste dans l'historique mais ne déclenche plus d'alerte." },
    { titre: "Planning et tâches", cible: "#team-planning-container", intro: "Organisez les binômes praticien / assistante.",
      etapes: ["Cliquez le planning pour le modifier ; semaines paires et impaires sont séparées.",
               "L'onglet « Couleurs » attribue une couleur à chaque personne.",
               "Les tâches des assistantes s'ouvrent depuis leur widget ; « Sauvegarder » les partage."],
      astuce: "Le planning passe tout seul à la semaine suivante le lundi." },
    { titre: "Notes, checklist, minuteurs", cible: "#notes-widget", intro: "Les petits outils de l'équipe.",
      etapes: ["Notes : un message visible sur tous les postes ; 📌 l'épingle en haut.",
               "Checklist : les gestes d'ouverture et de fermeture, remis à zéro chaque jour.",
               "Minuteurs (en haut à droite) : un compte à rebours pour le bain à ultrasons, le trempage..."],
      astuce: "L'annuaire garde les numéros des fournisseurs et du SAV." },
    { titre: "Dosimètres", cible: "#btn-dosimetre", intro: "Le suivi des dosimètres de l'équipe.",
      etapes: ["« Dosimètres » liste les dosimètres et leur porteur.",
               "Indiquez la personne responsable et les consignes de renvoi.",
               "« Configurer le rappel » programme l'alerte de renouvellement."],
      astuce: "La radio panoramique rappelle aussi les dosimètres quand on la lance." },
    { titre: "Réglages et mises à jour", cible: "#btn-settings", intro: "Tout ce qui concerne l'outil lui-même.",
      etapes: ["Sauvegardes : automatiques (avec une copie sur GitHub à 13 h 30 et à l'arrêt), et « Sauvegarder maintenant » avant une grosse modification.",
               "Mises à jour : vérifiées toutes les 4 heures ; « Mettre à jour » redémarre l'outil sur tous les postes.",
               "Nouveautés : ce qui a changé à chaque version.",
               "Apparence › Thème de saison : le thème de Noël s'affiche tout seul du 1er décembre au 6 janvier ; on peut le garder toute l'année ou le désactiver sur ce poste.",
               "« Signaler un bug ou proposer une idée » prépare votre message pour l'équipe qui développe l'outil."],
      astuce: "Une mise à jour ne touche jamais aux données du cabinet." }
];

let courant = 0;
const vus = new Set();
const $ = id => document.getElementById(id);

export function afficherChapitre(i) {
    courant = Math.max(0, Math.min(CHAPITRES.length - 1, i));
    vus.add(courant);
    const c = CHAPITRES[courant];
    $("tuto-menu").innerHTML = CHAPITRES.map((ch, j) =>
        `<button type="button" data-chapitre="${j}" class="${vus.has(j) && j !== courant ? "tuto-vu" : ""}"${j === courant ? ' aria-current="step"' : ""}>
            <span class="tuto-num">${j + 1}</span>${escapeHtml(ch.titre)}</button>`).join("");
    $("tuto-position").textContent = `Chapitre ${courant + 1} sur ${CHAPITRES.length}`;
    $("tuto-titre").textContent = c.titre;
    $("tuto-intro").textContent = c.intro;
    $("tuto-etapes").innerHTML = c.etapes.map(e => `<li>${escapeHtml(e)}</li>`).join("");
    $("tuto-astuce").textContent = c.astuce;
    const cible = c.cible && document.querySelector(c.cible);
    $("tuto-montrer").classList.toggle("hidden", !(cible && cible.getClientRects().length));
    $("tuto-precedent").disabled = courant === 0;
    $("tuto-suivant").textContent = courant === CHAPITRES.length - 1 ? "Terminer" : "Suivant →";
    $("tuto-progression").style.width = `${(courant + 1) / CHAPITRES.length * 100}%`;
}

export function ouvrirTutoriel(i = courant) {
    $("settings-overlay")?.classList.add("hidden");
    afficherChapitre(i);
    $("tutoriel-overlay").classList.remove("hidden");
}

function montrer() {
    const cible = document.querySelector(CHAPITRES[courant].cible);
    if (!cible) return;
    $("tutoriel-overlay").classList.add("hidden");
    cible.scrollIntoView({ block: "center", behavior: "smooth" });
    cible.classList.add("tuto-montre");
    setTimeout(() => {
        cible.classList.remove("tuto-montre");
        $("tutoriel-overlay").classList.remove("hidden");
    }, 2600);
}

export function initTutoriel() {
    if (!$("tutoriel-overlay")) return;
    $("btn-aide")?.addEventListener("click", () => ouvrirTutoriel());
    $("settings-btn-tutoriel")?.addEventListener("click", () => ouvrirTutoriel(0));
    $("tuto-menu").addEventListener("click", e => {
        const b = e.target.closest("[data-chapitre]");
        if (b) afficherChapitre(Number(b.dataset.chapitre));
    });
    $("tuto-precedent").addEventListener("click", () => afficherChapitre(courant - 1));
    $("tuto-suivant").addEventListener("click", () => {
        if (courant < CHAPITRES.length - 1) afficherChapitre(courant + 1);
        else $("tutoriel-overlay").classList.add("hidden");
    });
    $("tuto-montrer").addEventListener("click", montrer);
}

if (typeof window !== "undefined") window.ouvrirTutoriel = ouvrirTutoriel;
