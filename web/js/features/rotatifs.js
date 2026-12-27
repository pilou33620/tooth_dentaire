"use strict";

/* ============================================================
   Rotatifs (turbines, contre-angles, pièces à main...)

   Inventaire des instruments de chaque cabinet : marque, n° de série,
   état, achat / garantie, date de révision choisie par l'équipe et
   historique des réparations (raison du renvoi). Une révision proche
   (14 jours) ou dépassée s'affiche dans les alertes de l'accueil.
   Document "rotatifs" en base : { items: [ ... ] }
   ============================================================ */

import { getDocument, setDocument } from '../core/api.js';
import { escapeHtml } from '../core/utils.js';
import { FAUTEUILS } from '../machines/fauteuil-alert.js';

export const CLE_ROTATIFS = "rotatifs";
export const JOURS_ALERTE = 14;
export const CABINETS = FAUTEUILS.map(f => f.cabinet);

export const TYPES = {
    turbine: { nom: "Turbine", couleur: "#9aa5ad" },
    ca_rouge: { nom: "Contre-angle bague rouge", couleur: "#e53935" },
    ca_bleu: { nom: "Contre-angle bague bleue", couleur: "#1e88e5" },
    ca_vert: { nom: "Contre-angle bague verte", couleur: "#43a047" },
    piece_main: { nom: "Pièce à main droite", couleur: "#6d7c86" },
    detartreur: { nom: "Détartreur", couleur: "#8d6e63" },
    moteur: { nom: "Moteur", couleur: "#455a64" }
};

export const ETATS = {
    service: "En service",
    reparation: "En réparation",
    hors_service: "Hors service"
};

const texte = (v, max = 120) => String(v ?? "").trim().slice(0, max);
const dateIso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? v : "";

export function nouvelId(maintenant = Date.now()) {
    return maintenant.toString(36) + Math.random().toString(36).slice(2, 7);
}

export function normaliserReparation(r) {
    const d = (r && typeof r === "object") ? r : {};
    return {
        id: texte(d.id) || nouvelId(),
        envoi: dateIso(d.envoi),
        retour: dateIso(d.retour),
        raison: texte(d.raison, 300),
        reparateur: texte(d.reparateur),
        cout: texte(d.cout, 20)
    };
}

export function normaliserRotatif(r) {
    const d = (r && typeof r === "object") ? r : {};
    return {
        id: texte(d.id) || nouvelId(),
        type: TYPES[d.type] ? d.type : "turbine",
        marque: texte(d.marque),
        serie: texte(d.serie),
        cabinet: texte(d.cabinet),
        etat: ETATS[d.etat] ? d.etat : "service",
        achat: dateIso(d.achat),
        garantie: dateIso(d.garantie),
        revision: dateIso(d.revision),
        note: texte(d.note, 500),
        reparations: Array.isArray(d.reparations) ? d.reparations.map(normaliserReparation) : []
    };
}

export function normaliserRotatifs(doc) {
    const items = (doc && Array.isArray(doc.items)) ? doc.items : [];
    return { items: items.filter(r => r && typeof r === "object").map(normaliserRotatif) };
}

/** Jours entre aujourd'hui et une date "AAAA-MM-JJ" (négatif si passée), null sans date. */
export function joursAvant(iso, maintenant = new Date()) {
    if (!dateIso(iso)) return null;
    const [a, m, j] = iso.split("-").map(Number);
    const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
    return Math.round((new Date(a, m - 1, j) - auj) / 86400000);
}

export function dateFR(iso) {
    return dateIso(iso) ? iso.split("-").reverse().join("/") : "";
}

/** "retard", "bientot", "ok", ou null (pas de date, ou instrument hors service). */
export function statutRevision(r, maintenant = new Date()) {
    const j = joursAvant(r.revision, maintenant);
    if (j === null || r.etat === "hors_service") return null;
    return j < 0 ? "retard" : j <= JOURS_ALERTE ? "bientot" : "ok";
}

export function rotatifsEnAlerte(items, maintenant = new Date()) {
    return items.filter(r => ["retard", "bientot"].includes(statutRevision(r, maintenant)));
}

export function sousGarantie(r, maintenant = new Date()) {
    const j = joursAvant(r.garantie, maintenant);
    return j !== null && j >= 0;
}

/** Ajoute ou met à jour une réparation ; l'état suit : renvoyé → en réparation, revenu → en service. */
export function enregistrerReparation(rotatif, rep) {
    const propre = normaliserReparation(rep);
    const i = rotatif.reparations.findIndex(x => x.id === propre.id);
    if (i === -1) rotatif.reparations.unshift(propre); else rotatif.reparations[i] = propre;
    if (!propre.retour) rotatif.etat = "reparation";
    else if (rotatif.etat === "reparation" && !rotatif.reparations.some(x => !x.retour)) rotatif.etat = "service";
    return rotatif;
}

function lire() {
    return normaliserRotatifs(getDocument(CLE_ROTATIFS));
}

function enregistrer(doc) {
    return setDocument(CLE_ROTATIFS, doc);
}

/* ---------------- Affichage ---------------- */

