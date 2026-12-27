"use strict";

/* ============================================================
   Gestion Scannette Code-Barre
   ============================================================ */

import { USERS } from '../core/constants.js';
import { loadDB, findStockEntry } from '../core/database.js';
import { matchesBarcode, parseBarcodes, prefixeCodeBarre } from '../core/utils.js';
import { getDocument, setDocument, pret } from '../core/api.js';

// Réglages > Scan code-barres : part du code qui doit être identique (document partagé entre postes)
const CLE_REGLAGES_SCAN = "reglages_scan";
const lirePourcentage = () => {
    const n = Number(getDocument(CLE_REGLAGES_SCAN, {})?.pourcentage);
    return Number.isFinite(n) ? Math.min(100, Math.max(10, n)) : 50;
};
const champSeuil = document.getElementById("scan-opt-pourcentage");
if (champSeuil) {
    pret.then(() => { champSeuil.value = lirePourcentage(); });
    champSeuil.addEventListener("change", () => {
        const n = Number(champSeuil.value);
        if (!Number.isFinite(n) || n < 10 || n > 100) { champSeuil.value = lirePourcentage(); return; }
        setDocument(CLE_REGLAGES_SCAN, { pourcentage: Math.round(n) });
    });
}

let barcodeBuffer = "";
let lastKeyTime = 0;

document.addEventListener("keydown", (e) => {
    // Si l'utilisateur tape manuellement dans un champ, on laisse faire (la douchette tapera directement dedans)
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
        return;
    }
    // Saisie en cours (import de facture, fiche, lots, transfert) : un scan hors d'un champ
    // fermait la fenêtre et tout ce qui y était saisi
    if (document.querySelector("#import-overlay:not(.hidden), #edit-overlay:not(.hidden), #lot-move-overlay:not(.hidden), #transfer-overlay:not(.hidden)")) {
        return;
    }

    const currentTime = Date.now();

    if (e.key === "Enter") {
        // L'Enter de fin de scan est traité AVANT tout test de délai : certaines
        // douchettes l'envoient plus de 100 ms après le dernier caractère, et le
        // buffer était alors vidé juste avant, faisant perdre le scan en silence.
        if (barcodeBuffer.length > 0) {
            e.preventDefault();
            traiterCodeBarre(barcodeBuffer);
            barcodeBuffer = "";
        }
    } else if (e.key.length === 1) { // Caractère normal (pas Shift, Ctrl...)
        // Une scannette tape très vite (généralement < 50 ms par caractère) :
        // au-delà de 100 ms entre deux caractères, c'était une frappe humaine.
        if (currentTime - lastKeyTime > 100) {
            barcodeBuffer = "";
        }
        barcodeBuffer += e.key;
    }

    lastKeyTime = currentTime;
});

function traiterCodeBarre(code) {
    let codeNettoye = code.trim();
    if (!codeNettoye) return;

    const db = loadDB();

    // 0. A-t-on un produit dont l'une des ref_scannette correspond ?
    const prod = db.produits.find(p => matchesBarcode(p.ref_scannette, codeNettoye));
    if (prod) {
        codeNettoye = prod.reference; // On bascule sur la référence interne
    }

    const placardOverlay = document.getElementById("placard-overlay");
    document.getElementById("filter-scannette").value = "";

    // Code inconnu : on propose les articles dont le code commence pareil (autres lots)
    if (!prod) {
        const prefixe = prefixeCodeBarre(codeNettoye, db.produits.flatMap(p => parseBarcodes(p.ref_scannette)), lirePourcentage());
        if (prefixe) {
            if (placardOverlay.classList.contains("hidden")) {
                fermerModales();
                window.openPlacard?.("TOUS");
            }
            document.getElementById("filter-ref").value = "";
            document.getElementById("filter-scannette").value = prefixe;
            window.filterPlacardTable?.();
            return;
        }
    }

    if (!placardOverlay.classList.contains("hidden")) {
        // Un placard est déjà ouvert : on filtre simplement par cette référence
        document.getElementById("filter-ref").value = codeNettoye;
        if (typeof window.filterPlacardTable === "function") {
            window.filterPlacardTable();
        }
    } else {
        // Aucun placard n'est ouvert. On cherche où est le produit.
        let foundUser = null;

        // 1. On cherche en priorité si un emplacement a du stock
        for (const u of USERS) {
            const entry = findStockEntry(db, codeNettoye, u);
            if (entry && entry.quantite > 0) {
                foundUser = u;
                break;
            }
        }

        // 2. Sinon, a-t-il au moins une entrée de stock (même vide) quelque part ?
        if (!foundUser) {
            for (const u of USERS) {
                const entry = findStockEntry(db, codeNettoye, u);
                if (entry) {
                    foundUser = u;
                    break;
                }
            }
        }

        // 3. Par défaut, s'il est totalement inconnu, on ouvre "Commun"
        if (!foundUser) {
            foundUser = "Commun";
        }

        fermerModales();

        // Ouvrir le placard avec la recherche pré-remplie
        if (typeof window.openPlacard === "function") {
            window.openPlacard(foundUser, codeNettoye);
        }
    }
}

function fermerModales() {
    for (const id of ["user-overlay", "msg-overlay", "alerts-overlay", "import-overlay"]) {
        document.getElementById(id).classList.add("hidden");
    }
}
