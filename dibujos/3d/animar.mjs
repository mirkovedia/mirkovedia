// Dibuja las escenas en 3D cuadro por cuadro, sin placa de video, y las guarda como AVIF animado.
//
//   node animar.mjs                          la portada, en español e inglés, de noche y de día
//   node animar.mjs "bbti kdb" es noche      dos escenas, un idioma, un tema
//   node animar.mjs todas                    todo
//
// Necesita ffmpeg con SVT-AV1 (en Ubuntu: apt install ffmpeg). Los archivos quedan en dibujos/3d/salida.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const FPS = 24;
// Ancho, alto y compresión (más alto, más liviano).
const ESCENAS = { ciudad: [1280, 688, 53], bbti: [760, 560, 38], kdb: [760, 560, 38], mirkkkov: [760, 560, 38], barberko: [760, 560, 38], mapko: [760, 560, 38], qupuy: [760, 560, 38], avenida1: [1280, 200, 44], avenida2: [1280, 200, 44], cierre: [1280, 560, 52] };
// De día, el fondo se manda por encima del blanco: así la compresión no lo ensucia y se funde con la página.
const BLANCO = ",lutyuv=y='if(gte(val,940),960,if(gte(val,925),val+20*pow((val-925)/15,2)*(3-2*(val-925)/15),val))'";
const SIN_TEXTO = ["barberko", "mapko", "avenida1", "avenida2"]; // iguales en los dos idiomas: alcanza con la versión en español

const [cuales = "ciudad", idiomas = "es en", temas = "noche dia"] = process.argv.slice(2).map((a) => a.trim()).filter(Boolean);
const lista = cuales === "todas" ? Object.keys(ESCENAS) : cuales.split(/\s+/);
for (const e of lista) if (!ESCENAS[e]) throw new Error(`No conozco la escena "${e}". Hay: ${Object.keys(ESCENAS).join(", ")}`);
const hoy = process.env.HOY ?? new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" }).format(new Date());

const aqui = fileURLToPath(new URL(".", import.meta.url)), raiz = join(aqui, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };
const servidor = createServer(async (pedido, r) => {
  try {
    const cuerpo = await readFile(join(raiz, normalize(new URL(pedido.url, "http://x").pathname)));
    r.writeHead(200, { "content-type": TIPOS[extname(new URL(pedido.url, "http://x").pathname)] ?? "application/octet-stream" }).end(cuerpo);
  } catch { r.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((ok) => servidor.once("listening", ok));

const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await mkdir(join(aqui, "salida"), { recursive: true });
try {
  for (const escena of lista) for (const idioma of idiomas.split(/\s+/)) for (const tema of temas.split(/\s+/)) {
    if (idioma !== "es" && SIN_TEXTO.includes(escena)) continue;
    const [ancho, alto, crf] = ESCENAS[escena], nombre = `${escena}-${idioma}-${tema}`, cuadros = join(aqui, "cuadros", nombre), salida = join(aqui, "salida", `${nombre}.avif`), antes = Date.now();
    await rm(cuadros, { recursive: true, force: true });
    await mkdir(cuadros, { recursive: true });

    const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto } }), errores = [];
    pagina.on("pageerror", (e) => errores.push(e.message));
    pagina.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errores.push(m.text()); });
    await pagina.goto(`http://127.0.0.1:${servidor.address().port}/3d/pagina.html?${new URLSearchParams({ escena, idioma, tema, ancho, alto, hoy })}`);
    await pagina.waitForFunction("window.listo", null, { timeout: 120000 });
    const total = Math.round((await pagina.evaluate("DURA")) * FPS);
    for (let i = 0; i < total; i++) await writeFile(join(cuadros, `${String(i).padStart(4, "0")}.png`), Buffer.from(await pagina.evaluate((t) => cuadro(t), i / total), "base64"));
    await pagina.close();
    if (errores.length) throw new Error(`${nombre}: ${errores[0]}`);

    const f = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(cuadros, "%04d.png"), "-vf", `scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le${tema === "dia" ? BLANCO : ""}`, "-c:v", "libsvtav1", "-preset", "3", "-crf", String(crf), "-svtav1-params", "tune=0:enable-overlays=1:scd=0:keyint=-1", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-loop", "0", salida], { encoding: "utf8" });
    if (f.status !== 0) throw new Error(`${nombre}: ffmpeg terminó con error\n${f.error ?? f.stderr}`);
    const { size } = await stat(salida);
    // Una escena de verdad nunca pesa tan poco: si pasa, algo salió en negro.
    if (size < 100000) throw new Error(`${nombre}: el archivo pesa ${size} bytes, algo no se dibujó`);
    await rm(cuadros, { recursive: true, force: true });
    console.log(`${nombre}: ${total} cuadros, ${(size / 1048576).toFixed(1)} MB, ${Math.round((Date.now() - antes) / 1000)} s`);
  }
} finally {
  await navegador.close();
  servidor.close();
}
