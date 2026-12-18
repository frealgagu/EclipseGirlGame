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
| `H` (en la portada) | Ver otra vez la historia |

En el celular aparecen botones táctiles.

- Sobrevive cada noche hasta el **amanecer**: el sol quema a los demonios que queden.
- Cada 3 noches aparece **Akaitsuki, el Demonio de la Luna Carmesí**.
- Después de cada noche eliges una mejora.
- Golpea los orbes de sangre para desviarlos y recoge flores de glicina para curarte.

## Cómo editar la historia

Todo el guion de la introducción está en **`js/story.js`**. Cada plano tiene una escena, una duración y las líneas de diálogo:

```js
{ scene: 'panel', img: 'p1', bubble: true, dur: 8,
  lines: [
    [0.4, 'narr', 'Sakura estaba en su cuarto, estudiando...'],
    [4.0, 'sakura', 'Esta tarea es muy cansada...'],
  ] },
```

- Para cambiar lo que dicen los personajes, basta con editar los textos.
- Para añadir un personaje nuevo, agrégalo en `speakers` con su nombre, su color y el tono de su voz.
- Los dibujos del cómic están en `img/` (`comic-p1.jpg` … `comic-p4.jpg`).

## Publicar en GitHub Pages

El juego es HTML, CSS y JavaScript sin dependencias, así que GitHub Pages lo publica directamente desde la rama (*Settings → Pages → Deploy from a branch*, carpeta `/`).

Para probarlo en tu computadora:

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```
