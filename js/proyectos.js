/* ═══════════════════════════════════════════════
   NO EDITAR A MANO: este archivo se genera desde data/proyectos.json
   (herramientas/generar.py). Para cambiar los proyectos, usa Pages CMS
   o edita data/proyectos.json.

   id          identificador único (sin espacios)
   nombre      título de la tarjeta
   tipo        línea pequeña de arriba
   etapa       etiqueta de la esquina
   categorias  para los filtros: moviles · psp · juegos · graficos · redes
   color       acc (menta) · vio (violeta) · amb (ámbar) · ros (rosa)
   icono       icono de Tabler (https://tabler.io/icons) si no hay visual
   visual      opcional: { sprite, frames, ancho, alto, ms } o { imagen, girar }
   resumen     texto corto de la tarjeta
   etiquetas   tecnologías
   pagina      ruta de su página (si no tiene, la tarjeta lleva al repositorio)
   repo        repositorio del proyecto en GitHub
   ═══════════════════════════════════════════════ */

window.PROYECTOS = [
  {
    "id": "estacion",
    "nombre": "Estación de recarga",
    "tipo": "Java · Concurrencia · Swing",
    "etapa": "Servicios y procesos",
    "categorias": [
      "psp",
      "graficos"
    ],
    "color": "acc",
    "icono": "ti-charging-pile",
    "resumen": "Veinte coches, cada uno en su hilo, se reparten 4 plazas y una reserva de energía que otro hilo repone. Empezó como un examen de consola y ahora se ve animado, con la cola, los cables y el tráfico.",
    "etiquetas": [
      "Java SE",
      "Hilos",
      "wait/notifyAll",
      "Swing",
      "MVP"
    ],
    "pagina": "proyectos/estacion-recarga.html",
    "repo": "https://github.com/alexddios/ex01-charging-station",
    "enDesarrollo": false
  },
  {
    "id": "estudi-multimedia",
    "nombre": "Estudio Multimedia",
    "tipo": "React Native · Expo · Multimedia",
    "etapa": "Apps móviles",
    "categorias": [
      "moviles",
      "graficos"
    ],
    "color": "vio",
    "icono": "ti-photo-video",
    "resumen": "App móvil con imágenes, audio, vídeo y animaciones: fotos de la galería o la cámara que se redimensionan y convierten a JPEG, PNG o WebP, notas de voz y vídeo local, remoto y HLS con controles propios. Se puede probar aquí.",
    "etiquetas": [
      "React Native",
      "Expo",
      "expo-video",
      "expo-audio",
      "Animated"
    ],
    "pagina": "proyectos/estudi-multimedia.html",
    "repo": "https://github.com/alexddios/pm03-estudi-multimedia",
    "enDesarrollo": false
  },
  {
    "id": "myplaces",
    "nombre": "MyPlaces",
    "tipo": "React Native · Expo · API REST",
    "etapa": "Apps móviles",
    "categorias": [
      "moviles",
      "redes"
    ],
    "color": "acc",
    "icono": "ti-map-pin",
    "resumen": "App móvil para guardar lugares de interés y descubrir otros cerca: formulario con validación, datos guardados con AsyncStorage, consulta a la API de Wikipedia, ubicación con permisos y aviso sin red. Se puede probar aquí.",
    "etiquetas": [
      "React Native",
      "Expo Router",
      "AsyncStorage",
      "fetch",
      "expo-location"
    ],
    "pagina": "proyectos/myplaces.html",
    "repo": "https://github.com/alexddios/pm02-myplaces",
    "enDesarrollo": false
  },
  {
    "id": "videojuego",
    "nombre": "Videojuego de naves",
    "tipo": "Java · Swing · Física 2D",
    "etapa": "Videojuegos",
    "enDesarrollo": true,
    "categorias": [
      "juegos",
      "graficos"
    ],
    "color": "ros",
    "icono": "ti-rocket",
    "visual": {
      "imagen": "/assets/juego/spaceship.png",
      "girar": true
    },
    "resumen": "Juego en desarrollo: una nave con giro, empuje e inercia en un mundo de 5000 × 5000, con cuatro planetas que la atraen y 300 asteroides que se pueden derribar con torpedos. Cada objeto tiene su hilo y un motor físico intercambiable (Strategy), y otro hilo busca los choques con una rejilla. Ya se puede jugar aquí.",
    "etiquetas": [
      "Java SE",
      "Hilos",
      "Strategy",
      "Colisiones",
      "Gravedad",
      "Command",
      "MVP",
      "MRUA"
    ],
    "pagina": "proyectos/videojuego.html",
    "repo": "https://github.com/alexddios/vj02-spaceship-game"
  },
  {
    "id": "animaciones",
    "nombre": "Animaciones con sprites",
    "tipo": "Java · Swing · Hojas de sprites",
    "etapa": "Videojuegos",
    "categorias": [
      "juegos",
      "graficos"
    ],
    "color": "ros",
    "icono": "ti-movie",
    "visual": {
      "sprite": "/assets/sprites/mujer.png",
      "frames": 12,
      "ancho": 66,
      "alto": 136,
      "ms": 110
    },
    "resumen": "Diez animaciones de hojas de sprites en una rejilla de 5 × 2, cada una con su propio hilo y su ritmo. El modelo solo maneja números; las imágenes viven en la vista.",
    "etiquetas": [
      "Java SE",
      "Sprites",
      "Hilos",
      "Doble buffer",
      "MVP"
    ],
    "pagina": "proyectos/animaciones.html",
    "repo": "https://github.com/alexddios/vj01-sprite-animations",
    "enDesarrollo": false
  },
  {
    "id": "fuego",
    "nombre": "Fire Animation",
    "tipo": "Java · Swing · Gráficos procedurales",
    "etapa": "Servicios y procesos",
    "categorias": [
      "psp",
      "graficos"
    ],
    "color": "amb",
    "icono": "ti-flame",
    "resumen": "El clásico fuego de la demoscene sobre una matriz de 320 × 200, con un hilo que calcula y otro que pinta. Tiene paletas, control de velocidad y un modo para pintar con el ratón.",
    "etiquetas": [
      "Java SE",
      "Hilos",
      "synchronized",
      "Swing",
      "MVP"
    ],
    "pagina": "proyectos/fuego.html",
    "repo": "https://github.com/alexddios/e01-basic-fire-anim",
    "enDesarrollo": false
  },
  {
    "id": "productor",
    "nombre": "Productor-Consumidor",
    "tipo": "Java · Concurrencia",
    "etapa": "Servicios y procesos",
    "categorias": [
      "psp"
    ],
    "color": "vio",
    "icono": "ti-arrows-shuffle",
    "resumen": "Productores y consumidores sobre recursos compartidos con tres modos: wait/notifyAll, sleep y sin sincronizar, para ver las condiciones de carrera en directo. Con bitácora, cronómetro y los patrones Strategy, Template Method y State.",
    "etiquetas": [
      "Java SE",
      "wait/notifyAll",
      "Strategy",
      "State",
      "Template Method",
      "volatile",
      "Swing",
      "MVP"
    ],
    "pagina": "proyectos/productor-consumidor.html",
    "repo": "https://github.com/alexddios/e02-basic-producer-consumer",
    "enDesarrollo": false
  },
  {
    "id": "puntuaciones",
    "nombre": "Servidor de puntuaciones",
    "tipo": "Java · Sockets TCP",
    "etapa": "Servicios y procesos",
    "categorias": [
      "psp",
      "redes"
    ],
    "color": "acc",
    "icono": "ti-network",
    "resumen": "Ranking de las 10 mejores puntuaciones en red, con protocolo de texto propio. Un servidor secuencial y otro multihilo para comparar cómo atienden a varios clientes.",
    "etiquetas": [
      "Java SE",
      "Sockets TCP",
      "Hilos",
      "Command",
      "Factory",
      "Swing",
      "MVP"
    ],
    "pagina": "proyectos/servidor-puntuaciones.html",
    "repo": "https://github.com/alexddios/e03-basic-score-server",
    "enDesarrollo": false
  },
  {
    "id": "matrices",
    "nombre": "Suma de matrices con hilos",
    "tipo": "Java · Hilos",
    "etapa": "Servicios y procesos",
    "categorias": [
      "psp"
    ],
    "color": "acc",
    "icono": "ti-grid-dots",
    "resumen": "Suma dos matrices lanzando un hilo por fila y esperando a todos con join(). Ejercicio corto sobre repartir trabajo sin necesidad de sincronizar.",
    "etiquetas": [
      "Java SE",
      "Runnable",
      "Thread",
      "join()"
    ],
    "pagina": "proyectos/suma-matrices.html",
    "repo": "https://github.com/alexddios/tst-matrix-threads",
    "enDesarrollo": false
  }
];
