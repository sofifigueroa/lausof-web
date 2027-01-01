/* =============================================================================
   LA PÁGINA DE UN VIAJE — node scripts/viajes.mjs [--comprobar]
   -----------------------------------------------------------------------------
   Una sola plantilla para las páginas de viaje con el diseño del 31/12/2026.
   Cada viaje es un archivo de datos en scripts/viajes/, con sus fotos en
   fotos.mjs y su mapa en mapas.mjs; esta plantilla escribe con ellos la zona
   GENERADO:PLANTILLA, que es todo el <main>:

     fotos, nombre, una frase y tres datos · «¿Cómo quiere viajar?» con personas,
     fecha y el botón · qué incluye y qué va aparte · el recorrido paso a paso,
     con su mapa y sus fotos · la galería entera, que se abre en grande · en qué se viaja · la confianza · lo demás, plegado · otros
     destinos.

   Lo que cambia según lo elegido lleva `data-ver` (la opción) y, en la copia
   con precios, `data-modo` (compartido o privado). js/viaje.js muestra lo que
   corresponde; sin JavaScript se leen todas las versiones, una bajo la otra.

   Los datos de un viaje son una función de `si`: true sólo en la copia con
   precios (scripts/tienda.mjs la pide con `precio: true`). En el repo sale
   siempre con false, y ahí no hay lugar para un precio, ni «Reservar», ni
   «Compartido». Ningún importe se escribe en un archivo: los lee js/viaje.js
   del catálogo.

   VIAJE NUEVO: su archivo en scripts/viajes/, su renglón en DATOS, la página en
   PRINCIPALES (scripts/menu.mjs), y en el <head> css/principal.css,
   css/viaje.css, js/principal.js, js/fotos-cerca.js y js/viaje.js. Después: viajes, menu, bloques,
   imagenes y versiones.

     node scripts/viajes.mjs              reescribe lo que haya cambiado
     node scripts/viajes.mjs --comprobar  no escribe nada; sale con 1 si algo no coincide
   ============================================================================= */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { raiz } from './rutas-raiz.mjs';
import { TEL_HREF } from './empresa.mjs';
import { PAGINAS as TIPO_DE, armarMailto } from './prefill.mjs';
import { SVG_WA } from './bloques.mjs';
import { PAGINAS as BLOQUES } from './bloques-datos.mjs';
import { conMigas } from './encabezado.mjs';
import { procesarHtml } from './imagenes.mjs';
import { VIAJES as TARJETAS } from './lista-datos.mjs';
import { avance, mapa, pines } from './viajes-mapa.mjs';
import { CONFIANZA, FOTOS, RESENAS, hrefWa } from './viajes/comunes.mjs';
import { FOTOS_DE } from './viajes/fotos.mjs';
import { ICONOS } from './viajes/iconos.mjs';
import { MAPAS } from './viajes/mapas.mjs';
import cachi from './viajes/cachi.mjs';
import cafayate from './viajes/cafayate.mjs';
import quebrada from './viajes/quebrada.mjs';
import salinas from './viajes/salinas.mjs';
import sanAntonio from './viajes/san-antonio.mjs';
import sanPedro from './viajes/san-pedro.mjs';

export const DATOS = Object.freeze({
  'traslado-salta-cafayate.html': cafayate,
  'salinas-grandes-desde-salta.html': salinas,
  'traslado-salta-purmamarca-tilcara-humahuaca.html': quebrada,
  'traslado-salta-cachi.html': cachi,
  'traslado-salta-san-antonio-de-los-cobres.html': sanAntonio,
  'traslado-salta-san-pedro-de-atacama.html': sanPedro,
});
/** ¿La página ya está escrita con esta plantilla? */
export const conPlantilla = (html) => html.includes('<!-- GENERADO:PLANTILLA ');

const ABRE = '<!-- GENERADO:PLANTILLA — no editar a mano: editar scripts/viajes/ y correr `node scripts/viajes.mjs` -->';
const CIERRA = '<!-- /GENERADO:PLANTILLA -->';
const MAIN = /<main>[\s\S]*<\/main>/;

const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ICONO_WA = SVG_WA.replace('<svg ', '<svg class="icono" ');
const VUELTA = '<svg viewBox="0 0 18 18"><path d="M4 7h7a4 4 0 0 1 0 8H7M7 3.500 3.500 7 7 10.500"/></svg>'.replace(/\.500/g, '.5');

