// El cartel giratorio de la estacion: rombo, sello y caño. Al bajar, la camara entra por la "o".
import * as T from './vendor/three.module.min.js';
const CRUDO = 0xEAEAE1, NARANJA = 0xE24217, AZUL = 0x014FA1, NEGRO = 0x161616;
const suave = x => x * x * (3 - 2 * x), corta = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const aro = (x, y, a, b, n = 480) => Array.from({ length: n }, (_, i) => new T.Vector2(x + a * Math.cos(i / n * Math.PI * 2), y + b * Math.sin(i / n * Math.PI * 2)));

function letras(d) {
  const E = 3.06 / 1000, ys = 208, shape = new T.ShapePath(), curvas = [];
  for (const s of d.split('M').filter(Boolean)) curvas.push(s.replace('Z', '').split('L').map(p => { const [x, y] = p.split(' ').map(Number); return new T.Vector2((x - 500) * E, -(y - ys) * E); }));
  const datos = curvas.map(p => ({ p, a: T.ShapeUtils.area(p), c: new T.Box2().setFromPoints(p) })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
  const formas = []; let o = null;
  for (const k of datos) {
    const madre = formas.find(f => f.caja.containsBox(k.c));
    if (madre) { madre.forma.holes.push(new T.Path(k.p)); madre.huecos.push(k); }
    else formas.push({ forma: new T.Shape(k.p), caja: k.c, huecos: [], k });
  }
  // la "o" es la forma mas a la derecha: se redibuja con circulos perfectos
  o = formas.sort((a, b) => b.caja.max.x - a.caja.max.x)[0];
  const cen = b => b.getCenter(new T.Vector2()), rad = b => { const s = b.getSize(new T.Vector2()); return [s.x / 2, s.y / 2]; };
  const h = o.huecos[0].c, C = cen(o.caja), R = rad(o.caja), c = cen(h), r = rad(h);
  const f = new T.Shape(aro(C.x, C.y, ...R)); f.holes.push(new T.Path(aro(c.x, c.y, ...r).reverse())); o.forma = f;
  return { formas: formas.map(x => x.forma), o: c, r: Math.min(...r) };
}
function suavizar(g) { // normales continuas en las curvas, filo vivo en las esquinas
  const p = g.attributes.position, n = g.attributes.normal, grupos = new Map(), v = [], N = p.count;
  for (let i = 0; i < N; i++) {
    v.push(new T.Vector3().fromBufferAttribute(n, i));
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    grupos.has(k) ? grupos.get(k).push(i) : grupos.set(k, [i]);
  }
  const s = new T.Vector3();
  for (const g of grupos.values()) for (const i of g) {
    if (Math.abs(v[i].z) > .999) continue; // las caras planas quedan planas
    s.set(0, 0, 0); for (const j of g) if (Math.abs(v[j].z) < .999 && v[i].dot(v[j]) > .8) s.add(v[j]); s.normalize(); n.setXYZ(i, s.x, s.y, s.z); }
  return g;
}
function rombo() { // envolvente de cuatro circulos: puntas cerradas a los lados, redondas arriba y abajo
  const pts = [], a = 3.12, ra = .22, b = 1.25, rb = .62, t = Math.PI / 2 - (Math.atan2(b, a) + Math.asin((rb - ra) / Math.hypot(a, b)));
  const arco = (x, y, r, i, f) => { for (let k = 0; k <= 72; k++) { const g = i + (f - i) * k / 72; pts.push(new T.Vector2(x + r * Math.cos(g), y + r * Math.sin(g))); } };
  arco(a, 0, ra, -t, t); arco(0, b, rb, t, Math.PI - t); arco(-a, 0, ra, Math.PI - t, Math.PI + t); arco(0, -b, rb, Math.PI + t, 2 * Math.PI - t);
  return new T.Shape(pts);
}
function ambiente(ren) { // luces de estudio para el reflejo del esmalte
  const s = new T.Scene(); s.background = new T.Color(.1, .1, .1);
  const l = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .97), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  l(9, 3, 0, 8, 3, 4); l(2, 9, -8, 1, 4, 2.6); l(2, 7, 8, 0, 3, 1.6); l(14, 5, 0, -8, 0, .15);
  const g = new T.PMREMGenerator(ren), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}

