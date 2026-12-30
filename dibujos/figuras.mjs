// Una escena por proyecto: muestra cómo funciona, no cómo se ve.
import { Lienzo, TEMAS, ancho, azar, guardar, mezcla, n, pasos } from "./lib.mjs";

const W = 480, H = 320, AIRE = 26; // el aire de abajo separa una fila de la otra en el README
const linea = (d, c, g = 3, x = "", punta = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="${punta}" stroke-linejoin="round"${x}/>`;
const caja = (x, y, w, h, r, f, c = "none", g = 0, e = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}"${g ? ` stroke="${c}" stroke-width="${g}"` : ""}${e}/>`;
const bola = (x, y, r, f, e = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${e}/>`;
// Con volumen: la pared asoma por debajo de la cara.
const cubo = (x, y, w, h, r, alto, cara, pared, borde = "none", e = "") => `<g${e}>${caja(x, y, w, h + alto, r, pared)}${caja(x, y, w, h, r, cara, borde, borde === "none" ? 0 : 1.2)}</g>`;
const disco = (x, y, rx, ry, alto, cara, pared, e = "") => `<g${e}><path d="M${n(x - rx)} ${n(y)}v${alto}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-alto}Z" fill="${pared}"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${cara}"/></g>`;

function escena(t, titulo) {
  const L = new Lienzo(W, H + AIRE, titulo);
  L.definir(`<linearGradient id="fo" x2="0" y2="1"><stop offset="0" stop-color="${t.panel[0]}"/><stop offset="1" stop-color="${t.panel[1]}"/></linearGradient>`,
    `<radialGradient id="lu" cx=".5" cy=".4" r=".62"><stop offset="0" stop-color="${t.luz}" stop-opacity="${t.noche ? 0.42 : 1}"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="me" x2="0" y2="1"><stop offset="0" stop-color="${t.metal[0]}"/><stop offset="1" stop-color="${t.metal[1]}"/></linearGradient>`,
    `<radialGradient id="gl"><stop offset="0" stop-color="${t.vivo}" stop-opacity="${t.noche ? 0.75 : 0.45}"/><stop offset="1" stop-color="${t.vivo}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="so"><stop offset="0" stop-color="#04120a" stop-opacity="${t.sombra * 1.5}"/><stop offset="1" stop-color="#04120a" stop-opacity="0"/></radialGradient>`,
    `<clipPath id="pa"><rect width="${W}" height="${H}" rx="18"/></clipPath>`);
  L.poner(caja(0.75, 0.75, W - 1.5, H - 1.5, 18, "url(#fo)", t.borde, 1.5), caja(1.5, 1.5, W - 3, H - 3, 17, "url(#lu)"));
  L.sombra = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="url(#so)"/>`;
  L.brillo = (x, y, r, e = "") => bola(x, y, r, "url(#gl)", e);
  // Onda que se abre sobre el piso cada vez que pasa algo.
  L.onda = (id, x, y, r, dur, cuando, color = t.vivo, aplasta = 0.55) => {
    L.css += `.${id}{opacity:0;animation:${id} ${dur}s infinite}` + pasos(id, dur, [[0, "transform:scale(.2);opacity:0"], [cuando, "transform:scale(.2);opacity:0"], [cuando + 0.05, "transform:scale(.25);opacity:1"], [cuando + 0.95, "transform:scale(1);opacity:0"], [dur, "transform:scale(1);opacity:0"]]);
    return `<g class="solo-anima" transform="translate(${n(x)} ${n(y)}) scale(1 ${aplasta})"><circle r="${r}" class="${id}" fill="none" stroke="${color}" stroke-width="3.4"/></g>`;
  };
  // Enciende algo en un momento de la vuelta y lo apaga al final.
  L.prende = (id, dur, cuando, apagado, prendido, hasta = dur - 0.5, tarda = 0.2) => { L.css += `.${id}{animation:${id} ${dur}s infinite}` + pasos(id, dur, [[0, apagado], [cuando, apagado], [cuando + tarda, prendido], [hasta, prendido], [Math.min(hasta + 0.35, dur), apagado], [dur, apagado]]); return ` class="${id}"`; };
  return L;
}

export const FIGURAS = {
  // Tablero eléctrico: cada etapa sube su llave, recibe corriente y queda firmada.
  bbti(t, i) {
    const L = escena(t, i("Tablero eléctrico con cinco llaves que se encienden una por una y se firman: ingeniería, logística, producción, pruebas y entrega", "Electrical panel with five switches that turn on and get signed one by one: engineering, logistics, production, testing and delivery"));
    const et = i(["Ingeniería", "Logística", "Producción", "Pruebas", "Entrega"], ["Engineering", "Logistics", "Production", "Testing", "Delivery"]), D = 12.5;
    const firmas = ["c4-14 9-20 11-12s-8 18-3 12 9-16 13-14-3 14 2 11 8-13 12-10 1 9 6 7 8-7 14-6 10 2 18-2", "c8-20 14-22 12-10s-9 14-4 13 10-18 14-15 0 12 5 11 6-9 10-9 2 8 7 7 12-9 24-9", "c2-18 8-24 10-16s-6 20-2 18 12-20 16-16-6 14 0 13 10-14 14-11 0 10 5 9 9-3 17-6", "c10-6 14-22 10-20s-8 24-2 21 8-15 13-13-2 11 3 10 7-11 11-9 2 7 8 6 10-8 21-5", "c6-16 12-20 12-13s-10 17-5 15 11-19 15-15-4 13 1 12 9-12 13-10 1 9 6 8 11-6 18-8"];
    L.poner(L.sombra(240, 302, 226, 15), cubo(26, 16, 428, 276, 16, 9, "url(#me)", t.canto, t.noche ? "#4a6b57" : "#cfdfd5"), caja(42, 32, 396, 244, 9, t.hueco), ...[[34, 24], [446, 24], [34, 284], [446, 284]].map(([x, y]) => bola(x, y, 2.6, t.canto)));
    const Y = (k) => 58 + k * 48, nodo = (k) => `M66 ${k ? Y(k - 1) : 32}V${Y(k)}H86`;
    L.poner(linea(`M66 32V${Y(4)}${et.map((_, k) => `M66 ${Y(k)}H86`).join("")}`, t.noche ? "#33503f" : "#b3c6ba", 5));
    L.css = `@keyframes co{to{stroke-dashoffset:-14}}`;
    et.forEach((e, k) => {
      const y = Y(k), a = 0.8 + k * 1.3, lila = L.prende(`co${k}`, D, a + 0.05, "opacity:0", "opacity:1");
      L.poner(`<g${lila}>${linea(nodo(k), t.fuerte, 5)}${linea(nodo(k), t.noche ? "#e9fff0" : "#c9f5d5", 2, ` stroke-dasharray="5 9" style="animation:co .5s linear infinite"`)}</g>`);
      L.poner(cubo(86, y - 16, 70, 29, 7, 6, t.noche ? "#41604f" : "#ffffff", t.noche ? "#16261d" : "#a9bdb0", t.noche ? "#5d8270" : "#cbd9d0"), caja(93, y - 9.5, 56, 16, 5, t.noche ? "#0d1812" : "#d3e0d8"));
      L.poner(`<g${L.prende(`k${k}`, D, a, "transform:translateX(-26px)", "transform:none", D - 0.5, 0.13)}>${cubo(121, y - 11.5, 26, 17, 5, 4, t.noche ? "#8aa396" : "#8fa397", t.noche ? "#3a4d42" : "#5f7367")}${cubo(121, y - 11.5, 26, 17, 5, 4, t.fuerte, t.lados[1], "none", L.prende(`j${k}`, D, a, "opacity:0", "opacity:1", D - 0.5, 0.13))}</g>`);
      L.poner(L.brillo(154, y, 26, L.prende(`g${k}`, D, a, "opacity:0", "opacity:1")), `<g class="solo-anima" transform="translate(160 ${y - 3})">${linea("M0-9V-17M8-5L14-11M10 3H18M8 10L13 15", t.acento, 3, L.prende(`x${k}`, D, a + 0.05, "opacity:0;transform:scale(.3)", "opacity:1;transform:none", a + 0.22, 0.1))}</g>`);
      L.poner(L.texto(e, 178, y + 7.5, 23, { color: t.tinta, extra: L.prende(`e${k}`, D, a, "opacity:.45", "opacity:1") }));
      L.poner(linea(`M332 ${y + 11}H424`, t.noche ? "#3a5446" : "#b9cabf", 2), linea(`M336 ${y + 8}${firmas[k]}`, t.fuerte, 2.8, ` pathLength="1" stroke-dasharray="1.02 2"${L.prende(`f${k}`, D, a + 0.3, "stroke-dashoffset:1.02;opacity:1", "stroke-dashoffset:0;opacity:1", D - 0.5, 0.75)}`));
    });
    L.poner(`<rect x="26" y="16" width="428" height="276" rx="16" pathLength="100" fill="none" stroke="${t.vivo}" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 100" stroke-dashoffset="14"${L.prende("vu", D, 7.4, "stroke-dashoffset:14;opacity:0", "stroke-dashoffset:-100;opacity:1", 10.2, 2.6)}/>`);
    return L;
  },

  // El pedido sale de la tienda, pasa por sus seis estados y llega a la casa.
  kdb(t, i) {
    const L = escena(t, i("Un pedido sale de la tienda y recorre seis paradas hasta la casa: recibido, confirmado, en proceso, listo, enviado y entregado", "An order leaves the store and moves through six stops to the house: received, confirmed, in progress, ready, shipped and delivered"));
    const e = i(["Recibido", "Confirmado", "En proceso", "Listo", "Enviado", "Entregado"], ["Received", "Confirmed", "In progress", "Ready", "Shipped", "Delivered"]), D = 13.5;
    const P = "M66 74H366a43 43 0 0 1 0 86H114a43 43 0 0 0 0 86H392", A = Math.PI * 43, T = 300 + A + 252 + A + 278;
    const xy = (f) => { let d = f * T; if (d <= 300) return [66 + d, 74]; d -= 300; if (d <= A) { const a = d / 43; return [366 + 43 * Math.sin(a), 117 - 43 * Math.cos(a)]; } d -= A; if (d <= 252) return [366 - d, 160]; d -= 252; if (d <= A) { const a = d / 43; return [114 - 43 * Math.sin(a), 203 - 43 * Math.cos(a)]; } d -= A; return [114 + d, 246]; };
    const F = [0, 220, 352 + A, 520 + A, 648 + 2 * A, T].map((d) => d / T), q = [0.9, 2.7, 4.5, 6.3, 8.1, 9.9], VIAJE = 1.05;
    const llega = [[0, "stroke-dashoffset:1"]], mueve = [[0, "offset-distance:0%"]], salta = [[0, "transform:none"]];
    F.forEach((f, k) => { const s = k ? q[k - 1] + VIAJE : 0.01; for (const x of [s, q[k]]) { llega.push([x, `stroke-dashoffset:${n(1 - f)}`]); mueve.push([x, `offset-distance:${n(f * 100)}%`]); } if (k) { const o = q[k - 1]; salta.push([o, "transform:scale(1.08,.9)"], [o + 0.26, "transform:translateY(-15px) scale(.96,1.05)"], [o + 0.52, "transform:scale(1.06,.94)"], [o + 0.78, "transform:translateY(-10px)"], [o + VIAJE, "transform:scale(1.1,.88)"], [o + VIAJE + 0.16, "transform:none"]); } });
    llega.push([12.9, "stroke-dashoffset:0;opacity:1"], [13.3, "stroke-dashoffset:0;opacity:0"], [D, "stroke-dashoffset:1;opacity:0"]); mueve.push([12.9, "offset-distance:100%;opacity:1"], [13.2, "offset-distance:100%;opacity:0"], [13.25, "offset-distance:0%;opacity:0"], [D, "offset-distance:0%;opacity:1"]); salta.push([D, "transform:none"]);
    L.css = `.v{stroke-dashoffset:0;animation:v ${D}s infinite}.m{offset-path:path("${P}");offset-rotate:0deg;offset-distance:100%;animation:m ${D}s infinite}.s{animation:s ${D}s infinite}@keyframes ra{to{stroke-dashoffset:-22}}` + pasos("v", D, llega) + pasos("m", D, mueve) + pasos("s", D, salta);
    L.poner(linea(P, "#04120a", 40, ` stroke-opacity="${t.sombra * 0.55}" transform="translate(0 10)"`), linea(P, t.canto, 32, ` transform="translate(0 7)"`), linea(P, t.noche ? "#3b5747" : "#ffffff", 32), linea(P, t.noche ? "#24362c" : "#c9d7ce", 28), linea(P, t.noche ? "#53705f" : "#ffffff", 2.6, ` stroke-dasharray="10 12" style="animation:ra 1.1s linear infinite"`));
    L.poner(linea(P, t.vivo, 20, ` stroke-opacity=".22" pathLength="1" stroke-dasharray="1 2" class="v"`), linea(P, t.fuerte, 9, ` pathLength="1" stroke-dasharray="1 2" class="v"`));
    // Tienda y casa.
    L.poner(L.sombra(66, 54, 34, 7), cubo(44, 26, 44, 24, 3, 4, "url(#me)", t.canto, t.borde), caja(51, 34, 13, 16, 2, t.noche ? "#ffd58a" : "#bfe6cc"), caja(69, 34, 13, 10, 2, t.noche ? "#ffd58a" : "#bfe6cc"), `<path d="M40 27L46 12H86L92 27Z" fill="${t.senal}"/>`, ...[0, 1, 2, 3, 4].map((k) => `<path d="M${40 + k * 10.4} 27h10.4v2a5.2 5.2 0 0 1-10.4 0Z" fill="${k % 2 ? "#ffffff" : t.vivo}"/>`));
    L.poner(L.sombra(434, 233, 38, 8), cubo(408, 192, 50, 36, 3, 5, "url(#me)", t.canto, t.borde), caja(446, 172, 7, 16, 1, t.canto), `<path d="M399 195L433 163L467 195Z" fill="${t.senal}"/><path d="M399 195L433 163L467 195" fill="none" stroke="${t.vivo}" stroke-width="2.4" stroke-linejoin="round"/>`,
      ...[[415, 201, 13, 12], [434, 203, 15, 25]].map(([x, y, w, h], k) => caja(x, y, w, h, 2, t.noche ? "#22342a" : "#b4c6ba") + caja(x, y, w, h, 2, "#ffc861", "none", 0, L.prende(`ca${k}`, D, q[4] + VIAJE + 0.05, "opacity:0", "opacity:1", 12.9))), L.brillo(434, 206, 54, L.prende("cb", D, q[4] + VIAJE + 0.05, "opacity:0", "opacity:1", 12.9)));
    F.forEach((f, k) => {
      const [x, y] = xy(f), s = k ? q[k - 1] + VIAJE : 0.05;
      L.poner(L.onda(`w${k}`, x, y + 2, 40, D, s), disco(x, y - 1, 11, 9, 4, t.noche ? "#6c8a79" : "#ffffff", t.noche ? "#1d2f25" : "#8ba394"), disco(x, y - 1, 11, 9, 4, t.vivo, t.lados[1], k ? L.prende(`d${k}`, D, s, "opacity:0", "opacity:1", 12.9) : ""));
      L.poner(L.texto(e[k], k === 0 ? x - 20 : k === 5 ? x + 22 : x, y + 41, 18.5, { color: t.tinta, ancla: k === 0 ? 0 : 0.5 }));
    });
    const papel = [t.vivo, t.acento, t.flor, "#ffffff", t.fuerte], rnd = azar(9);
    L.css += `.cf{transform-box:fill-box;transform-origin:center;opacity:0;animation:cf ${D}s infinite cubic-bezier(.15,.7,.5,1)}` + pasos("cf", D, [[0, "transform:none;opacity:0"], [q[4] + VIAJE, "transform:none;opacity:0"], [q[4] + VIAJE + 0.06, "transform:none;opacity:1"], [q[4] + VIAJE + 1, "transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:1"], [q[4] + VIAJE + 1.7, "transform:translate(var(--x),calc(var(--y) + 26px)) rotate(var(--r));opacity:0"], [D, "opacity:0"]]);
    L.poner(`<g class="solo-anima">${Array.from({ length: 22 }, (_, k) => { const a = -Math.PI * (0.1 + 0.8 * rnd()), r = 40 + rnd() * 62; return `<rect class="cf" x="414" y="214" width="${n(5 + rnd() * 4)}" height="4.5" rx="1" fill="${papel[k % 5]}" style="--x:${n(Math.cos(a) * r)}px;--y:${n(Math.sin(a) * r)}px;--r:${n(rnd() * 520 - 260)}deg"/>`; }).join("")}</g>`);
    L.poner(`<g class="m">${L.sombra(0, 3, 24, 9)}<g class="s"><path d="M-19-27L0-17V6L-19-4Z" fill="#e59a3c"/><path d="M19-27L0-17V6L19-4Z" fill="#b97325"/><path d="M0-37L19-27L0-17L-19-27Z" fill="#ffc67a"/><path d="M-9.5-32L9.5-22V-13L4.500-10.500V-19.500L-14.500-29.500Z" fill="#fff" fill-opacity=".75"/></g></g>`);
    return L;
  },

  // La lupa recorre treinta días y se detiene en la ráfaga que delata.
  mirkkkov(t, i) {
    const L = escena(t, i("Una lupa recorre treinta días de actividad de una PC y se detiene en una ráfaga de archivos borrados", "A magnifying glass moves over thirty days of PC activity and stops on a burst of deleted files")), D = 10;
    const az = azar(7), X0 = 44, X1 = 436, dia = (X1 - X0) / 30, B = [138, 196], Q = X0 + 28.45 * dia; let a = "", r = "", c = "";
    for (let d = 0; d < 30; d++) { const x = X0 + d * dia, libre = d % 7 === 5 || d === 17; if (libre) continue; for (let k = 0; k < 3; k++) { const u = x + 1.6 + k * 4; a += `M${n(u)} ${B[0]}v${n(-(7 + az() * 32))}`; if (az() > 0.3 && Math.abs(u - Q) > 15) a += `M${n(u)} ${B[1]}v${n(-(4 + az() * 22))}`; } c += `M${n(x + 1)} 226h${n(5 + az() * 6)}`; }
    for (let k = 0; k < 7; k++) r += `M${n(Q - 9 + k * 3.4)} ${B[1]}v${n(-(24 + az() * 13))}`;
    const M = 1.75, R = 47, cy = 176, x0 = -78, x1 = Q, tr = (x) => `transform:translateX(${n(x)}px)`, de = (x) => `transform:translate(${n(-x * M)}px,${n(-cy * M)}px) scale(${M})`;
    const T0 = 0.3, T1 = 5.2, suave = "animation-timing-function:cubic-bezier(.45,0,.35,1)";
    L.css = `.l{${tr(x1)};animation:l ${D}s infinite}.i{${de(x1)};animation:i ${D}s infinite}.b{animation:b ${D}s infinite;transform-origin:${X0}px 0}.r{transform-box:fill-box;transform-origin:50% 100%;animation:r .42s infinite alternate ease-in-out}@keyframes r{to{transform:scaleY(.82)}}` +
      pasos("l", D, [[0, tr(x0)], [T0, `${tr(x0)};${suave}`], [T1, tr(x1)], [9.3, `${tr(x1)};opacity:1`], [9.7, `${tr(x1)};opacity:0`], [9.75, `${tr(x0)};opacity:0`], [D, tr(x0)]]) + pasos("i", D, [[0, de(x0)], [T0, `${de(x0)};${suave}`], [T1, de(x1)], [9.72, de(x1)], [9.75, de(x0)], [D, de(x0)]]) +
      pasos("b", D, [[0, "transform:scaleX(0)"], [T0, `transform:scaleX(0);${suave}`], [T1, "transform:scaleX(1);opacity:1"], [9.3, "transform:scaleX(1);opacity:1"], [9.7, "transform:scaleX(1);opacity:0"], [D, "transform:scaleX(0);opacity:0"]]);
    L.definir(`<path id="ba" d="${a}"/><path id="ra" d="${r}"/><path id="ta" d="${c}"/><clipPath id="ya"><rect class="b" x="${x0}" y="70" width="${n(x1 - x0)}" height="180"/></clipPath><clipPath id="le"><circle r="${R}"/></clipPath>`);
    // El recorte de lo ya revisado crece junto con la lupa.
    L.css = L.css.replace(`.b{animation:b ${D}s infinite;transform-origin:${X0}px 0}`, `.b{animation:b ${D}s infinite;transform-origin:${x0}px 0}`);
    const barras = (col, bor) => `<g fill="none" stroke-linecap="round"><use href="#ba" stroke="${col}" stroke-width="2.7"/><use href="#ra" stroke="${bor}" stroke-width="2.4"/><use href="#ta" stroke="${col}" stroke-width="7" stroke-linecap="butt"/></g>`, rieles = linea(`M28 ${B[0] + 1.5}H452M28 ${B[1] + 1.5}H452`, t.noche ? "#2f4a3b" : "#c2d2c8", 1.6);
    L.poner(L.sombra(240, 262, 224, 13), cubo(22, 82, 436, 162, 13, 10, "url(#me)", t.canto, t.noche ? "#4a6b57" : "#cfdfd5"), caja(30, 90, 420, 146, 8, t.hueco), rieles, barras(t.noche ? "#5b7567" : "#9db1a5", t.noche ? "#5b7567" : "#9db1a5"), `<g clip-path="url(#ya)">${barras(t.vivo, t.acento)}</g>`);
    L.poner(L.texto(i("hace 30 días", "30 days ago"), 26, 285, 18.5, { color: t.medio }), L.texto(i("hoy", "today"), 454, 285, 18.5, { color: t.medio, ancla: 1 }));
    L.poner(L.onda("on", Q, cy, 92, D, T1 + 0.05, t.acento, 1), L.onda("om", Q, cy, 92, D, T1 + 0.75, t.acento, 1));
    L.poner(`<g class="l"><g transform="translate(0 ${cy})"><path d="M-33 35L-64 68" stroke="${t.canto}" stroke-width="15" stroke-linecap="round" transform="translate(0 4)"/><path d="M-33 35L-64 68" stroke="${t.senal}" stroke-width="15" stroke-linecap="round"/><path d="M-37 37L-62 63" stroke="${t.vivo}" stroke-width="3" stroke-linecap="round" stroke-opacity=".7"/><circle r="${R + 4}" cy="4" fill="${t.canto}"/><circle r="${R}" fill="${t.noche ? "#0f1f16" : "#f9fdfb"}"/><g clip-path="url(#le)"><g class="i">${rieles}${barras(t.vivo, t.acento)}</g></g><circle r="${R + 1}" fill="none" stroke="${t.noche ? "#dfeee5" : "#2b3a31"}" stroke-width="6.5"/><path d="M-31-18A36 36 0 0 1-6-35" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" fill="none"/></g></g>`);
    const aviso = i("ráfaga de borrados", "burst of deletions"), w = ancho(aviso, 21) + 30;
    L.poner(`<g${L.prende("av", D, T1 + 0.15, "opacity:0;transform:translateY(12px)", "opacity:1;transform:none", 9.3, 0.3)}>${cubo(452 - w, 26, w, 38, 9, 5, t.acento, mezcla(t.acento, "#3a2000", 0.45))}<path d="M${n(Q - 9)} 62h18l-9 13Z" fill="${mezcla(t.acento, "#3a2000", 0.45)}"/>${L.texto(aviso, 452 - w / 2, 52.5, 21, { color: "#231400", ancla: 0.5 })}</g>`);
    return L;
  },

  // El poste gira, la agenda se llena y sale el comprobante. Todo sin internet.
  barberko(t, i) {
    const L = escena(t, i("Un poste de barbería gira mientras se llena la agenda de tres barberos y se imprime un comprobante, sin conexión a internet", "A barber pole spins while the schedule of three barbers fills up and a receipt prints, with no internet connection")), D = 10;
    // Poste.
    L.definir(`<clipPath id="po"><rect x="34" y="66" width="38" height="180"/></clipPath><linearGradient id="ci"><stop offset="0" stop-color="#04120a" stop-opacity=".55"/><stop offset=".32" stop-color="#ffffff" stop-opacity=".5"/><stop offset=".55" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#04120a" stop-opacity=".5"/></linearGradient>`);
    let franjas = ""; for (let k = -1; k < 8; k++) franjas += `<path d="M30 ${70 + k * 36}L76 ${44 + k * 36}v12L30 ${82 + k * 36}Z" fill="${t.fuerte}"/><path d="M30 ${88 + k * 36}L76 ${62 + k * 36}v12L30 ${100 + k * 36}Z" fill="${t.senal}"/>`;
    L.css = `@keyframes gi{to{transform:translateY(-36px)}}`;
    L.poner(L.sombra(53, 284, 40, 10), caja(34, 66, 38, 180, 0, "#ffffff"), `<g clip-path="url(#po)"><g style="animation:gi 1.5s linear infinite">${franjas}</g></g>`, caja(34, 66, 38, 180, 0, "url(#ci)"), cubo(28, 50, 50, 16, 6, 5, "url(#me)", t.canto, t.borde), cubo(28, 246, 50, 18, 6, 9, "url(#me)", t.canto, t.borde), bola(53, 40, 12, t.noche ? "#ffe2a0" : "#ffffff", ` stroke="${t.borde}" stroke-width="1.2"`), t.noche ? bola(53, 40, 26, "#ffd27a", ` fill-opacity=".16"`) : "");
    // Agenda.
    const X = [134, 200, 266], Y = (h) => 92 + (h - 10) * 45, pelo = ["M-13-3C-15-18 14-20 13-3C9-9-6-10-13-3Z", "M-12-1C-20-6-17-18-8-17C-5-23 6-23 8-17C17-18 20-6 12-1C10-8-10-8-12-1Z", "M-12-2C-12-9-7-12-4-12L-3-22L1-14L5-21L6-12C10-11 12-7 12-2C8-7-8-7-12-2Z"];
    L.poner(L.sombra(226, 284, 122, 11), cubo(102, 20, 234, 254, 12, 8, "url(#me)", t.canto, t.noche ? "#4a6b57" : "#cfdfd5"), caja(110, 76, 218, 190, 7, t.hueco));
    [10, 11, 12, 13, 14].forEach((h) => L.poner(h < 14 ? linea(`M134 ${Y(h)}H322`, t.noche ? "#2a4235" : "#c4d3ca", 1.6) + L.texto(String(h), 128, Y(h) + 6, 14.5, { color: t.medio, ancla: 1 }) : ""));
    X.forEach((x, k) => L.poner(`<g transform="translate(${x + 28} 50)"><path d="M-23 26C-23 12-12 8 0 8S23 12 23 26Z" fill="${[t.vivo, t.fuerte, t.tonos[2]][k]}"/><path d="M-5 8h10v5a5 4 0 0 1-10 0Z" fill="#c99a72"/>${bola(0, 0, 12, ["#f0cfae", "#d3a57c", "#e8c19c"][k])}<path d="${pelo[k]}" fill="${t.noche ? "#0b120e" : "#2b231d"}"/>${bola(-4.3, 2, 1.5, "#1a1410")}${bola(4.3, 2, 1.5, "#1a1410")}${k ? linea("M-3 6.500Q0 8.800 3 6.500", "#7a3b22", 1.5) : linea("M-5 6.500Q-2.500 4.500 0 6Q2.500 4.500 5 6.500", "#2b231d", 2.2)}</g>`));
    [[0, 10, 1, 3], [1, 10.4, 1.5, 2], [2, 10, 0.55, 1], [0, 11.4, 1.5, 1], [2, 11, 1, 3], [1, 12.3, 1, 3], [2, 12.4, 1.1, 2], [0, 13.15, 0.62, 2]].forEach(([c, h, d, v], k) => {
      const s = 0.4 + k * 0.45, id = `b${k}`; L.css += `.${id}{transform-box:fill-box;transform-origin:50% 60%;animation:${id} ${D}s infinite}` + pasos(id, D, [[0, "transform:scale(0)"], [s, "transform:scale(0)"], [s + 0.18, "transform:scale(1.13)"], [s + 0.32, "transform:none"], [9.4, "transform:none;opacity:1"], [9.8, "transform:none;opacity:0"], [D, "transform:scale(0);opacity:0"]]);
      L.poner(cubo(X[c] + 1, Y(h) + 3, 55, d * 45 - 9, 6, 5, t.tonos[v], t.lados[v], mezcla(t.tonos[v], "#ffffff", 0.35), ` class="${id}"`));
    });
    // Impresora y comprobante.
    L.css += `.r{animation:r ${D}s infinite}` + pasos("r", D, [[0, "transform:translateY(-152px)"], [4.1, "transform:translateY(-152px)"], [4.5, "transform:translateY(-114px)"], [4.75, "transform:translateY(-114px)"], [5.15, "transform:translateY(-76px)"], [5.4, "transform:translateY(-76px)"], [5.8, "transform:translateY(-38px)"], [6.05, "transform:translateY(-38px)"], [6.5, "transform:none"], [9.3, "transform:none;opacity:1"], [9.7, "transform:translateY(26px);opacity:0"], [D, "transform:translateY(-152px);opacity:0"]]);
    let z = "M362 128V258"; for (let k = 0; k < 6; k++) z += "l7 8 7-8"; z += "V128Z";
    L.definir(`<clipPath id="sa"><rect x="350" y="134" width="110" height="180"/></clipPath>`);
    L.poner(L.sombra(404, 284, 50, 9), cubo(350, 100, 108, 32, 9, 9, "url(#me)", t.canto, t.noche ? "#4a6b57" : "#cfdfd5"), linea("M362 128H446", t.noche ? "#050a07" : "#6f8577", 5), bola(442, 113, 3.4, t.vivo, L.prende("pi", D, 4.1, "opacity:.25", "opacity:1", 6.5)), `<g clip-path="url(#sa)"><g class="r"><path d="${z}" fill="#ffffff" stroke="${t.noche ? "none" : "#b9cabf"}" stroke-width="1.4"/>${linea("M374 152H416M374 169H434M374 186H424", "#a9b8af", 5)}${linea("M374 204H434", "#d5dfd9", 2)}${L.texto("Bs 70", 404, 238, 25, { peso: "9", color: "#1a7f37", ancla: 0.5 })}</g></g>`);
    L.css += `@keyframes se{50%{opacity:.35}}`;
    L.poner(`<g transform="translate(404 22)">${linea("M-32 26a45 45 0 0 1 64 0", t.medio, 5.5, ` style="animation:se 2.4s infinite"`)}${linea("M-20 39a29 29 0 0 1 40 0", t.medio, 5.5, ` style="animation:se 2.4s .3s infinite"`)}${bola(0, 54, 5.4, t.medio)}${linea("M-27 60L27 8", t.panel[0], 12)}${linea("M-27 60L27 8", t.acento, 5.5)}</g>`);
    return L;
  },

  // El radar barre la zona y cada negocio salta con su puntaje.
  mapko(t, i) {
    const L = escena(t, i("Un radar recorre la maqueta de un barrio y le pone puntaje a cada negocio", "A radar sweeps a model of a neighborhood and scores each business")), cx = 240, cy = 178, R = 196, K = 0.6, D = 7;
    L.css = `.s{animation:s ${D}s linear infinite}@keyframes s{to{transform:rotate(360deg)}}` + `.j{animation:j ${D}s infinite}` + pasos("j", D, [[0, "transform:translateY(-34px) scale(1.1);animation-timing-function:ease-in"], [0.24, "transform:scale(1.14,.82)"], [0.42, "transform:translateY(-9px) scale(.97,1.04)"], [0.62, "transform:scale(1.04,.95)"], [0.78, "transform:none"], [D, "transform:none"]]) + `.u{opacity:0;animation:u ${D}s infinite}` + pasos("u", D, [[0, "transform:scale(.2);opacity:0"], [0.24, "transform:scale(.2);opacity:1"], [1.4, "transform:scale(1);opacity:0"], [D, "transform:scale(1);opacity:0"]]);
    L.definir(`<clipPath id="ma"><circle r="${R}"/></clipPath><linearGradient id="ra" gradientUnits="userSpaceOnUse" x1="0" y1="${-R}" x2="${-R * 0.85}" y2="${-R * 0.35}"><stop offset="0" stop-color="${t.vivo}" stop-opacity="${t.noche ? 0.75 : 0.55}"/><stop offset="1" stop-color="${t.vivo}" stop-opacity="0"/></linearGradient>`);
    const rnd = azar(41), giro = -14, c = Math.cos((giro * Math.PI) / 180), s = Math.sin((giro * Math.PI) / 180), pl = (x, y) => [x * c - y * s, x * s + y * c]; let techos = ["", ""], paredes = "", calles = "", arboles = "";
    const PASO = 46; for (let k = -5; k <= 5; k++) { const v = k * PASO, [a, b] = [pl(v, -230), pl(v, 230)], [d, e] = [pl(-230, v), pl(230, v)]; calles += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${n(d[0])} ${n(d[1])}L${n(e[0])} ${n(e[1])}`; }
    const pol = (p) => "M" + p.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join("L") + "Z";
    for (let f = -5; f < 5; f++) for (let k = -5; k < 5; k++) for (const [ox, oy] of [[5, 5], [25, 5], [5, 25], [25, 25]]) {
      const x = k * PASO + ox, y = f * PASO + oy, m = 16, [px, py] = pl(x + m / 2, y + m / 2); if (Math.hypot(px, py) > R - 15) continue;
      if (rnd() < 0.2) { arboles += `M${n(px)} ${n(py)}h0`; continue; }
      const h = (4 + rnd() * 9) / K, b = [pl(x, y), pl(x + m, y), pl(x + m, y + m), pl(x, y + m)], u = b.map(([p, q]) => [p, q - h]);
      paredes += pol([b[3], b[2], u[2], u[3]]) + pol([b[1], b[2], u[2], u[1]]) + pol([b[0], b[3], u[3], u[0]]); techos[rnd() < 0.5 ? 0 : 1] += pol(u);
    }
    L.poner(L.sombra(cx, cy + 116, R + 18, 26), `<path d="M${cx - R} ${cy}v15a${R} ${R * K} 0 0 0 ${2 * R} 0v-15Z" fill="${t.canto}"/><path d="M${cx - R} ${cy + 5}a${R} ${R * K} 0 0 0 ${2 * R} 0" fill="none" stroke="${t.vivo}" stroke-opacity=".5" stroke-width="2"/>`);
    L.poner(`<g transform="translate(${cx} ${cy}) scale(1 ${K})">${bola(0, 0, R, t.cama)}<g clip-path="url(#ma)">${linea(calles, t.calle, 9)}${linea(calles, t.raya, 1, ` stroke-dasharray="5 6"`, "butt")}</g>`, `<path d="${paredes}" fill="${t.pared}"/><path d="${techos[0]}" fill="${t.bloque[0]}"/><path d="${techos[1]}" fill="${t.bloque[2]}"/>`, `<g fill="none" stroke-linecap="round" stroke-width="9"><path d="${arboles}" stroke="${t.arbol[1]}"/><path d="${arboles}" stroke="${t.arbol[0]}" transform="translate(0 -5)"/></g>`);
    const g = (a) => [R * Math.sin((a * Math.PI) / 180), -R * Math.cos((a * Math.PI) / 180)], [x1, y1] = g(-64);
    L.poner(`<g class="s"><path d="M0 0L${n(x1)} ${n(y1)}A${R} ${R} 0 0 1 0 ${-R}Z" fill="url(#ra)"/>${linea(`M0 0V${-R}`, t.noche ? "#d9ffe6" : t.fuerte, 4)}</g><circle r="${R}" fill="none" stroke="${t.noche ? "#4a7a5f" : "#ffffff"}" stroke-width="4"/></g>`);
    L.poner(disco(cx, cy - 5, 10, 6, 6, t.vivo, t.lados[1]));
    [[36, 130, 92], [82, 158, 78], [128, 128, 41], [214, 118, 85], [262, 148, 67], [318, 138, 73]].map(([a, r, v]) => ({ a, v, x: cx + r * Math.sin((a * Math.PI) / 180), y: cy - r * Math.cos((a * Math.PI) / 180) * K })).sort((p, q) => p.y - q.y).forEach(({ a, v, x, y }) => {
      const f = v >= 85 ? 3 : v >= 60 ? 2 : -1, col = f < 0 ? (t.noche ? "#6e8579" : "#7d9185") : t.tonos[f], demora = `style="animation-delay:${n((a / 360) * D - D - 0.12)}s"`;
      L.poner(`<g transform="translate(${n(x)} ${n(y)})"><g transform="scale(1 ${K})" class="solo-anima"><circle r="46" class="u" ${demora} fill="none" stroke="${f < 0 ? t.medio : t.vivo}" stroke-width="4"/></g>${L.sombra(0, 1, 15, 6)}<g class="j" ${demora}><path d="M0 0C-4-12-22-20-22-38A22 22 0 1 1 22-38C22-20 4-12 0 0Z" fill="${mezcla(col, "#03170b", 0.45)}" transform="translate(1.500 2.500)"/><path d="M0 0C-4-12-22-20-22-38A22 22 0 1 1 22-38C22-20 4-12 0 0Z" fill="${col}" stroke="${t.noche ? "#0a130e" : "#ffffff"}" stroke-width="2.4"/>${L.texto(String(v), 0, -30.5, 21, { peso: "9", color: f === 3 ? t.sobre[3] : f === 2 ? t.sobre[2] : "#ffffff", ancla: 0.5 })}</g></g>`);
    });
    return L;
  },

  // El acceso pasa de mano en mano, y cada pase queda anotado en la cadena.
  qupuy(t, i) {
    const L = escena(t, i("Un acceso a un curso vuela de María a su hermana y después a un vecino; cada pase suma un bloque a la cadena", "Access to a course flies from María to her sister and then to a neighbor; each pass adds a block to the chain")), D = 10.5, X = [92, 240, 388], q = i(["María", "su hermana", "un vecino"], ["María", "her sister", "a neighbor"]);
    const P = "M92 88C122 24 210 24 240 88C270 24 358 24 388 88", llega = [0.05, 3.5, 7], sale = [2.4, 5.9, 9.6];
    L.css = `.m{offset-path:path("${P}");offset-rotate:0deg;offset-distance:100%;animation:m ${D}s infinite}.g{animation:g ${D}s infinite}.t{animation:t 1.7s infinite alternate ease-in-out}@keyframes t{to{transform:translateY(-5px)}}` +
      pasos("m", D, [[0, "offset-distance:0%;opacity:1"], [sale[0], "offset-distance:0%;animation-timing-function:cubic-bezier(.45,0,.4,1)"], [llega[1], "offset-distance:50%"], [sale[1], "offset-distance:50%;animation-timing-function:cubic-bezier(.45,0,.4,1)"], [llega[2], "offset-distance:100%"], [9.8, "offset-distance:100%;opacity:1"], [10.05, "offset-distance:100%;opacity:0"], [10.1, "offset-distance:0%;opacity:0"], [D, "offset-distance:0%;opacity:1"]]) +
      pasos("g", D, [[0, "transform:none"], [sale[0], "transform:none"], [llega[1], "transform:rotate(360deg)"], [sale[1], "transform:rotate(360deg)"], [llega[2], "transform:rotate(720deg)"], [D, "transform:rotate(720deg)"]]);
    L.poner(linea(P, t.noche ? "#3f6650" : "#a9c4b3", 3, ` stroke-dasharray="1 10"`));
    // Estela del vuelo.
    [[0, sale[0], llega[1], 0], [1, sale[1], llega[2], 50]].forEach(([k, a, b, d]) => { const id = `es${k}`; L.css += `.${id}{animation:${id} ${D}s infinite}` + pasos(id, D, [[0, `stroke-dashoffset:${-d};opacity:0`], [a, `stroke-dashoffset:${-d};opacity:0;animation-timing-function:cubic-bezier(.45,0,.4,1)`], [a + 0.02, `stroke-dashoffset:${-d};opacity:1;animation-timing-function:cubic-bezier(.45,0,.4,1)`], [b, `stroke-dashoffset:${-d - 40};opacity:1`], [b + 0.35, `stroke-dashoffset:${-d - 50};opacity:0`], [D, "opacity:0"]]); L.poner(`<g class="solo-anima">${linea(P, t.vivo, 6, ` pathLength="100" stroke-dasharray="10 200" stroke-opacity=".6" class="${id}"`)}</g>`); });
    // La cadena.
    L.poner(linea("M92 289H388", t.noche ? "#33503f" : "#b3c6ba", 5), ...[0, 1].map((k) => linea(`M${X[k]} 289H${X[k + 1]}`, t.fuerte, 5, ` pathLength="1" stroke-dasharray="1.01 2"${L.prende(`cd${k}`, D, llega[k + 1] - 0.1, "stroke-dashoffset:1.01", "stroke-dashoffset:0", 9.8, 0.45)}`)));
    X.forEach((x, k) => {
      const on = (id, extra = 0) => L.prende(id + k, D, llega[k] + extra, "opacity:0", "opacity:1", k === 2 ? 9.8 : sale[k] + 0.2), piel = t.noche ? ["#e9c9a8", "#c99a72", "#d9b08c"][k] : ["#f2d3b3", "#d3a57c", "#e3bb98"][k];
      const peloAtras = ["M-24 4C-30-30-14-44 2-43C22-42 30-24 24 6C22 22-22 22-24 4Z", "M-21-6C-26-34-12-42 0-42C14-42 26-32 21-6C24 12 16 18 12 18H-12C-16 18-24 12-21-6Z", ""][k], peloDelante = ["M-19-10C-16-32 18-34 19-8C10-12 2-18-2-24C-6-16-12-12-19-10Z", "M-19-9C-18-30 18-31 19-9C12-20-10-20-19-9Z", "M-19.500-3C-24-32-8-39 4-37C19-36 23-20 19.500-3C17-12 11-15 1-14C-9-15-16-13-19.500-3Z"][k];
      L.poner(L.brillo(x, 196, 74, on("ha")), L.onda(`o${k}`, x, 226, 66, D, llega[k]), L.sombra(x, 246, 56, 13), disco(x, 224, 46, 15, 14, t.noche ? "#3a5747" : "#ffffff", t.noche ? "#15241b" : "#a9bdb0"), disco(x, 224, 46, 15, 14, t.vivo, t.lados[1], on("pd")));
      L.poner(`<g class="t" style="animation-delay:-${n(k * 0.6)}s"><g transform="translate(${x} 158)"><path d="${peloAtras}" fill="${t.noche ? "#0b120e" : "#2b231d"}"/><path d="M-36 66C-36 38-20 28 0 28S36 38 36 66C20 74-20 74-36 66Z" fill="${[t.fuerte, t.senal, t.lados[2]][k]}"/><path d="M-9 18H9V32C5 38-5 38-9 32Z" fill="${mezcla(piel, "#5a2f14", 0.18)}"/><ellipse rx="19" ry="22" fill="${piel}"/><path d="${peloDelante}" fill="${t.noche ? "#0b120e" : "#2b231d"}"/>${bola(-7, 0, 2.1, "#1a1410")}${bola(7, 0, 2.1, "#1a1410")}<path d="M-5.500 9Q0 14 5.500 9" fill="none" stroke="#7a3b22" stroke-width="2.2" stroke-linecap="round"/></g></g>`);
      L.poner(L.texto(q[k], x, 268, 19.5, { color: t.tinta, ancla: 0.5 }));
      const cubito = (c1, c2, c3) => `<path d="M-13-6L0 0V14L-13 8Z" fill="${c2}"/><path d="M13-6L0 0V14L13 8Z" fill="${c3}"/><path d="M0-12L13-6L0 0L-13-6Z" fill="${c1}"/>`;
      L.poner(`<g transform="translate(${x} 288)">${cubito(...(t.noche ? ["#5c7a69", "#33503f", "#22382c"] : ["#ffffff", "#b9cabf", "#9bb0a3"]))}<g${L.prende(`bl${k}`, D, llega[k] + 0.25, "opacity:0;transform:translateY(-20px)", "opacity:1;transform:none", 9.8, 0.22)}>${cubito(t.tonos[3], t.noche ? t.tonos[2] : t.tonos[2], t.lados[2])}</g></g>`);
    });
    L.poner(`<g class="m">${L.brillo(0, 0, 58)}<g class="g"><path d="M-36-23H36V-9a9 9 0 0 0 0 18V23H-36V9a9 9 0 0 0 0-18Z" fill="${mezcla(t.acento, "#3a2000", 0.5)}" transform="translate(0 5)"/><path d="M-36-23H36V-9a9 9 0 0 0 0 18V23H-36V9a9 9 0 0 0 0-18Z" fill="${t.acento}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><path d="M-19-17V17" stroke="#3a2000" stroke-opacity=".45" stroke-width="2.4" stroke-dasharray="4 4.500"/><path d="M-6-12L16 0L-6 12Z" fill="#ffffff" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/></g></g>`);
    return L;
  },
};

if (process.argv[1]?.endsWith("figuras.mjs"))
  for (const [nombre, f] of Object.entries(FIGURAS)) for (const [idioma, k] of [["es", 0], ["en", 1]]) for (const tema of ["claro", "oscuro"]) guardar(`${nombre}-${idioma}-${tema}.svg`, f(TEMAS[tema], (...o) => o[k]).svg());
