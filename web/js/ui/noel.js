"use strict";

/* ============================================================
   Thème de Noël

   Guirlande lumineuse, neige qui tombe, sapin et tas de neige dans les
   coins, bonnet sur le bouton des réglages, compte à rebours avant Noël,
   salutations de fête et traîneau du Père Noël qui traverse le ciel une
   fois par heure. Le fond « Paysage » se décore aussi (js/ui/paysage.js).

   Réglage « Thème de saison » (Réglages › Apparence, propre au poste) :
   automatique du 1er décembre au 6 janvier, toujours, ou jamais.
   Le thème est posé sur <html data-bj-theme="noel"> ; le CSS fait le reste.
   ============================================================ */

import { majPaysage } from './paysage.js';

export const THEMES = ["auto", "noel", "aucun"];

/** Du 1er décembre au 6 janvier (Épiphanie) inclus. */
export function periodeNoel(date) {
    const m = date.getMonth(), j = date.getDate();
    return m === 11 || (m === 0 && j <= 6);
}

/** "noel" si le thème doit s'afficher, "" sinon. */
export function themeActif(choix, date) {
    return choix === "noel" || (choix === "auto" && periodeNoel(date)) ? "noel" : "";
}

/** Salutation des jours de fête (24-25 décembre, 1er janvier), sinon null. */
export function salutationNoel(date, nom = "") {
    const m = date.getMonth(), j = date.getDate();
    const n = (nom || "").trim();
    const avecNom = mot => n ? `${mot}, ${n}` : mot;
    if (m === 11 && (j === 24 || j === 25)) return `${avecNom("Joyeux Noël")} 🎄`;
    if (m === 0 && j === 1) return `${avecNom("Bonne année")} ✨`;
    return null;
}

/** "Noël dans 17 jours", "Noël demain", ou null après le 24 décembre. */
export function decompteNoel(date) {
    if (date.getMonth() !== 11 || date.getDate() >= 25) return null;
    const reste = 25 - date.getDate();
    return reste === 1 ? "🎅 Noël demain" : `🎅 Noël dans ${reste} jours`;
}

/** Délai (ms) avant le prochain passage du traîneau : l'heure suivante, à une minute au hasard. */
export function delaiTraineau(date, hasard = Math.random()) {
    const fin = new Date(date);
    fin.setHours(date.getHours() + 1, 0, 0, 0);
    return (fin - date) + Math.floor(Math.min(Math.max(hasard, 0), 0.999) * 3600000);
}

/* ---------------- Décor ---------------- */

const COULEURS = ["#ff4d5e", "#ffd23f", "#3ddc84", "#4dabff", "#ff8c42"];

function guirlande() {
    // Tracée une fois pour les écrans jusqu'à 3840 px : festons de 120 px, trois ampoules chacun
    let d = "M0 6", ampoules = "";
    for (let i = 0; i < 32; i++) {
        const x = i * 120;
        d += ` Q${x + 60} 34 ${x + 120} 6`;
        [1 / 6, 1 / 2, 5 / 6].forEach((t, k) => {
            const bx = x + 120 * t, by = 6 + 56 * t * (1 - t) + 2;
            const c = COULEURS[(i * 3 + k) % COULEURS.length];
            ampoules += `<g class="bj-noel-ampoule" style="color:${c}"><rect x="${bx - 2.5}" y="${by - 3}" width="5" height="4" fill="#3a3a3a"/>`
                + `<ellipse cx="${bx}" cy="${by + 6}" rx="4.5" ry="7" fill="${c}"/></g>`;
        });
    }
    return `<svg class="bj-noel-guirlande" width="3840" height="46" viewBox="0 0 3840 46"><path d="${d}"/>${ampoules}</svg>`;
}

function sapin() {
    const boules = [[75, 62, 0], [58, 92, 1], [95, 88, 3], [48, 124, 2], [82, 118, 4], [108, 128, 0], [66, 148, 3]]
        .map(([x, y, c]) => `<circle class="bj-noel-ampoule" style="color:${COULEURS[c]}" cx="${x}" cy="${y}" r="5" fill="${COULEURS[c]}"/>`).join("");
    return `<svg class="bj-noel-sapin" viewBox="0 0 150 190">`
        + `<rect x="68" y="160" width="14" height="18" fill="#6b4226"/>`
        + `<path d="M75 22 L118 80 H98 L130 122 H106 L140 164 H10 L44 122 H20 L52 80 H32 Z" fill="#1f7a4d"/>`
        + `<path d="M75 22 L118 80 H98 L130 122 H106 L140 164 H75 Z" fill="#17643e"/>`
        + `<path d="M40 98 Q75 112 112 96 M30 140 Q75 156 124 138" stroke="#ffd27a" stroke-width="2" fill="none" opacity=".8"/>`
        + boules
        + `<path class="bj-noel-etoile" d="M75 6 l4.5 9.5 10.5 1.2 -7.8 7 2.2 10.3 -9.4 -5.3 -9.4 5.3 2.2 -10.3 -7.8 -7 10.5 -1.2Z" fill="#ffd23f"/>`
        + `<rect x="96" y="166" width="26" height="20" rx="2" fill="#d62839"/><rect x="107" y="166" width="4" height="20" fill="#ffd23f"/>`
        + `<rect x="26" y="170" width="22" height="16" rx="2" fill="#4dabff"/><rect x="35" y="170" width="4" height="16" fill="#fff"/></svg>`;
}