let filtre = "tous";
let edition = null;   // copie du rotatif en cours de modification

const $ = id => document.getElementById(id);
const libelleJours = j => j < 0 ? `dépassée de ${-j} j` : j === 0 ? "aujourd'hui" : `dans ${j} j`;

function ligneHtml(r) {
    const st = statutRevision(r);
    const type = TYPES[r.type];
    const rev = r.revision
        ? `<span class="rot-rev rot-${st || "ok"}">Révision ${escapeHtml(dateFR(r.revision))}${st && st !== "ok" ? ` · <span class="rot-nowrap">${libelleJours(joursAvant(r.revision))}</span>` : ""}</span>`
        : `<span class="rot-rev">Pas de révision prévue</span>`;
    return `<li class="rot-ligne" data-id="${escapeHtml(r.id)}">
        <span class="rot-bague" style="background:${type.couleur}" aria-hidden="true"></span>
        <span class="rot-info">
            <span><b>${escapeHtml(type.nom)}</b> · ${escapeHtml(r.marque)}</span>
            <small>N° ${escapeHtml(r.serie || "—")}${sousGarantie(r) ? " · sous garantie" : ""}</small>
            ${rev}
        </span>
        <span class="rot-etat rot-etat-${r.etat}">${ETATS[r.etat]}</span>
        <button type="button" class="btn btn-small" data-modifier="${escapeHtml(r.id)}">Modifier</button>
    </li>`;
}

export function afficherRotatifs() {
    const zone = $("rotatifs-liste");
    if (!zone) return;
    const items = lire().items;
    const cabinets = [...CABINETS, ...new Set(items.map(r => r.cabinet).filter(c => c && !CABINETS.includes(c)))];
    const visibles = filtre === "tous" ? cabinets : [filtre];
    zone.innerHTML = visibles.map(cab => {
        const liste = items.filter(r => r.cabinet === cab);
        const enService = liste.filter(r => r.etat === "service").length;
        return `<section class="rot-cabinet">
            <h4>${escapeHtml(cab)} <small>${liste.length ? `${enService} en service sur ${liste.length}` : "aucun rotatif"}</small></h4>
            ${liste.length ? `<ul>${liste.map(ligneHtml).join("")}</ul>` : ""}
        </section>`;
    }).join("");
    const filtreEl = $("rotatifs-filtre");
    if (filtreEl) {
        filtreEl.innerHTML = `<option value="tous">Tous les cabinets</option>` +
            cabinets.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
        filtreEl.value = visibles.length === 1 ? filtre : "tous";
    }
}

