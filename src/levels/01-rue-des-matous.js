// Niveau Chats contre Chiens : Brutus descend la rigole du quartier sur sa bouée.
// Croquettes volantes = souffle, os dorés = trésors cachés, chats embusqués = mines,
// pots de fleurs poussés par les chats = objets qui tombent.
CX.addLevel({
  id: 1,
  name: 'La Rigole de la Rue des Matous',
  theme: 'quartier',
  desc: 'Brutus descend la rigole du quartier. Les chats de Duc Moustache l\'attendent au tournant.',
  medals: { gold: 95, silver: 150 },
  startFan: false,
  bankDeathText: 'Griffé par les chats de la berge !',
}, (B) => {
  B.start(440);
  let s = B.seg(500, { w: 440, hint: '@hint.move' });
  s.flies([[0, 0.4], [0.4, 0.9]]);
  s = B.seg(450, { w: 420, hint: '@hint.opposite' });
  s.rocks([[-0.5, 0.35, 28], [0.5, 0.8, 32]]).fly(-0.5, 0.6);
  s = B.seg(400, { w: 410, hint: '@hint.burst' });
  s.rock(0.25, 0.45, 26).fly(-0.1, 0.85);
  s = B.seg(320, { cx: -140, w: 340, hint: 'Les croquettes volantes rechargent le souffle. 3 os dorés sont cachés !' });
  s.rock(0.35, 0.9, 28).fly(0, 0.55);
  s = B.seg(320, { cx: 140, w: 340 });
  // os doré n°1 : au fond du virage, contre la berge
  s.fly(0, 0.55).rock(0.45, 0.8, 26).lotus(0.76, 1.05);
  s = B.seg(420, { cx: 0, w: 380, hint: 'Le chat-tourniquet ! Passe quand la planche est dans le bon sens' });
  s.spinner(0, 0.45, { len: 160, speed: 0.95 }).fly(-0.25, 0.85);
  s = B.seg(250, { w: 370, checkpoint: true, hint: 'Le ventilo du voisin ! Passe dessus pour le récupérer' });
  s.fan(0, 0.5);
  s = B.seg(220, { w: 360, hint: '@hint.fan' });
  s.battery(-0.4, 0.5);
  s = B.seg(600, { cx: 50, w: 340, current: { x: 0, y: 105 }, hint: 'Contre-courant ! Souffle du même côté que le ventilo = TURBO' });
  s.battery(0.4, 0.45).flies([[0, 0.3], [-0.3, 0.75]]);
  s = B.seg(250, { cx: 0, w: 400, checkpoint: true, hint: 'Des chats embusqués dans l\'eau ! Ne t\'approche pas de leurs griffes' });
  s.shield(0, 0.5);
  s = B.seg(650, { w: 420 });
  s.mines([[-0.45, 0.15], [0.4, 0.4], [-0.1, 0.62, { amp: 90, speed: 1.0 }], [0.5, 0.85]]);
  s.flies([[0.3, 0.15], [-0.45, 0.45], [0.2, 0.85]]);
  // os doré n°2 : coincé entre deux chats
  s.lotus(-0.75, 0.75);
  s = B.seg(250, { w: 400, checkpoint: true, hint: 'Les chats poussent les pots de fleurs du rebord : regarde les ombres !' });
  s.fly(0, 0.5);
  s = B.seg(650, { w: 420 });
  s.drop(-0.35, 0.15).drop(0.35, 0.4, { offset: 1.2 }).drop(0, 0.65, { offset: 2.4 }).drop(-0.4, 0.9, { offset: 0.6 });
  s.flies([[0.45, 0.2], [-0.45, 0.55], [0.4, 0.85]]);
  s = B.seg(220, { cx: 0, w: 290, checkpoint: true, spiky: 'both', hint: 'Griffoirs sur les berges ! Le jet d\'arrosage te pousse dessus' });
  s.battery(0, 0.5);
  s = B.seg(450, { cx: -60, w: 300, spiky: 'both' });
  s.jet(1, 0.45).fly(0.1, 0.8);
  s = B.seg(450, { cx: 60, w: 300, spiky: 'both' });
  s.jet(-1, 0.4, { offset: 2 }).mine(0.35, 0.75).fly(-0.2, 0.6);
  s = B.seg(220, { cx: 0, w: 420, checkpoint: true });
  s.fly(0, 0.5);
  s = B.seg(750, { w: 560, current: { x: 0, y: -30 }, hint: 'Tourbillon de la bonde ! MAJ pour t\'échapper' });
  // os doré n°3 : au cœur du tourbillon de gauche
  s.whirl(-0.43, 0.25, 170).lotus(-0.43, 0.25).whirl(0.5, 0.7, 170);
  s.kelp(0.5, 0.2, 60).kelp(-0.5, 0.7, 70);
  s.battery(0, 0.1).flies([[0.8, 0.35], [-0.8, 0.6], [0, 0.9]]);
  s = B.seg(220, { w: 400, checkpoint: true, hint: 'Planches à la dérive : attends le bon moment' });
  s.battery(0, 0.4);
  s = B.seg(800, { w: 400 });
  s.mover(0, 0.12, { speed: 1.3, phase: 0 }).mover(0, 0.37, { speed: 1.4, phase: 2 });
  s.mover(0, 0.62, { speed: 1.7, phase: 4 }).mover(0, 0.87, { speed: 1.1, phase: 1 });
  s.rock(-0.75, 0.5, 28).flies([[0, 0.25], [-0.5, 0.74]]);
  s = B.seg(220, { cx: -70, w: 330, checkpoint: true, current: { x: 0, y: -85 }, hint: 'Le repaire de Duc Moustache : fonce !' });
  s.fly(0.1, 0.6);
  s = B.seg(550, { cx: 70, w: 330, current: { x: 0, y: -90 }, spiky: 'left' });
  s.jet(1, 0.35).drop(0.2, 0.7, { offset: 1 }).mines([[-0.2, 0.55, { amp: 70, speed: 1.3 }]]).flies([[0, 0.2], [0.4, 0.9]]);
  s = B.seg(400, { cx: 30, w: 360, current: { x: 0, y: -95 } });
  s.mines([[0.45, 0.4], [-0.45, 0.4]]).flies([[0, 0.3], [0, 0.7]]);
  B.finish({ cx: 0, w: 420 });
});
