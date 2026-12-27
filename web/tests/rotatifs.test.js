/**
 * Tests des rotatifs (js/features/rotatifs.js), de la fenêtre des
 * nouveautés (js/ui/nouveautes.js) et du tutoriel (js/ui/tutoriel.js).
 * Marques et numéros fictifs.
 */

import { jest } from '@jest/globals';
import { readFileSync } from 'fs';
import { installerServeurFactice, attendreEcritures, appelsVers } from './helpers/serveur-factice.js';

const AUJ = new Date(2026, 11, 8);   // 8 décembre 2026

let serveur;
async function charger(chemin, documents = {}) {
    localStorage.clear();
    jest.resetModules();
    serveur = installerServeurFactice({ documents });
    const api = await import('../js/core/api.js');
    await api.chargerEtat();
    return import(chemin);
}

describe('rotatifs', () => {
    let rot;
    beforeEach(async () => {
        document.body.innerHTML = `<div id="rotatifs-alerts-container" class="hidden"></div>`;
        rot = await charger('../js/features/rotatifs.js', {
            rotatifs: { items: [
                { id: 'a', type: 'turbine', marque: 'Marque A', serie: 'S1', cabinet: 'Cabinet 1', revision: '2026-12-01' },
                { id: 'b', type: 'ca_rouge', marque: 'Marque B', serie: 'S2', cabinet: 'Cabinet 2', revision: '2026-12-20' },
                { id: 'c', type: 'ca_bleu', marque: 'Marque C', serie: 'S3', cabinet: 'Cabinet 4', revision: '2027-06-01' },
                { id: 'd', type: 'moteur', marque: 'Marque D', serie: 'S4', cabinet: 'Cabinet 5', revision: '2026-11-01', etat: 'hors_service' }
            ] }
        });
    });

    test('la normalisation corrige les valeurs inconnues', () => {
        const r = rot.normaliserRotatif({ type: 'xx', etat: 'zz', achat: '12/03/2026', marque: '  M  ' });
        expect(r).toMatchObject({ type: 'turbine', etat: 'service', achat: '', marque: 'M', reparations: [] });
        expect(rot.normaliserRotatifs(null)).toEqual({ items: [] });
    });

    test('statut de révision : dépassée, dans 14 jours, plus tard, hors service', () => {
        const items = rot.normaliserRotatifs({ items: [
            { revision: '2026-12-07' }, { revision: '2026-12-22' }, { revision: '2026-12-23' },
            { revision: '2026-12-07', etat: 'hors_service' }, {}
        ] }).items;
        expect(items.map(r => rot.statutRevision(r, AUJ))).toEqual(['retard', 'bientot', 'ok', null, null]);
    });

    test('jours avant une date et garantie', () => {
        expect(rot.joursAvant('2026-12-08', AUJ)).toBe(0);
        expect(rot.joursAvant('2026-12-01', AUJ)).toBe(-7);
        expect(rot.joursAvant('', AUJ)).toBeNull();
        expect(rot.sousGarantie({ garantie: '2026-12-08' }, AUJ)).toBe(true);
        expect(rot.sousGarantie({ garantie: '2026-12-07' }, AUJ)).toBe(false);
        expect(rot.dateFR('2026-03-05')).toBe('05/03/2026');
    });

    test('une réparation fait passer en réparation, son retour remet en service', () => {
        const r = rot.normaliserRotatif({ marque: 'M', serie: 'S' });
        rot.enregistrerReparation(r, { id: 'x', envoi: '2026-12-01', raison: 'Bruit' });
        expect(r.etat).toBe('reparation');
        rot.enregistrerReparation(r, { id: 'x', envoi: '2026-12-01', retour: '2026-12-08', raison: 'Bruit' });
        expect(r.etat).toBe('service');
        expect(r.reparations).toHaveLength(1);
        expect(r.reparations[0].raison).toBe('Bruit');
    });

    test('un rotatif hors service revenu de réparation reste hors service', () => {
        const r = rot.normaliserRotatif({ etat: 'hors_service' });
        rot.enregistrerReparation(r, { envoi: '2026-12-01', retour: '2026-12-02' });
        expect(r.etat).toBe('hors_service');
    });

    test('alertes : seuls les rotatifs à réviser, hors service exclus', () => {
        const ids = rot.rotatifsEnAlerte(rot.normaliserRotatifs(serveur.documents.rotatifs).items, AUJ).map(r => r.id);
        expect(ids).toEqual(['a', 'b']);
    });

    test('le bouton d\'alerte de l\'accueil apparaît', () => {
        jest.useFakeTimers({ now: AUJ, doNotFake: ['setTimeout', 'nextTick', 'setImmediate'] });
        rot.verifierAlertesRotatifs();
        const zone = document.getElementById('rotatifs-alerts-container');
        expect(zone.classList.contains('hidden')).toBe(false);
        expect(zone.textContent).toContain('Révision rotatifs (2)');
        jest.useRealTimers();
    });

    test('les cabinets sont ceux des fauteuils', () => {
        expect(rot.CABINETS).toEqual(['Cabinet 1', 'Cabinet 2', 'Cabinet 4', 'Cabinet 5', 'Salle de chirurgie']);
    });
});

