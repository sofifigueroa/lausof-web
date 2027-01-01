/* =============================================================================
   EL MAPA DE UN VIAJE — lo usa scripts/viajes.mjs
   -----------------------------------------------------------------------------
   El camino real, sobre el relieve real. Va escrito en el HTML como un SVG
   quieto: se ve sin JavaScript y no pide nada afuera. Qué dibuja cada mapa está
   en scripts/viajes/mapas.mjs; los caminos (OpenStreetMap) en
   scripts/viajes/geografia.mjs; el relieve es una imagen chica y propia
   (scripts/relieve.py, con alturas SRTM de la NASA).

     alto      del dibujo; el ancho es siempre 360
     rutas     los caminos del viaje, en orden: se dibujan como una sola línea («-cachi» es el de Cachi, de vuelta)
     fondo     otros caminos, apenas marcados
     areas     'dique' o 'salar'; limite: el límite con Chile; tropico: el de Capricornio
     pines     uno por paso: [dónde, lado, nombre, segunda línea]
     notas     [dónde, lado, texto, segunda línea]: un lugar con su punto, sin número
     rotulos   [dónde, texto, clase]: el nombre de una zona, sin punto
     margen    [arriba, derecha, abajo, izquierda], en puntos
     alt       qué muestra, para el lector de pantalla

   `dónde` es [longitud, latitud]; `lado`: i, d, a (arriba), b (abajo), o
   [lado, x, y] para correr el nombre unos puntos.

     node scripts/viajes-mapa.mjs   imprime el marco de cada mapa, para scripts/relieve.py
   ============================================================================= */

import { pathToFileURL } from 'node:url';
import { AREAS, CAMINOS, LIMITE } from './viajes/geografia.mjs';

export const ANCHO = 360;
const COSENO = 0.912; // el de la latitud de Salta: un kilómetro mide igual para los dos lados
const KM_POR_GRADO = 111.2;
const TROPICO = -23.436;

