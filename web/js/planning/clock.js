"use strict";

/* ============================================================
   Horloge temps réel
   ============================================================ */

export function getWeekNumber(d) {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

/**
 * Numéro qui fait alterner le planning des binômes : pair = « Semaine A », impair = « Semaine B ».
 * Il avance de 1 chaque lundi, sans jamais repartir à 1 : en 2026 c'est le numéro de semaine, puis
 * 54, 55… Avec le numéro ISO, la semaine 53 de 2026 et la 1 de 2027, impaires toutes les deux,
 * donnaient le même planning deux semaines de suite.
 * (Même calcul dans html/cabinet-dentaire.html.)
 */
export function numeroAlternance(d) {
    const jour = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
    const lundi = jour - (d.getDay() + 6) % 7;
    return (lundi - Date.UTC(2025, 11, 29) / 86400000) / 7 + 1;   // lundi 29/12/2025 : semaine 1 de 2026
}

export function updateClock() {
    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    document.getElementById("clock").textContent =
        `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const dateDisplay = document.getElementById("date-display");
    if (dateDisplay) {
        const weekNo = getWeekNumber(now);
        dateDisplay.textContent = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} , Semaine ${weekNo}`;
        // Mise à jour du module binômes si la semaine a changé ou au premier appel
        const currentDayOfWeek = now.getDay();
        if (!window.lastWeekNo || window.lastWeekNo !== weekNo || window.lastDay !== currentDayOfWeek) {
            window.lastWeekNo = weekNo;
            window.lastDay = currentDayOfWeek;
            if (typeof window.updateTeamPlanning === "function") {
                window.updateTeamPlanning(numeroAlternance(now));
            }
        }
    }
}
