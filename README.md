# 🌸 Eclipse Girl · Sakura: La Sangre del Demonio

Juego de acción para el navegador, inspirado en el estilo de las historias de cazadores de demonios. Los personajes y la historia son originales, creados por un grupo de amigas.

Sakura era una chica normal hasta que una gotita de **sangre de demonio** cayó del techo, justo en un cortecito de su dedo… Ahora es mitad demonio y, con la **Respiración del Cerezo** y sus bumeranes rosas, debe resistir cada noche hasta que salga el sol.

## Cómo jugar

| Tecla | Acción |
|---|---|
| `A` `D` / `←` `→` | Moverse |
| `W` / `Espacio` | Saltar (doble salto) |
| `J` / `Z` | Combo con bumeranes |
| `Shift` | Esquivar |
| `S` / `↓` (mantener) | Concentrar el Aliento |
| `K` / `X` | Primera Forma · Bumerán de Pétalos (25 de Aliento) |
| `L` / `C` | Segunda Forma · Danza del Cerezo (35) |
| `I` / `V` | Forma Final · Eclipse de Sakura (100) |
| `P` / `Esc` | Pausa |
| `M` | Activar o quitar el sonido |
| `F` (al elegir cazadora) | Cambiar entre modo fácil y normal |
| `H` (en la portada) | Ver otra vez la historia |

En el celular aparecen botones táctiles.

- Sobrevive cada noche hasta el **amanecer**: el sol quema a los demonios que queden.
- Cada 3 noches aparece **Akaitsuki, el Demonio de la Luna Carmesí**.
- Al vencer a Akaitsuki en la **noche 9** llega la **escena final** de la historia. Después sigue el **modo infinito** (las noches siguen hasta que pierdas). La cazadora con la que viste el final queda marcada con ★.
- Mientras juegas, las otras dos cazadoras pelean contra sus propios demonios en la **otra calle** (la terraza del fondo).
- Después de cada noche eliges una mejora.
- Golpea los orbes de sangre para desviarlos y recoge flores de glicina para curarte.
- Desde la noche 4 pueden llegar por los dos lados a la vez (las flechas rojas en el borde avisan).
- Desde la noche 5 aparece el **ogro del garrote**: los golpes suaves no lo frenan; usa el tercer golpe del combo o las Formas.
- Si golpeas sin parar, los demonios se **enfurecen** (brillo rojo) y atacan aunque los golpees: ¡esquiva!
- La primera vez que pasa algo nuevo, aparece un consejo 💡 arriba.
- **🌸 Modo fácil** (para las más chiquitas): los demonios hacen la mitad de daño, tienen menos vida, llegan más despacio, no se enfurecen ni emboscan, y salen más flores. Tiene su propio récord.

## Las cazadoras

| | Respiración | Arma | Estilo |
|---|---|---|---|
| **Sakura** | del Cerezo | Bumeranes rosas | Rápida; su bumerán va y vuelve. **Ojos del Bumerán:** ve y escucha desde sus bumeranes, marca a los demonios cercanos (👁, +20% de daño) y avisa con ¡! antes de que ataquen |
| **Sumiku** | de la Niebla | Katana | Pega más fuerte; su onda de niebla atraviesa |
| **Shirayuki (Yuki)** | de la Nieve | Naginata | Más vida y alcance; lanza tres esquirlas de hielo |

Se elige la cazadora antes de cada partida.

## Menú de programador (secreto)

Pulsa **3 veces a la derecha y luego 3 veces a la izquierda** (→ → → ← ← ←, o con los botones ◀ ▶ del celular mientras juegas). Se abre un menú para probar el juego:

- Invencible y Aliento infinito.
- Ir directo a cualquier noche (con o sin su historia).
- Terminar la noche actual o eliminar a todos los demonios.
- Ver la introducción o la escena final.
- Cambiar el modo fácil / normal y borrar el progreso guardado.

## Cómo editar la historia (motor de diálogos)

Todo el guion está en **`js/story.js`**:

- `intro`: la introducción, “Sakura: La Sangre del Demonio”.
- `between`: diálogos que aparecen **antes de cada noche** (1, 2, 3…).
- `characters`: fichas de las protagonistas y sus imágenes.

### Escribir una escena de diálogo

```js
{ scene: 'talk', bg: 'noche',
  chars: [{ id: 'heroina', pos: 'izq', expr: 'normal' }, { id: 'mama', pos: 'der' }],
  lines: [
    ['mama', 'Hija, vas a comer.'],
    ['heroina', '¡Ya voy, mamá!', 'feliz'],
  ] },
```

- **Quién habla:** `heroina` (la cazadora elegida), `sakura`, `sumiku`, `yuki`, `mama`, `papa`, `mayor`, `chiquita`, `akaitsuki` o `narr` (narrador).
- **Gestos:** `normal`, `feliz`, `triste`, `enojada`, `sorpresa`, `cansada`, `dolor`, `brillo`. El tercer dato de cada línea cambia el gesto de quien habla.
- **Posiciones:** `izq`, `centro`, `der`.
- **Fondos:** `noche`, `luna roja`, `cuarto`, `comedor`, `negro` o una imagen propia (`'img/fondos/templo.jpg'`).
- No hace falta poner tiempos: el juego calcula cuánto dura cada línea. Con ENTER se avanza.

### Bases anime propias (imágenes)

Cada personaje se dibuja con código, pero se puede reemplazar por **imágenes propias**. Basta con guardar un PNG con fondo transparente por cada gesto y anotarlo en su ficha de `characters`:

```js
sakura: {
  images: {
    normal: 'img/personajes/sakura/normal.png',
    feliz: 'img/personajes/sakura/feliz.png',
    enojada: 'img/personajes/sakura/enojada.png',
  },
}
```

Si falta la imagen de un gesto, se usa `normal`. Si no hay ninguna imagen, se usa el dibujo hecho con código. Así se pueden ir cambiando los dibujos poco a poco sin tocar el juego.

Para la introducción también se pueden usar recuadros de cómic completos (`scene: 'panel'`, como `img/comic-p1.jpg`).

## Publicar en GitHub Pages

El juego es HTML, CSS y JavaScript sin dependencias, así que GitHub Pages lo publica directamente desde la rama (*Settings → Pages → Deploy from a branch*, carpeta `/`).

Para probarlo en tu computadora:

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Historia y arte

- `historia/`: la historia completa (9 capítulos), las escenas con sus prompts listos para Gemini y preguntas para que las autoras la afinen.
- `arte/`: guía de estilo, fichas de cada personaje e imágenes de referencia para crear imágenes con Gemini.
