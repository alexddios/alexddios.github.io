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

  /* Utilidades para los demás scripts */
  window.Portfolio = {
    $, $$, esc, reducedMotion, finePointer, esOscuro,
    reveal(el) { el.classList.add('reveal'); revealObs.observe(el); },
    /* Color de una variable CSS del tema actual (para pintar en canvas) */
    color(nombre) { return getComputedStyle(root).getPropertyValue(nombre).trim(); }
  };
})();
