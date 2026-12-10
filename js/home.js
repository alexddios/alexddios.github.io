/* ═══════════════════════════════════════════════
   home.js · portada
   (terminal, fuego del hero, tarjetas de proyectos, contacto)
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';

  const { $, $$, esc, reducedMotion, finePointer } = window.Portfolio;
  const root = document.documentElement;

  /* ─── Terminal que escribe sola ─── */
  const typed = $('#typed');
  const frases = [
    'estudiante de 2.º de DAM',
    'programador Java',
    'aprendiendo hilos y sockets',
    'haciendo videojuegos en Swing',
    'buscando prácticas 2026–27'
  ];
  if (typed) {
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
  }

  /* ─── Fuego del hero (versión ligera del algoritmo de la demoscene) ─── */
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
    const STOPS_OSCURO = [
      [0, 0, 0, 0, 0], [0.12, 90, 12, 8, 0.55], [0.3, 190, 40, 12, 0.85],
      [0.5, 235, 100, 20, 0.95], [0.7, 251, 175, 36, 1], [0.88, 255, 225, 120, 1], [1, 255, 248, 220, 1]
    ];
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
        palette[i] = ((a * 255) << 24 | (b << 16) | (g << 8) | r) >>> 0;   // ABGR en little-endian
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
      decay = Math.min(1, MAX / (H * 0.7));
    }

    function paso() {
      const base = (H - 1) * W;
      for (let x = 0; x < W; x++) fire[base + x] = Math.random() < 0.94 ? MAX : MAX - 6;
      viento += (vientoObjetivo - viento) * 0.08;
      vientoObjetivo *= 0.92;
      const fuerza = Math.abs(viento), dir = Math.sign(viento);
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
      if (t - last < 1000 / 30) return;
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

  function visual(p) {
    const v = p.visual;
    if (v && v.sprite) {
      // Hoja de sprites animada con CSS (steps): la misma idea que SpriteSheet.getFrame
      return `<span class="card-sprite" style="background-image:url('${esc(v.sprite)}');--frames:${v.frames};--w:${v.ancho}px;--h:${v.alto}px;--ms:${v.ms * v.frames}ms"></span>`;
    }
    if (v && v.imagen) {
      return `<img class="card-img${v.girar ? ' card-img-spin' : ''}" src="${esc(v.imagen)}" alt="" loading="lazy" width="96" height="96" />`;
    }
    return `<i class="ti ${esc(p.icono)}"></i>`;
  }

  function tarjeta(p) {
    return `
      <article class="card" data-id="${esc(p.id)}" data-color="${esc(p.color)}" data-cats="${esc(p.categorias.join(' '))}">
        <div class="card-visual" aria-hidden="true">
          <span class="card-path">~/proyectos/${esc(p.id)}</span>
          <span class="card-badge">${esc(p.etapa)}</span>
          ${p.enDesarrollo ? '<span class="card-wip"><i class="ti ti-hammer"></i> en desarrollo</span>' : ''}
          ${visual(p)}
          <span class="card-play"><i class="ti ti-player-play-filled"></i> simulación</span>
        </div>
        <div class="card-body">
          <p class="card-type">${esc(p.tipo)}</p>
          <h3><a class="card-open" href="${esc(p.pagina)}">${esc(p.nombre)}</a></h3>
          <p class="card-desc">${esc(p.resumen)}</p>
          <ul class="tags" aria-label="Tecnologías">${p.etiquetas.slice(0, 5).map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <div class="card-foot">
            <span class="card-more" aria-hidden="true">Documentación y demo <i class="ti ti-arrow-right"></i></span>
            <a class="card-repo" href="${esc(p.repo)}" target="_blank" rel="noopener" aria-label="Código de ${esc(p.nombre)} en GitHub"><i class="ti ti-brand-github" aria-hidden="true"></i> código</a>
          </div>
        </div>
      </article>`;
  }

  if (grid && proyectos.length) {
    grid.innerHTML = proyectos.map(tarjeta).join('');
    window.Portfolio.reveal(grid);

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
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
      });
    });
    grid.addEventListener('animationend', (e) => e.target.classList.remove('is-entering'));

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

  /* ─── Copiar email ─── */
  const copyBtn = $('#copy-email');
  const copyStatus = $('#copy-status');
  if (copyBtn) {
    let copyTimer;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.email);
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
  }

  /* ─── Formulario (Formspree) ─── */
  const form = $('#contact-form');
  if (form) {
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
  }
})();
