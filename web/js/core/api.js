"use strict";

/* ============================================================
   API - Communication avec le serveur (bin/tooth, Rust)

   - chargerEtat()      : charge toute la base + les documents (GET /api/etat)
   - persister(...)     : écrit une modification (file d'attente ordonnée).
                          Les écritures d'une même action (sortie de stock +
                          ses transactions...) partent en un seul lot, tout
                          ou rien ; une ligne de stock modifiée entre-temps
                          par un autre poste fait refuser le lot (conflit).
   - getDocument / setDocument : planning, tâches, dosimètres, rappels...
   - surveillance       : recharge les données quand un autre poste
                          du cabinet a modifié quelque chose.
   ============================================================ */

import { setDbCache, loadDB, findStockEntry } from './database.js';

const INTERVALLE_SURVEILLANCE = 4000; // ms

let documents = {};
// Version de chaque document lue sur le serveur : envoyée avec l'écriture, pour
// qu'il refuse (409) d'écraser ce qu'un autre poste a enregistré entre-temps.
let versionsDocuments = {};
// Incrémentée par document après un refus : ses écritures encore en file,
// calculées sur des données périmées, sont abandonnées.
const generationsDocuments = new Map();
// Écritures refusées faute de serveur (coupure, redémarrage pour mise à jour) :
// gardées et renvoyées dès qu'il répond, au lieu d'être perdues au rechargement.
const documentsEnAttente = new Map(); // cle -> { valeur, version, silencieux }
let revisionConnue = null;
// Écran resté sur une écriture refusée (serveur injoignable) : différente de toute révision du
// serveur, elle fait recharger au premier contact.
const REVISION_PERDUE = "perdue";
let fileEcriture = Promise.resolve();
let ecrituresEnCours = 0;
let resoudrePret;
// Lot en cours de constitution (écritures demandées dans la même tâche JS).
let lotCourant = null;
// Incrémentée après un échec : les lots encore en file, calculés sur des
// données périmées, sont abandonnés au lieu d'écraser l'état du serveur.
let generation = 0;
// Versions des lignes de stock que ce poste a lui-même fait évoluer :
// "ref|espace" -> Map(version envoyée -> version obtenue).
let versionsSuivies = new Map();

export const MESSAGE_CONFLIT =
    "Un autre poste vient de modifier ce produit pendant votre saisie.\n\n" +
    "Votre dernière opération n'a PAS été enregistrée, pour ne pas effacer la sienne. " +
    "Les données à jour viennent d'être rechargées : vérifiez puis recommencez.";

const MESSAGE_CONFLIT_DOCUMENT =
    "Un autre poste vient de modifier ces données pendant votre saisie.\n\n" +
    "Votre dernière modification n'a PAS été enregistrée, pour ne pas effacer la sienne. " +
    "Les données à jour viennent d'être rechargées : vérifiez puis recommencez.";

/** Résolue quand les données ont été chargées une première fois. */
export const pret = new Promise(resolve => { resoudrePret = resolve; });

function copie(valeur) {
    return valeur === undefined ? undefined : JSON.parse(JSON.stringify(valeur));
}

/** Numéro d'ordre d'une révision "demarrage-n" (null si autre démarrage). */
function numeroRevision(revision, reference) {
    if (!revision || !reference) return null;
    const [boot, n] = String(revision).split("-");
    const [bootRef] = String(reference).split("-");
    return boot === bootRef ? parseInt(n, 10) : null;
}

/** Appel JSON au serveur. Rejette avec un message lisible en cas d'erreur. */
// Écart entre l'horloge du serveur et celle de ce poste (ms), relu à chaque /api/revision.
let decalageHorloge = 0;

/**
 * L'heure du serveur : la même sur tous les postes. Un poste en retard de 3 minutes montrait
 * 8:00 pour un minuteur de 5 minutes ; un poste à la mauvaise date vidait les coches du jour.
 */
export function maintenantServeur() {
    return Date.now() + decalageHorloge;
}

