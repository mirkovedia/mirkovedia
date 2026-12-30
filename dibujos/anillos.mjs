// Mis proyectos, dibujados como una maqueta de los anillos de Santa Cruz de la Sierra.
// Cada bloque de color es un proyecto: va del primer commit al último, y cuantos más commits tiene, más alto es.
// En modo claro la ciudad está de día; en modo oscuro, de noche.
import { readFileSync } from "node:fs";
import { Lienzo, TEMAS, ancho, azar, guardar, mezcla, n, pasos } from "./lib.mjs";

const { anillos, proyectos } = JSON.parse(readFileSync(new URL("./proyectos.json", import.meta.url), "utf8"));
const hoy = process.env.HOY ? new Date(process.env.HOY) : new Date();

export const TXT = {
  es: { meses: "ene feb mar abr may jun jul ago sep oct nov dic".split(" "), rol: "Desarrollador full-stack", frases: ["ERP y puntos de venta", "Tiendas online", "Herramientas forenses en Go", "Web3 e inteligencia artificial"], lugar: "Santa Cruz de la Sierra, Bolivia", hoy: "hoy", pocos: "pocos commits", muchos: "muchos", alt: "Mirko Baron Vedia, desarrollador full-stack en Santa Cruz de la Sierra, Bolivia" },
  en: { meses: "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), rol: "Full-stack developer", frases: ["ERP and point of sale", "Online stores", "Forensic tools in Go", "Web3 and AI"], lugar: "Santa Cruz de la Sierra, Bolivia", hoy: "today", pocos: "few commits", muchos: "many", alt: "Mirko Baron Vedia, full-stack developer in Santa Cruz de la Sierra, Bolivia" },
};

const W = 1012, H = 560, CX = 506, CY = 442;
const K = 0.84; // inclinación de la maqueta: 1 sería verla desde arriba
const R_FUERA = 458, AVENIDA = 17, HUECO = 5, MARGEN = 1.6;
const ANGOSTO = 560; // por debajo de este ancho se ve la versión de celular, con menos texto y más grande
const BARRIDO = 3.4, VUELTA = 16; // segundos: lo que tarda la luz en recorrer el año, y cada cuánto vuelve a pasar

// Todo lo que está sobre el plano usa el centro de la ciudad como origen.
const pt = (r, a) => [r * Math.cos((a * Math.PI) / 180), -r * Math.sin((a * Math.PI) / 180)];
const arco = (r, a, b) => { const [x1, y1] = pt(r, a), [x2, y2] = pt(r, b); return `M${n(x1)} ${n(y1)}A${n(r)} ${n(r)} 0 0 1 ${n(x2)} ${n(y2)}`; };
const enGrados = (largo, r) => (largo / r) * (180 / Math.PI);
const nivel = (c) => (c >= 100 ? 3 : c >= 30 ? 2 : c >= 10 ? 1 : 0);
const altura = (c) => 4 + 12 * Math.sqrt(Math.min(c, 200) / 200);

const uno = (v) => String(Math.round(v * 10) / 10);
const poligono = (puntos) => "M" + puntos.map(([x, y]) => `${uno(x)} ${uno(y)}`).join("L") + "Z";
// Contorno que envuelve a un grupo de puntos.
function contorno(puntos) {
  const p = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]), gira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const media = (l) => { const s = []; for (const q of l) { while (s.length > 1 && gira(s.at(-2), s.at(-1), q) <= 0) s.pop(); s.push(q); } return s.slice(0, -1); };
  return [...media(p), ...media([...p].reverse())];
}

// Una línea con volumen: la misma línea repetida hacia arriba hace las paredes, y la última es el techo con su filo de luz.
function volumen(id, h, grosor, [abajo, arriba], techo, filo) {
  const capas = Math.max(2, Math.round(h / 1.4)); let s = "";
  for (let k = 0; k < capas; k++) s += `<use href="#${id}" y="${n((-h * k) / capas / K)}" stroke="${mezcla(abajo, arriba, k / capas)}"/>`;
  return `<g fill="none" stroke-width="${n(grosor)}" stroke-linecap="round">${s}<use href="#${id}" y="${n(-h / K)}" stroke="${filo}"/><use href="#${id}" y="${n(-h / K)}" stroke="${techo}" stroke-width="${n(grosor - 2.2)}"/></g>`;
}

