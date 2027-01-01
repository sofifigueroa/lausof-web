/* =============================================================================
   MENSAJES PRE-ARMADOS — node scripts/prefill.mjs [--comprobar]
   -----------------------------------------------------------------------------
   Cada enlace de WhatsApp (wa.me) y de correo (mailto:) del sitio lleva, debajo
   de su primera línea, los datos que la familia necesita para cotizar, como
   renglones para completar:

     Hola Lausof, quiero cotizar un traslado de Salta a Cafayate
     Fecha:
     Pasajeros:
     Lugar de salida:
     Solo ida o ida y vuelta:

   Por qué: 74% de los clics en WhatsApp salen del encabezado y de la barra, y
   el mensaje llegaba sin fecha, pasajeros ni lugar, así que la primera
   respuesta era siempre una lista de preguntas (auditoría D del 03/11/2026,
   §3). WhatsApp pone el `text` en la caja de escribir y el cliente lo completa
   antes de mandar (faq.whatsapp.com/5913398998672934). Es el mismo formato que
   ya usaban la asistencia mecánica y las cargas refrigeradas en inglés.

   Cómo se arma cada mensaje:
   - La PRIMERA LÍNEA es la que está escrita en el HTML (nombra el servicio, la
     ruta o la fecha del evento) y el script no la toca. Para cambiarla, se
     edita el HTML y se vuelve a correr el script.
   - Los RENGLONES salen del tipo de página (PAGINAS, abajo) o, si un enlace
     cotiza otra cosa que el resto de la página, de su atributo
     `data-prefill="tipo"` (p. ej. la asistencia mecánica en minería).
   - Un wa.me sin texto (el del pie) toma la primera línea más usada en la
     página. Un mailto sin asunto toma el asunto más usado en la página (o
     "Pedido de cotización" / "Quote request" / "Pedido de orçamento" si
     ninguno tiene).
   - El correo lleva los mismos renglones como `body=` y conserva el asunto.
     El destinatario es siempre CORREO (scripts/empresa.mjs, transporte@) y
     sin copia (cc): decisión de Lautaro del 03/11/2026. Hasta ese día los
     enlaces iban a contacto@ con copia a transporte@.
   - Las direcciones retiradas (CORREOS_RETIRADOS) que aparezcan en el texto
     de la página se reemplazan por CORREO, y si una lista queda con el mismo
     correo dos veces seguidas (el pie tenía contacto@ y transporte@), queda
     uno solo.
   - Las zonas <!-- GENERADO:... --> son de otro script (la flota en venta) y
     no se tocan.

   PÁGINA NUEVA: agregar su renglón en PAGINAS con el tipo que corresponda,
   correr `node scripts/prefill.mjs` y commitear el HTML que reescribe.
   `--comprobar` no escribe nada y sale con 1 si una página no está al día o
   no tiene tipo (lo mismo vigila tests/prefill.test.js).

   js/contacto.js no cambia: mide el clic por el href y nunca manda el texto.
   ============================================================================= */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { raiz, paginas, carpetaDe } from './rutas-raiz.mjs';
import { CORREO } from './empresa.mjs';

// Direcciones que el sitio ya no ofrece. La casilla sigue existiendo; sólo
// deja de figurar en las páginas.
export const CORREOS_RETIRADOS = ['contacto@lausof.com'];

/* ---- renglones por tipo --------------------------------------------------
   `es`/`en`/`pt`: renglones del WhatsApp y del correo. `correoEs`/`correoEn`/
   `correoPt`, si están, reemplazan a los anteriores sólo en el correo (donde
   entra más). `pt` es portugués de Brasil (páginas de /pt/, 03/11/2026): la
   familia responde las consultas en portugués con traductor. */
const PASAJEROS_ES = ['Fecha', 'Pasajeros', 'Lugar de salida', 'Solo ida o ida y vuelta'];
const PASAJEROS_EN = ['Date', 'Passengers', 'Pickup place', 'One way or return'];
const PASAJEROS_PT = ['Data', 'Passageiros', 'Local de saída', 'Só ida ou ida e volta'];

