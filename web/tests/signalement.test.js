/**
 * Tests du formulaire « Signaler un bug / proposer une idée » (js/ui/signalement.js).
 */

import { jest } from '@jest/globals';

const MARKUP = `
    <button id="btn-settings"></button>
    <button id="signalement-ouvrir"></button>
    <form id="signalement-form" class="hidden">
        <select id="signalement-type"><option value="bug">Bug</option><option value="idee">Idée</option></select>
        <textarea id="signalement-description"></textarea>
        <input id="signalement-auteur">
        <button type="submit" id="signalement-envoyer"></button>
        <button type="button" id="signalement-annuler"></button>
    </form>
    <p id="signalement-etat"></p>
    <div class="bj-widget" data-widget="notes"></div>
    <div id="signalement-webhook" class="hidden">
        <input id="signalement-webhook-saisie">
        <button id="signalement-webhook-enregistrer"></button>
        <button id="signalement-base-envoyer"></button>
    </div>
`;

let requetes;
let reponses;

function installerFetch() {
    requetes = [];
    globalThis.fetch = async (route, options = {}) => {
        const corps = options.body ? JSON.parse(options.body) : undefined;
        requetes.push({ methode: options.method, route, corps });
        const r = reponses[`${options.method} ${route}`];
        const data = typeof r === 'function' ? r(corps) : r;
        return { ok: data.status !== 'error', status: data.status === 'error' ? 400 : 200, json: async () => data };
    };
}

const attendre = () => new Promise(r => setTimeout(r, 0));
const $ = (id) => document.getElementById(id);
const visible = (id) => !$(id).classList.contains('hidden');

async function charger(etat) {
    document.body.innerHTML = MARKUP;
    reponses = {
        'GET /api/signalements': etat,
        'POST /api/signalements': { status: 'ok', envoye: true }
    };
    installerFetch();
    jest.resetModules();
    const m = await import('../js/ui/signalement.js');
    m.initSignalement();
    await attendre();
}

test('envoi d\'un bug : le formulaire part au serveur puis se referme', async () => {
    await charger({ status: 'ok', webhook_configure: true, en_attente: 0 });
    $('signalement-ouvrir').click();
    expect(visible('signalement-form')).toBe(true);
    $('signalement-description').value = 'Le placard ne s\'ouvre plus';
    $('signalement-auteur').value = 'Léa';
    $('signalement-form').dispatchEvent(new Event('submit', { cancelable: true }));
    await attendre();
    expect(requetes.at(-1)).toEqual({ methode: 'POST', route: '/api/signalements',
        corps: { type: 'bug', description: 'Le placard ne s\'ouvre plus', auteur: 'Léa',
            journaux: expect.stringContaining('Widgets : notes 0x0') } });
    expect(visible('signalement-form')).toBe(false);
    expect($('signalement-description').value).toBe('');
    expect($('signalement-etat').textContent).toContain('bien été envoyé');
});

test('sans internet : le signalement est gardé et on le dit', async () => {
    await charger({ status: 'ok', webhook_configure: true, en_attente: 0 });
    reponses['POST /api/signalements'] = { status: 'ok', envoye: false, en_attente: 1 };
    $('signalement-ouvrir').click();
    $('signalement-description').value = 'Une idée';
    $('signalement-form').dispatchEvent(new Event('submit', { cancelable: true }));
    await attendre();
    expect($('signalement-etat').textContent).toContain('partira dès que possible');
});

test('erreur du serveur : le formulaire reste ouvert avec le message', async () => {
    await charger({ status: 'ok', webhook_configure: true, en_attente: 0 });
    reponses['POST /api/signalements'] = { status: 'error', message: 'Décrire le problème.' };
    $('signalement-ouvrir').click();
    $('signalement-form').dispatchEvent(new Event('submit', { cancelable: true }));
    await attendre();
    expect(visible('signalement-form')).toBe(true);
    expect($('signalement-etat').textContent).toContain('Décrire le problème.');
});

test('signalements en attente : on dit pourquoi (pas d\'internet ou Discord pas réglé)', async () => {
    await charger({ status: 'ok', webhook_configure: true, en_attente: 2 });
    expect($('signalement-etat').textContent).toContain("2 signalement(s) en attente d'envoi");
    await charger({ status: 'ok', webhook_configure: false, en_attente: 1 });
    expect($('signalement-etat').textContent).toContain('Discord');
    await charger({ status: 'ok', webhook_configure: false, en_attente: 0 });
    expect($('signalement-etat').textContent).toBe('');
});

test('webhook Discord : saisi sur le poste serveur seulement, jamais réaffiché', async () => {
    await charger({ status: 'ok', webhook_configure: false, en_attente: 0, webhook_modifiable: false });
    expect(visible('signalement-webhook')).toBe(false);
    await charger({ status: 'ok', webhook_configure: false, en_attente: 1, webhook_modifiable: true });
    expect(visible('signalement-webhook')).toBe(true);
    reponses['POST /api/signalements/webhook'] = { status: 'ok', webhook_configure: true, en_attente: 0, webhook_modifiable: true };
    $('signalement-webhook-saisie').value = 'https://discord.com/api/webhooks/1/abc';
    $('signalement-webhook-enregistrer').click();
    await attendre();
    expect(requetes.at(-1)).toEqual({ methode: 'POST', route: '/api/signalements/webhook', corps: { webhook: 'https://discord.com/api/webhooks/1/abc' } });
    expect($('signalement-webhook-saisie').value).toBe('');
    expect($('signalement-etat').textContent).toContain('Webhook Discord enregistré');
    reponses['POST /api/signalements/webhook'] = { status: 'error', message: 'Adresse invalide' };
    $('signalement-webhook-saisie').value = 'x';
    $('signalement-webhook-enregistrer').click();
    await attendre();
    expect($('signalement-etat').textContent).toContain('Adresse invalide');
});

test('bouton « Envoyer la base » : demande confirmation puis dit combien de morceaux sont partis', async () => {
    await charger({ status: 'ok', webhook_configure: true, en_attente: 0, webhook_modifiable: true });
    window.confirm = () => false;
    $('signalement-base-envoyer').click();
    await attendre();
    expect(requetes.some(r => r.route === '/api/signalements/base')).toBe(false);
    window.confirm = () => true;
    reponses['POST /api/signalements/base'] = { status: 'ok', envoye: true, parties: 3, taille: 20 * 1048576 };
    $('signalement-base-envoyer').click();
    await attendre();
    expect(requetes.at(-1)).toEqual({ methode: 'POST', route: '/api/signalements/base', corps: {} });
    expect($('signalement-etat').textContent).toBe('✅ Base envoyée sur Discord en 3 morceaux (20,0 Mo).');
    expect($('signalement-base-envoyer').disabled).toBe(false);
});