export async function api(methode, route, corps, entetes = {}) {
    // X-Tooth : exigé par le serveur sur les écritures (une page d'un autre site ne peut pas l'ajouter)
    const options = { method: methode, headers: { "X-Tooth": "1", ...entetes } };
    if (corps !== undefined) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(corps);
    }
    let reponse;
    try {
        reponse = await fetch(route, options);
    } catch (e) {
        throw new Error("Serveur injoignable. Vérifiez que tooth_dentaire tourne sur le poste principal.");
    }
    let data = {};
    try {
        data = await reponse.json();
    } catch (e) {
        data = {};
    }
    if (typeof data.maintenant === "number") decalageHorloge = data.maintenant - Date.now();
    if (!reponse.ok || data.status === "error") {
        const erreur = new Error(data.message || `Erreur ${reponse.status}`);
        erreur.status = reponse.status;
        erreur.conflit = Boolean(data.conflit);
        throw erreur;
    }
    return data;
}

/**
 * Charge (ou recharge) toutes les données depuis le serveur.
 * siCalme : l'état reçu est écarté (null) si une écriture est partie pendant son
 * téléchargement : il effacerait ce clic de l'écran sans que rien ne le rétablisse.
 */
export async function chargerEtat(siCalme = false) {
    const data = await api("GET", "/api/etat");
    if (siCalme && ecrituresEnCours > 0) return null;
    setDbCache(data.base);
    versionsSuivies = new Map();
    documents = data.documents || {};
    // pas encore enregistrées : l'écran garde ces modifications
    for (const [cle, a] of documentsEnAttente) documents[cle] = copie(a.valeur);
    versionsDocuments = data.versions_documents || {};
    revisionConnue = data.revision;
    resoudrePret();
    return data;
}

/** Retient la révision renvoyée si rien d'autre n'a changé entre-temps. */
function suivreRevision(data) {
    const n = numeroRevision(data.revision, revisionConnue);
    const attendu = numeroRevision(revisionConnue, revisionConnue);
    if (n !== null && attendu !== null && n === attendu + 1) {
        revisionConnue = data.revision;
    }
}

const enc = encodeURIComponent;
const cleLigne = (d) => `${d.reference}|${d.utilisateur}`;

/** Version attendue par le serveur : celle lue, avancée de nos propres écritures. */
function versionAttendue(donnees) {
    let version = (donnees.version === undefined || donnees.version === null) ? null : donnees.version;
    const suivi = versionsSuivies.get(cleLigne(donnees));
    const vues = new Set();
    while (suivi && suivi.has(String(version)) && !vues.has(String(version))) {
        vues.add(String(version));
        version = suivi.get(String(version));
    }
    return version;
}

/** Note la nouvelle version d'une ligne écrite par ce poste. */
function retenirVersion(envoyee, resultat) {
    if (!resultat || resultat.version === undefined || !resultat.reference) return;
    const cle = cleLigne(resultat);
    if (!versionsSuivies.has(cle)) versionsSuivies.set(cle, new Map());
    versionsSuivies.get(cle).set(String(envoyee), resultat.version);
    const ligne = findStockEntry(loadDB(), resultat.reference, resultat.utilisateur);
    if (ligne && (ligne.version === undefined || ligne.version === null || ligne.version === envoyee)) {
        ligne.version = resultat.version;
    }
}

/** Après un échec : l'écran est resynchronisé sur le serveur, puis on prévient. */
async function apresEchec(e) {
    generation++;
    try {
        await chargerEtat();
        window.dispatchEvent(new CustomEvent("donnees-modifiees"));
    } catch (erreur) {
        // serveur injoignable : l'affichage garde l'opération refusée, à recharger dès qu'il répond
        revisionConnue = REVISION_PERDUE;
    }
    alert(e.conflit ? MESSAGE_CONFLIT : `Erreur de sauvegarde : ${e.message}\n\nCette opération n'a pas été enregistrée.`);
}

