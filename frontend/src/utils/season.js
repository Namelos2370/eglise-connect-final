// Thème de saison : s'active tout seul autour des fêtes, puis se désactive.
//  - 15 → 25 décembre : « noel »      - 26 → 31 décembre : « fin »      - 1er → 6 janvier : « an »
// Aperçu : ouvrir le site avec ?noel=1 (force Noël) ou ?noel=0 (coupe le thème) ; retenu pour l'onglet.

export function seasonPhase(date = new Date()) {
  try {
    const q = new URLSearchParams(window.location.search).get('noel');
    if (q === '1' || q === '0') sessionStorage.setItem('noelPreview', q);
    const forced = sessionStorage.getItem('noelPreview');
    if (forced === '1') return 'noel';
    if (forced === '0') return null;
  } catch (e) { /* stockage indisponible : on suit la date */ }
  const m = date.getMonth() + 1, d = date.getDate();
  if (m === 12 && d >= 15 && d <= 25) return 'noel';
  if (m === 12 && d >= 26) return 'fin';
  if (m === 1 && d <= 6) return 'an';
  return null;
}

export const SEASON_TEXT = {
  noel: { icon: '🎄', text: 'Joyeux Noël à toute la communauté Église Connect !', link: '/feed', cta: 'Voir les versets de Noël' },
  fin: { icon: '✨', text: 'Merci pour cette année avec vous : que Dieu couronne l’année qui vient.', link: '/feed', cta: 'Lire le fil' },
  an: { icon: '🎆', text: 'Bonne et heureuse année ! Que Dieu bénisse chacun de vos jours.', link: '/feed', cta: 'Lire le fil' },
};
