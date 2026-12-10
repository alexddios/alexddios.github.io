/* ═══════════════════════════════════════════════
   Álex De Dios · Portfolio · main.js
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ─── Tema claro / oscuro ─── */
  const themeBtn = $('#theme-toggle');
  const themeMeta = $('meta[name="theme-color"]');

  function applyThemeUI() {
    const dark = root.dataset.theme !== 'light';
    themeBtn.innerHTML = `<i class="ti ${dark ? 'ti-sun' : 'ti-moon'}" aria-hidden="true"></i>`;
    themeBtn.setAttribute('aria-label', dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    themeMeta.setAttribute('content', dark ? '#0d0f12' : '#f6f4ef');
  }
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('tema', root.dataset.theme);
    applyThemeUI();
    document.dispatchEvent(new Event('temacambiado'));
  });
  applyThemeUI();

  /* ─── Navegación: fondo al bajar, barra de progreso y menú móvil ─── */
  const nav = $('#nav');
  const progress = $('#progress-bar');
  let scrollTicking = false;

  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 20);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const menuBtn = $('#menu-btn');
  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuBtn.innerHTML = `<i class="ti ${open ? 'ti-x' : 'ti-menu-2'}" aria-hidden="true"></i>`;
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  $$('#nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* Sección activa en el menú */
  const navLinks = $$('.nav-links a[href^="#"]');
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => sectionObs.observe(s));

  /* ─── Cuadrícula de fondo que se ilumina bajo el cursor ─── */
  if (finePointer && !reducedMotion) {
    const grid = $('.grid-bg');
    let mx = 0, my = 0, pending = false;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          grid.style.setProperty('--mx', mx + 'px');
          grid.style.setProperty('--my', my + 'px');
          pending = false;
        });
      }
    }, { passive: true });
  }

  /* ─── Terminal que escribe sola ─── */
  const typed = $('#typed');
  const frases = [
    'estudiante de 2.º de DAM',
    'programador Java',
    'amante del SQL',
    'aprendiendo hilos y sockets',
    'buscando prácticas 2026–27'
  ];
  if (reducedMotion) {
    typed.textContent = frases[0];
  } else {
    let fi = 0, ci = 0, borrando = false;
    const escribir = () => {
      const frase = frases[fi];
      if (!borrando) {
        ci++;
        typed.textContent = frase.slice(0, ci);
        if (ci === frase.length) { borrando = true; return setTimeout(escribir, 1900); }
      } else {
        ci--;
        typed.textContent = frase.slice(0, ci);
        if (ci === 0) { borrando = false; fi = (fi + 1) % frases.length; return setTimeout(escribir, 350); }
      }
      setTimeout(escribir, borrando ? 32 : 70 + Math.random() * 50);
    };
    setTimeout(escribir, 900);
  }

  /* ─── Fuego (algoritmo clásico de la demoscene, como en Fire Animation) ─── */
  const canvas = $('#fire');
  const hero = $('.hero');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const CELDA = 4;            // píxeles de pantalla por celda
    const MAX = 36;             // temperatura máxima
    let W = 0, H = 0, fire, img, buf, decay = 0.5;
    let viento = 0, vientoObjetivo = 0;
    let visible = true, rafId = 0, last = 0;

    // Paletas [posición, r, g, b, alfa]
    // Oscuro: transparente → rojo oscuro → naranja → ámbar → casi blanco
    const STOPS_OSCURO = [
      [0, 0, 0, 0, 0], [0.12, 90, 12, 8, 0.55], [0.3, 190, 40, 12, 0.85],
      [0.5, 235, 100, 20, 0.95], [0.7, 251, 175, 36, 1], [0.88, 255, 225, 120, 1], [1, 255, 248, 220, 1]
    ];
    // Claro: brasas que se ven sobre papel (sin blancos)
    const STOPS_CLARO = [
      [0, 0, 0, 0, 0], [0.15, 251, 191, 36, 0.35], [0.4, 245, 140, 30, 0.75],
      [0.7, 234, 88, 12, 0.92], [1, 185, 50, 12, 1]
    ];
    const palette = new Uint32Array(MAX + 1);
    function crearPaleta() {
      const stops = root.dataset.theme === 'light' ? STOPS_CLARO : STOPS_OSCURO;
      for (let i = 0; i <= MAX; i++) {
        const t = i / MAX;
        let k = 0;
        while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
        const [t0, r0, g0, b0, a0] = stops[k];
        const [t1, r1, g1, b1, a1] = stops[k + 1];
        const f = (t - t0) / (t1 - t0);
        const r = r0 + (r1 - r0) * f, g = g0 + (g1 - g0) * f, b = b0 + (b1 - b0) * f, a = a0 + (a1 - a0) * f;
        // ImageData guarda los píxeles en RGBA; con Uint32 en little-endian queda como ABGR
        palette[i] = ((a * 255) << 24 | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
    crearPaleta();
    document.addEventListener('temacambiado', () => { crearPaleta(); if (fire) pintar(); });

    function resize() {
      const w = Math.max(40, Math.round(canvas.clientWidth / CELDA));
      const h = Math.max(20, Math.round(canvas.clientHeight / CELDA));
      if (w === W && h === H) return;
      W = w; H = h;
      canvas.width = W; canvas.height = H;
      fire = new Uint8Array(W * H);
      img = ctx.createImageData(W, H);
      buf = new Uint32Array(img.data.buffer);
      decay = Math.min(1, MAX / (H * 0.7));   // las llamas mueren antes de llegar arriba
    }

    function paso() {
      // Fila de abajo: la fuente de calor, con alguna chispa más fría
      const base = (H - 1) * W;
      for (let x = 0; x < W; x++) fire[base + x] = Math.random() < 0.94 ? MAX : MAX - 6;

      viento += (vientoObjetivo - viento) * 0.08;
      vientoObjetivo *= 0.92;
      const fuerza = Math.abs(viento), dir = Math.sign(viento);

      // El calor sube, se desplaza un poco a los lados y se enfría
      for (let y = 1; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const src = y * W + x;
          const p = fire[src];
          if (p === 0) { fire[src - W] = 0; continue; }
          const rnd = (Math.random() * 3) | 0;
          let dx = x - rnd + 1 + (Math.random() < fuerza ? dir : 0);
          if (dx < 0) dx += W; else if (dx >= W) dx -= W;
          const v = p - (Math.random() < decay ? 1 : 0);
          fire[(y - 1) * W + dx] = v > 0 ? v : 0;
        }
      }
    }

    function pintar() {
      for (let i = 0; i < fire.length; i++) buf[i] = palette[fire[i]];
      ctx.putImageData(img, 0, 0);
    }

    function loop(t) {
      rafId = requestAnimationFrame(loop);
      if (t - last < 1000 / 30) return;      // ~30 pasos por segundo, como el original
      last = t;
      paso();
      pintar();
    }
    function start() { if (!rafId && visible && !document.hidden) rafId = requestAnimationFrame(loop); }
    function stop() { cancelAnimationFrame(rafId); rafId = 0; }

    resize();
    if (reducedMotion) {
      for (let i = 0; i < H * 2; i++) paso();
      pintar();
    } else {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(hero);
      document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
      if (finePointer) {
        hero.addEventListener('pointermove', (e) => {
          vientoObjetivo = Math.max(-0.9, Math.min(0.9, vientoObjetivo + e.movementX / 60));
        }, { passive: true });
      }
      start();
    }
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); if (reducedMotion) { for (let i = 0; i < H * 2; i++) paso(); pintar(); } }, 150);
    });
  }

  /* ─── Proyectos: tarjetas, filtros e inclinación ─── */
  const proyectos = window.PROYECTOS || [];
  const grid = $('#projects');
  const filters = $('#filters');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function tarjeta(p) {
    const repo = p.repo
      ? `<a class="card-repo" href="${esc(p.repo)}" target="_blank" rel="noopener" aria-label="Código de ${esc(p.nombre)} en GitHub"><i class="ti ti-brand-github" aria-hidden="true"></i> código</a>`
      : '<span class="card-local">repo privado</span>';
    return `
      <article class="card" data-id="${esc(p.id)}" data-color="${esc(p.color)}" data-cats="${esc(p.categorias.join(' '))}">
        <div class="card-visual" aria-hidden="true">
          <span class="card-path">~/proyectos/${esc(p.id)}</span>
          <span class="card-badge">${esc(p.etapa)}</span>
          <i class="ti ${esc(p.icono)}"></i>
        </div>
        <div class="card-body">
          <p class="card-type">${esc(p.tipo)}</p>
          <h3><button type="button" class="card-open" aria-haspopup="dialog">${esc(p.nombre)}</button></h3>
          <p class="card-desc">${esc(p.resumen)}</p>
          <ul class="tags" aria-label="Tecnologías">${p.etiquetas.slice(0, 5).map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <div class="card-foot">
            <span class="card-more" aria-hidden="true">Ver detalles <i class="ti ti-arrow-right"></i></span>
            ${repo}
          </div>
        </div>
      </article>`;
  }

  if (grid && proyectos.length) {
    grid.innerHTML = proyectos.map(tarjeta).join('');
    grid.classList.add('reveal');

    // Contadores de cada filtro
    $$('.filter', filters).forEach((btn) => {
      const f = btn.dataset.filter;
      const n = f === 'todos' ? proyectos.length : proyectos.filter((p) => p.categorias.includes(f)).length;
      $('.count', btn).textContent = n;
    });

    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter');
      if (!btn) return;
      const f = btn.dataset.filter;
      $$('.filter', filters).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      $$('.card', grid).forEach((card) => {
        const show = f === 'todos' || card.dataset.cats.split(' ').includes(f);
        card.hidden = !show;
        if (show && !reducedMotion) {
          card.classList.remove('is-entering');
          void card.offsetWidth;            // reinicia la animación
          card.classList.add('is-entering');
        }
      });
    });
    grid.addEventListener('animationend', (e) => e.target.classList.remove('is-entering'));

    // Abrir detalle
    grid.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;          // el enlace a GitHub va a lo suyo
      const card = e.target.closest('.card');
      if (card) abrirModal(card.dataset.id, $('.card-open', card));
    });

    // Inclinación 3D suave al pasar el ratón
    if (finePointer && !reducedMotion) {
      grid.addEventListener('pointermove', (e) => {
        const card = e.target.closest('.card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-4px)`;
      });
      grid.addEventListener('pointerout', (e) => {
        const card = e.target.closest('.card');
        if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
      });
    }
  }

  /* ─── Ventana de detalle ─── */
  const modal = $('#modal');
  const modalPanel = $('.modal-panel', modal);
  const modalHero = $('#modal-hero');
  const modalContent = $('#modal-content');
  let volverFoco = null;
  let actual = null;

  function seccion(s) {
    let html = `<div class="m-sec"><h4>${esc(s.titulo)}</h4>`;
    // Los textos de proyectos.js son nuestros y llevan HTML sencillo (<b>, <code>)
    if (s.lista) html += `<ul>${s.lista.map((li) => `<li>${li}</li>`).join('')}</ul>`;
    if (s.texto) html += `<p>${s.texto}</p>`;
    if (s.cita) html += `<p class="m-quote">“${s.cita}”</p>`;
    return html + '</div>';
  }

  function visibles() {
    return $$('.card', grid).filter((c) => !c.hidden).map((c) => c.dataset.id);
  }

  function pintarModal(id) {
    const p = proyectos.find((x) => x.id === id);
    if (!p) return false;
    actual = id;
    modalPanel.dataset.color = p.color;
    modalHero.innerHTML = `<i class="ti ${esc(p.icono)}" aria-hidden="true"></i>`;

    const lista = visibles();
    const i = lista.indexOf(id);
    const prev = lista[(i - 1 + lista.length) % lista.length];
    const next = lista[(i + 1) % lista.length];
    const nombre = (pid) => esc(proyectos.find((x) => x.id === pid).nombre);

    modalContent.innerHTML = `
      <p class="m-type">${esc(p.tipo)} · ${esc(p.etapa)}</p>
      <h3 class="m-title" id="modal-title">${esc(p.nombre)}</h3>
      <p class="m-intro">${p.intro}</p>
      ${p.secciones.map(seccion).join('')}
      <ul class="tags m-tags" aria-label="Tecnologías">${p.etiquetas.map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
      ${p.repo ? `<div class="m-links"><a class="btn btn-ghost" href="${esc(p.repo)}" target="_blank" rel="noopener"><i class="ti ti-brand-github" aria-hidden="true"></i> Ver código en GitHub</a></div>` : ''}
      ${lista.length > 1 ? `
      <div class="m-nav">
        <button type="button" data-go="${esc(prev)}"><i class="ti ti-arrow-left" aria-hidden="true"></i> ${nombre(prev)}</button>
        <button type="button" data-go="${esc(next)}">${nombre(next)} <i class="ti ti-arrow-right" aria-hidden="true"></i></button>
      </div>` : ''}`;
    modalPanel.scrollTop = 0;
    return true;
  }

  function abrirModal(id, desde) {
    if (!pintarModal(id)) return;
    volverFoco = desde || document.activeElement;
    root.classList.add('modal-open');
    modal.showModal();
    $('#modal-close').focus();
  }

  modal.addEventListener('close', () => {
    root.classList.remove('modal-open');
    // Devolver el foco a la tarjeta del último proyecto visto
    const card = actual && $(`.card[data-id="${actual}"] .card-open`, grid);
    (card || volverFoco)?.focus({ preventScroll: false });
  });
  $('#modal-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) { modal.close(); return; }      // clic fuera del panel
    const go = e.target.closest('[data-go]');
    if (go) pintarModal(go.dataset.go);
  });
  modal.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const lista = visibles();
    const i = lista.indexOf(actual);
    if (i < 0 || lista.length < 2) return;
    pintarModal(lista[(i + (e.key === 'ArrowRight' ? 1 : -1) + lista.length) % lista.length]);
  });

  /* ─── Aparecer al hacer scroll ─── */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObs.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach((el) => revealObs.observe(el));

  /* ─── Copiar email ─── */
  const copyBtn = $('#copy-email');
  const copyStatus = $('#copy-status');
  let copyTimer;
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = '¡copiado!';
      copyBtn.innerHTML = '<i class="ti ti-check" aria-hidden="true"></i>';
    } catch {
      copyStatus.textContent = 'no se pudo copiar';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyStatus.textContent = '';
      copyBtn.innerHTML = '<i class="ti ti-copy" aria-hidden="true"></i>';
    }, 2200);
  });

  /* ─── Formulario (Formspree) ─── */
  const form = $('#contact-form');
  const formStatus = $('#form-status');
  const submitBtn = $('#submit-btn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const label = $('span', submitBtn);
    submitBtn.disabled = true;
    label.textContent = 'Enviando…';
    formStatus.className = 'form-status';
    formStatus.textContent = '';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      formStatus.classList.add('ok');
      formStatus.textContent = '¡Mensaje enviado! Te responderé lo antes posible.';
    } catch {
      formStatus.classList.add('error');
      formStatus.textContent = 'No se pudo enviar. Escríbeme directamente a alexdediospallicer@gmail.com.';
    } finally {
      submitBtn.disabled = false;
      label.textContent = 'Enviar mensaje';
    }
  });

  /* ─── Año del pie ─── */
  $('#year').textContent = new Date().getFullYear();
})();
