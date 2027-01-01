// Registro del castellano: las páginas nuevas van en "usted", neutro y cordial
// (BUILD-BRIEF de Lautaro, 10/10/2026). El 31/12/2026 pasaron a usted o a
// impersonal las 14 páginas que seguían en "vos"; en la lista de abajo queda
// sólo la 404. Toda página que NO esté en esa lista (cualquiera que se sume
// después) tiene que estar libre de voseo y de tuteo.
//
// El 13/10/2026 se pasaron a usted las cuatro páginas de eventos de octubre
// (Semana Santa, Tren a las Nubes, trail de Jujuy y Fiesta del Milagro), que
// habían salido en vos. Este test es lo que impide que vuelva a pasar.
//
// La lista funciona como trinquete: si una página vieja se pasa a usted,
// el test de abajo pide sacarla de la lista, así no puede volver a "vos".
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { conPlantilla, paginasEs, sinComentarios } = require('./util.js');

// Páginas que siguen en "vos" (medido el 31/12/2026).
const EN_VOS = new Set([
  '404.html',
]);

// Formas de vos y de tú. Las del presente y del imperativo voseante llevan
// tilde final (tenés, cotizá, escribí), así que "estas", "reservas" o
// "viajes" no cuentan; los imperativos con pronombre (escribinos, contanos)
// van por raíz. Los pronombres tu/tus/te/ti/contigo son de tú en cualquier
// variante: en usted son su/sus/le/lo/usted.
const VOSEO = new RegExp('(?<![\\p{L}])(' + [
  'vos', 'tu', 'tus', 'te', 'ti', 'contigo',
  '(?:escrib|cont|mand|avis|llam|consult|contact|segu|ped|dec|pas|confirm|indic|dej|envi|habl|pregunt)[aeií]nos',
  '(?:cotiz|reserv|mir|mand|cont|consult|llam|avis|sum|dej|and|pas|pregunt|confirm|indic|envi|busc|planific|organiz|arm|compr)á',
  '(?:conoc|hac|ten|pon|ve|eleg)é', '(?:escrib|ven|eleg|ped|dec|segu|sal)í',
  'tenés', 'podés', 'querés', 'sabés', 'debés', 'necesitás', 'viajás', 'llegás', 'volvés', 'salís',
  'preferís', 'venís', 'hacés', 'estás', 'sos', 'vas', 'organizás', 'elegís', 'reservás', 'buscás',
  'tomás', 'pensás', 'andás', 'hablás', 'parás', 'corrés', 'contratás',
  'quieras', 'elijas', 'prefieras', 'pidas', 'tengas', 'puedas', 'necesites', 'llegues', 'sepas', 'vayas', 'hagas',
].join('|') + ')(?![\\p{L}])', 'giu');

