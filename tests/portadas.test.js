// Las tres portadas desde el 05/11/2026 (estructura aprobada, opción A:
// web/estructura-sitio-2026-11-05/3a-diseno-estructura.md §3.1, textos de
// 4-textos.md §1, decisiones b, c y d de DECISION-2026-11-05.md):
//   · un H1 con un solo propósito, el transporte de pasajeros, sin cargas;
//   · tres puertas en la primera pantalla, en el orden decidido: Turismo y
//     traslados · Personal para minería · Cargas (b), con la etiqueta
//     «Cargas» (c);
//   · la barra de afirmaciones debajo, sin cantidades de unidades;
//   · sin la fila de 13 servicios especiales ni las cinco tarjetas;
//   · el texto nuevo en registro impersonal (d).
// Desde el 01/01/2027 eso vale para EN y PT. La española tiene el diseño de
// web/paginas-principales-2026-12-28: los viajes primero, empresas más chica.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { paginas, sinComentarios, RESENAS } = require('./util.js');

const PORTADAS = {
  'en/index.html': {
    h1: 'Passenger transport in Salta and northwest Argentina',
    puertas: [
      ['Tours &amp; transfers', '/en/tours-and-transfers.html', 'turismo'],
      ['Mining crew transport', '/en/business-and-mining.html#crew', 'personal'],
      ['Freight', '/en/business-and-mining.html#freight', 'carga'],
    ],
    prueba: ['Dawn departures', 'CNRT 60284', 'AMT', 'Licensed tourism agency', 'Insurance in force', 'Factura A (tax invoice)', 'International trips', 'Own fleet and workshop'],
  },
  'pt/index.html': {
    h1: 'Transporte de passageiros em Salta e no norte da Argentina',
    puertas: [
      ['Passeios e traslados', '/pt/passeios-e-traslados.html', 'turismo'],
      ['Pessoal para mineração', '/empresas-y-mineria.html#personal', 'personal'],
      ['Cargas', '/empresas-y-mineria.html#cargas', 'carga'],
    ],
    prueba: ['Saídas de madrugada', 'CNRT 60284', 'AMT (Salta)', 'Agência de turismo habilitada', 'Seguro em dia', 'Viagens internacionais', 'Frota e oficina próprias'],
  },
};

