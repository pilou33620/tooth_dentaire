/**
 * Tests des écritures groupées et des conflits entre postes (js/core/api.js).
 *
 * Une action de l'interface (sortie de stock + ses transactions) part en un
 * seul lot ; chaque ligne de stock porte la version lue. Si un autre poste a
 * modifié la ligne entre-temps, le serveur refuse le lot : rien n'est
 * enregistré, l'écran est rechargé et l'utilisateur est prévenu.
 */

import { jest } from '@jest/globals';
import { chargerEtat, persister, verifierRevision, maintenantServeur, MESSAGE_CONFLIT } from '../js/core/api.js';
import { loadDB } from '../js/core/database.js';
import { sortirStock, ajouterStock } from '../js/features/stock.js';
import { installerServeurFactice, attendreEcritures } from './helpers/serveur-factice.js';

function ligneStock(extra = {}) {
    return Object.assign({
        reference: 'REF1', utilisateur: 'Commun', quantite: 10,
        stock_minimum: 0, alerte_active: 0, alerte_peremption_active: 0,
        delai_peremption: 30, date_peremption: '', date_import: '',
        fournisseur: '', en_commande: 0, date_commande: '', lot: '',
        prix_unitaire_ht: 0, prix_unitaire_ttc: 0, lots_details: '[]', version: 3
    }, extra);
}

function baseDeTest(stock) {
    return {
        produits: [{ reference: 'REF1', nom: 'Gants', groupe: '', ref_scannette: '', type_stockage: 'unite', quantite_par_carton: 1 }],
        stock, transactions: [], autoclave: [], historique_prix: [], nextTxId: 1, nextAutoId: 1
    };
}

let serveur;

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
    serveur = installerServeurFactice({ base: baseDeTest([ligneStock()]) });
    window.alert = jest.fn();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await chargerEtat();
});

test('une sortie de stock part en un seul lot (stock + transaction)', async () => {
    sortirStock('REF1', 2, 'Commun');
    await attendreEcritures();
    expect(serveur.lots).toHaveLength(1);
    expect(serveur.lots[0].map(op => op.action).sort()).toEqual(['addTransaction', 'updateStockItem']);
});

test('la version lue est envoyée avec la ligne de stock', async () => {
    sortirStock('REF1', 2, 'Commun');
    await attendreEcritures();
    const maj = serveur.lots[0].find(op => op.action === 'updateStockItem');
    expect(maj.donnees.version).toBe(3);
});

test('deux actions rapprochées : la seconde envoie la version obtenue par la première', async () => {
    sortirStock('REF1', 1, 'Commun');
    await Promise.resolve();               // le premier lot part
    sortirStock('REF1', 1, 'Commun');      // calculé avant la réponse du serveur
    await attendreEcritures();
    const versions = serveur.lots.map(lot => lot.find(op => op.action === 'updateStockItem').donnees.version);
    expect(versions).toEqual([3, 4]);
    expect(loadDB().stock[0].version).toBe(5);
});

test('une ligne nouvelle est envoyée sans version (null)', async () => {
    ajouterStock('REF2', 5, { utilisateur: 'Commun' });
    await attendreEcritures();
    const maj = serveur.lots[0].find(op => op.action === 'updateStockItem');
    expect(maj.donnees.version).toBeNull();
});

test('conflit : message, données rechargées depuis le serveur', async () => {
    serveur.conflitSur = 'REF1|Commun';
    const modifiees = jest.fn();
    window.addEventListener('donnees-modifiees', modifiees);

    sortirStock('REF1', 4, 'Commun');
    expect(loadDB().stock[0].quantite).toBe(6);      // affichage optimiste
    await attendreEcritures();

    expect(window.alert).toHaveBeenCalledWith(MESSAGE_CONFLIT);
    expect(loadDB().stock[0].quantite).toBe(10);     // état du serveur
    expect(modifiees).toHaveBeenCalled();
    window.removeEventListener('donnees-modifiees', modifiees);
});

test('conflit : les écritures déjà en file sont abandonnées', async () => {
    serveur.conflitSur = 'REF1|Commun';
    sortirStock('REF1', 1, 'Commun');
    await Promise.resolve();
    const seconde = persister('addTransaction', { reference: 'REF1', utilisateur: 'Commun', type_transaction: 'SORTIE_STOCK', quantite: 1 });
    await attendreEcritures();
    expect(await seconde).toBeNull();
    expect(serveur.lots).toHaveLength(1);
});

