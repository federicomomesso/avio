const raiz = document.documentElement, $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
// El reloj y el movimiento salen siempre, aunque el sistema tenga los efectos apagados (pedido de Federico).
const corta = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Hoy, con la hora de Buenos Aires
const HORAS = { 0: 'de 10 a 20', 1: null, 2: 'de 8 a 00', 3: 'de 8 a 00', 4: 'de 8 a 00', 5: 'de 8 a 01', 6: 'de 8 a 01' };
const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date()));
const NOMBRES = ['Domingos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados'];
$('.hoy').innerHTML = HORAS[dia] ? `${NOMBRES[dia]},<br>${HORAS[dia]}.` : 'Lunes, cerrado.<br>Martes, de 8 a 00.';
$$('dl div').forEach(d => d.classList.toggle('hoy-es', d.dataset.dias.split(' ').includes(String(dia))));

// Carta de dia o de noche
const botones = $$('.turno button');
const ver = id => botones.forEach(b => { const si = b.dataset.ver === id; b.setAttribute('aria-pressed', si); $('#' + b.dataset.ver).hidden = !si; });
botones.forEach(b => b.onclick = () => ver(b.dataset.ver));
ver('de-noche');

// Reloj de paletas
const pals = $$('.pal').map(p => {
  p.innerHTML = '<b class="ar"></b><b class="ab"></b><b class="ar fa"></b><b class="ab fb"></b>';
  const [ar, ab, fa, fb] = p.children; let n = '0'; for (const b of p.children) b.dataset.n = n;
  let vuelta = [];
  return (m, espera) => {
    if (m === n) return;
    vuelta.forEach(a => a.cancel());
    ab.dataset.n = fa.dataset.n = n; ar.dataset.n = fb.dataset.n = m; n = m;
    const o = { duration: 620, delay: espera, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' };
    vuelta = [fa.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-180deg)' }], o), fb.animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0)' }], o)];
  };
});

const secDia = $('.dia'), arts = $$('.dia article'), barra = $('.barra'), inicio = $('.inicio'), secs = $$('[data-tinta]');
let activa = -1, escena = null;
raiz.classList.add('vivo');

function alScroll() {
  const H = innerHeight, y = scrollY;
  {
    const r = secDia.getBoundingClientRect(), ini = escena ? H * .3 : 0;
    const p = corta((-r.top - ini) / (r.height - H - ini)), k = Math.min(arts.length - 1, Math.floor(p * arts.length));
    if (k !== activa) {
      activa = k;
      arts.forEach((a, i) => { a.classList.toggle('abierta', i <= k); a.classList.toggle('activa', i === k); });
      const f = arts[k].dataset.fondo;
      secDia.className = 'dia f-' + f + (f === 'negro' ? ' noche' : '');
      secDia.dataset.tinta = f === 'azul' || f === 'negro' ? 'clara' : 'negra';
      [...arts[k].dataset.hora].forEach((n, i) => pals[i](n, i * 70));
    }
  }
  const q = escena ? corta(y / (inicio.offsetHeight - H)) : 0;
  escena?.avance(q);
  const bajo = secs.filter(s => s.getBoundingClientRect().top <= 40).pop() || inicio;
  const enDia = bajo === secDia && escena && q < 1;
  barra.classList.toggle('clara', !enDia && bajo.dataset.tinta === 'clara');
  barra.classList.toggle('foto', bajo.id === 'lugar');
  const color = bajo === secDia ? (activa < 0 ? 'crudo' : arts[activa].dataset.fondo) : bajo.dataset.barra;
  barra.style.setProperty('--tapa-barra', `var(--${color})`);
  barra.classList.toggle('oculta', !!escena && q > .28 && q < .95);
  barra.classList.toggle('pasado', y > (escena ? inicio.offsetHeight - H * 1.05 : H * .5));
}
let pend = 0;
const pedir = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; alScroll(); }); };
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);
alScroll();

import('./cartel.js').then(m => m.crear($('.cartel'), $('#logo path').getAttribute('d'))).then(e => { escena = e; raiz.classList.add('tresd'); e.medir(); alScroll(); if (location.hash.length > 1) $(location.hash)?.scrollIntoView(); }).catch(() => {});
