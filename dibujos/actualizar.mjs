// Consulta en GitHub la fecha y la cantidad de commits de cada proyecto público
// y las guarda en proyectos.json. Si una consulta falla, ese proyecto queda como estaba.
import { readFileSync, writeFileSync } from "node:fs";

const ruta = new URL("./proyectos.json", import.meta.url);
const original = readFileSync(ruta, "utf8"), datos = JSON.parse(original);
const API = process.env.API ?? "https://api.github.com";
const cabeceras = { accept: "application/vnd.github+json", "user-agent": "anillos", ...(process.env.GITHUB_TOKEN && { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };

async function commits(repo, pagina) {
  const r = await fetch(`${API}/repos/${repo}/commits?per_page=1&page=${pagina}`, { headers: cabeceras, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const [c] = await r.json(), fecha = c?.commit?.author?.date?.slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha ?? "")) throw new Error("respuesta sin fecha");
  return { fecha, ultima: Number(/[?&]page=(\d+)>; rel="last"/.exec(r.headers.get("link") ?? "")?.[1] ?? 1) };
}

let fallas = 0;
for (const p of datos.proyectos.filter((q) => q.repo)) {
  try {
    const { fecha, ultima } = await commits(p.repo, 1);
    if (fecha > p.hasta) p.hasta = fecha;
    if (ultima > p.commits) p.commits = ultima;
  } catch (e) { fallas++; console.warn(`${p.repo}: ${e.message}, se queda como estaba`); }
}

const linea = (o) => `    { ${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(", ")} }`;
const nuevo = `{\n  "anillos": [\n${datos.anillos.map(linea).join(",\n")}\n  ],\n  "proyectos": [\n${datos.proyectos.map(linea).join(",\n")}\n  ]\n}\n`;
if (nuevo !== original) writeFileSync(ruta, nuevo);
console.log(`${datos.proyectos.length} proyectos, ${fallas} sin respuesta`);
