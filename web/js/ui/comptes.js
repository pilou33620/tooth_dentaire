"use strict";

/* ============================================================
   Comptes avec mot de passe (lien public)

   Dès qu'un compte existe, le serveur exige une connexion de tous les postes.
   Ici : qui est connecté et, pour le gérant, le bloc « Comptes » de Réglages.
   ============================================================ */

import { api } from '../core/api.js';
import { escapeHtml } from '../core/utils.js';

let etat = { moi: null, modifiable: false, comptes: [], mot_de_passe_min: 10 };

const $ = (id) => document.getElementById(id);

/** { nom, admin } du compte connecté, ou null sans compte. */
export const compteConnecte = () => etat.moi;

export async function seDeconnecter() {
    await api("POST", "/api/deconnexion", {});
    location.assign("/connexion");
}

function afficher(message = "") {
    $("comptes").classList.toggle("hidden", !etat.modifiable);
    $("comptes-liste").innerHTML = etat.comptes.map(c => `
        <li class="bj-ligne">
            <span>${escapeHtml(c.nom)}${c.admin ? " <small>(gérant)</small>" : ""}</span>
            <button type="button" class="btn btn-small" data-retirer="${escapeHtml(c.nom)}">Retirer</button>
        </li>`).join("") || "<li>Aucun compte : l'outil s'ouvre sans mot de passe, comme avant.</li>";
    $("comptes-mot").minLength = etat.mot_de_passe_min;
    $("comptes-message").textContent = message;
}

async function envoyer(methode, route, corps, fait) {
    try {
        etat = { ...etat, ...await api(methode, route, corps) };
        afficher(fait);
    } catch (e) {
        afficher(e.message);
    }
}

export async function initComptes() {
    try {
        etat = { ...etat, ...await api("GET", "/api/comptes") };
    } catch (e) {
        return;     // serveur injoignable : le bloc reste caché
    }
    if (!$("comptes")) return;
    afficher();
    $("comptes-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const nom = $("comptes-nom").value.trim();
        if (!etat.comptes.length && !confirm("Dès ce premier compte, tout le monde devra se connecter, ce poste compris.\n\nNotez bien le mot de passe du gérant. Continuer ?")) return;
        envoyer("POST", "/api/comptes", { nom, mot_de_passe: $("comptes-mot").value, admin: $("comptes-admin").checked }, `Compte « ${nom} » enregistré.`);
        $("comptes-mot").value = "";
    });
    $("comptes-liste").addEventListener("click", (e) => {
        const nom = e.target.dataset.retirer;
        if (nom && confirm(`Retirer le compte « ${nom} » ?`)) envoyer("DELETE", `/api/comptes?nom=${encodeURIComponent(nom)}`, undefined, `Compte « ${nom} » retiré.`);
    });
}