/** Envoie le lot constitué pendant la tâche JS qui vient de se terminer. */
function envoyerLot() {
    const ops = lotCourant;
    lotCourant = null;
    const gen = generation;
    fileEcriture = fileEcriture.then(async () => {
        try {
            if (gen !== generation) {
                ops.forEach(o => o.resolve(null));     // calculé avant un échec : abandonné
                return;
            }
            const envoyees = ops.map(o => {
                if (o.action === "updateStockItem" || (o.action === "deleteStockItem" && "version" in o.donnees)) {
                    return { ...o.donnees, version: versionAttendue(o.donnees) };
                }
                if (o.action === "deleteProduit" && o.donnees.versions) {
                    const versions = {};
                    for (const [utilisateur, version] of Object.entries(o.donnees.versions)) {
                        versions[utilisateur] = versionAttendue({ reference: o.donnees.reference, utilisateur, version });
                    }
                    return { ...o.donnees, versions };
                }
                return o.donnees;
            });
            const data = await api("POST", "/api/lot", {
                operations: ops.map((o, i) => ({ action: o.action, donnees: envoyees[i] }))
            });
            suivreRevision(data);
            const resultats = data.resultats || [];
            // Ligne écrite plusieurs fois dans le lot (deux factures, même référence) : seule sa
            // dernière version compte, sinon l'action suivante passait pour un conflit.
            const derniere = new Map();
            ops.forEach((o, i) => { if (o.action === "updateStockItem") derniere.set(cleLigne(o.donnees), i); });
            ops.forEach((o, i) => {
                if (o.action === "updateStockItem" && derniere.get(cleLigne(o.donnees)) === i) retenirVersion(envoyees[i].version, resultats[i]);
                // ligne supprimée : son suivi aussi, sinon la recréer passait pour un conflit
                if (o.action === "deleteStockItem") versionsSuivies.delete(cleLigne(o.donnees));
                if (o.action === "deleteProduit") {
                    for (const cle of [...versionsSuivies.keys()]) {
                        if (cle.startsWith(`${o.donnees.reference}|`)) versionsSuivies.delete(cle);
                    }
                }
                o.resolve({ status: "ok", revision: data.revision, ...(resultats[i] || {}) });
            });
        } catch (e) {
            console.error("Erreur d'enregistrement :", e);
            ops.forEach(o => o.resolve(null));
            await apresEchec(e);
        } finally {
            ecrituresEnCours -= ops.length;
        }
    });
}

/**
 * Persiste une modification de la base (remplace l'ancien pont Qt).
 * Les arguments JSON peuvent être passés en chaîne ou en objet.
 * Résolue avec le résultat de l'opération, ou null si elle a échoué.
 */
export function persister(action, ...args) {
    const obj = (v) => (typeof v === "string" ? JSON.parse(v) : v);
    let donnees;
    switch (action) {
        case "updateProduit":
        case "updateStockItem":
        case "addTransaction":
        case "addAutoclave":
        case "addHistoriquePrix":
            donnees = obj(args[0]);
            break;
        // version(s) lue(s) par ce poste : le serveur refuse si un autre a écrit entre-temps
        case "deleteStockItem":
            donnees = { reference: args[0], utilisateur: args[1] };
            if (args[2] !== undefined && args[2] !== null) donnees.version = args[2];
            break;
        case "deleteProduit":
            donnees = { reference: args[0] };
            if (args[1]) donnees.versions = args[1];      // { espace: version }
            break;
        default:
            console.error("Action de persistance inconnue :", action);
            return Promise.resolve(null);
    }
    if (lotCourant === null) {
        lotCourant = [];
        queueMicrotask(envoyerLot);
    }
    ecrituresEnCours++;
    return new Promise(resolve => lotCourant.push({ action, donnees, resolve }));
}

/* ---------------- Documents (planning, tâches, rappels...) ---------------- */

/** Copie du document en cache (les modifications ne sont pas enregistrées). */
export function getDocument(cle, defaut = null) {
    return cle in documents ? copie(documents[cle]) : copie(defaut);
}

/** Version du document lue sur le serveur (à retenir à l'ouverture d'un éditeur). */
export function getVersionDocument(cle) {
    return versionsDocuments[cle] ?? 0;
}

/**
 * Enregistre un document (cache local immédiat + envoi au serveur, dans l'ordre
 * des demandes). version : celle lue à l'ouverture d'un éditeur resté ouvert
 * (sinon la dernière connue). Refus ou échec : l'écran est resynchronisé sur
 * le serveur ; silencieux : sans message (écritures de fond).
 */
