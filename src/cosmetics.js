// Cosmétiques débloqués avec les lotus dorés (total sur tous les niveaux).
// name : [français, anglais] ; need : nombre de lotus nécessaires.
(function (CX) {
  'use strict';

  CX.COSMETICS = {
    raft: [
      { id: 'classic', name: ['Classique', 'Classic'], need: 0, base: '#ff7b2e', stripe: '#ffffff' },
      { id: 'mint', name: ['Menthe', 'Mint'], need: 1, base: '#4fd1a5', stripe: '#ffffff' },
      { id: 'paw', name: ['Pattounes', 'Paws'], need: 2, base: '#d7263d', stripe: '#fffaf0' },
      { id: 'navy', name: ['Marine', 'Navy'], need: 6, base: '#2a5caa', stripe: '#ffd60a' },
      { id: 'melon', name: ['Pastèque', 'Watermelon'], need: 10, base: '#3fa34d', stripe: '#ff5f6d' },
      { id: 'candy', name: ['Bonbon', 'Candy'], need: 14, base: '#ff8fc8', stripe: '#ffffff' },
      { id: 'rainbow', name: ['Arc-en-ciel', 'Rainbow'], need: 20, base: '#ffffff', stripe: ['#ff5a5a', '#ffd84a', '#6bdc7a', '#5ab4ff'] },
      { id: 'gold', name: ['Or', 'Gold'], need: 30, base: '#f5c400', stripe: '#fff4c2' },
    ],
    hat: [
      { id: 'none', name: ['Aucun', 'None'], need: 0, icon: '—' },
      { id: 'cap', name: ['Casquette', 'Cap'], need: 1, icon: '🧢' },
      { id: 'bucket', name: ['Bob de pêcheur', 'Fishing hat'], need: 5, icon: '🎣' },
      { id: 'straw', name: ['Chapeau de paille', 'Straw hat'], need: 8, icon: '👒' },
      { id: 'tophat', name: ['Haut-de-forme', 'Top hat'], need: 12, icon: '🎩' },
      { id: 'cowboy', name: ['Chapeau de cowboy', 'Cowboy hat'], need: 16, icon: '🤠' },
      { id: 'crown', name: ['Couronne', 'Crown'], need: 3, icon: '👑' },
      { id: 'lotus', name: ['Lotus doré', 'Golden lotus'], need: 30, icon: '✿' },
    ],
    // pelage de Brutus (gardé sous la clé « frog » pour ne pas toucher au moteur)
    frog: [
      { id: 'green', name: ['Brutus', 'Brutus'], need: 0, body: '#f6b40e', dark: '#8b4a1f', pale: '#ffe08a' },
      { id: 'blue', name: ['Chocolat', 'Chocolate'], need: 1, body: '#8b4a1f', dark: '#4a2410', pale: '#e0b07a' },
      { id: 'pink', name: ['Dalmatien', 'Dalmatian'], need: 2, body: '#fffaf0', dark: '#1a1020', pale: '#ffffff' },
      { id: 'gold', name: ['Os doré', 'Golden bone'], need: 3, body: '#f5c400', dark: '#b8860b', pale: '#fff1b8' },
    ],
  };

  CX.DEFAULT_COSMETICS = { raft: 'classic', hat: 'none', frog: 'green' };

  CX.cosmetic = function (kind, id) {
    const list = CX.COSMETICS[kind];
    return list.find((c) => c.id === id) || list[0];
  };

  CX.cosName = function (c) {
    return c.name[CX.lang === 'en' ? 1 : 0];
  };
})(window.CX);
