// Señales de carretera: los botones, los meses, la avenida que separa las secciones y el cierre.
import { TXT } from "./anillos.mjs";
import { Lienzo, TEMAS, ancho, azar, guardar, mezcla, n, pasos } from "./lib.mjs";

const BLANCO = "#ffffff", SUAVE = "#c6eacf", ALTO = ["#1a8a3f", "#0f5a28"], CANTO = "#07351a";
// Placa con espesor. El borde blanco va por dentro, como en las señales de verdad.
const placa = (x, y, w, h, r, borde, dentro, espesor) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h + espesor)}" rx="${r}" fill="${CANTO}"/><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="url(#pl)"/>` +
  `<rect x="${n(x + dentro)}" y="${n(y + dentro)}" width="${n(w - dentro * 2)}" height="${n(h - dentro * 2)}" rx="${n(Math.max(r - dentro, 1.5))}" fill="none" stroke="${BLANCO}" stroke-width="${borde}"/>`;
const PINTURA = `<linearGradient id="pl" x2="0" y2="1"><stop offset="0" stop-color="${ALTO[0]}"/><stop offset="1" stop-color="${ALTO[1]}"/></linearGradient><linearGradient id="lz"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
// Flecha de autopista en una caja de 60 x 60, girada en grados.
const flecha = (x, y, lado, giro = 0, extra = "") => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(lado / 60)}) rotate(${giro} 30 30)"><path${extra} d="M30 3L55 30L47 37L36 26V58H24V26L13 37L5 30Z" fill="${BLANCO}"/></g>`;

// El reflejo que pasa por la placa cuando la alumbran los faros.
function reflejo(L, id, x, y, w, h, r, dur, demora) {
  L.definir(`<clipPath id="c${id}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}"/></clipPath>`);
  L.css += `.${id}{animation:${id} ${dur}s ${demora}s infinite both}` + pasos(id, dur, [[0, `transform:translateX(${n(-h - 60)}px)`], [1.1, `transform:translateX(${n(w + h)}px)`], [dur, `transform:translateX(${n(w + h)}px)`]]);
  return `<g class="solo-anima" clip-path="url(#c${id})"><path class="${id}" d="M${n(x)} ${n(y + h)}L${n(x + h * 0.5)} ${n(y)}h${n(34 + h * 0.25)}l${n(-h * 0.5)} ${n(h)}Z" fill="url(#lz)"/></g>`;
}

export function boton(texto, icono, orden) {
  const w = Math.ceil(ancho(texto, 20) + 42 + (icono ? 30 : 0)), L = new Lienzo(w, 54, texto); L.definir(PINTURA);
  L.css = `.q{animation:q 6s ${n(0.6 + orden * 0.22)}s infinite}` + pasos("q", 6, [[0, "transform:none"], [0.35, `transform:translateY(${icono === "correo" ? -3 : -9}px)`], [0.8, "transform:none"], [6, "transform:none"]]);
  L.poner(placa(0, 0, w, 48, 9, 2, 3.5, 5), L.texto(texto, 21, 31.2, 20, { color: BLANCO }));
  if (icono === "sale") L.poner(flecha(w - 42, 14, 20, 45, ` class="q"`));
  if (icono === "correo") L.poner(`<g transform="translate(${w - 42} 14)"><g class="q" fill="none" stroke="${BLANCO}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><rect x=".5" y="3" width="20" height="15" rx="2.5"/><path d="M1.500 5l9 7 9-7"/></g></g>`);
  L.poner(reflejo(L, "r", 0, 0, w, 48, 9, 6, n(0.3 + orden * 0.22)));
  return L;
}

export function mes(texto, orden) {
  const L = new Lienzo(64, 40, texto); L.definir(PINTURA);
  return L.poner(placa(0, 0, 64, 36, 7, 1.8, 3, 4), L.texto(texto, 32, 24.2, 18, { color: BLANCO, ancla: 0.5 }), reflejo(L, "r", 0, 0, 64, 36, 7, 7, n(0.3 + orden * 0.16)));
}

// El rol, debajo de la portada, y lo que hago pasando de a una frase: cada una entra cuando la anterior terminó de irse. En el celular se ve más grande.
export function rol(t, i) {
  const { rol: titulo, frases, lugar } = TXT[i], L = new Lienzo(1012, 96, `${titulo}. ${lugar}`, false), giro = [lugar, ...frases], turno = 3.4, total = turno * giro.length;
  L.css = `.chico{display:none}@media(max-width:560px){.chico{display:inline}.grande{display:none}}.f{animation:f ${n(total)}s infinite both}.f+.f{opacity:0}` + pasos("f", total, [[0, "opacity:0;transform:translateY(16px)"], [0.4, "opacity:1;transform:none"], [turno - 0.35, "opacity:1;transform:none"], [turno, "opacity:0;transform:translateY(-16px)"], [total, "opacity:0;transform:translateY(-16px)"]]);
  for (const [clase, a, b, y1, y2] of [["grande", 34, 22, 40, 77], ["chico", 48, 34, 42, 86]])
    L.poner(`<g class="${clase}">${L.texto(titulo, 506, y1, a, { peso: "9", color: t.tinta, ancla: 0.5 })}${giro.map((f, k) => L.texto(f, 506, y2, b, { color: k ? t.fuerte : t.medio, ancla: 0.5, extra: ` class="f" style="animation-delay:${n(k * turno - 0.4)}s"` })).join("")}</g>`);
  return L;
}

// Una cuadra con tráfico entre sección y sección.
export function avenida(t, semilla) {
  const W = 1012, H = 74, L = new Lienzo(W, H, ""), rnd = azar(semilla);
  L.definir(`<linearGradient id="de"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".14" stop-color="#fff"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="ma"><rect width="${W}" height="${H}" fill="url(#de)"/></mask>`,
    ...[["b", t.noche ? "#eafff0" : "#ffffff"], ["a", t.acento]].map(([id, c]) => `<linearGradient id="e${id}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="r${id}"><stop offset="0" stop-color="${c}"/><stop offset=".3" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`));
  let casas = "", arboles = "", luces = "";
  for (let x = 6; x < W - 10; ) {
    if (rnd() < 0.24) { for (let k = 0, m = 1 + Math.floor(rnd() * 3); k < m; k++, x += 12) { const [arriba, abajo] = rnd() < 0.28 ? [t.flor, mezcla(t.flor, "#3a1030", 0.4)] : t.arbol; arboles += `<circle cx="${n(x + 6)}" cy="34" r="6" fill="${abajo}"/><circle cx="${n(x + 6)}" cy="30" r="6" fill="${arriba}"/>`; } x += 4; continue; }
    const w = 16 + rnd() * 26, h = 4 + rnd() * 14, k = Math.floor(rnd() * 3), y = 22, tono = rnd() < 0.16 ? 1 + Math.floor(rnd() * 3) : -1, techo = tono < 0 ? t.bloque[k] : t.tonos[tono], pared = tono < 0 ? mezcla(t.pared, t.bloque[k], t.noche ? 0.25 : 0.05) : t.lados[tono];
    casas += `<rect x="${n(x)}" y="${n(y - h)}" width="${n(w)}" height="${n(17 + h)}" fill="${pared}"/><rect x="${n(x)}" y="${n(y - h)}" width="${n(w)}" height="17" fill="${techo}" stroke="${tono < 0 && !t.noche ? t.canto : mezcla(techo, "#ffffff", t.noche ? 0.14 : 0.35)}" stroke-width=".8"/>`;
    if (h > 8) for (let q = x + 5; q < x + w - 4; q += 6) if (rnd() < 0.6) luces += `M${n(q)} ${n(y + 17 - h / 2)}h0`;
    x += w + 4 + rnd() * 4;
  }
  const autos = (dir) => Array.from({ length: 4 }, (_, k) => {
    const dur = 9 + rnd() * 6, y = dir > 0 ? 59 : 50, c = dir > 0 ? "b" : "a", largo = 60 + rnd() * 60, pinta = ["#ffffff", "#2b3137", t.acento, "#1a7f37"][Math.floor(rnd() * 4)];
    return `<g class="v" style="animation-duration:${n(dur)}s;animation-delay:-${n((dur * (k + rnd() * 0.6)) / 4)}s">${t.noche ? `<rect x="${n(-largo)}" y="${y - 1.4}" width="${n(largo)}" height="2.8" rx="1.4" fill="url(#e${c})"/><circle cx="0" cy="${y}" r="10" fill="url(#r${c})"/><circle cx="0" cy="${y}" r="2" fill="#fff"/>` : `<rect x="-12" y="${y - 2}" width="14" height="7" rx="3" fill="#33443a" fill-opacity=".3"/><rect x="-12" y="${y - 4}" width="14" height="7" rx="3" fill="${pinta}"/><rect x="-6" y="${y - 3}" width="4" height="5" rx="1" fill="#6b8577"/>`}</g>`;
  }).join("");
  L.css = `.v{animation:v linear infinite}@keyframes v{from{transform:translateX(-20px)}to{transform:translateX(${W + 140}px)}}@keyframes ti{50%{opacity:.35}}`;
  return L.poner(`<g mask="url(#ma)"><rect y="42" width="${W}" height="26" fill="${t.canto}"/><rect y="41" width="${W}" height="23" fill="${t.calle}"/><path d="M0 54.500H${W}" stroke="${t.raya}" stroke-width="1.4" stroke-dasharray="12 12"/>${casas}<path d="${luces}" stroke="${t.noche ? "#ffe2a0" : "#9fc0ad"}" stroke-width="2.4" stroke-linecap="square"${t.noche ? ` style="animation:ti 5s infinite"` : ""}/>${arboles}<g class="solo-anima">${autos(1)}<g transform="translate(${W} 0) scale(-1 1)">${autos(-1)}</g></g></g>`);
}

// El cierre: una carretera vista desde el auto.
const VX = 506, VY = 262, AH = 396;
export function carretera(t, izq, der) {
  const L = new Lienzo(1012, AH, [der.pestana, der.titulo, der.detalle].join(". ")), rnd = azar(23), Q = 2.25, T = 2.1; L.definir(PINTURA);
  // Avanzar es agrandar todo desde el punto de fuga: cada objeto termina justo donde empezó el que venía adelante.
  L.css = `.av{animation:av ${T}s cubic-bezier(.333,.216,.667,.513) infinite}@keyframes av{to{transform:scale(${Q})}}@keyframes ti{50%{opacity:.25}}`;
  const cielo = t.noche ? ["#050c08", "#0d2417", "#2f8a50"] : ["#cfeaf0", "#e6f5f3", "#ffffff"], pasto = t.noche ? ["#12301e", "#0a1710"] : ["#b9dcc2", "#8fc79e"], asfalto = t.noche ? ["#2a3b32", "#141e18"] : ["#c9d3cd", "#a4b2aa"];
  L.definir(...[["ci", cielo], ["pa", pasto], ["as", asfalto]].map(([id, c]) => `<linearGradient id="${id}" x2="0" y2="1">${c.map((x, k) => `<stop offset="${n(k / (c.length - 1))}" stop-color="${x}"/>`).join("")}</linearGradient>`),
    `<clipPath id="mk"><rect width="1012" height="${AH}" rx="18"/></clipPath><radialGradient id="fa"><stop offset="0" stop-color="#ffd58a" stop-opacity=".95"/><stop offset=".25" stop-color="#ffc861" stop-opacity=".4"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient><radialGradient id="ro"><stop offset="0" stop-color="#ff5a4d"/><stop offset=".3" stop-color="#ff5a4d" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a4d" stop-opacity="0"/></radialGradient><radialGradient id="bl"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#f3fff6" stop-opacity=".55"/><stop offset="1" stop-color="#eafff0" stop-opacity="0"/></radialGradient>`);
  let fondo = `<rect width="1012" height="${VY + 2}" fill="url(#ci)"/>`;
  if (t.noche) fondo += [0, 1, 2].map((g) => `<path style="animation:ti ${3 + g}s -${g}s infinite" stroke="#dfffe9" stroke-width="${1.6 + g * 0.4}" stroke-linecap="round" d="${Array.from({ length: 26 }, () => `M${n(rnd() * 1012)} ${n(rnd() * 190)}h0`).join("")}"/>`).join("");
  else { L.css += `@keyframes nu{to{transform:translateX(60px)}}`; fondo += [[150, 214, 1], [470, 226, 0.7], [760, 208, 1.1], [930, 230, 0.8]].map(([x, y, e], k) => `<g style="animation:nu ${26 + k * 5}s infinite alternate ease-in-out"><path transform="translate(${x} ${y}) scale(${e})" d="M-46 12a14 14 0 0 1 6-27a22 22 0 0 1 40-9a18 18 0 0 1 30 10a13.500 13.500 0 0 1 10 26Z" fill="#fff"/></g>`).join(""); }
  // La ciudad en el horizonte.
  let edif = "", vent = ["", ""]; for (let x = -4; x < 1012; ) { const w = 14 + rnd() * 30, lejos = Math.abs(x + w / 2 - VX) / 506, h = 8 + rnd() * (46 - lejos * 24); edif += `M${n(x)} ${VY + 2}V${n(VY - h)}H${n(x + w)}V${VY + 2}Z`; for (let a = VY - h + 5; a < VY - 3; a += 6) for (let b = x + 4; b < x + w - 2; b += 5) if (rnd() < 0.4) vent[rnd() < 0.5 ? 0 : 1] += `M${n(b)} ${n(a)}h0`; x += w + rnd() * 5; }
  fondo += `<path d="${edif}" fill="${t.noche ? "#0b1d13" : "#a9c9b6"}"/>` + vent.map((d, k) => `<path d="${d}" stroke="${t.noche ? ["#ffe2a0", "#a9f5c1"][k] : "#d9ebdf"}" stroke-width="2" stroke-linecap="square"${t.noche ? ` style="animation:ti ${4 + k * 2}s infinite"` : ""}/>`).join("");
  fondo += `<rect y="${VY}" width="1012" height="${AH - VY}" fill="url(#pa)"/><path d="M${VX - 6} ${VY}H${VX + 6}L${VX + 700} ${AH}H${VX - 700}Z" fill="url(#as)"/>`;
  // Líneas de la calzada.
  const abajo = AH - VY, B = Math.sqrt(Q); let rayas = "";
  for (let k = -11; k <= 1; k++) for (const lado of [-1, 1]) { const a = B ** k, b = a * 1.2, x = lado * 325; rayas += `M${n(a * (x - 7))} ${n(a * abajo)}L${n(b * (x - 7))} ${n(b * abajo)}H${n(b * (x + 7))}L${n(a * (x + 7))} ${n(a * abajo)}Z`; }
  fondo += `<g transform="translate(${VX} ${VY})"><path d="M-.500 0L-660 ${abajo}h15L0 0L645 ${abajo}h15L.500 0Z" fill="${BLANCO}" fill-opacity="${t.noche ? 0.75 : 0.95}"/><path d="M0 0L-13 ${abajo}h8L0 0L5 ${abajo}h8Z" fill="${t.acento}"/><g class="av"><path d="${rayas}" fill="${BLANCO}" fill-opacity="${t.noche ? 0.85 : 1}"/></g></g>`;
  // Árboles y postes de luz al borde del camino.
  const hoja = (c, s) => `<circle cx="-34" cy="-124" r="40" fill="${s}"/><circle cx="34" cy="-120" r="42" fill="${s}"/><circle cy="-164" r="50" fill="${s}"/><circle cx="-36" cy="-132" r="35" fill="${c}"/><circle cx="30" cy="-130" r="36" fill="${c}"/><circle cx="-2" cy="-174" r="44" fill="${c}"/>`;
  L.definir(`<g id="ar"><ellipse rx="58" ry="11" fill="#04120a" fill-opacity="${t.sombra * 0.6}"/><path d="M-9 0C-13-40-7-70-5-110H6C7-70 13-40 10 0Z" fill="${t.noche ? "#1b2a20" : "#8a6a4d"}"/>${hoja(t.flor, mezcla(t.flor, "#3a1030", 0.38))}</g>`,
    `<g id="po"><ellipse rx="26" ry="6" fill="#04120a" fill-opacity="${t.sombra * 0.6}"/><path d="M0 0V-250Q0-272-24-272H-70" fill="none" stroke="${t.noche ? "#4b6b59" : "#7d9185"}" stroke-width="8" stroke-linecap="round"/><rect x="-96" y="-279" width="40" height="11" rx="5" fill="${t.noche ? "#fff1cf" : "#5f7367"}"/>${t.noche ? `<circle cx="-76" cy="-268" r="78" fill="url(#fa)"/>` : ""}</g>`,
    `<g id="av2"><ellipse rx="58" ry="11" fill="#04120a" fill-opacity="${t.sombra * 0.6}"/><path d="M-9 0C-13-40-7-70-5-110H6C7-70 13-40 10 0Z" fill="${t.noche ? "#1b2a20" : "#8a6a4d"}"/>${hoja(t.noche ? "#2a8a49" : "#5fbf7a", t.noche ? "#12401f" : "#3a8f55")}</g>`);
  let borde = ""; for (let k = -5; k <= 1; k++) for (const [id, f, x] of [["av2", 1, 830], ["po", 1.24, 735], ["ar", 1.55, 850], ["po", 1.9, 735]]) { const s = Q ** (k - 0.35) * f; for (const lado of [-1, 1]) borde += `<use href="#${id}" transform="translate(${n(lado * x * s)} ${n(abajo * s)}) scale(${n(-lado * -1 * s * 0.92)} ${n(s * 0.92)})"/>`; }
  fondo += `<g transform="translate(${VX} ${VY})"><g class="av">${borde}</g></g>`;
  // Autos: los que vienen y el que va adelante.
  const S = [0.035, 0.07, 0.14, 0.28, 0.56, 1.12, 2.24], frente = (luz) => `<ellipse cx="0" cy="3" rx="80" ry="11" fill="#04120a" fill-opacity=".5"/><path d="M-60-12h24V3q0 4-4 4h-16q-4 0-4-4ZM36-12h24V3q0 4-4 4h-16q-4 0-4-4Z" fill="#0c120f"/><path d="M-62-60h-12q-5 0-5 5v5q0 4 5 4h14ZM62-60h12q5 0 5 5v5q0 4-5 4h-14Z" fill="${mezcla(luz, "#04120a", 0.25)}"/><path d="M-66-8V-40Q-66-50-54-53L-42-80Q-39-87-31-87H31Q39-87 42-80L54-53Q66-50 66-40V-8Q66 0 58 0H-58Q-66 0-66-8Z" fill="${luz}"/><path d="M-40-54L-31-78H31L40-54Z" fill="${t.noche ? "#0a130e" : "#40584b"}"/><path d="M-18-54L-9-78H4L-5-54Z" fill="#ffffff" fill-opacity="${t.noche ? 0.1 : 0.22}"/><path d="M-66-14H66" stroke="${mezcla(luz, "#04120a", 0.3)}" stroke-width="3"/>`;
  L.css += [0, 1].map((k) => `.vi${k}{animation:vi 4.6s ${n(k * -2.7)}s linear infinite}`).join("") + `@keyframes vi{${S.map((s, k) => `${n((k / (S.length - 1)) * 100)}%{transform:scale(${s})}`).join("")}}@keyframes ba{50%{transform:translate(3px,-1.500px)}}`;
  const faros = (c) => [-1, 1].map((l) => (t.noche ? `<circle cx="${l * 46}" cy="-30" r="62" fill="url(#${c})"/>` : "") + `<ellipse cx="${l * 46}" cy="-30" rx="13" ry="8" fill="${c === "bl" ? "#fffdf0" : "#ff5a4d"}"/>`).join("");
  fondo += `<g class="solo-anima" transform="translate(${VX} ${VY})">${[[-170, "#e9f2ec"], [-490, t.acento]].map(([x, c], k) => `<g class="vi${k}"><g transform="translate(${x} ${abajo})">${frente(t.noche ? mezcla(c, "#0b1510", 0.82) : c)}<rect x="-24" y="-35" width="48" height="12" rx="4" fill="#0c120f"/>${faros("bl")}</g></g>`).join("")}</g>` +
    `<g transform="translate(${VX + 0.4 * 170} ${VY + 0.4 * abajo}) scale(.4)"><g style="animation:ba 1.300s infinite ease-in-out">${frente(t.noche ? "#17402a" : "#1a7f37")}${faros("ro")}<rect x="-15" y="-26" width="30" height="13" rx="2" fill="#f4fff7"/></g></g>`;
  // Pórtico con los dos carteles.
  const acero = t.noche ? ["#8fa89a", "#3f5649"] : ["#e9f2ec", "#93a89b"], PASO = 23; let malla = ""; for (let k = 0; k < 40; k++) malla += `M${46 + k * PASO} ${k % 2 ? 62 : 90}l${PASO} ${k % 2 ? 28 : -28}`;
  L.definir(`<linearGradient id="ac"><stop offset="0" stop-color="${acero[0]}"/><stop offset="1" stop-color="${acero[1]}"/></linearGradient><linearGradient id="cl" x2="0" y2="1"><stop offset="0" stop-color="#eafff0" stop-opacity=".5"/><stop offset="1" stop-color="#eafff0" stop-opacity="0"/></linearGradient>`);
  let p = [46, 966].map((x) => `<ellipse cx="${x}" cy="342" rx="34" ry="8" fill="#04120a" fill-opacity="${t.noche ? 0.45 : 0.2}"/><rect x="${x - 9}" y="44" width="18" height="296" rx="4" fill="url(#ac)"/><rect x="${x - 19}" y="330" width="38" height="13" rx="3" fill="url(#ac)"/>`).join("") + `<g fill="none" stroke="${acero[1]}" stroke-width="3.4"><path d="${malla}"/><path stroke-width="6" stroke="${acero[0]}" d="M46 62H966M46 90H966"/></g>`;
  const cartel = (x, { pestana, titulo, detalle, giro }, id) => {
    const w = 402; let s = "";
    if (pestana) { const q = ancho(pestana, 21) + 38; s += placa(x + w - q, 8, q, 46, 9, 2.4, 4.5, 4) + L.texto(pestana, x + w - q / 2, 37.6, 21, { color: BLANCO, ancla: 0.5 }); }
    s += placa(x, 48, w, 140, 14, 3.4, 6.5, 8) + (t.noche ? `<path d="M${x + 14} 55H${x + w - 14}L${x + w - 60} 150H${x + 60}Z" fill="url(#cl)" fill-opacity=".35"/>` : "") + L.texto(titulo, x + 28, 115, Math.min(41, (41 * 270) / ancho(titulo, 41, "9")), { peso: "9", color: BLANCO, aire: -0.3 }) + L.texto(detalle, x + 28, 155, 22, { color: SUAVE });
    L.css += `.f${id}{animation:f${id} 1.7s infinite ease-in-out}@keyframes f${id}{50%{transform:translateY(-11px)}}`;
    return s + flecha(x + w - 90, 88, 62, giro, ` class="f${id}"`) + reflejo(L, `b${id}`, x, 48, w, 140, 14, 7, id ? 1.7 : 0.9);
  };
  p += cartel(84, izq, 0) + cartel(526, der, 1);
  L.poner(`<g clip-path="url(#mk)">${fondo}${p}</g><rect x=".75" y=".75" width="1010.5" height="${AH - 1.5}" rx="18" fill="none" stroke="${t.borde}" stroke-width="1.5"/>`);
  return L;
}

const BOTONES = {
  es: [["portafolio", "Portafolio", "sale"], ["linkedin", "LinkedIn", "sale"], ["correo", "Correo", "correo"], ["idioma", "English"], ["casos", "Ver los 17 casos de estudio", "sale"]],
  en: [["portafolio", "Portfolio", "sale"], ["linkedin", "LinkedIn", "sale"], ["correo", "Email", "correo"], ["idioma", "Español"], ["casos", "See all 17 case studies", "sale"]],
};
const MESES = { es: ["dic", "nov", "sep", "may", "mar"], en: ["Dec", "Nov", "Sep", "May", "Mar"] };
const CARTELES = {
  es: [{ titulo: "Gracias por pasar", detalle: "Buen viaje", giro: 0 }, { pestana: "Próxima salida", titulo: "Tu proyecto", detalle: "Contame qué necesitás", giro: 45 }],
  en: [{ titulo: "Thanks for visiting", detalle: "Safe travels", giro: 0 }, { pestana: "Next exit", titulo: "Your project", detalle: "Tell me what you need", giro: 45 }],
};

if (process.argv[1]?.endsWith("senales.mjs")) {
  for (const i of ["es", "en"]) {
    BOTONES[i].forEach(([id, texto, icono], k) => guardar(`boton-${id}-${i}.svg`, boton(texto, icono, k).svg()));
    MESES[i].forEach((m, k) => guardar(`mes-${MESES.es[k]}-${i}.svg`, mes(m, k).svg()));
    for (const tema of ["claro", "oscuro"]) {
      guardar(`cierre-${i}-${tema}.svg`, carretera(TEMAS[tema], ...CARTELES[i]).svg());
      guardar(`rol-${i}-${tema}.svg`, rol(TEMAS[tema], i).svg());
    }
  }
  for (const tema of ["claro", "oscuro"]) [11, 58].forEach((semilla, k) => guardar(`avenida-${k + 1}-${tema}.svg`, avenida(TEMAS[tema], semilla).svg()));
}
