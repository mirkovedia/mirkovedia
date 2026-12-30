// Lo que comparten todos los dibujos: colores, letras y volumen.
// Las letras van como trazos (Overpass, la tipografía de las señales de carretera)
// porque GitHub no carga fuentes dentro de un SVG.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const GLIFOS = JSON.parse(readFileSync(new URL("./glifos.json", import.meta.url), "utf8"));

// En modo claro la maqueta está de día; en modo oscuro, de noche.
export const TEMAS = {
  claro: {
    noche: false, tinta: "#1f2328", medio: "#59636e", tenue: "#d1d9e0", papel: "#ffffff",
    tonos: ["#8fdca6", "#4ac26b", "#23994a", "#11702f"], lados: ["#4f9e66", "#23803f", "#0f5f2a", "#07401a"], sobre: ["#06331a", "#04260e", "#ffffff", "#ffffff"],
    fuerte: "#1a7f37", vivo: "#2da44e", senal: "#116329", acento: "#e08a00", flor: "#ee8fb8",
    suelo: "#e9f4ec", cama: "#dfebe2", calle: "#c5d2c9", raya: "#ffffff", bloque: ["#ffffff", "#f7fbf8", "#eef6f0"], pared: "#b9cbbf", arbol: ["#86cf98", "#4c9a61"],
    panel: ["#f7fcf9", "#dcece2"], borde: "#c0d6c8", luz: "#ffffff", metal: ["#ffffff", "#e9f2ec"], canto: "#a3b9ab", hueco: "#dfeae3", sombra: 0.16,
  },
  oscuro: {
    noche: true, tinta: "#f0f6fc", medio: "#9198a1", tenue: "#30363d", papel: "#0d1117",
    tonos: ["#1d7a3a", "#2ea043", "#4fd06c", "#8dffb0"], lados: ["#0c3d1c", "#10592a", "#17803a", "#1fa04a"], sobre: ["#e6ffed", "#ffffff", "#03210d", "#03210d"],
    fuerte: "#56d364", vivo: "#7ee787", senal: "#116329", acento: "#ffb84d", flor: "#b8508a",
    suelo: "#12301e", cama: "#101a15", calle: "#1c2922", raya: "#3a4c42", bloque: ["#1d3527", "#22402e", "#294c37"], pared: "#0c1a12", arbol: ["#1f6a38", "#0f3a1e"],
    panel: ["#17301f", "#0a130e"], borde: "#2b4d39", luz: "#2f8a4f", metal: ["#30493b", "#1b2d23"], canto: "#0a140e", hueco: "#0a130e", sombra: 0.5,
  },
};

export const n = (v) => String(Math.round(v * 100) / 100);

// Mezcla dos colores: t = 0 es el primero y t = 1 el segundo.
export function mezcla(a, b, t) {
  const [x, y] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// Azar con semilla: la ciudad sale igual en cada redibujo.
export function azar(semilla) {
  let s = semilla % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Ajuste entre dos letras, según la propia fuente.
const junto = (a, b, peso) => (a && GLIFOS[`k${peso}`][a + b]) || 0;
const glifo = (c, peso) => GLIFOS[peso][c] ?? GLIFOS[peso]["-"];

export function ancho(texto, cuerpo, peso = "7", aire = 0) {
  let w = 0, antes = "";
  for (const c of texto) { w += ((glifo(c, peso)[0] + junto(antes, c, peso)) * cuerpo) / 1000 + aire; antes = c; }
  return w - aire;
}

// Keyframes escritos en segundos sobre la duración total de la vuelta.
export const pasos = (nombre, dur, lista) => `@keyframes ${nombre}{${lista.map(([s, css]) => `${n((s / dur) * 100)}%{${css}}`).join("")}}`;

// Cada SVG define una vez las letras que usa y después las repite con <use>.
export class Lienzo {
  constructor(w, h, titulo, fijo = true) { Object.assign(this, { w, h, titulo, fijo, letras: new Map(), css: "", defs: [], cuerpo: [] }); }
  poner(...partes) { this.cuerpo.push(...partes.flat(9)); return this; }
  definir(...partes) { this.defs.push(...partes); return this; }
  letra(c, peso) {
    const clave = peso + c;
    if (!this.letras.has(clave)) this.letras.set(clave, `g${this.letras.size.toString(36)}`);
    return this.letras.get(clave);
  }
  // Devuelve cada letra por separado, con su posición, para poder animarlas de a una.
  letrasDe(t, x, y, cuerpo, peso = "7", ancla = 0, aire = 0) {
    const k = cuerpo / 1000, salida = []; let antes = "";
    x -= ancho(t, cuerpo, peso, aire) * ancla;
    for (const c of t) {
      const [a, d] = glifo(c, peso); x += junto(antes, c, peso) * k; antes = c;
      if (d) salida.push({ c, x, y, ancho: a * k, uso: `<use href="#${this.letra(c, peso)}" transform="translate(${n(x)} ${n(y)}) scale(${n(k * 1000) / 1000})"/>` });
      x += a * k + aire;
    }
    return salida;
  }
  texto(t, x, y, cuerpo, { peso = "7", color = "#000", ancla = 0, aire = 0, extra = "" } = {}) {
    return `<g fill="${color}"${extra}>${this.letrasDe(t, x, y, cuerpo, peso, ancla, aire).map((l) => l.uso).join("")}</g>`;
  }
  // Texto que sigue un arco, como el nombre de una calle. `ang` en grados: 180 = izquierda, 0 = derecha.
  curvo(t, cx, cy, r, ang, cuerpo, { peso = "7", color = "#000", ancla = 0, extra = "" } = {}) {
    const k = cuerpo / 1000, grados = (l) => (l / r) * (180 / Math.PI); let s = "", antes = "";
    ang += grados(ancho(t, cuerpo, peso)) * ancla;
    for (const c of t) {
      const [a, d] = glifo(c, peso), av = a * k; ang -= grados(junto(antes, c, peso) * k); antes = c;
      if (d) s += `<use href="#${this.letra(c, peso)}" transform="translate(${n(cx)} ${n(cy)}) rotate(${n(90 - ang + grados(av / 2))}) translate(${n(-av / 2)} ${n(-r)}) scale(${n(k * 1000) / 1000})"/>`;
      ang -= grados(av);
    }
    return `<g fill="${color}"${extra}>${s}</g>`;
  }
  svg() {
    const defs = [...this.letras].map(([c, id]) => `<path id="${id}" d="${GLIFOS[c[0]][c.slice(1)][1]}"/>`).join("") + this.defs.join("");
    const quieto = this.css ? "@media(prefers-reduced-motion:reduce){*{animation:none!important}.solo-anima{display:none}}" : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}"${this.fijo ? ` width="${this.w}" height="${this.h}"` : ""} role="img" aria-label="${this.titulo}"><title>${this.titulo}</title>${this.css ? `<style>${this.css}${quieto}</style>` : ""}<defs>${defs}</defs>${this.cuerpo.join("")}</svg>\n`;
  }
}

export function guardar(ruta, svg) {
  mkdirSync("assets", { recursive: true });
  writeFileSync(`assets/${ruta}`, svg);
}