export const TIPOS = {
  // Rutas, excursiones, eventos, grupos: lo mismo que pide cada página al pie.
  pasajeros: { es: PASAJEROS_ES, en: PASAJEROS_EN, pt: PASAJEROS_PT },
  turismo: {
    es: ['Destino o excursión', ...PASAJEROS_ES],
    en: ['Destination or day trip', ...PASAJEROS_EN],
    pt: ['Destino ou passeio', ...PASAJEROS_PT],
  },
  // El Carnaval de la Quebrada, en la portada (01/01/2027).
  carnaval: { es: ['Pueblo', 'Fecha', 'Personas'], en: ['Town', 'Date', 'People'], pt: ['Cidade', 'Data', 'Pessoas'] },
  internacional: { es: ['Destino', ...PASAJEROS_ES], en: ['Destination', ...PASAJEROS_EN], pt: ['Destino', ...PASAJEROS_PT] },
  aeropuerto: {
    es: ['Número de vuelo', 'Fecha y hora del vuelo', 'Pasajeros y valijas', 'Hotel o destino', 'Solo ida o ida y vuelta'],
    en: ['Flight number', 'Flight date and time', 'Passengers and bags', 'Hotel or destination', 'One way or return'],
    pt: ['Número do voo', 'Data e horário do voo', 'Passageiros e malas', 'Hotel ou destino', 'Só ida ou ida e volta'],
  },
  'combi-dia': {
    es: ['Fecha', 'Cantidad de días', 'Pasajeros', 'Lugar de salida', 'Recorrido'],
    en: ['Date', 'Number of days', 'Passengers', 'Pickup place', 'Itinerary'],
    pt: ['Data', 'Quantidade de dias', 'Passageiros', 'Local de saída', 'Roteiro'],
  },
  // 4x4: con chofer para viajeros, por mes para empresas (04/11/2026: Lausof
  // no alquila sin chofer a turistas). El último renglón separa las dos
  // consultas desde el primer mensaje.
  camioneta: {
    es: ['Fecha', 'Cantidad de días', 'Pasajeros', 'Recorrido', 'Viajero o empresa'],
    en: ['Date', 'Number of days', 'Passengers', 'Route', 'Traveler or company'],
    pt: ['Data', 'Quantidade de dias', 'Passageiros', 'Roteiro', 'Viajante ou empresa'],
  },
  personal: {
    es: ['Fecha o frecuencia', 'Personas', 'Origen', 'Destino', 'Solo ida o ida y vuelta'],
    en: ['Date or schedule', 'People', 'From', 'To', 'One way or return'],
    pt: ['Data ou frequência', 'Pessoas', 'Origem', 'Destino', 'Só ida ou ida e volta'],
  },
  auxilio: {
    es: ['Ubicación', 'Vehículo', 'Qué pasó'],
    en: ['Location', 'Vehicle', 'What happened'],
    pt: ['Localização', 'Veículo', 'O que aconteceu'],
  },
  taller: { es: ['Vehículo', 'Qué necesita', 'Fecha'], en: ['Vehicle', 'What it needs', 'Date'], pt: ['Veículo', 'O que precisa', 'Data'] },
  carga: {
    es: ['Carga', 'Peso o volumen', 'Origen', 'Destino', 'Fecha'],
    en: ['Cargo', 'Weight or volume', 'From', 'To', 'Date'],
    pt: ['Carga', 'Peso ou volume', 'Origem', 'Destino', 'Data'],
  },
  refrigerado: {
    es: ['Carga', 'Temperatura', 'Origen', 'Destino', 'Fechas'],
    en: ['Cargo', 'Temperature', 'From', 'To', 'Dates'],
    correoEs: ['Tipo de carga', 'Peso o volumen', 'Temperatura requerida (°C)', 'Origen', 'Destino', 'Fechas de carga y entrega', 'Empresa y contacto'],
    correoEn: ['Cargo type', 'Weight or volume', 'Temperature required (°C)', 'Origin', 'Destination', 'Pickup and delivery dates', 'Company and contact'],
    pt: ['Carga', 'Temperatura', 'Origem', 'Destino', 'Datas'],
    correoPt: ['Tipo de carga', 'Peso ou volume', 'Temperatura necessária (°C)', 'Origem', 'Destino', 'Datas de coleta e entrega', 'Empresa e contato'],
  },
  deposito: {
    es: ['Mercadería', 'Espacio (m² o pallets)', 'Desde cuándo', 'Por cuánto tiempo'],
    en: ['Goods', 'Space (m² or pallets)', 'Start date', 'How long'],
    pt: ['Mercadoria', 'Espaço (m² ou paletes)', 'A partir de quando', 'Por quanto tempo'],
  },
  autoelevador: {
    es: ['Fecha', 'Cantidad de días', 'Lugar', 'Peso a mover'],
    en: ['Date', 'Number of days', 'Location', 'Weight to lift'],
    pt: ['Data', 'Quantidade de dias', 'Local', 'Peso a movimentar'],
  },
  mineria: {
    es: ['Servicio (personal, carga o asistencia)', 'Mina o campamento', 'Fecha', 'Personas o carga'],
    en: ['Service (crew, cargo or support)', 'Mine or camp', 'Date', 'People or cargo'],
    pt: ['Serviço (pessoal, carga ou assistência)', 'Mina ou acampamento', 'Data', 'Pessoas ou carga'],
  },
  produccion: {
    es: ['Fechas del rodaje', 'Locaciones', 'Personas del equipo', 'Vehículos o equipos'],
    en: ['Shoot dates', 'Locations', 'Crew size', 'Vehicles or equipment'],
    pt: ['Datas da filmagem', 'Locações', 'Pessoas da equipe', 'Veículos ou equipamentos'],
  },
  agencia: {
    es: ['Agencia', 'Servicios que necesitan', 'Temporada o fechas'],
    en: ['Agency', 'Services you need', 'Season or dates'],
    pt: ['Agência', 'Serviços de que precisam', 'Temporada ou datas'],
  },
  // Agencias y hoteles (la página B2B nombra a los dos).
  'agencia-hotel': {
    es: ['Agencia u hotel', 'Servicios que necesitan', 'Temporada o fechas'],
    en: ['Tour operator or hotel', 'Services you need', 'Season or dates'],
    pt: ['Agência ou hotel', 'Serviços de que precisam', 'Temporada ou datas'],
  },
  general: {
    es: ['Servicio', 'Fecha', 'Origen y destino', 'Pasajeros o carga'],
    en: ['Service', 'Date', 'From and to', 'Passengers or cargo'],
    pt: ['Serviço', 'Data', 'Origem e destino', 'Passageiros ou carga'],
  },
  // Venta de unidades (WhatsApp de ventas): no es una cotización.
  flota: { es: ['Unidad'], en: ['Vehicle'], pt: ['Veículo'] },
  // Las páginas de privacidad (ronda 6, 08/11/2026): no cotizan nada. Hasta
  // ese día usaban `general`, así que el correo «Consulta sobre privacidad»
  // llegaba con «Servicio / Fecha / Origen y destino / Pasajeros o carga».
  // Un solo renglón, con lo que la página dice que se puede pedir (ver,
  // corregir o borrar los datos, #derechos).
  privacidad: {
    es: ['Consulta o pedido sobre datos personales'],
    en: ['Question or request about personal data'],
    pt: ['Dúvida ou pedido sobre dados pessoais'],
  },
  // Hub «Empresas y minería» (05/11/2026, web/estructura-sitio-2026-11-05/
  // 4-textos.md §4): la primera línea ya dice que es una consulta de empresa.
  // El hub no tiene versión en portugués (la portada pt enlaza el hub en
  // español), así que hoy ninguna página usa los renglones `pt` de estos dos
  // tipos; están porque todo tipo los lleva (tests/portugues.test.js) y salen
  // del vocabulario pt que ya usan los otros tipos. Revisión nativa si algún
  // día una página pt los usa.
  empresa: {
    es: ['Empresa', 'Servicio (personal, carga o depósito)', 'Mina, origen o destino', 'Fecha o frecuencia', 'Personas o carga'],
    en: ['Company', 'Service (crew, freight or warehouse)', 'Mine, origin or destination', 'Date or frequency', 'People or cargo'],
    pt: ['Empresa', 'Serviço (pessoal, carga ou depósito)', 'Mina, origem ou destino', 'Data ou frequência', 'Pessoas ou carga'],
  },
  // Pedido de la documentación de Lausof para darla de alta como proveedor
  // (sólo correo, con data-prefill en el enlace): asunto «Documentación para
  // alta de proveedor». Sin renglón de «portal» desde el 05/11/2026 (noche):
  // este tipo es para los papeles PROPIOS de Lausof. El servicio de
  // documentación de contratistas tiene su propio tipo, `documentacion-flota`
  // (servicio-documentacion-2026-11-05/4-textos.md §1.5).
  proveedor: {
    es: ['Empresa', 'Documentación que necesitan'],
    en: ['Company', 'Documents you need'],
    pt: ['Empresa', 'Documentos de que precisam'],
  },
  // Servicio «Documentación de ingreso» del hub (05/11/2026, fila 21 de
  // LAUTARO-2026-11-05-noche.md; servicio-documentacion-2026-11-05/4-textos.md
  // §1.9, alcance D6B: vehículos y personal). Los dos botones del panel
  // #documentacion-flota llevan data-prefill con este tipo. No es `flota`,
  // que es la venta de unidades. Ninguna página pt lo usa (hub sólo es/en).
  'documentacion-flota': {
    es: ['Empresa', 'Cantidad de vehículos', 'Cantidad de personas', 'Mineras o portales'],
    en: ['Company', 'Number of vehicles', 'Number of people', 'Mines or portals'],
    pt: ['Empresa', 'Quantidade de veículos', 'Quantidade de pessoas', 'Mineradoras ou portais'],
  },
};

