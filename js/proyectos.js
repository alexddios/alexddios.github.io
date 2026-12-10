/* ═══════════════════════════════════════════════
   Tarjetas de proyectos de la portada
   Cada proyecto tiene además su página en proyectos/<pagina>.html
   con la documentación completa y la simulación.

   id          identificador único (sin espacios)
   nombre      título de la tarjeta
   tipo        línea pequeña de arriba
   etapa       etiqueta de la esquina
   categorias  para los filtros: psp · juegos · graficos · redes
   color       acc (menta) · vio (violeta) · amb (ámbar) · ros (rosa)
   icono       icono de Tabler (https://tabler.io/icons) si no hay visual
   visual      opcional: { sprite, frames, ancho, alto, ms } o { imagen }
   resumen     texto corto de la tarjeta
   etiquetas   tecnologías
   pagina      ruta de su página
   repo        carpeta del código en GitHub
   ═══════════════════════════════════════════════ */

(() => {
  const REPO = 'https://github.com/alexddios/DAM/tree/main/Segundo%20curso/';

  window.PROYECTOS = [
    {
      id: 'videojuego',
      nombre: 'Videojuego de naves',
      tipo: 'Java · Swing · Física 2D',
      etapa: 'Videojuegos',
      enDesarrollo: true,
      categorias: ['juegos', 'graficos'],
      color: 'ros',
      icono: 'ti-rocket',
      visual: { imagen: 'assets/juego/spaceship.png', girar: true },
      resumen: 'Juego en desarrollo. De momento: nave con giro, empuje e inercia que dispara torpedos, y naves que vuelan solas. Cada objeto se mueve en su propio hilo con física MRUA. Lo que hay ya se puede probar aquí.',
      etiquetas: ['Java SE', 'Hilos', 'MRUA', 'Herencia', 'MVP'],
      pagina: 'proyectos/videojuego.html',
      repo: REPO + 'Introduccion%20a%20los%20videojuegos/AnimacionesSprites/Videojuego'
    },
    {
      id: 'animaciones',
      nombre: 'Animaciones con sprites',
      tipo: 'Java · Swing · Hojas de sprites',
      etapa: 'Videojuegos',
      categorias: ['juegos', 'graficos'],
      color: 'ros',
      icono: 'ti-movie',
      visual: { sprite: 'assets/sprites/mujer.png', frames: 12, ancho: 66, alto: 136, ms: 110 },
      resumen: 'Diez animaciones de hojas de sprites en una rejilla de 5 × 2, cada una con su propio hilo y su ritmo. El modelo solo maneja números; las imágenes viven en la vista.',
      etiquetas: ['Java SE', 'Sprites', 'Hilos', 'Doble buffer', 'MVP'],
      pagina: 'proyectos/animaciones.html',
      repo: REPO + 'Introduccion%20a%20los%20videojuegos/AnimacionesSprites/Animaciones'
    },
    {
      id: 'fuego',
      nombre: 'Fire Animation',
      tipo: 'Java · Swing · Gráficos procedurales',
      etapa: 'Servicios y procesos',
      categorias: ['psp', 'graficos'],
      color: 'amb',
      icono: 'ti-flame',
      resumen: 'El clásico fuego de la demoscene sobre una matriz de 320 × 200, con un hilo que calcula y otro que pinta. Tiene paletas, control de velocidad y un modo para pintar con el ratón.',
      etiquetas: ['Java SE', 'Hilos', 'synchronized', 'Swing', 'MVP'],
      pagina: 'proyectos/fuego.html',
      repo: REPO + 'MisProyectos/e01-basic-fire-anim'
    },
    {
      id: 'productor',
      nombre: 'Productor-Consumidor',
      tipo: 'Java · Concurrencia',
      etapa: 'Servicios y procesos',
      categorias: ['psp'],
      color: 'vio',
      icono: 'ti-arrows-shuffle',
      resumen: 'Productores y consumidores sobre recursos compartidos con tres modos: wait/notifyAll, sleep y sin sincronizar, para ver las condiciones de carrera en directo.',
      etiquetas: ['Java SE', 'wait/notifyAll', 'volatile', 'Swing', 'MVP'],
      pagina: 'proyectos/productor-consumidor.html',
      repo: REPO + 'MisProyectos/e02-basic-producer-consumer'
    },
    {
      id: 'puntuaciones',
      nombre: 'Servidor de puntuaciones',
      tipo: 'Java · Sockets TCP',
      etapa: 'Servicios y procesos',
      categorias: ['psp', 'redes'],
      color: 'acc',
      icono: 'ti-network',
      resumen: 'Ranking de las 10 mejores puntuaciones en red, con protocolo de texto propio. Un servidor secuencial y otro multihilo para comparar cómo atienden a varios clientes.',
      etiquetas: ['Java SE', 'Sockets TCP', 'Hilos', 'Swing', 'MVP'],
      pagina: 'proyectos/servidor-puntuaciones.html',
      repo: REPO + 'MisProyectos/e03-basic-score-server'
    },
    {
      id: 'matrices',
      nombre: 'Suma de matrices con hilos',
      tipo: 'Java · Hilos',
      etapa: 'Servicios y procesos',
      categorias: ['psp'],
      color: 'acc',
      icono: 'ti-grid-dots',
      resumen: 'Suma dos matrices lanzando un hilo por fila y esperando a todos con join(). Ejercicio corto sobre repartir trabajo sin necesidad de sincronizar.',
      etiquetas: ['Java SE', 'Runnable', 'Thread', 'join()'],
      pagina: 'proyectos/suma-matrices.html',
      repo: REPO + 'MisProyectos/tst-matrix-threads'
    }
  ];
})();
