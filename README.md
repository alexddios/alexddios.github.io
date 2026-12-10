# alexddios.github.io

Portfolio de **Álex De Dios**, estudiante de 2.º de Desarrollo de Aplicaciones Multiplataforma (DAM).

**→ [alexddios.github.io](https://alexddios.github.io/)**

![Vista previa del portfolio](assets/og/portada.jpg)

## Qué hay

Seis proyectos en Java. Cada uno tiene su página con la documentación y una **simulación en el navegador** que reproduce la misma lógica que el programa original:

| Proyecto | Qué se puede probar | Código |
| --- | --- | --- |
| [Videojuego de naves](https://alexddios.github.io/proyectos/videojuego) *(en desarrollo)* | Física MRUA con un hilo por objeto, torpedos y las constantes del juego en directo | [vj02-spaceship-game](https://github.com/alexddios/vj02-spaceship-game) |
| [Animaciones con sprites](https://alexddios.github.io/proyectos/animaciones) | Diez animaciones con su propio hilo y un inspector del recorte de la hoja de sprites | [vj01-sprite-animations](https://github.com/alexddios/vj01-sprite-animations) |
| [Fire Animation](https://alexddios.github.io/proyectos/fuego) | El fuego de 320 × 200 celdas con paletas, velocidad y modo pintar | [e01-basic-fire-anim](https://github.com/alexddios/e01-basic-fire-anim) |
| [Productor-Consumidor](https://alexddios.github.io/proyectos/productor-consumidor) | `wait`/`notifyAll`, `sleep` o sin sincronizar, con las pruebas de la documentación | [e02-basic-producer-consumer](https://github.com/alexddios/e02-basic-producer-consumer) |
| [Servidor de puntuaciones](https://alexddios.github.io/proyectos/servidor-puntuaciones) | Servidor secuencial o multihilo con tres clientes y el protocolo línea a línea | [e03-basic-score-server](https://github.com/alexddios/e03-basic-score-server) |
| [Suma de matrices con hilos](https://alexddios.github.io/proyectos/suma-matrices) | Un hilo por fila, `start()` y `join()`, con un diagrama temporal | [tst-matrix-threads](https://github.com/alexddios/tst-matrix-threads) |

Además:

- **Terminal**: pulsa <kbd>/</kbd> o <kbd>Ctrl</kbd>+<kbd>K</kbd> y escribe `help`. Comandos como `ls`, `cd fuego`, `run productor`, `theme light` o `whoami`.
- Tema claro y oscuro, que se recuerda entre visitas.
- Transiciones entre páginas (View Transitions) en los navegadores que las admiten.
- Revisado para accesibilidad: contraste AA en los dos temas, navegación con teclado, etiquetas en todos los controles y respeto a `prefers-reduced-motion`.
- Vista previa al compartir cada página (Open Graph), `sitemap.xml` y datos estructurados.

## Cómo está hecho

HTML, CSS y JavaScript sin frameworks ni paso de compilación: lo que hay en el repositorio es lo que se publica.

```
index.html              portada
proyectos/*.html        una página por proyecto
404.html
css/
  style.css             estilos comunes, temas y terminal
  proyecto.css          páginas de proyecto y simulaciones
js/
  base.js               tema, navegación, scroll y transiciones (todas las páginas)
  proyectos.js          datos de los proyectos (tarjetas, enlaces, terminal)
  home.js               portada: fuego del fondo, tarjetas y filtros
  doc.js                documentación: índice, código resaltado, diagramas Mermaid
  terminal.js           la terminal de comandos
  sims/*.js             una simulación por proyecto
assets/
  sprites/, juego/      imágenes que usan las simulaciones
  og/                   imágenes de vista previa (1200 × 630)
```

Librerías externas, cargadas desde CDN: [Tabler Icons](https://tabler.io/icons), las fuentes Inter, Space Grotesk y JetBrains Mono (Google Fonts) y [Mermaid](https://mermaid.js.org/), que solo se carga al llegar a un diagrama.

## Probarlo en local

Hace falta un servidor (los diagramas y algunas rutas no funcionan abriendo el archivo directamente):

```bash
python3 -m http.server 8000
```

y abrir <http://localhost:8000>.

## Añadir un proyecto

1. Añadir su entrada en `js/proyectos.js` (los campos están explicados al principio del archivo).
2. Copiar una página de `proyectos/` y cambiar `data-id`, `data-color`, los textos y la simulación.
3. Añadir la página a `sitemap.xml`.

## Código de los proyectos

Cada proyecto tiene su propio repositorio, enlazado en la tabla de arriba, con el código Java, un README y su documentación completa en `docs/`. El repositorio [alexddios/DAM](https://github.com/alexddios/DAM) reúne todo el curso.