/* ---- qué se ve con cada elección ------------------------------------------ */

/**
 * Los atributos de una parte que cambia con la elección. `ver`: las opciones que
 * la muestran («dia ida», o «ida-tilcara» para una segunda elección). `modo`: en
 * la copia con precios, compartido o privado. `data-otra`: no es la primera
 * elección, y espera escondida a que js/viaje.js arranque.
 */
function cuando({ ver, modo }, d, si) {
  const partes = [];
  const primera = d.opciones[0];
  const elegidas = [primera.id, ...(primera.segunda ? [`${primera.id}-${primera.segunda.items[0].id}`] : [])];
  if (ver) partes.push(`data-ver="${ver}"`);
  if (modo && si) partes.push(`data-modo="${modo}"`);
  const seVe = (!ver || ver.split(' ').some((v) => elegidas.includes(v))) && (!modo || !si || modo === (primera.modos ? 'compartido' : 'privado'));
  if (partes.length && !seVe) partes.push('data-otra');
  return partes.length ? ` ${partes.join(' ')}` : '';
}
/** Lo compartido existe sólo en la copia con precios. */
const deEsteEstado = (si) => (x) => si || x.modo !== 'compartido';

/* ---- las partes ------------------------------------------------------------ */

const foto = ({ src, ancho, alto, alt, clase, foco, zoom }, sizes, extra = 'loading="lazy" decoding="async"') =>
  `<img src="${src}" sizes="${sizes}" width="${ancho}" height="${alto}" alt="${escapar(alt)}"${clase ? ` class="${clase}"` : ''}${foco ? ` style="--foco:${foco}${zoom ? `;--zoom:${zoom}` : ''}"` : ''} ${extra}>`;

// En el teléfono la foto mide todo el ancho, pero se declara 70vw: baja el archivo de 560 px y no el de 960,
// y aparece hasta 0,6 s antes (medido el 31/12/2026).
const SIZES_INICIO = '(max-width: 880px) 70vw, 540px';

const FOTOS_ICONO = '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 3h12A1.500 1.500 0 0 1 21 4.500v12"/><rect x="3" y="7" width="14" height="14" rx="1.500"/><path d="m3.500 18 4.500-4.500 3 3 2-2 3.500 3.500"/></svg>'.replace(/\.500/g, '.5');

/** La foto principal y, en el escritorio, dos más al lado. Cada una abre la galería; sin JavaScript llevan a la tira de fotos. */
const portada = ({ galeria }) => `<div class="portada">
    <div class="foto foto--inicio">${foto(galeria[0], SIZES_INICIO, 'fetchpriority="high" decoding="async"')}</div>
${galeria.slice(1, 3).map((f) => `    <a class="foto portada__mas" href="#foto-${f.clave}" data-foto-de="${f.clave}">${foto(f, '270px')}</a>`).join('\n')}
    <a class="portada__ver" href="#foto-${galeria[0].clave}" data-foto-de="${galeria[0].clave}">${FOTOS_ICONO}Ver ${galeria.length} fotos</a>
  </div>`;

const inicio = (d, si, fotos) => `<div class="viaje__inicio">
  <!-- GENERADO:MIGAS -->
  <!-- /GENERADO:MIGAS -->
  ${portada(fotos)}
  <h1 class="t-pagina titulo"><small>${d.h1[0]}</small> ${d.h1[1]}</h1>
  <p class="frase">${d.frase}</p>
  <div id="datos-del-viaje">
${d.datos.map((x) => `    <dl class="datos"${cuando(x, d, si)}>${x.items.map(([dato, que]) => `<div><dt>${que}</dt><dd>${dato}</dd></div>`).join('')}</dl>`).join('\n')}
  </div>
</div>`;

const atributosDeViaje = (x) => `${x.viaje ? ` data-viaje="${escapar(x.viaje)}"` : ''}${x.clave ? ` data-clave="${x.clave}"` : ''}`;