const puntos = (texto) => texto.split(' ').map((p) => p.split(',').map(Number));
const camino = (r) => (r.startsWith('-') ? puntos(CAMINOS[r.slice(1)]).reverse() : puntos(CAMINOS[r]));
const uno = (v) => Number(v.toFixed(1));
const escapar = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** Cómo pasa una longitud y latitud al dibujo, y el rectángulo del mapa en grados. */
export function marco({ alto, rutas, margen = [46, 46, 46, 46] }) {
  const todos = rutas.flatMap(camino);
  const [xs, ys] = [todos.map(([lon]) => lon * COSENO), todos.map(([, lat]) => -lat)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [arriba, derecha, abajo, izquierda] = margen;
  const k = Math.min((alto - arriba - abajo) / (y1 - y0), (ANCHO - izquierda - derecha) / (x1 - x0));
  const dx = (ANCHO + izquierda - derecha) / 2 - ((x0 + x1) / 2) * k;
  const dy = (alto + arriba - abajo) / 2 - ((y0 + y1) / 2) * k;
  return {
    k,
    T: ([lon, lat]) => [lon * COSENO * k + dx, -lat * k + dy],
    oeste: -dx / k / COSENO, este: (ANCHO - dx) / k / COSENO, norte: dy / k, sur: -(alto - dy) / k,
  };
}

/** Una línea en coordenadas relativas, que pesan la mitad; un punto pegado al anterior no se escribe. */
function linea(p) {
  let [x, y] = p[0].map(uno);
  let d = `M${x} ${y}l`;
  const partes = [];
  p.slice(1).forEach((q, i) => {
    const [dx, dy] = [uno(q[0] - x), uno(q[1] - y)];
    if (Math.hypot(dx, dy) < 0.8 && i < p.length - 2) return;
    partes.push(`${dx} ${dy}`);
    [x, y] = [uno(x + dx), uno(y + dy)];
  });
  d += partes.join(' ').replace(/ -/g, '-').replace(/\b0\./g, '.');
  return d;
}
const adentro = ([x, y], alto, m = 30) => x > -m && x < ANCHO + m && y > -m && y < alto + m;

// Dónde va el nombre respecto del punto, según su radio: [dx, dy, text-anchor].
const LADOS = { d: (r) => [r + 7, 5, 'start'], i: (r) => [-r - 7, 5, 'end'], a: (r) => [0, -r - 7, 'middle'], b: (r) => [0, r + 17, 'middle'] };
const ALTO_RENGLON = 15;

function nombre([x, y], lado, r, clase, renglones) {
  const [hacia, masX = 0, masY = 0] = [lado].flat();
  const [dx, dy, ancla] = LADOS[hacia](r);
  const sube = (renglones.length - 1) * ALTO_RENGLON * { d: 0.5, i: 0.5, a: 1, b: 0 }[hacia];
  return renglones.map((t, i) => `<text class="${i && clase === 'lugar' ? 'chico' : clase}"${ancla === 'start' ? '' : ` text-anchor="${ancla}"`} x="${uno(x + dx + masX)}" y="${uno(y + dy + masY - sube + i * ALTO_RENGLON)}">${t}</text>`).join('');
}

/** El dibujo, sin el <svg> que lo envuelve ni los números, que son enlaces aparte. Pura. */
export function dibujo(clave, datos) {
  const { alto, rutas, fondo = [], areas = [], limite, tropico, pines, notas = [], rotulos = [], escala = [16, alto - 16] } = datos;
  const { T, k } = marco(datos);
  const s = [];
  for (const a of areas) s.push(`<path class="${a}" d="${linea(puntos(AREAS[a]).map(T))}z"/>`);
  if (limite) s.push(`<path class="limite" d="${linea(puntos(LIMITE).map(T))}"/>`);
  if (tropico) { const y = uno(T([0, TROPICO])[1]); s.push(`<path class="tropico" d="M0 ${y}h${ANCHO}"/>`); }
  for (const r of fondo) {
    const p = camino(r).map(T);
    const cerca = p.map((q) => adentro(q, alto));
    const visible = p.filter((_, i) => cerca[i] || cerca[i - 1] || cerca[i + 1]);
    if (visible.length > 1) s.push(`<path class="camino" d="${linea(visible)}"/>`);
  }
  const d = linea(rutas.flatMap(camino).map(T));
  // El trazo se escribe una vez: el borde, el camino y lo ya hecho son el mismo, con otra línea.
  s.push(`<defs><path id="ruta-${clave}" pathLength="100" d="${d}"/></defs>${['ruta-borde', 'ruta', 'ruta ruta--hecha'].map((c) => `<use class="${c}" href="#ruta-${clave}"/>`).join('')}`);
  for (const [donde, texto, clase = 'zona'] of rotulos) {
    const [x, y] = T(donde).map(uno);
    [texto].flat().forEach((t, i) => s.push(`<text class="${clase}" text-anchor="middle" x="${x}" y="${uno(y + i * 14)}">${t}</text>`));
  }
  for (const [donde, lado, ...renglones] of notas) {
    const p = T(donde);
    s.push(`<circle class="parada" cx="${uno(p[0])}" cy="${uno(p[1])}" r="3.5"/>${nombre(p, lado, 3.5, 'chico', renglones)}`);
  }
  for (const [donde, lado, ...renglones] of pines) if (renglones.length) s.push(nombre(T(donde), lado, 13, 'lugar', renglones));
  const km = k / KM_POR_GRADO < 1 ? 100 : 50;
  const [ex, ey] = escala;
  s.push(`<path class="escala" d="M${ex} ${ey - 5}v5h${uno((km * k) / KM_POR_GRADO)}v-5"/><text class="escala__km" x="${ex + 5}" y="${ey - 5}">${km} km</text>`);
  return s.join('');
}

/** Qué parte del camino va hecha al llegar al pin i, de 0 a 100: el punto del trazo más cercano, sin volver atrás. */
export function avance(datos, i) {
  const { T } = marco(datos);
  const p = datos.rutas.flatMap(camino).map(T);
  const hecho = [0];
  for (let k = 1; k < p.length; k += 1) hecho.push(hecho[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  let desde = 0;
  for (const [donde] of datos.pines.slice(0, i + 1)) {
    const [x, y] = T(donde);
    const lejos = (k) => Math.hypot(p[k][0] - x, p[k][1] - y);
    let mejor = desde;
    for (let k = desde; k < p.length; k += 1) if (lejos(k) < lejos(mejor) - 0.5) mejor = k;
    desde = mejor;
  }
  return Math.round((hecho[desde] / hecho.at(-1)) * 100);
}

/** Los números del mapa: un enlace a cada paso. `paso(i)`: el id y el nombre del paso i. */
export function pines(datos, paso) {
  const { T } = marco(datos);
  const lugares = datos.pines.map(([donde]) => T(donde));
  return lugares.map(([x, y], i) => {
    const { id, titulo } = paso(i);
    // Con otro número al lado, el lugar para tocar es sólo el círculo: si no, taparía al vecino.
    const junto = lugares.some(([x2, y2], j) => j !== i && Math.hypot(x - x2, y - y2) < 30);
    return `<a class="pin${junto ? ' pin--junto' : ''}" href="#${id}" style="left:${uno((x / ANCHO) * 100)}%;top:${uno((y / datos.alto) * 100)}%"><span class="solo-lectura">Paso </span>${i + 1}<span class="solo-lectura">: ${titulo}</span></a>`;
  }).join('');
}

/** El SVG. La segunda vez que la página lo pide se dibuja con <use>, sin repetir el trazo. */
export function mapa(clave, datos, repetido) {
  const dentro = repetido ? `<use href="#mapa-${clave}"/>` : `<g id="mapa-${clave}" class="dibujo">${dibujo(clave, datos)}</g>`;
  return `<svg viewBox="0 0 ${ANCHO} ${datos.alto}" role="img" aria-label="${escapar(datos.alt)}">${dentro}</svg>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { MAPAS } = await import('./viajes/mapas.mjs');
  console.log(JSON.stringify(Object.fromEntries(Object.entries(MAPAS).map(([clave, d]) => {
    const { oeste, este, norte, sur } = marco(d);
    return [clave, { oeste, este, norte, sur, ancho: ANCHO, alto: d.alto }];
  })), null, 1));
}
