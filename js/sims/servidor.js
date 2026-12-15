/* ═══════════════════════════════════════════════
   Simulación del Servidor de puntuaciones
   - Sockets simulados: cada conexión tiene dos colas de líneas (una por sentido)
     y readLine() es una promesa que espera a la siguiente línea, o null si se cierra
   - ScoreServer (secuencial): accept() → atender hasta "bye" → cerrar → guardar
   - ThreadScoreServer (multihilo): accept() y un "hilo" por cliente
   - HighScores.addScore y los mensajes de validación, igual que el original
   - scores.txt se guarda en el localStorage del navegador, al desconectarse un cliente
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$, esc } = window.Portfolio;
  const raiz = $('#srv-sim');
  if (!raiz) return;

  const LATENCIA = 140;          // ms que tarda una línea en llegar al otro lado
  const MAX = 10;
  const RUTA = 'portfolio-scores.txt';
  const EJEMPLO = 'ana&120\nluis&95\nmarta&80\npablo&50';
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ─── Fichero scores.txt ─── */
  const fichero = {
    leer() { const t = localStorage.getItem(RUTA); return t === null ? EJEMPLO : t; },
    escribir(t) { localStorage.setItem(RUTA, t); pintarFichero(); }
  };

  /* ─── Socket simulado ─── */
  class Extremo {
    constructor() { this.cola = []; this.esperando = null; this.cerrado = false; }
    entregar(linea) {
      if (this.esperando) { const r = this.esperando; this.esperando = null; r(linea); }
      else this.cola.push(linea);
    }
    readLine() {
      if (this.cola.length) return Promise.resolve(this.cola.shift());
      if (this.cerrado) return Promise.resolve(null);
      return new Promise((r) => { this.esperando = r; });
    }
    cerrar() { this.cerrado = true; if (this.esperando) { const r = this.esperando; this.esperando = null; r(null); } }
  }
  let siguienteId = 1;
  class Conexion {
    constructor(cliente) {
      this.id = siguienteId++;
      this.cliente = cliente;
      this.alServidor = new Extremo();      // lo que lee el servidor
      this.alCliente = new Extremo();       // lo que lee el cliente
      this.abierta = true;
    }
    // out.println() del cliente
    clienteEnvia(linea) {
      if (!this.abierta) return;            // PrintWriter no avisa: la línea se pierde
      cable(this.cliente.n, '→', linea);
      setTimeout(() => this.alServidor.entregar(linea), LATENCIA);
    }
    // out.println() del servidor
    servidorEnvia(linea) {
      if (!this.abierta) return;
      setTimeout(() => { cable(this.cliente.n, '←', linea); this.alCliente.entregar(linea); }, LATENCIA);
    }
    cerrar() {
      if (!this.abierta) return;
      this.abierta = false;
      setTimeout(() => { this.alServidor.cerrar(); this.alCliente.cerrar(); }, LATENCIA);
    }
  }

  /* ─── HighScores ─── */
  let scores = [];
  function addScore(nombre, puntos) {
    let pos = scores.length;
    for (let i = 0; i < scores.length; i++) {
      if (scores[i].puntos < puntos) { pos = i; break; }   // la primera menor; en un empate, detrás
    }
    scores.splice(pos, 0, { nombre, puntos });
    if (scores.length > MAX) scores.pop();
    pintarRanking(scores[pos] ? pos : -1);
  }
  function addScoreTexto(linea) {
    const trozos = linea.split('&');
    const nombre = (trozos[0] || '').trim();
    const puntos = Number((trozos[1] ?? '').trim());
    if (trozos.length < 2 || !Number.isInteger(puntos) || (trozos[1] || '').trim() === '') {
      consolaSrv(`Línea ignorada: ${linea}`, 'l-warn');
      return;
    }
    addScore(nombre, puntos);
  }
  const toString = () => 'HIGH$$ ' + scores.map((s) => `${s.nombre} & ${s.puntos} & `).join('');
  function guardarScores() {
    fichero.escribir(scores.map((s) => `${s.nombre}&${s.puntos}`).join('\n'));
    consolaSrv('scores.txt guardado', 'l-ok');
  }
  function cargarScores() {
    scores = [];
    const texto = fichero.leer();
    if (!texto.trim()) consolaSrv('scores.txt está vacío: se empieza con la lista vacía', 'l-dim');
    texto.split('\n').filter((l) => l.trim()).forEach(addScoreTexto);
    pintarRanking();
  }

  /* ─── Servidor ─── */
  const srv = { arrancado: false, modo: 'hilos', backlog: [], esperandoAccept: null, atendiendo: new Set(), generacion: 0 };

  function accept() {
    if (srv.backlog.length) return Promise.resolve(srv.backlog.shift());
    return new Promise((r) => { srv.esperandoAccept = r; pintarHilos(); });
  }

  async function processClient(con, gen) {
    for (;;) {
      const line = await con.alServidor.readLine();
      if (gen !== srv.generacion) return;
      if (line === null) return;
      consolaSrv(`Client msg: ${line}`, 'l-in', con);
      if (line.trim() === 'bye') return;
      crearComando(line, con).ejecutar();
    }
  }
  /* Patrones Command y Factory (server/comandos/): cada línea es un comando; la fábrica nunca devuelve null */
  const ComandoGet = (con) => ({ ejecutar() { consolaSrv("Processing 'get'", '', con); con.servidorEnvia(toString()); } });
  const ComandoScore = (linea, con) => ({
    ejecutar() {
      consolaSrv("Processing 'score'", '', con);
      addScoreTexto(linea.substring(5));      // de "score ana & 50 &" queda " ana & 50 &"
    },
  });
  const ComandoIgnorar = (con) => ({ ejecutar() { consolaSrv('Ignoring input line', 'l-dim', con); } });
  function crearComando(linea, con) {         // FabricaComandos.crear()
    if (linea.trim().toLowerCase() === 'get') return ComandoGet(con);
    if (linea.length >= 6 && linea.substring(0, 5).toLowerCase() === 'score') return ComandoScore(linea, con);
    return ComandoIgnorar(con);
  }
  async function atender(con, gen) {
    srv.atendiendo.add(con);
    pintarHilos();
    consolaSrv(`Conexión del cliente desde 127.0.0.1 (cliente ${con.cliente.n})`, 'l-ok');
    await processClient(con, gen);
    if (gen !== srv.generacion) return;
    con.cerrar();
    srv.atendiendo.delete(con);
    consolaSrv('Conexión con el cliente cerrada', '', con);
    guardarScores();
    pintarHilos();
  }

  async function arrancar() {
    const gen = ++srv.generacion;
    srv.arrancado = true;
    srv.backlog = [];
    consolaSrv(`java server.${srv.modo === 'hilos' ? 'ThreadScoreServer' : 'ScoreServer'}  · puerto 1234`, 'l-out');
    cargarScores();
    pintarServidor();
    while (srv.arrancado && gen === srv.generacion) {
      consolaSrv('Esperando al cliente...', 'l-dim');
      pintarHilos();
      const con = await accept();
      if (!con || gen !== srv.generacion) return;
      if (srv.modo === 'hilos') {
        // new Thread(new ThreadScoreHandler(clientSock, hs)).start(): vuelve enseguida a accept()
        atender(con, gen);
      } else {
        // El secuencial no vuelve a accept() hasta que este cliente se va
        await atender(con, gen);
      }
    }
  }
  function parar() {
    srv.arrancado = false;
    srv.generacion++;
    // Al morir el proceso se cierran todos los sockets; lo que no se guardó se pierde
    srv.atendiendo.forEach((c) => c.cerrar());
    srv.backlog.forEach((c) => c.cerrar());
    srv.atendiendo.clear();
    srv.backlog = [];
    if (srv.esperandoAccept) { srv.esperandoAccept(null); srv.esperandoAccept = null; }
    consolaSrv('servidor detenido (lo que no se había guardado en scores.txt se pierde)', 'l-warn');
    scores = [];
    pintarRanking();
    pintarServidor();
    pintarHilos();
  }

  /* ─── Cliente (MVP del original, en pequeño) ─── */
  class Cliente {
    constructor(n) {
      this.n = n;
      this.el = $(`#cli-${n}`);
      this.area = $('.cli-area', this.el);
      this.nombre = $('.cli-nombre', this.el);
      this.score = $('.cli-score', this.el);
      this.con = null;
      this.abierto = false;
      this.ocupado = false;
      this.sesion = 0;
      $('.cli-get', this.el).addEventListener('click', () => this.getScores());
      this.score.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.enviar(); } });
      $('.cli-cerrar', this.el).addEventListener('click', () => (this.abierto ? this.cerrar() : this.abrir()));
    }
    mostrar(texto) { this.area.textContent = texto; }
    congelar(si) {
      this.ocupado = si;
      this.el.classList.toggle('frozen', si);
      $$('input, button', this.el).forEach((b) => { b.disabled = si || (!this.abierto && !b.classList.contains('cli-cerrar')); });
    }
    // Presenter(): se conecta al abrirse
    abrir() {
      this.sesion++;
      this.abierto = true;
      this.el.classList.remove('closed');
      $('.cli-cerrar', this.el).innerHTML = '<i class="ti ti-x"></i> Cerrar ventana';
      this.congelar(false);
      this.mostrar('');
      if (!srv.arrancado) {
        this.con = null;
        this.mostrar('No se puede conectar con el servidor. ¿Está arrancado?');
        return;
      }
      this.con = new Conexion(this);
      // new Socket(host, 1234): el sistema acepta la conexión aunque el servidor esté ocupado
      if (srv.esperandoAccept) { const r = srv.esperandoAccept; srv.esperandoAccept = null; r(this.con); }
      else srv.backlog.push(this.con);
      pintarHilos();
    }
    // Model.pedirPuntuaciones(): get y readLine() bloqueante
    async pedir() {
      if (!this.con) throw new Error('No hay conexión con el servidor');
      this.con.clienteEnvia('get');
      this.congelar(true);
      const sesion = this.sesion;
      const linea = await this.con.alCliente.readLine();
      if (sesion === this.sesion) this.congelar(false);
      if (linea === null) throw new Error('Se ha perdido la conexión con el servidor');
      if (!linea.startsWith('HIGH$$')) throw new Error('Respuesta inesperada del servidor: ' + linea);
      const trozos = linea.substring(6).trim().split('&');
      const res = [];
      for (let i = 0; i + 1 < trozos.length; i += 2) res.push({ nombre: trozos[i].trim(), puntos: parseInt(trozos[i + 1].trim(), 10) });
      return res;
    }
    async getScores() {
      if (this.ocupado) return;
      const sesion = this.sesion;
      try {
        const lista = await this.pedir();
        if (sesion !== this.sesion) return;
        this.mostrar(lista.map((s, i) => `${i + 1}. ${s.nombre} : ${s.puntos}`).join('\n'));
        if (!lista.length) this.mostrar('La lista está vacia');
      } catch (e) { if (sesion === this.sesion) this.mostrar(e.message); }
    }
    // Presenter.enviar(): valida en orden y sale en el primer error
    async enviar() {
      if (this.ocupado) return;
      const nombre = this.nombre.value.trim();
      const texto = this.score.value;
      if (!nombre) return this.mostrar('Escribe un nombre');
      if (nombre.includes('&')) return this.mostrar("El nombre no puede contener '&'");
      if (!/^\s*[+-]?\d+\s*$/.test(texto) || !Number.isSafeInteger(+texto)) return this.mostrar('La puntuación tiene que ser un número');
      if (!this.con) return this.mostrar('No hay conexión con el servidor');
      this.con.clienteEnvia(`score ${nombre} & ${parseInt(texto, 10)} & `);
      await this.getScores();
    }
    // windowClosing → presenter.cerrar() → bye
    cerrar() {
      this.sesion++;
      if (this.con) {
        this.con.clienteEnvia('bye');
        this.con.cerrar();
        const i = srv.backlog.indexOf(this.con);
        if (i >= 0) srv.backlog.splice(i, 1);
      }
      this.con = null;
      this.abierto = false;
      this.el.classList.add('closed');
      this.mostrar('(ventana cerrada)');
      $('.cli-cerrar', this.el).innerHTML = '<i class="ti ti-app-window"></i> Abrir cliente';
      this.congelar(false);
      setTimeout(pintarHilos, LATENCIA * 2);
    }
  }
  const clientes = [new Cliente(1), new Cliente(2), new Cliente(3)];

  /* ─── Pintado ─── */
  function pintarRanking(nuevo = -1) {
    const ol = $('#srv-ranking');
    ol.innerHTML = scores.length
      ? scores.map((s, i) => `<li class="${i === nuevo ? 'nuevo' : ''}"><span class="pos">${i + 1}</span><span class="nom">${esc(s.nombre)}</span><span class="pts">${s.puntos}</span></li>`).join('')
      : `<li class="vacio">${srv.arrancado ? 'sin puntuaciones' : 'servidor parado'}</li>`;
  }
  function pintarFichero() { $('#srv-fichero').textContent = fichero.leer() || '(vacío)'; }
  function pintarServidor() {
    $('#srv-estado').textContent = srv.arrancado ? (srv.modo === 'hilos' ? 'ThreadScoreServer en marcha' : 'ScoreServer en marcha') : 'Parado';
    $('#srv-estado').dataset.on = srv.arrancado;
    $('#srv-toggle').innerHTML = srv.arrancado ? '<i class="ti ti-player-stop"></i> Parar servidor' : '<i class="ti ti-player-play"></i> Arrancar servidor';
    $('#srv-toggle').classList.toggle('primary', !srv.arrancado);
  }
  function pintarHilos() {
    const chips = [`<span class="srv-hilo ${srv.esperandoAccept ? 'wait' : 'busy'}"><b>main</b> ${!srv.arrancado ? '—' : srv.esperandoAccept ? 'accept()' : srv.modo === 'hilos' ? 'crea un hilo' : 'atendiendo'}</span>`];
    if (srv.arrancado && srv.modo === 'hilos') {
      srv.atendiendo.forEach((c) => chips.push(`<span class="srv-hilo busy"><b>Thread-${c.id - 1}</b> cliente ${c.cliente.n} · readLine()</span>`));
    } else if (srv.arrancado) {
      srv.atendiendo.forEach((c) => { chips[0] = `<span class="srv-hilo busy"><b>main</b> atendiendo al cliente ${c.cliente.n}</span>`; });
    }
    srv.backlog.filter((c) => c.abierta).forEach((c) => chips.push(`<span class="srv-hilo queue"><b>cola</b> cliente ${c.cliente.n} sin atender</span>`));
    $('#srv-hilos').innerHTML = chips.join('');
  }
  function consolaSrv(texto, clase = '', con) {
    const pre = con && srv.modo === 'hilos' ? `[Thread-${con.id - 1}] ` : '';
    linea($('#srv-consola'), pre + texto, clase);
  }
  function cable(n, dir, texto) {
    linea($('#srv-cable'), `C${n} ${dir} ${texto}`, dir === '→' ? 'l-in' : 'l-out');
  }
  function linea(caja, texto, clase) {
    const p = document.createElement('p');
    p.className = clase;
    p.textContent = texto;
    caja.appendChild(p);
    while (caja.children.length > 80) caja.firstChild.remove();
    caja.scrollTop = caja.scrollHeight;
  }

  /* ─── Controles del servidor ─── */
  let cambiando = false;
  $('#srv-toggle').addEventListener('click', () => {
    if (srv.arrancado) parar();
    else { arrancar(); clientes.filter((c) => c.abierto && !c.con).forEach((c) => c.mostrar('Servidor arrancado: cierra y vuelve a abrir el cliente para conectarte')); }
  });
  $$('#srv-modo button').forEach((b) => b.addEventListener('click', async () => {
    if (srv.modo === b.dataset.modo || cambiando) return;
    cambiando = true;
    $$('#srv-modo button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const iba = srv.arrancado;
    const abiertos = clientes.filter((c) => c.abierto);
    if (iba) {
      // Como se haría a mano: cerrar los clientes (el servidor guarda al despedirse) y después parar el servidor
      abiertos.forEach((c) => c.cerrar());
      await esperar(LATENCIA * 4);
      parar();
    }
    srv.modo = b.dataset.modo;
    $('#srv-modo-nota').textContent = srv.modo === 'hilos'
      ? 'Un hilo por cliente: todos reciben respuesta al momento.'
      : 'Atiende a un cliente hasta que se va. Pide la lista desde el cliente 2: se queda congelado hasta que cierres el 1.';
    if (iba) {
      // Solo puede haber un servidor en el puerto 1234: se para uno y se arranca el otro
      arrancar();
      abiertos.forEach((c) => c.abrir());
    }
    cambiando = false;
  }));
  $('#srv-borrar').addEventListener('click', () => {
    fichero.escribir('');
    consolaSrv('scores.txt vaciado (se usará al volver a arrancar el servidor)', 'l-dim');
  });
  $('#srv-ejemplo').addEventListener('click', () => {
    fichero.escribir(EJEMPLO);
    consolaSrv('scores.txt con los datos de ejemplo (se usará al volver a arrancar el servidor)', 'l-dim');
  });

  /* ─── Arranque: servidor multihilo y dos clientes abiertos ─── */
  pintarFichero();
  arrancar();
  clientes.forEach((c, i) => { if (i < 2) c.abrir(); else c.cerrar(); });
  clientes[0].nombre.value = 'alex';
})();
