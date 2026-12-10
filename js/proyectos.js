/* ═══════════════════════════════════════════════
   Proyectos del portfolio
   Para añadir uno: copia una entrada y cambia los datos.

   id          identificador único (sin espacios)
   nombre      título de la tarjeta
   tipo        línea pequeña de arriba
   etapa       etiqueta de la esquina ("2.º DAM", "personal"…)
   categorias  para los filtros: java · bd · hilos · juegos
   color       acc (menta) · vio (violeta) · amb (ámbar) · ros (rosa)
   icono       nombre de Tabler Icons (https://tabler.io/icons)
   resumen     texto corto de la tarjeta
   intro       primer párrafo del detalle
   secciones   [{ titulo, lista: [...] } | { titulo, texto } | { titulo, cita }]
   etiquetas   tecnologías
   repo        URL de GitHub (o '' si no es público)
   ═══════════════════════════════════════════════ */

window.PROYECTOS = [
  {
    id: 'sprites',
    nombre: 'Animaciones con sprites',
    tipo: 'Java · Swing · Videojuegos',
    etapa: '2.º DAM',
    categorias: ['java', 'hilos', 'juegos'],
    color: 'ros',
    icono: 'ti-rocket',
    resumen: 'Diez animaciones a partir de hojas de sprites, cada una con su propio hilo, y un pequeño juego de naves con giro, empuje e inercia.',
    intro: 'Práctica de Introducción a los videojuegos: animaciones a partir de hojas de sprites y un pequeño juego de naves, hechos en Java con Swing y arquitectura MVP.',
    secciones: [
      { titulo: 'Dos programas en uno', lista: [
        '<b>Animaciones:</b> diez animaciones de hojas de sprites en una rejilla de 5 × 2. Cada animación tiene su propio hilo y avanza de frame a su ritmo, mientras la vista repinta unas 60 veces por segundo.',
        '<b>Videojuego:</b> una nave que se controla con giro, empuje e inercia (flechas o A, D, W), con otras naves que vuelan solas.'
      ]},
      { titulo: 'Idea principal', texto: 'El modelo solo maneja números (posiciones, velocidades, frames) y las imágenes solo existen en la vista. Un catálogo guarda los datos de cada hoja (ruta, columnas, filas y pasos) y se inyecta desde <code>Main</code> al modelo y a la vista.' },
      { titulo: 'Conceptos aplicados', lista: [
        'Recorte de hojas de sprites y animación por frames.',
        'Un hilo por animación y un hilo de repintado.',
        'Lienzo con doble buffer.',
        'MVP con objetos de transferencia entre presentador y vista, e inyección de dependencias.'
      ]}
    ],
    etiquetas: ['Java SE', 'Sprites', 'Hilos', 'Swing', 'MVP', 'Videojuegos'],
    repo: 'https://github.com/alexddios/AnimacionesSprites'
  },

  {
    id: 'fuego',
    nombre: 'Fire Animation',
    tipo: 'Java · Swing · Gráficos',
    etapa: '2.º DAM',
    categorias: ['java', 'hilos', 'juegos'],
    color: 'ros',
    icono: 'ti-flame',
    resumen: 'Efecto de fuego procedural en tiempo real sobre una matriz de 320 × 200, con hilos separados para el cálculo y el pintado. (El fuego de arriba es una versión web del mismo algoritmo.)',
    intro: 'Efecto de fuego procedural en tiempo real, el clásico de la demoscene, sobre una matriz de 320 × 200 celdas. Tiene un panel de control para iniciar, pausar y parar, y para cambiar los parámetros del fuego mientras se anima.',
    secciones: [
      { titulo: 'El algoritmo', lista: [
        'Cada celda guarda una temperatura de 0 (frío) a 255 (máximo calor).',
        'En la fila inferior aparecen chispas (255) y puntos fríos (0) al azar, lo que da formas irregulares a las llamas.',
        'Después el calor sube: cada celda pasa a ser la media de sí misma y de las tres de debajo, menos un enfriamiento aleatorio. Por eso las llamas se apagan con la altura.'
      ]},
      { titulo: 'Interfaz', lista: [
        'Controles: porcentaje de chispas, puntos fríos y enfriamiento.',
        'Panel de datos con estado, pasos, FPS y valores actuales.',
        'Tema oscuro con botones, deslizadores y selector dibujados a medida, y tres paletas (clásica, azul y verde) que cambian el fuego y la interfaz.'
      ]},
      { titulo: 'Hilos y sincronización', lista: [
        'Un hilo calcula el fuego (≈ 30 pasos por segundo) y otro lo pinta (≈ 60 veces por segundo), además del hilo de eventos de Swing.',
        'Un cerrojo común en el modelo evita que la vista lea el fuego a medio actualizar; la vista recibe una copia de las temperaturas.',
        '<code>volatile</code> para los datos que escribe un hilo y leen otros, e <code>invokeLater</code> para actualizar la interfaz desde el hilo correcto.',
        'Doble buffer al pintar para evitar parpadeos.'
      ]},
      { titulo: 'Arquitectura', texto: 'Patrón MVP (modelo, vista, presentador) con interfaces, solo con la librería estándar de Java (Swing y AWT).' }
    ],
    etiquetas: ['Java SE', 'Hilos', 'Swing', 'Doble buffer', 'MVP'],
    repo: ''
  },

  {
    id: 'productor',
    nombre: 'Productor-Consumidor',
    tipo: 'Java · Concurrencia',
    etapa: '2.º DAM',
    categorias: ['java', 'hilos'],
    color: 'amb',
    icono: 'ti-arrows-shuffle',
    resumen: 'Simulación con varios productores y consumidores sobre recursos compartidos, con sincronización y seguimiento en tiempo real del estado de cada hilo.',
    intro: 'Simulación del problema clásico del productor-consumidor: varios hilos producen unidades de uno o varios recursos compartidos y otros las consumen, mientras una ventana Swing muestra el stock y lo que hace cada hilo en tiempo real.',
    secciones: [
      { titulo: 'Qué se puede configurar', lista: [
        'Número de productores y consumidores, recursos compartidos y límites de stock.',
        'Reparto fijo (cada hilo trabaja con un recurso) o variable (elige al azar entre todos).',
        'Iniciar, pausar y detener la simulación en cualquier momento.'
      ]},
      { titulo: 'Tres modos de sincronización', lista: [
        '<b>Sincronizado con <code>wait</code>/<code>notifyAll</code>:</b> correcto; los hilos que no pueden actuar se bloquean sin gastar CPU.',
        '<b>Sincronizado con <code>sleep</code>:</b> también correcto; los hilos comprueban cada cierto tiempo.',
        '<b>Sin sincronizar:</b> aparecen condiciones de carrera a propósito, para verlas.'
      ]},
      { titulo: 'Cómo se detecta una condición de carrera', texto: 'Cada recurso cuenta cuántas unidades se han producido y consumido, y calcula el stock esperado. Si el stock real no coincide, la vista lo marca como <b>DESCUADRE</b>: se ha perdido alguna operación.' },
      { titulo: 'Hilos y conceptos aplicados', lista: [
        'Un hilo por productor y consumidor, un hilo de refresco de la vista y un vigilante que detecta cuándo acaban todos.',
        '<code>synchronized</code>, <code>volatile</code>, <code>wait</code>/<code>notifyAll</code>, <code>interrupt</code>/<code>join</code> e hilos daemon.',
        'Swing: los componentes solo se tocan desde el hilo de eventos (EDT) con <code>invokeLater</code>.',
        'Arquitectura MVP con interfaces entre modelo, vista y presentador.'
      ]}
    ],
    etiquetas: ['Java SE', 'Hilos', 'Sincronización', 'wait/notify', 'Swing', 'MVP'],
    repo: ''
  },

  {
    id: 'puntuaciones',
    nombre: 'Servidor de puntuaciones',
    tipo: 'Java · Sockets TCP',
    etapa: '2.º DAM',
    categorias: ['java', 'hilos'],
    color: 'amb',
    icono: 'ti-network',
    resumen: 'Servidor que guarda un ranking de las 10 mejores puntuaciones y cliente Swing, comunicados por un protocolo de texto. Versión secuencial y multihilo.',
    intro: 'Un ranking de puntuaciones en red: un servidor guarda las 10 mejores y un cliente con ventana Swing las consulta y envía otras nuevas. Hay dos versiones del servidor, una secuencial y otra multihilo, para ver la diferencia.',
    secciones: [
      { titulo: 'Cómo funciona', lista: [
        'El servidor escucha en el puerto 1234 y guarda las 10 mejores puntuaciones en un fichero <code>scores.txt</code>.',
        'El cliente se conecta al abrirse. Un botón pide el ranking y, al escribir nombre y puntos, se envía la nueva puntuación y la lista se refresca sola.',
        'El cliente valida los datos antes de enviarlos: nombre no vacío y puntuación entera.'
      ]},
      { titulo: 'Protocolo de texto', lista: [
        'Cada mensaje es una línea y el carácter <code>&amp;</code> separa los datos.',
        '<code>get</code> pide el ranking, <code>score nombre &amp; puntos &amp;</code> añade una puntuación y <code>bye</code> cierra la conexión.'
      ]},
      { titulo: 'Secuencial frente a multihilo', lista: [
        '<b>Secuencial:</b> atiende a un solo cliente; el segundo espera hasta que el primero se va.',
        '<b>Multihilo:</b> acepta conexiones y crea un hilo por cliente, así que varios clientes se atienden a la vez.',
        'El ranking compartido (<code>HighScores</code>) está protegido con <code>synchronized</code> para que ningún hilo lo lea mientras otro lo modifica.'
      ]},
      { titulo: 'Arquitectura', lista: [
        'Dos módulos independientes, servidor y cliente, que solo comparten el protocolo.',
        'El cliente sigue el patrón MVP: vista y modelo nunca se hablan directamente y todo pasa por el presentador.'
      ]}
    ],
    etiquetas: ['Java SE', 'Sockets TCP', 'Hilos', 'synchronized', 'Swing', 'MVP'],
    repo: ''
  },

  {
    id: 'peliculas',
    nombre: 'Catálogo de Películas',
    tipo: 'Java + SQLite · JDBC',
    etapa: 'personal',
    categorias: ['java', 'bd'],
    color: 'acc',
    icono: 'ti-movie',
    resumen: 'Aplicación Java conectada a SQLite con JDBC: añadir películas, buscar por título o género, marcarlas como vistas y ver estadísticas por género.',
    intro: 'Aplicación de consola en Java para llevar un catálogo personal de películas, con los datos guardados en una base de datos SQLite a través de JDBC.',
    secciones: [
      { titulo: 'Qué puede hacer', lista: [
        'Añadir una o varias películas (título, director, género, año y si están vistas).',
        'Listar el catálogo completo y buscar por título o por género.',
        'Marcar una película como vista o pendiente y borrarla.',
        'Ver estadísticas por género: total, vistas y pendientes.'
      ]},
      { titulo: 'Cómo está hecho', lista: [
        '<code>Main</code> se encarga del menú y de validar lo que escribe el usuario.',
        '<code>Pelicula</code> es el modelo y <code>PeliculasDAO</code> concentra todo el acceso a la base de datos, separando datos y lógica.',
        'Consultas con <code>PreparedStatement</code>, conexiones cerradas con <code>try-with-resources</code> e inserciones en lote con transacciones (<code>executeBatch</code>).',
        'La base de datos se crea sola la primera vez que se ejecuta.'
      ]},
      { titulo: 'Qué aprendí', cita: 'Mi primer contacto real con JDBC. Me costó configurar la conexión, pero cuando funcionó fue muy satisfactorio. Siempre hay que cerrar los recursos.' }
    ],
    etiquetas: ['Java SE', 'SQLite', 'JDBC', 'DAO', 'Transacciones'],
    repo: 'https://github.com/alexddios/CatalogoPeliculas'
  },

  {
    id: 'hospital',
    nombre: 'BD Gestión Hospitalaria',
    tipo: 'MySQL · Bases de datos',
    etapa: '1.º DAM',
    categorias: ['bd'],
    color: 'vio',
    icono: 'ti-database',
    resumen: 'Base de datos relacional para pacientes, médicos, citas, habitaciones e ingresos. Modelo ER, scripts DDL y DML, consultas, una vista y un procedimiento almacenado.',
    intro: 'Base de datos relacional en MySQL para gestionar pacientes, médicos, citas, habitaciones e ingresos de un hospital.',
    secciones: [
      { titulo: 'Qué contiene', lista: [
        'Cinco tablas: <code>PACIENTE</code>, <code>MEDICO</code>, <code>CITA</code>, <code>HABITACION</code> e <code>INGRESO</code>.',
        'Scripts separados: estructura (DDL), datos de ejemplo (DML) y consultas frecuentes.',
        'Una vista (<code>agenda_hoy</code>) y un procedimiento almacenado (<code>cancelar_cita</code>).',
        'Diagrama entidad-relación y guía paso a paso para ejecutarlo en MySQL.'
      ]},
      { titulo: 'Decisiones de diseño', lista: [
        '<b>Claves primarias:</b> naturales cuando existe un identificador real (DNI del paciente, nº de colegiado, nº de habitación) y técnicas <code>AUTO_INCREMENT</code> para eventos repetibles como citas e ingresos.',
        '<b>Integridad referencial:</b> claves foráneas entre citas, ingresos, pacientes, médicos y habitaciones, para que no existan datos huérfanos.',
        '<b>Normalización:</b> entidades base separadas de los eventos para evitar duplicidad (hasta 3FN dentro del alcance del ejercicio).',
        '<b>Consistencia extra:</b> <code>UNIQUE</code> en el email del paciente y <code>ENUM</code> para el estado de la cita.'
      ]},
      { titulo: 'Qué aprendí', cita: 'Diseñar bien las claves cambia por completo la facilidad para consultar y mantener los datos. La integridad referencial no es decorativa.' }
    ],
    etiquetas: ['MySQL', 'SQL DDL/DML', 'Diseño ER', 'Vistas', 'Procedimientos', 'DataGrip'],
    repo: 'https://github.com/alexddios/BDTiendaOnline'
  },

  {
    id: 'biblioteca',
    nombre: 'Gestión de Biblioteca',
    tipo: 'Java · Consola',
    etapa: '1.º DAM',
    categorias: ['java'],
    color: 'acc',
    icono: 'ti-book-2',
    resumen: 'Aplicación de consola para gestionar libros, usuarios y préstamos. CRUD completo con POO, herencia (Libro y Revista extienden Publicacion) y persistencia en ficheros.',
    intro: 'Aplicación de consola en Java para gestionar el catálogo y los préstamos de una biblioteca, con todos los datos guardados en ficheros de texto.',
    secciones: [
      { titulo: 'Qué puede hacer', lista: [
        '<b>Publicaciones:</b> alta de libros y revistas, listado completo o solo de las disponibles, búsqueda por título o autor y baja de las que no están prestadas.',
        '<b>Usuarios:</b> registro con nombre y email único, búsqueda por nombre o ID, y baja solo si no tienen préstamos activos. Cada usuario puede tener hasta 3 préstamos a la vez.',
        '<b>Préstamos:</b> se comprueba la disponibilidad y el límite del usuario; la devolución pone la fecha automáticamente; se pueden consultar los préstamos activos y el historial.',
        '<b>Persistencia:</b> los datos se guardan solos en la carpeta <code>datos/</code> y se cargan al arrancar.'
      ]},
      { titulo: 'Cómo está organizado', lista: [
        '<code>modelo</code>: <code>Publicacion</code> (abstracta) con <code>Libro</code> y <code>Revista</code> como subclases, más <code>Usuario</code> y <code>Prestamo</code>.',
        '<code>logica</code>: la clase <code>Biblioteca</code> con las reglas de negocio.',
        '<code>datos</code>: <code>GestorFicheros</code>, que lee y escribe los ficheros.',
        '<code>ui</code>: el menú de consola.'
      ]},
      { titulo: 'Qué aprendí', cita: 'Cómo la herencia hace el código mucho más organizado, y lo importante que es separar responsabilidades desde el principio.' }
    ],
    etiquetas: ['Java SE', 'POO', 'Herencia', 'Abstracción', 'Ficheros', 'java.time'],
    repo: 'https://github.com/alexddios/biblioteca'
  }
];