test('les suppressions passent aussi par le lot', async () => {
    persister('deleteStockItem', 'REF1', 'Commun');
    persister('deleteProduit', 'REF1');
    await attendreEcritures();
    expect(serveur.lots[0]).toEqual([
        { action: 'deleteStockItem', donnees: { reference: 'REF1', utilisateur: 'Commun' } },
        { action: 'deleteProduit', donnees: { reference: 'REF1' } }
    ]);
});

test('une suppression porte les versions lues, avancées de nos propres écritures', async () => {
    sortirStock('REF1', 1, 'Commun');                       // version 3 -> 4 chez le serveur
    await Promise.resolve();                                // ce premier lot part
    persister('deleteStockItem', 'REF1', 'Commun', 3);
    persister('deleteProduit', 'REF1', { Commun: 3 });
    await attendreEcritures();
    const [retrait, produit] = serveur.lots.flat().filter(op => op.action.startsWith('delete'));
    expect(retrait.donnees).toEqual({ reference: 'REF1', utilisateur: 'Commun', version: 4 });
    expect(produit.donnees).toEqual({ reference: 'REF1', versions: { Commun: 4 } });
});

test('coupure : l\'écran resté sur l\'opération refusée est rechargé dès que le serveur répond', async () => {
    const vrai = global.fetch;
    global.fetch = jest.fn(async () => { throw new TypeError('Failed to fetch'); });
    sortirStock('REF1', 4, 'Commun');
    await attendreEcritures();
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining("n'a pas été enregistrée"));
    expect(loadDB().stock[0].quantite).toBe(6);      // rechargement impossible : l'écran garde la sortie refusée

    global.fetch = vrai;                             // le serveur revient : il n'a rien reçu, sa révision n'a pas bougé
    await verifierRevision();
    expect(loadDB().stock[0].quantite).toBe(10);     // sinon la même sortie, refaite, était comptée deux fois
});

test('l\'heure suivie est celle du serveur : un poste en retard de 3 minutes est recalé', async () => {
    const vrai = global.fetch;
    global.fetch = jest.fn(async () => ({ ok: true, status: 200,
        json: async () => ({ status: "ok", revision: "test-0", maintenant: Date.now() + 180000 }) }));
    await verifierRevision();
    global.fetch = vrai;
    expect(Math.abs(maintenantServeur() - Date.now() - 180000)).toBeLessThan(1000);
});

test('un état reçu pendant une écriture est écarté, puis redemandé', async () => {
    serveur.revision++;                              // un autre poste a écrit
    const vrai = global.fetch;
    const lacher = {};
    global.fetch = jest.fn(async (url, options) => {
        const reponse = await vrai(url, options);    // le serveur lit son état ici, avant notre sortie
        await new Promise(resolve => { lacher[String(url)] = resolve; });
        return reponse;
    });
    const surveillance = verifierRevision();
    await attendreEcritures();
    lacher['/api/revision']();
    await attendreEcritures();                       // /api/etat est en route
    sortirStock('REF1', 4, 'Commun');                // clic pendant le téléchargement
    await attendreEcritures();
    lacher['/api/etat']();
    await surveillance;
    expect(loadDB().stock[0].quantite).toBe(6);      // l'état d'avant le clic n'efface pas la sortie de l'écran
    lacher['/api/lot']();
    await attendreEcritures();

    global.fetch = vrai;
    serveur.appels.length = 0;
    await verifierRevision();                        // la révision connue n'a pas avancé : rechargement
    expect(serveur.appels.map(a => a.url)).toEqual(['/api/revision', '/api/etat']);
});

test('ligne écrite deux fois dans un lot : la suite part avec sa dernière version', async () => {
    const ligne = () => JSON.stringify(loadDB().stock[0]);
    persister('updateStockItem', ligne());
    persister('updateStockItem', ligne());           // deux lignes de facture, même référence
    await attendreEcritures();
    expect(loadDB().stock[0].version).toBe(4);       // le serveur factice rend « version envoyée + 1 » à chaque écriture
    sortirStock('REF1', 1, 'Commun');
    await attendreEcritures();
    expect(serveur.lots[1].find(op => op.action === 'updateStockItem').donnees.version).toBe(4);
});
