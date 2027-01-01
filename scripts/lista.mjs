/* =============================================================================
   TARJETAS DE VIAJES — node scripts/lista.mjs [--comprobar]
   -----------------------------------------------------------------------------
   Escribe las tarjetas de los servicios (scripts/lista-datos.mjs) en las
   páginas que tengan la zona LISTA. La zona dice qué va adentro, en orden:

     <!-- GENERADO:LISTA grilla cafayate.ancha.grande quebrada.alta.grande cachi -->
     <!-- /GENERADO:LISTA -->

     grilla | renglones   tarjetas con foto, o renglones para comparar
     clave.ancha          ocupa dos columnas en el escritorio
     clave.alta           la de al lado de una ancha: su foto mide el mismo alto
     clave.grande         foto grande también en el teléfono
     clave.primera        su foto se ve sin bajar la página en el teléfono: se
                          pide con el HTML y no espera a js/fotos-cerca.js

   La página de turismo lista los 25; la portada elige siete, con su foto y su
   línea (EN_PORTADA). Cada «Consultar» es un wa.me de verdad con el viaje escrito, así
   que funciona sin JavaScript; js/principal.js le suma personas y fecha.
   Las zonas GENERADO:TIENDA que la copia pone adentro no están en el repo.

     node scripts/lista.mjs              reescribe lo que falte o haya cambiado
     node scripts/lista.mjs --comprobar  no escribe nada; sale con 1 si algo no coincide
   Después de cambiar una foto, correr también node scripts/imagenes.mjs.
   ============================================================================= */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { raiz, paginas } from './rutas-raiz.mjs';
import { VIAJES, EN_PORTADA } from './lista-datos.mjs';
import { procesarHtml } from './imagenes.mjs';
import { SVG_WA } from './bloques.mjs';
import { TEL_HREF } from './empresa.mjs';

const ZONA = /([ \t]*)<!-- GENERADO:LISTA (grilla|renglones) ([a-z0-9_. ]+?) -->[\s\S]*?<!-- \/GENERADO:LISTA -->/g;
const CLASES = { ancha: 'tarjeta--ancha', alta: 'tarjeta--alta', grande: 'es-grande', primera: '' };
const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NUMERO = TEL_HREF.replace(/\D/g, '');

/** El mensaje de un viaje. Los renglones vacíos los completa js/principal.js o la persona. */
export const mensajeDe = (viaje) => `Hola Lausof, quiero consultar este viaje.\nViaje: ${viaje}\nPersonas: \nFecha: `;

function medio(v, pagina, primera) {
  if (v.mapa) {
    const { alt, ...datos } = v.mapa;
    return `<span class="tarjeta__foto"><span class="mapa"${Object.entries(datos).map(([k, x]) => ` data-${k}="${x}"`).join('')} data-alt="${escapar(alt)}">${escapar(alt)}</span></span>`;
  }
  const { src, ancho, alto, alt, sizes, foco } = v.foto;
  const img = `<img src="${src}" sizes="${sizes}" width="${ancho}" height="${alto}" alt="${escapar(alt)}"${foco ? ` class="${foco}"` : ''} ${primera ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return `<span class="tarjeta__foto"${primera ? '' : ' data-fotos-cerca'}>${procesarHtml(img, pagina)}</span>`;
}

/** Una tarjeta. `clases`: las de la zona (ancha, grande). Pura. */
export function tarjeta(clave, forma, clases, pagina) {
  const v = VIAJES[clave] && { ...VIAJES[clave], ...(pagina === 'index.html' ? EN_PORTADA[clave] : {}) };
  if (!v) throw new Error(`${pagina}: el viaje «${clave}» no está en scripts/lista-datos.mjs`);
  const fila = forma === 'renglones';
  const viaje = v.viaje || v.nombre;
  const nombre = v.href ? `<a href="${v.href}">${escapar(v.nombre)}</a>` : escapar(v.nombre);
  const que = [
    `<h3 class="tarjeta__nombre">${nombre}</h3>`,
    `<p class="tarjeta__datos">${escapar(v.datos)}</p>`,
    ...(v.linea ? [`<p class="tarjeta__linea">${escapar(v.linea)}</p>`] : []),
    ...(v.otra ? [`<a class="tarjeta__otra enlace" href="${v.otra[1]}">${escapar(v.otra[0])}</a>`] : []),
  ];
  const clase = ['tarjeta', ...(fila ? ['tarjeta--fila'] : []), ...clases.map((c) => CLASES[c]).filter(Boolean)].join(' ');
  return [
    `<article class="${clase}"${v.id ? ` id="${v.id}"` : ''} data-servicio="${clave}" data-zona="${v.zona}"${fila && v.enMapa ? ` data-en-mapa="${v.enMapa}"` : ''}>`,
    ...(fila ? [] : [`  ${medio(v, pagina, clases.includes('primera'))}`]),
    '  <div class="tarjeta__cuerpo">',
    ...(fila ? ['    <div class="tarjeta__que">', ...que.map((l) => `      ${l}`), '    </div>'] : que.map((l) => `    ${l}`)),
    '    <div class="tarjeta__pie">',
    '      <div class="precio"><p class="precio__quien" data-p="quien">1 a 4 personas, con chofer</p><p class="precio__vehiculo" data-p="vehiculo">Camioneta 4x4</p></div>',
    `      <a class="boton boton--consultar" href="https://wa.me/${NUMERO}?text=${encodeURIComponent(mensajeDe(viaje))}" target="_blank" rel="noopener" data-viaje aria-label="Consultar por WhatsApp: ${escapar(viaje)}">${ICONO_WA}Consultar</a>`,
    '    </div>',
    '  </div>',
    '</article>',
  ];
}
const ICONO_WA = SVG_WA.replace('<svg ', '<svg class="icono" ');

/** Las claves de cada zona LISTA de una página, en orden: [{ forma, servicios: [{ clave, clases }] }]. */
export function zonasDe(html) {
  return [...html.matchAll(ZONA)].map(([, , forma, lista]) => ({
    forma, servicios: lista.trim().split(/\s+/).map((x) => { const [clave, ...clases] = x.split('.'); return { clave, clases }; }),
  }));
}

/** La página con sus tarjetas al día. Pura e idempotente. */
export function conLista(html, pagina) {
  return html.replace(ZONA, (zona, sangria, forma, lista) => {
    const [{ servicios }] = zonasDe(zona);
    const lineas = servicios.flatMap(({ clave, clases }) => {
      const rara = clases.find((c) => !(c in CLASES));
      if (rara) throw new Error(`${pagina}: «${clave}.${rara}»: las clases de la zona LISTA son ${Object.keys(CLASES).join(' y ')}`);
      return tarjeta(clave, forma, clases, pagina);
    });
    return [`<!-- GENERADO:LISTA ${forma} ${lista} -->`, ...lineas, '<!-- /GENERADO:LISTA -->'].map((l) => sangria + l).join('\n');
  });
}

function principal() {
  const comprobar = process.argv.includes('--comprobar');
  const cambiadas = [];
  for (const pagina of paginas()) {
    const ruta = join(raiz, pagina);
    const actual = readFileSync(ruta, 'utf8');
    const nuevo = conLista(actual, pagina);
    if (nuevo === actual) continue;
    cambiadas.push(pagina);
    if (!comprobar) writeFileSync(ruta, nuevo);
  }
  if (comprobar) {
    for (const p of cambiadas) console.log(`lista de viajes sin regenerar: ${p}`);
    process.exit(cambiadas.length ? 1 : 0);
  }
  console.log(`lista: ${cambiadas.length} página(s) reescrita(s).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal();
}
