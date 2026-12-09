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
        version: "2.2.0",
        date: "9 décembre 2026",
        changements: [
            { type: "nouveau", titre: "Copie de la base sur GitHub", texte: "La base est copiée sur le dépôt privé tooth_db chaque jour à 13 h 30 et à l'arrêt de l'outil : une sauvegarde hors du cabinet, avec l'historique des versions. La clé se saisit dans Réglages › Sauvegardes, sur le poste serveur." }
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