/* ---- tipo de cada página ---------------------------------------------------
   Toda página con un wa.me o un mailto tiene que estar acá. */
export const PAGINAS = {
  '404.html': 'general',
  'agencias-y-hoteles.html': 'agencia-hotel',
  'alquiler-4x4.html': 'camioneta',
  'alquiler-autoelevadores.html': 'autoelevador',
  'alquiler-combi-con-chofer-salta.html': 'combi-dia',
  'cargas-refrigeradas.html': 'refrigerado',
  'charter-recitales.html': 'pasajeros',
  'clubes-deportivos.html': 'pasajeros',
  'deposito-galpon.html': 'deposito',
  'empresas-y-mineria.html': 'empresa',
  'feriados-fines-de-semana-largos.html': 'pasajeros',
  'flota-en-venta.html': 'flota',
  'galeria.html': 'general',
  'golf-torneos.html': 'pasajeros',
  'index.html': 'general',
  'logistica-minera.html': 'mineria',
  'peregrinaciones-eventos.html': 'pasajeros',
  'privacidad.html': 'privacidad',
  'producciones.html': 'produccion',
  'salinas-grandes-desde-salta.html': 'pasajeros',
  'semana-santa-salta-jujuy.html': 'pasajeros',
  'transporte-de-personal.html': 'personal',
  'transporte-de-personal-obras-de-litio.html': 'personal',
  'traslado-aeropuerto-salta.html': 'aeropuerto',
  'traslado-salta-jujuy.html': 'pasajeros',
  'traslado-carnaval-quebrada-de-humahuaca.html': 'pasajeros',
  'traslado-salta-cachi.html': 'pasajeros',
  'traslado-salta-cafayate.html': 'pasajeros',
  'traslado-salta-purmamarca-tilcara-humahuaca.html': 'pasajeros',
  'traslado-salta-san-antonio-de-los-cobres.html': 'pasajeros',
  'traslado-salta-san-pedro-de-atacama.html': 'pasajeros',
  'traslado-salta-uyuni.html': 'pasajeros',
  'traslado-san-pedro-de-atacama-salta.html': 'pasajeros',
  'traslado-serenata-a-cafayate.html': 'pasajeros',
  'traslado-tren-a-las-nubes.html': 'pasajeros',
  'traslado-uyuni-salta.html': 'pasajeros',
  'traslados-casamientos.html': 'pasajeros',
  'traslados-empresas.html': 'personal',
  'traslados-fiesta-del-milagro.html': 'pasajeros',
  'traslados-trail-jujuy-utmb.html': 'pasajeros',
  'turismo.html': 'turismo',
  'viajes-de-estudio.html': 'pasajeros',
  'viajes-internacionales.html': 'internacional',
  'en/404.html': 'general',
  'en/4x4-rental.html': 'camioneta',
  'en/business-and-mining.html': 'empresa',
  'en/crew-transport-lithium-projects.html': 'personal',
  'en/film-production-logistics.html': 'produccion',
  'en/ground-transport-for-tour-operators.html': 'agencia-hotel',
  'en/holy-week-salta-jujuy.html': 'pasajeros',
  'en/index.html': 'general',
  'en/international-trips.html': 'internacional',
  'en/jujuy-utmb-trail-race-transfers.html': 'pasajeros',
  'en/minibus-with-driver-salta.html': 'combi-dia',
  'en/mining-logistics.html': 'mineria',
  'en/personnel-transport.html': 'personal',
  'en/privacy.html': 'privacidad',
  'en/refrigerated-freight.html': 'refrigerado',
  'en/salinas-grandes-from-salta.html': 'pasajeros',
  'en/salta-airport-transfer.html': 'aeropuerto',
  'en/salta-to-jujuy-transfer.html': 'pasajeros',
  'en/salta-to-cachi-transfer.html': 'pasajeros',
  'en/salta-to-cafayate-transfer.html': 'pasajeros',
  'en/salta-to-purmamarca-tilcara-humahuaca.html': 'pasajeros',
  'en/salta-to-san-antonio-de-los-cobres.html': 'pasajeros',
  'en/salta-to-san-pedro-de-atacama.html': 'pasajeros',
  'en/salta-to-uyuni.html': 'pasajeros',
  'en/san-pedro-de-atacama-to-salta.html': 'pasajeros',
  'en/tours-and-transfers.html': 'turismo',
  'en/train-to-the-clouds-transfer.html': 'pasajeros',
  'en/transfer-carnival-quebrada-de-humahuaca.html': 'pasajeros',
  'en/uyuni-to-salta.html': 'pasajeros',
  'en/warehouse.html': 'deposito',
  'en/wedding-transportation.html': 'pasajeros',
  // Portugués de Brasil (03/11/2026): las 7 páginas de /pt/.
  'pt/index.html': 'general',
  'pt/passeios-e-traslados.html': 'turismo',
  'pt/privacidade.html': 'privacidad',
  'pt/traslado-salta-san-pedro-de-atacama.html': 'pasajeros',
  'pt/traslado-salta-uyuni.html': 'pasajeros',
  'pt/salinas-grandes-saindo-de-salta.html': 'pasajeros',
  'pt/traslado-salta-cafayate.html': 'pasajeros',
  'pt/traslado-salta-purmamarca-tilcara-humahuaca.html': 'pasajeros',
};

