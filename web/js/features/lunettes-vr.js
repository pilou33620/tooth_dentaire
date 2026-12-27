"use strict";

/* ============================================================
   Lunettes de réalité virtuelle (Cabinet 2)

   Suivi du renouvellement de la licence : date de fin de licence et
   nombre de jours avant cette date où l'alerte doit apparaître sur
   l'accueil (choisi par l'équipe, 30 par défaut).
   Document "lunettes_vr" en base : { items: [ { id, nom, fin, alerte, note } ] }
   ============================================================ */

import { getDocument, setDocument } from '../core/api.js';
import { escapeHtml } from '../core/utils.js';
import { joursAvant, dateFR, nouvelId } from './rotatifs.js';

export const CLE_VR = "lunettes_vr";
export const ALERTE_DEFAUT = 30;

export function normaliserLunettes(doc) {
    const items = (doc && Array.isArray(doc.items)) ? doc.items : [];
    return {
        items: items.filter(l => l && typeof l === "object").map(l => {
            const alerte = Math.round(Number(l.alerte));
            return {
                id: String(l.id || nouvelId()).slice(0, 40),
                nom: String(l.nom ?? "").trim().slice(0, 120) || "Lunettes VR",
                fin: /^\d{4}-\d{2}-\d{2}$/.test(String(l.fin ?? "")) ? l.fin : "",
                alerte: Number.isFinite(alerte) && alerte >= 0 ? Math.min(alerte, 365) : ALERTE_DEFAUT,
                note: String(l.note ?? "").trim().slice(0, 500)
            };
        })
    };
}

/** "expiree", "bientot", "ok", ou null sans date de fin. */
export function statutLicence(l, maintenant = new Date()) {
    const j = joursAvant(l.fin, maintenant);
    if (j === null) return null;
    return j < 0 ? "expiree" : j <= l.alerte ? "bientot" : "ok";
}

export function lunettesEnAlerte(items, maintenant = new Date()) {
    return items.filter(l => ["expiree", "bientot"].includes(statutLicence(l, maintenant)));
}

function lire() {
    return normaliserLunettes(getDocument(CLE_VR));
}

/* ---------------- Affichage ---------------- */

const $ = id => document.getElementById(id);
let edition = null;   // id en cours de modification, null = ajout

function libelle(l) {
    const st = statutLicence(l);
    if (!st) return "Date de fin de licence à indiquer";
    const j = joursAvant(l.fin);
    if (st === "expiree") return `Licence expirée depuis le ${dateFR(l.fin)}`;
    return `Licence jusqu'au ${dateFR(l.fin)} (${j === 0 ? "aujourd'hui" : `dans ${j} j`})`;
}

export function afficherLunettes() {
    const items = lire().items;
    const liste = $("vr-liste");
    if (liste) {
        liste.innerHTML = items.length ? items.map(l => {
            const st = statutLicence(l) || "aucune";
            return `<li class="vr-ligne">
                <span><b>${escapeHtml(l.nom)}</b><small class="vr-${st}">${escapeHtml(libelle(l))}</small>
                <small>Alerte ${l.alerte} jour${l.alerte > 1 ? "s" : ""} avant${l.note ? ` · ${escapeHtml(l.note)}` : ""}</small></span>
                <button type="button" class="btn btn-small" data-modifier="${escapeHtml(l.id)}">Modifier</button>
            </li>`;
        }).join("") : `<li class="vr-ligne"><span>Aucune paire enregistrée.</span></li>`;
    }
    // Résumé sur la carte de l'appareil (Cabinet 2)
    const carte = $("vr-carte-statut");
    if (carte) {
        const alertes = lunettesEnAlerte(items);
        carte.textContent = !items.length ? "Aucune licence suivie"
            : alertes.length ? libelle(alertes[0]) : libelle(items[0]);
        carte.className = `autoclave-status vr-${statutLicence(alertes[0] || items[0] || {}) || "aucune"}`;
    }
}

export function verifierAlertesLunettes() {
    const zone = $("vr-alerts-container");
    if (!zone) return;
    const alertes = lunettesEnAlerte(lire().items);
    zone.classList.toggle("hidden", alertes.length === 0);
    zone.innerHTML = "";
    if (!alertes.length) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${alertes.some(l => statutLicence(l) === "expiree") ? "btn-red" : "btn-orange"}`;
    btn.textContent = "⚠️ Licence lunettes VR";
    btn.title = alertes.map(libelle).join("\n");
    btn.addEventListener("click", () => ouvrirLunettes());
    zone.appendChild(btn);
}

let origine = "null";   // la paire telle qu'elle était en base à l'ouverture du formulaire

function remplirFormulaire(l) {
    edition = l ? l.id : null;
    origine = JSON.stringify(l ?? null);
    $("vr-form-titre").textContent = l ? "Modifier" : "Ajouter une paire";
    $("vr-nom").value = l ? l.nom : "Lunettes VR";
    $("vr-fin").value = l ? l.fin : "";
    $("vr-alerte").value = l ? l.alerte : ALERTE_DEFAUT;
    $("vr-note").value = l ? l.note : "";
    $("vr-supprimer").classList.toggle("hidden", !l);
}

export function ouvrirLunettes() {
    afficherLunettes();
    const premier = lire().items[0];
    remplirFormulaire(premier || null);
    $("vr-overlay")?.classList.remove("hidden");
}

export function initLunettes() {
    if (!$("vr-overlay")) return;
    document.querySelectorAll("[data-ouvrir-vr]").forEach(b => b.addEventListener("click", ouvrirLunettes));
    $("vr-liste").addEventListener("click", e => {
        const id = e.target.closest("[data-modifier]")?.dataset.modifier;
        const l = id && lire().items.find(x => x.id === id);
        if (l) remplirFormulaire(l);
    });
    $("vr-ajouter").addEventListener("click", () => remplirFormulaire(null));
    $("vr-form").addEventListener("submit", e => {
        e.preventDefault();
        const doc = lire();
        const saisie = normaliserLunettes({ items: [{
            id: edition || nouvelId(), nom: $("vr-nom").value, fin: $("vr-fin").value,
            alerte: $("vr-alerte").value, note: $("vr-note").value
        }] }).items[0];
        const i = doc.items.findIndex(l => l.id === saisie.id);
        // Modifiée ou supprimée depuis un autre poste pendant la saisie : ne pas écraser
        if (JSON.stringify(doc.items[i] ?? null) !== origine) {
            alert("Cette paire vient d'être modifiée depuis un autre poste : elle est rechargée. Votre saisie n'a pas été enregistrée, elle est à refaire.");
            remplirFormulaire(doc.items[i] ?? null);
            afficherLunettes();
            return;
        }
        if (i === -1) doc.items.push(saisie); else doc.items[i] = saisie;
        setDocument(CLE_VR, doc);
        remplirFormulaire(saisie);
        afficherLunettes();
        verifierAlertesLunettes();
    });
    $("vr-supprimer").addEventListener("click", () => {
        if (!edition || !confirm("Supprimer cette paire de lunettes et sa licence ?")) return;
        const doc = lire();
        doc.items = doc.items.filter(l => l.id !== edition);
        setDocument(CLE_VR, doc);
        remplirFormulaire(null);
        afficherLunettes();
        verifierAlertesLunettes();
    });
    afficherLunettes();
    verifierAlertesLunettes();
    setInterval(verifierAlertesLunettes, 60 * 60 * 1000);   // la date change à minuit
}