describe('rotatifs : formulaire', () => {
    const MARKUP = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
        .match(/<div id="rotatifs-overlay"[\s\S]*?(?=<!-- ============ NOUVEAUTÉS)/)[0]
        + `<div id="rotatifs-alerts-container"></div>`;

    test('ajout puis réparation enregistrés en base', async () => {
        document.body.innerHTML = MARKUP;
        const rot = await charger('../js/features/rotatifs.js', { rotatifs: { items: [] } });
        rot.initRotatifs();
        rot.ouvrirRotatifs('Cabinet 2');
        document.getElementById('rotatifs-ajouter').click();
        expect(document.getElementById('rot-cabinet').value).toBe('Cabinet 2');
        document.getElementById('rot-marque').value = 'Marque Z';
        document.getElementById('rot-serie').value = 'Z-001';
        document.getElementById('rot-rep-envoi').value = '2026-12-01';
        document.getElementById('rot-rep-raison').value = 'Spray bouché';
        document.getElementById('rot-rep-form').dispatchEvent(new Event('submit', { cancelable: true }));
        await attendreEcritures();
        const puts = appelsVers(serveur, 'PUT', '/api/documents/rotatifs');
        const item = puts.at(-1).corps.items[0];
        expect(item).toMatchObject({ marque: 'Marque Z', serie: 'Z-001', cabinet: 'Cabinet 2', etat: 'reparation' });
        expect(item.reparations[0].raison).toBe('Spray bouché');
    });
});

describe('saisie pendant qu\'un autre poste modifie la même fiche', () => {
    test('rotatif : la réparation notée par l\'autre poste n\'est pas écrasée', async () => {
        document.body.innerHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
            .match(/<div id="rotatifs-overlay"[\s\S]*?(?=<!-- ============ NOUVEAUTÉS)/)[0]
            + `<div id="rotatifs-alerts-container"></div>`;
        const item = { id: 'a', type: 'turbine', marque: 'Marque A', serie: 'S1', cabinet: 'Cabinet 1' };
        const rot = await charger('../js/features/rotatifs.js', { rotatifs: { items: [item] } });
        const api = await import('../js/core/api.js');
        window.alert = jest.fn();
        rot.initRotatifs();
        rot.ouvrirRotatifs('Cabinet 1');
        document.querySelector('[data-modifier="a"]').click();
        // l'autre poste note une réparation ; l'état est rechargé ici
        const autre = rot.normaliserRotatifs({ items: [{ ...item, reparations: [{ id: 'r1', envoi: '2026-12-01', raison: 'Spray bouché' }] }] });
        api.setDocument('rotatifs', autre);
        document.getElementById('rot-note').value = 'Rangé tiroir 2';
        document.getElementById('rot-form').dispatchEvent(new Event('submit', { cancelable: true }));

        expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('autre poste'));
        expect(api.getDocument('rotatifs').items[0].reparations).toHaveLength(1);
        expect(document.getElementById('rot-reparations').textContent).toContain('Spray bouché');   // fiche rechargée
    });

    test('lunettes VR : la date saisie par l\'autre poste n\'est pas écrasée', async () => {
        document.body.innerHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
            .match(/<div id="vr-overlay"[\s\S]*?(?=<!-- ============ NOUVEAUTÉS)/)[0]
            + '<div id="vr-alerts-container" class="hidden"></div><div id="vr-carte-statut"></div>';
        const paire = { id: 'p1', nom: 'Casque 1', fin: '2027-01-31', alerte: 30, note: '' };
        const vr = await charger('../js/features/lunettes-vr.js', { lunettes_vr: { items: [paire] } });
        const api = await import('../js/core/api.js');
        window.alert = jest.fn();
        vr.initLunettes();
        vr.ouvrirLunettes();
        api.setDocument('lunettes_vr', { items: [{ ...paire, fin: '2028-01-31' }] });   // licence renouvelée ailleurs
        document.getElementById('vr-note').value = 'Chargeur dans le tiroir';
        document.getElementById('vr-form').dispatchEvent(new Event('submit', { cancelable: true }));

        expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('autre poste'));
        expect(api.getDocument('lunettes_vr').items[0].fin).toBe('2028-01-31');
        expect(document.getElementById('vr-fin').value).toBe('2028-01-31');
    });
});

