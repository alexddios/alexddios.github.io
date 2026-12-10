/* ═══════════════════════════════════════════════
   Simulación de Animaciones con sprites
   - Catalogo con las mismas hojas que Main.java
   - Las 10 animaciones de Presenter.java, cada una con su "hilo"
     (un setInterval de msFrames, como SpriteAnimation.run)
   - La vista repinta la rejilla 5 × 2 aparte, como el hilo de View
   - Inspector: la hoja entera con su rejilla y el recorte del frame actual
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$, reducedMotion } = window.Portfolio;

  const canvas = $('#anim');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const stage = $('#anim-stage');

  /* ─── Catalogo (Main.java) ─── */
  const catalogo = {
    Explosion: { ruta: '../assets/sprites/explosion.png', columnas: 8, filas: 1, pasos: 8, pixel: true },
    Pato: { ruta: '../assets/sprites/pato.png', columnas: 1, filas: 4, pasos: 4, pixel: true },
    Fuego: { ruta: '../assets/sprites/flame.png', columnas: 4, filas: 4, pasos: 14 },
    Mujer: { ruta: '../assets/sprites/mujer.png', columnas: 12, filas: 1, pasos: 12 }
  };

  /* ─── SpriteSheet: carga la imagen y calcula los recortes una vez ─── */
  const hojas = {};
  let cargadas = 0;
  for (const id in catalogo) {
    const info = catalogo[id];
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth / info.columnas;
      const h = img.naturalHeight / info.filas;
      const frames = [];
      for (let n = 0; n < info.pasos; n++) {
        const fila = Math.floor(n / info.columnas);   // división entera → fila
        const columna = n % info.columnas;            // resto → columna
        frames.push({ x: columna * w, y: fila * h, w, h });
      }
      hojas[id] = { img, frames, w, h, ...info };
      cargadas++;
      if (cargadas === Object.keys(catalogo).length) pintarInspector();
    };
    img.src = info.ruta;
  }

  /* ─── SpriteAnimation ─── */
  class SpriteAnimation {
    constructor(idHoja, pasos, msFrames) {
      this.idHoja = idHoja; this.pasos = pasos; this.msFrames = msFrames;
      this.frameActual = 0; this.running = false; this.timer = 0;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.programar();
    }
    programar() {
      clearInterval(this.timer);
      this.timer = setInterval(() => { this.frameActual = (this.frameActual + 1) % this.pasos; }, this.msFrames / velocidad);
    }
    stop() { this.running = false; clearInterval(this.timer); }
  }

  /* ─── Modelo + Presenter.start(): las 10 animaciones ─── */
  const definicion = [
    ['Pato', 80], ['Pato', 120], ['Pato', 200],
    ['Explosion', 100], ['Explosion', 150],
    ['Fuego', 50], ['Fuego', 80], ['Fuego', 120],
    ['Mujer', 150], ['Mujer', 250]
  ];
  const animaciones = definicion.map(([id, ms]) => new SpriteAnimation(id, catalogo[id].pasos, ms));
  let velocidad = 1;
  let verDatos = true;

  /* ─── Vista: la rejilla 5 × 2 ─── */
  const COLUMNAS = 5, FILAS = 2;
  let W = 0, H = 0;
  function medir() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let frames = 0, inicioSeg = performance.now(), fps = 0, ultimoHud = 0;
  const hud = { estado: $('#a-estado'), hilos: $('#a-hilos'), fps: $('#a-fps') };

  function vista(t) {
    requestAnimationFrame(vista);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const cw = W / COLUMNAS, ch = H / FILAS;
    animaciones.forEach((a, i) => {
      const fila = Math.floor(i / COLUMNAS), columna = i % COLUMNAS;
      const x = columna * cw, y = fila * ch;
      const hoja = hojas[a.idHoja];
      // separación de celdas
      ctx.strokeStyle = 'rgba(255,255,255,.06)';
      ctx.strokeRect(x + .5, y + .5, cw - 1, ch - 1);
      if (!hoja) return;
      const f = hoja.frames[a.frameActual];
      const pad = 12, banda = verDatos ? 18 : 0;
      const k = Math.min((cw - pad * 2) / f.w, (ch - pad * 2 - banda * 2) / f.h);
      const dw = f.w * k, dh = f.h * k;
      ctx.imageSmoothingEnabled = !hoja.pixel;
      ctx.drawImage(hoja.img, f.x, f.y, f.w, f.h, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
      if (verDatos) {
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = a.running ? 'rgba(253,164,175,.9)' : 'rgba(255,255,255,.45)';
        ctx.fillText(a.idHoja, x + 8, y + 16);
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.fillText(`${a.msFrames} ms`, x + 8, y + ch - 9);
        ctx.textAlign = 'right';
        ctx.fillText(`${a.frameActual + 1}/${a.pasos}`, x + cw - 8, y + ch - 9);
      }
    });
    frames++;
    if (t - inicioSeg >= 1000) { fps = frames; frames = 0; inicioSeg = t; }
    if (t - ultimoHud > 150) {
      ultimoHud = t;
      const vivas = animaciones.filter((a) => a.running).length;
      hud.estado.textContent = vivas ? 'En marcha' : 'Parado';
      hud.hilos.textContent = `${vivas} de ${animaciones.length}`;
      hud.fps.textContent = fps;
      pintarInspector();
    }
  }

  /* ─── Inspector de hojas ─── */
  const insp = $('#insp');
  const ictx = insp.getContext('2d');
  const selHoja = $('#insp-hoja');
  const formula = $('#insp-formula');
  let hojaInsp = 'Fuego';

  function pintarInspector() {
    const hoja = hojas[hojaInsp];
    if (!hoja) return;
    const box = insp.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxW = box.width, maxH = 320;
    const k = Math.min(maxW / hoja.img.naturalWidth, maxH / hoja.img.naturalHeight, hoja.pixel ? 8 : 1);
    const w = Math.round(hoja.img.naturalWidth * k), h = Math.round(hoja.img.naturalHeight * k);
    if (insp.width !== w * dpr || insp.height !== h * dpr) {
      insp.width = w * dpr; insp.height = h * dpr;
      insp.style.width = w + 'px'; insp.style.height = h + 'px';
    }
    ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ictx.clearRect(0, 0, w, h);
    ictx.imageSmoothingEnabled = !hoja.pixel;
    ictx.drawImage(hoja.img, 0, 0, w, h);

    const cw = w / hoja.columnas, ch = h / hoja.filas;
    // Casillas vacías (más allá de "pasos")
    for (let n = hoja.pasos; n < hoja.columnas * hoja.filas; n++) {
      const fx = (n % hoja.columnas) * cw, fy = Math.floor(n / hoja.columnas) * ch;
      ictx.fillStyle = 'rgba(0,0,0,.55)';
      ictx.fillRect(fx, fy, cw, ch);
      ictx.strokeStyle = 'rgba(255,255,255,.15)';
      ictx.beginPath(); ictx.moveTo(fx, fy); ictx.lineTo(fx + cw, fy + ch); ictx.stroke();
    }
    // Rejilla
    ictx.strokeStyle = 'rgba(255,255,255,.35)';
    ictx.setLineDash([4, 4]);
    for (let c = 1; c < hoja.columnas; c++) { ictx.beginPath(); ictx.moveTo(c * cw, 0); ictx.lineTo(c * cw, h); ictx.stroke(); }
    for (let f = 1; f < hoja.filas; f++) { ictx.beginPath(); ictx.moveTo(0, f * ch); ictx.lineTo(w, f * ch); ictx.stroke(); }
    ictx.setLineDash([]);

    // Frame actual de la primera animación que usa esta hoja
    const a = animaciones.find((x) => x.idHoja === hojaInsp);
    const n = a ? a.frameActual : 0;
    const fila = Math.floor(n / hoja.columnas), columna = n % hoja.columnas;
    ictx.strokeStyle = '#fda4af'; ictx.lineWidth = 3;
    ictx.strokeRect(columna * cw + 1.5, fila * ch + 1.5, cw - 3, ch - 3);
    ictx.lineWidth = 1;
    ictx.fillStyle = '#fda4af';
    ictx.font = '600 12px "JetBrains Mono", monospace';
    ictx.textAlign = 'left';
    ictx.fillText(String(n), columna * cw + 6, fila * ch + 16);

    const fw = Math.round(hoja.w), fh = Math.round(hoja.h);
    formula.innerHTML =
      `<span class="l-dim">// hoja ${hojaInsp}: ${hoja.img.naturalWidth} × ${hoja.img.naturalHeight} px, ${hoja.columnas} columnas × ${hoja.filas} filas, ${hoja.pasos} pasos</span>\n` +
      `spriteWidth  = ${hoja.img.naturalWidth} / ${hoja.columnas} = <span class="l-out">${fw}</span>\n` +
      `spriteHeight = ${hoja.img.naturalHeight} / ${hoja.filas} = <span class="l-out">${fh}</span>\n\n` +
      `n       = <span class="l-ok">${n}</span>\n` +
      `fila    = n / columnas = ${n} / ${hoja.columnas} = <span class="l-out">${fila}</span>\n` +
      `columna = n % columnas = ${n} % ${hoja.columnas} = <span class="l-out">${columna}</span>\n` +
      `x = columna · spriteWidth  = ${columna} · ${fw} = <span class="l-in">${columna * fw}</span>\n` +
      `y = fila · spriteHeight    = ${fila} · ${fh} = <span class="l-in">${fila * fh}</span>\n` +
      `<span class="l-dim">image.getSubimage(${columna * fw}, ${fila * fh}, ${fw}, ${fh})</span>`;
  }
  selHoja.addEventListener('change', () => { hojaInsp = selHoja.value; pintarInspector(); });

  /* ─── Controles (View.actionPerformed) ─── */
  $('#a-iniciar').addEventListener('click', () => animaciones.forEach((a) => a.start()));
  $('#a-parar').addEventListener('click', () => animaciones.forEach((a) => a.stop()));
  $('#a-datos').addEventListener('change', (e) => { verDatos = e.target.checked; });
  const vel = $('#a-vel');
  const velOut = $('output[for="a-vel"]');
  vel.addEventListener('input', () => {
    velocidad = +vel.value;
    velOut.textContent = '× ' + velocidad.toFixed(2).replace(/\.?0+$/, '');
    animaciones.forEach((a) => { if (a.running) a.programar(); });
  });

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { medir(); pintarInspector(); }, 120); });

  medir();
  requestAnimationFrame(vista);
  // Se ponen en marcha solas al verse (salvo que el sistema pida menos movimiento)
  if (!reducedMotion) {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { animaciones.forEach((a) => a.start()); obs.disconnect(); }
    }, { threshold: 0.3 });
    obs.observe(stage);
  }
})();
