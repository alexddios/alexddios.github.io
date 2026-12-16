/* ═══════════════════════════════════════════════
   doc.js · páginas de proyecto
   (índice, código, diagramas, deslizadores y navegación)
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';

  const { $, $$, esc } = window.Portfolio;
  const body = document.body;

  /* ─── Deslizadores: tramo relleno hasta el tirador ─── */
  function pintarRango(el) {
    const min = +el.min || 0, max = +el.max || 100;
    el.style.setProperty('--p', ((el.value - min) / (max - min)) * 100 + '%');
  }
  $$('input[type="range"]').forEach(pintarRango);
  document.addEventListener('input', (e) => { if (e.target.matches('input[type="range"]')) pintarRango(e.target); });
  window.Portfolio.pintarRango = pintarRango;

  /* ─── Índice lateral a partir de los h2 y h3 ─── */
  const doc = $('.doc');
  const toc = $('#toc-list');
  const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  if (doc && toc) {
    let n = 0;
    const heads = $$('h2, h3', doc);
    const items = [];
    heads.forEach((h) => {
      if (!h.id) h.id = slug(h.textContent);
      if (h.tagName === 'H2') {
        n++;
        h.insertAdjacentHTML('afterbegin', `<span class="h-num">${String(n).padStart(2, '0')}</span>`);
        items.push(`<li><a href="#${h.id}">${esc(h.textContent.replace(/^\d+/, '').trim())}</a></li>`);
      } else if (h.dataset.toc !== 'no') {
        items.push(`<li class="toc-sub"><a href="#${h.id}">${esc(h.textContent)}</a></li>`);
      }
    });
    toc.innerHTML = items.join('');

    const links = $$('a', toc);
    let actual = null;
    const marcar = (id) => {
      if (id === actual) return;
      actual = id;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) marcar(e.target.id); });
    }, { rootMargin: '-80px 0px -70% 0px' });
    heads.forEach((h) => obs.observe(h));
  }

  /* ─── Bloques de código: cabecera, copiar y colores de Java ─── */
  const JAVA_KW = 'public|private|protected|static|final|class|interface|record|enum|extends|implements|new|return|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|throws|void|int|double|long|boolean|char|byte|float|short|synchronized|volatile|this|super|null|true|false|import|package|abstract|default|instanceof|var';
  const RE_JAVA = new RegExp(
    '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)' +           // 1 comentario
    '|("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])\')' + // 2 cadena
    '|(@\\w+)' +                                         // 3 anotación
    '|\\b(\\d[\\d_]*(?:\\.\\d+)?L?)\\b' +                // 4 número
    '|\\b(' + JAVA_KW + ')\\b' +                         // 5 palabra clave
    '|\\b([A-Z][A-Za-z0-9_]*)\\b' +                      // 6 tipo
    '|\\b([a-z_]\\w*)(?=\\()',                           // 7 llamada
    'g');
  const RE_BASH = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'[^']*')/g;

  function resaltar(texto, lang) {
    const re = lang === 'java' ? RE_JAVA : lang === 'bash' ? RE_BASH : null;
    if (!re) return esc(texto);
    const clases = lang === 'java'
      ? [null, 'tk-cm', 'tk-str', 'tk-an', 'tk-num', 'tk-kw', 'tk-ty', 'tk-fn']
      : [null, 'tk-cm', 'tk-str'];
    let out = '', last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(texto))) {
      out += esc(texto.slice(last, m.index));
      const g = m.findIndex((v, i) => i > 0 && v !== undefined);
      out += `<span class="${clases[g]}">${esc(m[0])}</span>`;
      last = re.lastIndex;
    }
    return out + esc(texto.slice(last));
  }

  $$('.doc pre[data-lang]').forEach((pre) => {
    const lang = pre.dataset.lang;
    const texto = pre.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    pre.innerHTML = `<code>${resaltar(texto, lang)}</code>`;
    const wrap = document.createElement('div');
    wrap.className = 'code-block';
    wrap.innerHTML = `<div class="code-head"><span>${esc(pre.dataset.file || lang)}</span><button type="button" class="code-copy">copiar</button></div>`;
    pre.replaceWith(wrap);
    wrap.appendChild(pre);
    $('.code-copy', wrap).addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText(texto); e.target.textContent = '¡copiado!'; }
      catch { e.target.textContent = 'error'; }
      setTimeout(() => { e.target.textContent = 'copiar'; }, 1600);
    });
  });

  /* Las tablas, dentro de un contenedor con scroll horizontal */
  $$('.doc table').forEach((t) => {
    if (t.parentElement.classList.contains('table-wrap')) return;
    const w = document.createElement('div');
    w.className = 'table-wrap';
    t.replaceWith(w);
    w.appendChild(t);
  });

  /* ─── Diagramas Mermaid (los mismos de la documentación original) ─── */
  const diagramas = $$('.mermaid');
  if (diagramas.length) {
    diagramas.forEach((d) => { d.dataset.src = d.textContent; });
    let mermaid = null;

    const colores = () => {
      const cs = getComputedStyle(body);
      const v = (n) => cs.getPropertyValue(n).trim();
      const oscuro = window.Portfolio.esOscuro();
      return {
        darkMode: oscuro,
        background: 'transparent',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '14px',
        primaryColor: v('--surface-2'),
        primaryTextColor: v('--text'),
        primaryBorderColor: v('--c'),
        secondaryColor: v('--bg-soft'),
        tertiaryColor: v('--surface'),
        lineColor: v('--muted'),
        textColor: v('--text'),
        mainBkg: v('--surface-2'),
        nodeBorder: v('--c'),
        clusterBkg: v('--bg-soft'),
        clusterBorder: v('--border-strong'),
        titleColor: v('--text'),
        edgeLabelBackground: v('--surface'),
        actorBkg: v('--surface-2'),
        actorBorder: v('--c'),
        actorTextColor: v('--text'),
        actorLineColor: v('--border-strong'),
        signalColor: v('--text-soft'),
        signalTextColor: v('--text'),
        labelBoxBkgColor: v('--surface-2'),
        labelBoxBorderColor: v('--c'),
        labelTextColor: v('--text'),
        loopTextColor: v('--text'),
        noteBkgColor: v('--bg-soft'),
        noteTextColor: v('--text'),
        noteBorderColor: v('--border-strong'),
        activationBkgColor: v('--surface'),
        activationBorderColor: v('--c'),
        sequenceNumberColor: v('--bg'),
        stateLabelColor: v('--text'),
        transitionColor: v('--muted'),
        transitionLabelColor: v('--text-soft'),
        classText: v('--text')
      };
    };

    async function pintar() {
      if (!mermaid) {
        try {
          mermaid = (await import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs')).default;
        } catch {
          // Sin conexión con el CDN: se enseña el texto del diagrama tal cual
          diagramas.forEach((d) => { d.classList.add('ascii'); d.removeAttribute('data-processed'); d.style.fontSize = '.8rem'; d.style.color = 'inherit'; });
          return;
        }
      }
      mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: colores(), securityLevel: 'strict', class: { hideEmptyMembersBox: true } });
      diagramas.forEach((d) => { d.removeAttribute('data-processed'); d.textContent = d.dataset.src; });
      try { await mermaid.run({ nodes: diagramas }); } catch (err) { console.warn('Mermaid:', err); }
      diagramas.forEach((d) => d.closest('.diagram')?.classList.toggle('zoomable', !!d.querySelector('svg')));
    }

    /* ─── Visor: abre el diagrama a pantalla completa con zoom y arrastre propios ─── */
    let visor = null;
    let origen = null;                       // el botón que lo abrió, para devolverle el foco
    const vista = { x: 0, y: 0, k: 1, w: 0, h: 0, ajuste: 1 };
    const MIN = 0.2, MAX = 8;

    function crearVisor() {
      visor = document.createElement('dialog');
      visor.className = 'dg-visor';
      visor.setAttribute('aria-label', 'Diagrama ampliado');
      visor.innerHTML = `
        <div class="dg-barra">
          <span class="dg-titulo"></span>
          <div class="dg-ctrl">
            <button type="button" data-z="out" aria-label="Alejar"><i class="ti ti-zoom-out" aria-hidden="true"></i></button>
            <output class="dg-pct" aria-live="polite">100 %</output>
            <button type="button" data-z="in" aria-label="Acercar"><i class="ti ti-zoom-in" aria-hidden="true"></i></button>
            <button type="button" data-z="fit" aria-label="Ajustar a la pantalla"><i class="ti ti-arrows-minimize" aria-hidden="true"></i></button>
            <button type="button" data-z="close" aria-label="Cerrar"><i class="ti ti-x" aria-hidden="true"></i></button>
          </div>
        </div>
        <div class="dg-lienzo" tabindex="0" aria-label="Rueda o pellizco para el zoom, arrastra para moverte"><div class="dg-capa"></div></div>
        <p class="dg-ayuda">rueda o pellizco: zoom · arrastrar: mover · doble clic: acercar · + − 0 · Esc</p>`;
      document.body.appendChild(visor);
      const lienzo = $('.dg-lienzo', visor);

      $$('[data-z]', visor).forEach((b) => b.addEventListener('click', () => {
        const z = b.dataset.z;
        if (z === 'close') visor.close();
        else if (z === 'fit') ajustar();
        else zoomEn(z === 'in' ? 1.25 : 0.8);
      }));
      visor.addEventListener('close', () => {
        document.documentElement.classList.remove('dg-abierto');
        $('.dg-capa', visor).innerHTML = '';
        origen?.focus();
      });
      // Clic en el fondo oscuro (fuera de la barra y del lienzo) cierra
      visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });

      // Rueda: zoom hacia el puntero, sin tocar el zoom de la página
      lienzo.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = lienzo.getBoundingClientRect();
        zoomEn(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });

      // Arrastrar con un dedo o el ratón; pellizcar con dos dedos
      const punteros = new Map();
      let pinza = null;
      lienzo.addEventListener('pointerdown', (e) => {
        try { lienzo.setPointerCapture(e.pointerId); } catch { /* sin captura: sigue funcionando dentro del lienzo */ }
        punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
        lienzo.classList.add('arrastrando');
        if (punteros.size === 2) {
          const [p, q] = [...punteros.values()];
          pinza = { d: Math.hypot(p.x - q.x, p.y - q.y) };
        }
      });
      lienzo.addEventListener('pointermove', (e) => {
        const antes = punteros.get(e.pointerId);
        if (!antes) return;
        const ahora = { x: e.clientX, y: e.clientY };
        punteros.set(e.pointerId, ahora);
        if (punteros.size === 1) {
          vista.x += ahora.x - antes.x;
          vista.y += ahora.y - antes.y;
          aplicar();
        } else if (punteros.size === 2 && pinza) {
          const [p, q] = [...punteros.values()];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          const r = lienzo.getBoundingClientRect();
          zoomEn(d / pinza.d, (p.x + q.x) / 2 - r.left, (p.y + q.y) / 2 - r.top);
          pinza.d = d;
        }
      });
      const soltar = (e) => {
        punteros.delete(e.pointerId);
        if (punteros.size < 2) pinza = null;
        if (!punteros.size) lienzo.classList.remove('arrastrando');
      };
      lienzo.addEventListener('pointerup', soltar);
      lienzo.addEventListener('pointercancel', soltar);
      lienzo.addEventListener('dblclick', (e) => {
        const r = lienzo.getBoundingClientRect();
        zoomEn(e.shiftKey ? 0.5 : 2, e.clientX - r.left, e.clientY - r.top);
      });

      // Teclado: + − 0 y flechas
      visor.addEventListener('keydown', (e) => {
        const paso = 60;
        const acciones = {
          '+': () => zoomEn(1.25), '=': () => zoomEn(1.25), '-': () => zoomEn(0.8), '0': ajustar,
          ArrowLeft: () => { vista.x += paso; aplicar(); }, ArrowRight: () => { vista.x -= paso; aplicar(); },
          ArrowUp: () => { vista.y += paso; aplicar(); }, ArrowDown: () => { vista.y -= paso; aplicar(); }
        };
        if (acciones[e.key] && !e.target.closest('button')) { e.preventDefault(); acciones[e.key](); }
      });
      window.addEventListener('resize', () => { if (visor.open) ajustar(); });
    }

    function aplicar() {
      // El SVG se redibuja a su tamaño nuevo (no se escala la imagen): el texto sigue nítido a cualquier zoom
      const capa = $('.dg-capa', visor);
      const svg = capa.firstElementChild;
      if (svg) { svg.setAttribute('width', vista.w * vista.k); svg.setAttribute('height', vista.h * vista.k); }
      capa.style.transform = `translate(${vista.x}px, ${vista.y}px)`;
      $('.dg-pct', visor).textContent = `${Math.round(vista.k * 100)} %`;
    }
    // Zoom de factor f manteniendo quieto el punto (cx, cy) del lienzo; por defecto, el centro
    function zoomEn(f, cx, cy) {
      const lienzo = $('.dg-lienzo', visor);
      if (cx === undefined) { cx = lienzo.clientWidth / 2; cy = lienzo.clientHeight / 2; }
      const k = Math.min(MAX, Math.max(Math.min(MIN, vista.ajuste), vista.k * f));   // nunca más pequeño que «ajustar»
      vista.x = cx - (cx - vista.x) * (k / vista.k);
      vista.y = cy - (cy - vista.y) * (k / vista.k);
      vista.k = k;
      aplicar();
    }
    function ajustar() {
      const lienzo = $('.dg-lienzo', visor);
      const W = lienzo.clientWidth, H = lienzo.clientHeight;
      vista.k = vista.ajuste = Math.min(2.5, Math.min(W / vista.w, H / vista.h) * 0.94);
      vista.x = (W - vista.w * vista.k) / 2;
      vista.y = (H - vista.h * vista.k) / 2;
      aplicar();
    }

    function abrir(diagrama, boton) {
      const svg = $('.mermaid svg', diagrama);
      if (!svg) return;
      if (!visor) crearVisor();
      origen = boton;
      // Copia con otro id: los estilos de Mermaid van dentro del SVG y apuntan a su id
      const copia = svg.cloneNode(true);
      const idViejo = svg.id, idNuevo = `${svg.id}-zoom`;
      copia.id = idNuevo;
      const estilo = copia.querySelector('style');
      if (estilo && idViejo) estilo.textContent = estilo.textContent.split(`#${idViejo}`).join(`#${idNuevo}`);
      const vb = svg.viewBox.baseVal;
      vista.w = vb && vb.width ? vb.width : svg.getBoundingClientRect().width;
      vista.h = vb && vb.height ? vb.height : svg.getBoundingClientRect().height;
      copia.removeAttribute('style');
      copia.setAttribute('width', vista.w);
      copia.setAttribute('height', vista.h);
      const capa = $('.dg-capa', visor);
      capa.innerHTML = '';
      capa.appendChild(copia);
      // Título: el pie del diagrama o, si no tiene, el apartado en el que está
      let titulo = diagrama.nextElementSibling?.classList.contains('diagram-cap') ? diagrama.nextElementSibling.textContent : '';
      if (!titulo) {
        let el = diagrama.previousElementSibling;
        while (el && !/^H[23]$/.test(el.tagName)) el = el.previousElementSibling;
        if (el) { const h = el.cloneNode(true); h.querySelector('.h-num')?.remove(); titulo = h.textContent; }
        else titulo = 'Diagrama';
      }
      $('.dg-titulo', visor).textContent = titulo.trim();
      document.documentElement.classList.add('dg-abierto');
      visor.showModal();
      ajustar();
      $('.dg-lienzo', visor).focus();
    }

    diagramas.forEach((d) => {
      const caja = d.closest('.diagram');
      if (!caja || caja.dataset.zoom) return;
      caja.dataset.zoom = '1';
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'dg-ampliar';
      boton.setAttribute('aria-label', 'Ampliar el diagrama');
      boton.innerHTML = '<i class="ti ti-zoom-in" aria-hidden="true"></i><span>Ampliar</span>';
      boton.addEventListener('click', () => abrir(caja, boton));
      caja.prepend(boton);
      // Clic en el propio diagrama también lo abre
      caja.addEventListener('click', (e) => { if (e.target.closest('svg') && !e.target.closest('a')) abrir(caja, boton); });
    });

    // Se cargan cuando el primero está cerca de verse, para no frenar la carga de la página
    const lazy = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { lazy.disconnect(); pintar(); }
    }, { rootMargin: '600px 0px' });
    diagramas.forEach((d) => lazy.observe(d));
    document.addEventListener('temacambiado', () => { if (mermaid) pintar(); });
  }

  /* ─── Proyecto anterior y siguiente ─── */
  const next = $('#p-next');
  const lista = window.PROYECTOS || [];
  const i = lista.findIndex((p) => p.id === body.dataset.id);
  if (next && i >= 0 && lista.length > 1) {
    const prev = lista[(i - 1 + lista.length) % lista.length];
    const sig = lista[(i + 1) % lista.length];
    next.innerHTML = `
      <a href="../${esc(prev.pagina)}"><span class="dir">← anterior</span><span class="name">${esc(prev.nombre)}</span></a>
      <a href="../${esc(sig.pagina)}"><span class="dir">siguiente →</span><span class="name">${esc(sig.nombre)}</span></a>`;
  }
})();
