/* ═══════════════════════════════════════════════
   Simulación del Videojuego de naves
   Port a JavaScript del motor del proyecto:
   - Cada objeto (DinamicObject) tiene su "hilo": un setInterval de 16 ms
     que mide dt y aplica MRUA, como DinamicObject.run() / integrar().
   - La vista repinta aparte con requestAnimationFrame, como el hilo de View.
   - Constantes, disparo y cadencia, igual que Constantes.java y Presenter.disparar().
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, reducedMotion } = window.Portfolio;

  const stage = $('#game-stage');
  const canvas = $('#game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  /* ─── Constantes (Constantes.java) ─── */
  const C = {
    ANGULO: 270,              // 0 = derecha, 90 = abajo, 270 = arriba
    THRUST: 200,              // px/s²
    GIRO: 180,                // grados/s
    SIZE: 50,
    SIZE_TORPEDO: 20,
    VELOCIDAD_DISPARO: 300,   // px/s
    DISTANCIA_DISPARO: 50,
    VIDA_TORPEDO: 2.5,        // s
    CADENCIA_DISPARO: 0.25    // s
  };
  const MS = 16;              // DinamicObject.MS
  const DT_MAX = 0.5;         // DinamicObject.DT_MAX

  /* ─── Imágenes (Catalogo de Main) ─── */
  const RUTA = '../assets/juego/';
  const catalogo = {
    'Nave': 'spaceship.png', 'Meteorito 1': 'meteorito-1.png', 'Meteorito 2': 'meteorito-2.png',
    'Meteorito 3': 'meteorito-3.png', 'Torpedo': 'torpedo.png'
  };
  const hojas = {};
  for (const id in catalogo) { const img = new Image(); img.src = RUTA + catalogo[id]; hojas[id] = img; }

  /* ─── Mundo ─── */
  let W = 960, H = 540;

  /* ─── DinamicObject y sus hijas ─── */
  class DinamicObject {
    constructor(idImagen, x, y, vx, vy, angle, size) {
      this.idImagen = idImagen;
      this.size = size;
      this.datos = { t: performance.now(), x, y, vx, vy, ax: 0, ay: 0, angle };
      this.running = false;
      this.timer = 0;
      this.fueraDelMundo = false;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.datos.t = performance.now();     // que la pausa no cuente en el primer dt
      this.timer = setInterval(() => this.run(), MS);
      hilos.add(this);
    }
    stop() { this.running = false; clearInterval(this.timer); hilos.delete(this); }
    run() {
      this.datos = this.integrar(this.datos);
      if (this.haExpirado()) this.stop();
    }
    integrar(d) {
      const ahora = performance.now();
      const dt = Math.min((ahora - d.t) / 1000, DT_MAX);
      const empuje = this.getEmpuje();
      const rad = d.angle * Math.PI / 180;
      const ax = Math.cos(rad) * empuje;
      const ay = Math.sin(rad) * empuje;
      const vx = d.vx + ax * dt;
      const vy = d.vy + ay * dt;
      let x = d.x + (d.vx + vx) * 0.5 * dt;     // velocidad media (MRUA)
      let y = d.y + (d.vy + vy) * 0.5 * dt;
      // Bordes: Nave y Meteorito dan la vuelta; el Torpedo (daLaVuelta() = false) se marca fuera del mundo
      if (x > W || x < 0) { if (this.daLaVuelta()) x = x > W ? 0 : W; else this.fueraDelMundo = true; }
      if (y > H || y < 0) { if (this.daLaVuelta()) y = y > H ? 0 : H; else this.fueraDelMundo = true; }
      const angle = d.angle + this.getGiro() * dt;
      return { t: ahora, x, y, vx, vy, ax, ay, angle };
    }
    getEmpuje() { return 0; }
    getGiro() { return 0; }
    haExpirado() { return false; }
    daLaVuelta() { return true; }
  }

  class Nave extends DinamicObject {
    constructor(...a) { super(...a); this.giro = 0; this.empuje = 0; }
    girar(g) { this.giro = g; }
    empujar(e) { this.empuje = e; }
    getEmpuje() { return this.empuje; }
    getGiro() { return this.giro; }
  }

  class Torpedo extends DinamicObject {
    constructor(idImagen, x, y, vx, vy, angle, size, vida) {
      super(idImagen, x, y, vx, vy, angle, size);
      this.inicio = performance.now();
      this.vida = vida;
    }
    haExpirado() { return (this.vida !== 0 && (performance.now() - this.inicio) / 1000 >= this.vida) || this.fueraDelMundo; }
    daLaVuelta() { return false; }      // al llegar al borde desaparece
  }

  // Meteorito: mira hacia donde viaja (ángulo = atan2(vy, vx))
  class Meteorito extends DinamicObject {
    constructor(idImagen, x, y, vx, vy, size) { super(idImagen, x, y, vx, vy, Math.atan2(vy, vx) * 180 / Math.PI, size); }
  }

  /* ─── Modelo ─── */
  const hilos = new Set();      // objetos con su "hilo" en marcha
  let nave, meteoritos = [], torpedos = [];
  let enMarcha = false;
  let ultimoDisparo = -1e9;
  let disparos = 0;

  function medir() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function crearMundo() {
    hilos.forEach((o) => o.stop());
    torpedos = [];
    disparos = 0;
    nave = new Nave('Nave', W / 2 - C.SIZE / 2, H / 2 - C.SIZE / 2, 0, 0, C.ANGULO, C.SIZE);   // nace en el centro
    // Mismas posiciones y velocidades que Presenter.start(), escaladas desde una pantalla de 1920 × 1022
    const sx = W / 1920, sy = H / 1022;
    meteoritos = [
      new Meteorito('Meteorito 1', 777 * sx, 255 * sy, 80, 90, 50),
      new Meteorito('Meteorito 2', 897 * sx, 345 * sy, 14, 25, 50),
      new Meteorito('Meteorito 3', 493 * sx, 347 * sy, 26, 67, 50)
    ];
  }

  function play() {
    enMarcha = true;
    nave.start();
    meteoritos.forEach((m) => m.start());
    torpedos.forEach((t) => { if (!t.haExpirado()) t.start(); });
    actualizarBotones();
  }
  function pausar() {
    enMarcha = false;
    nave.stop();
    meteoritos.forEach((m) => m.stop());
    torpedos.forEach((t) => t.stop());
    nave.girar(0); nave.empujar(0);
    actualizarBotones();
  }

  /* ─── Presenter.disparar() ─── */
  function disparar() {
    if (!enMarcha) return;
    const ahora = performance.now();
    if ((ahora - ultimoDisparo) / 1000 < C.CADENCIA_DISPARO) return;
    ultimoDisparo = ahora;
    const d = nave.datos;
    const rad = d.angle * Math.PI / 180;
    const vx = C.VELOCIDAD_DISPARO * Math.cos(rad) + d.vx;
    const vy = C.VELOCIDAD_DISPARO * Math.sin(rad) + d.vy;
    const cx = d.x + C.SIZE / 2, cy = d.y + C.SIZE / 2;
    const sx = cx + C.DISTANCIA_DISPARO * Math.cos(rad);
    const sy = cy + C.DISTANCIA_DISPARO * Math.sin(rad);
    const t = new Torpedo('Torpedo', sx - C.SIZE_TORPEDO / 2, sy - C.SIZE_TORPEDO / 2, vx, vy, d.angle, C.SIZE_TORPEDO, C.VIDA_TORPEDO);
    t.start();                // primero start() y luego add(), como en Modelo.crearTorpedo
    torpedos.push(t);
    disparos++;
  }

  /* ─── Teclado (View.keyPressed / keyReleased) ─── */
  let izq = false, der = false;
  const girarIzq = () => nave.girar(-C.GIRO);
  const girarDer = () => nave.girar(C.GIRO);

  function pulsar(accion) {
    if (!enMarcha) return;
    if (accion === 'izq') { izq = true; girarIzq(); }
    else if (accion === 'der') { der = true; girarDer(); }
    else if (accion === 'motor') nave.empujar(C.THRUST);
    else if (accion === 'fuego') disparar();
  }
  function soltar(accion) {
    if (accion === 'izq') { izq = false; der ? girarDer() : nave.girar(0); }
    else if (accion === 'der') { der = false; izq ? girarIzq() : nave.girar(0); }
    else if (accion === 'motor') nave.empujar(0);
  }
  const TECLAS = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'motor', KeyW: 'motor', Space: 'fuego' };

  canvas.addEventListener('keydown', (e) => {
    const a = TECLAS[e.code];
    if (!a) return;
    e.preventDefault();                       // que las flechas y el espacio no muevan la página
    if (e.repeat && a !== 'fuego') return;
    pulsar(a);
  });
  canvas.addEventListener('keyup', (e) => {
    const a = TECLAS[e.code];
    if (!a) return;
    e.preventDefault();
    soltar(a);
  });
  canvas.addEventListener('blur', () => { izq = der = false; if (nave) { nave.girar(0); nave.empujar(0); } focoUI(); });
  canvas.addEventListener('focus', focoUI);

  // Mandos táctiles
  document.querySelectorAll('[data-pad]').forEach((b) => {
    const a = b.dataset.pad;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (!enMarcha) play(); pulsar(a); });
    const fin = () => { b.classList.remove('on'); soltar(a); };
    b.addEventListener('pointerup', fin);
    b.addEventListener('pointercancel', fin);
  });

  /* ─── Vista: el hilo de repintado ─── */
  const estrellas = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.2, a: Math.random() * 0.5 + 0.15 }));
  let verVectores = false;

  function pintarObjeto(o, d) {
    const img = hojas[o.idImagen];
    const s = o.size;
    ctx.save();
    ctx.translate(d.x + s / 2, d.y + s / 2);
    ctx.rotate(d.angle * Math.PI / 180);
    // Llama del motor (solo la nave con empuje)
    if (o === nave && nave.empuje > 0) {
      const l = 16 + Math.random() * 10;
      const g = ctx.createLinearGradient(-s / 2, 0, -s / 2 - l, 0);
      g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.4, 'rgba(251,146,60,.85)'); g.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-s / 2 + 6, -7); ctx.lineTo(-s / 2 - l, 0); ctx.lineTo(-s / 2 + 6, 7); ctx.closePath(); ctx.fill();
    }
    if (img && img.complete && img.naturalWidth) {
      // Se encaja la imagen en el cuadrado size × size sin deformarla
      const k = Math.min(s / img.naturalWidth, s / img.naturalHeight);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#5eead4'; ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
    }
    ctx.restore();

    if (verVectores) {
      const cx = d.x + s / 2, cy = d.y + s / 2;
      ctx.strokeStyle = 'rgba(94,234,212,.45)'; ctx.lineWidth = 1;
      ctx.strokeRect(d.x, d.y, s, s);
      flecha(cx, cy, cx + d.vx * 0.35, cy + d.vy * 0.35, '#5eead4');          // velocidad
      if (d.ax || d.ay) flecha(cx, cy, cx + d.ax * 0.35, cy + d.ay * 0.35, '#fbbf24');   // aceleración
    }
  }

  function flecha(x1, y1, x2, y2, color) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 8 * Math.cos(ang - 0.4), y2 - 8 * Math.sin(ang - 0.4));
    ctx.lineTo(x2 - 8 * Math.cos(ang + 0.4), y2 - 8 * Math.sin(ang + 0.4));
    ctx.closePath(); ctx.fill();
  }

  const hud = {
    estado: $('#g-estado'), hilos: $('#g-hilos'), vel: $('#g-vel'), ang: $('#g-ang'),
    torp: $('#g-torp'), disp: $('#g-disp'), fps: $('#g-fps')
  };
  let frames = 0, inicioSeg = performance.now(), fps = 0, ultimoHud = 0;

  function vista(t) {
    requestAnimationFrame(vista);
    // Modelo.getTorpedos(): quita los que ya han muerto
    torpedos = torpedos.filter((o) => o.running || (!enMarcha && !o.haExpirado()));

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    for (const e of estrellas) {
      ctx.globalAlpha = e.a; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(e.x * W, e.y * H, e.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Mismo orden que View.run(): torpedos, meteoritos y la nave encima
    torpedos.forEach((o) => pintarObjeto(o, o.datos));
    meteoritos.forEach((o) => pintarObjeto(o, o.datos));
    pintarObjeto(nave, nave.datos);

    frames++;
    if (t - inicioSeg >= 1000) { fps = frames; frames = 0; inicioSeg = t; }
    if (t - ultimoHud > 120) {
      ultimoHud = t;
      const d = nave.datos;
      hud.estado.textContent = enMarcha ? 'En marcha' : 'En pausa';
      hud.hilos.textContent = hilos.size;
      hud.vel.textContent = Math.round(Math.hypot(d.vx, d.vy)) + ' px/s';
      hud.ang.textContent = Math.round(((d.angle % 360) + 360) % 360) + '°';
      hud.torp.textContent = torpedos.length;
      hud.disp.textContent = disparos;
      hud.fps.textContent = fps;
    }
  }

  /* ─── Interfaz ─── */
  const overlay = $('#game-overlay');
  const btnPlay = $('#g-play');
  const btnReset = $('#g-reset');

  function actualizarBotones() {
    btnPlay.innerHTML = enMarcha
      ? '<i class="ti ti-player-pause"></i> Pausar'
      : '<i class="ti ti-player-play"></i> Continuar';
  }
  function focoUI() {
    const enfocado = document.activeElement === canvas;
    overlay.hidden = enfocado && enMarcha;
    $('#game-overlay-text').textContent = enMarcha ? 'Haz clic en el juego para recuperar el teclado' : 'Pulsa jugar para empezar';
  }

  $('#game-start').addEventListener('click', () => { if (!enMarcha) play(); canvas.focus(); focoUI(); });
  canvas.addEventListener('pointerdown', () => { canvas.focus(); });
  btnPlay.addEventListener('click', () => { enMarcha ? pausar() : play(); canvas.focus(); focoUI(); });
  btnReset.addEventListener('click', () => { const iba = enMarcha; pausar(); crearMundo(); if (iba) play(); canvas.focus(); focoUI(); });
  $('#g-vectores').addEventListener('change', (e) => { verVectores = e.target.checked; });

  // Constantes editables en directo
  document.querySelectorAll('[data-const]').forEach((input) => {
    const k = input.dataset.const;
    const out = document.querySelector(`output[for="${input.id}"]`);
    const mostrar = () => { out.textContent = input.value + (input.dataset.unit || ''); };
    input.value = C[k];
    window.Portfolio.pintarRango && window.Portfolio.pintarRango(input);
    mostrar();
    input.addEventListener('input', () => {
      C[k] = +input.value;
      mostrar();
      if (k === 'THRUST' && nave.empuje > 0) nave.empujar(C.THRUST);
    });
  });
  $('#g-const-reset').addEventListener('click', () => {
    const def = { THRUST: 200, GIRO: 180, VELOCIDAD_DISPARO: 300, CADENCIA_DISPARO: 0.25, VIDA_TORPEDO: 2.5 };
    document.querySelectorAll('[data-const]').forEach((input) => {
      input.value = def[input.dataset.const];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  // Pausa automática si el juego sale de la pantalla
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && enMarcha) { pausar(); focoUI(); } }, { threshold: 0.15 }).observe(stage);

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(medir, 120); });

  medir();
  crearMundo();
  actualizarBotones();
  focoUI();
  requestAnimationFrame(vista);
  if (reducedMotion) $('#game-overlay-text').textContent = 'Pulsa jugar para empezar (la animación solo se mueve si tú la arrancas)';
})();
