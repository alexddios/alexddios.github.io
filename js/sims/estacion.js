/* ═══════════════════════════════════════════════
   Simulación de la Estación de recarga
   Port a JavaScript del proyecto, con las mismas clases y reglas:
   - Cada hilo es una función generadora. `yield dormir(ms)` es Thread.sleep() y
     `yield esperar(motivo)` es wait(): el planificador lo retoma cuando toca.
   - Entre dos yield nadie más se ejecuta: eso hace de synchronized.
   - El tiempo es virtual, así se puede pausar o acelerar sin cambiar el resultado.
   - La vista (Escena) compara cada foto con la anterior y anima los cambios, como en Java.
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$, reducedMotion } = window.Portfolio;
  const canvas = $('#est-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  /* ─── Hilos sobre un reloj virtual ─── */
  const dormir = (ms) => ({ tipo: 'sleep', ms });
  const esperar = (motivo) => ({ tipo: 'wait', motivo });
  const join = (hilo) => ({ tipo: 'join', hilo });

  class Planificador {
    constructor() { this.ahora = 0; this.dormidos = []; this.enWait = []; this.listos = []; this.orden = 0; }
    start(gen) {
      const h = { gen, estado: 'listo', motivo: '', fin: false, joins: [] };
      this.listos.push(h);
      return h;
    }
    notifyAll() { this.listos.push(...this.enWait); this.enWait = []; }
    vaciarListos() { while (this.listos.length) this.seguir(this.listos.shift()); }
    seguir(h) {
      const { value, done } = h.gen.next();
      if (done) { h.fin = true; h.estado = 'fin'; this.listos.push(...h.joins); return; }
      h.estado = value.tipo; h.motivo = value.motivo || '';
      if (value.tipo === 'sleep') this.dormidos.push({ t: this.ahora + value.ms, n: this.orden++, h });
      else if (value.tipo === 'wait') this.enWait.push(h);
      else if (value.hilo.fin) this.listos.push(h);
      else value.hilo.joins.push(h);
    }
    avanzar(ms) {
      const hasta = this.ahora + ms;
      this.vaciarListos();
      for (;;) {
        this.dormidos.sort((a, b) => a.t - b.t || a.n - b.n);
        if (!this.dormidos.length || this.dormidos[0].t > hasta) break;
        const d = this.dormidos.shift();
        this.ahora = d.t;
        this.listos.push(d.h);
        this.vaciarListos();
      }
      this.ahora = hasta;
    }
  }

  /* ─── Estacion: lo que comparten los hilos ─── */
  class Estacion {
    constructor(plan, datos) {
      this.plan = plan; this.datos = datos;
      this.plazasLibres = 4; this.energia = 100; this.terminados = 0; this.cerrada = false; this.cola = [];
    }
    llegar(id, cantidad) { this.datos.llegada(id, cantidad); this.cola.push(id); }
    *ocuparPlaza(id) {
      while (this.plazasLibres === 0 || this.cola[0] !== id) yield esperar('plaza');
      this.cola.shift();
      this.plazasLibres--;
      this.datos.plazaOcupada(id);
      this.plan.notifyAll();      // si queda otra plaza libre, que pase el siguiente
    }
    *consumirUnidad(id) {
      while (this.energia === 0) yield esperar('energia');
      this.energia--;
      this.datos.consumo(id, this.energia);
      this.plan.notifyAll();      // el reabastecedor vuelve a mirar si ya toca
    }
    liberarPlaza(id) {
      this.plazasLibres++; this.terminados++;
      this.datos.finVehiculo(id);
      if (this.terminados === 20) { this.cerrada = true; this.datos.cierre(); }
      this.plan.notifyAll();
    }
    *esperarReabastecimiento() {
      while (this.energia > 30 && !this.cerrada) yield esperar('reserva');
      if (this.cerrada) return false;
      this.datos.inicioReabastecimiento();
      return true;
    }
    terminarReabastecimiento() {
      const incorporada = !this.cerrada;
      if (incorporada) this.energia += 70;
      this.datos.finReabastecimiento(incorporada, this.energia);
      this.plan.notifyAll();      // despierta a los vehículos que esperan energía
    }
  }

  function* vehiculo(id, energia, estacion) {
    estacion.llegar(id, energia);
    yield* estacion.ocuparPlaza(id);
    for (let i = 0; i < energia; i++) {
      yield* estacion.consumirUnidad(id);
      yield dormir(100);          // fuera de synchronized: las 4 plazas cargan a la vez
    }
    estacion.liberarPlaza(id);
  }
  function* reabastecedor(estacion) {
    while (yield* estacion.esperarReabastecimiento()) {
      yield dormir(3000);         // fuera de synchronized: se sigue consumiendo
      estacion.terminarReabastecimiento();
    }
  }
  function* llegadas(plan, crear, hilos) {
    for (let i = 1; i <= 20; i++) { hilos[i] = plan.start(crear(i)); yield dormir(200); }
  }
  function* vigilante(hLlegadas, hilos, encargado, estacion, datos) {
    yield join(hLlegadas);
    for (let i = 1; i <= 20; i++) yield join(hilos[i]);
    yield join(encargado);
    datos.mostrar(estacion.energia);
  }

  /* ─── EstadisticasGraficas: escribe la traza y apunta el estado ─── */
  const TIPOS = ['blanco', 'azul', 'rojo', 'gris'];
  const tipo = (id) => (id === 7 ? 'batmovil' : id === 13 ? 'moto93' : TIPOS[id % 4]);

  class Estadisticas {
    constructor(plan) {
      this.plan = plan;
      this.coches = new Map(); this.cola = []; this.fuera = []; this.plazas = [0, 0, 0, 0];
      this.energia = 100; this.suministrada = 0; this.reabastecimientos = 0;
      this.inicio = 0; this.ultimaCarga = 0;
      this.reabasteciendo = false; this.cerrada = false; this.terminada = false;
    }
    llegada(id, n) { log(`Llega ${id}: ${n}`, 'l-in'); this.coches.set(id, { id, tipo: tipo(id), pedida: n, cargada: 0 }); this.cola.push(id); }
    plazaOcupada(id) {
      log(`Ocupa plaza: ${id}`);
      this.cola = this.cola.filter((x) => x !== id);
      this.plazas[this.plazas.indexOf(0)] = id;
    }
    consumo(id, restante) {
      log(`Consume ${id}; reserva: ${restante}`, 'l-dim', true);
      this.coches.get(id).cargada++; this.energia = restante; this.suministrada++;
    }
    finVehiculo(id) { log(`Libera plaza: ${id}`, 'l-ok'); this.plazas[this.plazas.indexOf(id)] = 0; this.fuera.push(id); }
    inicioReabastecimiento() { log('Inicia reabastecimiento', 'l-out'); this.reabasteciendo = true; this.inicio = this.plan.ahora; }
    finReabastecimiento(incorporada, restante) {
      log(`Fin reabastecimiento; incorporada: ${incorporada}; reserva: ${restante}`, 'l-out');
      this.reabasteciendo = false; this.energia = restante;
      if (incorporada) { this.reabastecimientos++; this.ultimaCarga = this.plan.ahora; }
    }
    cierre() { log('Estación cerrada', 'l-warn'); this.cerrada = true; }
    mostrar(restante) {
      log(`Vehiculos atendidos: ${this.fuera.length}`); log(`Energia suministrada: ${this.suministrada}`);
      log(`Reabastecimientos: ${this.reabastecimientos}`); log(`Energia restante: ${restante}`);
      this.terminada = true;
    }
    foto() {
      const v = (id) => this.coches.get(id);
      return {
        plazas: this.plazas.map((id) => (id ? v(id) : null)), cola: this.cola.map(v), fuera: this.fuera.map(v),
        energia: this.energia, reabasteciendo: this.reabasteciendo, inicio: this.inicio, ultimaCarga: this.ultimaCarga,
        suministrada: this.suministrada, reabastecimientos: this.reabastecimientos,
        terminada: this.terminada, enMarcha: !this.terminada
      };
    }
  }
  const FOTO_VACIA = {
    plazas: [null, null, null, null], cola: [], fuera: [], energia: 100, reabasteciendo: false, inicio: 0,
    ultimaCarga: 0, suministrada: 0, reabastecimientos: 0, terminada: false, enMarcha: false
  };

  /* ─── Catalogo e imágenes ─── */
  const RUTA = '../assets/estacion/';
  const ESCALA_ATRAS = { batmovil: 2.05, moto93: 2.05 };
  const img = {};
  const archivos = ['estacion.jpg', 'aerea.jpg', 'deposito.png'];
  TIPOS.concat('batmovil', 'moto93').forEach((t) => ['atras', 'cola', 'plaza'].forEach((v) => archivos.push(`${v}_${t}.png`)));
  const cargar = Promise.all(archivos.map((a) => new Promise((ok, mal) => {
    const i = new Image();
    i.onload = ok; i.onerror = () => mal(new Error(a));
    i.src = RUTA + a;
    img[a.split('.')[0]] = i;
  })));

  /* ─── Escena: medidas sobre las figuras originales ─── */
  const ANCHO = 1000, MARCADOR = 50, ALTO_ESTACION = 447, ALTO_AEREA = 366, ALTO = MARCADOR + ALTO_ESTACION + ALTO_AEREA;
  const CARRIL_COLA = 337, CARRIL_SALIDA = 405;
  const HUECOS_COLA = [525, 390, 247, 97], PLAZA_AEREA = [695, 811, 928, 1045];
  const PLAZA_X = [217, 449, 690, 921], CABLE_X = [235, 469, 705, 941];
  const VERDE = 'rgb(72,220,110)', AMARILLO = 'rgb(255,205,50)', ROJO = 'rgb(240,72,62)', BLANCO = '#fff', GRIS = 'rgb(192,192,192)';
  const PANEL = 'rgb(25,42,56)', CARTEL = 'rgba(20,30,45,.88)';
  const COLA = 0, ENTRANDO = 1, APARCADO = 2, SALIENDO = 3;

  let actores = new Map(), efectos = [];
  let comienzo = null, fin = null, ultimaCargaVista = 0, salidas = 0;

  const sx = (x) => (x - 10) * ANCHO / 1306;
  const sy = (y) => MARCADOR + (y - 24) * ALTO_ESTACION / 584;
  const entero = (n) => Math.floor(Math.random() * n);

  function actor(v) {
    if (!actores.has(v.id)) {
      actores.set(v.id, {
        id: v.id, tipo: v.tipo, x: -90, y: CARRIL_COLA, ruta: [], vertical: false, destino: -100,
        plaza: -1, entrada: 0, fase: COLA, terminado: false, turnoSalida: 0, cargada: 0
      });
    }
    return actores.get(v.id);
  }
  // Por orden de llegada, como el TreeMap de Java (los ids entran ya ordenados)
  const todos = () => [...actores.values()];
  function efecto(texto, color, x, y, vx, vy, duracion) { efectos.push({ texto, color, x, y, vx, vy, duracion, edad: 0 }); }
  function chispas(x, y, color, cuantas) {
    for (let i = 0; i < cuantas; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + entero(160);
      efecto(null, color, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.4 + Math.random() * 0.6);
    }
  }

  function actualizar(f, ahora, s) {
    if (f.terminada && fin === null) fin = ahora;
    f.cola.forEach((v, i) => {
      const a = actor(v);
      if (a.destino !== i) { a.destino = i; a.ruta = [[i < 4 ? HUECOS_COLA[i] : -90, CARRIL_COLA]]; }
    });
    f.plazas.forEach((v, i) => {
      if (!v) return;
      const a = actor(v);
      a.plaza = i;
      if (v.cargada > a.cargada) {
        efecto('+' + (v.cargada - a.cargada), VERDE, sx(PLAZA_X[i]) + entero(70) - 35, sy(505), 0, -45, 0.5);
        a.cargada = v.cargada;
      }
    });
    f.fuera.forEach((v) => { actor(v).terminado = true; });
    if (f.ultimaCarga > 0 && f.ultimaCarga !== ultimaCargaVista) {
      ultimaCargaVista = f.ultimaCarga;
      chispas(sx(640), sy(200), AMARILLO, 60);
      efecto('+70', AMARILLO, ANCHO / 2, sy(300), 0, -40, 1.4);
    }
    circular(s);
    for (const a of todos()) {
      if (a.fase === SALIENDO) a.entrada = Math.max(0, a.entrada - 4 * s);
      else if (a.fase !== COLA && !todos().some((b) => b.plaza === a.plaza && b.fase === SALIENDO && b.entrada > 0)) a.entrada = Math.min(1, a.entrada + 5 * s);
    }
    efectos = efectos.filter((e) => { e.edad += s; e.x += e.vx * s; e.y += e.vy * s; return e.edad < e.duracion; });
  }

  /* ─── Tráfico ─── */
  function circular(s) {
    for (const a of todos()) {
      if (a.fase === COLA && a.plaza >= 0) {
        if (esSuTurno(a) && plazaLibre(a)) {
          a.fase = ENTRANDO;
          const fondo = Math.min(247, 306 - caja(a, 0, 0, true).h / 2);   // los largos aparcan algo más arriba
          a.ruta = [[PLAZA_AEREA[a.plaza], CARRIL_COLA], [PLAZA_AEREA[a.plaza], fondo]];
        } else if (a.destino !== 0) { a.destino = 0; a.ruta = [[HUECOS_COLA[0], CARRIL_COLA]]; }
      } else if (a.fase === APARCADO && a.terminado && pasoLibre(a)) salir(a);
    }
    for (const a of todos()) {
      avanzar(a, 1100 * s);
      if (a.fase === ENTRANDO && !a.ruta.length) { a.fase = APARCADO; a.vertical = true; }
    }
  }
  function salir(a) {
    a.fase = SALIENDO; a.turnoSalida = ++salidas; a.vertical = true;
    a.ruta = [[PLAZA_AEREA[a.plaza], CARRIL_SALIDA], [1450, CARRIL_SALIDA]];
    chispas(sx(PLAZA_X[a.plaza]), sy(470), VERDE, 24);
    efecto('¡CARGADO!', BLANCO, sx(PLAZA_X[a.plaza]), sy(520), 0, -30, 1);
  }
  const esSuTurno = (a) => !todos().some((b) => b.id < a.id && b.fase === COLA);
  const plazaLibre = (n) => !todos().some((b) => b !== n && b.plaza === n.plaza && (b.fase === ENTRANDO || b.fase === APARCADO));
  const chocan = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;

  function pasoLibre(a) {
    const px = PLAZA_AEREA[a.plaza], paso = { x: px - 36, y: 200, w: 72, h: CARRIL_SALIDA - 170 };
    return !todos().some((b) => b !== a && b.fase !== APARCADO && b.x > -80
      && ((b.fase === SALIENDO && b.x < px + 140) || chocan(caja(b, b.x, b.y, b.vertical), paso)));
  }
  function avanzar(a, paso) {
    while (paso > 0 && a.ruta.length) {
      const [px, py] = a.ruta[0], dx = px - a.x, dy = py - a.y, d = Math.hypot(dx, dy);
      if (d === 0) { a.ruta.shift(); continue; }
      const trozo = Math.min(6, paso, d), x = a.x + dx / d * trozo, y = a.y + dy / d * trozo;
      const vertical = Math.abs(dy) > Math.abs(dx);
      if (chocaria(a, x, y, vertical)) return;
      a.x = x; a.y = y; a.vertical = vertical;
      paso -= trozo;
      if (trozo === d) a.ruta.shift();
    }
    if (!a.ruta.length && a.fase === COLA) a.vertical = false;
  }
  // Preferencia: primero quien sale; en la cola, quien llegó antes
  function chocaria(a, x, y, vertical) {
    const mia = caja(a, x, y, vertical);
    return todos().some((b) => {
      if (b === a || b.fase === APARCADO || (b.x <= -80 && b.id > a.id)) return false;
      const preferencia = a.fase === SALIENDO ? b.fase === SALIENDO && b.turnoSalida < a.turnoSalida : b.fase === SALIENDO || b.id < a.id;
      const seAcerca = Math.hypot(b.x - x, b.y - y) < Math.hypot(b.x - a.x, b.y - a.y);
      if (!preferencia || !seAcerca || b.x >= 1420) return false;
      let suya = caja(b, b.x, b.y, b.vertical);
      if (b.fase === SALIENDO && b.vertical && a.fase !== SALIENDO) suya = union(suya, caja(b, b.x, CARRIL_SALIDA, false));
      return chocan(mia, suya);
    });
  }
  function union(p, q) {
    const x = Math.min(p.x, q.x), y = Math.min(p.y, q.y);
    return { x, y, w: Math.max(p.x + p.w, q.x + q.w) - x, h: Math.max(p.y + p.h, q.y + q.h) - y };
  }
  function caja(a, x, y, vertical) {
    const i = img[(vertical ? 'plaza_' : 'cola_') + a.tipo];
    return { x: x - i.width / 2 + 2, y: y - i.height / 2 + 2, w: i.width - 4, h: i.height - 4 };
  }

  /* ─── Pintar ─── */
  function texto(t, x, y, tam, color, alinear = 'left') {
    ctx.font = `700 ${tam}px "Noto Sans", Inter, "DejaVu Sans", system-ui, sans-serif`;
    ctx.textAlign = alinear; ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function redondo(x, y, w, h, r, color, borde, grosor) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (color) { ctx.fillStyle = color; ctx.fill(); }
    if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = grosor; ctx.stroke(); }
  }
  function trazo(puntos, color, grosor, guion, fase) {
    ctx.save();
    ctx.lineWidth = grosor; ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
    if (guion) { ctx.setLineDash(guion); ctx.lineDashOffset = fase; }
    ctx.beginPath(); puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
  }
  const parpadeo = (ahora, ms) => reducedMotion || Math.floor(ahora / ms) % 2 === 0;

  function estacion(f, ahora) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, MARCADOR, ANCHO, ALTO_ESTACION); ctx.clip();
    ctx.translate(0, MARCADOR); ctx.scale(ANCHO / 1306, ALTO_ESTACION / 584); ctx.translate(-10, -24);
    ctx.drawImage(img.estacion, 10, 24);
    reserva(f, ahora);
    f.plazas.forEach((v, i) => { if (!v) cable(i, 'rgba(45,60,62,.75)', false, ahora); });
    f.plazas.forEach((v, i) => { if (v) cable(i, f.energia === 0 ? ROJO : VERDE, f.energia !== 0, ahora); });
    if (f.reabasteciendo) {
      const i = img.deposito, alto = Math.trunc(i.height * 1.65 * Math.min(1, (ahora - f.inicio) / 350));
      ctx.drawImage(i, 1036, 552 - alto, i.width * 1.5, alto);
      const fase = 32 - ahora / 10 % 32;
      trazo([[1099, 380], [1099, 215]], 'rgb(80,190,255)', 12, [10, 22], fase);
      trazo([[1099, 215], [940, 215]], 'rgb(80,190,255)', 12, [10, 22], fase);
    }
    todos().forEach((a) => { if (a.plaza >= 0 && a.entrada > 0) cocheDetras(a); });
    f.plazas.forEach((v, i) => { if (v) etiqueta(f, v, i); });
    ctx.restore();
  }
  function reserva(f, ahora) {
    redondo(349, 140, 584, 129, 11, PANEL);
    const nivel = f.energia > 30 ? VERDE : f.energia > 0 ? AMARILLO : ROJO;
    const pila = f.energia === 0 && !reducedMotion && parpadeo(ahora, 250) ? PANEL : nivel;
    redondo(372, 172, 112, 82, 7, null, pila, 9);
    ctx.fillStyle = pila; ctx.fillRect(406, 156, 44, 12);
    const barras = Math.min(4, Math.floor((f.energia + 24) / 25));
    for (let i = 0; i < barras; i++) ctx.fillRect(385 + i * 23, 185, 17, 56);
    if (f.reabasteciendo) {
      const t = Math.min(3000, ahora - f.inicio);
      texto(`Reabasteciendo... ${((3000 - t) / 1000).toFixed(1).replace('.', ',')} s`, 515, 178, 29, BLANCO);
      redondo(515, 190, 395, 20, 10, 'rgba(255,255,255,.2)');
      if (t > 0) redondo(515, 190, 395 * t / 3000, 20, 10, 'rgb(70,165,255)');
    } else if (f.ultimaCarga > 0 && ahora - f.ultimaCarga < 1500) texto('+70 unidades', 540, 195, 40, VERDE);
    else {
      texto('Reserva de energía', 520, 180, 30, BLANCO);
      texto(f.energia <= 30 ? '(reserva ≤ 30)' : '(compartida)', 525, 207, 24, GRIS);
    }
    texto(String(f.energia), 535, 253, 50, nivel);
    texto('/ 100  unidades', 645, 251, 32, BLANCO);
  }
  function cable(i, color, fluye, ahora) {
    const s = i < 2 ? 589 : 604, camino = [[s, 284], [s, 313], [CABLE_X[i], 313], [CABLE_X[i], 352]];
    trazo(camino, color, 9);
    if (fluye) trazo(camino, BLANCO, 6, [2, 34], 36 - ahora / 8 % 36);
  }
  function cocheDetras(a) {
    const i = img['atras_' + a.tipo], falta = 1 - a.entrada * a.entrada * (3 - 2 * a.entrada);
    const escala = (ESCALA_ATRAS[a.tipo] || 1) * (1 + 0.3 * falta), w = i.width * escala, h = i.height * escala;
    const x = PLAZA_X[a.plaza] - w / 2, suelo = 552 + 75 * falta;
    ctx.save(); ctx.globalAlpha = Math.min(1, a.entrada * 1.6);
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, suelo - 5, (w - 10) / 2, 11, 0, 0, 6.284); ctx.fill();
    ctx.drawImage(i, x, suelo - h, w, h);
    ctx.restore();
  }
  function etiqueta(f, v, i) {
    const x = PLAZA_X[i] - 86, sin = f.energia === 0;
    redondo(x, 402, 172, 38, 8, CARTEL);
    texto(sin ? 'Sin energía' : 'Vehículo ' + v.id, x + 10, 420, 17, sin ? ROJO : BLANCO);
    texto(`${v.cargada}/${v.pedida}`, x + 162, 420, 17, BLANCO, 'right');
    for (let u = 0; u < v.pedida; u++) {
      ctx.fillStyle = u < v.cargada ? VERDE : 'rgba(255,255,255,.22)';
      ctx.fillRect(x + 10 + Math.floor(u * 152 / v.pedida), 426, Math.max(2, Math.floor(152 / v.pedida) - 2), 9);
    }
  }
  function aerea(f) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, MARCADOR + ALTO_ESTACION, ANCHO, ALTO_AEREA); ctx.clip();
    ctx.translate(0, MARCADOR + ALTO_ESTACION); ctx.scale(ANCHO / 1340, ALTO_AEREA / 490); ctx.translate(-10, -25);
    ctx.drawImage(img.aerea, 10, 25);
    for (const a of todos()) {
      if (a.x <= -80 || a.x >= 1420) continue;
      const i = img[(a.vertical ? 'plaza_' : 'cola_') + a.tipo], y = a.y - i.height / 2;
      ctx.drawImage(i, a.x - i.width / 2, y);
      const chapa = a.vertical ? y + i.height - 14 : y - 22;   // encima de lado, debajo en la plaza
      ctx.fillStyle = CARTEL; ctx.beginPath(); ctx.arc(a.x, chapa + 13, 13, 0, 6.284); ctx.fill();
      texto(String(a.id), a.x, chapa + 19, 16, BLANCO, 'center');
    }
    const sinSitio = f.cola.length - 4;
    if (sinSitio > 0) { redondo(20, 374, 70, 34, 8, CARTEL); texto('+' + sinSitio, 55, 398, 22, AMARILLO, 'center'); }
    ctx.restore();
  }
  function marcador(f, ahora) {
    ctx.fillStyle = 'rgb(14,22,34)'; ctx.fillRect(0, 0, ANCHO, MARCADOR);
    const t = comienzo === null ? 0 : (fin !== null ? fin : ahora) - comienzo;
    const casilla = (titulo, valor, x, color) => { texto(titulo, x, 18, 11, 'rgb(150,165,185)'); texto(valor, x, 41, 22, color); };
    casilla('ATENDIDOS', f.fuera.length + ' / 20', 20, VERDE);
    casilla('EN COLA', String(f.cola.length), 220, BLANCO);
    casilla('SUMINISTRADO', String(f.suministrada), 390, AMARILLO);
    casilla('RECARGAS', String(f.reabastecimientos), 610, 'rgb(110,190,255)');
    casilla('TIEMPO', tiempo(t), 820, BLANCO);
    for (const e of efectos) {
      ctx.globalAlpha = Math.max(0, Math.min(1, 2 * (1 - e.edad / e.duracion)));
      if (e.texto === null) { ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(e.x, e.y, 3.5, 0, 6.284); ctx.fill(); }
      else {
        const tam = e.texto === '+70' ? 72 : e.texto.startsWith('¡') ? 24 : 20;
        texto(e.texto, e.x + 2, e.y + 2, tam, '#000', 'center'); texto(e.texto, e.x, e.y, tam, e.color, 'center');
      }
    }
    ctx.globalAlpha = 1;
    if (f.energia === 0 && f.enMarcha) {
      const alfa = reducedMotion ? 90 : 90 + 80 * Math.sin(ahora / 120);
      ctx.strokeStyle = `rgba(240,60,50,${alfa / 255})`; ctx.lineWidth = 10;
      ctx.strokeRect(5, MARCADOR + 5, ANCHO - 10, ALTO - MARCADOR - 10);
    }
  }
  const tiempo = (t) => `${String(Math.floor(t / 60000)).padStart(2, '0')}:${(t % 60000 / 1000).toFixed(1).padStart(4, '0').replace('.', ',')}`;

  function pantallas(f, ahora) {
    const inicio = !f.enMarcha && !f.terminada;
    const final = f.terminada && ahora - fin > 800 && (todos().every((a) => a.x >= 1420) || ahora - fin > 5000);
    if (!inicio && !final) return;
    ctx.fillStyle = 'rgba(8,14,26,.65)'; ctx.fillRect(0, MARCADOR, ANCHO, ALTO - MARCADOR);
    redondo(200, 250, 600, 280, 20, CARTEL, VERDE, 4);
    const centro = (t, y, tam, color) => texto(t, 500, y, tam, color, 'center');
    if (inicio) {
      centro('ESTACIÓN DE RECARGA', 325, 40, BLANCO);
      centro('20 vehículos · 4 plazas · 100 de energía', 370, 20, GRIS);
      centro('Haz que todos salgan cargados', 400, 20, GRIS);
    } else {
      centro('¡ESTACIÓN CERRADA!', 320, 42, AMARILLO);
      centro(`Vehículos atendidos: ${f.fuera.length}`, 362, 22, BLANCO);
      centro(`Energía suministrada: ${f.suministrada}`, 392, 22, BLANCO);
      centro(`Reabastecimientos: ${f.reabastecimientos}   ·   Restante: ${f.energia}`, 422, 22, BLANCO);
    }
    if (parpadeo(performance.now(), 500)) centro(inicio ? 'PULSA AQUÍ PARA EMPEZAR' : 'PULSA AQUÍ PARA REPETIR', 485, 26, VERDE);
  }

  /* ─── Modelo: arranca los hilos igual que Model.iniciar() ─── */
  let plan = new Planificador(), datos = null, hilos = [], encargado = null;
  let pausado = false, velocidad = 1;
  const enMarcha = () => datos !== null && !datos.terminada;

  function iniciar() {
    if (enMarcha()) return;
    plan = new Planificador(); datos = new Estadisticas(plan); hilos = [];
    actores = new Map(); efectos = []; comienzo = 0; fin = null; ultimaCargaVista = 0; salidas = 0;
    consola.textContent = '';
    const estacionCompartida = new Estacion(plan, datos);
    encargado = plan.start(reabastecedor(estacionCompartida));
    const hLlegadas = plan.start(llegadas(plan, (id) => vehiculo(id, 10 + entero(11), estacionCompartida), hilos));
    plan.start(vigilante(hLlegadas, hilos, encargado, estacionCompartida, datos));
    pausado = false;
    botones();
  }

  /* ─── Consola y panel ─── */
  const consola = $('#est-log'), verConsumo = $('#est-consumo');
  function log(t, clase, consumo) {
    if (consumo && !verConsumo.checked) return;
    const abajo = consola.scrollHeight - consola.scrollTop - consola.clientHeight < 30;
    const p = document.createElement('p');
    if (clase) p.className = clase;
    p.textContent = t;
    consola.append(p);
    if (consola.children.length > 400) consola.firstChild.remove();
    if (abajo) consola.scrollTop = consola.scrollHeight;
  }

  const rejilla = $('#est-hilos');
  rejilla.innerHTML = Array.from({ length: 20 }, (_, i) => `<span data-e="nuevo">${i + 1}</span>`).join('');
  const chips = $$('span', rejilla);
  const NOMBRES = { nuevo: 'sin arrancar', plaza: 'wait(): espera plaza', carga: 'cargando', energia: 'wait(): espera energía', fin: 'terminado' };
  const reab = $('#est-reab'), suma = $('#est-suma'), btn = $('#est-iniciar'), btnPausa = $('#est-pausa');
  function panel(f) {
    chips.forEach((c, i) => {
      const h = hilos[i + 1];
      const e = !h ? 'nuevo' : h.fin ? 'fin' : h.estado === 'wait' ? h.motivo : 'carga';
      if (c.dataset.e !== e) { c.dataset.e = e; c.title = `Vehículo ${i + 1}: ${NOMBRES[e]}`; }
    });
    const r = !encargado ? 'sin arrancar' : encargado.fin ? 'terminado' : encargado.estado === 'wait' ? 'wait()' : 'reponiendo (sleep)';
    if (reab.textContent !== r) reab.textContent = r;
    const cuenta = `100 + 70×${f.reabastecimientos} − ${f.suministrada} = ${f.energia}`;
    if (suma.textContent !== cuenta) suma.textContent = cuenta;
  }
  function botones() {
    btn.disabled = enMarcha();
    btnPausa.disabled = !enMarcha();
    btnPausa.innerHTML = pausado ? '<i class="ti ti-player-play"></i> Seguir' : '<i class="ti ti-player-pause"></i> Pausar';
  }
  btn.addEventListener('click', iniciar);
  btnPausa.addEventListener('click', () => { pausado = !pausado; botones(); });
  canvas.addEventListener('click', iniciar);
  canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    iniciar();
  });
  $$('#est-velocidad button').forEach((b) => b.addEventListener('click', () => {
    velocidad = +b.dataset.v;
    $$('#est-velocidad button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));

  /* ─── Vista: tamaño y repintado ─── */
  let escala = 1, visible = true, anterior = 0, estabaEnMarcha = false;
  function medir() {
    const w = Math.round(canvas.getBoundingClientRect().width * Math.min(window.devicePixelRatio || 1, 2));
    if (!w || w === canvas.width) return;
    canvas.width = w; canvas.height = Math.round(w * ALTO / ANCHO); escala = w / ANCHO;
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  const PASO = 16;
  let resto = 0;
  function vista(t) {
    requestAnimationFrame(vista);
    const ms = Math.min(100, t - anterior); anterior = t;
    if (!pausado) {
      resto += ms * velocidad;
      // Un paso por cada repintado de Java (16 ms); más rápido = más pasos por fotograma
      while (resto >= PASO) {
        resto -= PASO;
        plan.avanzar(PASO);
        actualizar(datos ? datos.foto() : FOTO_VACIA, plan.ahora, PASO / 1000);
      }
    }
    if (estabaEnMarcha !== enMarcha()) { estabaEnMarcha = enMarcha(); botones(); }
    const f = datos ? datos.foto() : FOTO_VACIA;
    panel(f);
    if (!visible) return;
    medir();
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    estacion(f, plan.ahora);
    aerea(f);
    marcador(f, plan.ahora);
    pantallas(f, plan.ahora);
  }
  botones();
  cargar.then(() => requestAnimationFrame((t) => { anterior = t; vista(t); }))
    .catch((e) => { log('No se ha podido cargar la imagen ' + e.message, 'l-warn'); });
})();