/* ---- lectura y escritura de enlaces -------------------------------------- */

// Asunto de un mailto que no lo tiene, cuando ningún otro de la página lo da.
const ASUNTO = {
  es: encodeURIComponent('Pedido de cotización'),
  en: encodeURIComponent('Quote request'),
  pt: encodeURIComponent('Pedido de orçamento'),
};

// El idioma sale de la carpeta: /en/ inglés, /pt/ portugués, la raíz español.
export const idiomaDe = (pagina) => carpetaDe(pagina).slice(0, 2) || 'es';

const ZONA_GENERADA = /<!-- GENERADO:([A-Z]+)[\s\S]*?<!-- \/GENERADO:\1 -->/g;
// Una etiqueta de apertura que lleva un enlace de contacto en href o data-enlace.
const ETIQUETA = /<[a-z][a-z0-9]*\b[^>]*\b(?:href|data-enlace)="(?:https:\/\/wa\.me\/|mailto:)[^>]*>/gi;
const ATRIBUTO_CONTACTO = /\b(href|data-enlace)="((?:https:\/\/wa\.me\/|mailto:)[^"]*)"/g;

const escaparAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const desescaparAttr = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');

export function leerWa(url) {
  const m = url.match(/^https:\/\/wa\.me\/(\d+)(?:\?text=(.*))?$/);
  if (!m) return null;
  return { numero: m[1], texto: m[2] === undefined ? '' : decodeURIComponent(m[2]) };
}

