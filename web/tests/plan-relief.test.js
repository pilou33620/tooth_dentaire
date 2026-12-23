/**
 * Plan en relief : les pièces gardent leurs nœuds (écouteurs, classes d'alerte),
 * les murs sont extrudés, les étiquettes à plat laissent place aux pastilles.
 */
import fs from 'fs';
import path from 'path';
import { mettreEnRelief } from '../js/ui/plan-relief.js';

beforeEach(() => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const debut = html.indexOf('<div id="plan-container"');
    const fin = html.indexOf('</svg>', debut) + 6;
    document.body.innerHTML = html.slice(debut, fin) + '</div>';
});

test('les pièces sont déplacées, pas recréées, et restent cliquables', () => {
    const svg = document.querySelector('#plan-container svg');
    const avant = [...svg.querySelectorAll('.piece')];
    const clics = [];
    avant.forEach(p => p.addEventListener('click', () => clics.push(p.dataset.nom)));
    mettreEnRelief(svg);
    const apres = [...svg.querySelectorAll('.piece')];
    expect(apres).toEqual(avant);
    apres.find(p => p.dataset.nom === 'Cabinet 1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clics).toEqual(['Cabinet 1']);
    expect(document.querySelector('#plan-container .piece[data-nom="Cabinet 4"]')).not.toBeNull();
});

test('murs en relief, verre devant, pastilles à la place des étiquettes ; une seule fois', () => {
    const svg = document.querySelector('#plan-container svg');
    mettreEnRelief(svg);
    expect(svg.querySelectorAll('.mur-dessus')).toHaveLength(27);   // 4 murs extérieurs + 23 cloisons
    expect(svg.querySelectorAll('.verre')).toHaveLength(2);
    expect(svg.querySelector('.etiquette')).toBeNull();
    expect([...svg.querySelectorAll('.pill text')].map(t => t.textContent)).toContain('Chirurgie');
    expect(document.getElementById('plan-container').classList).toContain('plan-relief');
    const n = svg.querySelectorAll('*').length;
    mettreEnRelief(svg);
    expect(svg.querySelectorAll('*').length).toBe(n);
});