export function dibujar(lista, idioma, nombreTema, cuando = hoy) {
  const t = TEMAS[nombreTema], tx = TXT[idioma], L = new Lienzo(W, H, tx.alt, false);
  const fin = Date.UTC(cuando.getUTCFullYear(), cuando.getUTCMonth(), cuando.getUTCDate());
  // Muestra doce meses. Si en ese tiempo hay pocos proyectos, mira más atrás para no quedar vacío.
  const desdeHace = (m) => Date.UTC(cuando.getUTCFullYear(), cuando.getUTCMonth() - m, cuando.getUTCDate());
  const meses = [12, 18, 24].find((m) => lista.filter((p) => Date.parse(p.hasta) >= desdeHace(m)).length >= 8) ?? 36;
  const ini = desdeHace(meses), cada = Math.ceil(meses / 12);
  const ang = (ms) => 180 - MARGEN - ((ms - ini) / (fin - ini)) * (180 - 2 * MARGEN);
  const cuandoPasa = (a) => n((BARRIDO * (180 - a)) / 180);

  const visibles = lista.map((p) => ({ ...p, d: Date.parse(p.desde), h: Date.parse(p.hasta) }))
    .filter((p) => p.h >= ini && p.d <= fin).map((p) => ({ ...p, d: Math.max(p.d, ini), h: Math.min(p.h, fin) }));

  // Reparte los proyectos de cada anillo en carriles sin que se pisen ni ellos ni sus nombres.
  const ocupado = [];
  function repartir(grosor, cuerpo, radios) {
    return anillos.map((an, i) => {
      const r = radios[i], g = (l) => enGrados(l, r), carriles = (ocupado[i] = []);
      for (const p of visibles.filter((q) => q.anillo === an.id).sort((a, b) => (b.h - b.d) - (a.h - a.d) || a.d - b.d)) {
        const a1 = ang(p.d), a2 = ang(p.h), w = ancho(p.nombre, cuerpo), largo = (a1 - a2) * (Math.PI / 180) * r, medio = g(grosor / 2);
        let lado = largo >= w + 4 ? "dentro" : largo + grosor >= w + 7 ? "justo" : "despues";
        if (lado === "despues" && a2 - medio - g(7 + w) < 0.5) lado = "antes";
        const desde = a1 + medio + (lado === "antes" ? g(7 + w) : 0), hasta = a2 - medio - (lado === "despues" ? g(7 + w) : 0);
        let c = carriles.findIndex((x) => x.every(([a, b]) => desde < b - g(9) || hasta > a + g(9)));
        if (c < 0) c = carriles.push([]) - 1;
        carriles[c].push([desde, hasta]); Object.assign(p, { carril: c, lado, a1, a2 });
      }
      if (!carriles.length) carriles.push([]);
      return carriles.length;
    });
  }
  let grosor = 18, cuantos, radios = anillos.map((_, i) => 230 + 60 * i);
  for (let paso = 0; paso < 4; paso++) {
    cuantos = repartir(grosor, grosor * 0.8, radios);
    grosor = Math.min(19, (R_FUERA - 214 - AVENIDA * anillos.length) / cuantos.reduce((s, c) => s + c, 0) - HUECO);
    let r = R_FUERA; radios = [];
    for (let i = anillos.length - 1; i >= 0; i--) { r -= cuantos[i] * (grosor + HUECO); radios[i] = r; r -= AVENIDA; }
  }
  const cuerpo = grosor * 0.8, radio = (i, c) => radios[i] + (cuantos[i] - 1 - c) * (grosor + HUECO) + (grosor + HUECO) / 2;
  const avenidas = [R_FUERA + AVENIDA / 2, ...anillos.map((_, i) => radios[i] - AVENIDA / 2).reverse()];

  L.css = `.chico{display:none}@media(max-width:${ANGOSTO}px){.chico{display:inline}.grande{display:none}}` +
    `.abre{animation:abre ${BARRIDO}s linear both}@keyframes abre{from{transform:rotate(-180deg)}}` +
    `.haz{opacity:0;animation:haz ${VUELTA}s linear infinite}` + pasos("haz", VUELTA, [[0, "transform:none;opacity:0"], [0.15, "opacity:1"], [BARRIDO, "transform:rotate(180deg);opacity:1"], [BARRIDO + 0.45, "transform:rotate(204deg);opacity:0"], [VUELTA, "transform:rotate(204deg);opacity:0"]]) +
    `.p{animation:p ${VUELTA}s infinite}` + pasos("p", VUELTA, [[0, "transform:none;animation-timing-function:ease-out"], [0.22, "transform:translateY(-11px);animation-timing-function:ease-in"], [0.46, "transform:translateY(1.5px)"], [0.62, "transform:none"], [VUELTA, "transform:none"]]) +
    `.v{animation:v linear infinite}@keyframes v{to{transform:rotate(204deg)}}` +
    `.z{animation:z 7s infinite}` + pasos("z", 7, [[0, "opacity:1"], [3.1, "opacity:1"], [3.4, "opacity:.12"], [5, "opacity:.12"], [5.3, "opacity:1"], [7, "opacity:1"]]) +
    `.o{animation:o 5.4s cubic-bezier(.2,.6,.4,1) infinite}@keyframes o{from{transform:scale(.12);opacity:.9}to{transform:scale(1);opacity:0}}` +
    `.n{animation:n .7s cubic-bezier(.2,1.5,.4,1) both}@keyframes n{from{transform:translateY(46px);opacity:0}}` +
    `.b{animation:b ${VUELTA / 2}s infinite}` + pasos("b", VUELTA / 2, [[0, "transform:translateX(-420px)"], [5.2, "transform:translateX(-420px)"], [6.7, "transform:translateX(420px)"], [VUELTA / 2, "transform:translateX(420px)"]]) +
    `.h{animation:h 1.6s infinite alternate ease-in-out}@keyframes h{from{opacity:.35}}`;

  // Suelo: la luz de la plaza se funde con el fondo de la página.
  L.definir(`<radialGradient id="su"><stop offset="0" stop-color="${t.suelo}"/><stop offset=".5" stop-color="${t.suelo}" stop-opacity=".8"/><stop offset="1" stop-color="${t.suelo}" stop-opacity="0"/></radialGradient>`,
    `<clipPath id="ar"><rect x="-506" y="-540" width="1012" height="540"/></clipPath>`, `<clipPath id="ab"><path class="abre" d="M-640 0A640 640 0 0 1 640 0V3H-640Z"/></clipPath>`,
    `<linearGradient id="hz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="150"><stop offset="0" stop-color="${t.vivo}" stop-opacity="${t.noche ? 0.62 : 0.4}"/><stop offset="1" stop-color="${t.vivo}" stop-opacity="0"/></linearGradient>`);
  L.poner(`<ellipse cx="${CX}" cy="${H * 0.54}" rx="${W / 2}" ry="${H * 0.46}" fill="url(#su)"/>`);

  const plano = [], nombres = [], fuera = [], chico = [], grande = [], esquinas = [];

  // Una calle por mes, o una cada dos o tres si se muestra más de un año.
  const y0 = cuando.getUTCFullYear(), m0 = cuando.getUTCMonth(); let radiales = "";
  for (let k = -meses; k <= 0; k++) {
    const ms = Date.UTC(y0, m0 + k, 1), sig = Date.UTC(y0, m0 + k + 1, 1), num = new Date(ms).getUTCMonth();
    if (sig <= ini || num % cada) continue;
    if (ms > ini) { const a = ang(ms), [x1, y1] = pt(avenidas.at(-1), a), [x2, y2] = pt(avenidas[0], a); esquinas.push(a); radiales += `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`; }
    const a1 = ang(Math.max(ms, ini)), a2 = ang(Math.min(sig, fin)); if (a1 - a2 < 5 / cada) continue;
    grande.push(L.curvo(tx.meses[num] + (num === 0 ? ` ${new Date(ms).getUTCFullYear()}` : ""), 0, 0, avenidas[0] + 14, (a1 + a2) / 2, 15.5, { color: t.medio, ancla: 0.5 }));
    if (num % 3 === 2) chico.push(L.curvo(tx.meses[num], 0, 0, avenidas[0] + 11, (a1 + a2) / 2, 28, { color: t.medio, ancla: 0.5 }));
  }
  anillos.forEach((_, i) => { for (let c = 0; c < cuantos[i]; c++) plano.push(`<path d="${arco(radio(i, c), 180, 0)}" fill="none" stroke="${t.cama}" stroke-width="${n(grosor + HUECO + 0.5)}"/>`); });
  plano.push(`<path d="${radiales}" stroke="${t.calle}" stroke-width="4"/>`);
  avenidas.forEach((r) => plano.push(`<path d="${arco(r, 180, 0)}" fill="none" stroke="${t.calle}" stroke-width="10.5"/><path d="${arco(r, 180, 0)}" fill="none" stroke="${t.raya}" stroke-width="1" stroke-dasharray="6 7"/>`));

  // Autos: de noche son estelas de luz. Van por la derecha, así que cada sentido tiene su carril.
  L.definir(...[["b", t.noche ? "#eafff0" : "#ffffff"], ["a", t.acento]].map(([id, c]) => `<linearGradient id="e${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="r${id}"><stop offset="0" stop-color="${c}"/><stop offset=".3" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`));
  const rndAutos = azar(77), pinturas = ["#ffffff", "#2b3137", t.acento, "#1a7f37", "#ffffff", t.acento];
  const autos = (r, sentido, cuantosAutos) => Array.from({ length: cuantosAutos }, (_, k) => {
    const dur = (r / 470) * (19 + rndAutos() * 9), demora = -dur * ((k + rndAutos() * 0.7) / cuantosAutos), rr = r + (sentido > 0 ? -2.6 : 2.6), color = sentido > 0 ? "b" : "a";
    const estilo = `class="v" style="animation-duration:${n(dur)}s;animation-delay:${n(demora)}s"`;
    if (t.noche) { const cola = enGrados(38 + rndAutos() * 46, rr); return `<g ${estilo}><path d="${arco(rr, 180 + cola, 180)}" fill="none" stroke="url(#e${color})" stroke-width="2.6"/><circle cx="${n(-rr)}" cy="0" r="8" fill="url(#r${color})"/><circle cx="${n(-rr)}" cy="0" r="1.8" fill="#fff"/></g>`; }
    const largo = enGrados(6, rr), d = arco(rr, 180 + largo, 180); return `<g ${estilo}><path d="${d}" fill="none" stroke="#33443a" stroke-opacity=".35" stroke-width="5.4" stroke-linecap="round" transform="translate(.8 1.2)"/><path d="${d}" fill="none" stroke="${pinturas[Math.floor(rndAutos() * pinturas.length)]}" stroke-width="4.2" stroke-linecap="round"/></g>`;
  }).join("");
  const trafico = (r, k) => `<g class="solo-anima" clip-path="url(#ar)">${autos(r, 1, k < 2 ? 4 : 3)}<g transform="scale(-1 1)">${autos(r, -1, k < 2 ? 4 : 3)}</g></g>`;

  // La ciudad: manzanas, árboles y ventanas en los huecos que dejan los proyectos.
  // Cada casa son dos polígonos, el contorno con las paredes y el techo, para que la animación sea liviana.
  const ventanas = ["", "", "", ""];
  function manzanas(id, r, tomados, rnd) {
    const g = (l) => enGrados(l, r), techos = ["", "", ""], medio = (grosor - 4.5) / 2; let paredes = "", arboles = "", flores = "", a = 179.4 - rnd();
    while (a > 0.8) {
      const b = a - g(8 + rnd() * 15);
      if (b < 0.6) break;
      if (tomados.some(([x, y]) => b < x + g(5) && a > y - g(5)) || esquinas.some((e) => b < e + g(3.6) && a > e - g(3.6))) { a -= g(2.4); continue; }
      const dado = rnd();
      if (dado < 0.17) for (let q = a - g(2.5); q > b; q -= g(6.5)) { const [x, y] = pt(r + rnd() * 6 - 3, q); if (rnd() < 0.2) flores += `M${n(x)} ${n(y)}h0`; else arboles += `M${n(x)} ${n(y)}h0`; }
      else {
        const k = Math.floor(rnd() * 3), sube = (2.6 + k * 2.1) / K, base = [pt(r + medio, a), pt(r + medio, b), pt(r - medio, b), pt(r - medio, a)], techo = base.map(([x, y]) => [x, y - sube]);
        paredes += poligono(contorno([...base, ...techo])); techos[k] += poligono(techo);
        if (t.noche) for (let q = a - g(3); q > b + g(1.4); q -= g(3.6)) if (rnd() < 0.42) { const [x, y] = pt(r + (rnd() < 0.5 ? -2.8 : 2.8), q); ventanas[Math.floor(rnd() * 4)] += `M${n(x)} ${n(y - sube)}h0`; }
      }
      a = b - g(2.6 + rnd() * 2.2);
    }
    L.definir(`<path id="${id}" d="${paredes}"/>`);
    let s = (t.noche ? "" : `<use href="#${id}" transform="translate(2.4 2.6)" fill="#24513a" fill-opacity=".13"/>`) + `<use href="#${id}" fill="${t.pared}"/>` +
      techos.map((d, k) => (d ? `<path d="${d}" fill="${t.bloque[k]}" stroke="${mezcla(t.bloque[k], t.noche ? "#7ee787" : "#ffffff", t.noche ? 0.16 : 0.6)}" stroke-width=".7"/>` : "")).join("");
    for (const [d, c] of [[arboles, t.arbol], [flores, [t.flor, mezcla(t.flor, "#3a1030", 0.4)]]]) if (d) s += `<g fill="none" stroke-linecap="round" stroke-width="5.4"><path d="${d}" stroke="${c[1]}"/><path d="${d}" stroke="${c[0]}" transform="translate(0 -2.6)"/></g>`;
    return s;
  }

  // De afuera hacia adentro: lo que está más cerca tapa a lo que está más lejos.
  plano.push(trafico(avenidas[0], 0));
  for (let i = anillos.length - 1; i >= 0; i--) {
    for (let c = 0; c < cuantos[i]; c++) {
      const r = radio(i, c), g = (l) => enGrados(l, r);
      plano.push(manzanas(`m${i}${c}`, r, ocupado[i][c], azar(1000 + i * 97 + c * 31)));
      for (const p of visibles.filter((q) => q.anillo === anillos[i].id && q.carril === c)) {
        const v = nivel(p.commits), h = altura(p.commits), id = `p${visibles.indexOf(p)}`, punto = p.a1 - p.a2 < 1.2, largo = (p.a1 - p.a2) * (Math.PI / 180) * r;
        const [x, y] = pt(r, (p.a1 + p.a2) / 2), estilo = `class="p" style="animation-delay:${cuandoPasa((punto ? (p.a1 + p.a2) / 2 : p.a1))}s"`;
        L.definir(`<path id="${id}" d="${punto ? `M${n(x)} ${n(y)}h.01` : arco(r, p.a1, p.a2)}"/>`);
        const halo = t.noche ? `<g fill="none" stroke-linecap="round" stroke="${t.tonos[v]}"><use href="#${id}" stroke-width="${n(grosor + 22)}" stroke-opacity=".07"/><use href="#${id}" stroke-width="${n(grosor + 11)}" stroke-opacity=".13"/></g>` : `<use href="#${id}" x="3.5" y="4.5" fill="none" stroke="#123d22" stroke-opacity=".2" stroke-width="${n(grosor + 1)}" stroke-linecap="round"/>`;
        const libre = largo - (p.lado === "dentro" ? ancho(p.nombre, cuerpo) + 8 : 0), saca = largo - libre, rayo = Math.min(libre * 0.3, 60);
        const energia = libre > 50 && p.lado !== "justo" ? `<use href="#${id}" class="e${id}" y="${n(-h / K)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="${n(rayo)} 3000" stroke-dashoffset="${n(-saca)}" stroke-opacity="0"/>` : "";
        if (energia) L.css += `.e${id}{animation:e${id} ${n(3.2 + largo / 260)}s ${n(BARRIDO + visibles.indexOf(p) * 0.37)}s infinite}@keyframes e${id}{0%{stroke-dashoffset:${n(-saca)};stroke-opacity:0}8%{stroke-opacity:${t.noche ? 0.85 : 0.6}}60%{stroke-opacity:${t.noche ? 0.85 : 0.6}}70%,to{stroke-dashoffset:${n(-(largo - rayo))};stroke-opacity:0}}`;
        plano.push(halo + `<g ${estilo}>${volumen(id, h, grosor, [t.lados[v], mezcla(t.lados[v], t.tonos[v], 0.35)], t.tonos[v], mezcla(t.tonos[v], "#ffffff", t.noche ? 0.45 : 0.4))}${energia}</g>`);
        const medio = g(grosor / 2), base = r - cuerpo * 0.35;
        const donde = p.lado === "dentro" ? [p.a1 - g(1), 0, t.sobre[v]] : p.lado === "justo" ? [(p.a1 + p.a2) / 2, 0.5, t.sobre[v]] : p.lado === "despues" ? [p.a2 - medio - g(6), 0, t.tinta] : [p.a1 + medio + g(6), 1, t.tinta];
        nombres.push(`<g ${estilo}>${L.curvo(p.nombre, 0, 0, base, donde[0], cuerpo, { color: donde[2], ancla: donde[1], extra: ` transform="translate(0 ${n(-(p.lado === "dentro" || p.lado === "justo" ? h : h * 0.55) / K)})"` })}</g>`);
      }
    }
    plano.push(trafico(avenidas[anillos.length - i], anillos.length - i));
  }
  const luces = t.noche ? `<g fill="none" stroke-linecap="round" stroke-width="1.7">${ventanas.map((d, k) => `<path class="z" style="animation-delay:-${n(k * 1.75)}s" d="${d}" stroke="${k % 2 ? "#ffe2a0" : "#a9f5c1"}"/>`).join("")}</g>` : "";
  const R = avenidas[0] + 6, [bx, by] = pt(R, 180 + 19), haz = `<g clip-path="url(#ar)"><path class="haz" d="M0 0L${-R} 0A${n(R)} ${n(R)} 0 0 0 ${n(bx)} ${n(by)}Z" fill="url(#hz)"/></g>`;
  const ondas = `<g class="solo-anima" fill="none" stroke="${t.vivo}" stroke-width="2.4">${[0, 1, 2].map((k) => `<circle class="o" style="animation-delay:-${n(k * 1.8)}s" r="${n(avenidas.at(-1) - 6)}"/>`).join("")}</g>`;
  L.poner(`<g transform="translate(${CX} ${CY}) scale(1 ${K})"><g clip-path="url(#ar)">${ondas}</g><g clip-path="url(#ab)">${plano.join("")}${luces}<g class="grande">${nombres.join("")}</g></g>${haz}<g class="grande">${grande.join("")}</g><g class="chico">${chico.join("")}</g></g>`);
  const orilla = avenidas[0] + 5.2, plaza = avenidas.at(-1);
  L.definir(`<linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.noche ? "#24402f" : "#b4c6ba"}"/><stop offset="1" stop-color="${t.noche ? "#0b1610" : "#8fa697"}"/></linearGradient>`);
  L.poner(`<path d="M${CX - orilla} ${CY}h${2 * orilla}v7a3 3 0 0 1-3 3h${n(-2 * orilla + 6)}a3 3 0 0 1-3-3Z" fill="url(#ct)"/><path d="M${CX - orilla} ${CY}h${2 * orilla}" stroke="${t.noche ? "#3b6b4d" : "#ffffff"}" stroke-width="1.4"/>`,
    `<path d="M${CX + plaza} ${CY + 0.4}H${CX + orilla}" stroke="${t.vivo}" stroke-width="2.4" class="h"/>`);

  // Cada tanto pasa una avioneta, con su sombra sobre la ciudad.
  const avion = "M17 0C17-1.6 14-2.2 10-2.2H4.5L-2.5-13H-6L-2.6-2.2H-9L-12-6H-14.4L-13 0L-14.4 6H-12L-9 2.2H-2.6L-6 13H-2.5L4.5 2.2H10C14 2.2 17 1.6 17 0Z";
  L.css += `.k{animation:k 24s 5s linear infinite both}@keyframes k{from{transform:translate(-40px,268px)}46%,to{transform:translate(1060px,40px)}}.kl{animation:kl 1.1s steps(1) infinite}@keyframes kl{50%{opacity:0}}`;
  L.poner(`<g class="solo-anima"><g class="k"><g transform="rotate(-11.7)"><path d="${avion}" transform="translate(4 34) scale(.86)" fill="#04140a" fill-opacity="${t.noche ? 0.5 : 0.26}"/><path d="${avion}" fill="${t.noche ? "#c9d6ce" : "#ffffff"}" stroke="${t.noche ? "#7d8f84" : "#3f5548"}" stroke-width="${t.noche ? 0.8 : 1.3}"/>${t.noche ? `<g class="kl"><circle cx="-4" cy="-13" r="5" fill="#ff6b5e" fill-opacity=".3"/><circle cx="-4" cy="-13" r="1.6" fill="#ff8a7e"/><circle cx="-4" cy="13" r="5" fill="#7ee787" fill-opacity=".3"/><circle cx="-4" cy="13" r="1.6" fill="#a9f5c1"/></g>` : ""}</g></g></g>`);

  // El nombre: letras gigantes en la plaza.
  const FONDO = 11, palabras = [["Mirko", CY - 79], ["Baron Vedia", CY - 15]], caras = []; let orden = 0;
  L.definir(`<linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="${t.noche ? "#4be07a" : "#ffffff"}" stop-opacity="${t.noche ? 0.85 : 0.6}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
  for (const [palabra, y] of palabras) for (const l of L.letrasDe(palabra, CX, y, 68, "9", 0.5, -0.4)) {
    let s = ""; const mover = (dy) => l.uso.replace(/translate\(([^ ]+) ([^)]+)\)/, (_, x, yy) => `translate(${x} ${n(Number(yy) + dy)})`);
    for (let k = FONDO; k >= 1; k--) s += `<g fill="${mezcla(t.noche ? "#25a84d" : "#0c5526", t.noche ? "#06250f" : "#062f16", k / FONDO)}">${mover(k)}</g>`;
    L.poner(`<g class="n" style="animation-delay:${n(0.5 + orden++ * 0.07)}s">${s}<g fill="${t.noche ? "#f4fff7" : "#1a8a3c"}">${l.uso}</g></g>`); caras.push(l.uso);
  }
  L.definir(`<clipPath id="nm">${caras.join("")}</clipPath>`);
  L.poner(`<g class="solo-anima" clip-path="url(#nm)"><path class="b" d="M${CX - 70} ${CY + 20}L${CX - 10} ${CY - 160}H${CX + 70}L${CX + 10} ${CY + 20}Z" fill="url(#br)"/></g>`);


  // Escudo de cada anillo y leyenda, en las dos medidas.
  const G = [], C = [], escudo = (x, y, num, l) => `<rect x="${n(x - l / 2)}" y="${n(y - l / 2)}" width="${l}" height="${l}" rx="${n(l * 0.23)}" fill="${t.senal}"/>` + L.texto(String(num), x, y + l * 0.245, l * 0.68, { color: "#fff", ancla: 0.5 });
  const partes = anillos.map((a) => a[idioma]);
  const leyenda = (capa, y, tam, l, aire, sep, cola) => {
    let x = CX - (partes.reduce((s, p) => s + l + aire + ancho(p, tam), 0) + sep * (partes.length - 1) + cola) / 2;
    partes.forEach((p, i) => { capa.push(escudo(x + l / 2, y - tam * 0.345, i + 1, l), L.texto(p, x + l + aire, y, tam, { color: t.tinta })); x += l + aire + ancho(p, tam) + sep; });
    return x;
  };
  anillos.forEach((_, i) => { const m = radios[i] + (cuantos[i] * (grosor + HUECO)) / 2; G.push(escudo(CX - m, CY + 27, i + 1, 22)); C.push(escudo(CX - m, CY + 32, i + 1, 32)); });
  G.push(L.texto(tx.hoy, CX + R_FUERA, CY + 32, 16, { color: t.fuerte, ancla: 1 })); C.push(L.texto(tx.hoy, CX + R_FUERA, CY + 42, 28, { color: t.fuerte, ancla: 1 }));
  G.push(L.texto(tx.rol, CX, CY + 34, 22, { color: t.tinta, ancla: 0.5 })); C.push(L.texto(tx.rol, CX, CY + 42, 31, { color: t.tinta, ancla: 0.5 }));
  const giro = [tx.lugar, ...tx.frases], turno = 3.4, total = turno * giro.length;
  L.css += `.f{animation:f ${n(total)}s infinite both}.f+.f{opacity:0}` + pasos("f", total, [[0, "opacity:0;transform:translateY(12px)"], [0.4, "opacity:1;transform:none"], [turno - 0.1, "opacity:1;transform:none"], [turno + 0.3, "opacity:0;transform:translateY(-12px)"], [total, "opacity:0;transform:translateY(-12px)"]]);
  G.push(giro.map((f, k) => L.texto(f, CX, CY + 59, 17, { color: k ? t.fuerte : t.medio, ancla: 0.5, extra: ` class="f" style="animation-delay:${n(k * turno - (k ? 0 : 0.4))}s"` })).join(""));
  const y = H - 14, cola = ancho(tx.pocos, 16) + 10 + 4 * 19 + 4 + ancho(tx.muchos, 16); let x = leyenda(G, y, 16, 22, 8, 26, 26 + cola);
  G.push(L.texto(tx.pocos, x, y, 16, { color: t.medio })); x += ancho(tx.pocos, 16) + 10;
  t.tonos.forEach((c, k) => { const h = 3 + k * 4; G.push(`<path d="M${n(x)} ${n(y - 2 - h)}v${h}a7 3.4 0 0 0 14 0v${-h}" fill="${t.lados[k]}"/><ellipse cx="${n(x + 7)}" cy="${n(y - 2 - h)}" rx="7" ry="3.4" fill="${c}"/>`); x += 19; });
  G.push(L.texto(tx.muchos, x + 4, y, 16, { color: t.medio }));
  leyenda(C, H - 12, 25, 33, 9, 22, 0);
  L.poner(`<g class="grande">${G.join("")}</g><g class="chico">${C.join("")}</g>`);
  return L.svg();
}

if (process.argv[1]?.endsWith("anillos.mjs"))
  for (const idioma of ["es", "en"]) for (const tema of ["claro", "oscuro"]) guardar(`anillos-${idioma}-${tema}.svg`, dibujar(proyectos, idioma, tema));