// Los parámetros quedan tal cual vienen escritos (el asunto ya codificado):
// este script arma el cuerpo, fija el destinatario y saca la copia.
export function leerMailto(url) {
  const [destino, consulta = ''] = url.slice('mailto:'.length).split('?');
  const params = consulta ? consulta.split('&').map((p) => {
    const i = p.indexOf('=');
    return [p.slice(0, i), p.slice(i + 1)];
  }) : [];
  return { destino, params };
}

const escribirMailto = ({ destino, params }) =>
  `mailto:${destino}${params.length ? '?' + params.map(([k, v]) => `${k}=${v}`).join('&') : ''}`;

/** Separa el HTML en tramos editables y zonas generadas por otro script. */
function tramos(html) {
  const lista = [];
  let desde = 0;
  for (const m of html.matchAll(ZONA_GENERADA)) {
    lista.push({ texto: html.slice(desde, m.index), editable: true });
    lista.push({ texto: m[0], editable: false });
    desde = m.index + m[0].length;
  }
  lista.push({ texto: html.slice(desde), editable: true });
  return lista;
}

/** Cada enlace de contacto editable de la página: { tipo, atributo, url }. */
export function enlacesDe(html, pagina) {
  const tipoPagina = PAGINAS[pagina];
  const lista = [];
  for (const { texto, editable } of tramos(html)) {
    if (!editable) continue;
    for (const [etiqueta] of texto.matchAll(ETIQUETA)) {
      const propio = etiqueta.match(/\bdata-prefill="([^"]*)"/);
      for (const [, atributo, valor] of etiqueta.matchAll(ATRIBUTO_CONTACTO)) {
        lista.push({ tipo: propio ? propio[1] : tipoPagina, atributo, url: desescaparAttr(valor) });
      }
    }
  }
  return lista;
}

