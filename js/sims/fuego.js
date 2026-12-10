/* ═══════════════════════════════════════════════
   Simulación de Fire Animation
   Mismo algoritmo que Fire.java sobre una matriz de 320 × 200:
   chispas → puntos fríos → propagación hacia arriba.
   - "Hilo" del modelo: un temporizador que da un paso cada 1000/velocidad ms
   - "Hilo" de la vista: requestAnimationFrame, solo pinta si hay pasos nuevos
   - Paletas, rejilla de colores, modo pintar y atajos, como en la versión final
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$ } = window.Portfolio;

  const canvas = $('#fire-sim');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  /* ─── Fire ─── */
  const W = 320, H = 200;
  // "Ocultas las líneas de la base": las 3 últimas filas se calculan pero no se pintan,
  // porque ahí están los puntos fríos recién puestos y se verían como una línea de puntos negros
  const OCULTAS = 3, VISIBLES = H - OCULTAS;
  canvas.width = W; canvas.height = VISIBLES;
  let temps = new Uint8Array(W * H);          // temperatures[y][x] → temps[y * W + x]
  const cfg = { chispas: 40, puntosFrios: 30, enfriamiento: 1, velocidad: 30 };
  const azar = (n) => Math.floor(Math.random() * n);

  function sparksGeneration() {
    const base = (H - 1) * W;
    for (let x = 0; x < W; x++) if (azar(100) < cfg.chispas) temps[base + x] = 255;
  }
  function coolPointsGeneration() {
    const base = (H - 1) * W;
    for (let x = 0; x < W; x++) if (azar(100) < cfg.puntosFrios) temps[base + x] = 0;
  }
  function updateFlames() {
    for (let y = 0; y < H - 1; y++) {
      const fila = y * W, abajo = (y + 1) * W;
      for (let x = 0; x < W; x++) {
        const left = temps[abajo + Math.max(x - 1, 0)];
        const center = temps[abajo + x];
        const right = temps[abajo + Math.min(x + 1, W - 1)];
        const media = Math.floor((temps[fila + x] + left + center + right) / 4);
        temps[fila + x] = Math.max(0, media - azar(cfg.enfriamiento + 1));
      }
    }
  }
  function encender(cx, cy) {
    const radio = 3;
    for (let y = cy - radio; y <= cy + radio; y++) {
      for (let x = cx - radio; x <= cx + radio; x++) {
        if (y >= 0 && x >= 0 && y < H && x < W) temps[y * W + x] = 255;
      }
    }
  }

  /* ─── Model: estado, pasos y su "hilo" ─── */
  let estado = 'PARADO';
  let pasos = 0;
  let timer = 0;
  function hiloModelo() {
    if (estado === 'EN_MARCHA') {
      sparksGeneration();
      coolPointsGeneration();
      updateFlames();
      pasos++;
    }
    timer = setTimeout(hiloModelo, 1000 / cfg.velocidad);
  }
  const iniciar = () => { estado = 'EN_MARCHA'; refrescarUI(); };
  const pausar = () => { if (estado !== 'PARADO') estado = 'EN_PAUSA'; refrescarUI(); };   // Presenter.pausar()
  const parar = () => { estado = 'PARADO'; temps.fill(0); pasos = 0; repintar = true; refrescarUI(); };

  /* ─── Palette: 256 colores precalculados entre puntos de control ─── */
  function crearPaleta(bajo, medio, alto, acento, nombre) {
    const puntos = [[0, 0, 0, 0, 0], [20, 255, ...bajo], [80, 255, ...medio], [255, 255, ...alto]];
    const colores = new Uint32Array(256);
    for (let i = 0; i < puntos.length - 1; i++) {
      const from = puntos[i], to = puntos[i + 1];
      for (let t = from[0]; t <= to[0]; t++) {
        const ratio = (t - from[0]) / (to[0] - from[0]);
        const c = (k) => Math.round(from[k] + (to[k] - from[k]) * ratio);
        // ImageData en little endian: A B G R
        colores[t] = ((c(1) << 24) | (c(4) << 16) | (c(3) << 8) | c(2)) >>> 0;
      }
    }
    return { colores, acento, nombre };
  }
  const PALETAS = {
    clasica: crearPaleta([224, 58, 0], [255, 208, 32], [255, 255, 255], [255, 122, 26], 'Clásica'),
    azul: crearPaleta([0, 40, 180], [0, 170, 255], [255, 255, 255], [0, 170, 255], 'Azul'),
    verde: crearPaleta([0, 90, 20], [60, 220, 40], [255, 255, 255], [60, 220, 40], 'Verde')
  };
  let paleta = PALETAS.clasica;

  /* ─── Render + Viewer ─── */
  const imagen = ctx.createImageData(W, VISIBLES);   // solo las filas visibles
  const pixeles = new Uint32Array(imagen.data.buffer);
  let repintar = true;
  let ultimosPasos = -1;
  let frames = 0, inicioSeg = performance.now(), fps = 0, ultimoPanel = 0;

  function vista(t) {
    requestAnimationFrame(vista);
    // "Ya no se repiten frames": solo se pinta si el modelo ha dado un paso o algo ha cambiado
    if (pasos !== ultimosPasos || repintar) {
      ultimosPasos = pasos;
      repintar = false;
      const col = paleta.colores;
      for (let i = 0; i < pixeles.length; i++) pixeles[i] = col[temps[i]];
      ctx.putImageData(imagen, 0, 0);
      frames++;
    }
    if (t - inicioSeg >= 1000) { fps = frames; frames = 0; inicioSeg = t; }
    if (t - ultimoPanel > 100) { ultimoPanel = t; panelDatos(); }
  }

  /* ─── Panel de datos ─── */
  const NOMBRES = { EN_MARCHA: 'En marcha', EN_PAUSA: 'En pausa', PARADO: 'Parado' };
  const d = {
    estado: $('#f-estado'), pasos: $('#f-pasos'), fps: $('#f-fps'),
    chispas: $('#f-chispas'), frios: $('#f-frios'), enfr: $('#f-enfr'), vel: $('#f-vel')
  };
  function panelDatos() {
    d.estado.textContent = NOMBRES[estado];
    d.pasos.textContent = pasos;
    d.fps.textContent = fps;
    d.chispas.textContent = cfg.chispas + '%';
    d.frios.textContent = cfg.puntosFrios + '%';
    d.enfr.textContent = cfg.enfriamiento;
    d.vel.textContent = cfg.velocidad + ' pasos/s';
    if (sonda) mostrarSonda();
  }

  /* ─── Panel de control ─── */
  const overlay = $('#fire-overlay');
  const modoPintar = $('#f-pintar');
  function refrescarUI() {
    $('#f-iniciar').classList.toggle('primary', estado !== 'EN_MARCHA');
    overlay.hidden = estado !== 'PARADO' || modoPintar.checked || pasos > 0;
    panelDatos();
  }
  $('#f-iniciar').addEventListener('click', iniciar);
  $('#f-pausar').addEventListener('click', pausar);
  $('#f-parar').addEventListener('click', parar);
  $('#fire-start').addEventListener('click', () => { iniciar(); canvas.focus(); });

  $$('[data-cfg]').forEach((input) => {
    const k = input.dataset.cfg;
    const out = $(`output[for="${input.id}"]`);
    input.value = cfg[k];
    window.Portfolio.pintarRango(input);
    const mostrar = () => { out.textContent = input.value + (input.dataset.unit || ''); };
    mostrar();
    // View.stateChanged: se leen todos y se aplican juntos
    input.addEventListener('input', () => {
      $$('[data-cfg]').forEach((i) => { cfg[i.dataset.cfg] = +i.value; });
      mostrar();
    });
  });

  // Paleta y acento de la interfaz (solo visual: no pasa por el presentador)
  const sim = $('#simulacion');
  function aplicarPaleta(p) {
    paleta = p;
    repintar = true;
    const [r, g, b] = legible(p.acento);
    sim.style.setProperty('--c', `rgb(${r},${g},${b})`);
    sim.style.setProperty('--c-soft', `rgba(${r},${g},${b},.14)`);
    $$('[data-cfg]').forEach(window.Portfolio.pintarRango);
  }
  // En el tema claro, un amarillo o un cian puros no se leen sobre el fondo:
  // se oscurecen hasta que su luminancia es baja (contraste de 4,5:1 o más con los paneles claros)
  function legible([r, g, b]) {
    if (window.Portfolio.esOscuro()) return [r, g, b];
    const canal = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const luz = ([x, y, z]) => 0.2126 * canal(x) + 0.7152 * canal(y) + 0.0722 * canal(z);
    let c = [r, g, b];
    for (let k = 1; luz(c) > 0.13 && k > 0.05; ) { k -= 0.04; c = [r * k, g * k, b * k].map(Math.round); }
    return c;
  }
  document.addEventListener('temacambiado', () => aplicarPaleta(paleta));
  const selPaleta = $('#f-paleta');
  selPaleta.addEventListener('change', () => {
    aplicarPaleta(PALETAS[selPaleta.value]);
    $$('.swatches button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  });

  // Rejilla de 16 colores: Color.getHSBColor(i / 16, 1, 1) y una paleta "Personalizada"
  function hsb(h) {
    const f = (n) => { const k = (n + h * 6) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); };
    return [f(5), f(3), f(1)];
  }
  const swatches = $('#f-colores');
  for (let i = 0; i < 16; i++) {
    const c = hsb(i / 16);
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = `rgb(${c})`;
    b.setAttribute('aria-label', `Color ${i + 1} de 16`);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const oscuro = c.map((v) => Math.floor(v * 0.7));            // Color.darker()
      aplicarPaleta(crearPaleta(oscuro, c, [255, 255, 255], c, 'Personalizada'));
      $$('button', swatches).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    swatches.appendChild(b);
  }

  // Modo pintar: al activarlo se para y se limpia; al quitarlo vuelve a arrancar
  modoPintar.addEventListener('change', () => {
    modoPintar.checked ? parar() : iniciar();
    canvas.classList.toggle('painting', modoPintar.checked);
    $('#fire-hint').hidden = !modoPintar.checked;
  });

  /* ─── Ratón: de píxel de pantalla a celda de la matriz (Viewer.celdaX / celdaY) ─── */
  function celda(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.floor((e.clientX - r.left) / (r.width / W)),
      y: Math.floor((e.clientY - r.top) / (r.height / VISIBLES))
    };
  }
  let pintando = false;
  let sonda = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus();
    if (!modoPintar.checked) return;
    pintando = true;
    canvas.setPointerCapture(e.pointerId);
    const c = celda(e); encender(c.x, c.y); repintar = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    sonda = celda(e);
    if (pintando) { encender(sonda.x, sonda.y); repintar = true; }
    mostrarSonda();
  });
  canvas.addEventListener('pointerup', () => { pintando = false; });
  canvas.addEventListener('pointerleave', () => { sonda = null; $('#f-sonda').innerHTML = '<span class="l-dim">// pasa el ratón por encima del fuego</span>'; });

  // Sonda: la temperatura de una celda y las tres que tiene debajo
  function mostrarSonda() {
    if (!sonda) return;
    const { x, y } = sonda;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const t = (cx, cy) => temps[cy * W + Math.min(Math.max(cx, 0), W - 1)];
    const out = $('#f-sonda');
    const a = t(x, y), l = t(x - 1, y + 1), c = t(x, y + 1), r = t(x + 1, y + 1);
    const media = Math.floor((a + l + c + r) / 4);
    out.innerHTML =
      `celda (${x}, ${y}) = <span class="l-out">${a}</span>\n` +
      `debajo: <span class="l-in">${l}</span>  <span class="l-in">${c}</span>  <span class="l-in">${r}</span>\n` +
      `siguiente = (${a} + ${l} + ${c} + ${r}) / 4 − rand(0..${cfg.enfriamiento})\n` +
      `          = <span class="l-ok">${Math.max(0, media - cfg.enfriamiento)}..${media}</span>`;
  }

  /* ─── Atajos: Espacio alterna marcha/pausa y Esc para ─── */
  canvas.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); estado === 'EN_MARCHA' ? pausar() : iniciar(); }
    else if (e.code === 'Escape') { e.preventDefault(); parar(); }
  });

  // Sin gastar CPU cuando el fuego no se ve
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    clearTimeout(timer);
    if (visible) hiloModelo();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    if (!document.hidden && visible) hiloModelo();
  });

  aplicarPaleta(paleta);
  refrescarUI();
  requestAnimationFrame(vista);
})();
