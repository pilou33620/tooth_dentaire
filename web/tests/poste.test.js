/**
 * Ce poste : qui l'utilise et sa pièce par défaut (js/ui/poste.js).
 */
import { jest } from '@jest/globals';
import { USERS } from '../js/core/constants.js';
import { CLE_POSTE, lirePoste, espacesParPriorite, initPoste } from '../js/ui/poste.js';
import { installerServeurFactice } from './helpers/serveur-factice.js';

const MARKUP = `
    <button id="bj-poste"></button>
    <div id="poste-overlay" class="hidden">
        <form id="poste-form">
            <input id="poste-qui"><datalist id="poste-prenoms"></datalist>
            <select id="poste-piece"></select>
        </form>
    </div>
`;

beforeEach(() => {
    localStorage.clear();
    installerServeurFactice({});
    document.body.innerHTML = MARKUP;
});

test('rien de choisi : aucun changement, les espaces gardent leur ordre', () => {
    expect(lirePoste()).toEqual({ qui: '', piece: '' });
    expect(espacesParPriorite()).toEqual(USERS);
});

test('la pièce du poste passe en premier, les autres restent proposées', () => {
    localStorage.setItem(CLE_POSTE, JSON.stringify({ qui: 'Léa', piece: 'Cabinet 2' }));
    const ordre = espacesParPriorite();
    expect(ordre[0]).toBe('Cabinet 2');
    expect([...ordre].sort()).toEqual([...USERS].sort());
});

test('une pièce inconnue ou un stockage abîmé sont ignorés', () => {
    localStorage.setItem(CLE_POSTE, JSON.stringify({ qui: 'Léa', piece: 'Pièce supprimée' }));
    expect(lirePoste()).toEqual({ qui: 'Léa', piece: '' });
    localStorage.setItem(CLE_POSTE, '{pas du json');
    expect(lirePoste()).toEqual({ qui: '', piece: '' });
});

test("à l'ouverture : fenêtre pré-remplie, « Commencer » retient le choix et met la pastille à jour", () => {
    localStorage.setItem(CLE_POSTE, JSON.stringify({ qui: 'Léa', piece: 'Cabinet 1' }));
    initPoste();
    const $ = id => document.getElementById(id);
    expect($('poste-overlay').classList.contains('hidden')).toBe(false);
    expect([$('poste-qui').value, $('poste-piece').value]).toEqual(['Léa', 'Cabinet 1']);
    $('poste-qui').value = ' Inès ';
    $('poste-piece').value = 'Salle de chir';
    $('poste-form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(lirePoste()).toEqual({ qui: 'Inès', piece: 'Salle de chir' });
    expect($('poste-overlay').classList.contains('hidden')).toBe(true);
    expect($('bj-poste').textContent).toBe('👤 Inès · 📍 Salle de chir');
});