const masUsado = (valores) => {
  const cuenta = new Map();
  for (const v of valores) if (v) cuenta.set(v, (cuenta.get(v) || 0) + 1);
  let mejor = null;
  for (const [v, n] of cuenta) if (mejor === null || n > cuenta.get(mejor)) mejor = v;
  return mejor;
};

export const renglones = (tipo, idioma, canal) => {
  const t = TIPOS[tipo];
  const correo = `correo${idioma[0].toUpperCase()}${idioma.slice(1)}`;
  return (canal === 'correo' && t[correo]) || t[idioma];
};

export const primeraLinea = (texto) => texto.split('\n')[0].trim();

/* ---- armado, compartido con scripts/bloques.mjs ----------------------------
   Los bloques generados (cierre, pie, barra del teléfono) son zonas GENERADO,
   que este script no toca: scripts/bloques.mjs arma sus enlaces con estas
   mismas funciones, así que salen idénticos a los que este script escribiría. */

/** El enlace de WhatsApp pre-armado: primera línea y renglones del tipo. */
export const armarWa = (numero, apertura, tipo, idioma) =>
  `https://wa.me/${numero}?text=${encodeURIComponent([apertura, ...renglones(tipo, idioma, 'wa').map((r) => `${r}: `)].join('\n'))}`;

const cuerpoCorreo = (tipo, idioma) =>
  encodeURIComponent(renglones(tipo, idioma, 'correo').map((r) => `${r}:`).join('\r\n') + '\r\n');

/** El mailto pre-armado a CORREO, sin copia: asunto (texto plano) y renglones del tipo. */
export const armarMailto = (asunto, tipo, idioma) =>
  escribirMailto({ destino: CORREO, params: [['subject', asunto ? encodeURIComponent(asunto) : ASUNTO[idioma]], ['body', cuerpoCorreo(tipo, idioma)]] });

/** El número y la primera línea del WhatsApp de la página, leídos de sus enlaces
    editables (fuera de las zonas generadas), con la misma regla que prefillHtml. */
export function waDePagina(html, pagina) {
  const was = enlacesDe(html, pagina).filter((e) => e.url.startsWith('https://wa.me/'));
  const propios = was.filter((e) => e.tipo === PAGINAS[pagina]);
  const apertura = masUsado(propios.map((e) => primeraLinea(leerWa(e.url).texto))) || masUsado(was.map((e) => primeraLinea(leerWa(e.url).texto)));
  const numero = masUsado((propios.length ? propios : was).map((e) => leerWa(e.url).numero));
  return apertura && numero ? { numero, apertura } : null;
}

