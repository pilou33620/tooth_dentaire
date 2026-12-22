"use strict";

/* ============================================================
   Ce poste : qui l'utilise, et sa pièce par défaut

   Petite fenêtre à l'ouverture de l'outil. Ce n'est qu'un choix par défaut,
   propre à CE poste (navigateur) : rien d'autre ne change, tous les espaces
   et tout l'outil restent accessibles. La pièce passe en tête là où l'outil
   choisissait un espace tout seul (placard, nouveau produit, scan).
   ============================================================ */

import { USERS } from '../core/constants.js';
import { escapeHtml } from '../core/utils.js';
import { prenomsDuPlanning } from '../features/checklist.js';
import { compteConnecte, initComptes, seDeconnecter } from './comptes.js';

export const CLE_POSTE = "poste";

const $ = (id) => document.getElementById(id);

/** { qui, piece } de ce poste ; "" si rien n'est choisi ou si la pièce n'existe plus.
    Avec des comptes (lien public), « qui » est le compte connecté. */
export function lirePoste() {
    try {
        const p = JSON.parse(localStorage.getItem(CLE_POSTE)) || {};
        return {
            qui: compteConnecte()?.nom || (typeof p.qui === "string" ? p.qui.trim().slice(0, 40) : ""),
            piece: USERS.includes(p.piece) ? p.piece : ""
        };
    } catch (e) {
        return { qui: compteConnecte()?.nom || "", piece: "" };
    }
}

function ecrirePoste(poste) {
    try { localStorage.setItem(CLE_POSTE, JSON.stringify(poste)); } catch (e) { /* stockage indisponible */ }
}

/** Les espaces, la pièce de ce poste en premier : c'est là que l'outil cherche d'abord. */
export function espacesParPriorite(piece = lirePoste().piece) {
    return piece ? [piece, ...USERS.filter(u => u !== piece)] : [...USERS];
}

/** Pastille de l'accueil : rappelle le choix, un clic pour le changer. */
function afficherPastille() {
    const pastille = $("bj-poste");
    if (!pastille) return;
    const { qui, piece } = lirePoste();
    pastille.textContent = [qui && `👤 ${qui}`, piece && `📍 ${piece}`].filter(Boolean).join(" · ") || "👤 Qui / quelle pièce ?";
}

export function ouvrirPoste() {
    const { qui, piece } = lirePoste();
    $("poste-prenoms").innerHTML = prenomsDuPlanning().map(n => `<option value="${escapeHtml(n)}"></option>`).join("");
    $("poste-piece").innerHTML = `<option value="">Aucune (comme avant)</option>`
        + USERS.map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join("");
    $("poste-qui").value = qui;
    $("poste-qui").readOnly = Boolean(compteConnecte());      // le nom est celui du compte
    $("poste-deconnexion")?.classList.toggle("hidden", !compteConnecte());
    $("poste-piece").value = piece;
    $("poste-overlay").classList.remove("hidden");
    (compteConnecte() ? $("poste-piece") : $("poste-qui")).focus();
}

export async function initPoste() {
    if (!$("poste-form")) return;
    await initComptes();
    $("poste-deconnexion")?.addEventListener("click", seDeconnecter);
    $("poste-form").addEventListener("submit", (e) => {
        e.preventDefault();
        ecrirePoste({ qui: $("poste-qui").value.trim(), piece: $("poste-piece").value });
        $("poste-overlay").classList.add("hidden");
        afficherPastille();
    });
    $("bj-poste")?.addEventListener("click", ouvrirPoste);
    afficherPastille();
    ouvrirPoste();      // à chaque ouverture, pré-rempli avec le dernier choix : un clic suffit
}
