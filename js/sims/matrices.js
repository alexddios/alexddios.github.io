/* ═══════════════════════════════════════════════
   Simulación de Suma de matrices con hilos
   - Un "hilo" (función async) por fila, como SumaFila.run()
   - Cada celda tarda un poco, para que se vea el reparto y el orden en que acaban
   - Dos versiones de sumar(): bucles separados (paralelo) o start + join juntos (en serie)
   - Diagrama temporal y la misma salida por consola que el programa
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const { $, $$, esc } = window.Portfolio;
  const raiz = $('#mx-sim');
  if (!raiz) return;

  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  let filas = 3, columnas = 3;
  let A = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  let B = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  let C = [];
  let ejecutando = false;

  /* ─── Rejillas editables ─── */
  const cajaA = $('#mx-a'), cajaB = $('#mx-b'), cajaC = $('#mx-c'), cajaHilos = $('#mx-hilos');
  const bCorta = () => $('#mx-bcorta').checked;

  function redimensionar(m, f, c) {
    return Array.from({ length: f }, (_, i) => Array.from({ length: c }, (_, j) => (m[i] && m[i][j] !== undefined ? m[i][j] : 0)));
  }
  function pintarEditable(caja, m, nombre, filasVisibles) {
    caja.style.gridTemplateColumns = `repeat(${columnas}, 1fr)`;
    caja.innerHTML = m.map((fila, i) => fila.map((v, j) =>
      `<input class="mx-cell" type="number" value="${v}" data-i="${i}" data-j="${j}" aria-label="${nombre}[${i}][${j}]" ${i >= filasVisibles ? 'data-fuera="true" disabled' : ''} />`
    ).join('')).join('');
    $$('input', caja).forEach((inp) => inp.addEventListener('input', () => {
      m[+inp.dataset.i][+inp.dataset.j] = parseInt(inp.value, 10) || 0;
    }));
  }
  function pintarC() {
    cajaC.style.gridTemplateColumns = `repeat(${columnas}, 1fr)`;
    cajaC.innerHTML = C.map((fila, i) => fila.map((v, j) => `<span class="mx-cell mx-out" data-i="${i}" data-j="${j}">${v}</span>`).join('')).join('');
    cajaHilos.innerHTML = C.map((_, i) => `<span class="mx-th" data-i="${i}">Thread-${i}</span>`).join('');
  }
  function montar() {
    A = redimensionar(A, filas, columnas);
    B = redimensionar(B, filas, columnas);
    C = Array.from({ length: filas }, () => Array(columnas).fill(0));
    pintarEditable(cajaA, A, 'A', filas);
    pintarEditable(cajaB, B, 'B', bCorta() ? filas - 1 : filas);
    pintarC();
    $('#mx-dim').textContent = `${filas} × ${columnas}`;
    gantt.innerHTML = '';
  }

  /* ─── Consola: la salida de Matriz.imprimir() ─── */
  const consola = $('#mx-consola');
  const println = (t = '', clase = '') => {
    const p = document.createElement('p');
    if (clase) p.className = clase;
    p.textContent = t || '\u00a0';           // println() vacío: una línea en blanco
    consola.appendChild(p);
    consola.scrollTop = consola.scrollHeight;
  };
  const imprimir = (m) => m.forEach((fila) => println(fila.join(' ') + ' '));

  /* ─── Diagrama temporal ─── */
  const gantt = $('#mx-gantt');
  let tramos = [];       // { fila: 'main' | i, desde, hasta, tipo, texto }
  let t0 = 0;
  function pintarGantt(ahora) {
    const total = Math.max(ahora - t0, 600);
    const nombres = ['main', ...C.map((_, i) => i)];
    gantt.innerHTML = nombres.map((n) => {
      const barras = tramos.filter((t) => t.fila === n).map((t) => {
        const fin = t.hasta ?? ahora;
        const izq = ((t.desde - t0) / total) * 100, ancho = Math.max(((fin - t.desde) / total) * 100, 0.6);
        return `<span class="gt-bar ${t.tipo}" style="left:${izq}%;width:${ancho}%" title="${esc(t.texto)}">${ancho > 9 ? esc(t.texto) : ''}</span>`;
      }).join('');
      return `<div class="gt-row"><span class="gt-name">${n === 'main' ? 'main' : 'Thread-' + n}</span><span class="gt-track">${barras}</span></div>`;
    }).join('') + `<div class="gt-axis"><span>0 ms</span><span>${Math.round(total)} ms</span></div>`;
  }

  /* ─── SumaFila: el trabajo de un hilo ─── */
  async function sumaFila(fila, msCelda) {
    const tramo = { fila, desde: performance.now(), hasta: null, tipo: 'run', texto: `run() fila ${fila}` };
    tramos.push(tramo);
    const th = $(`.mx-th[data-i="${fila}"]`);
    th.dataset.estado = 'run';
    try {
      for (let j = 0; j < columnas; j++) {
        await esperar(msCelda * (0.5 + Math.random()));            // lo que tarda la suma (exagerado para verlo)
        const filaB = bCorta() && fila >= filas - 1 ? undefined : B[fila];
        if (!filaB) {
          throw new Error(`Exception in thread "Thread-${fila}" java.lang.ArrayIndexOutOfBoundsException: Index ${fila} out of bounds for length ${filas - 1}`);
        }
        C[fila][j] = A[fila][j] + filaB[j];
        const celda = $(`.mx-out[data-i="${fila}"][data-j="${j}"]`);
        celda.textContent = C[fila][j];
        celda.classList.remove('hecha'); void celda.offsetWidth; celda.classList.add('hecha');
      }
      th.dataset.estado = 'fin';
    } catch (e) {
      th.dataset.estado = 'error';
      tramo.tipo = 'error';
      println(e.message, 'l-warn');
    }
    tramo.hasta = performance.now();
    terminados.push(fila);
  }
  let terminados = [];

  /* ─── SumaMatrices.sumar() ─── */
  async function sumar() {
    if (ejecutando) return;
    ejecutando = true;
    $('#mx-run').disabled = true;
    $$('.mx-cell, #mx-filas, #mx-cols, #mx-bcorta, #mx-modo button').forEach((e) => { e.disabled = true; });
    C = Array.from({ length: filas }, () => Array(columnas).fill(0));
    pintarC();
    tramos = []; terminados = [];
    consola.innerHTML = '';
    const msCelda = +$('#mx-ms').value;
    const juntos = $('#mx-modo [aria-pressed="true"]').dataset.modo === 'juntos';

    t0 = performance.now();
    let animando = true;
    (function frame() { if (!animando) return; pintarGantt(performance.now()); requestAnimationFrame(frame); })();

    // ejecutar(): imprime A y B
    println('Matriz A: '); imprimir(A); println();
    println('Matriz B: '); imprimir(bCorta() ? B.slice(0, filas - 1) : B);
    const imprimirTramo = { fila: 'main', desde: t0, hasta: t0 + 40, tipo: 'main', texto: 'imprime A y B' };
    tramos.push(imprimirTramo);
    await esperar(40);

    const hilos = [];
    if (!juntos) {
      // Primer bucle: todos los start()
      const lanza = { fila: 'main', desde: performance.now(), hasta: null, tipo: 'main', texto: 'start() × ' + filas };
      tramos.push(lanza);
      for (let i = 0; i < filas; i++) { hilos.push(sumaFila(i, msCelda)); await esperar(12); }
      lanza.hasta = performance.now();
      // Segundo bucle: todos los join()
      for (let i = 0; i < filas; i++) {
        const j = { fila: 'main', desde: performance.now(), hasta: null, tipo: 'join', texto: `join(${i})` };
        tramos.push(j);
        await hilos[i];
        j.hasta = performance.now();
      }
    } else {
      // start() y join() en el mismo bucle: main espera a cada hilo antes de crear el siguiente
      for (let i = 0; i < filas; i++) {
        hilos.push(sumaFila(i, msCelda));
        const j = { fila: 'main', desde: performance.now(), hasta: null, tipo: 'join', texto: `start + join(${i})` };
        tramos.push(j);
        await hilos[i];
        j.hasta = performance.now();
      }
    }

    println(); println('Matriz C: '); imprimir(C);
    const total = performance.now() - t0;
    tramos.push({ fila: 'main', desde: performance.now(), hasta: performance.now() + 30, tipo: 'main', texto: 'imprime C' });
    await esperar(30);
    animando = false;
    pintarGantt(performance.now());

    $('#mx-tiempo').textContent = Math.round(total) + ' ms';
    $('#mx-orden').textContent = terminados.map((i) => 'T' + i).join(' → ');
    historial.unshift(`${juntos ? 'mismo bucle' : 'bucles separados'} · ${filas} hilos · ${Math.round(total)} ms`);
    $('#mx-historial').innerHTML = historial.slice(0, 4).map((h) => `<li>${esc(h)}</li>`).join('');

    ejecutando = false;
    $('#mx-run').disabled = false;
    $$('.mx-cell, #mx-filas, #mx-cols, #mx-bcorta, #mx-modo button').forEach((e) => { e.disabled = false; });
    $$('[data-fuera]').forEach((e) => { e.disabled = true; });
  }
  const historial = [];

  /* ─── Controles ─── */
  $('#mx-run').addEventListener('click', sumar);
  const tam = (id, set) => $(id).addEventListener('change', (e) => { set(Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), 6)); e.target.value = id === '#mx-filas' ? filas : columnas; montar(); });
  tam('#mx-filas', (v) => { filas = v; });
  tam('#mx-cols', (v) => { columnas = v; });
  $('#mx-bcorta').addEventListener('change', montar);
  $('#mx-ejemplo').addEventListener('click', () => {
    if (ejecutando) return;
    A = A.map((f, i) => f.map((_, j) => i * columnas + j + 1));
    B = B.map((f, i) => f.map((_, j) => i * columnas + j + 1));
    montar();
  });
  $('#mx-azar').addEventListener('click', () => {
    if (ejecutando) return;
    const r = () => Math.floor(Math.random() * 19) - 9;
    A = A.map((f) => f.map(r)); B = B.map((f) => f.map(r));
    montar();
  });
  $$('#mx-modo button').forEach((b) => b.addEventListener('click', () => {
    $$('#mx-modo button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#mx-modo-nota').textContent = b.dataset.modo === 'juntos'
      ? 'Cada join() va justo después de su start(): main espera a cada hilo antes de crear el siguiente y las filas se suman una detrás de otra.'
      : 'Como en SumaMatrices.sumar(): primero se arrancan todos y después se espera a todos. Las filas se suman a la vez.';
  }));
  const ms = $('#mx-ms');
  ms.addEventListener('input', () => { $('output[for="mx-ms"]').textContent = ms.value + ' ms'; });

  montar();
})();
