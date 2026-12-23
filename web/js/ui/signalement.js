"use strict";

/* ============================================================
   Signaler un bug / proposer une idée (Réglages)

   Le serveur le publie dans un salon Discord : message court + fichier
   avec les journaux (rust/tooth/src/signalements.rs). Sans internet ou sans
   webhook (saisi ici, sur le poste serveur seulement), il le garde
   et le renvoie plus tard. Infos du poste et journal du navigateur
   (js/journal.js) sont joints.
   ============================================================ */

import { api } from '../core/api.js';

const $ = (id) => document.getElementById(id);

function afficherEtat(texte) {
    const zone = $("signalement-etat");
    if (zone) zone.textContent = texte;
}

function decrireEtat(etat) {
    if (!etat.en_attente) return "";
    return etat.webhook_configure
        ? `${etat.en_attente} signalement(s) en attente d'envoi (pas d'internet ?).`
        : `${etat.en_attente} signalement(s) en attente : l'envoi vers Discord n'est pas encore réglé sur le poste serveur.`;
}

function afficher(etat) {
    $("signalement-webhook")?.classList.toggle("hidden", !etat.webhook_modifiable);
    const champ = $("signalement-webhook-saisie");
    if (champ) champ.placeholder = etat.webhook_configure ? "Webhook enregistré (coller une autre adresse pour le changer)" : "https://discord.com/api/webhooks/…";
    afficherEtat(decrireEtat(etat));
}

async function rafraichir() {
    try {
        afficher(await api("GET", "/api/signalements"));
    } catch (e) {
        afficherEtat(e.message);
    }
}

async function enregistrerWebhook() {
    const champ = $("signalement-webhook-saisie");
    try {
        const etat = await api("POST", "/api/signalements/webhook", { webhook: champ.value });
        champ.value = "";
        afficher(etat);
        afficherEtat((etat.webhook_configure ? "✅ Webhook Discord enregistré. " : "Webhook Discord retiré. ") + decrireEtat(etat));
    } catch (err) {
        afficherEtat("❌ " + err.message);
    }
}

/** Ce qui aide à comprendre un bug : poste, widgets, réglages et erreurs récentes. */
export function journaux(doc = document) {
    const widgets = [...doc.querySelectorAll(".bj-widget")].map(el => {
        const r = el.getBoundingClientRect();
        const masque = el.classList.contains("bj-widget-masque") ? " masqué" : "";
        return `${el.dataset.widget} ${Math.round(r.width)}x${Math.round(r.height)}${masque}`;
    });
    const local = cle => { try { return localStorage.getItem(cle) || "-"; } catch (e) { return "?"; } };
    return [
        `Navigateur : ${navigator.userAgent}`,
        `Écran : ${screen.width}x${screen.height}, fenêtre ${innerWidth}x${innerHeight}, zoom ${devicePixelRatio}`,
        `Adresse : ${location.href}`,
        `Widgets : ${widgets.join(", ") || "aucun"}`,
        `Apparence : ${local("bj-apparence")}`,
        `Positions : ${local("ui-positions")}`,
        "",
        typeof window.lireJournal === "function" ? window.lireJournal() : "(journal indisponible)"
    ].join("\n");
}

function basculerFormulaire(ouvert) {
    $("signalement-form")?.classList.toggle("hidden", !ouvert);
    $("signalement-ouvrir")?.classList.toggle("hidden", ouvert);
    if (ouvert) $("signalement-description")?.focus();
}

async function envoyer(e) {
    e.preventDefault();
    const bouton = $("signalement-envoyer");
    bouton.disabled = true;
    try {
        const r = await api("POST", "/api/signalements", {
            type: $("signalement-type").value,
            description: $("signalement-description").value,
            auteur: $("signalement-auteur").value,
            journaux: journaux()
        });
        $("signalement-description").value = "";
        basculerFormulaire(false);
        afficherEtat(r.envoye
            ? "✅ Merci ! Le signalement a bien été envoyé."
            : "✅ Merci ! Le signalement est enregistré ; il partira dès que possible.");
    } catch (err) {
        afficherEtat("❌ " + err.message);
    } finally {
        bouton.disabled = false;
    }
}

async function envoyerBase() {
    if (!confirm("Envoyer une copie de la base de données (stock, historique, équipe) dans le salon Discord ?")) return;
    const bouton = $("signalement-base-envoyer");
    bouton.disabled = true;
    afficherEtat("⏳ Copie de la base et envoi sur Discord… (peut prendre quelques minutes)");
    try {
        const r = await api("POST", "/api/signalements/base", {});
        const mo = (r.taille / 1048576).toFixed(1).replace(".", ",");
        afficherEtat(r.parties > 1
            ? `✅ Base envoyée sur Discord en ${r.parties} morceaux (${mo} Mo).`
            : `✅ Base envoyée sur Discord (${mo} Mo).`);
    } catch (err) {
        afficherEtat("❌ " + err.message);
    } finally {
        bouton.disabled = false;
    }
}

export function initSignalement() {
    if (!$("signalement-form")) return;
    $("signalement-ouvrir").addEventListener("click", () => basculerFormulaire(true));
    $("signalement-annuler").addEventListener("click", () => basculerFormulaire(false));
    $("signalement-form").addEventListener("submit", envoyer);
    $("signalement-webhook-enregistrer")?.addEventListener("click", enregistrerWebhook);
    $("signalement-base-envoyer")?.addEventListener("click", envoyerBase);
    $("btn-settings")?.addEventListener("click", rafraichir);
    rafraichir();
}