/** Problemas que impiden armar la página (sin tipo, tipo desconocido, sin texto base). */
export function problemasDe(html, pagina) {
  const enlaces = enlacesDe(html, pagina);
  if (!enlaces.length) return [];
  const problemas = [];
  if (!PAGINAS[pagina]) problemas.push(`${pagina}: sin tipo en PAGINAS (scripts/prefill.mjs)`);
  for (const { tipo } of enlaces) {
    if (tipo && !TIPOS[tipo]) problemas.push(`${pagina}: tipo desconocido "${tipo}"`);
  }
  const was = enlaces.filter((e) => e.url.startsWith('https://wa.me/')).map((e) => leerWa(e.url));
  if (was.some((w) => !w)) problemas.push(`${pagina}: un wa.me con otro formato que https://wa.me/<número>?text=`);
  if (was.length && !masUsado(was.filter(Boolean).map((w) => primeraLinea(w.texto)))) {
    problemas.push(`${pagina}: ningún wa.me tiene texto del que tomar la primera línea`);
  }
  return [...new Set(problemas)];
}

/** Devuelve el HTML con todos los mensajes pre-armados al día. Idempotente. */
export function prefillHtml(html, pagina) {
  if (problemasDe(html, pagina).length) return html;
  const idioma = idiomaDe(pagina);
  const enlaces = enlacesDe(html, pagina);
  const aperturaPagina = masUsado(enlaces.filter((e) => e.url.startsWith('https://wa.me/') && e.tipo === PAGINAS[pagina])
    .map((e) => primeraLinea(leerWa(e.url).texto)))
    || masUsado(enlaces.filter((e) => e.url.startsWith('https://wa.me/')).map((e) => primeraLinea(leerWa(e.url).texto)));
  const asuntoPagina = masUsado(enlaces.filter((e) => e.url.startsWith('mailto:'))
    .map((e) => (leerMailto(e.url).params.find(([k]) => k === 'subject') || [])[1]));

  const armar = (url, tipo) => {
    if (url.startsWith('https://wa.me/')) {
      const { numero, texto } = leerWa(url);
      return armarWa(numero, primeraLinea(texto) || aperturaPagina, tipo, idioma);
    }
    const correo = leerMailto(url);
    const params = correo.params.filter(([k]) => k !== 'body' && k.toLowerCase() !== 'cc');
    if (!params.some(([k]) => k === 'subject')) params.push(['subject', asuntoPagina || ASUNTO[idioma]]);
    params.push(['body', cuerpoCorreo(tipo, idioma)]);
    return escribirMailto({ destino: CORREO, params });
  };

  return tramos(html).map(({ texto, editable }) => (!editable ? texto : sinCorreoRepetido(conCorreoPublico(texto.replace(ETIQUETA, (etiqueta) => {
    const propio = etiqueta.match(/\bdata-prefill="([^"]*)"/);
    const tipo = propio ? propio[1] : PAGINAS[pagina];
    return etiqueta.replace(ATRIBUTO_CONTACTO, (todo, atributo, valor) =>
      `${atributo}="${escaparAttr(armar(desescaparAttr(valor), tipo))}"`);
  }))))).join('');
}

const escaparRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** El texto con cada dirección retirada cambiada por CORREO. */
export const conCorreoPublico = (texto) => CORREOS_RETIRADOS.reduce(
  (t, retirado) => t.replace(new RegExp(escaparRegex(retirado), 'g'), CORREO), texto);

// Dos renglones seguidos de una lista con el mismo correo como texto del
// enlace: queda el primero.
const LI_CORREO = new RegExp(
  `(<li><a\\b[^>]*href="mailto:[^"]*"[^>]*>(${escaparRegex(CORREO)})</a></li>)\\s*<li><a\\b[^>]*href="mailto:[^"]*"[^>]*>\\2</a></li>`, 'g');
export const sinCorreoRepetido = (texto) => texto.replace(LI_CORREO, '$1');

function principal() {
  const comprobar = process.argv.includes('--comprobar');
  const cambiadas = [];
  const problemas = [];
  for (const pagina of paginas()) {
    const ruta = join(raiz, pagina);
    const actual = readFileSync(ruta, 'utf8');
    const p = problemasDe(actual, pagina);
    if (p.length) { problemas.push(...p); continue; }
    const nuevo = prefillHtml(actual, pagina);
    if (nuevo !== actual) {
      cambiadas.push(pagina);
      if (!comprobar) writeFileSync(ruta, nuevo);
    }
  }
  for (const p of problemas) console.error(p);
  if (comprobar) {
    for (const p of cambiadas) console.log(`sin los mensajes al día: ${p}`);
    process.exit(cambiadas.length || problemas.length ? 1 : 0);
  }
  console.log(`${cambiadas.length} páginas reescritas.`);
  if (problemas.length) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal();
}