const tramo = (html, desde, hasta) => {
  const i = html.indexOf(desde);
  assert.ok(i > -1, `no está ${desde}`);
  const j = html.indexOf(hasta, i);
  return html.slice(i, j > -1 ? j : undefined);
};
const puertasDe = (html) => [...tramo(html, '<section class="puertas"', '</section>')
  .matchAll(/<article class="puerta">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
// Todo lo que el rediseño escribió: hero, puertas, barra, menú y columnas del pie.
const bloquesNuevos = (html) => [
  tramo(html, '<section class="hero"', '</section>'),
  tramo(html, '<section class="puertas"', '</section>'),
  tramo(html, '<div class="certs prueba"', '</div>\n  </div>'),
  tramo(html, '<!-- GENERADO:MENU', '<!-- /GENERADO:MENU -->'),
  tramo(html, '<!-- GENERADO:PIE', '<!-- /GENERADO:PIE -->'),
].map(sinComentarios).join('\n');
const visible = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

for (const [nombre, esperado] of Object.entries(PORTADAS)) {
  const html = paginas[nombre];

  test(`${nombre}: un solo H1, sobre el transporte de pasajeros y sin cargas`, () => {
    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]);
    assert.deepStrictEqual(h1s, [esperado.h1]);
    assert.doesNotMatch(h1s[0], /carga|freight|refrigerad|frío|frio/i);
  });

  test(`${nombre}: tres puertas en el orden decidido, cada una a su sección y con su WhatsApp`, () => {
    const puertas = puertasDe(html);
    assert.strictEqual(puertas.length, 3);
    puertas.forEach((puerta, i) => {
      const [titulo, href, tipo] = esperado.puertas[i];
      const h2 = puerta.match(/<h2><a href="([^"]*)"[^>]*>([^<]*)<\/a><\/h2>/);
      assert.ok(h2, `puerta ${i + 1} sin título enlazado`);
      assert.strictEqual(h2[2], titulo, `puerta ${i + 1}: título`);
      assert.strictEqual(h2[1], href, `puerta ${i + 1}: destino`);
      assert.match(puerta, new RegExp(`class="btn btn-sm btn-puerta" href="${href.replace(/[.]/g, '\\.')}"`), `puerta ${i + 1}: botón`);
      assert.match(puerta, new RegExp(`data-prefill="${tipo}" href="https://wa\\.me/5493875269009\\?text=`), `puerta ${i + 1}: WhatsApp de ${tipo}`);
    });
  });

  test(`${nombre}: las puertas quedan arriba, antes de la barra y de todo lo demás`, () => {
    const orden = ['<section class="hero"', '<section class="puertas"', '<div class="certs prueba"', 'class="block why"'];
    const posiciones = orden.map((marca) => html.indexOf(marca));
    assert.ok(posiciones.every((p) => p > -1), `falta un bloque: ${orden.filter((m, i) => posiciones[i] < 0)}`);
    assert.deepStrictEqual([...posiciones].sort((a, b) => a - b), posiciones, 'el orden de los bloques cambió');
  });

  test(`${nombre}: la barra de afirmaciones del diseño, sin cantidades de unidades`, () => {
    const barra = tramo(html, '<div class="certs prueba"', '</div>\n  </div>');
    const items = [...barra.matchAll(/<span>([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.deepStrictEqual(items, esperado.prueba);
  });

  test(`${nombre}: sin las cinco tarjetas ni la fila de servicios especiales`, () => {
    const main = tramo(html, '<main>', '</main>');
    assert.doesNotMatch(main, /swipe-hint|class="cards/);
    // Las páginas de empresas se enlazan en el cuerpo sólo desde sus puertas.
    const fuera = main.replace(tramo(html, '<section class="puertas"', '</section>'), '');
    for (const pagina of ['golf-torneos', 'clubes-deportivos', 'cargas-refrigeradas', 'alquiler-autoelevadores',
      'deposito-galpon', 'producciones', 'logistica-minera', 'transporte-de-personal', 'refrigerated-freight', 'warehouse']) {
      assert.doesNotMatch(fuera, new RegExp(`href="/(?:en/)?${pagina}\\.html"`), `${pagina} enlazada fuera de las puertas`);
    }
  });

  test(`${nombre}: nada vedado en los bloques nuevos`, () => {
    const texto = visible(bloquesNuevos(html));
    // Ningún número salvo los publicados: CNRT, el año, la línea y 4x4. Las
    // 24 h ya no son un número publicado (decisión 2A del 05/11/2026).
    const numeros = (texto.match(/\d[\d.,/]*/g) || []).filter((n) => !['60284', '2010', '387', '526-9009', '4', '4x4'].includes(n));
    assert.deepStrictEqual(numeros.filter((n) => !/^(526|9009)$/.test(n)), [], 'números que no están en la lista de publicados');
    assert.doesNotMatch(texto, /\$|\bUSD\b|\bARS\b|precio|price|preço/i, 'precios');
    assert.doesNotMatch(texto, /gr[uú]a|remolque|auxilio|\btow|sin chofer|self-drive|rent a car|izaje/i, 'servicios retirados');
    assert.doesNotMatch(texto, /asegurador|insurer|seguradora/i, 'aseguradora');
    assert.doesNotMatch(texto, /\b(Rio Tinto|Arcadium|Livent|Allkem|Ganfeng|Eramet|Galan|Zijin|POSCO|Fortescue|Glencore|Minera Exar)\b/i, 'clientes');
    const telefonos = [...bloquesNuevos(html).matchAll(/(?:tel:|wa\.me\/)\+?(\d+)/g)].map((m) => m[1]);
    assert.ok(telefonos.every((t) => t === '5493875269009'), `otro teléfono: ${telefonos}`);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      assert.doesNotMatch(json, /"@type":\s*"(Event|Review|AggregateRating)"/, 'marcado de eventos o reseñas');
    }
  });
}

test('la línea de cargas se llama «Cargas», en la puerta y en el menú', () => {
  assert.match(puertasDe(paginas['pt/index.html'])[2], /<h2><a [^>]*>Cargas<\/a><\/h2>/);
  assert.match(tramo(paginas['index.html'], '<!-- GENERADO:MENU', '<!-- /GENERADO:MENU -->'), /<p class="menu-col-titulo">Cargas<\/p>/);
  assert.match(tramo(paginas['en/index.html'], '<!-- GENERADO:MENU', '<!-- /GENERADO:MENU -->'), /<p class="menu-col-titulo">Freight<\/p>/);
});

test('pt/index.html: las puertas de empresas van al hub en español y lo dicen', () => {
  const [, personal, cargas] = puertasDe(paginas['pt/index.html']);
  for (const puerta of [personal, cargas]) {
    assert.match(puerta, /<h2><a href="\/empresas-y-mineria\.html#[a-z]+" hreflang="es">/);
    assert.match(puerta, />Ver detalhes \(em espanhol\)<\/a>/);
    assert.doesNotMatch(puerta, /class="puerta-sub"/, 'el sitio en portugués no lista subpáginas de empresas');
  }
});

/* ---- la portada en español (01/01/2027) ---- */
const inicio = sinComentarios(paginas['index.html']);
const cuerpo = tramo(inicio, '<main>', '</main>');

test('index.html: un solo H1, los viajes primero y las empresas a la vista', () => {
  assert.deepStrictEqual([...inicio.matchAll(/<h1[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1]),
    ['Excursiones y traslados en Salta y el norte argentino']);
  const orden = ['class="entrada"', 'class="accesos"', 'id="circuitos"', 'id="aeropuerto"', 'id="san-pedro"', 'id="carnaval"',
    'id="personal"', 'id="cargas"', 'id="seguridad"', 'id="flota"', 'id="como-funciona"', 'id="nosotros"', 'id="contacto"'];
  const pos = orden.map((m) => cuerpo.indexOf(m));
  assert.ok(pos.every((p) => p > -1), `falta: ${orden.filter((m, i) => pos[i] < 0)}`);
  assert.deepStrictEqual([...pos].sort((x, y) => x - y), pos, 'el orden de los bloques cambió');
});

test('index.html: cada acceso rápido baja a un bloque que existe', () => {
  const accesos = [...tramo(cuerpo, '<nav class="accesos"', '</nav>').matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.strictEqual(accesos.length, 6);
  for (const id of accesos) assert.strictEqual(inicio.split(` id="${id}"`).length, 2, `#${id}`);
});

test('index.html: «Ver los N viajes» dice cuántos hay en turismo.html', async () => {
  const { VIAJES } = await import('../scripts/lista-datos.mjs');
  assert.ok(cuerpo.includes(`<a class="boton boton--todos" href="/turismo.html">Ver los ${Object.keys(VIAJES).length} viajes</a>`));
});

test('index.html: las dos puertas de empresas van a su sección y escriben por su servicio', () => {
  for (const [id, tipo] of [['personal', 'personal'], ['cargas', 'carga']]) {
    const puerta = tramo(cuerpo, `<article class="negocio" id="${id}"`, '</article>');
    assert.match(puerta, new RegExp(`<h3><a href="/empresas-y-mineria\\.html#${id}">`));
    assert.match(puerta, new RegExp(`data-prefill="${tipo}" href="https://wa\\.me/5493875269009\\?text=`));
  }
});

test('index.html: el Carnaval se consulta por WhatsApp, con su fecha y sin precio', () => {
  const t = tramo(cuerpo, 'id="carnaval"', '</article>');
  assert.match(t, /6 al 9 de febrero de 2027/);
  assert.match(decodeURIComponent(t.match(/wa\.me\/5493875269009\?text=([^"]+)"/)[1]), /Carnaval 2027\nPueblo: \nFecha: \nPersonas: $/);
  assert.doesNotMatch(t, /data-clave/, 'no está en el catálogo');
});

test('index.html: nada vedado, sin cantidades de vehículos y en «usted» o impersonal', () => {
  const texto = visible(cuerpo);
  assert.doesNotMatch(texto, /\$|\bUSD\b|\bARS\b|\bprecios?\b/i, 'precios');
  assert.doesNotMatch(texto, /gr[uú]a|remolque|auxilio(?!\s+y cadenas)|sin chofer|rent a car|izaje/i, 'servicios retirados');
  assert.doesNotMatch(texto, /asegurador/i, 'aseguradora');
  assert.doesNotMatch(texto, /\b(Rio Tinto|Arcadium|Livent|Allkem|Ganfeng|Eramet|Galan|Zijin|POSCO|Fortescue|Glencore|Minera Exar)\b/i, 'clientes');
  assert.doesNotMatch(texto, /\b\d+ (?:unidades|veh[ií]culos|combis|camionetas|camiones)\b/i, 'cantidad de vehículos');
  assert.doesNotMatch(texto, /\b(vos|tú|tus|cotizá|escribinos|llamanos|consultá|contanos|tenés|querés|podés|mirá|cotiza|escribe)\b/i, 'segunda persona');
  const telefonos = [...inicio.matchAll(/(?:tel:|wa\.me\/)\+?(\d+)/g)].map((m) => m[1]);
  assert.ok(telefonos.every((n) => n === '5493875269009'), `otro teléfono: ${telefonos}`);
  for (const [, json] of inicio.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    assert.doesNotMatch(json, /"@type":\s*"(Event|Review|AggregateRating)"/, 'marcado de eventos o reseñas');
  }
});

test('index.html: lo que promete en Google también se lee en la página', () => {
  const texto = visible(cuerpo);
  const descripcion = inicio.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.match(descripcion, /charter para grupos/);
  assert.match(texto, /charter para grupos/, 'el título y la descripción nombran «charter» y la página no');
  assert.ok(texto.indexOf('CNRT') < texto.indexOf('Empresas y minería'), 'CNRT y AMT van arriba, junto a «Ver los 25 viajes»');
});

test('index.html: las reseñas citadas son las del dato único, palabra por palabra, y llevan a Google', async () => {
  const { CITAS_PORTADA } = await import('../scripts/empresa.mjs');
  const bloque = tramo(cuerpo, 'id="clientes"', '</div>');
  assert.match(bloque, /<h3>Reseñas de nuestros clientes<\/h3>/);
  assert.deepStrictEqual([...bloque.matchAll(/<p>"([^"]+)"<\/p><footer>([^<]+) · Google<\/footer>/g)].map((m) => [m[1], m[2]]), CITAS_PORTADA.es.lista);
  assert.ok(bloque.includes(RESENAS), 'sin el enlace donde se comprueban');
});

// «Ver las unidades →» (ronda 8, 08/11/2026; nota N8 de la auditoría de
// fotos, textos de imagenes-2026-11-05/4-textos.md §2.4): debajo de la tabla
// de la flota en las tres portadas y en el hub de empresas ES/EN, a la página
// de la flota (sólo en español, por eso el aviso en EN y PT).
test('las portadas y el hub de empresas enlazan las fotos de la flota debajo de la tabla', () => {
  assert.match(tramo(cuerpo, 'id="flota"', '</details>'), /<\/dl>\s*<p><a href="\/galeria\.html">Ver los vehículos<\/a><\/p>/);
  const ENLACES = {
    'en/index.html': '<a class="ver-mas" href="/galeria.html" hreflang="es">Fleet photos (in Spanish) →</a>',
    'pt/index.html': '<a class="ver-mas" href="/galeria.html" hreflang="es">Fotos da frota (em espanhol) →</a>',
    'empresas-y-mineria.html': '<a class="ver-mas" href="/galeria.html">Ver las unidades →</a>',
    'en/business-and-mining.html': '<a class="ver-mas" href="/galeria.html" hreflang="es">Fleet photos (in Spanish) →</a>',
  };
  for (const [pagina, enlace] of Object.entries(ENLACES)) {
    const html = paginas[pagina];
    const i = html.indexOf(enlace);
    assert.ok(i > 0, `${pagina}: falta «${enlace}»`);
    assert.ok(html.lastIndexOf('</table>', i) > html.lastIndexOf('<table class="tabla-flota">', i), `${pagina}: el enlace no va después de la tabla de la flota`);
  }
  assert.ok(!paginas['pt/index.html'].includes('Galeria (em espanhol)'), 'pt: el enlace del pie sigue diciendo «Galeria»');
  assert.ok(paginas['pt/index.html'].includes('<a href="/galeria.html">Fotos da frota (em espanhol) →</a>'), 'pt: el pie perdió el enlace a la flota');
});
