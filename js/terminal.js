/* ═══════════════════════════════════════════════
   terminal.js · una terminal para moverse por la web
   Se abre con Ctrl+K (⌘K en Mac), con la tecla / o con el botón de la barra.
   Comandos: help, ls, cd, run, whoami, theme, cv, github, linkedin, email…
   Tab completa, ↑ ↓ recorren sugerencias o el historial, Esc cierra.
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';

  const { $, $$, esc, reducedMotion } = window.Portfolio;
  const RAIZ = new URL('..', document.currentScript.src).href;   // carpeta raíz de la web
  const PROYECTOS = window.PROYECTOS || [];
  const actual = document.body.dataset.id || null;                // id del proyecto de esta página
  const ruta = document.body.dataset.ruta || null;                // otras páginas (términos)
  const enPortada = !actual && !ruta;
  const EMAIL = 'alexdediospallicer@gmail.com';
  const ENLACES = {
    github: 'https://github.com/alexddios',
    linkedin: 'https://www.linkedin.com/in/alex-de-dios-pallicer-ab44a5409/'
  };
  const SECCIONES = [
    ['sobre', 'Sobre mí'], ['proyectos', 'Proyectos'], ['stack', 'Stack'],
    ['trayectoria', 'Trayectoria'], ['contacto', 'Contacto']
  ];
  /* Otros nombres que también llevan a cada proyecto */
  const ALIAS = {
    juego: 'videojuego', naves: 'videojuego', nave: 'videojuego',
    sprites: 'animaciones', fire: 'fuego',
    consumidor: 'productor', servidor: 'puntuaciones', scores: 'puntuaciones',
    suma: 'matrices', matriz: 'matrices',
    recarga: 'estacion', coches: 'estacion', examen: 'estacion'
  };
  PROYECTOS.forEach((p) => { ALIAS[p.pagina.split('/').pop().replace('.html', '')] = p.id; });
  const cwd = enPortada ? '~' : actual ? '~/proyectos/' + actual : '~/' + ruta;
  const inicioCarga = Date.now();

  const normal = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const proyecto = (id) => PROYECTOS.find((p) => p.id === id);
  const urlDe = (ruta) => new URL(ruta, RAIZ).href;

  /* Secciones de la documentación de esta página (solo en las páginas de proyecto) */
  const secDoc = enPortada ? [] : [...(document.getElementById('simulacion') ? [['simulacion', 'Simulación']] : []), ...$$('.toc li:not(.toc-sub) > a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a.textContent.trim()])];

  /* ─── Interfaz ─── */
  const capa = document.createElement('div');
  capa.className = 'term-capa';
  capa.hidden = true;
  capa.innerHTML = `
    <div class="term" role="dialog" aria-modal="true" aria-labelledby="term-titulo">
      <div class="term-bar">
        <span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
        <span class="term-titulo" id="term-titulo">alex@dam: ${esc(cwd)}</span>
        <button type="button" class="term-cerrar" aria-label="Cerrar la terminal">esc</button>
      </div>
      <div class="term-out" id="term-out" role="log" aria-live="polite"></div>
      <form class="term-linea" autocomplete="off">
        <label class="term-prompt" for="term-in"><span class="tp-u">alex@dam:</span><span class="tp-p">${esc(cwd)}</span>$</label>
        <input id="term-in" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="go"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="term-sug" placeholder="escribe help" />
      </form>
      <ul class="term-sug" id="term-sug" role="listbox" aria-label="Sugerencias"></ul>
      <p class="term-pie"><kbd>Tab</kbd> completar <kbd>↑</kbd><kbd>↓</kbd> elegir <kbd>Enter</kbd> ejecutar <kbd>Esc</kbd> cerrar</p>
    </div>`;
  document.body.appendChild(capa);
  const out = $('#term-out', capa);
  const input = $('#term-in', capa);
  const sugLista = $('#term-sug', capa);

  /* Botón en la barra de navegación */
  const acciones = $('.nav-actions');
  if (acciones) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'icon-btn term-btn';
    b.setAttribute('aria-label', 'Abrir la terminal');
    b.setAttribute('aria-keyshortcuts', 'Control+K /');
    b.title = 'Terminal (Ctrl+K o /)';
    b.innerHTML = '<i class="ti ti-terminal-2" aria-hidden="true"></i>';
    b.addEventListener('click', () => abrir());
    acciones.prepend(b);
  }
  /* Pista en el pie */
  const pie = $('.footer-inner p');
  if (pie) {
    const h = document.createElement('button');
    h.type = 'button';
    h.className = 'term-pista';
    h.innerHTML = 'pulsa <kbd>/</kbd> para abrir la terminal';
    h.addEventListener('click', () => abrir());
    pie.after(h);
  }

  /* ─── Salida ─── */
  function imprimir(htmlLinea, clase = '') {
    const p = document.createElement('div');
    p.className = 'tl ' + clase;
    p.innerHTML = htmlLinea;
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
    return p;
  }
  /* Un trozo clicable que ejecuta un comando */
  const cmdBtn = (comando, texto = comando, clase = '') => `<button type="button" class="tl-run ${clase}" data-run="${esc(comando)}">${esc(texto)}</button>`;
  out.addEventListener('click', (e) => {
    const b = e.target.closest('[data-run], [data-fill]');
    if (!b) return;
    if (b.dataset.fill) { input.value = b.dataset.fill; pintarSugerencias(); }
    else ejecutar(b.dataset.run);
    if (!capa.hidden) input.focus();
  });

  function bienvenida() {
    imprimir(`<span class="t-dim">Terminal del portfolio. Escribe</span> ${cmdBtn('help')} <span class="t-dim">o prueba</span> ${cmdBtn('ls')} · ${cmdBtn('cd fuego')} · ${cmdBtn('whoami')}`);
  }

  /* ─── Destinos de cd ─── */
  function resolver(arg) {
    let a = normal(arg || '~').replace(/^\.\//, '').replace(/\/+$/, '');
    if (a === '' || a === '~' || a === '/' || a === 'inicio' || a === 'home') return enPortada ? { tipo: 'arriba' } : { tipo: 'ir', url: RAIZ, nombre: '~' };
    if (a === '..') return enPortada ? { tipo: 'nada', texto: 'ya estás en ~' } : actual ? { tipo: 'ir', url: RAIZ + '#proyectos', nombre: '~/proyectos' } : { tipo: 'ir', url: RAIZ, nombre: '~' };
    if (a === '.') return { tipo: 'nada', texto: 'sigues en ' + cwd };
    a = a.replace(/^~\//, '').replace(/^\.\.\//, '').replace(/^proyectos\//, '');
    if (a === 'cv' || a === 'curriculum' || a === 'curriculumvitae.pdf') return { tipo: 'cv' };
    if (['terminos', 'terminos.html', 'privacidad', 'legal'].includes(a)) return ruta === 'terminos' ? { tipo: 'arriba' } : { tipo: 'ir', url: urlDe('terminos.html'), nombre: '~/terminos' };
    // Secciones de la portada
    const sec = SECCIONES.find(([id]) => id === a);
    if (sec) {
      return enPortada ? { tipo: 'scroll', id: sec[0], nombre: sec[1] } : { tipo: 'ir', url: RAIZ + '#' + sec[0], nombre: '~/' + sec[0] };
    }
    // Secciones de la documentación de esta página
    const doc = secDoc.find(([id]) => normal(id) === a);
    if (doc) return { tipo: 'scroll', id: doc[0], nombre: doc[1] };
    const sub = !enPortada && $$('.doc [id]').find((el) => normal(el.id) === a);
    if (sub) return { tipo: 'scroll', id: sub.id, nombre: sub.textContent.trim() };
    // Proyectos (id exacto, alias o principio único)
    let id = proyecto(a) ? a : proyecto(ALIAS[a]) ? ALIAS[a] : null;
    if (!id) {
      const candidatos = PROYECTOS.filter((p) => p.id.startsWith(a));
      if (candidatos.length === 1) id = candidatos[0].id;
      else if (candidatos.length > 1) return { tipo: 'nada', texto: 'hay varios: ' + candidatos.map((p) => p.id).join(', ') };
    }
    if (id) {
      if (id === actual) return { tipo: 'arriba' };
      const p = proyecto(id);
      return { tipo: 'ir', url: urlDe(p.pagina), nombre: '~/proyectos/' + id };
    }
    return null;
  }

  function irA(destino, comando) {
    switch (destino.tipo) {
      case 'arriba':
        cerrar();
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        break;
      case 'scroll': {
        const el = document.getElementById(destino.id);
        if (!el) return imprimir(`${esc(comando)}: no encuentro la sección`, 't-err');
        cerrar();
        window.Portfolio.irA(el);
        history.replaceState(null, '', '#' + destino.id);
        break;
      }
      case 'ir':
        imprimir(`<span class="t-dim">→ ${esc(destino.nombre)}</span>`);
        cerrar();
        if (window.Portfolio.navegar) window.Portfolio.navegar(destino.url);
        else location.href = destino.url;
        break;
      case 'cv':
        abrirFuera(urlDe('CurrículumVitae.pdf'), 'CurrículumVitae.pdf');
        break;
      case 'nada':
        imprimir(esc(destino.texto), 't-dim');
        break;
    }
  }

  function abrirFuera(url, nombre) {
    // Un enlace pulsado por código: window.open con noopener no deja saber si se ha abierto
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.click();
    imprimir(`<span class="t-dim">abriendo</span> <a href="${esc(url)}" target="_blank" rel="noopener">${esc(nombre)}</a> <span class="t-dim">en otra pestaña</span>`);
  }

  /* ─── Comandos ─── */
  const COMANDOS = {
    help: {
      ayuda: 'lista de comandos',
      run() {
        const filas = Object.entries(COMANDOS).filter(([, c]) => !c.oculto)
          .map(([n, c]) => {
            const conArg = c.uso && c.uso.includes('<');
            const boton = conArg ? `<button type="button" class="tl-run t-acc" data-fill="${esc(n + ' ')}">${esc(c.uso)}</button>` : cmdBtn(n, c.uso || n, 't-acc');
            return `<span class="t-row">${boton}<span class="t-dim">${esc(c.ayuda)}</span></span>`;
          });
        imprimir(`<div class="t-tabla">${filas.join('')}</div>`);
      }
    },
    ls: {
      ayuda: 'lo que hay en esta carpeta',
      uso: 'ls [proyectos]',
      run(args) {
        const a = normal(args[0] || '').replace(/\/+$/, '');
        if (a === 'proyectos' || a === '~/proyectos' || (!enPortada && a === '..')) return listarProyectos();
        if (a && a !== '.' && a !== '~') return imprimir(`ls: no existe ${esc(args[0])}`, 't-err');
        if (enPortada || a === '~') {
          const items = SECCIONES.map(([id, n]) => cmdBtn('cd ' + id, id + '/', 't-dir'));
          items.push(cmdBtn('cv', 'CurrículumVitae.pdf', 't-file'), cmdBtn('cd terminos', 'terminos.html', 't-file'));
          imprimir(items.join(''), 't-ls');
        } else {
          imprimir(secDoc.map(([id, n]) => cmdBtn('cd ' + id, id + '/', 't-dir')).join(''), 't-ls');
          if (actual) imprimir(`<span class="t-dim">la documentación de ${esc(proyecto(actual)?.nombre || actual)}; los demás proyectos con</span> ${cmdBtn('ls ..')}`);
        }
      }
    },
    cd: {
      ayuda: 'ir a una sección o a un proyecto',
      uso: 'cd <destino>',
      run(args, linea) {
        const d = resolver(args[0]);
        if (!d) return imprimir(`cd: no existe ${esc(args[0])} · prueba ${cmdBtn('ls')}`, 't-err');
        irA(d, linea);
      }
    },
    run: {
      ayuda: 'abrir la simulación de un proyecto',
      uso: 'run <proyecto>',
      run(args) {
        if (!args[0] && actual) return irA({ tipo: 'scroll', id: 'simulacion', nombre: 'Simulación' });
        if (!args[0]) return imprimir(`uso: run &lt;proyecto&gt; · por ejemplo ${cmdBtn('run fuego')}`, 't-dim');
        const d = resolver(args[0]);
        if (!d || (d.tipo !== 'ir' && d.tipo !== 'arriba')) return imprimir(`run: no hay ningún proyecto llamado ${esc(args[0])}`, 't-err');
        if (d.tipo === 'arriba') return irA({ tipo: 'scroll', id: 'simulacion', nombre: 'Simulación' });
        irA({ ...d, url: d.url + '#simulacion' });
      }
    },
    whoami: {
      ayuda: 'quién soy',
      run() {
        imprimir('<strong>Álex De Dios</strong> · estudiante de 2.º de DAM');
        imprimir('Java, bases de datos, hilos y, últimamente, videojuegos.', 't-dim');
        imprimir(`Busco prácticas para 2026–2027 → ${cmdBtn('email')} ${cmdBtn('linkedin')} ${cmdBtn('cv')}`);
      }
    },
    neofetch: {
      ayuda: 'resumen del sistema',
      run() {
        const minutos = Math.max(1, Math.round((Date.now() - inicioCarga) / 60000));
        const enDesarrollo = PROYECTOS.filter((p) => p.enDesarrollo).length;
        const logo = [
          '   ___  ',
          '  / _ \\ ',
          ' | |_| |',
          ' |  _  |',
          ' |_| |_|',
          '        '
        ];
        const datos = [
          '<span class="t-acc">alex</span>@<span class="t-acc">dam</span>',
          '<span class="t-dim">────────────</span>',
          `<span class="t-acc">Curso</span>: 2.º DAM`,
          `<span class="t-acc">Lenguaje</span>: Java`,
          `<span class="t-acc">Proyectos</span>: ${PROYECTOS.length} (${enDesarrollo} en desarrollo)`,
          `<span class="t-acc">Tema</span>: ${window.Portfolio.esOscuro() ? 'oscuro' : 'claro'}`,
          `<span class="t-acc">Uptime</span>: ${minutos} min`,
          '<span class="t-col" style="--k:#5eead4"></span><span class="t-col" style="--k:#a5b4fc"></span><span class="t-col" style="--k:#fbbf24"></span><span class="t-col" style="--k:#fda4af"></span>'
        ];
        const filas = Math.max(logo.length, datos.length);
        const lineas = [];
        for (let i = 0; i < filas; i++) lineas.push(`<span class="t-logo">${esc(logo[i] || ''.padEnd(8))}</span>  ${datos[i] || ''}`);
        imprimir(lineas.join('\n'), 't-pre');
      }
    },
    theme: {
      ayuda: 'cambiar el tema',
      uso: 'theme [light|dark]',
      run(args) {
        const quiero = normal(args[0] || '');
        const oscuro = window.Portfolio.esOscuro();
        const ir = quiero === '' ? !oscuro : ['dark', 'oscuro'].includes(quiero) ? true : ['light', 'claro'].includes(quiero) ? false : null;
        if (ir === null) return imprimir(`theme: usa light o dark`, 't-err');
        if (ir !== oscuro) $('#theme-toggle')?.click();
        imprimir(`tema ${ir ? 'oscuro' : 'claro'}`, 't-dim');
      }
    },
    cv: { ayuda: 'abrir mi currículum (PDF)', run() { irA({ tipo: 'cv' }); } },
    github: { ayuda: 'mi perfil de GitHub', run() { abrirFuera(ENLACES.github, 'github.com/alexddios'); } },
    linkedin: { ayuda: 'mi perfil de LinkedIn', run() { abrirFuera(ENLACES.linkedin, 'LinkedIn'); } },
    email: {
      ayuda: 'copiar mi email',
      run() {
        const linea = imprimir(`<a href="mailto:${EMAIL}">${EMAIL}</a>`);
        if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(() => { linea.insertAdjacentHTML('beforeend', ' <span class="t-ok">copiado</span>'); }, () => {});
      }
    },
    pwd: { ayuda: 'dónde estás', run() { imprimir(esc(cwd)); } },
    history: {
      ayuda: 'comandos anteriores',
      run() {
        if (!historial.length) return imprimir('el historial está vacío', 't-dim');
        imprimir(historial.map((h, i) => `<span class="t-dim">${String(i + 1).padStart(3)}</span>  ${cmdBtn(h)}`).join('\n'), 't-pre');
      }
    },
    clear: { ayuda: 'limpiar la pantalla', run() { out.textContent = ''; } },
    exit: { ayuda: 'cerrar la terminal', run() { cerrar(); } },
    // Ocultos (no salen en help)
    echo: { oculto: true, run(args) { imprimir(esc(args.join(' '))); } },
    date: { oculto: true, run() { imprimir(esc(new Date().toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'short' }))); } },
    sudo: { oculto: true, run() { imprimir('alex no está en el archivo sudoers. Este incidente será reportado.', 't-err'); } },
    rm: { oculto: true, run() { imprimir('rm: aquí no se borra nada', 't-err'); } },
    vim: { oculto: true, run() { imprimir('para salir de vim: <kbd>Esc</kbd> <kbd>:q!</kbd> · aquí basta con <kbd>Esc</kbd>', 't-dim'); } },
    java: { oculto: true, run() { imprimir('Error: no se ha encontrado o cargado la clase principal. Prueba con ' + cmdBtn('run fuego'), 't-err'); } }
  };
  COMANDOS.open = { oculto: true, run: COMANDOS.cd.run };
  COMANDOS.cat = { oculto: true, run(args) { if (/cv|curr/i.test(args[0] || '')) irA({ tipo: 'cv' }); else imprimir(`cat: ${esc(args[0] || '')}: no es un fichero de texto`, 't-err'); } };
  COMANDOS.ll = { oculto: true, run: COMANDOS.ls.run };
  COMANDOS.dir = { oculto: true, run: COMANDOS.ls.run };
  COMANDOS.ayuda = { oculto: true, run: COMANDOS.help.run };
  COMANDOS.cls = { oculto: true, run: COMANDOS.clear.run };

  function listarProyectos() {
    const filas = PROYECTOS.map((p) =>
      `<span class="t-row">${cmdBtn('cd ' + p.id, p.id + '/', 't-dir')}<span>${esc(p.nombre)}${p.enDesarrollo ? ' <span class="t-wip">en desarrollo</span>' : ''}${p.id === actual ? ' <span class="t-dim">← aquí</span>' : ''}</span></span>`);
    imprimir(`<div class="t-tabla">${filas.join('')}</div>`);
  }

  /* ─── Ejecutar ─── */
  const historial = JSON.parse(sessionStorage.getItem('term-historial') || '[]');
  let posHist = historial.length;

  function ejecutar(linea) {
    linea = linea.trim();
    imprimir(`<span class="tp-u">alex@dam</span>:<span class="tp-p">${esc(cwd)}</span>$ ${esc(linea)}`, 't-cmd');
    input.value = '';
    pintarSugerencias();
    if (!linea) return;
    if (historial[historial.length - 1] !== linea) {
      historial.push(linea);
      if (historial.length > 50) historial.shift();
      sessionStorage.setItem('term-historial', JSON.stringify(historial));
    }
    posHist = historial.length;
    enHistorial = false;
    const [nombre, ...args] = linea.split(/\s+/);
    const c = COMANDOS[normal(nombre)];
    if (c) return c.run(args, linea);
    // Si escribe directamente un destino (por ejemplo «fuego»), se entiende como cd
    const d = resolver(linea);
    if (d && d.tipo !== 'nada') return irA(d, linea);
    imprimir(`comando no encontrado: ${esc(nombre)} · escribe ${cmdBtn('help')}`, 't-err');
  }

  /* ─── Sugerencias y autocompletado ─── */
  let sugerencias = [];
  let elegida = -1;

  function destinos() {
    const lista = [];
    if (enPortada) SECCIONES.forEach(([id, n]) => lista.push({ texto: 'cd ' + id, nota: n }));
    else secDoc.forEach(([id, n]) => lista.push({ texto: 'cd ' + id, nota: n }));
    PROYECTOS.forEach((p) => { if (p.id !== actual) lista.push({ texto: 'cd ' + p.id, nota: p.nombre }); });
    if (!enPortada) lista.push({ texto: 'cd ..', nota: 'volver a los proyectos' }, { texto: 'cd ~', nota: 'portada' });
    return lista;
  }

  function calcular(valor) {
    // Como normal(), pero conservando el espacio del final
    const v = valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\s+/, '').replace(/\s+/g, ' ');
    if (!v) {
      return [
        { texto: 'ls', nota: 'lo que hay aquí' },
        { texto: enPortada ? 'ls proyectos' : 'run', nota: enPortada ? 'los 6 proyectos' : 'ir a la simulación' },
        { texto: 'whoami', nota: 'quién soy' },
        { texto: 'theme', nota: 'cambiar el tema' },
        { texto: 'help', nota: 'todos los comandos' }
      ];
    }
    const [cmd, ...resto] = v.split(/\s+/);
    if (v.includes(' ')) {
      const arg = resto.join(' ');
      if (cmd === 'cd' || cmd === 'open') return destinos().filter((d) => normal(d.texto.slice(3)).startsWith(arg)).map((d) => ({ ...d, texto: cmd + d.texto.slice(2) }));
      if (cmd === 'run') return PROYECTOS.filter((p) => p.id.startsWith(arg)).map((p) => ({ texto: 'run ' + p.id, nota: p.nombre }));
      if (cmd === 'theme') return ['light', 'dark'].filter((t) => t.startsWith(arg)).map((t) => ({ texto: 'theme ' + t, nota: t === 'light' ? 'claro' : 'oscuro' }));
      if (cmd === 'ls') return ['proyectos'].filter((t) => t.startsWith(arg)).map((t) => ({ texto: 'ls ' + t, nota: 'los proyectos' }));
      return [];
    }
    const porComando = Object.entries(COMANDOS).filter(([n, c]) => !c.oculto && n.startsWith(cmd)).map(([n, c]) => ({ texto: c.uso && c.uso.includes('<') ? n + ' ' : n, nota: c.ayuda }));
    const porDestino = destinos().filter((d) => normal(d.texto.slice(3)).startsWith(cmd) || normal(d.nota).split(/\s+/).some((w) => w.startsWith(cmd)));
    return [...porComando, ...porDestino];
  }

  function pintarSugerencias() {
    sugerencias = calcular(input.value).slice(0, 7);
    elegida = -1;
    sugLista.innerHTML = sugerencias.map((s, i) =>
      `<li role="option" id="term-sug-${i}" aria-selected="false" data-i="${i}"><span class="ts-cmd">${esc(s.texto.trim())}</span><span class="ts-nota">${esc(s.nota)}</span></li>`).join('');
    input.setAttribute('aria-expanded', String(sugerencias.length > 0));
    input.removeAttribute('aria-activedescendant');
  }
  function marcar(i) {
    elegida = i;
    $$('li', sugLista).forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', 'term-sug-' + i);
      $('#term-sug-' + i, sugLista).scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  sugLista.addEventListener('mousedown', (e) => e.preventDefault());   // que el input no pierda el foco
  sugLista.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    const s = sugerencias[+li.dataset.i];
    if (s.texto.endsWith(' ')) { input.value = s.texto; pintarSugerencias(); input.focus(); }
    else ejecutar(s.texto);
  });

  let enHistorial = false;
  input.addEventListener('input', () => { enHistorial = false; posHist = historial.length; pintarSugerencias(); });
  input.addEventListener('keydown', (e) => {
    const hay = sugerencias.length > 0;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!hay) return;
      const s = sugerencias[elegida >= 0 ? elegida : 0];
      input.value = s.texto;
      pintarSugerencias();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const abajo = e.key === 'ArrowDown';
      // Con la línea vacía (o si ya se está recorriendo), las flechas van por el historial, como en bash
      if ((!input.value && historial.length) || enHistorial) {
        posHist = Math.max(0, Math.min(historial.length, posHist + (abajo ? 1 : -1)));
        input.value = historial[posHist] || '';
        enHistorial = posHist < historial.length;
        sugLista.innerHTML = ''; sugerencias = []; elegida = -1;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        return;
      }
      if (!hay) return;
      let i = elegida + (abajo ? 1 : -1);
      if (i >= sugerencias.length) i = -1;
      if (i < -1) i = sugerencias.length - 1;
      marcar(i);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (elegida >= 0) {
        const s = sugerencias[elegida];
        if (s.texto.endsWith(' ')) { input.value = s.texto; pintarSugerencias(); return; }
        return ejecutar(s.texto);
      }
      ejecutar(input.value);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      out.textContent = '';
    }
  });

  /* ─── Abrir y cerrar ─── */
  let antesDeAbrir = null;
  function abrir(texto = '') {
    if (!capa.hidden) { input.focus(); return; }
    antesDeAbrir = document.activeElement;
    capa.hidden = false;
    document.documentElement.classList.add('term-abierta');
    if (!out.childElementCount) bienvenida();
    input.value = texto;
    pintarSugerencias();
    requestAnimationFrame(() => { capa.classList.add('visible'); input.focus(); });
  }
  function cerrar() {
    if (capa.hidden) return;
    capa.classList.remove('visible');
    document.documentElement.classList.remove('term-abierta');
    capa.hidden = true;
    if (antesDeAbrir && document.contains(antesDeAbrir)) antesDeAbrir.focus({ preventScroll: true });
  }
  $('.term-cerrar', capa).addEventListener('click', cerrar);
  capa.addEventListener('mousedown', (e) => { if (e.target === capa) cerrar(); });
  capa.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); }
    // El foco no sale de la terminal mientras está abierta
    if (e.key === 'Tab' && e.target !== input) { e.preventDefault(); input.focus(); }
  });
  $('form', capa).addEventListener('submit', (e) => e.preventDefault());

  const escribiendo = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      capa.hidden ? abrir() : cerrar();
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && capa.hidden && !escribiendo(document.activeElement)) {
      e.preventDefault();
      abrir();
    }
  });

  window.Portfolio.terminal = { abrir, cerrar, ejecutar };
})();
