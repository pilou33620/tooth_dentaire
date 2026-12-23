/* ============================================================
   Plan du cabinet en relief (rendu « J » de la maquette du 23/12/2026) :
   vue isométrique, murs extrudés, murs de devant bas en verre, noms en
   pastilles, ambiance soir fixe (couleurs : css/style.css, .plan-relief).
   Les pièces (.piece[data-nom]) sont DÉPLACÉES, pas recréées : leurs
   écouteurs de clic et les classes d'alerte (mire, fauteuil) restent valables.
   ============================================================ */

const NS = "http://www.w3.org/2000/svg";
const MI = "matrix(0.866 0.5 -0.866 0.5 0 0)";
const P3 = (x, y, z) => `${((x - y) * .866).toFixed(1)},${((x + y) * .5 - z).toFixed(1)}`;
const iso = (x, y) => [+((x - y) * .866).toFixed(1), +((x + y) * .5 - 6).toFixed(1)];
const quad = (a, b, c, d, cls) => `<polygon class="${cls}" points="${a} ${b} ${c} ${d}"/>`;

// Nom court et centre (unités du plan) des pièces qui portent une pastille
const NOMS = {
    "Cabinet 5": ["Cabinet 5", 180, 185], "Zone stérilisation (Sté)": ["Sté", 452, 198],
    "Zone panoramique (Pano)": ["Pano", 645, 198], "Cabinet 1": ["Cabinet 1", 834, 203],
    "Couloir transversal": ["Couloir", 180, 370], "Salle d'attente": ["Attente", 165, 552],
    "Salle de repos": ["Repos", 165, 829], "Accueil": ["Accueil", 515, 520],
    "Salle de chirurgie": ["Chirurgie", 834, 552], "Cabinet 4": ["Cabinet 4", 497, 796],
    "Cabinet 2": ["Cabinet 2", 801, 831],
};

