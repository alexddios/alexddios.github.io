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
    }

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
