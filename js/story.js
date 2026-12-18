// ============================================================
//  GUION DE LA HISTORIA (fácil de editar)
//  "Sakura: La Sangre del Demonio"
//
//  - speakers: quién habla, color del nombre y tono de su "voz" (Hz).
//  - intro: lista de planos. Cada plano tiene:
//      scene: dibujo de fondo (ver SCENES en game.js):
//             title, black, panel, room, cut, dinner, drop, burn, eyes, faint, wake, paper, leaf, card
//      img:   para scene 'panel', el recuadro del cómic (p1, p2, p3, p4 → img/comic-pN.jpg)
//      bubble: true = el diálogo ya va en el globo del cómic (solo se oye la voz)
//      dur:   duración en segundos
//      lines: [segundo, quién, texto]   ('narr' = narrador)
//      sfx:   [segundo, sonido]         (ver Sound.sfx en audio.js)
//      mode:  variante de la escena 'dinner': eat, look, transform
//      demon: true = en 'dinner' aparece la sombra del demonio
// ============================================================
window.STORY = {
  speakers: {
    narr:   { name: '',       color: '#3a2030', pitch: 0 },
    mama:   { name: 'Mamá',   color: '#ffc9a8', pitch: 480 },
    sakura: { name: 'Sakura', color: '#ff9ccf', pitch: 660 },
    todos:  { name: 'Todos',  color: '#ffffff', pitch: 380 },
    papa:   { name: 'Papá',   color: '#a8d4ff', pitch: 200 },
    mayor:  { name: 'Hermana mayor', color: '#c9a8ff', pitch: 560 },
    chiquita: { name: 'Hermanita', color: '#fff0a0', pitch: 900 },
    akaitsuki: { name: 'Akaitsuki', color: '#ff5a5a', pitch: 110 },
    // 'heroina' = la cazadora que eligió quien juega (Sakura, Sumiku o Yuki)
  },

  // Fichas de las protagonistas (para próximas historias y personajes jugables)
  characters: {
    sakura: {
      name: 'Sakura',
      look: 'Pelo largo, esponjoso y rosado como algodón de azúcar. Un ojo azul y el otro rosado. Siempre de rosa. Bumeranes rosas.',
      portrait: 'img/sakura-portrait.png',
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/sakura/normal.png', feliz: 'img/personajes/sakura/feliz.png' },
      images: {},
      story: 'Una gotita de sangre de demonio cayó en un cortecito de su dedo y la convirtió en mitad demonio. No recuerda lo que pasó.',
    },
    sumiku: {
      name: 'Sumiku',
      look: 'Pelo negro largo. Kimono azul oscuro con copos de nieve. Adorno de copo de nieve en el pelo. Ojos gris azulado.',
      portrait: 'img/sumiku-portrait.png',
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/sumiku/normal.png', feliz: 'img/personajes/sumiku/feliz.png' },
      images: {},
      story: 'Toda su familia era de cazadores de demonios y estaba muy en contra de ellos, porque los demonios hacían mucho mal. '
           + 'Ella decidió ser cazadora también, pero sin dejar de ser quien es por dentro. Por eso es tan feliz.',
    },
    yuki: {
      name: 'Yuki',
      look: 'Pelo negro largo con mechas azules. Kimono celeste y blanco. Adorno plateado en el pelo. Ojos azules.',
      portrait: 'img/yuki-portrait.png',
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/yuki/normal.png', feliz: 'img/personajes/yuki/feliz.png' },
      images: {},
      story: 'Es muy seria, porque un demonio le hizo algo a su familia. (Historia en construcción: que sea distinta a la de Sakura.)',
    },
  },

  // ==========================================================
  //  DIÁLOGOS ENTRE NOCHES
  //  Se muestran antes de empezar la noche indicada.
  //  scene 'talk': escena de diálogo con fondo y personajes.
  //    bg:    'noche', 'luna roja', 'cuarto', 'comedor', 'negro' o una imagen ('img/fondos/templo.jpg')
  //    chars: personajes en escena: { id, pos: 'izq' | 'centro' | 'der', expr: gesto inicial }
  //    lines: ['quién', 'texto', 'gesto']   (el gesto es opcional)
  //  Gestos: normal, feliz, triste, enojada, sorpresa, cansada, dolor, brillo
  // ==========================================================
  between: {
    1: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'heroina', pos: 'centro', expr: 'normal' }],
        lines: [
          ['narr', 'Esa noche, la luna se oscureció...'],
          ['heroina', 'Ya llegan los demonios...', 'sorpresa'],
          ['heroina', '¡No dejaré que ninguno se acerque! ¡Resistiré hasta el amanecer!', 'enojada'],
        ] },
    ],
    2: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'heroina', pos: 'centro', expr: 'cansada' }],
        lines: [
          ['heroina', 'Uff... sobreviví a la primera noche.'],
          ['heroina', 'Pero esto apenas comienza. ¡Vamos!', 'feliz'],
        ] },
    ],
    3: [
      { scene: 'talk', bg: 'luna roja', sfx: [[0.3, 'roar']],
        chars: [{ id: 'heroina', pos: 'izq', expr: 'sorpresa' }, { id: 'akaitsuki', pos: 'der' }],
        lines: [
          ['akaitsuki', 'Je, je... ¿Tú eres la cazadora de la que todos hablan?'],
          ['heroina', '¿Quién eres tú?', 'sorpresa'],
          ['akaitsuki', 'Soy Akaitsuki, el Demonio de la Luna Carmesí.'],
          ['heroina', '¡No te tengo miedo!', 'enojada'],
        ] },
    ],
  },

  intro: [
    { scene: 'title', dur: 4.5, sfx: [[0.2, 'gong']], lines: [] },

    // Recuadro 1: Sakura estudiando, cansadísima
    { scene: 'panel', img: 'p1', bubble: true, dur: 8,
      sfx: [[0.8, 'pencil'], [1.7, 'pencil'], [4.2, 'pencil']],
      lines: [
        [0.4, 'narr', 'Sakura estaba en su cuarto, estudiando una tarea larguísima.'],
        [4.0, 'sakura', 'Esta tarea es muy cansada...'],
      ] },

    { scene: 'cut', dur: 6.5,
      sfx: [[0.7, 'papercut']],
      lines: [
        [0.3, 'narr', 'Se había hecho un cortecito chiquitito en el dedo con una hoja.'],
        [3.6, 'sakura', 'Ay... es chiquitito, casi no se ve.'],
      ] },

    // Recuadro 2: la mamá, suavecito
    { scene: 'panel', img: 'p2', bubble: true, dur: 7,
      lines: [
        [0.4, 'narr', 'Entonces la mamá la llamó suavecito, sin gritar.'],
        [3.4, 'mama', 'Hija, vas a comer.'],
      ] },

    { scene: 'dinner', mode: 'eat', dur: 10,
      lines: [
        [0.4, 'narr', 'Sakura bajó a comer. Y en la mesa ya estaba TODA la familia junta.'],
        [4.2, 'mama', 'Ven, siéntate con nosotros.'],
        [7.2, 'sakura', '¡Sí, mamá!'],
      ] },

    { scene: 'dinner', mode: 'look', dur: 7.5,
      sfx: [[0.3, 'shimmer'], [3.6, 'shimmer']],
      lines: [
        [0.3, 'narr', 'Pero de repente, TODOS miraron para arriba.'],
        [3.3, 'narr', 'En el techo había una hojita verde brillante, muy rara.'],
      ] },

    // Recuadro 3: la gotita roja brillante cae justo en la cortadura
    { scene: 'panel', img: 'p3', dur: 8,
      sfx: [[0.4, 'shimmer'], [4.6, 'drip'], [4.7, 'sizzle']],
      lines: [
        [0.3, 'narr', 'De la hojita cayó una gotita roja, brillante, con estrellitas adentro...'],
        [4.6, 'narr', '...¡y cayó justo, justo en su cortecito!'],
      ] },

    { scene: 'burn', dur: 8.5,
      sfx: [[0.2, 'heartbeat'], [1.2, 'heartbeat'], [2.1, 'heartbeat'], [3.0, 'heartbeat'], [3.8, 'heartbeat']],
      lines: [
        [0.4, 'sakura', '¡Ay! ¡Me arde! ¡Me arde!'],
        [3.6, 'narr', 'Esa gotita era sangre de demonio. Había quedado escondida en el techo desde hace muchos años.'],
      ] },

    { scene: 'dinner', mode: 'transform', dur: 6.5,
      sfx: [[0.2, 'transform']],
      lines: [[0.4, 'narr', 'Y Sakura se empezó a transformar, ahí mismo, delante de toda su familia.']] },

    // La familia ve al demonio que está transformando a Sakura
    { scene: 'dinner', mode: 'transform', demon: true, dur: 8,
      sfx: [[0.3, 'roar'], [4.2, 'stinger']],
      lines: [
        [0.6, 'narr', 'Y de la hojita salió la sombra de un demonio... ¡y TODA la familia la vio!'],
        [4.4, 'todos', '¡Un demonio! ¡Un demonio está transformando a Sakura!'],
      ] },

    // Recuadro 4: Sakura transformada y la familia espantada
    { scene: 'panel', img: 'p4', bubble: true, shake: true, dur: 6,
      sfx: [[0.2, 'stinger']],
      lines: [[0.6, 'todos', '¡¿Eh?! ¡¿Qué es eso?!']] },

    { scene: 'eyes', dur: 8.5,
      sfx: [[1.8, 'heartbeat'], [2.8, 'heartbeat']],
      lines: [
        [0.4, 'todos', '¡¡SAKURA!!'],
        [2.6, 'sakura', 'Me arde... pero soy yo... soy Sakura...'],
      ] },

    // Se desmaya, y la familia cree que ella es el demonio
    { scene: 'faint', dur: 9,
      sfx: [[0.3, 'heartbeat'], [1.3, 'heartbeat'], [2.6, 'heartbeat']],
      lines: [
        [0.4, 'narr', 'Y entonces, todo se puso oscuro. Sakura cayó inconsciente.'],
        [4.2, 'todos', '¡Sakura! ¡Despierta, Sakura!'],
      ] },

    // Sakura despierta y no sabe qué pasó
    { scene: 'wake', dur: 10,
      sfx: [[0.5, 'heartbeat']],
      lines: [
        [0.8, 'narr', 'Más tarde, Sakura abrió los ojos...'],
        [3.4, 'sakura', '¿Eh...? ¿Qué... qué pasó?'],
        [6.4, 'sakura', 'No me acuerdo de nada...'],
      ] },

    // Final: la hoja de la tarea (la del cortecito) vuelve a brillar
    { scene: 'paper', dur: 6.5,
      sfx: [[0.4, 'shimmer'], [2.6, 'shimmer']],
      lines: [[0.5, 'narr', 'Y en su escritorio, la hoja de la tarea con la que se cortó empezó a brillar...']] },

    { scene: 'black', dur: 7,
      lines: [
        [0.4, 'narr', 'Sakura nunca recordó lo que pasó esa noche...'],
        [3.6, 'narr', '...y por eso, desde entonces, se volvió más seria.'],
      ] },

    { scene: 'card', dur: 5, sfx: [[0.3, 'gong']], lines: [] },
  ],
};
