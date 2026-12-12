/* ═══════════════════════════════════════════════
   Apps móviles (Expo para la web) dentro del marco de móvil:
   - [data-app-recargar]  vuelve a cargar la app desde el principio
   - [data-app-borrar]    borra lo que la app guardó (AsyncStorage en la web es localStorage)
   ═══════════════════════════════════════════════ */
(() => {
  'use strict';
  const marco = document.querySelector('.phone iframe');
  if (!marco) return;
  const inicio = marco.getAttribute('src');

  function recargar() { marco.src = inicio + (inicio.includes('?') ? '&' : '?') + 't=' + Date.now(); }

  document.querySelectorAll('[data-app-recargar]').forEach((b) => b.addEventListener('click', recargar));
  document.querySelectorAll('[data-app-borrar]').forEach((b) => b.addEventListener('click', () => {
    b.dataset.appBorrar.split(',').forEach((clave) => { try { localStorage.removeItem(clave.trim()); } catch (e) { /* sin acceso */ } });
    recargar();
    const texto = b.innerHTML;
    b.innerHTML = '<i class="ti ti-check"></i> Datos borrados';
    setTimeout(() => { b.innerHTML = texto; }, 1800);
  }));
})();
