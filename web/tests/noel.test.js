/**
 * Tests du thème de Noël (js/ui/noel.js) : période, salutations, compte à rebours,
 * passage du traîneau, pose et retrait du décor, paysage décoré et réglage.
 */

import fs from 'fs';
import { THEMES, periodeNoel, themeActif, salutationNoel, decompteNoel, delaiTraineau, majTheme, faireVolerTraineau } from '../js/ui/noel.js';
import { decor, dessinerPaysage } from '../js/ui/paysage.js';
import { normaliserOptions, majHorloge } from '../js/ui/bonjourr.js';

const jour = (m, j, h = 10, min = 0) => new Date(2026, m, j, h, min);

beforeEach(() => {
    document.body.innerHTML = '<div id="bj-paysage"></div><div id="app"><span id="bj-noel-decompte" class="hidden"></span><h1 id="bj-salutation"></h1></div>';
    majTheme('aucun', jour(5, 1));
});

describe('période et réglage', () => {
    test('du 1er décembre au 6 janvier inclus', () => {
        expect(periodeNoel(jour(10, 30))).toBe(false);
        expect(periodeNoel(jour(11, 1))).toBe(true);
        expect(periodeNoel(jour(11, 31))).toBe(true);
        expect(periodeNoel(jour(0, 6))).toBe(true);
        expect(periodeNoel(jour(0, 7))).toBe(false);
    });

    test('automatique, toujours ou jamais', () => {
        expect(themeActif('auto', jour(11, 8))).toBe('noel');
        expect(themeActif('auto', jour(6, 14))).toBe('');
        expect(themeActif('noel', jour(6, 14))).toBe('noel');
        expect(themeActif('aucun', jour(11, 25))).toBe('');
    });

    test('le réglage est automatique par défaut et refuse les valeurs inconnues', () => {
        expect(THEMES).toEqual(['auto', 'noel', 'aucun']);
        expect(normaliserOptions({}).theme).toBe('auto');
        expect(normaliserOptions({ theme: 'noel' }).theme).toBe('noel');
        expect(normaliserOptions({ theme: 'halloween' }).theme).toBe('auto');
    });

    test('la page propose les trois choix dans Réglages › Apparence', () => {
        const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
        const select = html.match(/<select id="bj-opt-theme"[\s\S]*?<\/select>/)[0];
        expect([...select.matchAll(/value="(\w+)"/g)].map(m => m[1])).toEqual(THEMES);
        expect(html).toContain('id="bj-noel-decompte"');
    });
});

describe('salutations et compte à rebours', () => {
    test('Joyeux Noël les 24 et 25, Bonne année le 1er janvier, rien sinon', () => {
        expect(salutationNoel(jour(11, 24))).toBe('Joyeux Noël 🎄');
        expect(salutationNoel(jour(11, 25), " l'équipe ")).toBe("Joyeux Noël, l'équipe 🎄");
        expect(salutationNoel(jour(0, 1))).toBe('Bonne année ✨');
        expect(salutationNoel(jour(11, 23))).toBeNull();
    });

    test('compte à rebours jusqu\'au 24 décembre', () => {
        expect(decompteNoel(jour(11, 8))).toBe('🎅 Noël dans 17 jours');
        expect(decompteNoel(jour(11, 24))).toBe('🎅 Noël demain');
        expect(decompteNoel(jour(11, 25))).toBeNull();
        expect(decompteNoel(jour(0, 3))).toBeNull();
    });

    test('l\'horloge affiche la salutation de fête seulement avec le thème', () => {
        majHorloge(jour(11, 24, 19, 15), normaliserOptions({ theme: 'auto' }));
        expect(document.getElementById('bj-salutation').textContent).toBe('Joyeux Noël 🎄');
        majHorloge(jour(11, 24, 19, 15), normaliserOptions({ theme: 'aucun' }));
        expect(document.getElementById('bj-salutation').textContent).toBe('Bonsoir');
    });
});

describe('traîneau', () => {
    test('passe dans l\'heure suivante, à une minute au hasard', () => {
        const d = jour(11, 8, 10, 30);
        expect(delaiTraineau(d, 0)).toBe(30 * 60000);
        expect(delaiTraineau(d, 0.5)).toBe(60 * 60000);
        expect(delaiTraineau(d, 1)).toBeLessThan(90 * 60000);
    });
});

describe('pose et retrait du décor', () => {
    test('le thème pose le calque, le compte à rebours, puis les retire', () => {
        expect(majTheme('auto', jour(11, 8))).toBe('noel');
        expect(document.documentElement.dataset.bjTheme).toBe('noel');
        const calque = document.getElementById('bj-noel');
        expect(calque.getAttribute('aria-hidden')).toBe('true');
        expect(calque.nextElementSibling.id).toBe('app');   // derrière l'application
        expect(calque.querySelectorAll('.bj-noel-flocon').length).toBeGreaterThan(0);
        expect(calque.querySelector('.bj-noel-guirlande')).not.toBeNull();
        expect(calque.querySelector('.bj-noel-sapin')).not.toBeNull();
        const decompte = document.getElementById('bj-noel-decompte');
        expect(decompte.textContent).toBe('🎅 Noël dans 17 jours');
        expect(decompte.classList.contains('hidden')).toBe(false);

        expect(faireVolerTraineau()).toBe(true);
        expect(calque.querySelector('.bj-noel-traineau').classList.contains('vol')).toBe(true);

        // Appelé à chaque seconde : le calque n'est pas recréé
        majTheme('auto', jour(11, 8, 10, 1));
        expect(document.getElementById('bj-noel')).toBe(calque);

        expect(majTheme('auto', jour(0, 7))).toBe('');
        expect(document.documentElement.dataset.bjTheme).toBeUndefined();
        expect(document.getElementById('bj-noel')).toBeNull();
        expect(decompte.classList.contains('hidden')).toBe(true);
        expect(faireVolerTraineau()).toBe(false);
    });

    test('le fond Paysage se redessine avec ses décorations', () => {
        document.documentElement.dataset.bjFond = 'paysage';
        document.documentElement.dataset.bjPhase = 'jour';
        majTheme('noel', jour(6, 14));
        expect(document.querySelector('#bj-paysage .bj-p-noel')).not.toBeNull();
        majTheme('aucun', jour(6, 14));
        expect(document.querySelector('#bj-paysage .bj-p-noel')).toBeNull();
        delete document.documentElement.dataset.bjFond;
    });
});

describe('paysage de Noël', () => {
    test('neige au sol et sur le toit, même par beau temps', () => {
        const d = decor('jour', 'clair', null, true);
        expect(d.noel).toBe(true);
        expect(d.toitEnneige).toBe(true);
        expect(d.collines).toEqual(decor('jour', 'neige').collines);
        expect(decor('jour', 'clair').noel).toBe(false);
    });

    test('guirlande, sapins et bonhomme de neige seulement avec le thème', () => {
        expect(dessinerPaysage(decor('nuit', 'clair', null, true))).toContain('bj-p-noel');
        expect(dessinerPaysage(decor('nuit', 'clair'))).not.toContain('bj-p-noel');
    });
});