function elegir(d, si) {
  const [primera] = d.opciones;
  const varias = d.opciones.length > 1;
  const unidas = varias
    ? `<fieldset>
    <legend>¿Cómo quiere viajar?</legend>
${d.opciones.map((o, i) => `    <label class="opcion"${o.ancla ? ` id="${o.ancla}"` : ''}><input type="radio" name="viaje" value="${o.id}"${atributosDeViaje(o)}${o.modos && si ? ' data-modos' : ''}${i ? '' : ' checked'}><svg viewBox="0 0 48 48" aria-hidden="true">${ICONOS[o.icono]}</svg><span><b>${o.nombre}</b><span class="opcion__que">${o.que}</span></span></label>`).join('\n')}
  </fieldset>`
    : `<h2 class="compra__titulo">${primera.nombre}</h2>
  <input type="radio" name="viaje" value="${primera.id}"${atributosDeViaje(primera)}${primera.modos && si ? ' data-modos' : ''} checked hidden>`;
  const conModos = d.opciones.filter((o) => o.modos).map((o) => o.id);
  const modos = si && conModos.length ? `
  <fieldset data-elige-modo${cuando({ ver: conModos.join(' ') }, d, si)}><legend class="solo-lectura">Compartido o privado</legend>
    <div class="par">
      <label><input type="radio" name="modo" value="compartido" checked><b>Compartido</b><span data-cupo>Con guía incluido</span></label>
      <label><input type="radio" name="modo" value="privado"><b>Privado</b><span>Su grupo, con chofer</span></label>
    </div></fieldset>` : '';
  const segundas = d.opciones.filter((o) => o.segunda).map((o) => `
  <fieldset${cuando({ ver: o.id }, d, si)}><legend class="solo-lectura">${o.segunda.leyenda}</legend>
    <div class="par${o.segunda.items.length > 2 ? ' par--lista' : ''}">
${o.segunda.items.map((x, i) => `      <label><input type="radio" name="${o.id}" value="${x.id}"${atributosDeViaje(x)}${i ? '' : ' checked'}><b>${x.nombre}</b><span>${x.que}</span></label>`).join('\n')}
    </div></fieldset>`).join('');
  return unidas + modos + segundas;
}

/** El primer viaje que lleva el mensaje: el de la primera opción. */
const primerViaje = (d) => { const [o] = d.opciones; return o.viaje || o.segunda.items[0].viaje; };

function compra(d, si, pagina) {
  const correo = escapar(armarMailto(BLOQUES[pagina].asunto, TIPO_DE[pagina], 'es'));
  const igual = new Set(d.opciones.map((o) => o.nota)).size === 1; // la misma en todas va una vez
  const notas = d.opciones.filter((o, i) => o.nota && !(igual && i)).map((o) => `
  <p class="compra__nota"${cuando(igual ? {} : { ver: o.id }, d, si)}>${o.nota}</p>`).join('');
  return `<div class="viaje__compra">
<section class="compra" id="formas" data-compra aria-label="Elegir el viaje">
  ${elegir(d, si)}
  <div class="cuando solo-js">
    <div class="dato"><span class="dato__rotulo" id="personas-r">¿Cuántas personas?</span><div class="personas" role="group" aria-labelledby="personas-r"><button type="button" data-menos aria-label="Una persona menos">−</button><output aria-live="polite">2</output><button type="button" data-mas aria-label="Una persona más">+</button></div></div>
    <label class="dato"><span class="dato__rotulo">¿Qué día?</span><span class="campo"><input type="date" data-fecha></span></label>
  </div>
  <div class="lleva" id="unidad" aria-live="polite">
    <div class="lleva__foto foto"><span data-foto="4x4">${foto({ ...FOTOS.camioneta, alt: 'Camioneta 4x4 de Lausof' }, '170px')}</span><span data-foto="combi" hidden>${foto({ ...FOTOS.combi, alt: 'Combi de Lausof' }, '110px')}</span></div>
    <div><b data-lleva="que">Camioneta 4x4 o combi, con chofer</b><span data-lleva="quien">Según cuántas personas viajen</span></div>
  </div>${si ? `
  <div class="precio precio--viaje" id="precio" data-precio aria-live="polite" aria-busy="true"><p class="precio__monto" data-p="monto"></p><p class="precio__neto" data-p="neto"></p><p class="precio__quien" data-p="prueba" hidden></p></div>` : ''}
  <div class="compra__botones" id="pedir">${si ? `
    <a class="boton boton--reservar es-espera" data-reservar href="#formas">Reservar</a>` : ''}
    <a class="boton ${si ? 'boton--linea' : 'boton--wa'}" href="${hrefWa(primerViaje(d))}" target="_blank" rel="noopener" data-wa-viaje>${ICONO_WA}Consultar por WhatsApp</a>
  </div>${notas}
${si ? '' : '  <p class="compra__otra solo-js">El mensaje ya lleva el viaje, las personas y la fecha. La cotización se envía por escrito.</p>\n'}  <p class="compra__otra">También por <a href="${TEL_HREF}">teléfono</a> o por <a href="${correo}">correo</a></p>
</section>
</div>`;
}