/** Boutons d'alerte de l'accueil (révision proche ou dépassée). */
export function verifierAlertesRotatifs() {
    const zone = $("rotatifs-alerts-container");
    if (!zone) return;
    const alertes = rotatifsEnAlerte(lire().items);
    zone.classList.toggle("hidden", alertes.length === 0);
    zone.innerHTML = "";
    if (!alertes.length) return;
    const retard = alertes.some(r => statutRevision(r) === "retard");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${retard ? "btn-red" : "btn-orange"}`;
    btn.textContent = `⚠️ Révision rotatifs (${alertes.length})`;
    btn.title = alertes.map(r => `${TYPES[r.type].nom} ${r.marque} (${r.cabinet}) : ${dateFR(r.revision)}`).join("\n");
    btn.addEventListener("click", () => ouvrirRotatifs());
    zone.appendChild(btn);
}

export function ouvrirRotatifs(cabinet = "tous") {
    filtre = cabinet;
    fermerFormulaire();
    afficherRotatifs();
    $("rotatifs-overlay")?.classList.remove("hidden");
}

function remplirSelect(el, options, valeur) {
    el.innerHTML = options.map(([v, t]) => `<option value="${escapeHtml(v)}">${escapeHtml(t)}</option>`).join("");
    el.value = valeur;
}

function afficherReparations() {
    const liste = $("rot-reparations");
    if (!liste || !edition) return;
    liste.innerHTML = edition.reparations.length
        ? edition.reparations.map(rep => `<li data-rep="${escapeHtml(rep.id)}">
            <b>${escapeHtml(dateFR(rep.envoi) || "date ?")}</b> → ${rep.retour ? escapeHtml(dateFR(rep.retour)) : "<em>pas encore revenu</em>"}
            · ${escapeHtml(rep.raison || "raison non précisée")}
            ${rep.reparateur ? ` · ${escapeHtml(rep.reparateur)}` : ""}${rep.cout ? ` · ${escapeHtml(rep.cout)} €` : ""}
            ${rep.retour ? "" : `<button type="button" class="btn btn-small" data-retour="${escapeHtml(rep.id)}">Revenu aujourd'hui</button>`}
        </li>`).join("")
        : `<li class="rot-vide">Aucune réparation.</li>`;
}

let origine = "null";   // le rotatif tel qu'il était en base à l'ouverture de sa fiche

function ouvrirFormulaire(rotatif) {
    edition = normaliserRotatif(rotatif);
    origine = JSON.stringify(lire().items.find(r => r.id === edition.id) ?? null);
    const nouveau = !lire().items.some(r => r.id === edition.id);
    $("rot-form-titre").textContent = nouveau ? "Ajouter un rotatif" : "Modifier le rotatif";
    remplirSelect($("rot-type"), Object.entries(TYPES).map(([k, t]) => [k, t.nom]), edition.type);
    remplirSelect($("rot-cabinet"), CABINETS.map(c => [c, c]), edition.cabinet || CABINETS[0]);
    remplirSelect($("rot-etat"), Object.entries(ETATS), edition.etat);
    for (const champ of ["marque", "serie", "achat", "garantie", "revision", "note"]) $("rot-" + champ).value = edition[champ];
    $("rot-supprimer").classList.toggle("hidden", nouveau);
    $("rot-rep-form").reset();
    afficherReparations();
    $("rotatifs-liste").classList.add("hidden");
    $("rotatifs-barre").classList.add("hidden");
    $("rot-zone").classList.remove("hidden");
    $("rot-marque").focus();
}

function fermerFormulaire() {
    edition = null;
    $("rot-zone")?.classList.add("hidden");
    $("rotatifs-liste")?.classList.remove("hidden");
    $("rotatifs-barre")?.classList.remove("hidden");
}

function lireFormulaire() {
    for (const champ of ["type", "cabinet", "etat", "marque", "serie", "achat", "garantie", "revision", "note"]) {
        edition[champ] = $("rot-" + champ).value;
    }
}

/** Écrit le rotatif en cours dans la base ; false si marque ou n° de série manquent. */
function sauver() {
    lireFormulaire();
    if (!edition.marque || !edition.serie) {
        alert("Indiquez au moins la marque et le numéro de série.");
        return false;
    }
    const doc = lire();
    const i = doc.items.findIndex(r => r.id === edition.id);
    // Modifié ou supprimé depuis un autre poste pendant la saisie : ne pas écraser (une
    // réparation notée là-bas disparaissait).
    if (JSON.stringify(doc.items[i] ?? null) !== origine) {
        alert("Ce rotatif vient d'être modifié depuis un autre poste : sa fiche est rechargée. Votre saisie n'a pas été enregistrée, elle est à refaire.");
        if (i === -1) { fermerFormulaire(); afficherRotatifs(); } else ouvrirFormulaire(doc.items[i]);
        return false;
    }
    if (i === -1) doc.items.push(edition); else doc.items[i] = edition;
    enregistrer(doc);
    origine = JSON.stringify(normaliserRotatif(edition));
    $("rot-supprimer").classList.remove("hidden");
    verifierAlertesRotatifs();
    return true;
}

export function initRotatifs() {
    if (!$("rotatifs-overlay")) return;
    $("btn-rotatifs")?.addEventListener("click", () => ouvrirRotatifs());
    $("rotatifs-filtre").addEventListener("change", e => { filtre = e.target.value; afficherRotatifs(); });
    $("rotatifs-ajouter").addEventListener("click", () => ouvrirFormulaire({ cabinet: filtre === "tous" ? "" : filtre }));
    $("rotatifs-liste").addEventListener("click", e => {
        const id = e.target.closest("[data-modifier]")?.dataset.modifier;
        const r = id && lire().items.find(x => x.id === id);
        if (r) ouvrirFormulaire(r);
    });
    $("rot-annuler").addEventListener("click", fermerFormulaire);

    $("rot-form").addEventListener("submit", e => {
        e.preventDefault();
        if (!sauver()) return;
        fermerFormulaire();
        afficherRotatifs();
    });

    $("rot-supprimer").addEventListener("click", () => {
        if (!edition || !confirm("Supprimer ce rotatif et son historique de réparations ?")) return;
        const doc = lire();
        doc.items = doc.items.filter(r => r.id !== edition.id);
        enregistrer(doc);
        fermerFormulaire();
        afficherRotatifs();
        verifierAlertesRotatifs();
    });

    $("rot-rep-form").addEventListener("submit", e => {
        e.preventDefault();
        if (!edition) return;
        lireFormulaire();
        enregistrerReparation(edition, {
            envoi: $("rot-rep-envoi").value, retour: $("rot-rep-retour").value,
            raison: $("rot-rep-raison").value, reparateur: $("rot-rep-reparateur").value, cout: $("rot-rep-cout").value
        });
        $("rot-etat").value = edition.etat;
        $("rot-rep-form").reset();
        afficherReparations();
        sauver();   // une réparation notée n'est pas perdue si la fenêtre est fermée
    });

    $("rot-reparations").addEventListener("click", e => {
        const id = e.target.closest("[data-retour]")?.dataset.retour;
        const rep = id && edition?.reparations.find(x => x.id === id);
        if (!rep) return;
        lireFormulaire();
        const n = new Date();
        const p = x => String(x).padStart(2, "0");
        enregistrerReparation(edition, { ...rep, retour: `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}` });
        $("rot-etat").value = edition.etat;
        afficherReparations();
        sauver();
    });

    verifierAlertesRotatifs();
    setInterval(verifierAlertesRotatifs, 60 * 60 * 1000);   // la date change à minuit
}

if (typeof window !== "undefined") window.ouvrirRotatifs = ouvrirRotatifs;
