/* ═══════════════════════════════════════════════
   base.js · lo que comparten todas las páginas
   (tema, navegación, barra de progreso, fondo, apariciones)
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ─── Tema claro / oscuro ─── */
  const themeBtn = $('#theme-toggle');
  const themeMeta = $('meta[name="theme-color"]');
  const esOscuro = () => root.dataset.theme !== 'light';

  function applyThemeUI() {
    if (!themeBtn) return;
    const dark = esOscuro();
    themeBtn.innerHTML = `<i class="ti ${dark ? 'ti-sun' : 'ti-moon'}" aria-hidden="true"></i>`;
    themeBtn.setAttribute('aria-label', dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#0d0f12' : '#f6f4ef');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      root.dataset.theme = esOscuro() ? 'light' : 'dark';
      localStorage.setItem('tema', root.dataset.theme);
      applyThemeUI();
      document.dispatchEvent(new Event('temacambiado'));
    });
    applyThemeUI();
  }

  /* ─── Navegación: fondo al bajar, barra de progreso y menú móvil ─── */
  const nav = $('#nav');
  const progress = $('#progress-bar');
  let scrollTicking = false;

  function onScroll() {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > 20);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    }
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const menuBtn = $('#menu-btn');
  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuBtn.innerHTML = `<i class="ti ${open ? 'ti-x' : 'ti-menu-2'}" aria-hidden="true"></i>`;
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
    $$('#nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* Sección activa en el menú (solo enlaces a esta misma página) */
  const navLinks = $$('.nav-links a[href^="#"]');
  if (navLinks.length) {
    const sectionObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach((s) => sectionObs.observe(s));
  }

  /* ─── Cuadrícula de fondo que se ilumina bajo el cursor ─── */
  const gridBg = $('.grid-bg');
  if (gridBg && finePointer && !reducedMotion) {
    let mx = 0, my = 0, pending = false;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          gridBg.style.setProperty('--mx', mx + 'px');
          gridBg.style.setProperty('--my', my + 'px');
          pending = false;
        });
      }
    }, { passive: true });
  }

  /* ─── Aparecer al hacer scroll ─── */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObs.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach((el) => revealObs.observe(el));

  /* ─── Año del pie ─── */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ─── Ir a una sección y quedarse ahí ───
     Si algo cambia de altura mientras se baja (los diagramas, por ejemplo, se pintan
     cuando se acercan), el destino se movería: durante unos segundos se vuelve a colocar. */
  let sujeto = null;          // { el, hasta }
  let recolocando = 0;
  const margenArriba = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  function recolocar() {
    if (!sujeto || performance.now() > sujeto.hasta) { sujeto = null; return; }
    const top = sujeto.el.getBoundingClientRect().top;
    const alFinal = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    if (Math.abs(top - margenArriba()) > 4 && !(alFinal && top > margenArriba())) {
      sujeto.el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }
  const alterarse = new ResizeObserver(() => {
    if (!sujeto) return;
    clearTimeout(recolocando);
    recolocando = setTimeout(recolocar, 80);
  });
  alterarse.observe(document.body);
  // Si la persona hace scroll por su cuenta, se deja de sujetar
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, (e) => {
    if (ev === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) return;
    sujeto = null;
  }, { passive: true }));
  function irA(el, { suave = !reducedMotion, segundos = 3 } = {}) {
    if (!el) return;
    sujeto = { el, hasta: performance.now() + segundos * 1000 };
    el.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
    // Al acabar el scroll se comprueba que ha quedado en su sitio
    const fin = () => { window.removeEventListener('scrollend', fin); clearTimeout(t); recolocar(); };
    const t = setTimeout(fin, !suave ? 50 : 'onscrollend' in window ? 3000 : 1200);
    window.addEventListener('scrollend', fin);
  }
  /* Los enlaces a una sección de la misma página usan irA */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    history.pushState(null, '', '#' + id);
    irA(el);
    // Como hace un enlace normal: el foco pasa a la sección (para el teclado y los lectores de pantalla)
    if (!el.matches('a, button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });
  /* Al llegar con #seccion en la dirección, también se sujeta mientras se pinta la página */
  if (location.hash.length > 1) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) window.addEventListener('load', () => irA(el, { suave: false, segundos: 6 }), { once: true });
  }

  /* ─── Transición entre páginas ───
     Con View Transitions (CSS: @view-transition) el título de la tarjeta se convierte en el
     título de la página del proyecto, y al volver, al revés. Si el navegador no las tiene, no pasa nada. */
  const titulo = (h) => {
    $$('.card h3').forEach((x) => { x.style.viewTransitionName = ''; });   // el nombre tiene que ser único
    if (h) h.style.viewTransitionName = 'titulo';
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.card-open');
    if (a) titulo(a.closest('h3'));
  });
  window.addEventListener('pageshow', () => titulo(null));
  window.addEventListener('pagereveal', (e) => {
    const desde = window.navigation && navigation.activation && navigation.activation.from;
    if (!e.viewTransition || !desde) return;
    // Volviendo de un proyecto a la portada: su tarjeta recibe el título
    const ruta = new URL(desde.url).pathname;
    const a = $$('a.card-open').find((x) => new URL(x.href).pathname === ruta);
    if (!a) return;
    titulo(a.closest('h3'));
    e.viewTransition.finished.finally(() => titulo(null));
  });

  /* Utilidades para los demás scripts */
  window.Portfolio = {
    $, $$, esc, reducedMotion, finePointer, esOscuro, irA,
    reveal(el) { el.classList.add('reveal'); revealObs.observe(el); },
    /* Color de una variable CSS del tema actual (para pintar en canvas) */
    color(nombre) { return getComputedStyle(root).getPropertyValue(nombre).trim(); }
  };
})();