describe('nouveautés', () => {
    test('la version affichée concorde avec Cargo.toml et package.json', async () => {
        const n = await import('../js/ui/nouveautes.js');
        const cargo = readFileSync(new URL('../../rust/tooth/Cargo.toml', import.meta.url), 'utf8').match(/^version = "(.+)"/m)[1];
        const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
        expect(n.VERSION_ACTUELLE).toBe(cargo);
        expect(n.VERSION_ACTUELLE).toBe(pkg);
    });

    test('la fenêtre s\'affiche une fois par version', async () => {
        const n = await import('../js/ui/nouveautes.js');
        expect(n.doitAfficher(null)).toBe(true);
        expect(n.doitAfficher('1.0.0')).toBe(true);
        expect(n.doitAfficher(n.VERSION_ACTUELLE)).toBe(false);
    });

    test('le texte est échappé', async () => {
        const n = await import('../js/ui/nouveautes.js');
        expect(n.changementsHtml({ changements: [{ type: 'nouveau', titre: '<b>', texte: 'a & b' }] }))
            .toContain('&lt;b&gt;');
    });
});

describe('tutoriel', () => {
    test('chaque chapitre a un titre, des étapes et une astuce', async () => {
        const t = await import('../js/ui/tutoriel.js');
        for (const c of t.CHAPITRES) {
            expect(c.titre && c.intro && c.astuce).toBeTruthy();
            expect(c.etapes.length).toBeGreaterThan(0);
        }
    });

    test('les éléments montrés existent dans la page', async () => {
        const t = await import('../js/ui/tutoriel.js');
        document.body.innerHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
        for (const c of t.CHAPITRES.filter(c => c.cible)) {
            expect(document.querySelector(c.cible)).not.toBeNull();
        }
    });
});

describe('lunettes VR', () => {
    test('statut de licence selon le délai d\'alerte choisi', async () => {
        const vr = await charger('../js/features/lunettes-vr.js', { lunettes_vr: { items: [] } });
        const [a, b, c, d] = vr.normaliserLunettes({ items: [
            { fin: '2026-12-07', alerte: 30 }, { fin: '2027-01-07', alerte: 30 },
            { fin: '2027-01-08', alerte: 30 }, { fin: '' }
        ] }).items;
        expect([a, b, c, d].map(l => vr.statutLicence(l, AUJ))).toEqual(['expiree', 'bientot', 'ok', null]);
        expect(vr.lunettesEnAlerte([a, b, c, d], AUJ)).toEqual([a, b]);
    });

    test('valeurs corrigées : délai par défaut, borné, nom par défaut', async () => {
        const vr = await charger('../js/features/lunettes-vr.js');
        const [x, y] = vr.normaliserLunettes({ items: [{ alerte: 'abc' }, { alerte: 9999, nom: ' Casque 1 ' }] }).items;
        expect(x).toMatchObject({ alerte: 30, nom: 'Lunettes VR', fin: '' });
        expect(y).toMatchObject({ alerte: 365, nom: 'Casque 1' });
    });

    test('enregistrement depuis la fenêtre et alerte sur l\'accueil', async () => {
        document.body.innerHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
            .match(/<div id="vr-overlay"[\s\S]*?(?=<!-- ============ NOUVEAUTÉS)/)[0]
            + '<div id="vr-alerts-container" class="hidden"></div><div id="vr-carte-statut"></div>';
        const vr = await charger('../js/features/lunettes-vr.js', { lunettes_vr: { items: [] } });
        vr.initLunettes();
        vr.ouvrirLunettes();
        const fin = new Date(); fin.setDate(fin.getDate() + 10);
        const p = n => String(n).padStart(2, '0');
        document.getElementById('vr-fin').value = `${fin.getFullYear()}-${p(fin.getMonth() + 1)}-${p(fin.getDate())}`;
        document.getElementById('vr-alerte').value = '15';
        document.getElementById('vr-form').dispatchEvent(new Event('submit', { cancelable: true }));
        await attendreEcritures();
        const puts = appelsVers(serveur, 'PUT', '/api/documents/lunettes_vr');
        expect(puts.at(-1).corps.items[0]).toMatchObject({ nom: 'Lunettes VR', alerte: 15 });
        expect(document.getElementById('vr-alerts-container').textContent).toContain('Licence lunettes VR');
        expect(document.getElementById('vr-carte-statut').textContent).toContain('dans 10 j');
    });
});
