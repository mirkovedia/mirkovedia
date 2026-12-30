// La portada: la ciudad de los anillos completa. El año da una vuelta entera y cada proyecto pasa por adelante.
import { T, RoundedBoxGeometry, TAU, azar, cartel, estudio, frac, inout, letras, mancha, materialCasas, mezcla, rad, rebote, rotulo, suave, tope } from './comun.js';

export const DURA = 16;
const VENTANA = 352; // grados que ocupan los meses; el resto es el portal de "hoy"

export function crear(tema, { ancho, alto, datos, idioma = 'es', hoy }) {
  const N = tema.noche, E = estudio({ ancho, alto, tema, fov: 28.4, tono: N ? 'aces' : 'neutro', bloom: N ? [0.24, 0.36, 1.0] : null, ao: { radio: 26, fuerza: N ? 1 : 1.35, mezcla: N ? 0.7 : 1 }, borde: 0.075, blur: 5.5, foco: 0.47, nitido: 0.27, exposicion: N ? 1.15 : 0.92, sat: N ? 1.12 : 1.04, sombra: 680, ambiente: N ? 0.4 : 0.5, luz: N ? { pos: [-620, 700, 260], fuerza: 2.3, hemi: 0.95 } : { pos: [-560, 820, 420], fuerza: 2.9, hemi: 1.15 } });
  const { escena, camara } = E, disco = new T.Group(), rnd = azar(2027); escena.add(disco);
  const est = (color, x = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...x });

  // Tiempo -> ángulo. Hoy queda en 0 y el año avanza en contra de las agujas del reloj.
  // Muestra doce meses. Si en ese tiempo hay pocos proyectos, mira más atrás para no quedar vacío.
  const desdeHace = (m) => Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - m, hoy.getUTCDate()), fin = desdeHace(0);
  const meses = [12, 18, 24].find((m) => datos.proyectos.filter((p) => Date.parse(p.hasta) >= desdeHace(m)).length >= 8) ?? 36, ini = desdeHace(meses), cada = Math.ceil(meses / 12);
  const ang = (ms) => rad((360 - VENTANA) / 2 + ((ms - ini) / (fin - ini)) * VENTANA), en = (r, a, y = 0) => [r * Math.sin(a), y, r * Math.cos(a)];

  // Anillos, de adentro hacia afuera: radios de cada carril de proyectos y de las avenidas.
  const RING = { juegos: [206], web3: [268], ia: [330, 354], negocios: [416, 440, 464] }, AV = [176, 237, 299, 385, 495], BORDE = 585;
  const P = datos.proyectos.map((p) => ({ ...p, a1: ang(Math.max(Date.parse(p.desde), ini)), a2: ang(Math.min(Date.parse(p.hasta), fin)) })).filter((p) => Date.parse(p.hasta) >= ini);
  for (const [id, radios] of Object.entries(RING)) { const usado = radios.map(() => []); for (const p of P.filter((q) => q.anillo === id).sort((a, b) => b.a2 - b.a1 - (a.a2 - a.a1))) { const g = 26 / radios[0]; let c = usado.findIndex((l) => l.every(([x, y]) => p.a2 + g < x || p.a1 - g > y)); if (c < 0) c = usado.length - 1; usado[c].push([p.a1, p.a2]); p.r = radios[radios.length - 1 - c]; } }

  // Suelo.
  const base = new T.Mesh(new T.CylinderGeometry(BORDE, BORDE - 10, 30, 200), [est(N ? 0x0f1a14 : 0xb9cfc0), est(tema.suelo, { roughness: 0.95 }), est(0x222222)]); base.position.y = -15; base.receiveShadow = true; disco.add(base);
  const anillo = (r, w, color, y = 0.5, x = {}) => { const m = new T.Mesh(new T.RingGeometry(r - w / 2, r + w / 2, 220), est(color, { roughness: 0.92, ...x })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; disco.add(m); return m; };
  // Una calle por mes, o una cada dos o tres si se muestra más de un año.
  const calles = [], rotulos = []; for (let k = -meses; k <= 0; k++) {
    const ms = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + k, 1), sig = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + k + 1, 1), d = new Date(ms); if (sig <= ini || d.getUTCMonth() % cada) continue;
    if (ms > ini && ms < fin) calles.push({ a: ang(ms) }); rotulos.push({ d, a1: ang(Math.max(ms, ini)), a2: ang(Math.min(sig, fin)) });
  }
  AV.forEach((r) => { anillo(r, 23, tema.calle, 0.8); const n = Math.round((TAU * r) / 17); const m = new T.InstancedMesh(new T.PlaneGeometry(7, 1.1), new T.MeshBasicMaterial({ color: tema.raya }), n), o = new T.Object3D(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; o.position.set(...en(r, a, 1.3)); o.rotation.set(-Math.PI / 2, 0, a, 'YXZ'); o.rotation.set(-Math.PI / 2, 0, 0); o.quaternion.setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } disco.add(m); });
  for (const { a } of calles) { const m = new T.Mesh(new T.PlaneGeometry(9, AV[4] - AV[0]), est(tema.calle, { roughness: 0.92 })); m.rotation.set(-Math.PI / 2, 0, a, 'YXZ'); m.quaternion.setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))); m.position.set(...en((AV[4] + AV[0]) / 2, a, 0.7)); m.receiveShadow = true; disco.add(m); }
  anillo(150, 5, tema.verde, 1, { emissive: tema.verde, emissiveIntensity: N ? 0.9 : 0.15 }); anillo(BORDE - 3, 5, tema.verde, 0.6, { emissive: tema.verde, emissiveIntensity: N ? 1.2 : 0.2 });
  anillo(AV[4] + 13, 1.6, tema.neon, 1, { emissive: tema.neon, emissiveIntensity: N ? 0.8 : 0.1 });
  const halo = new T.Mesh(new T.PlaneGeometry(2300, 2300), new T.MeshBasicMaterial({ map: mancha(N ? '#1f9a4e' : '#5f8f70', N ? 0.34 : 0.5), transparent: true, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = -60; halo.userData.sinSombra = true; escena.add(halo);

  // Los meses, escritos en el borde como en un dial. Un mes que recién empieza se queda sin nombre para no pisar a los demás.
  const NOMBRES = { es: 'ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC', en: 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC' }[idioma].split(' ');
  for (const { d, a1, a2 } of rotulos) {
    const e = 0.42, md = (a1 + a2) / 2, entra = (q) => { const w = q.w * e; return w < (a2 - a1) * 545 * cada && Math.min(md, TAU - md) > rad(4) + w / 2 / 545; };
    const q = [d.getUTCMonth() ? '' : ` ${d.getUTCFullYear()}`, ''].map((a) => rotulo(NOMBRES[d.getUTCMonth()] + a, N ? '#a9f5c1' : '#0b5c2a')).find(entra); if (!q) continue;
    const m = new T.Mesh(new T.PlaneGeometry(q.w * e, q.h * e), new T.MeshBasicMaterial({ map: q.t, transparent: true, toneMapped: false })); m.quaternion.setFromEuler(new T.Euler(0, md, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))); m.position.set(...en(545, md, 1.2)); disco.add(m);
  }

  // La ciudad: edificios, árboles y toborochis en los carriles libres.
  const casas = [], arboles = [], ocupa = (r, a, m) => P.some((p) => Math.abs(p.r - r) < 21 && a > p.a1 - (15 + m) / r && a < p.a2 + (15 + m) / r) || calles.some((c) => Math.abs(((a - c.a + Math.PI * 3) % TAU) - Math.PI) * r < 7 + m) || Math.min(a, TAU - a) * r < 16 + m;
  const LAN = [206, 268, 319, 342, 365, 405, 428, 451, 474]; for (const r of LAN) for (let a = 0.01; a < TAU - 0.01; ) {
    const w = 9 + rnd() * 13, da = (w + 3 + rnd() * 3) / r, m = a + w / 2 / r; a += da; if (ocupa(r, m, w / 2)) continue;
    if (rnd() < 0.2) { for (let k = 0; k < 2; k++) arboles.push([r + (rnd() - 0.5) * 12, m + ((k - 0.5) * 8) / r, 0.75 + rnd() * 0.6, rnd() < 0.24]); continue; }
    const f = 11 + rnd() * 7, torre = rnd(); casas.push({ r: r + (rnd() - 0.5) * 3, a: m, w, f, h: 6 + rnd() * 12 + (torre > 0.93 ? 24 + rnd() * 20 : torre > 0.8 ? 10 + rnd() * 10 : 0), c: tema.casa[Math.floor(rnd() * 3)], v: torre > 0.93 && rnd() < 0.5 });
  }
  const gC = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), materialCasas(tema), casas.length), techo = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), est(0xffffff), casas.length), col = new T.Color(); gC.castShadow = gC.receiveShadow = techo.castShadow = techo.receiveShadow = true;
  casas.forEach((c, i) => { gC.setColorAt(i, col.set(c.v ? (N ? 0x1c6a38 : 0x2fae5c) : c.c)); techo.setColorAt(i, col.set(c.v ? (N ? 0x2a9a52 : 0x47c676) : N ? new T.Color(c.c).multiplyScalar(1.35) : 0xffffff)); }); disco.add(gC, techo);
  const tronco = new T.InstancedMesh(new T.CylinderGeometry(0.7, 1.1, 6, 6), est(N ? 0x3a2f26 : 0x9a7455), arboles.length), copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), est(0xffffff, { roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0 }), arboles.length); [tronco, copa].forEach((m) => { m.castShadow = m.receiveShadow = true; disco.add(m); });
  arboles.forEach(([, , , f], i) => copa.setColorAt(i, col.set(f ? tema.flor : tema.arbol)));

  // Los proyectos: bloques curvos que se levantan al pasar por adelante.
  const sector = (r, w, a1, a2) => { const s = new T.Shape(), k = w / 2, n = Math.max(2, Math.ceil((a2 - a1) / 0.03)), pt = (R, a) => [R * Math.sin(a), -R * Math.cos(a)]; const pts = []; for (let i = 0; i <= n; i++) pts.push(pt(r + k, a1 + ((a2 - a1) * i) / n)); const [cx2, cy2] = pt(r, a2), [cx1, cy1] = pt(r, a1); for (let i = 1; i < 9; i++) { const t = (i / 9) * Math.PI, d = [Math.sin(a2), -Math.cos(a2)], g = [Math.cos(a2), Math.sin(a2)]; pts.push([cx2 + k * (d[0] * Math.cos(t) + g[0] * Math.sin(t)), cy2 + k * (d[1] * Math.cos(t) + g[1] * Math.sin(t))]); } for (let i = n; i >= 0; i--) pts.push(pt(r - k, a1 + ((a2 - a1) * i) / n)); for (let i = 1; i < 9; i++) { const t = (i / 9) * Math.PI, d = [Math.sin(a1), -Math.cos(a1)], g = [Math.cos(a1), Math.sin(a1)]; pts.push([cx1 - k * (d[0] * Math.cos(t) + g[0] * Math.sin(t)), cy1 - k * (d[1] * Math.cos(t) + g[1] * Math.sin(t))]); } s.setFromPoints(pts.map(([x, y]) => new T.Vector2(x, y))); return s; };
  const carteles = new T.Group(); escena.add(carteles);
  P.forEach((p, i) => {
    const corto = p.a2 - p.a1 < 0.03, m = (p.a1 + p.a2) / 2, a1 = corto ? m - 0.004 : p.a1, a2 = corto ? m + 0.004 : p.a2, w = 21, tono = p.commits >= 100 ? 3 : p.commits >= 30 ? 2 : p.commits >= 10 ? 1 : 0;
    p.h = 13 + 21 * Math.sqrt(Math.min(p.commits, 200) / 200); p.m = m;
    const cara = N ? [0x118238, 0x169a45, 0x1cb653, 0x27d468][tono] : [0x7fd89b, 0x43bf6c, 0x1f9d4b, 0x0e7434][tono], g = new T.ExtrudeGeometry(sector(p.r, w - 2, a1, a2), { depth: 1, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-Math.PI / 2);
    const mt = est(cara, { roughness: 0.32, emissive: cara, emissiveIntensity: N ? 0.3 : 0.04 }), ml = est(new T.Color(cara).multiplyScalar(N ? 0.42 : 0.72), { roughness: 0.4, emissive: cara, emissiveIntensity: N ? 0.16 : 0 }); p.malla = new T.Mesh(g, [mt, ml]); p.malla.castShadow = p.malla.receiveShadow = true; p.mt = mt; p.ml = ml; disco.add(p.malla);
    // Filo de luz en el techo.
    const filo = new T.Mesh(new T.ExtrudeGeometry(sector(p.r, 5, a1 + (corto ? 0 : 0.012), a2 - (corto ? 0 : 0.012)), { depth: 0.8, bevelEnabled: false }), new T.MeshBasicMaterial({ color: N ? 0xeafff0 : 0xffffff, transparent: true, opacity: N ? 0.85 : 0.5 })); filo.geometry.rotateX(-Math.PI / 2); p.filo = filo; disco.add(filo);
    const q = cartel(p.nombre, { colores: [tema.senal, tema.senal2], alto: 92, fuente: 54, relleno: 32, borde: 5, radio: 20 }), e = 0.36, s = new T.Mesh(new T.PlaneGeometry(q.w * e, q.h * e), new T.MeshBasicMaterial({ map: q.t, transparent: true, toneMapped: false, alphaTest: 0.35 })); s.renderOrder = 5; p.cartel = s; p.palo = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 1, 6), est(N ? 0xb9d6c6 : 0x5f7a69, { metalness: 0.5, roughness: 0.4 })); p.palo.castShadow = true; carteles.add(s, p.palo); p.ancho = q.w * e;
  });

  // Tráfico: cada auto da vueltas enteras por ciclo, así la animación empalma.
  const autos = []; AV.forEach((r, i) => { for (const dir of [1, -1]) { const n = Math.round(r / 34), v = dir * (i < 2 ? 2 : 1), off = rnd(); for (let k = 0; k < n; k++) autos.push({ r: r + dir * 5.4, a: ((k + off + (rnd() - 0.5) * 0.55) / n) * TAU, v, dir, c: [0xffffff, 0x20262b, tema.acento, 0x1f9d4b, 0xe8efe9, 0xd84b3c][Math.floor(rnd() * 6)] }); } });
  const cuerpo = new T.InstancedMesh(new RoundedBoxGeometry(11, 3.4, 5.4, 2, 1.3), est(0xffffff, { roughness: 0.3, metalness: 0.2 }), autos.length), cabina = new T.InstancedMesh(new RoundedBoxGeometry(5.6, 2.8, 4.7, 2, 1.1), est(0x1a2420, { roughness: 0.15, metalness: 0.4 }), autos.length); cuerpo.castShadow = cabina.castShadow = true; autos.forEach((x, i) => cuerpo.setColorAt(i, col.set(x.c))); disco.add(cuerpo, cabina);
  const luzG = new T.PlaneGeometry(1, 1), faro = N ? new T.InstancedMesh(luzG, new T.MeshBasicMaterial({ map: mancha('#fff6dc', 1), transparent: true, blending: T.AdditiveBlending, depthWrite: false }), autos.length * 2) : null; if (faro) { faro.userData.sinSombra = true; disco.add(faro); }
  // Estelas de luz sobre las avenidas.
  const estelas = []; if (N) AV.forEach((r) => { for (const dir of [1, -1]) { const mios = autos.filter((x) => Math.abs(x.r - (r + dir * 5.4)) < 0.1), u = { cab: { value: mios.map((x) => x.a).concat(Array(24).fill(-99)).slice(0, 24) }, num: { value: mios.length }, dir: { value: dir }, color: { value: new T.Color(dir > 0 ? 0xffe9b8 : 0xff8a2a) } }; const m = new T.Mesh(new T.RingGeometry(r + dir * 5.4 - 2, r + dir * 5.4 + 2, 260), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float cab[24]; uniform int num; uniform float dir; uniform vec3 color; varying vec2 p; void main(){ float a = atan(p.x, -p.y), s = 0.0; for (int i = 0; i < 24; i++) { if (i >= num) break; float d = mod((cab[i] - a) * dir, ${TAU}); s += exp(-d * ${(r / 21).toFixed(2)}); } gl_FragColor = vec4(color * s * 1.5, min(1.0, s)); }` })); m.rotation.x = -Math.PI / 2; m.position.y = 2.2; m.userData.sinSombra = true; disco.add(m); estelas.push({ u, mios }); } });

  // Portal de hoy.
  { const g = new T.Group(), mv = est(tema.neon, { emissive: tema.neon, emissiveIntensity: N ? 1.3 : 0.35, roughness: 0.3 }); const t = new T.Mesh(new T.BoxGeometry(3, 3, AV[4] - 150), mv); t.position.set(0, 1.5, (AV[4] + 165) / 2); g.add(t); disco.add(g); const q = rotulo(idioma === 'en' ? 'TODAY' : 'HOY', N ? '#5dff96' : '#1fa04a', { f: 100 }), e = 0.27, m = new T.Mesh(new T.PlaneGeometry(q.w * e, q.h * e), new T.MeshBasicMaterial({ map: q.t, transparent: true, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 1.4, 528); disco.add(m); }

  // El nombre, en la plaza.
  const mate = N ? [new T.MeshPhysicalMaterial({ color: 0xf2fff6, emissive: 0xd5ffe4, emissiveIntensity: 0.25, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }), new T.MeshPhysicalMaterial({ color: 0x12a04a, emissive: 0x0f8a3e, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.25, clearcoat: 1 })] : [new T.MeshPhysicalMaterial({ color: 0x0d8f3f, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.8 }), new T.MeshPhysicalMaterial({ color: 0x07461f, roughness: 0.3, clearcoat: 1, envMapIntensity: 0.7 })];
  const nombre = new T.Group(), l1 = letras('Mirko', 118, { fondo: 30, bisel: 2.2, aire: 1.5, materiales: mate }), l2 = letras('Baron Vedia', 118, { fondo: 30, bisel: 2.2, aire: 1.5, materiales: mate }); l1.position.y = 158; l2.position.y = 58; nombre.add(l1, l2); escena.add(nombre); const todas = [...l1.children, ...l2.children];
  const foco = N ? new T.PointLight(0x5dff96, 26000, 520, 1.9) : null; if (foco) { foco.position.set(0, 34, 60); escena.add(foco); }
  // Fuente: chorros de agua alrededor de la plaza.
  const GOTAS = 420, gotas = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), est(N ? 0xbfffd6 : 0xdff6ff, { emissive: N ? 0x7dffab : 0xbfeaff, emissiveIntensity: N ? 1.1 : 0.25, roughness: 0.2 }), GOTAS); disco.add(gotas); const gt = Array.from({ length: GOTAS }, (_, i) => ({ a: (Math.floor(i / 14) / 30) * TAU, f: (i % 14) / 14, s: 0.8 + rnd() * 0.7 }));
  // Avión.
  const avion = new T.Group(), mA = est(0xffffff, { roughness: 0.35 }), mV = est(tema.verde, { roughness: 0.35 }); { const f = new T.Mesh(new T.CapsuleGeometry(3.6, 26, 6, 14), mA); f.rotation.z = Math.PI / 2; const al = new T.Mesh(new RoundedBoxGeometry(9, 1.2, 46, 2, 0.6), mA), co = new T.Mesh(new RoundedBoxGeometry(5.5, 1, 17, 2, 0.5), mA), ti = new T.Mesh(new RoundedBoxGeometry(6, 9, 1.2, 2, 0.6), mV); al.position.set(1, -0.6, 0); co.position.set(-14.5, 1.4, 0); ti.position.set(-15, 5.5, 0); avion.add(f, al, co, ti); avion.traverse((o) => { o.castShadow = true; }); avion.scale.setScalar(1.35); escena.add(avion); }
  const balizas = N ? [[1, 0, 31, '#ff5a4d'], [1, 0, -31, '#7dffab'], [-20, 8, 0, '#ffffff']].map(([x, y, z, c]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: mancha(c, 1), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.position.set(x / 1.35, y / 1.35, z / 1.35); s.scale.setScalar(16); avion.add(s); return s; }) : [];
  // Nubes de día y luciérnagas de noche.
  const nubes = []; if (!N) for (let k = 0; k < 7; k++) { const g = new T.Group(), mN = est(0xffffff, { roughness: 1 }); for (let j = 0; j < 5; j++) { const s = new T.Mesh(new T.IcosahedronGeometry(9 + rnd() * 9, 3), mN); s.position.set((j - 2) * 13, rnd() * 7, (rnd() - 0.5) * 12); s.scale.y = 0.72; s.castShadow = true; g.add(s); } g.userData = { a: (k / 7) * TAU, r: 500 + rnd() * 110, y: 150 + rnd() * 50 }; escena.add(g); nubes.push(g); }
  const chispas = []; if (N) { const t = mancha('#8dffb4', 1); for (let k = 0; k < 90; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.userData = { a: rnd() * TAU, r: 120 + rnd() * 480, y: rnd(), f: rnd(), t: 3 + rnd() * 6 }; escena.add(s); chispas.push(s); } }

  const o = new T.Object3D(), q = new T.Quaternion(), qx = new T.Quaternion(), v = new T.Vector3(), Y = new T.Vector3(0, 1, 0), GIRO0 = rad(20);
  // La cámara baja a ras de la ciudad, rodea la maqueta y vuelve a subir.
  const mirar = (w) => { const el = rad(27.5 - 7.5 * Math.cos(w)), az = rad(13) * Math.sin(w), lejos = 1505 - 80 * Math.cos(w), my = 20 * Math.cos(w) - 8, mz = 84; camara.position.set(lejos * Math.cos(el) * Math.sin(az), my + lejos * Math.sin(el), mz + lejos * Math.cos(el) * Math.cos(az)); camara.lookAt(16 * Math.sin(w), my, mz); camara.updateMatrixWorld(); };
  // Dónde está el cartel de un proyecto: crece y se acerca cuando pasa por adelante.
  const sitio = (p, w, piso) => { const a = p.m + GIRO0 - w, g = Math.atan2(Math.sin(a), Math.cos(a)), cerca = Math.exp(-((g / 0.3) ** 2)), e = 0.6 + 0.62 * cerca, h = p.h * (1 + 0.55 * cerca); return { a, cerca, e, h, y: h + 16 + piso * 22 + 12 * cerca + 16 * e }; };
  // Reparte los carteles en alturas: prueba todas en la vuelta completa y se queda con la que menos se tapa.
  { const M = 40, vistas = Array.from({ length: M }, (_, k) => { const w = (TAU * k) / M; mirar(w); return { w, vp: new T.Matrix4().multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse), q: camara.quaternion.clone() }; });
    const caja = (p, piso, { w, vp, q: giroC }) => { const c = sitio(p, w, piso); if (c.cerca < 0.02) return null; const u = v.set(0, 0, 1).applyQuaternion(giroC).multiplyScalar(26 * c.cerca).add(o.position.set(...en(p.r, c.a, c.y))), z = vp.elements[3] * u.x + vp.elements[7] * u.y + vp.elements[11] * u.z + vp.elements[15], k = (camara.projectionMatrix.elements[5] * alto) / 2 / z, n = u.applyMatrix4(vp); return { x: (n.x * ancho) / 2, y: (n.y * alto) / 2, a: (p.ancho / 2) * c.e * k + 3, b: 16.6 * c.e * k + 2.5, cerca: c.cerca }; };
    const titulo = vistas.map(({ vp }) => { const l = [[-250, 52], [250, 52], [0, 150]].map(([x, y]) => new T.Vector3(x, y, 15).applyMatrix4(vp)); return { x: 0, a: (l[1].x * ancho) / 2, y: ((Math.min(l[0].y, l[1].y) + l[2].y) * alto) / 4, b: ((l[2].y - Math.min(l[0].y, l[1].y)) * alto) / 4 }; });
    const tapa = (a, b) => Math.max(0, Math.min(a.x + a.a, b.x + b.a) - Math.max(a.x - a.a, b.x - b.a)) * Math.max(0, Math.min(a.y + a.b, b.y + b.b) - Math.max(a.y - a.b, b.y - b.b));
    const cajas = P.map((p) => Array.from({ length: 7 }, (_, piso) => vistas.map((vi) => caja(p, piso, vi)))); P.forEach((p) => { p.piso = 0; });
    const costo = (i, piso) => { let c = piso * 260; vistas.forEach((_, k) => { const a = cajas[i][piso][k]; if (!a) return; c += 4 * a.cerca * tapa(a, titulo[k]); P.forEach((q, j) => { const b = j !== i && cajas[j][q.piso][k]; if (b) c += Math.max(a.cerca, b.cerca) * tapa(a, b); }); }); return c; };
    let mejor = null; const sorteo = azar(99);
    for (let intento = 0; intento < 40; intento++) {
      P.forEach((p) => { p.piso = intento ? Math.floor(sorteo() * 5) : 0; });
      for (let vuelta = 0; vuelta < 6; vuelta++) P.forEach((p, i) => { let m = p.piso, c = costo(i, m); for (let k = 0; k < 7; k++) { const d = costo(i, k); if (d < c - 1e-6) { c = d; m = k; } } p.piso = m; });
      const total = P.reduce((c, p, i) => c + costo(i, p.piso), 0); if (!mejor || total < mejor.total) mejor = { total, pisos: P.map((p) => p.piso) };
    }
    P.forEach((p, i) => { p.piso = mejor.pisos[i]; });
  }
  function cuadro(t) {
    const w = TAU * t, giro = GIRO0 - w; disco.rotation.y = giro;
    mirar(w);
    // La ola que sale de la plaza y levanta los edificios.
    const ola = (r) => { let s = 0; for (const f of [0, 0.5]) { const d = r - 120 - frac(t + f + 0.02) * 1150; s += Math.exp(-((d / 34) ** 2)); } return s; };
    casas.forEach((c, i) => { const s = ola(c.r), h = c.h * (1 + 0.55 * s), b = 7 * s; q.setFromAxisAngle(Y, c.a); v.set(...en(c.r, c.a, b + h / 2)); o.position.copy(v); o.quaternion.copy(q); o.scale.set(c.w, h, c.f); o.updateMatrix(); gC.setMatrixAt(i, o.matrix); o.position.y = b + h + 0.5; o.scale.set(c.w + 0.8, 1.1, c.f + 0.8); o.updateMatrix(); techo.setMatrixAt(i, o.matrix); }); gC.instanceMatrix.needsUpdate = techo.instanceMatrix.needsUpdate = true;
    arboles.forEach(([r, a, e], i) => { const s = ola(r) * 7; o.quaternion.identity(); o.scale.setScalar(e); o.position.set(...en(r, a, s + 3 * e)); o.updateMatrix(); tronco.setMatrixAt(i, o.matrix); o.position.y = s + 8.6 * e; o.scale.set(5 * e, 5.4 * e, 5 * e); o.updateMatrix(); copa.setMatrixAt(i, o.matrix); }); tronco.instanceMatrix.needsUpdate = copa.instanceMatrix.needsUpdate = true;
    // Cada proyecto se levanta y su cartel crece cuando pasa por adelante.
    P.forEach((p) => {
      const S = sitio(p, w, p.piso), { a, cerca, e } = S, s = ola(p.r), h = S.h + 7 * s, y = S.y + 7 * s; p.malla.scale.y = h; p.malla.position.y = 0.6; p.filo.position.y = h + 0.7; p.mt.emissiveIntensity = N ? 0.22 + 0.42 * cerca + s * 0.4 : 0.04 + 0.12 * cerca;
      p.cartel.position.set(...en(p.r, a, y)).add(v.set(0, 0, 1).applyQuaternion(camara.quaternion).multiplyScalar(26 * cerca)); p.cartel.renderOrder = 5 + Math.round(cerca * 10); p.cartel.material.depthTest = cerca < 0.2; p.cartel.quaternion.copy(camara.quaternion); p.cartel.scale.setScalar(e); const alto = y - 15 * e - h; p.palo.scale.y = alto; p.palo.position.set(...en(p.r, a, h + alto / 2)).add(v.set(0, 0, -1).applyQuaternion(camara.quaternion).multiplyScalar(1.5));
    });
    autos.forEach((x, i) => { const a = x.a + x.v * w; q.setFromAxisAngle(Y, a); o.quaternion.copy(q); if (x.dir < 0) o.quaternion.multiply(qx.setFromAxisAngle(Y, Math.PI)); o.scale.setScalar(1); o.position.set(...en(x.r, a, 3.4)); o.updateMatrix(); cuerpo.setMatrixAt(i, o.matrix); o.position.y = 5.8; o.updateMatrix(); cabina.setMatrixAt(i, o.matrix);
      if (faro) for (const k of [0, 1]) { o.quaternion.setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)); o.position.set(...en(x.r, a + (x.dir * (k ? 13 : 6.5)) / x.r, k ? 1.9 : 3.6)); o.scale.setScalar(k ? 26 : 11); o.updateMatrix(); faro.setMatrixAt(i * 2 + k, o.matrix); } }); cuerpo.instanceMatrix.needsUpdate = cabina.instanceMatrix.needsUpdate = true; if (faro) faro.instanceMatrix.needsUpdate = true;
    estelas.forEach(({ u, mios }) => mios.forEach((x, i) => { u.cab.value[i] = x.a + x.v * w; }));
    // Las letras flotan y, una vez por vuelta, giran en cadena.
    todas.forEach((m, i) => { const k = tope((frac(t + 0.42) * DURA - 1 - i * 0.13) / 1.15), sube = Math.sin(k * Math.PI); m.rotation.y = TAU * inout(k); m.position.y = 26 * sube + 3.2 * Math.sin(w * 3 - i * 0.55); });
    gt.forEach((x, i) => { const f = frac(t * 9 + x.f), r = 138 - 58 * f, y = 4 * 46 * f * (1 - f); o.quaternion.identity(); o.position.set(...en(r, x.a, 1 + y)); o.scale.setScalar(x.s * (1 - 0.5 * f)); o.updateMatrix(); gotas.setMatrixAt(i, o.matrix); }); gotas.instanceMatrix.needsUpdate = true;
    { const a = w * 1 + 2.4, r = 430, y = 236 + 22 * Math.sin(w * 2); avion.position.set(r * Math.sin(a), y, r * Math.cos(a)); avion.rotation.set(0, a, 0); avion.rotateX(-0.42); balizas.forEach((s, i) => { s.material.opacity = frac(t * 16 + i * 0.33) < 0.5 ? 1 : 0.15; }); }
    nubes.forEach((g) => { const a = g.userData.a + w, z = Math.cos(a); g.position.set(g.userData.r * Math.sin(a), g.userData.y, g.userData.r * z); g.scale.setScalar(Math.max(0.001, 1 - suave(-0.1, 0.45, z))); });
    chispas.forEach((s) => { const d = s.userData, y = frac(d.y + t * 2), a = d.a - w; s.position.set(d.r * Math.sin(a), 8 + y * 190, d.r * Math.cos(a)); s.material.opacity = Math.sin(y * Math.PI) * 0.8; s.scale.setScalar(d.t); });
    E.comp.render();
  }
  return { cuadro, lienzo: E.lienzo, E };
}