// Lo que lee el visitante y lo que leen Google y los asistentes: el texto,
// los alt/title/aria-label, las meta (description, og:) y el JSON-LD. Afuera
// quedan los href: el mensaje pre-armado de WhatsApp está en la voz del
// cliente ("Hola Lausof, quiero cotizar…").
function textoDe(html) {
  const limpio = sinComentarios(html);
  const atributos = [...limpio.matchAll(/\s(?:alt|title|aria-label|content)="([^"]*)"/g)].map((m) => m[1]);
  const jsonld = [...limpio.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const visible = limpio
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ');
  return [visible, ...atributos, ...jsonld].join(' · ');
}

const formasDe = (html) => [...new Set([...textoDe(html).matchAll(VOSEO)].map((m) => m[1]))];

test('el detector reconoce el voseo y deja pasar el usted', () => {
  for (const vos of ['Mandanos los días', 'Contanos cuántos son', 'Cotizá por WhatsApp', 'si tenés fecha', 'para tu grupo', 'que elijas', 'coordina con vos']) {
    assert.ok(formasDe(vos).length, `no detecta "${vos}"`);
  }
  for (const usted of ['Envíenos los días', 'Cuéntenos cuántos son', 'Cotizar por WhatsApp', 'si tiene fecha', 'para su grupo', 'que elija', 'coordina con usted', 'estas fechas', 'las reservas', 'los viajes', 'Le respondemos']) {
    assert.deepStrictEqual(formasDe(usted), [], `marca como voseo "${usted}"`);
  }
});

test('las cuatro páginas de eventos de octubre no están en la lista de páginas en vos', () => {
  for (const nombre of ['semana-santa-salta-jujuy.html', 'traslado-tren-a-las-nubes.html', 'traslados-trail-jujuy-utmb.html', 'traslados-fiesta-del-milagro.html']) {
    assert.ok(nombre in paginasEs, `${nombre} no existe`);
    assert.ok(!EN_VOS.has(nombre), `${nombre} tiene que ir en usted`);
  }
});

for (const [nombre, html] of Object.entries(paginasEs)) {
  if (EN_VOS.has(nombre)) {
    test(`${nombre}: sigue en vos (si ya pasó a usted, sacarla de EN_VOS)`, () => {
      assert.ok(formasDe(html).length > 0, `${nombre} ya no tiene voseo: sacarla de EN_VOS para que no vuelva`);
    });
  } else {
    test(`${nombre}: en usted, sin voseo ni tuteo`, () => {
      const formas = formasDe(html);
      assert.deepStrictEqual(formas, [], `${nombre} tiene formas de vos/tú: ${formas.join(', ')}`);
    });
  }
}

test('la lista de páginas en vos sólo nombra páginas que existen', () => {
  for (const nombre of EN_VOS) assert.ok(nombre in paginasEs, `${nombre} no existe`);
});

/* ---- las reglas de texto del 31/12/2026, 22:00 -----------------------------
   Valen para toda página en español con el diseño nuevo (PRINCIPALES, en
   scripts/menu.mjs): una que se suma entra sola. Las de un viaje se miran
   también como quedan en la copia con precios. */

const llano = (html) => sinComentarios(html).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
// Los títulos grandes: H1, H2 y el renglón de cada plegado. El nombre de un
// servicio en su tarjeta (H3, «Vehículo con chofer por un día») no es un título grande.
const titulosDe = (html) => [...sinComentarios(html).matchAll(/<(h1|h2|summary)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => llano(m[2]).trim());

const REGLAS_2200 = [
  ['aclara quién atiende', /contestador|call center|(?:atiende|contesta|responde) (?:alguien|una persona)/i],
  ['cantidad o fecha de las reseñas', /\d+ reseñas|de 5,? ?\(|reseñas \(/i],
  ['compara Compartido con Privado', /Privado (?:cuesta|sale) (?:menos|lo mismo)|el guía va aparte/i],
  ['otro medio de transporte', /\bcolectivos?\b|\bmicros?\b|\b(?:mini|auto|ómni)bus(?:es)? de línea|\bremis(?:es)?\b|\btaxis?\b|autos? de alquiler|alquil(?:ar|e|er de) (?:un )?(?:auto|coche)/i],
  ['excursión u operador de otros', /\b[Hh]ay excursiones|\bde otr[oa]s? (?:operador|empresa|agencia)(?:es|s)?\b|sitio oficial del tren/i],
  ['promete una sola forma de guía', /guía(?: de turismo)?,? y (?:un )?chofer|chofer,? y (?:un )?guía|viaja también un guía|viaja un guía de turismo/i],
];
const problemas2200 = (html) => [
  ...titulosDe(html).filter((t) => /con chofer/i.test(t)).map((t) => `«con chofer» en un título: ${t}`),
  ...REGLAS_2200.flatMap(([que, re]) => { const m = llano(html).match(re); return m ? [`${que}: «${m[0]}»`] : []; }),
  ...(/trenalasnubes\.com\.ar/.test(sinComentarios(html)) ? ['enlaza a otro operador'] : []),
  ...[...sinComentarios(html).matchAll(/<(?:summary|h3)>¿El chofer hace de guía\?<\/(?:summary|h3)>\s*(?:<div[^>]*>\s*)?<p>([^<]*)/g)]
    .filter((m) => !/el mismo chofer/.test(m[1])).map(() => 'la pregunta del guía no dice que puede ser el mismo chofer'),
];

test('las reglas del 31/12/2026 reconocen lo que él marcó y dejan pasar lo nuestro', () => {
  for (const mal of ['<h1>Excursiones y traslados con chofer en Salta</h1>', '<p>El teléfono lo atiende alguien de la empresa, no un contestador.</p>',
    '<p>Sin call center: atiende alguien de la empresa.</p>', '<p>4,9 de 5, con 9 reseñas (03/11/2026)</p>', '<p>4,9 de 5 (03/11/2026)</p>',
    '<p>Privado sale lo mismo y el vehículo es solo para su grupo.</p>', '<dd>Hay colectivos de línea desde la terminal de ómnibus de Salta.</dd>',
    '<dd>Hay excursiones de día completo a Cachi, en grupo o privadas.</dd>', '<dd>Es una excursión aparte, de otro operador.</dd>', '<p>Puede ir en auto de alquiler o en taxi.</p>',
    '<p>Salida con guía y chofer.</p>', '<p>En Compartido viaja también un guía de turismo.</p>', '<h3>¿El chofer hace de guía?</h3><p>El chofer conoce el camino.</p>']) {
    assert.ok(problemas2200(mal).length, `no detecta ${mal}`);
  }
  for (const bien of ['<h1>Excursiones y traslados en Salta</h1><p>En 4x4 o combi con chofer.</p>', '<h3>Vehículo con chofer por un día</h3>', '<p>Reseñas en Google: 4,9 de 5</p>',
    '<p>De su hotel, la terminal de ómnibus o el aeropuerto.</p>', '<p>Una excursión privada de día completo.</p>', '<p>Salida con guía.</p>',
    '<h3>¿El chofer hace de guía?</h3><p>Según el viaje, el guía es el mismo chofer o una persona que va con él.</p>', '<h2>Para agencias de turismo</h2>']) {
    assert.deepStrictEqual(problemas2200(bien), [], bien);
  }
});

test('las páginas con el diseño nuevo cumplen las reglas del 31/12/2026, en los dos estados', async () => {
  const { PRINCIPALES } = await import('../scripts/menu.mjs');
  const { conViaje } = await import('../scripts/viajes.mjs');
  const malas = [];
  for (const nombre of PRINCIPALES.filter((n) => n in paginasEs)) {
    const html = paginasEs[nombre];
    malas.push(...problemas2200(html).map((p) => `${nombre}: ${p}`));
    if (conPlantilla(html)) malas.push(...problemas2200(conViaje(html, nombre, { precio: true })).map((p) => `${nombre}, copia con precios: ${p}`));
  }
  assert.deepStrictEqual(malas, []);
});