const lista = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

/** Sin JavaScript se ven las listas de todos los viajes: cada una dice de cuál es. */
const deQuien = ({ ver }, { opciones }) => (ver && opciones.length > 1
  ? `<p class="sin-js">${opciones.filter((o) => ver.split(' ').includes(o.id)).map((o) => o.nombre).join(' · ')}</p>` : '');
const incluye = (d, si) => `<section class="parte" aria-labelledby="incluye-t">
  <h2 class="t-seccion solo-lectura" id="incluye-t">Qué incluye</h2>
  <div class="incluye">
    <div><h3>Incluye</h3>
${d.incluye.filter(deEsteEstado(si)).map((x) => `      <div${cuando(x, d, si)}>${deQuien(x, d)}${lista(x.items)}</div>`).join('\n')}
    </div>
    <div class="incluye__aparte"><h3>Aparte</h3>
      <ul>
${d.aparte.filter(deEsteEstado(si)).map((x) => `        <li${cuando(x, d, si)}>${x.texto}</li>`).join('\n')}
      </ul>
    </div>
  </div>
</section>`;

const CREDITO = '<span class="credito">Camino: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© colaboradores de OpenStreetMap</a>. Relieve: SRTM, NASA.</span>';

/**
 * El camino: el mapa a un lado y los pasos al otro, cada uno con su foto si hay una de ese lugar.
 * El relieve y las fotos esperan a acercarse (js/fotos-cerca.js): pedidas al entrar, atrasaban la principal hasta 0,17 s.
 */
function paseo(p, i, d, si, usados, fotos) {
  const id = `paseo-${i + 1}`;
  const repetido = usados.has(p.mapa);
  usados.add(p.mapa);
  const datos = MAPAS[p.mapa];
  const idPaso = (k) => `paso-${i + 1}-${k + 1}`;
  const paso = ([titulo, texto, vuelta], k) => {
    const cuerpo = typeof texto === 'string' ? texto
      : texto.filter(([modo]) => si || modo !== 'compartido').map(([modo, t]) => `<p${cuando({ modo }, d, si)}>${t}</p>`).join('');
    const suyas = [fotos.pasos[titulo] || []].flat().map((clave) => fotos.galeria.find((x) => x.clave === clave));
    const enMapa = Boolean(datos.pines[k]) && !vuelta;
    const numero = enMapa
      ? `<a class="pasos__n" href="#mapa-de-${i + 1}"><span class="solo-lectura">Paso </span>${k + 1}<span class="solo-lectura">, en el mapa</span></a>`
      : `<span class="pasos__n" aria-hidden="true">${vuelta ? VUELTA : k + 1}</span>`;
    const t = vuelta ? 100 : enMapa ? avance(datos, k) : null;
    return `      <li id="${idPaso(k)}"${t === null ? '' : ` data-avance="${t}"`}>${numero}<div><h3>${titulo}</h3>${cuerpo}${suyas.length ? `
        <div class="paso__fotos" data-fotos-cerca>${suyas.map((f, j) => `<a class="foto" href="#foto-${f.clave}" data-foto-de="${f.clave}">${foto(f, suyas.length === 1 ? '(max-width: 880px) 84vw, 412px' : j ? '(max-width: 880px) 30vw, 140px' : '(max-width: 880px) 56vw, 270px')}${j ? '' : `<span class="paso__pie">${f.lugar === titulo ? f.detalle : f.lugar}</span>`}</a>`).join('')}</div>` : ''}</div></li>`;
  };
  const enlace = p.enlaceMapa ? ` <a href="${p.enlaceMapa}" target="_blank" rel="noopener">Ver el recorrido en Google Maps</a>` : '';
  return `<section class="parte"${p.id ? ` id="${p.id}"` : ''}${cuando(p, d, si)} aria-labelledby="${id}">
  <h2 class="t-seccion" id="${id}">${p.titulo}</h2>
  <div class="paseo">
    <div class="paseo__mapa" id="mapa-de-${i + 1}"><div class="trazo" data-fotos-cerca>${foto({ src: `/assets/mapas/relieve-${p.mapa}-v1.webp`, ancho: 720, alto: datos.alto * 2, alt: '' }, '(max-width: 880px) 84vw, 340px')}${mapa(p.mapa, datos, repetido)}${pines(datos, (k) => ({ id: idPaso(k), titulo: p.pasos[k][0] }))}</div>
      <p class="nota">${p.nota || ''}${enlace}${CREDITO}</p></div>
    <ol class="pasos">
${p.pasos.map(paso).join('\n')}
    </ol>
  </div>
</section>`;
}

