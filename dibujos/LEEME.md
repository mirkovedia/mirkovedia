# Cómo se hacen los dibujos del perfil

Hay dos versiones de cada dibujo, y las dos salen de los mismos datos. En modo claro la ciudad está de día y en modo oscuro, de noche.

- **En 3D:** escenas de Three.js renderizadas cuadro por cuadro y guardadas como AVIF animado. De cada una hay también una imagen quieta (`-fija`), que ve quien tiene las animaciones apagadas en su sistema. Están en `3d/` y los archivos finales, en la rama `animaciones`.
- **En SVG:** dibujos animados hechos con Node, sin dependencias. Los ve quien tenga un navegador que no abre AVIF.

## Sumar un proyecto

`proyectos.json` tiene la lista de proyectos. Para sumar uno, agregá una línea:

```json
{ "nombre": "Mi proyecto", "anillo": "negocios", "repo": "mirkovedia/mi-repo", "desde": "2027-01-10", "hasta": "2027-01-10", "commits": 1 }
```

- `anillo` puede ser `juegos`, `web3`, `ia` o `negocios`.
- Con `repo`, la última fecha y la cantidad de commits se actualizan solas. Solo funciona con repos públicos.
- En los proyectos privados no pongas `repo`: cambiá `hasta` y `commits` a mano.

Al subir el cambio, el workflow **Anillos** vuelve a dibujar los SVG. También corre solo cada lunes.

La portada en 3D la renderiza el workflow **Animaciones 3D** el primero de cada mes. Para no esperar: pestaña Actions, Animaciones 3D, Run workflow. Ahí mismo se pueden pedir otras escenas, o `todas`.

## Los archivos

| Archivo | Qué dibuja |
|---|---|
| `anillos.mjs` | La portada: la maqueta de la ciudad, de día y de noche |
| `figuras.mjs` | La escena de cada proyecto |
| `senales.mjs` | Los botones, los meses, las avenidas y el cierre |
| `actualizar.mjs` | Trae de GitHub las fechas y los commits |
| `lib.mjs` | Colores y letras que usan todos |
| `3d/ciudad.js` | La portada en 3D |
| `3d/bbti.js`, `3d/kdb.js` y las demás | Una escena en 3D por proyecto |
| `3d/avenida.js` | Las dos avenidas que separan las secciones |
| `3d/cierre.js` | La avenida del final, con el cartel de salida |
| `3d/comun.js` y `3d/piezas.js` | Luces, materiales, letras y piezas que comparten las escenas |
| `3d/animar.mjs` | Abre cada escena, saca los cuadros y arma el AVIF animado y el quieto |

Para verlo en tu máquina:

```sh
node dibujos/anillos.mjs          # SVG: queda en assets/

cd dibujos/3d && npm ci && npx playwright install chromium
node animar.mjs bbti es noche     # 3D: queda en dibujos/3d/salida/, necesita ffmpeg
```

Las letras son [Overpass](https://github.com/RedHatOfficial/Overpass), con licencia SIL Open Font License 1.1.
