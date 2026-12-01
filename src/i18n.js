// Traductions FR / EN.
// CX.t(clé, ...valeurs) : textes de l'interface et messages du jeu.
// CX.tr(texteFrançais) : textes des niveaux (écrits en français dans src/levels).
(function (CX) {
  'use strict';

  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'fr';
  CX.lang = /^fr/i.test(nav) ? 'fr' : 'en';
  CX.setLang = (l) => { CX.lang = l === 'en' ? 'en' : 'fr'; };
  const touch = () => !!(CX.Input && CX.Input.isTouch);
  const fill = (s, args) => s.replace(/\{(\d)\}/g, (m, i) => (args[i] !== undefined ? args[i] : m));

  // [français, anglais] ; une clé « xxx@touch » remplace « xxx » sur écran tactile.
  const UI = {
    'tag': ['Brutus, une bouée, et toute la bande de Duc Moustache sur les berges !', 'Brutus, a rubber ring, and Duke Moustache\'s whole gang on the banks!'],
    'title.play': ['JOUER', 'PLAY'],
    'title.continue': ['JOUER · NIVEAU {0}', 'PLAY · LEVEL {0}'],
    'title.levels': ['Niveaux', 'Levels'],
    'lv.title': ['Niveaux', 'Levels'],
    'set.title': ['Réglages', 'Settings'],
    'set.style': ['Graphismes', 'Graphics'],
    'set.music': ['Musique', 'Music'],
    'set.sfx': ['Sons', 'Sounds'],
    'set.lang': ['Langue', 'Language'],
    'style.lowpoly': ['Low-poly', 'Low-poly'],
    'style.doux': ['Doux', 'Soft'],
    'style.cartoon': ['Cartoon', 'Cartoon'],
    'controls.keys': [
      '<span><b>Q / D</b> ou <b>← →</b> marcher</span><span><b>ESPACE</b> souffler</span><span><b>MAJ</b> gros souffle</span>' +
      '<span><b>S</b> ou <b>↓</b> sauter</span><span><b>E</b> installer le ventilo</span><span><b>F</b> l\'allumer</span>' +
      '<span><b>R</b> dernier drapeau</span><span><b>P</b> pause</span>',
      '<span><b>A / D</b> (Q / D on AZERTY) or <b>← →</b> walk</span><span><b>SPACE</b> blow</span><span><b>SHIFT</b> big blow</span>' +
      '<span><b>S</b> or <b>↓</b> hop</span><span><b>E</b> place the fan</span><span><b>F</b> turn it on</span>' +
      '<span><b>R</b> last flag</span><span><b>P</b> pause</span>',
    ],
    'controls.touch': [
      '<span><b>Joystick</b> (à gauche) : choisis où aller, la grenouille se place toute seule</span><span><b>SOUFFLER</b> (maintenir) : pousse la bouée</span>',
      '<span><b>Joystick</b> (left): choose where to go, the frog moves into place by itself</span><span><b>BLOW</b> (hold): push the ring</span>',
    ],
    'pause.title': ['Pause', 'Paused'],
    'pause.resume': ['▶ Reprendre', '▶ Resume'],
    'pause.restart': ['↺ Recommencer', '↺ Restart'],
    'pause.menu': ['Niveaux', 'Levels'],
    'fin.title': ['Arrivée !', 'Finish!'],
    'fin.replay': ['↺ Rejouer', '↺ Replay'],
    'fin.menu': ['Niveaux', 'Levels'],
    'fin.next': ['Niveau suivant ▶', 'Next level ▶'],
    'fin.back': ['Retour au menu', 'Back to menu'],
    'fin.enter': [' <small>(ENTRÉE)</small>', ' <small>(ENTER)</small>'],
    'fin.recordShort': ['Nouveau record !', 'New record!'],
    'medal.1': ['BRONZE', 'BRONZE'],
    'medal.2': ['ARGENT', 'SILVER'],
    'medal.3': ['OR', 'GOLD'],
    'fin.medalName': ['Médaille {0}', '{0} medal'],
    'fin.stats': [
      'Mouches : {0} · Crevaisons : {1}<br>Or : {2} · Argent : {3}',
      'Flies: {0} · Pops: {1}<br>Gold: {2} · Silver: {3}',
    ],
    'hud.shield': ['◈ Bouclier', '◈ Shield'],
    'hud.air': ['Souffle', 'Breath'],
    'hud.wheeze': ['ESSOUFFLÉ !', 'OUT OF BREATH!'],
    'hud.fan': ['Ventilo {0}', 'Fan {0}'],
    'hud.fanInstall': ['(E pour installer)', '(E to place it)'],
    'hud.fanInstall@touch': ['(POSER VENTILO)', '(PLACE FAN)'],
    'card.new': ['Nouveau !', 'New!'],
    'intro.level': ['NIVEAU {0}', 'LEVEL {0}'],
    'intro.bonus': ['NIVEAU BONUS', 'BONUS LEVEL'],
    'card.bonus': ['Bonus', 'Bonus'],
    'card.needLotus': ['{0} / {1} 🦴 pour l\'ouvrir', '{0} / {1} 🦴 to unlock'],
    'wd.btn': ['Garde-robe', 'Wardrobe'],
    'wd.title': ['Garde-robe', 'Wardrobe'],
    'wd.total': ['Os dorés trouvés : {0} / {1}', 'Golden bones found: {0} / {1}'],
    'wd.raft': ['Bouée', 'Ring'],
    'wd.hat': ['Chapeau', 'Hat'],
    'wd.frog': ['Pelage', 'Fur'],
    'fin.unlocked': ['Débloqué : {0} !', 'Unlocked: {0}!'],
    'fin.bonusUnlocked': ['Niveau bonus débloqué !', 'Bonus level unlocked!'],
    // Tutoriel visuel : seulement les touches (dessinées en touches de clavier) et des icônes
    'key.space': ['ESPACE', 'SPACE'],
    'key.shift': ['MAJ', 'SHIFT'],
    'ad.playing': ['Publicité…', 'Ad playing…'],
    'ad.none': ['Pas de vidéo disponible pour le moment', 'No video available right now'],
    'ad.rewardNext': ['▶ Vidéo : niveau suivant avec bouclier', '▶ Video: next level with a shield'],
    'ad.rewardReplay': ['▶ Vidéo : rejouer avec bouclier', '▶ Video: replay with a shield'],
    'msg.rewardShield': ['Bouclier offert ! Merci', 'Free shield! Thanks'],
    't.burst': ['GROS SOUFFLE', 'BIG BLOW'],
    't.blow': ['SOUFFLER', 'BLOW'],
    't.hop': ['SAUT', 'HOP'],
    't.install': ['POSER VENTILO', 'PLACE FAN'],
    't.toggle': ['VENTILO ON/OFF', 'FAN ON/OFF'],

    // Aides des niveaux qui dépendent des contrôles (jetons « @hint.xxx » dans src/levels)
    'hint.move': ['<b>←</b><b>→</b> marcher · <b>ESPACE</b> souffler', '<b>←</b><b>→</b> walk · <b>SPACE</b> blow'],
    'hint.move@touch': ['<b>JOYSTICK</b> diriger · <b>SOUFFLER</b> avancer', '<b>JOYSTICK</b> steer · <b>BLOW</b> move'],
    'hint.opposite': ['Le souffle pousse la bouée à l\'opposé : suis la flèche !', 'Your breath pushes the ring the other way: follow the arrow!'],
    'hint.burst': ['<b>↓</b> sauter · <b>MAJ</b> gros souffle', '<b>↓</b> hop · <b>SHIFT</b> big blow'],
    'hint.burst@touch': ['<b>SAUT</b> changer de côté · <b>GROS SOUFFLE</b> boost', '<b>HOP</b> switch sides · <b>BIG BLOW</b> boost'],
    'hint.fan': ['<b>E</b> poser le ventilo · <b>F</b> l\'allumer', '<b>E</b> place the fan · <b>F</b> turn it on'],
    'hint.fan@touch': ['<b>POSER VENTILO</b> puis <b>VENTILO ON/OFF</b>', '<b>PLACE FAN</b> then <b>FAN ON/OFF</b>'],
    'hint.whirl': ['Tourbillons ! <b>MAJ</b> pour t\'échapper', 'Whirlpools! <b>SHIFT</b> to break free'],
    'hint.whirl@touch': ['Tourbillons ! <b>GROS SOUFFLE</b> pour t\'échapper', 'Whirlpools! <b>BIG BLOW</b> to break free'],
    'hint.fan2': ['Ton ventilo est derrière toi : <b>F</b> pour l\'allumer', 'Your fan is behind you: <b>F</b> to turn it on'],
    'hint.fan2@touch': ['Ton ventilo est derrière toi : <b>VENTILO ON/OFF</b>', 'Your fan is behind you: <b>FAN ON/OFF</b>'],

    // Messages du jeu
    'msg.shieldLost': ['Bouclier perdu !', 'Shield lost!'],
    'msg.respawn': ['Retour au dernier drapeau', 'Back to the last flag'],
    'msg.fanInstalled@touch': ['Ventilo installé ! VENTILO ON/OFF pour l\'allumer', 'Fan placed! Tap FAN ON/OFF to turn it on'],
    'msg.fanInstalled': ['Ventilo installé ! F pour l\'allumer', 'Fan placed! Press F to turn it on'],
    'msg.noFan': ['Tu n\'as pas encore de ventilo', 'You don\'t have a fan yet'],
    'msg.placeFirst@touch': ['Installe d\'abord le ventilo avec POSER VENTILO', 'Place the fan first with PLACE FAN'],
    'msg.placeFirst': ['Installe d\'abord le ventilo avec E', 'Place the fan first with E'],
    'msg.batteryEmpty': ['Batterie vide ! Trouve une pile', 'Battery empty! Find a battery'],
    'msg.wheeze': ['Brutus tire la langue ! Laisse-toi porter', 'Brutus is panting! Let the river carry you'],
    'msg.fanDead': ['Batterie du ventilo vide !', 'Fan battery empty!'],
    'msg.noAir': ['Pas assez d\'air pour le gros souffle', 'Not enough breath for a big blow'],
    'msg.battery': ['Pile ! +50 % de batterie', 'Battery! +50% charge'],
    'msg.lotus': ['Os doré {0} / {1} !', 'Golden bone {0} / {1}!'],
    'msg.shield': ['Bulle-bouclier ! Elle encaisse un coup', 'Bubble shield! It takes one hit'],
    'msg.fanFound': ['Ventilo récupéré ! E pour l\'installer', 'Fan found! Press E to place it'],
    'msg.fanFound@touch': ['Ventilo récupéré ! POSER VENTILO pour l\'installer', 'Fan found! Tap PLACE FAN to set it up'],
    'msg.checkpoint': ['Point de contrôle !', 'Checkpoint!'],
    'msg.spikes': ['Crevé sur les piques !', 'Popped on the spikes!'],
    'msg.mine': ['Pfffft ! Un chat embusqué a crevé la bouée', 'Pfffft! A lurking cat clawed your ring'],
    'msg.spinner': ['Embroché par un tourniquet !', 'Skewered by a spinner!'],
    'msg.fire': ['Grillé par un geyser de feu !', 'Roasted by a fire geyser!'],
    'msg.drop': ['Bonk ! Tu as pris {0} sur la tête', 'Bonk! You got hit by {0}'],
    'msg.dropAny': ['Bonk ! Quelque chose t\'est tombé dessus', 'Bonk! Something fell on you'],
    'msg.bolt': ['Foudroyé par un éclair !', 'Struck by lightning!'],
  };

  CX.t = function (key, ...args) {
    const e = (touch() && UI[key + '@touch']) || UI[key];
    if (!e) return key;
    return fill(e[CX.lang === 'en' ? 1 : 0], args);
  };

  // Textes des niveaux : français → [anglais, français tactile, anglais tactile]
  const TR = {
    // Niveau 1
    'Le Ruisseau des Têtards': ['Tadpole Creek'],
    'Apprends à souffler, sauter et trouve ton premier ventilo.': ['Learn to blow and hop, and find your first fan.'],
    'Q / D (A / D en QWERTY) ou ← → : marcher autour de la bouée · ESPACE : souffler': [
      'A / D (Q / D on AZERTY) or ← → : walk around the ring · SPACE: blow',
      'Joystick : choisis où aller · SOUFFLER : pousse la bouée',
      'Joystick: choose where to go · BLOW: push the ring'],
    'Ton souffle pousse la bouée à l\'OPPOSÉ. Mets-toi derrière pour avancer !': ['Your breath pushes the ring the OPPOSITE way. Get behind it to move forward!'],
    'S ou ↓ : sauter de l\'autre côté · MAJ : gros souffle (coûte de l\'air)': [
      'S or ↓ : hop to the other side · SHIFT: big blow (costs breath)',
      'SAUT : changer de côté · GROS SOUFFLE : boost (coûte de l\'air)',
      'HOP: switch sides · BIG BLOW: boost (costs breath)'],
    'Les mouches rechargent ton souffle. 3 lotus dorés sont cachés !': ['Flies refill your breath. 3 golden lotus are hidden!'],
    'Un tourniquet ! Passe quand la planche est dans le bon sens': ['A spinner! Go through when the plank lines up'],
    'Un ventilo ! Passe dessus pour le récupérer': ['A fan! Ride over it to pick it up'],
    'E : installer le ventilo là où tu es · F : l\'allumer / l\'éteindre': [
      'E: place the fan where you stand · F: turn it on / off',
      'POSER VENTILO : l\'installer là où est la grenouille · VENTILO ON/OFF : l\'allumer',
      'PLACE FAN: set it where the frog is · FAN ON/OFF: turn it on'],
    'CONTRE-COURANT ! Souffle du même côté que le ventilo allumé = TURBO': ['COUNTER-CURRENT! Blow from the same side as your running fan = TURBO'],
    'Berges à piques ! Les courants latéraux te poussent dessus': ['Spiked banks! Side currents push you towards them'],
    'Tourbillons : ils font tourner la bouée. MAJ pour t\'en échapper !': [
      'Whirlpools spin your ring. SHIFT to break free!',
      'Tourbillons : ils font tourner la bouée. GROS SOUFFLE pour t\'en échapper !',
      'Whirlpools spin your ring. BIG BLOW to break free!'],
    'Une ombre et un cercle rouge sur l\'eau ? Quelque chose va tomber : écarte-toi !': ['A shadow and a red circle on the water? Something is about to fall: move away!'],
    'Rondins ! Attends le bon moment pour passer': ['Logs! Wait for the right moment to pass'],
    'Dernière ligne droite, fonce !': ['Final stretch, go go go!'],
    'Canon à eau ! Il te pousse sur le côté, vers les piques': ['Water cannon! It pushes you sideways, towards the spikes'],
    // Niveau 2
    'Le Marais Brumeux': ['Misty Swamp'],
    'Brouillard épais, algues collantes et mines cachées dans la brume.': ['Thick fog, sticky weeds and mines hidden in the mist.'],
    'Tu as déjà ton ventilo, il est derrière toi : F pour l\'allumer': [
      'You already have your fan, it\'s behind you: press F to turn it on',
      'Tu as déjà ton ventilo, il est derrière toi : VENTILO ON/OFF pour l\'allumer',
      'You already have your fan, it\'s behind you: tap FAN ON/OFF to turn it on'],
    'Les algues te ralentissent, contourne-les': ['Weeds slow you down, go around them'],
    'Une bulle-bouclier ! Elle te protège d\'un coup': ['A bubble shield! It protects you from one hit'],
    'Des mines dans la brume…': ['Mines in the mist…'],
    'Tourbillons et algues : garde ton élan': ['Whirlpools and weeds: keep your momentum'],
    'Rondins dérivants !': ['Drifting logs!'],
    'Contre-courant entre les ronces !': ['Counter-current between the brambles!'],
    // Niveau 3
    'Les Gorges de Bambou': ['Bamboo Gorge'],
    'Rapides, chutes d\'eau et pieux de bambou bien pointus.': ['Rapids, waterfalls and very sharp bamboo stakes.'],
    'Les gorges : courant rapide et chutes d\'eau !': ['The gorge: fast current and waterfalls!'],
    'Chute d\'eau ! Ça accélère': ['Waterfall! Here we go'],
    'Pieux de bambou ! Reste au centre': ['Bamboo stakes! Stay in the middle'],
    'Radeaux de bambou à la dérive': ['Drifting bamboo rafts'],
    'Courants croisés !': ['Crosscurrents!'],
    'Dernières rapides !': ['Final rapids!'],
    // Niveau 4
    'La Rivière Gelée': ['Frozen River'],
    'Tout glisse ! Freine à temps et méfie-toi des geysers glacés.': ['Everything slides! Brake in time and watch out for icy geysers.'],
    'Crevé sur les stalactites !': ['Popped on the icicles!'],
    'La glace glisse : pour freiner, souffle dans l\'autre sens !': ['Ice is slippery: to brake, blow the other way!'],
    'Geysers glacés : ils te propulsent dans les airs !': ['Icy geysers: they launch you into the air!'],
    'Couloir de stalactites, vas-y doucement': ['Icicle corridor, take it easy'],
    'Icebergs à la dérive !': ['Drifting icebergs!'],
    'Contre-courant glacé ! Ventilo + souffle = TURBO': ['Icy counter-current! Fan + breath = TURBO'],
    // Niveau 5
    'Le Canal des Lampions': ['Lantern Canal'],
    'Une ville la nuit : péniches qui traversent et virages serrés.': ['A town at night: crossing barges and tight turns.'],
    'Attention aux péniches qui traversent le canal !': ['Watch out for barges crossing the canal!'],
    'Virage serré !': ['Tight turn!'],
    'Trafic intense': ['Heavy traffic'],
    'L\'écluse rejette l\'eau : contre-courant !': ['The lock is releasing water: counter-current!'],
    'Grilles d\'égout pointues sur les bords': ['Spiky sewer grates along the edges'],
    'Dernier pont, fonce !': ['Last bridge, go go go!'],
    // Niveau 6
    'La Forêt des Champignons': ['Mushroom Forest'],
    'Des champignons qui rebondissent et des nuages de spores.': ['Bouncy mushrooms and clouds of spores.'],
    'Piqué par les ronces !': ['Pricked by the brambles!'],
    'Les champignons font rebondir ta bouée !': ['Mushrooms bounce your ring!'],
    'Les spores ralentissent comme des algues': ['Spores slow you down like weeds'],
    'Tourbillon entre les champignons': ['Whirlpool among the mushrooms'],
    'Geysers de spores : ils t\'envoient en l\'air': ['Spore geysers: they send you flying'],
    'Ronces ! Les champignons te renvoient dessus…': ['Brambles! The mushrooms bounce you right into them…'],
    'Contre-courant : utilise le turbo !': ['Counter-current: use the turbo!'],
    // Niveau 7
    'Le Wadi des Mirages': ['Mirage Wadi'],
    'Tempêtes de sable qui te poussent sur les cactus, et sables mouvants.': ['Sandstorms that push you onto cacti, and quicksand.'],
    'Aïe, les cactus !': ['Ouch, cacti!'],
    'Le vent du désert souffle fort, regarde les flèches jaunes': ['The desert wind blows hard, watch the yellow arrows'],
    'Tempête vers la droite !': ['Storm to the right!'],
    'Et maintenant vers la gauche !': ['And now to the left!'],
    'Sables mouvants : ils t\'engluent': ['Quicksand: it bogs you down'],
    'Cactus + vent latéral : tiens bon !': ['Cacti + crosswind: hold on!'],
    'Vent de face + contre-courant : TURBO !': ['Headwind + counter-current: TURBO!'],
    'Vent dans le dos, file !': ['Tailwind, zoom!'],
    // Niveau 8
    'Les Grottes de Cristal': ['Crystal Caves'],
    'Il fait noir : seule ta lanterne t\'éclaire. Cristaux tranchants partout.': ['It\'s dark: only your lantern lights the way. Sharp crystals everywhere.'],
    'Tranché par les cristaux !': ['Sliced by the crystals!'],
    'Il fait noir… avance prudemment': ['It\'s dark… go carefully'],
    'Chute souterraine !': ['Underground waterfall!'],
    'Tourbillons dans le noir': ['Whirlpools in the dark'],
    'Boyau de cristaux !': ['Crystal tunnel!'],
    'Stalactites tombées qui roulent': ['Fallen stalactites rolling around'],
    'Remontée à contre-courant !': ['Swim against the current!'],
    // Niveau 9
    'La Coulée Ardente': ['Lava Flow'],
    'Les berges sont en lave ! Évite les geysers de feu.': ['The banks are lava! Dodge the fire geysers.'],
    'Fondu dans la lave !': ['Melted in the lava!'],
    'Les DEUX berges sont en lave : ne les touche jamais !': ['BOTH banks are lava: never touch them!'],
    'Geysers de feu : attends qu\'ils s\'éteignent': ['Fire geysers: wait for them to die down'],
    'Blocs de basalte à la dérive': ['Drifting basalt blocks'],
    'Contre-courant au-dessus de la lave…': ['Counter-current above the lava…'],
    'Le courant te pousse vers la lave !': ['The current pushes you towards the lava!'],
    'Sortie du volcan, fonce !': ['Volcano exit, go go go!'],
    // Niveau 10
    'Le Fleuve des Nuages': ['Cloud River'],
    'Une rivière dans le ciel : pas de berges, juste le vide… et l\'orage.': ['A river in the sky: no banks, just the void… and a storm.'],
    'Tombé dans le vide !': ['Fell into the void!'],
    'Pas de berges : si tu sors du fleuve, tu tombes !': ['No banks: if you leave the river, you fall!'],
    'Nuages rebondissants': ['Bouncy clouds'],
    'Orage ! Les ombres sombres annoncent un éclair': ['Storm! Dark shadows mean lightning is coming'],
    'Rafales latérales !': ['Side gusts!'],
    'Cascade céleste !': ['Sky waterfall!'],
    'Nuages dérivants': ['Drifting clouds'],
    'Vent de face au-dessus du vide : TURBO !': ['Headwind above the void: TURBO!'],
    'Le grand final !': ['The grand finale!'],
    // Niveau bonus
    'Le Jardin des Lotus': ['The Lotus Garden'],
    'Le niveau secret : un peu de tout, au coucher du soleil.': ['The secret level: a bit of everything, at sunset.'],
    'Bienvenue dans le jardin secret ! Tout ce que tu as appris va servir': ['Welcome to the secret garden! Everything you learned will come in handy'],
    'Les lanternes tombent du ciel !': ['Lanterns are falling from the sky!'],
    'Tourbillons et mines baladeuses': ['Whirlpools and roaming mines'],
    'Ronces et canons à eau : tiens ta ligne !': ['Brambles and water cannons: hold your line!'],
    'Geysers et champignons rebondissants': ['Geysers and bouncy mushrooms'],
    'Contre-courant : ventilo + souffle = TURBO !': ['Counter-current: fan + breath = TURBO!'],
    'La grande descente !': ['The big drop!'],
    'Dernière ligne droite, champion !': ['Final stretch, champion!'],
    'une lanterne en papier': ['a paper lantern'],
    // Niveau Chats contre Chiens
    'La Rigole de la Rue des Matous': ['Tomcat Street Gutter'],
    'Brutus descend la rigole du quartier. Les chats de Duc Moustache l\'attendent au tournant.': ['Brutus rides down the neighbourhood gutter. Duke Moustache\'s cats are waiting for him.'],
    'Les croquettes volantes rechargent le souffle. 3 os dorés sont cachés !': ['Flying kibble refills your breath. 3 golden bones are hidden!'],
    'Le chat-tourniquet ! Passe quand la planche est dans le bon sens': ['The cat spinner! Go through when the plank lines up'],
    'Le ventilo du voisin ! Passe dessus pour le récupérer': ['The neighbour\'s fan! Ride over it to grab it'],
    'Des chats embusqués dans l\'eau ! Ne t\'approche pas de leurs griffes': ['Cats lurking in the water! Keep away from their claws'],
    'Les chats poussent les pots de fleurs du rebord : regarde les ombres !': ['The cats push flower pots off the ledge: watch the shadows!'],
    'Contre-courant ! Souffle du même côté que le ventilo = TURBO': ['Counter-current! Blow from the same side as the fan = TURBO'],
    'Griffoirs sur les berges ! Le jet d\'arrosage te pousse dessus': ['Scratching posts on the banks! The garden hose pushes you onto them'],
    'Tourbillon de la bonde ! MAJ pour t\'échapper': ['Drain whirlpool! SHIFT to break free', 'Tourbillon de la bonde ! GROS SOUFFLE pour t\'échapper', 'Drain whirlpool! BIG BLOW to break free'],
    'Planches à la dérive : attends le bon moment': ['Drifting planks: wait for the right moment'],
    'Le repaire de Duc Moustache : fonce !': ['Duke Moustache\'s lair: go go go!'],
    'Griffé par les chats de la berge !': ['Clawed by the cats on the bank!'],
    'un pot de fleurs poussé par un chat': ['a flower pot pushed by a cat'],
    // Objets qui tombent
    'une pomme de pin': ['a pine cone'],
    'une branche morte': ['a dead branch'],
    'un bambou': ['a bamboo stalk'],
    'un glaçon': ['an icicle'],
    'un pot de fleurs': ['a flower pot'],
    'une spore géante': ['a giant spore'],
    'une noix de coco': ['a coconut'],
    'une stalactite': ['a stalactite'],
    'une bombe volcanique': ['a volcanic bomb'],
    'un grêlon géant': ['a giant hailstone'],
  };

  CX.tr = function (fr) {
    if (!fr) return fr;
    if (fr[0] === '@') return CX.t(fr.slice(1));
    const e = TR[fr];
    if (!e) return fr;
    if (CX.lang === 'en') return (touch() && e[2]) || e[0] || fr;
    return (touch() && e[1]) || fr;
  };

  // Applique les textes aux éléments marqués data-i18n dans la page.
  CX.applyI18n = function () {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = CX.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = CX.t(el.dataset.i18n); });
  };
})(window.CX);