export function setDocument(cle, valeur, { version, silencieux = false, relance = false } = {}) {
    documents[cle] = copie(valeur);
    const gen = generationsDocuments.get(cle) || 0;
    ecrituresEnCours++;
    let lue;
    const tache = fileEcriture.then(async () => {
        try {
            if (gen !== (generationsDocuments.get(cle) || 0)) return null;   // calculée avant un refus
            lue = version ?? getVersionDocument(cle);
            const data = await api("PUT", `/api/documents/${enc(cle)}`, valeur, { "X-Version": String(lue) });
            if (data.version !== undefined) versionsDocuments[cle] = data.version;
            suivreRevision(data);
            if (documentsEnAttente.get(cle)?.valeur === valeur) documentsEnAttente.delete(cle);
            return data;
        } catch (e) {
            console.error(`Erreur d'enregistrement [${cle}] :`, e);
            if (e.status === undefined) {
                // serveur injoignable : la dernière valeur demandée sera renvoyée, avec la version lue
                // (si un autre poste a enregistré entre-temps, le serveur la refusera : conflit)
                documentsEnAttente.set(cle, { valeur, version: lue, silencieux });
                if (!silencieux && !relance) {
                    alert("Serveur injoignable : la modification est gardée sur ce poste et sera enregistrée dès qu'il répondra. Ne fermez pas cette page d'ici là.");
                }
                return null;
            }
            generationsDocuments.set(cle, gen + 1);
            try {
                await chargerEtat();
                window.dispatchEvent(new CustomEvent("donnees-modifiees"));
            } catch (erreur) {
                revisionConnue = REVISION_PERDUE;   // à recharger dès que le serveur répond
            }
            if (!silencieux) {
                alert(e.conflit ? MESSAGE_CONFLIT_DOCUMENT : `Erreur de sauvegarde : ${e.message}`);
            }
            return null;
        } finally {
            ecrituresEnCours--;
        }
    });
    fileEcriture = tache;
    return tache;
}

/* ---------------- Fichiers ---------------- */

/** Déclenche le téléchargement d'un fichier reçu en base64. */
export function telechargerBase64(nomFichier, contenuBase64, type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    const binaire = atob(contenuBase64);
    const octets = new Uint8Array(binaire.length);
    for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([octets], { type }));
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = nomFichier;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Demande un export Excel au serveur et télécharge le fichier. */
export async function exporter(type, parametres = {}) {
    const data = await api("POST", `/api/export/${type}`, parametres);
    if (data.status === "Succès" && data.contenu_base64) {
        telechargerBase64(data.nom_fichier, data.contenu_base64);
    }
    return data;
}

/* ---------------- Surveillance des autres postes ---------------- */

/** Renvoie les écritures gardées pendant une coupure (appelé quand le serveur répond de nouveau). */
/** Vrai si ce document, pas encore reçu par le serveur (injoignable), sera renvoyé tout seul. */
export function documentEnAttente(cle) {
    return documentsEnAttente.has(cle);
}

export function renvoyerEnAttente() {
    for (const [cle, a] of documentsEnAttente) {
        documentsEnAttente.delete(cle);
        setDocument(cle, a.valeur, { version: a.version, silencieux: a.silencieux, relance: true });
    }
}

export async function verifierRevision() {
    if (ecrituresEnCours > 0 || document.hidden) return;
    try {
        const data = await api("GET", "/api/revision");
        if (documentsEnAttente.size > 0) return renvoyerEnAttente();
        if (revisionConnue !== null && data.revision !== revisionConnue && ecrituresEnCours === 0) {
            if (await chargerEtat(true)) window.dispatchEvent(new CustomEvent("donnees-modifiees"));
        }
    } catch (e) {
        /* serveur momentanément injoignable : on réessaiera */
    }
}

/** Premier chargement + démarrage de la surveillance. */
export async function demarrer() {
    await chargerEtat();
    // fermer la page perdrait les modifications pas encore enregistrées
    window.addEventListener("beforeunload", (e) => {
        if (documentsEnAttente.size > 0) e.preventDefault();
    });
    setInterval(verifierRevision, INTERVALLE_SURVEILLANCE);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) verifierRevision();
    });
}

// Accès pour les scripts classiques (settings.js, animation.js)
// et les pages en iframe (carnet d'adresses, animation du cabinet).
if (typeof window !== "undefined") {
    window.api = api;
    window.getDocument = getDocument;
    window.setDocument = setDocument;
    window.getVersionDocument = getVersionDocument;
    window.exporter = exporter;
    window.donneesPretes = pret;
}
