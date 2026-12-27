/**
 * Alerte de l'accueil quand la base n'est plus sauvegardée (js/ui/alerte-sauvegarde.js).
 */

import { texteAlerteSauvegarde } from '../js/ui/alerte-sauvegarde.js';

const MAINTENANT = new Date(2026, 11, 28, 9).getTime();

test('sauvegarde récente : pas d\'alerte', () => {
    expect(texteAlerteSauvegarde({ derniere: { date: '2026-12-27T08:30:12' } }, MAINTENANT)).toBe('');
    expect(texteAlerteSauvegarde({ derniere: { date: '2026-12-25T10:00:00' } }, MAINTENANT)).toBe('');   // 2 jours et 23 h
});

test('3 jours sans sauvegarde, ou aucune : alerte', () => {
    expect(texteAlerteSauvegarde({ derniere: { date: '2026-12-24T08:30:12' } }, MAINTENANT)).toContain('depuis 4 jours');
    expect(texteAlerteSauvegarde({ derniere: null }, MAINTENANT)).toContain('Aucune sauvegarde');
});