/**
 * Todas las fotos, cada una con su lugar. js/viaje.js las abre en grande (<dialog>);
 * sin JavaScript son una tira que se desliza, en su lugar de la página.
 */
const galeria = ({ galeria: fotos }) => `<dialog class="fotos" id="fotos" aria-labelledby="fotos-t">
  <h2 class="t-seccion fotos__titulo" id="fotos-t">Fotos del viaje</h2>
  <ol class="fotos__tira" tabindex="0" aria-label="Fotos del viaje">
${fotos.map((f) => {
    const { ancho: w, alto: h, foco, zoom } = f.marco || { ancho: f.ancho, alto: f.alto };
    return `    <li id="foto-${f.clave}"><figure><div class="foto fotos__marco" style="--w:${w};--h:${h}">${foto({ ...f, foco, zoom }, `(max-width: 880px) 100vw, ${Math.min(w, 1100)}px`)}</div><figcaption><b>${f.lugar}</b> ${f.detalle}</figcaption></figure></li>`;
  }).join('\n')}
  </ol>
</dialog>`;

const vehiculos = (d) => `<section class="parte" aria-labelledby="vehiculo-t">
  <h2 class="t-seccion" id="vehiculo-t">En qué viaja el grupo</h2>
  <div class="vehiculos">
    <figure><div class="foto">${foto(FOTOS.camioneta, '(max-width: 880px) 84vw, 670px')}</div><figcaption><b>Camioneta 4x4</b><span>De 1 a 4 personas</span></figcaption></figure>
    <figure><div class="foto">${foto(FOTOS.combi, '(max-width: 880px) 54vw, 430px')}</div><figcaption><b>Combi de 19+1 plazas</b><span>De 5 a 19 personas, más el chofer</span></figcaption></figure>
  </div>
  <p>Para grupos más grandes coordinamos más de un vehículo, para que viajen juntos.${d.vehiculo ? ` ${d.vehiculo}` : ''}</p>
</section>`;

const confianza = () => `<section class="parte" aria-labelledby="confianza-t">
  <h2 class="t-seccion" id="confianza-t">Su tranquilidad viaja con nosotros</h2>
  <dl class="confianza">
${CONFIANZA.map(([a, b]) => `    <div><dt>${a}</dt><dd>${b}</dd></div>`).join('\n')}
  </dl>
  <p class="confianza__google">${RESENAS}</p>
</section>`;

const plegados = (d) => `<section class="parte" id="preguntas" aria-labelledby="preguntas-t">
  <h2 class="t-seccion" id="preguntas-t">Para preparar el viaje</h2>
${d.plegados.map((p) => `  <details class="plegado"${p.id ? ` id="${p.id}"` : ''}><summary>${p.titulo}</summary><div class="plegado__cuerpo">
${p.html}
  </div></details>`).join('\n')}
  <p class="nota nota--fecha">${d.fecha}</p>
</section>`;

function otros(d, pagina) {
  const tarjeta = (clave) => {
    const v = TARJETAS[clave];
    const { src, ancho, alto, alt, foco } = v.foto;
    return `    <article class="tarjeta"><span class="tarjeta__foto">${foto({ src, ancho, alto, alt, clase: foco }, '(max-width: 720px) 200px, 620px')}</span><div class="tarjeta__cuerpo"><h3 class="tarjeta__nombre"><a href="${v.href}">${escapar(v.nombre)}</a></h3><p class="tarjeta__datos">${escapar(v.datos.split(' · ').at(-1))}</p><p class="tarjeta__linea">${escapar(v.linea)}</p></div></article>`;
  };
  for (const clave of d.otros) if (TARJETAS[clave].href === `/${pagina}`) throw new Error(`${pagina}: «otros destinos» enlaza a sí misma (${clave})`);
  return `<section class="despues" id="relacionados" aria-labelledby="otros-t"><div class="wrap seccion">
  <div class="despues__cabeza"><h2 class="t-seccion" id="otros-t">Otros destinos desde Salta</h2><a class="enlace" href="/turismo.html">Ver todos los viajes</a></div>
  <div class="grilla">
${d.otros.map(tarjeta).join('\n')}
  </div>
  <nav class="sueltos" aria-label="También en la región">${d.sueltos.map(([href, texto]) => `<a href="${href}">${texto}</a>`).join('')}</nav>
</div></section>`;
}

