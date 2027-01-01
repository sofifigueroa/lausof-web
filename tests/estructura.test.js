// Estructura: marcado que rompe en silencio si se pisa — el JSON-LD, el
// cache-busting de la hoja de estilos y las reglas de mobile que sostienen
// los arreglos de UX de agosto 2026.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { index, flota, css, paginas, paginasEn } = require('./util.js');

// Todo el JSON-LD del sitio es estático (el ItemList de flota lo escribe
// scripts/generar-flota.mjs a partir de scripts/unidades.mjs): acá se valida
// que cada bloque de las dos páginas sea JSON válido. El contenido del
// ItemList se revisa en detalle en flota.test.js.
test('el JSON-LD estático de las dos páginas es JSON válido', () => {
  for (const [nombre, contenido] of [['index.html', index], ['flota-en-venta.html', flota]]) {
    const bloques = [...contenido.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    assert.ok(bloques.length > 0, `no hay JSON-LD en ${nombre}`);
    for (const [, cuerpo] of bloques) {
      assert.doesNotThrow(() => JSON.parse(cuerpo), `JSON-LD roto en ${nombre}`);
    }
  }
});

// Las páginas en inglés llevan su propio @graph (WebPage + la referencia a
// #empresa): que sea JSON válido se revisa acá, y qué dice, en ingles.test.js.
// La 404 no lleva datos estructurados —no se indexa—, igual que la española.
test('el JSON-LD de las páginas en inglés es JSON válido', () => {
  for (const [nombre, contenido] of Object.entries(paginasEn)) {
    const bloques = [...contenido.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    if (nombre.endsWith('404.html')) {
      assert.strictEqual(bloques.length, 0, `${nombre} no debería llevar JSON-LD: no se indexa`);
      continue;
    }
    assert.ok(bloques.length > 0, `no hay JSON-LD en ${nombre}`);
    for (const [, cuerpo] of bloques) {
      assert.doesNotThrow(() => JSON.parse(cuerpo), `JSON-LD roto en ${nombre}`);
    }
  }
});

// Desde el 08/11/2026 el ?v= es el hash del archivo (scripts/versiones.mjs):
// si la hoja cambia y la portada sigue con el valor viejo, este test lo ve.
test('la portada pide styles.css con el hash de la hoja de hoy', async () => {
  const { version } = await import('../scripts/versiones.mjs');
  const m = index.match(/href="\/css\/styles\.css\?v=([0-9a-f]+)"/);
  assert.ok(m, 'index.html no versiona styles.css con ?v=');
  assert.strictEqual(m[1], version('css/styles.css'), `?v=${m[1]} — quedó una versión vieja de la hoja`);
});

// Con /css/* cacheado como inmutable, si las dos páginas no piden la MISMA
// versión de styles.css, una de ellas puede quedarse un año con la hoja vieja.
test('las dos páginas piden la misma versión de styles.css', () => {
  const enIndex = index.match(/href="\/css\/styles\.css\?v=([0-9a-f]+)"/);
  const enFlota = flota.match(/href="\/css\/styles\.css\?v=([0-9a-f]+)"/);
  assert.ok(enFlota, 'flota-en-venta.html no versiona styles.css con ?v=');
  assert.strictEqual(enFlota[1], enIndex[1],
    `versiones desincronizadas: index ?v=${enIndex[1]}, flota ?v=${enFlota[1]}`);
});

// El favicon dejó de ser el PNG de 157 KB de la insignia: hay uno de 96px
// (Google pide múltiplos de 48 para el favicon de los resultados móviles) y
// un apple-touch-icon de 180px sobre fondo blanco.
test('las dos páginas enlazan el favicon liviano y el apple-touch-icon', () => {
  for (const [nombre, contenido] of [['index.html', index], ['flota-en-venta.html', flota]]) {
    assert.ok(contenido.includes('<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">'),
      `falta el favicon de 96px en ${nombre}`);
    assert.ok(contenido.includes('<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">'),
      `falta el apple-touch-icon en ${nombre}`);
  }
});

test('_headers cachea assets y css como inmutables', () => {
  const { headers } = require('./util.js');
  for (const ruta of ['/assets/*', '/css/*']) {
    const bloque = new RegExp(`^${ruta.replace('*', '\\*')}\\n\\s+Cache-Control: public, max-age=31536000, immutable`, 'm');
    assert.match(headers, bloque, `falta la regla inmutable de ${ruta} en _headers`);
  }
});

test('la CSS trae las reglas de mobile de la revisión de agosto', () => {
  // "Por qué elegirnos" a una columna en pantalla angosta
  assert.ok(css.includes('.why-grid{grid-template-columns:1fr}'),
    'falta el colapso a una columna de .why-grid');
  // el enlace de WhatsApp de cada tarjeta con zona de toque
  assert.match(css, /\.card a\.walink\{display:block;padding:12px 0/,
    'falta la zona de toque del walink');
  // habilitaciones en dos columnas compactas
  assert.match(css, /\.certs-row\{\s*display:grid;grid-template-columns:1fr 1fr/,
    'falta la grilla de dos columnas de .certs-row');
  // la barra de acción visible desde que carga, sin esperar el scroll
  assert.ok(!css.includes('past-hero .wa-bar'),
    'la barra de acción sigue atada a past-hero');
  assert.ok(css.includes('.wa-bar{display:flex}'),
    'falta mostrar la barra de acción en mobile');
});

// Hasta el 05/11/2026 la portada mostraba en el teléfono un carrusel de
// tarjetas con un aviso de deslizar antes de la primera. Desde la estructura
// aprobada (opción A) son tres puertas apiladas que entran en la primera
// pantalla, y toda la puerta es un enlace a su hub: sin carrusel no hay nada
// que deslizar, y el aviso no puede volver solo.
// Desde el 01/01/2027 valen para las portadas EN y PT; la española tiene diseño propio.
test('en el teléfono las puertas de las portadas EN y PT se apilan y toda la puerta es un enlace', () => {
  const mobile = css.slice(css.indexOf('@media(max-width:720px){\n  .hero-grid'));
  const bloque = mobile.slice(0, mobile.indexOf('\n}\n'));
  assert.match(bloque, /\.puertas-grid\{grid-template-columns:1fr;/, 'las puertas no se apilan en una columna');
  assert.match(bloque, /\.puerta h2 a::after\{content:"";position:absolute;inset:0\}/,
    'la puerta entera dejó de ser un enlace en el teléfono');
  for (const p of ['en/index.html', 'pt/index.html']) assert.ok(paginas[p].includes('<section class="puertas"'), `${p}: no están las puertas`);
  for (const p of ['index.html', 'en/index.html', 'pt/index.html']) assert.ok(!paginas[p].includes('class="swipe-hint"'), `${p}: volvió el aviso de deslizar sin carrusel`);
});

test('todo botón verde de WhatsApp lleva el logo inline', () => {
  const botones = [...index.matchAll(/<a class="[^"]*\bbtn-wa\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.ok(botones.length >= 3, `se esperaban al menos 3 botones btn-wa, hay ${botones.length}`);
  for (const [entero, cuerpo] of botones) {
    assert.ok(cuerpo.includes('<svg'), `botón sin logo: ${entero.slice(0, 80)}...`);
  }
});

// GA4: todas las páginas llevan la etiqueta de medición con el ID correcto,
// las de /en/ incluidas (la ruta /en/… es lo que separa los dos idiomas en los
// informes). Se lee de `paginas`, no del directorio actual: leyendo del cwd el
// test se saltea las páginas inglesas y depende de desde dónde se corra.
test('todas las páginas cargan Google Analytics con el ID de la propiedad', () => {
  for (const [nombre, contenido] of Object.entries(paginas)) {
    assert.match(contenido, /googletagmanager\.com\/gtag\/js\?id=G-GHHRS5LDE7/, `${nombre} sin la etiqueta de GA4`);
    assert.match(contenido, /gtag\('config','G-GHHRS5LDE7'\)/, `${nombre} sin la config de GA4`);
  }
});

// La foto de #nosotros vive en la columna derecha de .nosotros-grid: si se
// cae el <img> o se renombra el archivo, la sección vuelve a quedar con la
// mitad de ancho vacía en desktop y nadie se entera hasta verla.
test('#nosotros conserva su foto de flota y la columna que la sostiene', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const seccion = index.match(/<section class="quienes" id="nosotros"[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(seccion, 'no está la sección #nosotros');
  assert.match(seccion[1], /class="ancho quienes__grilla"/, '#nosotros perdió la grilla de texto + foto');
  const img = seccion[1].match(/<img src="\/(assets\/[^"]+)"[^>]*alt="([^"]+)"/);
  assert.ok(img, '#nosotros se quedó sin foto');
  assert.ok(fs.existsSync(path.join(__dirname, '..', img[1])),
    `#nosotros apunta a ${img[1]}, que no existe en assets/`);
  const portada = fs.readFileSync(path.join(__dirname, '..', 'css', 'portada.css'), 'utf8');
  assert.match(portada, /\.quienes__grilla\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/, 'falta la grilla de dos columnas');
  assert.match(portada, /\.quienes__grilla\{grid-template-columns:1fr[;}]/, 'falta el colapso a una columna en el teléfono');
});
