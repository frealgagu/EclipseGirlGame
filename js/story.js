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
//      focus: [x, y, ancho, alto] en fracciones (0 a 1) = acercar la cámara a una parte del dibujo
//      fade:  'out' = se oscurece (desmayo) · 'in' = abre los ojos poco a poco
//      tint:  color encima ('rgba(40,0,20,0.25)') · glow: true = brillo rosado que late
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
      card: 'img/carta-sakura.jpg',   // dibujo original para los diálogos (recuadro de manga)
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/sakura/normal.png', feliz: 'img/personajes/sakura/feliz.png' },
      images: {},
      story: 'Una gotita de sangre de demonio cayó en un cortecito de su dedo y la convirtió en mitad demonio. No recuerda lo que pasó.',
    },
    sumiku: {
      name: 'Sumiku',
      look: '11 años. Pelo negro largo. Kimono azul oscuro con copos de nieve. Adorno de copo de nieve en el pelo. Ojos gris azulado. Cicatriz en el cuello.',
      portrait: 'img/sumiku-portrait.png',
      card: 'img/carta-sumiku.jpg',   // dibujo original para los diálogos (recuadro de manga)
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/sumiku/normal.png', feliz: 'img/personajes/sumiku/feliz.png' },
      images: {},
      story: 'Sumiku Zuki tiene 11 años y es muy amable. De chiquita, en su casa la trataban mal y se le olvidaban las cosas. '
           + 'Un demonio la atacó y su hermano mayor Kaito (que sigue vivo) la protegió, pero cayó sangre de demonio en la herida de su cuello. '
           + 'Desde entonces olvida muchísimas cosas, y se escribe en la mano los nombres de sus amigas.',
    },
    yuki: {
      name: 'Shirayuki',
      look: 'Pelo negro largo con mechas azules. Kimono celeste y blanco. Adorno plateado en el pelo. Ojos azules.',
      portrait: 'img/yuki-portrait.png',
      card: 'img/carta-yuki.jpg',   // dibujo original para los diálogos (recuadro de manga)
      // Bases anime propias (PNG con fondo transparente). Ejemplo:
      // images: { normal: 'img/personajes/yuki/normal.png', feliz: 'img/personajes/yuki/feliz.png' },
      images: {},
      story: 'Shirayuki (Yuki) nació en Japón y tiene raíces colombianas. Un demonio le quitó a sus papás y a su hermano mayor, que murió protegiéndola; '
           + 'los vecinos oyeron sus gritos y no ayudaron. Una mejor amiga la hizo volver a sonreír, pero un demonio también se la quitó. '
           + 'Se hizo cazadora para que nadie más pase por lo mismo, y superó la Prueba Final.',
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
    // Capítulo 2 · La noche del eclipse
    1: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'sakura', pos: 'centro', expr: 'normal' }],
        lines: [
          ['narr', 'Pasó un año. Una noche, la luna se oscureció: era un eclipse.'],
          ['sakura', 'Las sombras se mueven... ¡son demonios!', 'sorpresa'],
          ['sakura', 'No sé qué me pasa... pero no dejaré que se acerquen a mi familia.', 'enojada'],
          ['sakura', '¡Resistiré hasta el amanecer!', 'brillo'],
          ['narr', 'Esa misma noche, en la otra calle, otras cazadoras también luchaban...'],
        ] },
    ],
    // Capítulo 3 · Sumiku, la cazadora feliz
    2: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'sakura', pos: 'izq', expr: 'cansada' }, { id: 'sumiku', pos: 'der', expr: 'feliz' }],
        lines: [
          ['narr', 'Al amanecer, una niña de kimono azul se acercó a Sakura.'],
          ['sumiku', '¡Hola! ¡Soy Sumiku Zuki! Te vi pelear toda la noche, ¡fue increíble!', 'feliz'],
          ['sakura', '...¿No me tienes miedo? Tengo ojos de demonio. Soy... rara.', 'triste'],
          ['sumiku', 'Yo también tengo una gotita de sangre de demonio, aquí en mi cicatriz. Mi hermano Kaito me salvó... pero desde entonces se me olvida todo.', 'normal'],
          ['sumiku', 'Pero lo que siento nunca se me olvida. ¡Y tu corazón es buenísimo!', 'feliz'],
          ['sumiku', '¡Desde hoy somos amigas! Me escribo tu nombre en la mano... ¿cómo era? ¿Sakuri?', 'sorpresa'],
          ['sakura', '...Sakura.', 'normal'],
          ['sumiku', '¡Sakura! ¡Listo, ya no se me olvida! Yo cuido la otra calle, ¿sí?', 'feliz'],
        ] },
    ],
    // Capítulos 4 y 5 · Yuki y la primera luna roja
    3: [
      { scene: 'talk', bg: 'luna roja', chars: [{ id: 'yuki', pos: 'centro', expr: 'triste' }],
        lines: [
          ['narr', 'Shirayuki, a quien sus amigas llaman Yuki, perdió a sus papás por culpa de un demonio.'],
          ['narr', 'Su hermano mayor intentó protegerla... y tampoco volvió.'],
          ['narr', 'Después encontró una mejor amiga que la hizo sonreír otra vez. Pero un demonio también se la quitó.'],
          ['yuki', 'Por eso me convertí en cazadora. Para que nadie más pase por lo mismo que yo.', 'triste'],
          ['yuki', 'Los demonios vienen de la Luna Carmesí. Esta vez no voy a llegar tarde.', 'enojada'],
        ] },
      { scene: 'talk', bg: 'luna roja', sfx: [[0.3, 'roar']],
        chars: [{ id: 'sakura', pos: 'izq', expr: 'sorpresa' }, { id: 'akaitsuki', pos: 'der' }],
        lines: [
          ['akaitsuki', 'Je, je... ¿Tú eres la cazadora de la que todos hablan?'],
          ['sakura', '¿Quién eres tú?', 'sorpresa'],
          ['akaitsuki', 'Soy Akaitsuki, el Demonio de la Luna Carmesí. Y tú llevas MI sangre, pequeña.'],
          ['sakura', '¿Q-qué...?', 'sorpresa'],
        ] },
      { scene: 'talk', bg: 'luna roja',
        chars: [{ id: 'sakura', pos: 'izq', expr: 'brillo' }, { id: 'sumiku', pos: 'centro', expr: 'sorpresa' }, { id: 'yuki', pos: 'der', expr: 'enojada' }],
        lines: [
          ['yuki', '¡Otro demonio! ¡Prepárate!', 'enojada'],
          ['sumiku', '¡Espera! ¡Ella es buena! ¡Es mi amiga!', 'sorpresa'],
          ['yuki', 'Una cazadora no puede ser amiga de un demonio.', 'enojada'],
          ['narr', 'Y mientras discutían, Akaitsuki atacó...'],
        ] },
    ],
    // Capítulo 6 · Tres cazadoras
    4: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'sakura', pos: 'izq', expr: 'normal' }, { id: 'yuki', pos: 'der', expr: 'enojada' }],
        lines: [
          ['narr', 'Akaitsuki escapó. Ahora las tres entrenaban juntas... pero Yuki no confiaba en Sakura.'],
          ['yuki', 'No te acerques. Te estoy vigilando.', 'enojada'],
          ['sakura', 'Está bien. Te voy a demostrar quién soy.', 'normal'],
        ] },
    ],
    5: [
      { scene: 'talk', bg: 'noche', chars: [{ id: 'sakura', pos: 'izq', expr: 'cansada' }, { id: 'sumiku', pos: 'centro', expr: 'feliz' }, { id: 'yuki', pos: 'der', expr: 'sorpresa' }],
        lines: [
          ['narr', 'Esa noche, un ogro atacó a Yuki por la espalda. Sakura recibió el golpe por ella.'],
          ['yuki', '¿Por qué hiciste eso? Yo te traté mal.', 'sorpresa'],
          ['sakura', 'Porque sé que tú también perdiste a alguien. No quiero que estés sola.', 'normal'],
          ['yuki', '...Gracias.', 'feliz'],
          ['sumiku', '¡Bien! ¡Cada una en su calle! ¡Si alguna necesita ayuda, gritamos fuerte!', 'feliz'],
        ] },
    ],
    // Capítulo 7 · La segunda luna roja
    6: [
      { scene: 'talk', bg: 'luna roja', sfx: [[0.3, 'roar']],
        chars: [{ id: 'sakura', pos: 'izq', expr: 'dolor' }, { id: 'akaitsuki', pos: 'der' }],
        lines: [
          ['akaitsuki', '¿Te arde la sangre, pequeña? Únete a mí y nunca más te dolerá.'],
          ['sakura', 'Ahora me acuerdo... la gotita... la cara de mi familia...', 'dolor'],
        ] },
      // Sakura recuerda lo que de verdad pasó aquella noche (versión demonio del cómic)
      { scene: 'panel', img: 'r1', bubble: true, shake: true, sfx: [[0.2, 'heartbeat'], [1.0, 'heartbeat']],
        lines: [['narr', 'Y Sakura recordó lo que de verdad pasó aquella noche...'], ['sakura', '¡Me arde!']] },
      { scene: 'panel', img: 'r2', bubble: true, sfx: [[0.2, 'transform']],
        lines: [['chiquita', '¡Está brillando!'], ['narr', 'Le salieron cuernos y garras. Su familia estaba muy asustada.']] },
      { scene: 'panel', img: 'r3', bubble: true, shake: true, sfx: [[0.2, 'stinger']],
        lines: [['sakura', '¡Soy yo! ¡Soy Sakura!']] },
      { scene: 'panel', img: 'r4', bubble: true, sfx: [[0.2, 'roar']],
        lines: [['narr', 'Aunque era un demonio, se puso delante de su familia... para protegerla.'], ['sakura', '...Los protegeré.']] },
      // Imagen de la forma demonio de Sakura (img/sakura-demonio.jpg)
      { scene: 'panel', img: 'demon', shake: true, dur: 6, sfx: [[0.2, 'transform'], [0.4, 'roar']],
        lines: [
          [0.6, 'narr', 'La sangre de demonio despertó por completo...'],
          [2.8, 'sakura', '¡Me arde, pero soy yo! ¡Soy Sakura, y nunca seré tuya!'],
        ] },
      { scene: 'talk', bg: 'luna roja', chars: [{ id: 'sakura', pos: 'izq', expr: 'brillo' }, { id: 'akaitsuki', pos: 'der', expr: 'enojada' }],
        lines: [
          ['akaitsuki', '¡Grrr! ¡Ya veremos!', 'enojada'],
        ] },
    ],
    // Capítulo 8 · La última noche del eclipse
    9: [
      { scene: 'talk', bg: 'luna roja',
        chars: [{ id: 'sakura', pos: 'izq', expr: 'normal' }, { id: 'sumiku', pos: 'centro', expr: 'feliz' }, { id: 'yuki', pos: 'der', expr: 'enojada' }],
        lines: [
          ['narr', 'Llegó el gran eclipse. La Luna Carmesí brilló más que nunca.'],
          ['yuki', 'Esta es la noche. Por mi familia y por mi amiga... ¡nadie más va a sufrir!', 'enojada'],
          ['sumiku', '¡Entonces a darlo todo! ¡Cada una en su calle!', 'feliz'],
          ['sakura', 'Y cuando aparezca Akaitsuki... nos juntamos.', 'enojada'],
        ] },
    ],
  },

  // ==========================================================
  //  ESCENA FINAL (capítulos 8 y 9)
  //  Se muestra al vencer a Akaitsuki en la noche 9.
  //  Después empieza el modo infinito.
  // ==========================================================
  final: [
    { scene: 'talk', bg: 'luna roja', sfx: [[0.2, 'roar']],
      chars: [{ id: 'heroina', pos: 'izq', expr: 'enojada' }, { id: 'akaitsuki', pos: 'der', expr: 'enojada' }],
      lines: [
        ['akaitsuki', '¡No puede ser! ¡¿Cómo puede una sola cazadora vencerme?!', 'enojada'],
        ['heroina', '¡No estoy sola!', 'brillo'],
      ] },
    { scene: 'talk', bg: 'luna roja',
      chars: [{ id: 'sakura', pos: 'izq', expr: 'brillo' }, { id: 'sumiku', pos: 'centro', expr: 'brillo' }, { id: 'yuki', pos: 'der', expr: 'brillo' }],
      lines: [
        ['narr', 'Desde las otras calles llegaron corriendo sus compañeras.'],
        ['sumiku', '¡Llegamos! ¡Todos los demonios de la otra calle están purificados!', 'feliz'],
        ['yuki', 'Akaitsuki... por fin te encontramos.', 'enojada'],
        ['sakura', '¡Juntas! ¡Ahora!', 'brillo'],
      ] },
    { scene: 'union', dur: 6.5, sfx: [[0.2, 'transform'], [3.0, 'eclipse'], [4.4, 'bossDie']],
      lines: [
        [0.4, 'narr', 'Las tres respiraciones se unieron: el Cerezo, la Niebla y la Nieve.'],
        [4.0, 'narr', '¡Y la Luna Carmesí se rompió en mil pétalos!'],
      ] },
    { scene: 'talk', bg: 'amanecer', sfx: [[0.2, 'dawn']],
      chars: [{ id: 'sakura', pos: 'izq', expr: 'cansada' }, { id: 'sumiku', pos: 'centro', expr: 'feliz' }, { id: 'yuki', pos: 'der', expr: 'sorpresa' }],
      lines: [
        ['narr', 'Por fin, salió el sol.'],
        ['yuki', 'Mamá, papá, hermano... lo logré. Esta noche nadie perdió a su familia.', 'triste'],
        ['sumiku', '¡Y ya no estás sola, Yuki! ¡Nos tienes a nosotras!', 'feliz'],
        ['yuki', '...Sí. Ya no estoy sola.', 'feliz'],
        ['sakura', 'Ahora me acuerdo de todo. Soy mitad demonio... pero sigo siendo yo.', 'triste'],
        ['sumiku', '¡Y eres nuestra amiga! Eso es lo que importa.', 'feliz'],
        ['yuki', 'Sí. Lo que importa es lo que llevas dentro.', 'feliz'],
        ['narr', 'Y Sakura, después de mucho tiempo, volvió a sonreír.', { sakura: 'feliz' }],
      ] },
    // Página final del cómic: Sakura vuelve a casa y su familia la abraza
    { scene: 'panel', img: 'f2', bubble: true,
      lines: [
        ['narr', 'Esa mañana, Sakura volvió a casa y le contó todo a su familia.'],
        ['mama', '¡Estamos contigo!'],
        ['papa', '¡Siempre serás nuestra niña!'],
        ['chiquita', '¡Hermana!'],
      ] },
    { scene: 'panel', img: 'f1', bubble: true, lines: [['sakura', '¡Ya no estoy sola...!']] },
    { scene: 'panel', img: 'f3', bubble: true, sfx: [[0.3, 'shimmer']],
      lines: [['sakura', 'Esta luz... ¡es mi fuerza!'], ['sakura', '¡No me rendiré!']] },
    { scene: 'panel', img: 'f4', bubble: true,
      lines: [['sakura', '¡Gracias por estar siempre conmigo!'], ['todos', 'Te amamos.']] },
    { scene: 'black', sfx: [[0.5, 'roar']],
      lines: [
        ['narr', 'Pero entre las sombras, una pequeña chispa roja escapó...'],
        ['akaitsuki', 'Volveré... cada noche... je, je...'],
      ] },
    { scene: 'card', dur: 6, sfx: [[0.3, 'gong']], title: 'FIN... ¿o no?', sub: 'Los demonios siguen llegando cada noche. ¡Modo infinito!', lines: [] },
  ],

  intro: [
    { scene: 'title', dur: 4.5, sfx: [[0.2, 'gong']], lines: [] },

    // Recuadro 1: Sakura estudiando, cansadísima
    { scene: 'panel', img: 'p1', bubble: true, dur: 8,
      sfx: [[0.8, 'pencil'], [1.7, 'pencil'], [4.2, 'pencil']],
      lines: [
        [0.4, 'narr', 'Sakura estaba en su cuarto, estudiando una tarea larguísima.'],
        [4.0, 'sakura', 'Esta tarea es muy cansada...'],
      ] },

    { scene: 'panel', img: 'p3', focus: [0, 0.42, 1, 0.58], dur: 6.5,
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

    { scene: 'panel', img: 'm3', focus: [0, 0.6, 1, 0.4], dur: 10,
      lines: [
        [0.4, 'narr', 'Sakura bajó a comer. Y en la mesa ya estaba TODA la familia junta.'],
        [4.2, 'mama', 'Ven, siéntate con nosotros.'],
        [7.2, 'sakura', '¡Sí, mamá!'],
      ] },

    { scene: 'panel', img: 'p3', focus: [0, 0, 1, 0.38], dur: 7.5,
      sfx: [[0.3, 'shimmer'], [3.6, 'shimmer']],
      lines: [
        [0.3, 'narr', 'Pero de repente, TODOS miraron para arriba.'],
        [3.3, 'narr', 'En el techo había una hojita brillante, muy rara.'],
      ] },

    // Recuadro 3: la gotita roja brillante cae justo en la cortadura
    { scene: 'panel', img: 'p3', dur: 8,
      sfx: [[0.4, 'shimmer'], [4.6, 'drip'], [4.7, 'sizzle']],
      lines: [
        [0.3, 'narr', 'De la hojita cayó una gotita roja, brillante, con estrellitas adentro...'],
        [4.6, 'narr', '...¡y cayó justo, justo en su cortecito!'],
      ] },

    // Página 2 del cómic: "¡Me arde!"
    { scene: 'panel', img: 'm1', bubble: true, shake: true, dur: 8.5,
      sfx: [[0.2, 'heartbeat'], [1.2, 'heartbeat'], [2.1, 'heartbeat'], [3.0, 'heartbeat'], [3.8, 'heartbeat']],
      lines: [
        [0.4, 'sakura', '¡Ay! ¡Me arde! ¡Me arde!'],
        [3.6, 'narr', 'Esa gotita era sangre de demonio. Había quedado escondida en el techo desde hace muchos años.'],
      ] },

    // Página 2 del cómic: se empieza a transformar
    { scene: 'panel', img: 'm2', bubble: true, dur: 7.5,
      sfx: [[0.2, 'transform']],
      lines: [
        [0.4, 'narr', 'Y Sakura se empezó a transformar, ahí mismo, delante de toda su familia.'],
        [4.2, 'todos', '¡¿Eh?! ¡Está brillando!'],
      ] },

    // La familia ve al demonio que está transformando a Sakura
    { scene: 'panel', img: 'r1', focus: [0.48, 0, 0.52, 0.62], shake: true, tint: 'rgba(40,0,20,0.25)', dur: 8,
      sfx: [[0.3, 'roar'], [4.2, 'stinger']],
      lines: [
        [0.6, 'narr', 'Y de la hojita salió la sombra de un demonio... ¡y TODA la familia la vio!'],
        [4.4, 'todos', '¡Un demonio! ¡Un demonio está transformando a Sakura!'],
      ] },

    // Recuadro 4: Sakura transformada y la familia espantada
    { scene: 'panel', img: 'p4', bubble: true, shake: true, dur: 6,
      sfx: [[0.2, 'stinger']],
      lines: [[0.6, 'todos', '¡¿Eh?! ¡¿Qué es eso?!']] },

    // Página 2 del cómic: "¡Soy yo! ¡Soy Sakura!"
    { scene: 'panel', img: 'm3', bubble: true, dur: 8,
      sfx: [[1.8, 'heartbeat'], [2.8, 'heartbeat']],
      lines: [
        [0.4, 'todos', '¡¡SAKURA!!'],
        [2.6, 'sakura', 'Me arde... ¡pero soy yo! ¡Soy Sakura!'],
      ] },

    // Se desmaya, y la familia cree que ella es el demonio
    { scene: 'panel', img: 'm3', focus: [0.38, 0.12, 0.6, 0.6], fade: 'out', dur: 9,
      sfx: [[0.3, 'heartbeat'], [1.3, 'heartbeat'], [2.6, 'heartbeat']],
      lines: [
        [0.4, 'narr', 'Y entonces, todo se puso oscuro. Sakura cayó inconsciente.'],
        [4.2, 'todos', '¡Sakura! ¡Despierta, Sakura!'],
      ] },

    // Sakura despierta y no sabe qué pasó
    { scene: 'panel', img: 'room', fade: 'in', dur: 10,
      sfx: [[0.5, 'heartbeat']],
      lines: [
        [0.8, 'narr', 'Más tarde, Sakura abrió los ojos...'],
        [3.4, 'sakura', '¿Eh...? ¿Qué... qué pasó?'],
        [6.4, 'sakura', 'No me acuerdo de nada...'],
      ] },

    // Final: la hoja de la tarea (la del cortecito) vuelve a brillar
    { scene: 'panel', img: 'p3', focus: [0.1, 0.62, 0.9, 0.38], glow: true, dur: 6.5,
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