/** Los <picture> que la página ya tiene, por su <img>: así la copia no vuelve a medir ninguna foto. */
function fotosYaArmadas(html) {
  const sinSrcset = (img) => img.replace(/ srcset="[^"]*"/, '');
  const armadas = new Map([...html.matchAll(/<picture>[\s\S]*?(<img [^>]*>)<\/picture>/g)].map(([p, img]) => [sinSrcset(img), p]));
  return (nuevo, pagina) => nuevo.replace(/<img [^>]*>/g, (img) => {
    if (!armadas.has(img)) throw new Error(`${pagina}: la copia pide una foto que la página no tiene: ${img}`);
    return armadas.get(img);
  });
}

/** Todo el <main> de un viaje. Pura salvo por medir las fotos (`armarFotos`). */
export function plantilla(pagina, { precio = false, armarFotos = procesarHtml } = {}) {
  const d = DATOS[pagina](precio);
  const usados = new Set();
  const fotos = FOTOS_DE[pagina];
  for (const t of Object.keys(fotos.pasos)) if (!d.paseos.some((p) => p.pasos.some(([titulo]) => titulo === t))) throw new Error(`${pagina}: hay una foto para el paso «${t}», que no existe`);
  const html = `<div class="wrap viaje" data-tono="${d.tono}">
${inicio(d, precio, fotos)}
${compra(d, precio, pagina)}
<div class="viaje__resto">
${[incluye(d, precio), ...d.paseos.map((p, i) => paseo(p, i, d, precio, usados, fotos)), galeria(fotos), vehiculos(d), confianza(), plegados(d)].join('\n\n')}
</div>
</div>

${otros(d, pagina)}`;
  return conMigas(armarFotos(html, pagina), pagina);
}

/* ---- la barra del teléfono en la copia con precios ------------------------- */

const BARRA = /(<div class="wa-bar"[^>]*>)[\s\S]*?(<a class="btn btn-wa"[^>]*>)([\s\S]*?<\/svg>)[\s\S]*?<\/a>\s*<\/div>/;

/** WhatsApp, el precio y «Reservar». js/viaje.js la deja como la de siempre si no hay precio. */
function conBarraDePrecio(html, pagina) {
  if (!BARRA.test(html)) throw new Error(`${pagina}: sin la barra del teléfono (scripts/bloques.mjs)`);
  return html.replace(BARRA, (_, abre, wa, icono) => `${abre}
  <div class="precio" data-precio><p class="precio__monto" data-p="monto"></p></div>
  ${wa.replace('<a ', '<a aria-label="WhatsApp" ')}${icono}<span>WhatsApp</span></a>
  <a class="btn btn-reservar es-espera" data-reservar href="#formas">Reservar</a>
</div>`);
}

/** La página con su plantilla al día. Idempotente. */
export function conViaje(html, pagina, { precio = false } = {}) {
  if (!DATOS[pagina]) return html;
  if (!MAIN.test(html)) throw new Error(`${pagina}: sin <main>`);
  const nuevo = html.replace(MAIN, () => `<main>\n${ABRE}\n${plantilla(pagina, precio ? { precio, armarFotos: fotosYaArmadas(html) } : {})}\n${CIERRA}\n</main>`);
  return precio ? conBarraDePrecio(nuevo, pagina) : nuevo;
}

function principal() {
  const comprobar = process.argv.includes('--comprobar');
  const cambiadas = [];
  for (const pagina of Object.keys(DATOS)) {
    const ruta = join(raiz, pagina);
    const actual = readFileSync(ruta, 'utf8');
    const nuevo = conViaje(actual, pagina);
    if (nuevo === actual) continue;
    cambiadas.push(pagina);
    if (!comprobar) writeFileSync(ruta, nuevo);
  }
  if (comprobar) {
    for (const p of cambiadas) console.log(`viaje sin regenerar: ${p}`);
    process.exit(cambiadas.length ? 1 : 0);
  }
  console.log(`viajes: ${cambiadas.length} página(s) reescrita(s).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
