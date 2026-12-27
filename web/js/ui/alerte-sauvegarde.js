"use strict";

/* ============================================================
   Alerte de l'accueil : sauvegarde en retard

   Le serveur copie la base une fois par jour. Si la copie échoue (disque
   plein, dossier retiré), il ne le disait que dans sa console : personne
   ne le voyait avant d'ouvrir Réglages › Sauvegardes.
   ============================================================ */

import { api } from '../core/api.js';

const RETARD_MAX_JOURS = 3;
const JOUR = 24 * 60 * 60 * 1000;

/** Texte de l'alerte, ou "" si la dernière sauvegarde a moins de 3 jours. */
export function texteAlerteSauvegarde(res, maintenant = Date.now()) {
    if (!res?.derniere) return "⚠️ Aucune sauvegarde";
    const jours = Math.floor((maintenant - new Date(res.derniere.date).getTime()) / JOUR);
    return jours >= RETARD_MAX_JOURS ? `⚠️ Pas de sauvegarde depuis ${jours} jours` : "";
}

export async function verifierSauvegarde() {
    const bouton = document.getElementById("btn-alertes-sauvegarde");
    if (!bouton) return;
    let texte;
    try {
        texte = texteAlerteSauvegarde(await api("GET", "/api/sauvegardes"));
    } catch (e) {
        return;   // serveur injoignable : on redemandera
    }
    bouton.textContent = texte;
    bouton.classList.toggle("hidden", texte === "");
}

export function initAlerteSauvegarde() {
    document.getElementById("btn-alertes-sauvegarde")
        ?.addEventListener("click", () => document.getElementById("btn-settings")?.click());
    // une minute après l'ouverture : au démarrage du serveur, la copie du jour est en cours
    setTimeout(verifierSauvegarde, 60 * 1000);
    setInterval(verifierSauvegarde, 60 * 60 * 1000);
}
