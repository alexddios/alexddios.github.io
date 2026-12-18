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

HTML, CSS y JavaScript sin frameworks. Lo que hay en `main` es lo que se publica; lo único que se genera es la parte de la portada y de `js/proyectos.js` que sale de `data/` (ver [Editar el contenido](#editar-el-contenido-pages-cms)).

```
index.html              portada
proyectos/*.html        una página por proyecto
404.html
css/
  style.css             estilos comunes, temas y terminal
  proyecto.css          páginas de proyecto y simulaciones
js/
  base.js               tema, navegación, scroll y transiciones (todas las páginas)
  proyectos.js          datos de los proyectos (generado desde data/proyectos.json)
  home.js               portada: fuego del fondo, tarjetas y filtros
  doc.js                documentación: índice, código resaltado, diagramas Mermaid
  terminal.js           la terminal de comandos
  sims/*.js             una simulación por proyecto
data/
  proyectos.json        proyectos: tarjetas de la portada y terminal
  portada.json          disponibilidad, Sobre mí, Stack y Trayectoria
herramientas/
  generar.py            escribe index.html y js/proyectos.js a partir de data/
.pages.yml              configuración del panel de Pages CMS
.github/workflows/
  contenido.yml         ejecuta generar.py cuando cambia data/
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

## Editar el contenido (Pages CMS)

Los proyectos y los textos de la portada (disponibilidad, Sobre mí, Stack, Trayectoria y formación) se editan desde un panel, sin tocar el HTML:

1. Entrar en <https://app.pagescms.org> con la cuenta de GitHub.
2. La primera vez, instalar la aplicación de Pages CMS en GitHub y darle acceso a este repositorio.
3. Abrir el repositorio, cambiar lo que haga falta en **Proyectos** o **Portada** y guardar.

Al guardar, Pages CMS hace un commit en `main` con el JSON de `data/`. La Action **Generar contenido** ejecuta `herramientas/generar.py`, que reescribe `js/proyectos.js` y las partes de `index.html` que están entre las marcas `<!-- datos:… -->` y `<!-- /datos:… -->`, sube el resultado, y ese commit vuelve a publicar la web. En uno o dos minutos se ve el cambio.

Sin el panel también vale: editar `data/*.json` y ejecutar `python3 herramientas/generar.py` (o subirlo hasta `main` y que lo haga la Action). **No hay que editar a mano** `js/proyectos.js` ni lo que hay entre las marcas de `index.html`, porque se sobrescribe.

El resto (las páginas de cada proyecto, las simulaciones, los estilos) sigue siendo HTML, CSS y JS normales.

## Añadir un proyecto

1. Añadir su tarjeta en el panel (**Proyectos**) o en `data/proyectos.json`. Si todavía no tiene página, deja «Página del proyecto» vacía y la tarjeta llevará al repositorio.
2. Copiar una página de `proyectos/` y cambiar `data-id`, `data-color`, los textos y la simulación.
3. Añadir la página a `sitemap.xml`.

## Cómo trabajo con ramas

- `main` es lo publicado: GitHub Pages sirve la web desde ella.
- `develop` es donde junto el trabajo terminado.
- Cada tarea la hago en su propia rama `feature/NN-nombre`, que sale de `develop`. Cuando está probada, entra en `develop` como un solo commit (squash).
- Publicar es pasar `develop` a `main` con un tag `vX.Y.Z`. Todavía no he publicado ninguna versión con tag.

En resumen: `feature/NN-nombre` → `develop` → `main` (publicado).

Los commits de las tareas los hace Claude Code; yo pruebo y doy el OK antes de cerrar o publicar.

Hay una excepción: [Pages CMS](#editar-el-contenido-pages-cms) y la Action **Generar contenido** hacen commits directamente en `main`. Antes de publicar tengo que traer esos commits a `develop` con `git merge main`, estando en `develop`.

## Código de los proyectos

Cada proyecto tiene su propio repositorio, enlazado en la tabla de arriba, con el código Java, un README y su documentación completa en `docs/`. El repositorio [alexddios/DAM](https://github.com/alexddios/DAM) reúne todo el curso.

## Licencia

El código de la web está bajo licencia [MIT](LICENSE) © 2026 Álex De Dios. Los textos, las imágenes y el currículum no: son míos y no se pueden reutilizar sin permiso. `LICENSE.txt` es la licencia de HTML5 Boilerplate.
