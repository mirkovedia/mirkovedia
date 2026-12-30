// Base de todas las escenas 3D: letras, materiales, luces y el acabado final.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T, RoundedBoxGeometry };

export const TAU = Math.PI * 2, rad = (g) => (g * Math.PI) / 180, mezcla = (a, b, t) => a + (b - a) * t, tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = tope((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const frac = (x) => x - Math.floor(x);
// Curvas de movimiento.
export const rebote = (t) => { t = tope(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export const inout = (t) => { t = tope(t); return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
export function azar(s) { s = s % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export const NOCHE = { noche: true, pagina: '#0d1117', verde: 0x2fc763, neon: 0x5dff96, fuerte: 0x1a9a45, senal: '#0f6a30', senal2: '#0a4a21', acento: 0xffb040, flor: 0xe0559f, suelo: 0x15231b, calle: 0x0d1511, raya: 0x5c7a69, casa: [0x22392c, 0x2a4635, 0x335541], arbol: 0x1f7a3c, tinta: '#f0f6fc' };
export const DIA = { noche: false, pagina: '#ffffff', verde: 0x1fa04a, neon: 0x2fbf5d, fuerte: 0x0f7a35, senal: '#128040', senal2: '#0b5c2a', acento: 0xff9d1c, flor: 0xf57fb4, suelo: 0xd3e6d9, calle: 0x97a69d, raya: 0xffffff, casa: [0xffffff, 0xf4f8f5, 0xe6f0e9], arbol: 0x4fb56b, tinta: '#1f2328' };

let GLIFOS;
export async function cargar() {
  GLIFOS = await (await fetch('../glifos.json')).json();
  for (const p of [700, 900]) { const f = new FontFace('Overpass', `url(fuentes/overpass-latin-${p}-normal.woff2)`, { weight: String(p) }); await f.load(); document.fonts.add(f); }
}
const junto = (a, b, p) => (a && GLIFOS[`k${p}`][a + b]) || 0;
function formas(d) {
  const trazos = []; let p = null, x = 0, y = 0;
  for (const [, c, r] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const v = (r.match(/-?\d+(\.\d+)?/g) || []).map(Number), q = (i) => [v[i], -v[i + 1]];
    if (c === 'M') { [x, y] = q(0); p = new T.Path(); p.moveTo(x, y); trazos.push(p); for (let i = 2; i < v.length; i += 2) { [x, y] = q(i); p.lineTo(x, y); } }
    if (c === 'L') for (let i = 0; i < v.length; i += 2) { [x, y] = q(i); p.lineTo(x, y); }
    if (c === 'H') for (const h of v) { x = h; p.lineTo(x, y); }
    if (c === 'V') for (const h of v) { y = -h; p.lineTo(x, y); }
    if (c === 'Q') for (let i = 0; i < v.length; i += 4) { p.quadraticCurveTo(...q(i), ...q(i + 2)); [x, y] = q(i + 2); }
    if (c === 'C') for (let i = 0; i < v.length; i += 6) { p.bezierCurveTo(...q(i), ...q(i + 2), ...q(i + 4)); [x, y] = q(i + 4); }
  }
  // Un trazo que está dentro de otro más grande es un hueco.
  const l = trazos.map((t) => { const pts = t.getPoints(8); return { t, pts, area: Math.abs(T.ShapeUtils.area(pts)) }; }).sort((a, b) => b.area - a.area), f = [];
  const dentro = ([px, py], pol) => { let s = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) if (pol[i].y > py !== pol[j].y > py && px < ((pol[j].x - pol[i].x) * (py - pol[i].y)) / (pol[j].y - pol[i].y) + pol[i].x) s = !s; return s; };
  for (const c of l) { const m = f.find((g) => dentro([c.pts[0].x, c.pts[0].y], g.pts)); if (m) m.forma.holes.push(c.t); else { const forma = new T.Shape(); forma.curves = c.t.curves; forma.currentPoint.copy(c.t.currentPoint); f.push({ pts: c.pts, forma }); } }
  return f.map((g) => g.forma);
}
// Letras con volumen, una malla por letra, centradas en x.
export function letras(texto, cuerpo, { peso = '9', fondo = 20, bisel = 1.6, aire = 0, materiales }) {
  const k = cuerpo / 1000, g = new T.Group(); let x = 0, antes = '';
  for (const c of texto) {
    const [a, d] = GLIFOS[peso][c]; x += junto(antes, c, peso) * k; antes = c;
    if (d) {
      const e = new T.ExtrudeGeometry(formas(d), { depth: fondo / k, bevelEnabled: bisel > 0, bevelThickness: bisel / k, bevelSize: (bisel * 0.8) / k, bevelOffset: (-bisel * 0.35) / k, bevelSegments: 3, curveSegments: 8 });
      e.scale(k, k, k); e.computeBoundingBox(); const cx = (e.boundingBox.min.x + e.boundingBox.max.x) / 2; e.translate(-cx, 0, -fondo / 2);
      const m = new T.Mesh(e, materiales); m.position.x = x + cx; m.castShadow = m.receiveShadow = true; g.add(m);
    }
    x += a * k + aire;
  }
  g.children.forEach((m) => { m.position.x -= (x - aire) / 2; m.userData.x = m.position.x; }); g.userData.ancho = x - aire;
  return g;
}
// Textura con un cartel de carretera.
export function cartel(lineas, { alto = 96, relleno = 34, colores, borde = 5, radio = 20, fuente = 60, peso = 700, minimo = 0, alinear = 'center' }) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); lineas = [].concat(lineas).map((l) => (typeof l === 'string' ? { t: l, f: fuente, p: peso } : { f: fuente, p: peso, ...l }));
  const med = lineas.map((l) => { x.font = `${l.p} ${l.f}px Overpass`; return x.measureText(l.t).width; }); c.width = Math.ceil(Math.max(minimo, Math.max(...med) + relleno * 2)); c.height = alto;
  const g = x.createLinearGradient(0, 0, 0, alto); g.addColorStop(0, colores[0]); g.addColorStop(1, colores[1]); x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, c.width, alto, radio); x.fill();
  if (borde) { x.strokeStyle = '#fff'; x.lineWidth = borde; x.beginPath(); x.roundRect(borde * 1.7, borde * 1.7, c.width - borde * 3.4, alto - borde * 3.4, radio - borde * 1.2); x.stroke(); }
  x.textBaseline = 'alphabetic'; x.textAlign = alinear; const total = lineas.reduce((s, l) => s + l.f * 1.12, 0); let y = (alto - total) / 2;
  for (const l of lineas) { y += l.f * 1.12; x.font = `${l.p} ${l.f}px Overpass`; x.fillStyle = l.c || '#fff'; x.fillText(l.t, alinear === 'center' ? c.width / 2 : relleno, y - l.f * 0.3); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return { t, w: c.width, h: alto };
}
export function rotulo(texto, color, { f = 100, p = 900 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `${p} ${f}px Overpass`; c.width = Math.ceil(x.measureText(texto).width + 20); c.height = Math.ceil(f * 1.1); x.font = `${p} ${f}px Overpass`; x.fillStyle = color; x.textAlign = 'center'; x.fillText(texto, c.width / 2, f * 0.86);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return { t, w: c.width, h: c.height };
}
export function mancha(color, fuerza = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128), h = new T.Color(color), k = (a) => `rgba(${h.r * 255 | 0},${h.g * 255 | 0},${h.b * 255 | 0},${a * fuerza})`;
  h.convertLinearToSRGB(); g.addColorStop(0, k(1)); g.addColorStop(0.25, k(0.55)); g.addColorStop(0.55, k(0.16)); g.addColorStop(1, k(0)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

// Acabado: desenfoque de maqueta arriba y abajo, y bordes que se funden con el color de la página.
const ACABADO = {
  uniforms: { tDiffuse: { value: null }, pagina: { value: new T.Color() }, borde: { value: 0.1 }, foco: { value: 0.5 }, nitido: { value: 0.3 }, blur: { value: 0 }, px: { value: new T.Vector2() }, sat: { value: 1 }, luz: { value: 1 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 pagina; uniform float borde, foco, nitido, blur, sat, luz; uniform vec2 px; varying vec2 v;
    void main(){ float d = max(0.0, abs(v.y - foco) - nitido) * blur; vec3 c = vec3(0.0); float w = 0.0;
      if (d < 0.35) { c = texture2D(tDiffuse, v).rgb; w = 1.0; } else for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 24.0) * d; c += texture2D(tDiffuse, v + vec2(cos(a), sin(a)) * r * px).rgb; w += 1.0; }
      c /= w; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat) * luz;
      vec2 q = min(v, 1.0 - v); float m = borde <= 0.0 ? 1.0 : smoothstep(0.0, borde, q.x) * smoothstep(0.0, borde * 1.5, q.y);
      gl_FragColor = vec4(mix(pagina, c, m), 1.0); }`,
};

// El color que hay que pintar de fondo para que, después del acabado de cine, quede igual al de la página.
function fondoPara(tema, ex, tono) {
  if (!tema.noche) return new T.Color(9, 9, 9);
  const meta = new T.Color(tema.pagina), m = [meta.r, meta.g, meta.b], fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const A = [[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]], B = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], por = (M, v) => M.map((f) => f[0] * v[0] + f[1] * v[1] + f[2] * v[2]);
  let x = [...m]; for (let i = 0; i < 4000; i++) { const y = por(B, por(A, x.map((v) => (v * ex) / 0.6)).map(fit)); x = x.map((v, k) => Math.max(0, v + (m[k] - y[k]) * 0.4)); }
  return new T.Color(...x);
}

export function estudio({ ancho, alto, tema, fov = 30, luz = {}, bloom = [0.5, 0.6, 0.8], ao = null, borde = 0.1, blur = 0, foco = 0.5, nitido = 0.3, exposicion = 1, sat = 1, sombra = 700, mapa = 4096, ambiente = 0.35, tono = 'aces' }) {
  const lienzo = document.createElement('canvas'); document.body.append(lienzo);
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(ancho, alto);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = exposicion;
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(fov, ancho / alto, 5, 9000); r.toneMapping = tono === 'neutro' ? T.NeutralToneMapping : T.ACESFilmicToneMapping; escena.background = fondoPara(tema, exposicion, tono);
  const pm = new T.PMREMGenerator(r); escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; escena.environmentIntensity = ambiente;
  const sol = new T.DirectionalLight(luz.color ?? (tema.noche ? 0xbfe8d2 : 0xfff4e2), luz.fuerza ?? (tema.noche ? 1.1 : 3)); sol.position.set(...(luz.pos ?? [-500, 900, 500])); sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa); Object.assign(sol.shadow.camera, { left: -sombra, right: sombra, top: sombra, bottom: -sombra, near: 10, far: 4000 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.6; sol.shadow.radius = 3.5;
  escena.add(sol, sol.target, new T.HemisphereLight(luz.cielo ?? (tema.noche ? 0x5f9a78 : 0xffffff), luz.piso ?? (tema.noche ? 0x0a140e : 0xbfd8c8), luz.hemi ?? (tema.noche ? 0.5 : 1.1)));
  const comp = new EffectComposer(r, new T.WebGLRenderTarget(ancho, alto, { type: T.HalfFloatType, samples: 4 }));
  comp.addPass(new RenderPass(escena, camara));
  if (ao) { const g = new GTAOPass(escena, camara, ancho, alto); g.updateGtaoMaterial({ radius: ao.radio, distanceExponent: 1.4, thickness: ao.radio * 0.6, scale: ao.fuerza ?? 1.2, samples: 12 }); g.blendIntensity = ao.mezcla ?? 1; const antes = g.overrideVisibility.bind(g), extra = []; g.overrideVisibility = () => { antes(); extra.length = 0; escena.traverse((o) => { if (o.visible && (o.isSprite || o.userData.sinSombra)) { extra.push(o); o.visible = false; } }); }; const despues = g.restoreVisibility.bind(g); g.restoreVisibility = () => { despues(); extra.forEach((o) => { o.visible = true; }); }; comp.addPass(g); }
  if (bloom) comp.addPass(new UnrealBloomPass(new T.Vector2(ancho, alto), ...bloom));
  comp.addPass(new OutputPass()); const f = new ShaderPass(ACABADO); f.uniforms.pagina.value.set(tema.pagina).convertLinearToSRGB(); Object.assign(f.uniforms.borde, { value: borde }); f.uniforms.blur.value = blur; f.uniforms.foco.value = foco; f.uniforms.nitido.value = nitido; f.uniforms.px.value.set(1 / ancho, 1 / alto); f.uniforms.sat.value = sat; f.uniforms.luz.value = tema.noche ? 1 : 1.006; comp.addPass(f);
  return { r, escena, camara, comp, sol, lienzo, acabado: f.uniforms };
}

// Casas con ventanas: las dibuja el propio material, así cada edificio tiene las suyas.
// En una calle que se repite, periodo es la cantidad de casas de cada tramo: así las ventanas encendidas también se repiten.
export function materialCasas(tema, { paso = [3.4, 4.6], encendidas = 0.42, periodo = 1000000 } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: tema.noche ? 0.75 : 0.85, metalness: 0 });
  m.customProgramCacheKey = () => `casas ${tema.noche} ${paso} ${encendidas} ${periodo}`; // sin esto, dos materiales con distintas ventanas compartirían el mismo programa
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN2; flat varying float vS; varying vec3 vE;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 esc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * esc; vE = esc; vN2 = normal; vS = fract(sin(dot(instanceMatrix[0].xz + instanceMatrix[2].xz * 3.1, vec2(12.9898, 78.233))) * 43758.5453) + float(gl_InstanceID % ${periodo}) * 0.137;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN2; flat varying float vS; varying vec3 vE; float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (abs(vN2.y) < 0.5) { float u = abs(vN2.x) > 0.5 ? vL.z : vL.x, an = abs(vN2.x) > 0.5 ? vE.z : vE.x; vec2 g = vec2(u + an * 0.5, vL.y + vE.y * 0.5) / vec2(${paso[0].toFixed(2)}, ${paso[1].toFixed(2)}), q = fract(g), ce = floor(g);
        float dentro = step(0.24, q.x) * step(q.x, 0.78) * step(0.3, q.y) * step(q.y, 0.82) * step(g.y * ${paso[1].toFixed(2)}, vE.y - 1.6);
        float h = hz(ce + vec2(vS * 91.7, step(0.5, abs(vN2.x)) * 17.0 + step(0.0, vN2.x + vN2.z) * 5.0));
        ${tema.noche ? `float on = step(${(1 - encendidas).toFixed(2)}, h); vec3 luz = mix(vec3(1.0, 0.72, 0.32), vec3(0.45, 1.0, 0.66), step(0.86, fract(h * 7.3))); totalEmissiveRadiance += dentro * on * luz * (0.7 + 1.1 * fract(h * 13.0)); diffuseColor.rgb *= mix(1.0, 0.55, dentro * (1.0 - on));` : 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.74, 0.7), dentro * (0.55 + 0.45 * h));'} }`);
  };
  return m;
}
