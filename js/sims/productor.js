/* ═══════════════════════════════════════════════
   Simulación del Productor-Consumidor
   Cada Producer / Consumer es una función async que hace de hilo:
   - sleep(ms)      → una promesa con temporizador que interrupt() puede romper
   - wait()         → una cola de espera del recurso; notifyAll() la vacía
   - synchronized   → en JS no hay dos hilos a la vez: lo que va sin await es atómico
   - sin sincronizar → se mete un "cambio de contexto" entre leer y escribir el stock,
                       así otro hilo se cuela y se pierden operaciones de verdad
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$, esc } = window.Portfolio;
  const raiz = $('#pc-sim');
  if (!raiz) return;

  /* ─── Utilidades de "hilos" ─── */
  class Interrupcion extends Error {}
  const azar = (min, max) => min + Math.floor(Math.random() * (max - min + 1));   // nextInt(min, max + 1)

  // Thread.sleep(ms): se puede interrumpir
  function sleep(ms, hilo) {
    return new Promise((ok, mal) => {
      if (hilo.interrumpido) return mal(new Interrupcion());
      const t = setTimeout(() => { hilo.despertar = null; ok(); }, ms);
      hilo.despertar = () => { clearTimeout(t); mal(new Interrupcion()); };
    });
  }
  // El hueco donde otro hilo puede colarse cuando no hay cerrojo
  const cambioDeContexto = (hilo) => sleep(Math.random() < 0.5 ? 0 : azar(1, 3), hilo);

  /* ─── Estrategias de sincronización (patrón Strategy, model/recurso/) ─── */
  // Usan el cerrojo del recurso (r.wait, r.notifyAll), no uno propio.
  const EsperaWait = {
    // synchronized (r) + while (...) r.wait() + r.notifyAll()
    async producir(r, h) {
      while (!r.hayHueco()) await r.wait(h);
      r.anadir();
      r.notifyAll();
    },
    async consumir(r, h) {
      while (!r.hayStock()) await r.wait(h);
      r.quitar();
      r.notifyAll();
    },
  };
  const EsperaSleep = {
    // Comprobar y modificar juntos (bloque synchronized); dormir fuera del bloque
    async producir(r, h) {
      for (;;) {
        if (r.hayHueco()) { r.anadir(); return; }
        await sleep(50, h);
      }
    },
    async consumir(r, h) {
      for (;;) {
        if (r.hayStock()) { r.quitar(); return; }
        await sleep(50, h);
      }
    },
  };
  const SinSync = {
    // Sin cerrojo: leer, calcular y escribir por separado
    async producir(r, h) {
      while (!r.hayHueco()) await sleep(50, h);
      await cambioDeContexto(h);
      let leido = r.leerStock();   // 1. leer
      await cambioDeContexto(h);
      leido = leido + 1;           // 2. calcular
      r.escribirStock(leido);      // 3. escribir
      r.contarProduccion();        // el contador sí va protegido
    },
    async consumir(r, h) {
      while (!r.hayStock()) await sleep(50, h);
      await cambioDeContexto(h);
      let leido = r.leerStock();
      await cambioDeContexto(h);
      leido = leido - 1;
      r.escribirStock(leido);
      r.contarConsumicion();
    },
  };
  // Model.crearEstrategia(): una sola instancia para todos los recursos
  function crearEstrategia(cfg) {
    if (!cfg.sincronizado) return SinSync;
    if (cfg.modoEspera === 'SLEEP') return EsperaSleep;
    return EsperaWait;
  }

  /* ─── Resource (model/recurso/) ─── */
  class Resource {
    constructor(nombre, cfg, estrategia) {
      this.nombre = nombre;
      this.minimo = cfg.stockMin; this.maximo = cfg.stockMax;
      this.controlStock = cfg.controlStock;
      this.estrategia = estrategia;        // cómo se produce y se consume
      this.stock = cfg.stockMin;           // empieza en el mínimo
      this.producidos = 0; this.consumidos = 0;
      this.cola = [];                      // hilos bloqueados en wait()
      this.historia = [];
      this.descuadreAvisado = false;
    }
    // wait(): se bloquea hasta notifyAll() (o hasta que lo interrumpen)
    wait(hilo) {
      return new Promise((ok, mal) => {
        if (hilo.interrumpido) return mal(new Interrupcion());
        const entrada = { ok, hilo };
        this.cola.push(entrada);
        hilo.despertar = () => { this.cola = this.cola.filter((e) => e !== entrada); mal(new Interrupcion()); };
      });
    }
    notifyAll() {
      const cola = this.cola; this.cola = [];
      cola.forEach((e) => { e.hilo.despertar = null; e.ok(); });
    }

    // El recurso no sabe qué modo le ha tocado: lo delega en la estrategia
    async producir(h) { await this.estrategia.producir(this, h); this.comprobarDescuadre(); }
    async consumir(h) { await this.estrategia.consumir(this, h); this.comprobarDescuadre(); }
    // El primer descuadre de cada recurso se apunta en la bitácora
    comprobarDescuadre() {
      if (this.hayDescuadre() && !this.descuadreAvisado) {
        this.descuadreAvisado = true;
        bitacora.registrar('ERROR', `Descuadre en ${this.nombre}`);
      }
    }

    // Para las estrategias
    hayHueco() { return !this.controlStock || this.stock < this.maximo; }
    hayStock() { return !this.controlStock || this.stock > this.minimo; }
    anadir() { this.stock++; this.producidos++; }
    quitar() { this.stock--; this.consumidos++; }
    leerStock() { return this.stock; }
    escribirStock(v) { this.stock = v; }
    contarProduccion() { this.producidos++; }
    contarConsumicion() { this.consumidos++; }

    getStockEsperado() { return this.minimo + this.producidos - this.consumidos; }
    hayDescuadre() { return this.stock !== this.getStockEsperado(); }
    fueraDeLimites() { return this.stock < this.minimo || this.stock > this.maximo; }
  }

  /* ─── Trabajador, Producer y Consumer (patrón Template Method, model/hilos/) ─── */
  class Trabajador {
    constructor(nombre, recursos, objetivo, tMin, tMax) {
      this.nombre = nombre; this.recursos = recursos;
      this.objetivo = objetivo; this.tMin = tMin; this.tMax = tMax;
      this.contador = 0; this.pausado = false; this.estadoHilo = 'TRABAJANDO';
      this.interrumpido = false; this.despertar = null;
    }
    start() { this.promesa = this.run(); return this; }
    interrupt() { this.interrumpido = true; if (this.despertar) this.despertar(); }
    // El método plantilla: los pasos de cada vuelta, iguales para todos
    async run() {
      try {
        while (this.contador < this.objetivo) {
          while (this.pausado) { this.estadoHilo = 'PAUSA'; await sleep(50, this); }
          this.estadoHilo = 'TRABAJANDO';
          await sleep(azar(this.tMin, this.tMax), this);
          this.estadoHilo = 'ESPERANDO';
          const elegido = this.recursos[Math.floor(Math.random() * this.recursos.length)];
          await this.actuar(elegido, this);      // el paso que cambia
          this.contador++;
        }
        this.estadoHilo = 'ACABADO';
        bitacora.registrar('OK', `${this.nombre} ha acabado`);
      } catch (e) {
        if (!(e instanceof Interrupcion)) console.error(e);
        this.estadoHilo = 'ACABADO';
      }
    }
  }
  class Producer extends Trabajador {
    get tipo() { return 'P'; }
    actuar(r, h) { return r.producir(h); }
  }
  class Consumer extends Trabajador {
    get tipo() { return 'C'; }
    actuar(r, h) { return r.consumir(h); }
  }

  /* ─── Bitácora y cronómetro (model/Bitacora.java, Reloj) ─── */
  const reloj = {
    acumuladoMs: 0, inicioTramo: 0,
    getTiempoMs() {
      return estado.tipo === 'EN_MARCHA' ? this.acumuladoMs + (Date.now() - this.inicioTramo) : this.acumuladoMs;
    },
    abrirTramo() { this.inicioTramo = Date.now(); },
    cerrarTramo() { if (estado.tipo === 'EN_MARCHA') this.acumuladoMs += Date.now() - this.inicioTramo; },
  };
  const bitacora = {
    sucesos: [],
    registrar(tipo, texto) { this.sucesos.push({ tiempoMs: reloj.getTiempoMs(), tipo, texto }); },
    limpiar() { this.sucesos = []; },
  };

  /* ─── Estados de la simulación (patrón State, model/estados/) ─── */
  // Cada orden la decide el estado actual; las que no tocan no hacen nada.
  const Reposo = (tipo) => ({          // PARADO, DETENIDO o FINALIZADO: solo se puede iniciar
    tipo,
    iniciar(cfg) { arrancar(cfg); },
    pausar() {},
    detener() {},
  });
  const EnMarcha = () => ({
    tipo: 'EN_MARCHA',
    iniciar() {},
    pausar() { congelar(); },
    detener() { return parar(); },
  });
  const EnPausa = () => ({
    tipo: 'EN_PAUSA',
    iniciar() { continuar(); },        // iniciar en pausa = reanudar
    pausar() {},
    detener() { return parar(); },
  });

  /* ─── Model ─── */
  let estado = Reposo('PARADO');
  let recursos = [], productores = [], consumidores = [];
  let simulacion = 0;

  function arrancar(cfg) {
    bitacora.limpiar();
    reloj.acumuladoMs = 0; reloj.abrirTramo();
    bitacora.registrar('INFO', 'Simulación iniciada');
    estado = EnMarcha();
    recursos = []; productores = []; consumidores = [];
    const estrategia = crearEstrategia(cfg);
    for (let i = 0; i < cfg.numRecursos; i++) recursos.push(new Resource(`R${i + 1}`, cfg, estrategia));
    for (let i = 0; i < cfg.numProductores; i++) {
      const objetivo = cfg.producirIlimitado ? Infinity : azar(cfg.producirMin, cfg.producirMax);
      const mios = cfg.productoresFijos ? [recursos[i % cfg.numRecursos]] : recursos;
      productores.push(new Producer(`Productor-${i + 1}`, mios, objetivo, cfg.tiempoProducirMin, cfg.tiempoProducirMax).start());
    }
    for (let i = 0; i < cfg.numConsumidores; i++) {
      const objetivo = cfg.consumirIlimitado ? Infinity : azar(cfg.consumirMin, cfg.consumirMax);
      const mios = cfg.consumidoresFijos ? [recursos[i % cfg.numRecursos]] : recursos;
      consumidores.push(new Consumer(`Consumidor-${i + 1}`, mios, objetivo, cfg.tiempoConsumirMin, cfg.tiempoConsumirMax).start());
    }
    // Watcher: join() de todos y, si nadie lo ha detenido, FINALIZADO
    const miSimulacion = ++simulacion;
    Promise.all(hilos().map((h) => h.promesa)).then(() => {
      // (el id evita que el vigilante de una simulación vieja toque la nueva)
      if (miSimulacion === simulacion && estado.tipo !== 'DETENIDO') {
        reloj.cerrarTramo();
        estado = Reposo('FINALIZADO');
        bitacora.registrar('OK', 'Simulación finalizada');
      }
    });
    log(`iniciar · ${cfg.numProductores} productores, ${cfg.numConsumidores} consumidores, ${cfg.numRecursos} recursos · ${cfg.sincronizado ? (cfg.modoEspera === 'SLEEP' ? 'sleep' : 'wait/notifyAll') : 'SIN sincronizar'}`, 'l-in');
    setAjustesEditables(false);
    cfgActual = cfg;
    construirDetalle();
  }
  const hilos = () => productores.concat(consumidores);
  function congelar() {
    reloj.cerrarTramo();
    estado = EnPausa();
    bitacora.registrar('INFO', 'Pausa');
    hilos().forEach((h) => { h.pausado = true; });
    log('pausar: cada hilo ve el "cartel" al empezar su siguiente vuelta', 'l-dim');
  }
  function continuar() {
    reloj.abrirTramo();
    estado = EnMarcha();
    bitacora.registrar('INFO', 'Reanudada');
    hilos().forEach((h) => { h.pausado = false; });
    log('reanudar', 'l-ok');
  }
  async function parar() {
    reloj.cerrarTramo();
    estado = Reposo('DETENIDO');                          // antes de interrumpir: el Watcher lo respeta
    bitacora.registrar('AVISO', 'Simulación detenida');
    log('detener: interrupt() a todos y después join()', 'l-dim');
    hilos().forEach((h) => h.interrupt());                // primero se avisa a todos…
    await Promise.all(hilos().map((h) => h.promesa));     // …y después join() de cada uno
    log('todos los hilos han terminado · DETENIDO', 'l-ok');
  }

  /* ─── ControlPanel → Config ─── */
  const v = (id) => $('#' + id);
  const num = (id) => parseInt(v(id).value, 10) || 0;
  function getConfig() {
    return {
      numProductores: num('c-prod'), numConsumidores: num('c-cons'), numRecursos: Math.max(1, num('c-rec')),
      productoresFijos: v('c-prod-fijo').getAttribute('aria-pressed') === 'true',
      consumidoresFijos: v('c-cons-fijo').getAttribute('aria-pressed') === 'true',
      tiempoProducirMin: num('c-tpmin'), tiempoProducirMax: num('c-tpmax'),
      tiempoConsumirMin: num('c-tcmin'), tiempoConsumirMax: num('c-tcmax'),
      producirIlimitado: v('c-pilim').checked, producirMin: num('c-pmin'), producirMax: num('c-pmax'),
      consumirIlimitado: v('c-cilim').checked, consumirMin: num('c-cmin'), consumirMax: num('c-cmax'),
      controlStock: v('c-control').checked, modoEspera: v('c-modo').value,
      stockMin: num('c-smin'), stockMax: num('c-smax'),
      sincronizado: v('c-sync').checked
    };
  }
  // Presenter.validar(): los mismos mensajes que el original
  function validar(c) {
    if (c.tiempoProducirMin > c.tiempoProducirMax) return 'El tiempo mínimo de producir no puede ser mayor que el máximo';
    if (c.tiempoConsumirMin > c.tiempoConsumirMax) return 'El tiempo mínimo de consumir no puede ser mayor que el máximo';
    if (!c.producirIlimitado && c.producirMin > c.producirMax) return 'El mínimo de producir no puede ser mayor que el máximo';
    if (!c.consumirIlimitado && c.consumirMin > c.consumirMax) return 'El mínimo de consumir no puede ser mayor que el máximo';
    if (c.controlStock && c.stockMin >= c.stockMax) return 'El stock mínimo no puede ser mayor o igual que el máximo';
    return null;
  }

  // ControlPanel.actualizarCampos(): desactiva lo que no aplica
  const ajustes = $$('#pc-ajustes input, #pc-ajustes select, #pc-ajustes .seg button');
  let editables = true;
  function actualizarCampos() {
    ajustes.forEach((el) => { el.disabled = !editables; });
    if (!editables) return;
    ['c-pmin', 'c-pmax'].forEach((id) => { v(id).disabled = v('c-pilim').checked; });
    ['c-cmin', 'c-cmax'].forEach((id) => { v(id).disabled = v('c-cilim').checked; });
    ['c-smin', 'c-smax', 'c-modo'].forEach((id) => { v(id).disabled = !v('c-control').checked; });
    v('c-modo').disabled = v('c-modo').disabled || !v('c-sync').checked;
  }
  function setAjustesEditables(e) { editables = e; actualizarCampos(); }
  ['c-pilim', 'c-cilim', 'c-control', 'c-sync'].forEach((id) => v(id).addEventListener('change', actualizarCampos));

  // Fijo / variable
  $$('.seg[data-grupo]').forEach((seg) => {
    $$('button', seg).forEach((b) => b.addEventListener('click', () => {
      $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

  /* ─── Presenter: botones ─── */
  const error = $('#pc-error');
  function mostrarError(m) { error.textContent = m; error.hidden = false; log(m, 'l-warn'); }
  $('#pc-iniciar').addEventListener('click', () => {
    error.hidden = true;
    const cfg = getConfig();
    const e = validar(cfg);
    if (e) return mostrarError(e);
    estado.iniciar(cfg);                       // según el estado: inicia, reanuda o nada
  });
  $('#pc-pausar').addEventListener('click', () => { estado.pausar(); });
  $('#pc-detener').addEventListener('click', async () => {
    const fin = estado.detener();
    if (fin) { await fin; setAjustesEditables(true); }
  });

  /* ─── Escenarios: las pruebas de la documentación ─── */
  const BASE = { 'c-prod': 2, 'c-cons': 2, 'c-rec': 1, 'c-tpmin': 100, 'c-tpmax': 300, 'c-tcmin': 100, 'c-tcmax': 300, 'c-pmin': 10, 'c-pmax': 20, 'c-cmin': 10, 'c-cmax': 20, 'c-smin': 0, 'c-smax': 10, 'c-pilim': true, 'c-cilim': true, 'c-control': true, 'c-sync': true, 'c-modo': 'WAIT_NOTIFY', fijoP: true, fijoC: true };
  const ESCENARIOS = {
    normal: {},
    'sin-consumidores': { 'c-cons': 0 },
    'sin-productores': { 'c-prod': 0 },
    'sin-control': { 'c-prod': 1, 'c-cons': 3, 'c-control': false },
    carrera: { 'c-prod': 5, 'c-cons': 5, 'c-tpmin': 0, 'c-tpmax': 0, 'c-tcmin': 0, 'c-tcmax': 0, 'c-sync': false },
    finalizado: { 'c-prod': 2, 'c-cons': 2, 'c-rec': 2, 'c-pilim': false, 'c-cilim': false, 'c-pmin': 10, 'c-pmax': 10, 'c-cmin': 10, 'c-cmax': 10, 'c-tpmin': 50, 'c-tpmax': 150, 'c-tcmin': 50, 'c-tcmax': 150 },
    fijos: { 'c-prod': 3, 'c-cons': 0, 'c-rec': 3, 'c-control': false },
    sleep: { 'c-prod': 3, 'c-cons': 3, 'c-rec': 2, 'c-modo': 'SLEEP', fijoP: false, fijoC: false },
    error: { 'c-smin': 10, 'c-smax': 5 }
  };
  $('#pc-escenario').addEventListener('change', (e) => {
    if (!editables) return;
    const valores = { ...BASE, ...ESCENARIOS[e.target.value] };
    for (const id in valores) {
      if (id === 'fijoP' || id === 'fijoC') continue;
      const el = v(id);
      if (el.type === 'checkbox') el.checked = valores[id]; else el.value = valores[id];
    }
    v('c-prod-fijo').setAttribute('aria-pressed', String(valores.fijoP));
    v('c-prod-var').setAttribute('aria-pressed', String(!valores.fijoP));
    v('c-cons-fijo').setAttribute('aria-pressed', String(valores.fijoC));
    v('c-cons-var').setAttribute('aria-pressed', String(!valores.fijoC));
    actualizarCampos();
    $('#pc-escenario-nota').textContent = e.target.selectedOptions[0].dataset.nota || '';
  });

  /* ─── DetailPanel: recursos e hilos ─── */
  let cfgActual = null;
  const cajaRec = $('#pc-recursos');
  const cajaHilos = $('#pc-hilos');
  const NOMBRE_ESTADO = { PARADO: 'Parado', EN_MARCHA: 'En marcha', EN_PAUSA: 'En pausa', DETENIDO: 'Detenido', FINALIZADO: 'Finalizado' };

  function construirDetalle() {
    cajaRec.innerHTML = recursos.map((r, i) => `
      <div class="res-card" data-i="${i}">
        <div class="res-top"><strong>${esc(r.nombre)}</strong><span class="res-badges"></span></div>
        <div class="res-nums"><span class="res-stock">0</span><span class="res-esp"></span></div>
        <div class="res-bar"><span></span></div>
        <canvas class="res-graf" height="60" aria-hidden="true"></canvas>
        <div class="res-foot"><span class="res-prod"></span><span class="res-cons"></span></div>
      </div>`).join('');
    cajaHilos.innerHTML = hilos().map((h, i) => `
      <div class="hilo" data-i="${i}" data-tipo="${h.tipo}">
        <i class="dot"></i><span class="h-nom">${esc(h.nombre.replace('Productor-', 'P').replace('Consumidor-', 'C'))}</span>
        <span class="h-n"></span><span class="h-est"></span>
      </div>`).join('');
  }

  const graf = (canvas, r, cMain, cEsp) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = 60;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const hist = r.historia;
    if (hist.length < 2) return;
    let lo = Infinity, hi = -Infinity;
    hist.forEach(([s, e]) => { lo = Math.min(lo, s, e); hi = Math.max(hi, s, e); });
    if (hi - lo < 4) { hi += 2; lo -= 2; }
    const X = (i) => (i / (120 - 1)) * w;
    const Y = (val) => h - 4 - ((val - lo) / (hi - lo)) * (h - 8);
    const linea = (k, color, dash) => {
      g.beginPath(); g.setLineDash(dash); g.strokeStyle = color; g.lineWidth = 1.6;
      hist.forEach((p, i) => { i ? g.lineTo(X(i), Y(p[k])) : g.moveTo(X(i), Y(p[k])); });
      g.stroke();
    };
    linea(1, cEsp, [4, 3]);
    linea(0, cMain, []);
    g.setLineDash([]);
  };

  function pintar() {
    $('#pc-estado').textContent = NOMBRE_ESTADO[estado.tipo];
    $('#pc-estado').dataset.estado = estado.tipo;
    const seg = Math.floor(reloj.getTiempoMs() / 1000);
    $('#pc-tiempo').textContent = mmss(seg);
    const stock = recursos.reduce((a, r) => a + r.stock, 0);
    const prod = productores.reduce((a, h) => a + h.contador, 0);
    const cons = consumidores.reduce((a, h) => a + h.contador, 0);
    $('#pc-stock').textContent = stock;
    $('#pc-prod').textContent = prod;
    $('#pc-cons').textContent = cons;
    const perdidas = recursos.reduce((a, r) => a + Math.abs(r.stock - r.getStockEsperado()), 0);
    $('#pc-perdidas').textContent = perdidas;
    $('#pc-perdidas').closest('div').classList.toggle('bad', perdidas > 0);
    $('#pc-btn-iniciar-txt').textContent = estado.tipo === 'EN_PAUSA' ? 'Reanudar' : 'Iniciar';

    const cs = getComputedStyle(raiz);
    const cMain = cs.getPropertyValue('--c').trim(), cEsp = cs.getPropertyValue('--muted').trim();
    recursos.forEach((r, i) => {
      const card = cajaRec.children[i];
      if (!card) return;
      if (estado.tipo === 'EN_MARCHA' || r.historia.length === 0) {
        r.historia.push([r.stock, r.getStockEsperado()]);
        if (r.historia.length > 120) r.historia.shift();
      }
      const esp = r.getStockEsperado();
      $('.res-stock', card).textContent = r.stock;
      $('.res-esp', card).textContent = `esperado ${esp}`;
      $('.res-prod', card).textContent = `+${r.producidos} producidos`;
      $('.res-cons', card).textContent = `−${r.consumidos} consumidos`;
      const lo = Math.min(r.minimo, r.stock), hi = Math.max(r.maximo, r.stock, lo + 1);
      $('.res-bar span', card).style.width = ((r.stock - lo) / (hi - lo)) * 100 + '%';
      const badges = [];
      if (r.hayDescuadre()) badges.push('<span class="bdg bdg-err">DESCUADRE</span>');
      if (r.fueraDeLimites()) badges.push('<span class="bdg bdg-warn">FUERA DE LÍMITES</span>');
      const html = badges.join('');
      const caja = $('.res-badges', card);
      if (caja.innerHTML !== html) caja.innerHTML = html;
      card.classList.toggle('bad', r.hayDescuadre());
      if (r.cola.length) card.dataset.cola = `${r.cola.length} en wait()`; else delete card.dataset.cola;
      graf($('.res-graf', card), r, cMain, cEsp);
    });
    hilos().forEach((h, i) => {
      const el = cajaHilos.children[i];
      if (!el) return;
      el.dataset.estado = h.estadoHilo;
      $('.h-n', el).textContent = h.objetivo === Infinity ? h.contador : `${h.contador}/${h.objetivo}`;
      $('.h-est', el).textContent = h.estadoHilo;
    });
    if (estado.tipo === 'FINALIZADO' && !editables) {
      setAjustesEditables(true);
      log('el Watcher ha visto terminar a todos · FINALIZADO', 'l-ok');
    }
    pintarBitacora();
  }

  /* ─── PanelBitacora: solo añade las líneas nuevas ─── */
  const cajaBitacora = $('#pc-bitacora');
  const CLASE_SUCESO = { INFO: 'l-in', OK: 'l-ok', AVISO: 'l-out', ERROR: 'l-warn' };
  const mmss = (seg) => `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
  function pintarBitacora() {
    const sucesos = bitacora.sucesos;
    if (sucesos.length < cajaBitacora.children.length) cajaBitacora.innerHTML = '';   // se ha reiniciado
    if (sucesos.length === cajaBitacora.children.length) return;
    for (let i = cajaBitacora.children.length; i < sucesos.length; i++) {
      const s = sucesos[i];
      const p = document.createElement('p');
      p.innerHTML = `<span class="l-dim">${mmss(Math.floor(s.tiempoMs / 1000))}</span> <span class="${CLASE_SUCESO[s.tipo]}">${esc(s.texto)}</span>`;
      cajaBitacora.appendChild(p);
    }
    cajaBitacora.scrollTop = cajaBitacora.scrollHeight;
  }

  /* ─── Consola ─── */
  const consola = $('#pc-log');
  function log(texto, clase = '') {
    const p = document.createElement('p');
    const t = new Date();
    p.innerHTML = `<span class="l-dim">${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}</span> <span class="${clase}">${esc(texto)}</span>`;
    consola.appendChild(p);
    while (consola.children.length > 60) consola.firstChild.remove();
    consola.scrollTop = consola.scrollHeight;
  }

  // El hilo de refresco de View: cada 100 ms
  setInterval(pintar, 100);
  actualizarCampos();
  pintar();
  log('listo · elige un escenario o ajusta la configuración y pulsa Iniciar', 'l-dim');
})();
