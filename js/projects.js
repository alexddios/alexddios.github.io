/* ── Detalle de proyectos (ventana modal) ── */
(function () {
  const P = {
    biblioteca: {
      icon: 'ti-book-2', color: 'acc', grad: '#1e293b',
      name: 'Gestión de Biblioteca',
      type: 'Proyecto académico · Java · Consola',
      intro: 'Aplicación de consola en Java para gestionar el catálogo y los préstamos de una biblioteca, con todos los datos guardados en ficheros de texto.',
      sections: [
        { h: 'Qué puede hacer', list: [
          '<b>Publicaciones:</b> alta de libros y revistas, listado completo o solo de las disponibles, búsqueda por título o autor y baja de las que no están prestadas.',
          '<b>Usuarios:</b> registro con nombre y email único, búsqueda por nombre o ID, y baja solo si no tienen préstamos activos. Cada usuario puede tener hasta 3 préstamos a la vez.',
          '<b>Préstamos:</b> se comprueba la disponibilidad y el límite del usuario; la devolución pone la fecha automáticamente; se pueden consultar los préstamos activos y el historial.',
          '<b>Persistencia:</b> los datos se guardan solos en la carpeta <code>datos/</code> y se cargan al arrancar.'
        ]},
        { h: 'Cómo está organizado', list: [
          '<code>modelo</code>: <code>Publicacion</code> (abstracta) con <code>Libro</code> y <code>Revista</code> como subclases, más <code>Usuario</code> y <code>Prestamo</code>.',
          '<code>logica</code>: la clase <code>Biblioteca</code> con las reglas de negocio.',
          '<code>datos</code>: <code>GestorFicheros</code>, que lee y escribe los ficheros.',
          '<code>ui</code>: el menú de consola.'
        ]},
        { h: 'Qué aprendí', quote: 'Cómo la herencia hace el código mucho más organizado, y lo importante que es separar responsabilidades desde el principio.' }
      ],
      tags: ['Java SE', 'POO', 'Herencia', 'Abstracción', 'Ficheros', 'java.time'],
      links: [{ label: 'Ver código en GitHub', url: 'https://github.com/alexddios/biblioteca' }]
    },

    hospital: {
      icon: 'ti-database', color: 'acc2', grad: '#1e1b4b',
      name: 'BD Gestión Hospitalaria',
      type: 'Proyecto académico · MySQL · Bases de datos',
      intro: 'Base de datos relacional en MySQL para gestionar pacientes, médicos, citas, habitaciones e ingresos de un hospital.',
      sections: [
        { h: 'Qué contiene', list: [
          'Cinco tablas: <code>PACIENTE</code>, <code>MEDICO</code>, <code>CITA</code>, <code>HABITACION</code> e <code>INGRESO</code>.',
          'Scripts separados: estructura (DDL), datos de ejemplo (DML) y consultas frecuentes.',
          'Una vista (<code>agenda_hoy</code>) y un procedimiento almacenado (<code>cancelar_cita</code>).',
          'Diagrama entidad-relación y guía paso a paso para ejecutarlo en MySQL.'
        ]},
        { h: 'Decisiones de diseño', list: [
          '<b>Claves primarias:</b> naturales cuando existe un identificador real (DNI del paciente, nº de colegiado, nº de habitación) y técnicas <code>AUTO_INCREMENT</code> para eventos repetibles como citas e ingresos.',
          '<b>Integridad referencial:</b> claves foráneas entre citas, ingresos, pacientes, médicos y habitaciones, para que no existan datos huérfanos.',
          '<b>Normalización:</b> entidades base separadas de los eventos para evitar duplicidad (hasta 3FN dentro del alcance del ejercicio).',
          '<b>Consistencia extra:</b> <code>UNIQUE</code> en el email del paciente y <code>ENUM</code> para el estado de la cita.'
        ]},
        { h: 'Qué aprendí', quote: 'Diseñar bien las claves cambia por completo la facilidad para consultar y mantener los datos. La integridad referencial no es decorativa.' }
      ],
      tags: ['MySQL', 'SQL DDL/DML', 'Diseño ER', 'Vistas', 'Procedimientos', 'DataGrip'],
      links: [{ label: 'Ver código en GitHub', url: 'https://github.com/alexddios/BDTiendaOnline' }]
    },

    peliculas: {
      icon: 'ti-movie', color: 'acc3', grad: '#064e3b',
      name: 'Catálogo de Películas',
      type: 'Proyecto personal · Java + SQLite · JDBC',
      intro: 'Aplicación de consola en Java para llevar un catálogo personal de películas, con los datos guardados en una base de datos SQLite a través de JDBC.',
      sections: [
        { h: 'Qué puede hacer', list: [
          'Añadir una o varias películas (título, director, género, año y si están vistas).',
          'Listar el catálogo completo y buscar por título o por género.',
          'Marcar una película como vista o pendiente y borrarla.',
          'Ver estadísticas por género: total, vistas y pendientes.'
        ]},
        { h: 'Cómo está hecho', list: [
          '<code>Main</code> se encarga del menú y de validar lo que escribe el usuario.',
          '<code>Pelicula</code> es el modelo y <code>PeliculasDAO</code> concentra todo el acceso a la base de datos, separando datos y lógica.',
          'Consultas con <code>PreparedStatement</code>, conexiones cerradas con <code>try-with-resources</code> e inserciones en lote con transacciones (<code>executeBatch</code>).',
          'La base de datos se crea sola la primera vez que se ejecuta.'
        ]},
        { h: 'Qué aprendí', quote: 'Mi primer contacto real con JDBC. Me costó configurar la conexión, pero cuando funcionó fue muy satisfactorio. Siempre hay que cerrar los recursos.' }
      ],
      tags: ['Java SE', 'SQLite', 'JDBC', 'DAO', 'Transacciones'],
      links: [{ label: 'Ver código en GitHub', url: 'https://github.com/alexddios/CatalogoPeliculas' }]
    },

    puntuaciones: {
      icon: 'ti-network', color: 'acc', grad: '#1e293b',
      name: 'Servidor de puntuaciones',
      type: 'Proyecto académico · Java · Sockets TCP',
      intro: 'Un ranking de puntuaciones en red: un servidor guarda las 10 mejores y un cliente con ventana Swing las consulta y envía otras nuevas. Hay dos versiones del servidor, una secuencial y otra multihilo, para ver la diferencia.',
      sections: [
        { h: 'Cómo funciona', list: [
          'El servidor escucha en el puerto 1234 y guarda las 10 mejores puntuaciones en un fichero <code>scores.txt</code>.',
          'El cliente se conecta al abrirse. Un botón pide el ranking y, al escribir nombre y puntos, se envía la nueva puntuación y la lista se refresca sola.',
          'El cliente valida los datos antes de enviarlos: nombre no vacío y puntuación entera.'
        ]},
        { h: 'Protocolo de texto', list: [
          'Cada mensaje es una línea y el carácter <code>&amp;</code> separa los datos.',
          '<code>get</code> pide el ranking, <code>score nombre &amp; puntos &amp;</code> añade una puntuación y <code>bye</code> cierra la conexión.'
        ]},
        { h: 'Secuencial frente a multihilo', list: [
          '<b>Secuencial:</b> atiende a un solo cliente; el segundo espera hasta que el primero se va.',
          '<b>Multihilo:</b> acepta conexiones y crea un hilo por cliente, así que varios clientes se atienden a la vez.',
          'El ranking compartido (<code>HighScores</code>) está protegido con <code>synchronized</code> para que ningún hilo lo lea mientras otro lo modifica.'
        ]},
        { h: 'Arquitectura', list: [
          'Dos módulos independientes, servidor y cliente, que solo comparten el protocolo.',
          'El cliente sigue el patrón MVP: vista y modelo nunca se hablan directamente y todo pasa por el presentador.'
        ]}
      ],
      tags: ['Java SE', 'Sockets TCP', 'Hilos', 'synchronized', 'Swing', 'MVP'],
      links: []
    },

    productor: {
      icon: 'ti-arrows-shuffle', color: 'acc2', grad: '#1e1b4b',
      name: 'Productor-Consumidor',
      type: 'Proyecto académico · Java · Concurrencia',
      intro: 'Simulación del problema clásico del productor-consumidor: varios hilos producen unidades de uno o varios recursos compartidos y otros las consumen, mientras una ventana Swing muestra el stock y lo que hace cada hilo en tiempo real.',
      sections: [
        { h: 'Qué se puede configurar', list: [
          'Número de productores y consumidores, recursos compartidos y límites de stock.',
          'Reparto fijo (cada hilo trabaja con un recurso) o variable (elige al azar entre todos).',
          'Iniciar, pausar y detener la simulación en cualquier momento.'
        ]},
        { h: 'Tres modos de sincronización', list: [
          '<b>Sincronizado con <code>wait</code>/<code>notifyAll</code>:</b> correcto; los hilos que no pueden actuar se bloquean sin gastar CPU.',
          '<b>Sincronizado con <code>sleep</code>:</b> también correcto; los hilos comprueban cada cierto tiempo.',
          '<b>Sin sincronizar:</b> aparecen condiciones de carrera a propósito, para verlas.'
        ]},
        { h: 'Cómo se detecta una condición de carrera', text: 'Cada recurso cuenta cuántas unidades se han producido y consumidas, y calcula el stock esperado. Si el stock real no coincide, la vista lo marca como <b>DESCUADRE</b>: se ha perdido alguna operación.' },
        { h: 'Hilos y conceptos aplicados', list: [
          'Un hilo por productor y consumidor, un hilo de refresco de la vista y un vigilante que detecta cuándo acaban todos.',
          '<code>synchronized</code>, <code>volatile</code>, <code>wait</code>/<code>notifyAll</code>, <code>interrupt</code>/<code>join</code> e hilos daemon.',
          'Swing: los componentes solo se tocan desde el hilo de eventos (EDT) con <code>invokeLater</code>.',
          'Arquitectura MVP con interfaces entre modelo, vista y presentador.'
        ]}
      ],
      tags: ['Java SE', 'Hilos', 'Sincronización', 'wait/notify', 'Swing', 'MVP'],
      links: []
    },

    fuego: {
      icon: 'ti-flame', color: 'acc3', grad: '#064e3b',
      name: 'Fire Animation',
      type: 'Proyecto académico · Java · Swing',
      intro: 'Efecto de fuego procedural en tiempo real, el clásico de la demoscene, sobre una matriz de 320 × 200 celdas. Tiene un panel de control para iniciar, pausar y parar, y para cambiar los parámetros del fuego mientras se anima.',
      sections: [
        { h: 'El algoritmo', list: [
          'Cada celda guarda una temperatura de 0 (frío) a 255 (máximo calor).',
          'En la fila inferior aparecen chispas (255) y puntos fríos (0) al azar, lo que da formas irregulares a las llamas.',
          'Después el calor sube: cada celda pasa a ser la media de sí misma y de las tres de debajo, menos un enfriamiento aleatorio. Por eso las llamas se apagan con la altura.'
        ]},
        { h: 'Interfaz', list: [
          'Controles: porcentaje de chispas, puntos fríos y enfriamiento.',
          'Panel de datos con estado, pasos, FPS y valores actuales.',
          'Tema oscuro con botones, deslizadores y selector dibujados a medida, y tres paletas (clásica, azul y verde) que cambian el fuego y la interfaz.'
        ]},
        { h: 'Hilos y sincronización', list: [
          'Un hilo calcula el fuego (≈ 30 pasos por segundo) y otro lo pinta (≈ 60 veces por segundo), además del hilo de eventos de Swing.',
          'Un cerrojo común en el modelo evita que la vista lea el fuego a medio actualizar; la vista recibe una copia de las temperaturas.',
          '<code>volatile</code> para los datos que escribe un hilo y leen otros, y <code>invokeLater</code> para actualizar la interfaz desde el hilo correcto.',
          'Doble buffer al pintar para evitar parpadeos.'
        ]},
        { h: 'Arquitectura', text: 'Patrón MVP (modelo, vista, presentador) con interfaces, solo con la librería estándar de Java (Swing y AWT).' }
      ],
      tags: ['Java SE', 'Hilos', 'Swing', 'Doble buffer', 'MVP'],
      links: []
    },

    sprites: {
      icon: 'ti-rocket', color: 'acc4', grad: '#431407',
      name: 'Animaciones con sprites',
      type: 'Proyecto académico · Java · Swing · Videojuegos',
      intro: 'Práctica de Introducción a los videojuegos: animaciones a partir de hojas de sprites y un pequeño juego de naves, hechos en Java con Swing y arquitectura MVP.',
      sections: [
        { h: 'Dos programas en uno', list: [
          '<b>Animaciones:</b> diez animaciones de hojas de sprites en una rejilla de 5 × 2. Cada animación tiene su propio hilo y avanza de frame a su ritmo, mientras la vista repinta unas 60 veces por segundo.',
          '<b>Videojuego:</b> una nave que se controla con giro, empuje e inercia (flechas o A, D, W), con otras naves que vuelan solas.'
        ]},
        { h: 'Idea principal', text: 'El modelo solo maneja números (posiciones, velocidades, frames) y las imágenes solo existen en la vista. Un catálogo guarda los datos de cada hoja (ruta, columnas, filas y pasos) y se inyecta desde <code>Main</code> al modelo y a la vista.' },
        { h: 'Conceptos aplicados', list: [
          'Recorte de hojas de sprites y animación por frames.',
          'Un hilo por animación y un hilo de repintado.',
          'Lienzo con doble buffer.',
          'MVP con objetos de transferencia entre presentador y vista, e inyección de dependencias.'
        ]}
      ],
      tags: ['Java SE', 'Sprites', 'Hilos', 'Swing', 'MVP', 'Videojuegos'],
      links: [{ label: 'Ver código en GitHub', url: 'https://github.com/alexddios/AnimacionesSprites' }]
    }
  };

  const RGBA = { acc: '56,189,248', acc2: '129,140,248', acc3: '52,211,153', acc4: '251,146,60' };

  const modal = document.getElementById('project-modal');
  if (!modal) return;
  const hero = modal.querySelector('.pm-hero');
  const content = modal.querySelector('.pm-content');
  const closeBtn = modal.querySelector('.pm-close');
  let lastFocus = null;

  function render(id) {
    const p = P[id];
    hero.style.background = 'linear-gradient(135deg,' + p.grad + ',#0f172a)';
    hero.innerHTML = '<i class="ti ' + p.icon + '" style="color:var(--' + p.color + ')"></i>';
    let html = '<div class="pm-type">' + p.type + '</div>' +
      '<h3 class="pm-title" id="pm-title">' + p.name + '</h3>' +
      '<p class="pm-intro">' + p.intro + '</p>';
    p.sections.forEach(function (s) {
      html += '<div class="pm-sec"><div class="pm-sec-title">// ' + s.h + '</div>';
      if (s.list) html += '<ul>' + s.list.map(function (li) { return '<li>' + li + '</li>'; }).join('') + '</ul>';
      if (s.text) html += '<p>' + s.text + '</p>';
      if (s.quote) html += '<p class="pm-quote">"' + s.quote + '"</p>';
      html += '</div>';
    });
    html += '<div class="project-tags pm-tags">' + p.tags.map(function (t) {
      return '<span class="ptag" style="background:rgba(' + RGBA[p.color] + ',0.1);color:var(--' + p.color + ')">' + t + '</span>';
    }).join('') + '</div>';
    if (p.links.length) {
      html += '<div class="pm-links">' + p.links.map(function (l) {
        return '<a class="btn-ghost" href="' + l.url + '" target="_blank" rel="noopener"><i class="ti ti-brand-github"></i> ' + l.label + '</a>';
      }).join('') + '</div>';
    }
    content.innerHTML = html;
    modal.querySelector('.pm-panel').scrollTop = 0;
  }

  function open(id) {
    if (!P[id]) return;
    lastFocus = document.activeElement;
    render(id);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  document.querySelectorAll('.project-card[data-project]').forEach(function (card) {
    const more = document.createElement('div');
    more.className = 'project-more';
    more.innerHTML = 'Ver detalles <i class="ti ti-arrow-right"></i>';
    card.querySelector('.project-body').appendChild(more);
    card.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;      // el enlace a GitHub sigue funcionando
      open(card.dataset.project);
    });
    card.addEventListener('keydown', function (e) {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card.dataset.project); }
    });
  });

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {                    // el foco no se sale de la ventana
      const f = modal.querySelectorAll('a[href], button');
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