/* Petits dessins d'appareils vus de dessus (boîte 100×100, centrés) */
const D = {
    fauteuil: () => `<rect class="corps" x="-46" y="-4" width="16" height="30" rx="4" fill="#e9eef2" stroke="#7d8b97" stroke-width="2"/>
    <rect class="corps" x="-17" y="-46" width="34" height="18" rx="8" fill="#5fb8cf" stroke="#2c6f82" stroke-width="2"/>
    <rect class="corps" x="-22" y="-28" width="44" height="42" rx="11" fill="#7fd0e2" stroke="#2c6f82" stroke-width="2"/>
    <rect class="corps" x="-19" y="12" width="38" height="34" rx="11" fill="#7fd0e2" stroke="#2c6f82" stroke-width="2"/>
    <rect x="-30" y="-6" width="8" height="24" rx="4" fill="#2c6f82"/><rect x="22" y="-6" width="8" height="24" rx="4" fill="#2c6f82"/>
    <line x1="40" y1="20" x2="22" y2="-30" stroke="#7d8b97" stroke-width="3"/><circle cx="20" cy="-34" r="8" fill="#fff" stroke="#7d8b97" stroke-width="2"/>`,
    radio: () => `<circle cx="-34" cy="-34" r="9" fill="#d3c5e8" stroke="#7a4fbf" stroke-width="2"/>
    <path d="M-34 -34 L-4 -16 L14 2" fill="none" stroke="#7a4fbf" stroke-width="5" stroke-linecap="round"/>
    <rect class="corps" x="8" y="-4" width="22" height="22" rx="6" fill="#f1ecf8" stroke="#7a4fbf" stroke-width="2"/>`,
    autoclave: (couleur) => `<rect class="corps" x="-40" y="-40" width="80" height="80" rx="14" fill="#eef3f6" stroke="#5d7386" stroke-width="3"/>
    <circle cx="0" cy="4" r="22" fill="#cfe0ec" stroke="#5d7386" stroke-width="3"/>
    <circle cx="27" cy="-27" r="7" fill="#22a06b"/><rect x="-28" y="-32" width="30" height="7" rx="3" fill="${couleur}"/>`,
    thermo: () => `<rect class="corps" x="-40" y="-40" width="80" height="80" rx="12" fill="#eef3f6" stroke="#5d7386" stroke-width="3"/>
    <rect x="-28" y="-24" width="56" height="52" rx="8" fill="#cfe0ec"/>
    <circle cx="0" cy="2" r="16" fill="none" stroke="#2f98b4" stroke-width="3" stroke-dasharray="8 6"/>`,
    dac: () => `<rect class="corps" x="-40" y="-40" width="80" height="80" rx="12" fill="#eef3f6" stroke="#5d7386" stroke-width="3"/>
    <circle cx="0" cy="0" r="24" fill="#fff" stroke="#5d7386" stroke-width="3"/><path d="M0 -16 V16 M-16 0 H16" stroke="#2f98b4" stroke-width="4" stroke-linecap="round"/>`,
    meopa: () => `<circle class="corps" r="30" fill="#fff" stroke="#3b82c4" stroke-width="4"/><circle r="14" fill="#3b82c4"/><circle r="6" fill="#fff"/>`,
    pano: () => `<rect class="corps" x="-12" y="20" width="24" height="26" rx="5" fill="#eef3f6" stroke="#5d7386" stroke-width="2"/>
    <circle r="10" fill="#d3c5e8" stroke="#7a4fbf" stroke-width="2"/>
    <g class="pr-tourne"><path d="M-32 0 A32 32 0 0 1 32 0" fill="none" stroke="#7a4fbf" stroke-width="7" stroke-linecap="round"/>
    <rect x="-42" y="-8" width="16" height="16" rx="4" fill="#f1ecf8" stroke="#7a4fbf" stroke-width="2"/><rect x="26" y="-8" width="16" height="16" rx="4" fill="#f1ecf8" stroke="#7a4fbf" stroke-width="2"/></g>`,
    cafe: () => `<rect class="corps" x="-36" y="-30" width="50" height="60" rx="8" fill="#5b4636" stroke="#3a2a1e" stroke-width="2"/>
    <circle cx="-11" cy="0" r="10" fill="#8a6a52"/><circle cx="6" cy="-20" r="4" fill="#22a06b"/>
    <circle cx="30" cy="10" r="11" fill="#fff" stroke="#7d8b97" stroke-width="2"/><circle cx="30" cy="10" r="6" fill="#6b4226"/>
    <g fill="none" stroke="#9aa7b2" stroke-width="3" stroke-linecap="round"><path class="pr-vap" d="M26 -6 q-4 -6 0 -12"/><path class="pr-vap v2" d="M33 -6 q4 -6 0 -12"/></g>`,
    trousse: () => `<rect class="corps" x="-30" y="-24" width="60" height="48" rx="8" fill="#fff" stroke="#d93636" stroke-width="3"/><path d="M0 -12 V12 M-12 0 H12" stroke="#d93636" stroke-width="7"/>`,
    chaise: () => `<rect x="-36" y="-30" width="72" height="62" rx="14" fill="#8ccdd9" stroke="#3b8ea3" stroke-width="3"/><rect x="-36" y="-44" width="72" height="18" rx="8" fill="#3b8ea3"/>`,
    table: () => `<circle r="44" fill="#d9b48a" stroke="#8a6540" stroke-width="3"/><circle r="30" fill="none" stroke="#c49a6b" stroke-width="2"/>`,
    plante: () => `<circle r="40" fill="#9c6b45"/><g fill="#3f9b6b"><ellipse cx="0" cy="-20" rx="14" ry="22"/><ellipse cx="18" cy="8" rx="14" ry="22" transform="rotate(70 18 8)"/><ellipse cx="-18" cy="8" rx="14" ry="22" transform="rotate(-70 -18 8)"/></g>`,
};
const pi = (type, x, y, s, ...a) => `<g class="pi" transform="translate(${x} ${y}) scale(${s / 100})">${D[type](...a)}</g>`;
// shortcut: appareils dessinés en décor, sans leur état réel (cycle en cours, panne) ; à brancher sur machines.js si on veut l'afficher sur le plan
const MOBILIER = [
    pi("fauteuil", 180, 248, 92), pi("radio", 272, 86, 48),
    pi("autoclave", 372, 94, 46, "#2f98b4"), pi("autoclave", 426, 94, 46, "#22a06b"), pi("autoclave", 480, 94, 46, "#7a4fbf"), pi("thermo", 534, 94, 46),
    pi("dac", 390, 306, 42), pi("meopa", 446, 306, 34), pi("pano", 645, 88, 60),
    pi("fauteuil", 834, 262, 92), pi("radio", 922, 88, 48), pi("fauteuil", 834, 612, 92),
    pi("fauteuil", 497, 880, 80), pi("radio", 590, 676, 42), pi("fauteuil", 805, 884, 80), pi("radio", 920, 748, 42),
    pi("chaise", 72, 652, 30), pi("chaise", 108, 652, 30), pi("chaise", 144, 652, 30), pi("chaise", 180, 652, 30), pi("plante", 252, 652, 34),
    pi("cafe", 84, 744, 48), pi("trousse", 250, 742, 32), pi("table", 165, 900, 60), pi("chaise", 112, 900, 26), pi("chaise", 218, 900, 26),
].join("");
// Lumières d'ambiance (soir)
const LUEURS = `<g class="lueurs"><circle cx="452" cy="94" r="130" fill="url(#pr-lueur)"/><circle cx="834" cy="250" r="120" fill="url(#pr-lueur)" opacity=".7"/>
    <circle cx="500" cy="440" r="140" fill="url(#pr-lueur)" opacity=".6"/><circle cx="165" cy="560" r="110" fill="url(#pr-lueur)" opacity=".45"/></g>`;

const nombres = (el, ...noms) => noms.map(n => +el.getAttribute(n));
const dedans = ([x, y, w, h], [rx, ry, rw, rh]) => x >= rx && y >= ry && x + w <= rx + rw && y + h <= ry + rh;
const rectSVG = ([x, y, w, h], cls) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const fenetres = list => list.map(([x, y, w, h]) => `<rect class="fenetre-fond" x="${x}" y="${y}" width="${w}" height="${h}"/>` + (w > h
    ? `<line class="fenetre-trait" x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}"/>`
    : `<line class="fenetre-trait" x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}"/>`)).join("");

