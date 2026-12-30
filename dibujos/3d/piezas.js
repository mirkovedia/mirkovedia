// Piezas que comparten las escenas de los proyectos: plataforma, tráfico, chispas, carteles y árboles.
import { T, RoundedBoxGeometry, TAU, azar, cartel, estudio, frac, mancha, rad, rotulo } from './comun.js';
export * from './comun.js';

export const mat = (color, x = {}) => new T.MeshStandardMaterial({ color, roughness: 0.6, ...x });
export const brillante = (color, x = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, ...x });
export function malla(geo, material, [x, y, z] = [0, 0, 0], padre, rot) { const m = new T.Mesh(geo, material); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; padre?.add(m); return m; }
export const cubo = (w, h, d, r = 2) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const en = (r, a, y = 0) => [r * Math.sin(a), y, r * Math.cos(a)];
export const piso = (m, a = 0) => { m.quaternion.setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))); return m; };

export function diorama(tema, { ancho, alto, R = 205, via = true, autos = 5, semilla = 5, dist = 735, elev = 27, mira = [0, 42, 0], vaiven = 15, ...op }) {
  const N = tema.noche, E = estudio({ ancho, alto, tema, fov: 26, tono: N ? 'aces' : 'neutro', bloom: N ? [0.26, 0.4, 1.0] : null, ao: { radio: 16, fuerza: N ? 1 : 1.3, mezcla: N ? 0.7 : 1 }, borde: 0.07, exposicion: N ? 1.15 : 0.92, sat: N ? 1.12 : 1.04, sombra: 330, mapa: 2048, ambiente: N ? 0.42 : 0.5, luz: N ? { pos: [-330, 460, 260], fuerza: 2.4, hemi: 1 } : { pos: [-300, 480, 330], fuerza: 2.9, hemi: 1.15 }, ...op });
  const g = new T.Group(); E.escena.add(g); E.g = g;
  const base = malla(new T.CylinderGeometry(R, R - 5, 18, 160), [mat(N ? 0x0f1a14 : 0xb9cfc0), mat(tema.suelo, { roughness: 0.95 }), mat(0x222222)], [0, -9, 0], g); base.castShadow = false;
  E.aro = (r, w, color, i = N ? 1.1 : 0.18, y = 0.5) => { const m = malla(new T.RingGeometry(r - w / 2, r + w / 2, 160), mat(color, { emissive: color, emissiveIntensity: i, roughness: 0.9 }), [0, y, 0], g, [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; };
  E.aro(R - 1.6, 3, tema.verde);
  const halo = malla(new T.PlaneGeometry(R * 4.4, R * 4.4), new T.MeshBasicMaterial({ map: mancha(N ? '#1f9a4e' : '#5f8f70', N ? 0.36 : 0.5), transparent: true, depthWrite: false }), [0, -30, 0], E.escena, [-Math.PI / 2, 0, 0]); halo.castShadow = halo.receiveShadow = false; halo.userData.sinSombra = true;
  const ruedan = [];
  if (via) {
    const r = R - 21, n = Math.round((TAU * r) / 13); const v = malla(new T.RingGeometry(r - 11, r + 11, 160), mat(tema.calle, { roughness: 0.92 }), [0, 0.3, 0], g, [-Math.PI / 2, 0, 0]); v.castShadow = false; E.via = r;
    const l = new T.InstancedMesh(new T.PlaneGeometry(5.4, 0.9), new T.MeshBasicMaterial({ color: tema.raya }), n), o = new T.Object3D(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; o.position.set(...en(r, a, 0.7)); piso(o, a); o.updateMatrix(); l.setMatrixAt(i, o.matrix); } g.add(l);
    const rnd = azar(semilla), col = [0xffffff, tema.acento, 0x20262b, 0x1f9d4b, 0xd84b3c]; for (let i = 0; i < autos; i++) { const dir = i % 2 ? -1 : 1, a = auto(tema, col[i % 5]); a.userData = { a: (i / autos) * TAU + rnd() * 0.5, dir, r: r + dir * 5.2 }; g.add(a); ruedan.push(a); }
  }
  const cam = E.camara;
  E.antes = (w) => { // cámara y tráfico, siempre en vueltas enteras
    const az = rad(vaiven) * Math.sin(w), el = rad(elev + 3.5 * Math.cos(w)), d = dist - 26 * Math.cos(w); cam.position.set(mira[0] + d * Math.cos(el) * Math.sin(az), mira[1] + d * Math.sin(el), mira[2] + d * Math.cos(el) * Math.cos(az)); cam.lookAt(...mira); cam.updateMatrixWorld();
    ruedan.forEach((x) => { const u = x.userData, a = u.a + u.dir * w; x.position.set(...en(u.r, a)); x.rotation.y = a + (u.dir > 0 ? 0 : Math.PI); });
  };
  E.frente = (m, extra = 0) => { m.quaternion.copy(cam.quaternion); if (extra) m.position.add(new T.Vector3(0, 0, extra).applyQuaternion(cam.quaternion)); };
  return E;
}

// Auto que avanza hacia +x.
export function auto(tema, color, { largo = 19, furgon = false } = {}) {
  const g = new T.Group(), N = tema.noche, p = brillante(color), k = largo / 19, v = brillante(0x16211b, { roughness: 0.1 });
  if (furgon) { malla(cubo(17 * k, 10.5 * k, 9 * k, 1.6), p, [-2.5 * k, 7.4 * k, 0], g); malla(cubo(7 * k, 7 * k, 8.6 * k, 1.6), p, [8.6 * k, 5.6 * k, 0], g); malla(cubo(3.4 * k, 3.6 * k, 7.6 * k, 0.8), v, [10.8 * k, 7.2 * k, 0], g); }
  else { malla(cubo(19 * k, 5 * k, 8.6 * k, 1.9), p, [0, 4 * k, 0], g); malla(cubo(10 * k, 4.6 * k, 7.6 * k, 1.8), v, [-1 * k, 7.6 * k, 0], g); malla(cubo(6.6 * k, 0.9 * k, 7 * k, 0.4), p, [-1 * k, 10 * k, 0], g); }
  const ru = mat(0x101512, { roughness: 0.9 }); for (const x of [-5.6, 6]) for (const z of [-4, 4]) malla(new T.CylinderGeometry(2.1 * k, 2.1 * k, 1.8 * k, 14), ru, [x * k, 2.1 * k, z * k], g, [Math.PI / 2, 0, 0]);
  const f = new T.MeshBasicMaterial({ color: N ? 0xfff2cc : 0xffffff }), tr = new T.MeshBasicMaterial({ color: N ? 0xff4a3c : 0xd8443a }), x1 = (furgon ? 12.2 : 9.4) * k, x0 = (furgon ? -11.1 : -9.5) * k; for (const z of [-2.9, 2.9]) { malla(cubo(0.8, 1.5 * k, 1.9 * k, 0.3), f, [x1, 4.2 * k, z * k], g); malla(cubo(0.8, 1.4 * k, 1.8 * k, 0.3), tr, [x0, 4.4 * k, z * k], g); }
  if (N) { const h = malla(new T.PlaneGeometry(38 * k, 24 * k), new T.MeshBasicMaterial({ map: mancha('#fff0c8', 0.75), transparent: true, blending: T.AdditiveBlending, depthWrite: false }), [23 * k, 0.9, 0], g, [-Math.PI / 2, 0, 0]); h.castShadow = h.receiveShadow = false; h.userData.sinSombra = true; }
  return g;
}

export function arbol(tema, flor = false, e = 1) { const g = new T.Group(), c = mat(flor ? tema.flor : tema.arbol, { roughness: 0.9 }); malla(new T.CylinderGeometry(1.1, 1.8, 10, 8), mat(tema.noche ? 0x3a2f26 : 0x9a7455), [0, 5, 0], g); for (const [x, y, z, r] of [[0, 15, 0, 7.4], [-4.6, 11.6, 1.5, 5.2], [4.8, 12, -1, 5.4]]) malla(new T.IcosahedronGeometry(r, 3), c, [x, y, z], g); g.scale.setScalar(e); return g; }

// Partículas con trayectoria propia: f(i, t) devuelve [x, y, z, escala, giro].
export function particulas(n, geo, materiales, padre) { const l = [].concat(materiales).map((m) => { const x = new T.InstancedMesh(geo, m, n); x.castShadow = true; x.frustumCulled = false; padre.add(x); return x; }), o = new T.Object3D(); return (f) => { for (let i = 0; i < n * l.length; i++) { const [x, y, z, s = 1, r = 0] = f(i); o.position.set(x, y, z); o.rotation.set(r, r * 1.3, r * 0.7); o.scale.setScalar(Math.max(s, 0.0001)); o.updateMatrix(); l[i % l.length].setMatrixAt(Math.floor(i / l.length), o.matrix); } l.forEach((x) => { x.instanceMatrix.needsUpdate = true; }); }; }

// Cartel en un poste que mira a la cámara.
export function poste(tema, texto, { e = 0.2, padre, ...op } = {}) { const q = cartel(texto, { colores: [tema.senal, tema.senal2], alto: 100, fuente: 60, relleno: 34, borde: 6, radio: 22, ...op }), g = new T.Group(), m = malla(new T.PlaneGeometry(q.w * e, q.h * e), new T.MeshBasicMaterial({ map: q.t, transparent: true, toneMapped: false, alphaTest: 0.3 }), [0, 0, 0], g); m.castShadow = false; m.renderOrder = 6; g.userData = { placa: m, w: q.w * e, h: q.h * e }; padre?.add(g); return g; }
export const plano = (texto, color, e, op) => { const q = rotulo(texto, color, op), m = new T.Mesh(new T.PlaneGeometry(q.w * e, q.h * e), new T.MeshBasicMaterial({ map: q.t, transparent: true, toneMapped: false, depthWrite: false })); m.userData.w = q.w * e; return m; };
export function onda(E, tema, color = tema.neon) { const m = malla(new T.RingGeometry(0.86, 1, 64), new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: T.DoubleSide }), [0, 0, 0], E.g, [-Math.PI / 2, 0, 0]); m.castShadow = m.receiveShadow = false; m.userData.sinSombra = true; return (x, y, z, k, r) => { m.visible = k > 0 && k < 1; if (!m.visible) return; m.position.set(x, y, z); m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 2.4))); m.material.opacity = (1 - k) ** 1.3; }; }
// Textura que se vuelve a dibujar en cada cuadro.
export function pizarra(w, h, dibuja) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return { t, pinta: (...a) => { x.clearRect(0, 0, w, h); dibuja(x, ...a); t.needsUpdate = true; } }; }
// 0 -> 1 -> 0 dentro de la vuelta: sube en a, baja en b.
export const entre = (s, a, b, d = 0.3) => Math.min(1, Math.max(0, (s - a) / d)) * (1 - Math.min(1, Math.max(0, (s - b) / d)));
