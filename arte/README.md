# 🎨 Arte del juego: guía para crear imágenes con Gemini

Esta carpeta tiene todo lo necesario para crear las imágenes del juego con **Gemini** (o con otra IA de imágenes) y que los personajes **siempre salgan iguales**.

```
arte/
├── README.md                ← esta guía
├── estilo.md                ← el estilo común que va en TODOS los prompts
├── escenas-plantilla.md     ← plantilla para escenas y recuadros de cómic (aquí se añade la historia)
├── fondos.md                ← prompts de los escenarios (sin personajes)
├── personajes/
│   ├── sakura.md
│   ├── sumiku.md
│   ├── yuki.md
│   ├── familia.md           ← mamá, papá, hermana mayor y hermanita
│   └── akaitsuki.md         ← el Demonio de la Luna Carmesí
└── referencias/             ← imágenes base para adjuntar en Gemini
```

## ¿Gemini o Meta AI?

Los prompts sirven igual en **Gemini** y en **Meta AI** (el de WhatsApp, que ya usaron para la página 1 del cómic). En Meta AI también se pueden **adjuntar las imágenes de referencia** con el clip 📎 antes de pegar el prompt.

## Cómo se usa (paso a paso)

1. Abre **Gemini** y pide crear una imagen.
2. **Adjunta la imagen de referencia** del personaje (de la carpeta `referencias/`). Es lo más importante para que salga igual.
3. Copia y pega el prompt en este orden:
   - el **bloque de estilo** (`estilo.md`),
   - la **ficha del personaje** (el bloque “Descripción fija” de su archivo),
   - el **prompt concreto** (un gesto, una escena o un fondo).
4. Si no sale bien, pide cambios en el mismo chat: “igual pero con el pelo más esponjoso”, “mismo personaje pero sonriendo”…
5. Cuando una imagen te guste mucho, **guárdala y úsala como nueva referencia**.

## Consejos para que los personajes salgan siempre iguales

- Usa **siempre la misma IA** y, si puedes, **el mismo chat** para el mismo personaje.
- **No cambies la descripción fija.** Cópiala tal cual cada vez.
- Adjunta **siempre** una imagen de referencia del personaje.
- Pide **un personaje por imagen** cuando hagas retratos; las escenas con varios personajes son más difíciles.
- Si la IA cambia algo (color de ojos, peinado), díselo: “Corrige: el ojo derecho es azul y el izquierdo rosado”.

## Qué imágenes necesita el juego

| Tipo | Formato | Para qué |
|---|---|---|
| **Retratos por gesto** | Vertical (3:4), medio cuerpo, **fondo blanco liso** | Diálogos: el personaje cambia de cara según lo que dice |
| **Fondos** | Horizontal (16:9), **sin personajes** | Escenarios de los diálogos |
| **Escenas o recuadros de cómic** | Horizontal (16:9) o recuadros sueltos | Introducción y momentos importantes de la historia |

## Nombres de archivo (para que sea fácil meterlas al juego)

- Retratos: `personaje-gesto.png` → por ejemplo `sakura-feliz.png`, `yuki-enojada.png`
- Fondos: `fondo-nombre.jpg` → por ejemplo `fondo-comedor.jpg`
- Escenas: `escena-numero.jpg` → por ejemplo `escena-05.jpg`

**Gestos que usa el juego:** `normal`, `feliz`, `triste`, `enojada`, `sorpresa`, `cansada`, `dolor`, `brillo` (transformada, con los ojos brillando).

Cuando tengan las imágenes, se mandan por el chat y se conectan al juego (`img/personajes/…`, `img/fondos/…`).
