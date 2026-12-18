/* ═══════════════════════════════════════════════
   Simulación del Videojuego de naves
   Port a JavaScript del motor del proyecto:
   - Cada objeto (DinamicObject) tiene su "hilo": un setInterval de 16 ms
     que mide dt y le pide el paso a su motor (patrón Strategy), como DinamicObject.run() / integrar().
   - MotorBasico (MRUA y bordes) y MotorGravedad (además, la atracción de los planetas).
   - Otro "hilo" comprueba los choques cada 16 ms con una rejilla de cuadrantes, como Colisiones y Rejilla.
   - La vista repinta aparte con requestAnimationFrame, como el hilo de View, con la cámara
     de View: centrada en la nave al empezar o al reaparecer, y con zona muerta.
   - Mundo, planetas, constantes, disparo y protección, igual que config.Mundo, Constantes.java y Modelo.
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, reducedMotion } = window.Portfolio;

  const stage = $('#game-stage');
  const canvas = $('#game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  /* ─── Constantes (Constantes.java y config.Mundo) ─── */
  const C = {
    ANGULO: 270,              // 0 = derecha, 90 = abajo, 270 = arriba
    THRUST: 200,              // px/s²
    GIRO: 180,                // grados/s
    SIZE: 50,
    SIZE_TORPEDO: 50,
    VELOCIDAD_DISPARO: 300,   // px/s
    DISTANCIA_DISPARO: 50,
    VIDA_TORPEDO: 2.5,        // s
    CADENCIA_DISPARO: 0.25,   // s
    NUM_METEORITOS: 300,
    ESCALA_GRAVEDAD: 15       // px/s² por cada m/s²
  };
  const MS = 16;              // DinamicObject.MS
  const DT_MAX = 0.5;         // DinamicObject.DT_MAX
  const ANCHO = 5000, ALTO = 5000;      // Mundo.ANCHO, Mundo.ALTO
  const PROTECCION = 3000;              // Modelo.PROTECCION, en ms
  const DISTANCIA_MINIMA = 1500;        // Modelo.DISTANCIA_MINIMA
  const LADO = 200;                     // Rejilla.LADO

  /* ─── Imágenes (config.Recursos) ─── */
  const RUTA = '../assets/juego/';
  const catalogo = {
    'Nave': 'spaceship.png', 'Torpedo': 'torpedo.png', 'Fondo': 'fondo.webp',
    'Planeta': 'planeta-venus.webp', 'Tierra': 'planeta-tierra.webp', 'Violeta': 'planeta-violeta.webp', 'Rocoso': 'planeta-rocoso.webp',
    // Meteorito4–6.png son copias de 1–3 en el proyecto: aquí se reutilizan las mismas
    'Meteorito 1': 'meteorito-1.png', 'Meteorito 2': 'meteorito-2.png', 'Meteorito 3': 'meteorito-3.png',
    'Meteorito 4': 'meteorito-1.png', 'Meteorito 5': 'meteorito-2.png', 'Meteorito 6': 'meteorito-3.png',
    'Meteorito 7': 'meteorito-7.png', 'Meteorito 8': 'meteorito-8.png', 'Meteorito 9': 'meteorito-9.png'
  };
  const hojas = {};
  for (const id in catalogo) { const img = new Image(); img.src = RUTA + catalogo[id]; hojas[id] = img; }

  /* ─── Planetas (Mundo.crearPlanetas): gravedad real en m/s² × ESCALA_GRAVEDAD ─── */
  const planetas = [
    { idImagen: 'Planeta', x: (ANCHO - 150) / 2, y: (ALTO - 150) / 2, size: 150, real: 8.87, alcance: 900, color: '#f2c27b' },   // Venus, en el centro
    { idImagen: 'Tierra', x: 770, y: 970, size: 260, real: 9.81, alcance: 1100, color: '#5fa8f5' },
    { idImagen: 'Violeta', x: 3810, y: 1310, size: 180, real: 11.15, alcance: 800, color: '#b48cf2' },                         // como Neptuno
    { idImagen: 'Rocoso', x: 3350, y: 3850, size: 100, real: 3.72, alcance: 600, color: '#e07a5f' }                              // como Marte
  ];
  const gravedadDe = (p) => p.real * C.ESCALA_GRAVEDAD;

  /* ─── Motores (patrón Strategy): MotorBasico y MotorGravedad ─── */
  class MotorBasico {
    constructor(anchoMundo, altoMundo, daLaVuelta) {
      this.anchoMundo = anchoMundo; this.altoMundo = altoMundo; this.daLaVuelta = daLaVuelta;
    }
    mover(d, ahora, dt, empuje, giro) {
      const rad = d.angle * Math.PI / 180;
      const ax = Math.cos(rad) * empuje + this.gravedadX(d.x, d.y);
      const ay = Math.sin(rad) * empuje + this.gravedadY(d.x, d.y);
      const vx = d.vx + ax * dt;
      const vy = d.vy + ay * dt;
      let x = d.x + (d.vx + vx) * 0.5 * dt;     // velocidad media (MRUA)
      let y = d.y + (d.vy + vy) * 0.5 * dt;
      if (this.daLaVuelta) {                    // si no da la vuelta, sigue fuera y el objeto lo detecta
        if (x > this.anchoMundo || x < 0) x = x > this.anchoMundo ? 0 : this.anchoMundo;
        if (y > this.altoMundo || y < 0) y = y > this.altoMundo ? 0 : this.altoMundo;
      }
      const angle = d.angle + giro * dt;
      return { t: ahora, x, y, vx, vy, ax, ay, angle };
    }
    gravedadX() { return 0; }     // ganchos: el motor básico no tiene gravedad
    gravedadY() { return 0; }
  }

  class MotorGravedad extends MotorBasico {
    constructor(anchoMundo, altoMundo, daLaVuelta, planetas, radio) {
      super(anchoMundo, altoMundo, daLaVuelta);
      this.planetas = planetas; this.radio = radio;
    }
    gravedadX(x, y) { return this.gravedad(x, y, true); }
    gravedadY(x, y) { return this.gravedad(x, y, false); }
    /** Suma el tirón de todos los planetas; devuelve la parte en x o en y. */
    gravedad(x, y, componenteX) {
      let total = 0;
      for (const p of this.planetas) {
        const dx = p.x + p.size / 2 - (x + this.radio);       // del centro de la nave al del planeta
        const dy = p.y + p.size / 2 - (y + this.radio);
        const distancia = Math.hypot(dx, dy);
        if (distancia > 1 && distancia < p.alcance) {
          const radioPlaneta = p.size / 2;
          const d = Math.max(distancia, radioPlaneta);       // dentro del planeta no sigue creciendo
          const proporcion = radioPlaneta / d;
          const fuerza = gravedadDe(p) * proporcion * proporcion;
          total += fuerza * (componenteX ? dx : dy) / distancia;
        }
      }
      return total;
    }
  }

  // Como en Main: solo la nave tiene gravedad; los torpedos no dan la vuelta
  const motorNave = new MotorGravedad(ANCHO, ALTO, true, planetas, C.SIZE / 2);
  const motorMeteorito = new MotorBasico(ANCHO, ALTO, true);
  const motorTorpedo = new MotorBasico(ANCHO, ALTO, false);

  /* ─── DinamicObject y sus hijas ─── */
  class DinamicObject {
    constructor(idImagen, x, y, vx, vy, angle, size, motor) {
      this.idImagen = idImagen;
      this.size = size;
      this.motor = motor;
      this.datos = { t: performance.now(), x, y, vx, vy, ax: 0, ay: 0, angle };
      this.pendiente = null;      // recado de reaparecer()
      this.running = false;
      this.timer = 0;
      this.fueraDelMundo = false;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.datos = { ...this.datos, t: performance.now() };     // que la pausa no cuente en el primer dt
      if (this.pendiente) this.pendiente.t = performance.now();
      this.timer = setInterval(() => this.run(), MS);
      hilos.add(this);
    }
    stop() { this.running = false; clearInterval(this.timer); hilos.delete(this); }
    run() {
      if (this.pendiente) { this.datos = this.pendiente; this.pendiente = null; }
      else this.datos = this.integrar(this.datos);
      if (this.haExpirado()) this.stop();
    }
    integrar(d) {
      const ahora = performance.now();
      const dt = Math.min((ahora - d.t) / 1000, DT_MAX);
      const nuevo = this.motor.mover(d, ahora, dt, this.getEmpuje(), this.getGiro());   // las cuentas, al motor
      if (nuevo.x > ANCHO || nuevo.x < 0 || nuevo.y > ALTO || nuevo.y < 0) this.fueraDelMundo = true;
      return nuevo;
    }
    /** Deja el recado de aparecer en (x, y); lo aplica su propio "hilo" en el siguiente paso. */
    reaparecer(x, y, vx = this.datos.vx, vy = this.datos.vy) {
      this.pendiente = { t: performance.now(), x, y, vx, vy, ax: 0, ay: 0, angle: this.datos.angle };
    }
    /** Los dos se tratan como círculos. */
    chocaCon(otro) {
      const a = this.datos, b = otro.datos;
      const dx = (a.x + this.size / 2) - (b.x + otro.size / 2);
      const dy = (a.y + this.size / 2) - (b.y + otro.size / 2);
      return Math.hypot(dx, dy) < this.size / 2 + otro.size / 2;
    }
    getEmpuje() { return 0; }
    getGiro() { return 0; }
    haExpirado() { return false; }
  }

  class Nave extends DinamicObject {
    constructor(...a) { super(...a); this.giro = 0; this.empuje = 0; }
    girar(g) { this.giro = g; }
    empujar(e) { this.empuje = e; }
    getEmpuje() { return this.empuje; }
    getGiro() { return this.giro; }
  }

  class Torpedo extends DinamicObject {
    constructor(idImagen, x, y, vx, vy, angle, size, vida, motor) {
      super(idImagen, x, y, vx, vy, angle, size, motor);
      this.inicio = performance.now();
      this.vida = vida;
    }
    haExpirado() { return (this.vida !== 0 && (performance.now() - this.inicio) / 1000 >= this.vida) || this.fueraDelMundo; }
  }

  // Meteorito: empieza mirando hacia donde viaja y gira sobre sí mismo
  class Meteorito extends DinamicObject {
    constructor(idImagen, x, y, vx, vy, size, motor, giro) {
      super(idImagen, x, y, vx, vy, Math.atan2(vy, vx) * 180 / Math.PI, size, motor);
      this.giro = giro;
    }
    getGiro() { return this.giro; }
  }

  /* ─── Rejilla: el mapa en celdas de LADO px ─── */
  class Rejilla {
    constructor(anchoMundo, altoMundo) {
      this.columnas = Math.floor(anchoMundo / LADO) + 1;
      this.filas = Math.floor(altoMundo / LADO) + 1;
      this.celdas = Array.from({ length: this.filas * this.columnas }, () => []);
    }
    limpiar() { for (const c of this.celdas) c.length = 0; }
    celda(o) {
      return [Math.floor((o.datos.y + o.size / 2) / LADO), Math.floor((o.datos.x + o.size / 2) / LADO)];
    }
    anadir(o) { const [f, c] = this.celda(o); this.celdas[f * this.columnas + c].push(o); }
    /** Los de la celda de "o" y de las 8 que la rodean. */
    cercanos(o) {
      const [fila, columna] = this.celda(o);
      const cerca = [];
      for (let f = fila - 1; f <= fila + 1; f++) {
        for (let c = columna - 1; c <= columna + 1; c++) {
          if (f >= 0 && f < this.filas && c >= 0 && c < this.columnas) cerca.push(...this.celdas[f * this.columnas + c]);
        }
      }
      return cerca;
    }
  }

  /* ─── Modelo ─── */
  const hilos = new Set();      // objetos con su "hilo" en marcha
  const rejilla = new Rejilla(ANCHO, ALTO);
  let nave, meteoritos = [], torpedos = [];
  let enMarcha = false;
  let iniciado = false;         // ¿ya se ha llamado a iniciarColisiones()?
  let colisionesTimer = 0;
  let inicioProteccion = 0, inicioPausa = 0;
  let ultimoDisparo = -1e9;
  let aciertos = 0, choques = 0;

  function crearMundo() {
    hilos.forEach((o) => o.stop());
    clearInterval(colisionesTimer);
    torpedos = [];
    aciertos = choques = 0;
    iniciado = false;
    camaraColocada = false;       // partida nueva: la cámara vuelve a centrarse en la nave
    // Modelo.crearNave: en el centro del mundo
    nave = new Nave('Nave', ANCHO / 2 - C.SIZE / 2, ALTO / 2 - C.SIZE / 2, 0, 0, C.ANGULO, C.SIZE, motorNave);
    // Presenter.start(): asteroides al azar por todo el mundo
    const azar = (a, b) => a + Math.random() * (b - a);
    meteoritos = Array.from({ length: C.NUM_METEORITOS }, () => new Meteorito(
      'Meteorito ' + (1 + Math.floor(Math.random() * 9)),
      azar(0, ANCHO), azar(0, ALTO), azar(-80, 80), azar(-80, 80),
      30 + Math.floor(Math.random() * 91), motorMeteorito, azar(-180, 181)));
  }

  /** Modelo.comprobarColisiones(): una pasada del "hilo" de colisiones. */
  function comprobarColisiones() {
    // 1. Vaciar y volver a repartir los asteroides
    rejilla.limpiar();
    for (const m of meteoritos) rejilla.anadir(m);
    // 2. Cada torpedo, solo contra los de su zona
    for (const t of torpedos) {
      if (!t.running) continue;
      for (const m of rejilla.cercanos(t)) {
        if (t.chocaCon(m)) { t.stop(); reutilizar(m); aciertos++; break; }
      }
    }
    // 3. La nave
    const protegida = performance.now() - inicioProteccion < PROTECCION;
    for (const m of rejilla.cercanos(nave)) {
      if (protegida) {
        reutilizar(m);
      } else if (nave.chocaCon(m)) {
        nave.reaparecer(ANCHO / 2 - nave.size / 2, ALTO / 2 - nave.size / 2, 0, 0);
        reutilizar(m);
        inicioProteccion = performance.now();
        choques++;
        break;
      }
    }
  }

  /** Modelo.reutilizar(): manda el asteroide a otro punto del mapa, lejos de la nave. */
  function reutilizar(m) {
    let x, y;
    do {
      x = Math.random() * ANCHO;
      y = Math.random() * ALTO;
    } while (Math.hypot(x - nave.datos.x, y - nave.datos.y) < DISTANCIA_MINIMA);
    m.reaparecer(x, y);
  }

  function play() {
    const ahora = performance.now();
    if (!iniciado) {
      iniciado = true;
      inicioProteccion = ahora;       // iniciarColisiones(): la primera protección
    } else {
      // La pausa no gasta ni la protección ni la vida de los torpedos (en Java no hay pausa)
      const pausa = ahora - inicioPausa;
      inicioProteccion += pausa;
      torpedos.forEach((t) => { t.inicio += pausa; });
    }
    enMarcha = true;
    nave.start();
    meteoritos.forEach((m) => m.start());
    torpedos.forEach((t) => { if (!t.haExpirado() && !t.muerto) t.start(); });
    colisionesTimer = setInterval(comprobarColisiones, MS);
    actualizarBotones();
  }
  function pausar() {
    enMarcha = false;
    inicioPausa = performance.now();
    torpedos.forEach((t) => { if (!t.running) t.muerto = true; });
    nave.stop();
    meteoritos.forEach((m) => m.stop());
    torpedos.forEach((t) => t.stop());
    clearInterval(colisionesTimer);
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
    const t = new Torpedo('Torpedo', sx - C.SIZE_TORPEDO / 2, sy - C.SIZE_TORPEDO / 2, vx, vy, d.angle, C.SIZE_TORPEDO, C.VIDA_TORPEDO, motorTorpedo);
    t.start();                // primero start() y luego add(), como en Modelo.crearTorpedo
    torpedos.push(t);
  }

  /* ─── Teclado (View.keyPressed / keyReleased y los comandos) ─── */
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
  let W = 960, H = 540, zoom = 0.6;
  let verFisica = false;

  // Cámara (View): esquina del trozo de mundo que se ve
  let camX = 0, camY = 0;
  let camaraColocada = false;
  // Si la nave se mueve más de esto (en px) entre dos frames, no está volando: ha reaparecido
  const SALTO_NAVE = 200;
  let ultimaNaveX = 0, ultimaNaveY = 0;

  function medir() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // El recuadro es mucho menor que la pantalla del juego en Java: se aleja la cámara para ver un trozo parecido
    zoom = Math.max(0.42, Math.min(1, W / 1600));
  }

  function lista(img) { return img && img.complete && img.naturalWidth; }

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
    if (lista(img)) {
      // Se encaja la imagen en el cuadrado size × size sin deformarla
      const k = Math.min(s / img.naturalWidth, s / img.naturalHeight);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#5eead4'; ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
    }
    ctx.restore();
  }

  function flecha(x1, y1, x2, y2, color) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2 / zoom;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const p = 9 / zoom;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - p * Math.cos(ang - 0.4), y2 - p * Math.sin(ang - 0.4));
    ctx.lineTo(x2 - p * Math.cos(ang + 0.4), y2 - p * Math.sin(ang + 0.4));
    ctx.closePath(); ctx.fill();
  }

  /** Lo que solo se ve con "Ver física": alcance de cada planeta, rejilla alrededor de la nave y vectores. */
  function pintarFisica(camX, camY, vw, vh) {
    ctx.save();
    ctx.lineWidth = 1.5 / zoom;
    ctx.setLineDash([10 / zoom, 8 / zoom]);
    for (const p of planetas) {
      ctx.strokeStyle = p.color + '88';
      ctx.beginPath(); ctx.arc(p.x + p.size / 2, p.y + p.size / 2, p.alcance, 0, 6.283); ctx.stroke();
    }
    ctx.setLineDash([]);
    // Las 9 celdas donde se buscan los choques de la nave
    const [f, c] = rejilla.celda(nave);
    ctx.strokeStyle = 'rgba(94,234,212,.35)';
    ctx.fillStyle = 'rgba(94,234,212,.05)';
    ctx.fillRect((c - 1) * LADO, (f - 1) * LADO, LADO * 3, LADO * 3);
    for (let i = 0; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo((c - 1 + i) * LADO, (f - 1) * LADO); ctx.lineTo((c - 1 + i) * LADO, (f + 2) * LADO); ctx.stroke();
      ctx.beginPath(); ctx.moveTo((c - 1) * LADO, (f - 1 + i) * LADO); ctx.lineTo((c + 2) * LADO, (f - 1 + i) * LADO); ctx.stroke();
    }
    ctx.restore();
    // Vectores de la nave: velocidad, empuje + gravedad, y solo la gravedad
    const d = nave.datos;
    const cx = d.x + nave.size / 2, cy = d.y + nave.size / 2;
    flecha(cx, cy, cx + d.vx * 0.5, cy + d.vy * 0.5, '#5eead4');
    if (d.ax || d.ay) flecha(cx, cy, cx + d.ax * 0.6, cy + d.ay * 0.6, '#fbbf24');
    const gx = motorNave.gravedadX(d.x, d.y), gy = motorNave.gravedadY(d.x, d.y);
    if (gx || gy) flecha(cx, cy, cx + gx * 0.6, cy + gy * 0.6, '#c084fc');
  }

  /** Mapa pequeño de todo el mundo (solo en la web: en Java no hay). */
  function pintarMapa(camX, camY, vw, vh) {
    const m = W < 520 ? 78 : 118;
    const k = m / ANCHO;
    const ox = W - m - 10, oy = H - m - 10;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(ox, oy, m, m);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, m - 1, m - 1);
    ctx.fillStyle = 'rgba(200,205,215,.55)';
    for (const o of meteoritos) ctx.fillRect(ox + o.datos.x * k, oy + o.datos.y * k, 1, 1);
    for (const p of planetas) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(ox + (p.x + p.size / 2) * k, oy + (p.y + p.size / 2) * k, Math.max(2, p.size / 2 * k), 0, 6.283); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.strokeRect(ox + camX * k, oy + camY * k, vw * k, vh * k);
    ctx.fillStyle = '#5eead4';
    ctx.beginPath(); ctx.arc(ox + (nave.datos.x + nave.size / 2) * k, oy + (nave.datos.y + nave.size / 2) * k, 2.5, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  const hud = {
    estado: $('#g-estado'), hilos: $('#g-hilos'), vel: $('#g-vel'), grav: $('#g-grav'), ang: $('#g-ang'),
    torp: $('#g-torp'), aciertos: $('#g-aciertos'), choques: $('#g-choques'), prot: $('#g-prot'), fps: $('#g-fps')
  };
  let frames = 0, inicioSeg = performance.now(), fps = 0, ultimoHud = 0;

  function vista(t) {
    requestAnimationFrame(vista);
    // Modelo.getTorpedos(): quita los que ya han muerto
    torpedos = torpedos.filter((o) => o.running || (!enMarcha && !o.muerto && !o.haExpirado()));

    // Cámara, como en View.run(): se centra en la nave al empezar (y si salta de golpe al reaparecer);
    // después tiene una zona muerta y solo se mueve si la nave se acerca a un cuarto de pantalla del borde
    const vw = W / zoom, vh = H / zoom;
    const n = nave.datos;
    const saltoGrande = camaraColocada
      && (Math.abs(n.x - ultimaNaveX) > SALTO_NAVE || Math.abs(n.y - ultimaNaveY) > SALTO_NAVE);
    if (!camaraColocada || saltoGrande) {
      camX = n.x + nave.size / 2 - vw / 2;
      camY = n.y + nave.size / 2 - vh / 2;
      camaraColocada = true;
    }
    ultimaNaveX = n.x;
    ultimaNaveY = n.y;

    const margenX = vw / 4;
    if (n.x < camX + margenX) camX = n.x - margenX;
    if (n.x + nave.size > camX + vw - margenX) camX = n.x + nave.size - vw + margenX;
    const margenY = vh / 4;
    if (n.y < camY + margenY) camY = n.y - margenY;
    if (n.y + nave.size > camY + vh - margenY) camY = n.y + nave.size - vh + margenY;

    // Sin enseñar lo que hay fuera del mundo
    camX = Math.max(0, Math.min(camX, ANCHO - vw));
    camY = Math.max(0, Math.min(camY, ALTO - vh));

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);          // desde aquí, coordenadas del mundo

    // Fondo en baldosas: solo las que se ven
    const fondo = hojas.Fondo;
    if (lista(fondo)) {
      const fw = fondo.naturalWidth, fh = fondo.naturalHeight;
      for (let x = camX - camX % fw; x < camX + vw; x += fw) {
        for (let y = camY - camY % fh; y < camY + vh; y += fh) ctx.drawImage(fondo, x, y);
      }
    }

    // Mismo orden que View.run(): planetas, torpedos, asteroides y la nave encima.
    // Lo que queda fuera de la cámara no se manda a pintar.
    const seVe = (d, s) => d.x + s > camX && d.x < camX + vw && d.y + s > camY && d.y < camY + vh;
    for (const p of planetas) {
      if (!seVe(p, p.size)) continue;
      const img = hojas[p.idImagen];
      if (lista(img)) ctx.drawImage(img, p.x, p.y, p.size, p.size);
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x + p.size / 2, p.y + p.size / 2, p.size / 2, 0, 6.283); ctx.fill(); }
    }
    if (verFisica) pintarFisica(camX, camY, vw, vh);
    for (const o of torpedos) if (seVe(o.datos, o.size)) pintarObjeto(o, o.datos);
    for (const o of meteoritos) if (seVe(o.datos, o.size)) pintarObjeto(o, o.datos);

    // Protección: en Java no se ve; aquí un anillo que parpadea
    const resta = iniciado ? PROTECCION - ((enMarcha ? t : inicioPausa) - inicioProteccion) : 0;
    if (resta > 0) {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t / 90);
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 3 / zoom;
      ctx.beginPath(); ctx.arc(n.x + nave.size / 2, n.y + nave.size / 2, nave.size * 0.85, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    pintarObjeto(nave, n);
    ctx.restore();

    pintarMapa(camX, camY, vw, vh);

    frames++;
    if (t - inicioSeg >= 1000) { fps = frames; frames = 0; inicioSeg = t; }
    if (t - ultimoHud > 120) {
      ultimoHud = t;
      const g = Math.hypot(motorNave.gravedadX(n.x, n.y), motorNave.gravedadY(n.x, n.y));
      hud.estado.textContent = enMarcha ? 'En marcha' : 'En pausa';
      hud.hilos.textContent = hilos.size + (enMarcha ? ' + colisiones' : '');
      hud.vel.textContent = Math.round(Math.hypot(n.vx, n.vy)) + ' px/s';
      hud.grav.textContent = Math.round(g) + ' px/s²';
      hud.ang.textContent = Math.round(((n.angle % 360) + 360) % 360) + '°';
      hud.torp.textContent = torpedos.length;
      hud.aciertos.textContent = aciertos;
      hud.choques.textContent = choques;
      hud.prot.textContent = resta > 0 ? (resta / 1000).toFixed(1) + ' s' : '—';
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
  $('#g-vectores').addEventListener('change', (e) => { verFisica = e.target.checked; });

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
    const def = { THRUST: 200, GIRO: 180, VELOCIDAD_DISPARO: 300, CADENCIA_DISPARO: 0.25, VIDA_TORPEDO: 2.5, ESCALA_GRAVEDAD: 15 };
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