/** Hauteur d'un mur : façades de devant basses (vitrées au-dessus), extérieurs du fond hauts, cloisons à mi-hauteur. */
function hauteur([x, y, w, h]) {
    if ((y === 954 && h === 28) || (x === 954 && w === 28)) return 8;
    if ((x === 18 && w === 28) || (y === 18 && h === 28)) return 44;
    return 26;
}

/** Murs extrudés : tranches empilées tous les 2, puis le dessus de chaque mur (avec ses fenêtres) à sa hauteur. */
function relief(murs, vitres) {
    const hauteurs = murs.map(hauteur);
    let s = "";
    for (let i = 0; i < Math.max(...hauteurs); i += 2) {
        s += `<g transform="translate(0 ${-i})"><g transform="${MI}">${murs.filter((_, k) => hauteurs[k] > i).map(r => rectSVG(r, "mur-cote")).join("")}</g></g>`;
        murs.forEach((r, k) => {
            if (hauteurs[k] <= i || hauteurs[k] > i + 2) return;
            const f = vitres.filter(v => dedans(v, r) && !murs.slice(0, k).some(r2 => dedans(v, r2)));
            s += `<g transform="translate(0 ${-hauteurs[k]})"><g transform="${MI}">${rectSVG(r, "mur-dessus")}${fenetres(f)}</g></g>`;
        });
    }
    return s;
}

// Verre posé sur les deux façades basses de devant, avec un reflet
const VERRE = quad(P3(18, 982, 8), P3(982, 982, 8), P3(982, 982, 44), P3(18, 982, 44), "verre")
    + quad(P3(982, 18, 8), P3(982, 982, 8), P3(982, 982, 44), P3(982, 18, 44), "verre")
    + quad(P3(330, 982, 10), P3(420, 982, 10), P3(500, 982, 42), P3(410, 982, 42), "reflet")
    + quad(P3(982, 520, 10), P3(982, 610, 10), P3(982, 690, 42), P3(982, 600, 42), "reflet")
    + `<polyline class="verre-haut" points="${P3(18, 982, 44)} ${P3(982, 982, 44)} ${P3(982, 18, 44)}"/>`;
const socle = (dy, cls) => `<g transform="translate(0 ${dy})"><g transform="${MI}"><rect class="${cls}" x="18" y="18" width="964" height="964"/></g></g>`;

function pastilles(pieces) {
    return pieces.map(p => NOMS[p.getAttribute("data-nom")]).filter(Boolean).map(([court, cx, cy]) => {
        const [x, y] = iso(cx, cy);
        const w = court.length * 14 + 36; // shortcut: largeur estimée (le plan est caché au chargement, on ne peut pas mesurer le texte)
        return `<g class="pill" transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-21" width="${w}" height="42" rx="21"/><text y="8">${court}</text></g>`;
    }).join("");
}

const fragment = (svg, html) => {
    const g = document.createElementNS(NS, "g");
    g.innerHTML = html;
    return g;
};

/** Transforme le plan à plat de index.html en plan en relief. Sans effet s'il est déjà transformé. */
export function mettreEnRelief(svg) {
    if (!svg || svg.querySelector(".pr-sol")) return;
    const murs = [...svg.querySelectorAll("g.mur rect")].map(r => nombres(r, "x", "y", "width", "height"));
    const vitres = [...svg.querySelectorAll("rect.fenetre-fond")].map(r => nombres(r, "x", "y", "width", "height"));
    const groupePieces = svg.querySelector("#pieces");
    const pieces = [...groupePieces.querySelectorAll(".piece")];
    const comptoir = svg.querySelector(".comptoir")?.parentNode;
    const portes = svg.querySelector(".porte-battant")?.parentNode;

    // Sol : pièces, lumières, comptoir, portes et appareils, couchés en isométrique
    const sol = fragment(svg, "");
    sol.setAttribute("class", "pr-sol");
    sol.setAttribute("transform", MI);
    sol.append(groupePieces, fragment(svg, LUEURS));
    if (comptoir) sol.append(comptoir);
    if (portes) sol.append(portes);
    sol.append(fragment(svg, `<g class="mob">${MOBILIER}</g>`));

    svg.replaceChildren(
        fragment(svg, `<defs><radialGradient id="pr-lueur"><stop offset="0" stop-color="#ffcc66" stop-opacity=".6"/><stop offset="1" stop-color="#ffcc66" stop-opacity="0"/></radialGradient></defs>`
            + socle(26, "socle2") + socle(14, "socle")),
        sol,
        fragment(svg, `<g class="murs">${relief(murs, vitres)}${VERRE}</g><g>${pastilles(pieces)}</g>`),
    );
    svg.setAttribute("viewBox", "-880 -70 1760 1100");
    svg.closest(".plan-wrap")?.classList.add("plan-relief");
}