export async function crear(lienzo, d) {
  const ren = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  ren.toneMapping = T.NoToneMapping;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .02, 120);
  esc.environment = ambiente(ren); esc.environmentIntensity = .55; esc.add(new T.AmbientLight(0xffffff, 2.02));
  const sol = new T.DirectionalLight(0xffffff, .95); sol.position.set(-4, 6, 9); esc.add(sol);
  const esmalte = c => new T.MeshPhysicalMaterial({ color: c, roughness: .6, specularIntensity: .5, clearcoat: .5, clearcoatRoughness: .42 });
  const cara = new T.MeshPhysicalMaterial({ color: CRUDO, roughness: .5, clearcoat: .4, clearcoatRoughness: .2, emissive: CRUDO, emissiveIntensity: 0 });
  const negro = esmalte(NEGRO), acero = new T.MeshStandardMaterial({ color: 0xb9b9b4, metalness: .9, roughness: .34 });
  const extr = (f, p, b = .03) => new T.ExtrudeGeometry(f, { depth: p, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 72 });

  const giro = new T.Group(); esc.add(giro);
  const L = letras(d), gLetras = suavizar(extr(L.formas, .05, .012));
  const lado = (color, atras) => {
    const g = new T.Group(), placa = new T.Mesh(extr(rombo(), .17, .05), esmalte(color));
    const ov = new T.Shape(aro(0, 0, 2.26, 1.17, 220));
    const o = new T.Mesh(extr(ov, .02, .015), cara); o.position.z = .2;
    const t = new T.Mesh(gLetras, negro); t.position.z = .235;
    g.add(placa, o, t); if (atras) g.rotation.y = Math.PI; giro.add(g);
  };
  lado(NARANJA); lado(AZUL, true);

  const disco = new T.Group(); disco.position.y = -2.93; esc.add(disco);
  const canto = new T.Mesh(new T.CylinderGeometry(.88, .88, .2, 96), esmalte(AZUL)); canto.rotation.x = Math.PI / 2; disco.add(canto);
  const tex = await new T.TextureLoader().loadAsync('img/sello-2k.webp'); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  for (const s of [0, 1]) { const m = new T.Mesh(new T.CircleGeometry(.88, 96), new T.MeshPhysicalMaterial({ map: tex, roughness: .5, clearcoat: .4, clearcoatRoughness: .2, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); m.position.z = s ? -.102 : .102; m.rotation.y = s * Math.PI; disco.add(m); }

  const cano = (r, y0, y1) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, y0 - y1, 40), acero); m.position.y = (y0 + y1) / 2; esc.add(m); };
  cano(.07, -1.8, -2.1); cano(.07, -3.78, -14);

  let W = 0, H = 0, D = 10, cy = 0, q = 0, listo = false, inicio = performance.now(), mx = 0, vx = 0, visto = true, cuadro = 0;
  const titulo = lienzo.parentNode.querySelector('h1'), pie = lienzo.parentNode.querySelector('.pie-inicio');
  // 4K como minimo en computadora; en celular, la resolucion nativa de la pantalla.
  // Si el equipo no sostiene 60 cuadros por segundo, baja de a un paso.
  let baja = 1, previo = 0, suma = 0, cuadros = 0;
  const nitidez = () => {
    const nativa = devicePixelRatio || 1;
    const meta = W < 820 ? Math.min(nativa, 3) : Math.min(Math.max(nativa, 3840 / W, 2160 / H), 4);
    return Math.max(Math.min(1, meta), meta * baja);
  };
  const vigilar = t => {
    const d = t - previo; previo = t;
    if (t - inicio < 2600 || d > 120) { suma = cuadros = 0; return; }
    suma += d;
    if (++cuadros < 50) return;
    if (suma / cuadros > 19 && baja > .3) { baja *= .8; ren.setPixelRatio(nitidez()); }
    suma = cuadros = 0;
  };
  const medir = () => {
    W = lienzo.clientWidth; H = lienzo.clientHeight; if (!W) return;
    ren.setPixelRatio(nitidez()); ren.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    // el conjunto (rombo + sello) entra entre la barra y el titulo
    const alto = titulo.offsetTop + (W < 820 ? 0 : titulo.offsetHeight * .22), arriba = W < 820 ? 84 : 44;
    const px = Math.min((alto - arriba) / 5.75, W * (W < 820 ? .92 : .6) / 6.7);
    D = H / (2 * Math.tan(cam.fov * Math.PI / 360) * px);
    const centro = arriba + (alto - arriba) / 2; cy = -.98 + (centro - H / 2) / px;
    pedir();
  };
  const mover = new T.Vector3(), mira = new T.Vector3();
  function pintar(t) {
    cuadro = 0; if (q >= 1 || !visto || !W) { previo = 0; return; }
    vigilar(t);
    const e = corta((t - inicio) / 2200), ent = 1 - Math.pow(1 - e, 4);
    vx += (mx - vx) * .06;
    const vaiven = Math.sin((t - inicio) / 2600) * .13;
    const g = suave(corta(q / .62)), reposo = -.42 + vaiven + vx * .22;
    giro.rotation.y = (1 - g) * (reposo - (1 - ent) * Math.PI * 2) + g * Math.PI * 2;
    disco.rotation.y = -.3 - vaiven * 1.6 + (1 - ent) * 5 - q * 7;
    const z = suave(corta((q - .2) / .72)), F = Math.tan(cam.fov * Math.PI / 360);
    const fin = .285 + L.r * .8 / (F * Math.hypot(1, cam.aspect));
    const dist = .285 + (D - .285) * Math.pow((fin - .285) / (D - .285), z), k = suave(corta((q - .12) / .45));
    mira.set(L.o.x * k, cy + (L.o.y - cy) * k, 0); mover.set(mira.x, mira.y, dist);
    cam.position.copy(mover); cam.lookAt(mira);
    cam.near = Math.max(.02, (dist - 3.8) * .9); cam.updateProjectionMatrix(); // mas precision de lejos
    const v = suave(corta((q - .55) / .3)); cara.color.setHex(CRUDO).multiplyScalar(1 - v); cara.emissiveIntensity = v; cara.clearcoat = .4 * (1 - v); cara.envMapIntensity = 1 - v; cara.specularIntensity = 1 - v;
    ren.render(esc, cam);
    if (!listo) { listo = true; }
    pedir();
  }
  const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(pintar); };
  addEventListener('resize', medir);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mx = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  document.addEventListener('visibilitychange', () => { visto = !document.hidden; if (visto) pedir(); });
  document.fonts.ready.then(medir);
  const seccionDia = document.querySelector('.dia .fijo');
  return {
    medir,
    avance(n) {
      q = n; const s = corta(1 - n / .22);
      titulo.style.opacity = pie.style.opacity = s; titulo.style.transform = `translateY(${(1 - s) * 40}px)`;
      seccionDia.style.opacity = suave(corta((n - .9) / .1)); lienzo.style.visibility = n >= 1 ? 'hidden' : '';
      pedir();
    }, _: { ren, cam, giro }
  };
}