function congere(cote) {
    return `<svg class="bj-noel-congere bj-noel-congere-${cote}" viewBox="0 0 280 56" preserveAspectRatio="none">`
        + `<path d="M0 22 C40 4 90 6 130 18 C180 30 230 34 280 56 H0Z" fill="rgba(255,255,255,.92)"/>`
        + `<path d="M0 36 C60 26 120 34 200 46 C230 50 260 54 280 56 H0Z" fill="rgba(222,234,246,.95)"/></svg>`;
}

function traineau() {
    const renne = x => `<ellipse cx="${x + 15}" cy="34" rx="13" ry="5.5"/><path d="M${x + 24} 32 L${x + 31} 22 L${x + 34} 24 L${x + 28} 34Z"/><ellipse cx="${x + 34}" cy="21" rx="5" ry="3"/>`
        + `<path d="M${x + 31} 19 l-3 -8 M${x + 29.5} 15 l-4 -1 M${x + 33} 18 l1 -8 M${x + 33.5} 14 l3 -2 M${x + 24} 37 l8 6 M${x + 22} 38 l5 8 M${x + 6} 37 l-8 6 M${x + 8} 38 l-5 8" fill="none" stroke-width="1.8" stroke-linecap="round"/>`;
    const paillettes = [-24, -16, -9, -3].map((x, i) =>
        `<circle class="bj-noel-paillette" cx="${x}" cy="${40 - i * 1.5}" r="${1 + i * .3}" fill="#ffd23f"/>`).join("");
    return `<div class="bj-noel-traineau"><svg viewBox="-30 0 230 60" fill="currentColor" stroke="currentColor">`
        + `<g stroke="none">${paillettes}</g>`
        + `<path d="M10 40 H62 Q68 40 68 33 V27 H56 V33 H24 Q16 33 12 27 Z" stroke="none"/>`
        + `<path d="M4 48 H64 Q74 48 76 40 M18 40 l-2 8 M54 40 l2 8" fill="none" stroke-width="2.4" stroke-linecap="round"/>`
        + `<circle cx="27" cy="25" r="7" stroke="none"/>`
        + `<rect x="38" y="15" width="13" height="15" rx="5" stroke="none"/><circle cx="45" cy="11" r="4.2" stroke="none"/>`
        + `<path d="M41 9 L47 2 L50 9Z" fill="#d62839" stroke="none"/><circle cx="47" cy="2" r="1.6" fill="#fff" stroke="none"/>`
        + `<path d="M70 35 L100 34 M114 34 L150 34" fill="none" stroke-width="1"/>`
        + `${renne(96)}${renne(146)}<circle cx="184.5" cy="21.5" r="2" fill="#ff4d5e" stroke="none"/></svg></div>`;
}

function flocons() {
    let html = "";
    for (let i = 0; i < 45; i++) {
        const taille = 6 + Math.random() * 12;
        html += `<span class="bj-noel-flocon" style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${taille.toFixed(0)}px;`
            + `animation-duration:${(9 + Math.random() * 12).toFixed(1)}s;animation-delay:-${(Math.random() * 20).toFixed(1)}s;`
            + `--derive:${(Math.random() * 80 - 40).toFixed(0)}px;opacity:${(.5 + Math.random() * .45).toFixed(2)}">${i % 3 ? "•" : "❄"}</span>`;
    }
    return html;
}

/* ---------------- Activation ---------------- */

let minuterie = null;

function planifierTraineau(doc) {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
        faireVolerTraineau(doc);
        planifierTraineau(doc);
    }, delaiTraineau(new Date()));
}

/** Lance une traversée du traîneau (aussi utile pour l'essayer). */
export function faireVolerTraineau(doc = document) {
    const t = doc.querySelector("#bj-noel .bj-noel-traineau");
    if (!t) return false;
    t.classList.remove("vol");
    void t.offsetWidth;   // relance l'animation même si elle vient de se jouer
    t.classList.add("vol");
    return true;
}

function majDecompte(theme, date, doc) {
    const el = doc.getElementById("bj-noel-decompte");
    if (!el) return;
    const texte = theme ? decompteNoel(date) : null;
    if (el.textContent !== (texte || "")) el.textContent = texte || "";
    el.classList.toggle("hidden", !texte);
}

/**
 * Pose ou retire le thème selon le réglage et la date. Appelé à chaque seconde par l'horloge :
 * ne touche à la page que si quelque chose change. Renvoie le thème actif ("noel" ou "").
 */
export function majTheme(choix, date = new Date(), doc = document) {
    const racine = doc.documentElement;
    const theme = themeActif(choix, date);
    majDecompte(theme, date, doc);
    if ((racine.dataset.bjTheme || "") === theme) return theme;

    let calque = doc.getElementById("bj-noel");
    if (theme) {
        racine.dataset.bjTheme = theme;
        if (!calque) {
            calque = doc.createElement("div");
            calque.id = "bj-noel";
            calque.setAttribute("aria-hidden", "true");
            calque.innerHTML = guirlande() + congere("g") + congere("d") + sapin() + flocons() + traineau();
            doc.body.insertBefore(calque, doc.getElementById("app"));
        }
        planifierTraineau(doc);
    } else {
        delete racine.dataset.bjTheme;
        if (calque) calque.remove();
        clearTimeout(minuterie);
        minuterie = null;
    }
    majPaysage(doc);
    return theme;
}
