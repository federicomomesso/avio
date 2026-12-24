// Scroll continuo en computadora: rueda, teclado y enlaces avanzan cuadro a cuadro,
// aunque el equipo tenga los efectos apagados. En celular no toca nada.
(() => {
  const raiz = document.documentElement;
  let pos = 0, meta = 0, puesto = 0, andando = false, viaje = null, antes = 0;
  const tope = () => raiz.scrollHeight - innerHeight;
  const corta = v => Math.min(tope(), Math.max(0, v));
  const poner = v => { scrollTo({ top: v, behavior: 'instant' }); puesto = scrollY; };
  const parar = () => { andando = false; viaje = null; };
  const trabada = () => document.querySelector('dialog[open]') || /hidden|clip/.test(getComputedStyle(document.body).overflowY + getComputedStyle(raiz).overflowY);
  // Listas, ventanas y cuadros de texto con scroll propio siguen con el suyo.
  const propio = e => { for (let n = e.target; n && n !== document.body && n.nodeType === 1; n = n.parentElement)
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true; return false; };
  function arrancar() { if (!andando) { andando = true; antes = performance.now(); requestAnimationFrame(paso); } }
  function paso(t) {
    if (!andando) return;
    const dt = Math.min(50, Math.max(1, t - antes)); antes = t;
    if (Math.abs(scrollY - puesto) > 3) return parar();   // movieron la barra o saltó la página
    if (viaje) {
      viaje.t += dt; const k = Math.min(1, viaje.t / viaje.dura), s = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
      pos = meta = viaje.a + (corta(viaje.fin()) - viaje.a) * s;
      if (k === 1) parar();
    } else { pos += (meta - pos) * (1 - Math.exp(-dt / 130)); if (Math.abs(meta - pos) < .4) { pos = meta; parar(); } }
    poner(pos); if (andando) requestAnimationFrame(paso);
  }
  function sumar(d) { if (!andando || viaje) { viaje = null; pos = meta = puesto = scrollY; } meta = corta(meta + d); arrancar(); }
  function ir(destino) {
    const fin = typeof destino === 'number' ? () => destino : () => scrollY + destino.getBoundingClientRect().top
      - (parseFloat(getComputedStyle(destino).scrollMarginTop) || 0) - (parseFloat(getComputedStyle(raiz).scrollPaddingTop) || 0);
    pos = meta = puesto = scrollY; viaje = { a: pos, fin, t: 0, dura: Math.min(1500, 600 + Math.abs(fin() - pos) * .2) }; arrancar();
  }
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || trabada() || propio(e)) return;
    e.preventDefault(); sumar(e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight * .85 : 1));
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || trabada() || propio(e)) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable],[role=slider],[role=tablist],[role=listbox]')) return;
    const h = innerHeight * .8;
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return ir(e.key === 'Home' ? 0 : tope()); }
    let d = { ArrowDown: 110, ArrowUp: -110, PageDown: h, PageUp: -h }[e.key];
    if (e.key === ' ' && !e.target.closest?.('a,button,summary')) d = e.shiftKey ? -h : h;
    if (d) { e.preventDefault(); sumar(d); }
  });
  addEventListener('touchstart', parar, { passive: true });
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const id = decodeURIComponent(a.hash.slice(1)), d = document.getElementById(id);
    if (!d) return;
    e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    if (!d.matches('a,button,input,select,textarea,[tabindex]')) d.tabIndex = -1;
    d.focus({ preventScroll: true });
    requestAnimationFrame(() => ir(d));   // deja que el menú se cierre primero
  });
  window.fluido = { ir };
})();
