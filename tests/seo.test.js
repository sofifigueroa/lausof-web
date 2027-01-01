// SEO de la migración: el dominio primario es https://www.lausof.com y las
// URLs del sitio Wix viejo redirigen con 301. Si algo de esto se pisa,
// Google vuelve a ver señales contradictorias justo después del corte.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { index, flota, sitemap, robots, redirects, paginas } = require('./util.js');

test('las canónicas de las dos páginas apuntan al dominio con www', () => {
  assert.ok(index.includes('<link rel="canonical" href="https://www.lausof.com/">'),
    'la canónica de la portada no es https://www.lausof.com/');
  assert.ok(flota.includes('<link rel="canonical" href="https://www.lausof.com/flota-en-venta.html">'),
    'la canónica de flota-en-venta no lleva www');
});

test('ninguna referencia absoluta quedó en el dominio sin www', () => {
  for (const [nombre, html] of [['index.html', index], ['flota-en-venta.html', flota],
    ['sitemap.xml', sitemap], ['robots.txt', robots]]) {
    assert.ok(!/https:\/\/lausof\.com\//.test(html),
      `${nombre} todavía referencia https://lausof.com/ (sin www)`);
  }
});

test('el Open Graph y el JSON-LD de la portada usan el dominio con www', () => {
  assert.ok(index.includes('<meta property="og:url" content="https://www.lausof.com/">'),
    'og:url de la portada sin www');
  assert.ok(index.includes('"@id": "https://www.lausof.com/#empresa"'),
    '@id del JSON-LD sin www');
  assert.ok(index.includes('"url": "https://www.lausof.com/"'),
    'url del JSON-LD sin www');
});

test('el sitemap lista las dos páginas con www', () => {
  assert.ok(sitemap.includes('<loc>https://www.lausof.com/</loc>'),
    'falta la portada con www en el sitemap');
  assert.ok(sitemap.includes('<loc>https://www.lausof.com/flota-en-venta.html</loc>'),
    'falta flota-en-venta con www en el sitemap');
});

test('robots.txt permite rastrear todo y apunta al sitemap con www', () => {
  assert.match(robots, /User-agent: \*\s*\nAllow: \//,
    'robots.txt no permite el rastreo general');
  assert.ok(robots.includes('Sitemap: https://www.lausof.com/sitemap.xml'),
    'el sitemap de robots.txt no lleva www');
});

test('cada URL indexada del sitio Wix viejo tiene su 301', () => {
  const viejas = ['/nuestra-empresa', '/galeria-imagenes', '/contactenos',
    '/conozca-salta', '/golf-torneos', '/principal-old'];
  for (const ruta of viejas) {
    // El ! opcional: /golf-torneos lo necesita porque su página homónima
    // existe y sin ! Netlify no aplica la regla.
    const regla = new RegExp(`^${ruta}\\s+\\S+\\s+301!?$`, 'm');
    assert.match(redirects, regla, `falta el 301 de ${ruta}`);
  }
});

// El título de la portada va servicio-primero (patrón del sitio viejo y de
// todo competidor que rankea). Desde el 03/11/2026 (decisión de Lautaro) el
// servicio es el transporte de pasajeros: turismo, personal para minería y
// empresas, aeropuerto y charter. La grúa se vendió el 04/11/2026 y el
// remolque salió del sitio (tests/servicios-retirados.test.js).
// 31/12/2026: abre con «Excursiones y traslados», que ya dice turismo; conserva
// los otros cuatro servicios.
test('el título de la portada es servicio-primero, abre con excursiones y traslados y no con la grúa', () => {
  const titulo = index.match(/<title>([^<]+)<\/title>/)[1];
  assert.match(titulo, /^Excursiones y traslados en Salta/, `el título no abre con el servicio: ${titulo}`);
  assert.doesNotMatch(titulo, /^(Gr[uú]a|Remolque|Auxilio)/i, `el título volvió a abrir con la grúa: ${titulo}`);
  for (const palabra of ['minería', 'empresas', 'aeropuerto', 'charter', 'Salta', 'Lausof']) {
    assert.ok(titulo.includes(palabra), `el título perdió "${palabra}": ${titulo}`);
  }
  assert.ok(!titulo.startsWith('Lausof'),
    `el título volvió a ser marca-primero: ${titulo}`);
  const ogTitle = index.match(/<meta property="og:title" content="([^"]+)">/)[1];
  assert.strictEqual(ogTitle, titulo, 'og:title distinto del <title>');
});

test('la portada en inglés abre con pasajeros y no con la grúa', () => {
  const en = paginas['en/index.html'];
  const titulo = en.match(/<title>([^<]+)<\/title>/)[1];
  const desc = en.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.match(titulo, /^Passenger Transport in Salta/, titulo);
  assert.doesNotMatch(`${titulo} ${desc}`, /tow|roadside/i, 'la portada en inglés todavía vende la grúa en el título o la descripción');
  for (const palabra of ['Tours', 'Mining', 'Airport', 'Charter']) assert.ok(titulo.includes(palabra), `falta "${palabra}": ${titulo}`);
});

// La ficha LocalBusiness de la portada lleva las coordenadas del pin real de
// la ficha de Google, el enlace al mapa y el 526-9009 como contacto adicional
// (es el teléfono que muestra la ficha): sitio y ficha tienen que contar lo
// mismo. La página de flota referencia la misma entidad por su @id.
test('el JSON-LD de la portada lleva geo, hasMap y el teléfono de la ficha', () => {
  const bloque = index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const datos = JSON.parse(bloque[1]);
  assert.strictEqual(datos.geo && datos.geo.latitude, -24.771929, 'falta la latitud del pin');
  assert.strictEqual(datos.geo && datos.geo.longitude, -65.4272135, 'falta la longitud del pin');
  assert.match(datos.hasMap || '', /^https:\/\/www\.google\.com\/maps\/place\//,
    'falta el hasMap con el enlace a la ficha');
  // 27/08: el 526-9009 es EL teléfono de llamadas del sitio, así que la ficha
  // se describe con una sola línea y no hace falta contactPoint aparte.
  assert.strictEqual(datos.telephone, '+54-9-387-526-9009',
    'el teléfono del JSON-LD tiene que ser el 526-9009 (la línea real)');
});

// La ficha de la portada es la única definición completa de la entidad, así
// que tiene que contar lo mismo que las fichas de Google, Apple Maps y Bing:
// antigüedad, CUIT, logo, fotos y las redes reales. Si acá
// falta algo, las páginas que referencian el @id #empresa tampoco lo heredan.
const empresa = () => JSON.parse(
  index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

// Decisión 2A del 05/11/2026: el horario 00:00–23:59 venía de la guardia de
// auxilio, que ya no existe. Sale hasta que se pueda leer el horario del
// perfil de Google; cuando se lea, lo carga el carril de fichas (ítem 16) y
// este test pasa a exigir ese horario. Ninguna ficha JSON-LD del sitio
// promete atención las 24 horas.
test('ninguna ficha JSON-LD declara horario de atención ni atención las 24 hs', () => {
  assert.strictEqual(empresa().openingHoursSpecification, undefined,
    'volvió openingHoursSpecification: el horario lo fija el perfil de Google (decisión 2A)');
  for (const [nombre, html] of Object.entries(paginas)) {
    for (const [, bloque] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      assert.doesNotMatch(bloque, /openingHours/, `${nombre}: el JSON-LD declara un horario`);
      assert.doesNotMatch(bloque, /atenci[oó]n las 24|atendemos las 24|available 24 hours|around the clock|24\/7/i,
        `${nombre}: el JSON-LD promete atención las 24 horas`);
    }
  }
});

test('la ficha lleva antigüedad, CUIT y la descripción de la empresa', () => {
  const datos = empresa();
  assert.strictEqual(datos.foundingDate, '2010',
    'falta foundingDate 2010 (Contrato Social de 2010)');
  assert.strictEqual(datos.taxID, '30-71146774-9', 'el CUIT del JSON-LD no es el de Lausof');
  for (const palabra of ['Salta', 'Junín 1334', 'cargas generales']) {
    assert.ok(datos.description.includes(palabra),
      `la descripción perdió "${palabra}": ${datos.description}`);
  }
});

// El logo y las fotos van con URL absoluta (los buscadores las leen fuera del
// contexto de la página) y tienen que existir en assets/: si se renombra un
// archivo, la ficha queda apuntando al vacío y Google descarta la imagen.
test('el logo y las fotos de la ficha son absolutos y existen en assets', () => {
  const datos = empresa();
  const fotos = [].concat(datos.logo, datos.image);
  // Desde el 14/11/2026 una sola foto: la segunda (hero-flota-paisaje.jpg)
  // mostraba una patente legible y la grúa vendida, y salió del sitio.
  assert.ok(datos.logo && [].concat(datos.image).length >= 1, 'la ficha no tiene logo y al menos una foto');
  for (const url of fotos) {
    assert.match(url, /^https:\/\/www\.lausof\.com\/assets\/\S+$/,
      `la imagen de la ficha no es absoluta al dominio canónico: ${url}`);
    const archivo = url.replace('https://www.lausof.com/', '');
    assert.ok(fs.existsSync(path.join(__dirname, '..', archivo)),
      `la ficha apunta a ${archivo} y ese archivo no está en el sitio`);
  }
});

test('el sameAs de la ficha lista los perfiles reales de la empresa', () => {
  const redes = empresa().sameAs;
  for (const perfil of ['https://www.instagram.com/lausofsrl',
    'https://www.facebook.com/lausoftransportes',
    'https://maps.apple.com/place?place-id=IFDAF471150EB87B7']) {
    assert.ok(redes.includes(perfil), `falta ${perfil} en el sameAs`);
  }
});

test('la página de flota referencia la entidad #empresa de la portada', () => {
  const bloque = flota.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(bloque, 'no hay JSON-LD estático en flota-en-venta.html');
  const datos = JSON.parse(bloque[1]);
  assert.strictEqual(datos['@id'], 'https://www.lausof.com/#empresa',
    'el nodo de flota no apunta al @id #empresa');
});

// La og:image de cada página es un recorte propio de 1200×630 y va SIEMPRE en
// JPEG (los scrapers de WhatsApp/Facebook manejan mal el WebP), con las
// dimensiones declaradas para que la primera vez que se comparte el enlace la
// preview salga con imagen.
test('las og:image son JPEG dedicadas con dimensiones declaradas', () => {
  for (const [nombre, contenido] of [['index.html', index], ['flota-en-venta.html', flota]]) {
    const imagen = contenido.match(/<meta property="og:image" content="([^"]+)">/);
    assert.ok(imagen, `no hay og:image en ${nombre}`);
    assert.match(imagen[1], /^https:\/\/www\.lausof\.com\/assets\/og-[a-z-]+(?:-v\d+)?\.jpg$/,
      `la og:image de ${nombre} no es un recorte JPEG dedicado: ${imagen[1]}`);
    assert.ok(contenido.includes('<meta property="og:image:width" content="1200">'),
      `falta og:image:width en ${nombre}`);
    assert.ok(contenido.includes('<meta property="og:image:height" content="630">'),
      `falta og:image:height en ${nombre}`);
  }
});

// Además del mapa del sitio viejo, las variantes duplicadas de las URLs
// reales tienen su 301: /index.html a / y el subdominio *.netlify.app al
// dominio canónico. Si estas reglas se caen, Google vuelve a ver dos copias.
test('las variantes duplicadas redirigen al canónico', () => {
  assert.match(redirects, /^\/index\.html\s+\/\s+301!$/m,
    'falta el 301 de /index.html a /');
  assert.match(redirects, /^https:\/\/lausof\.netlify\.app\/\*\s+https:\/\/www\.lausof\.com\/:splat\s+301!$/m,
    'falta el 301 del host lausof.netlify.app al dominio canónico');
  assert.match(redirects, /^\/principal-old\s+\/\s+301$/m,
    'se perdió el 301 de /principal-old del mapa del sitio viejo');
});

// La foto del hero (la LCP) ya no viene de la CSS: es un <img> del HTML con
// fetchpriority="high", y el navegador la descubre al leer el HTML sin
// precarga. Las guardias de esa regla viven en tests/imagenes.test.js.

// Los tokens de verificación de los buscadores no son decoración: Bing y
// Google los revalidan cada tanto y, si desaparecen, se pierde el acceso a las
// herramientas para webmasters (y con él los datos de rastreo). El de Bing es
// un meta en la portada; el de Google, un archivo suelto en la raíz.
test('los tokens de verificación de Bing y Google siguen en el sitio', () => {
  assert.ok(index.includes('<meta name="msvalidate.01" content="3A66C4DA67522FB30ABB2560CC0FDEC2" />'),
    'se borró el meta msvalidate.01 de Bing Webmaster Tools de la portada');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'google40eac84837fa77f1.html')),
    'se borró el archivo de verificación de Google Search Console');
});

test('las redirecciones no tienen un comodín que tape páginas reales', () => {
  const reglas = redirects.split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  for (const regla of reglas) {
    const origen = regla.split(/\s+/)[0];
    assert.notStrictEqual(origen, '/*', 'hay un comodín /* que pisa todo el sitio');
    assert.ok(origen !== '/' && origen !== '/flota-en-venta.html',
      `hay una regla que pisa una página real: ${regla}`);
  }
});

// NET-PUB (segunda capa): desde el 06/11/2026 producción sube sólo la
// exportación permitida (scripts/publicacion.mjs, tests/publicacion.test.js),
// que es lo que protege en cualquier grafía. Antes, con `--dir .`, sin reglas
// /README.md y /package.json respondían 200 (curl 10/10/2026). Cada archivo
// o carpeta de la raíz que no es parte del sitio tiene que tener su regla
// forzada (con !, porque el archivo existe) que devuelve la 404 propia con
// estado 404. Si alguien suma un archivo interno a la raíz, este test lo
// frena hasta que tenga su regla.
const reglasActivas = () => redirects.split('\n').map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));

// La clave de IndexNow (scripts/indexnow.mjs) vive en un .txt de la raíz que
// los buscadores leen para validar cada aviso: ES parte del sitio público y
// tiene que servirse con 200, no esconderse como los internos.
const claveIndexNow = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'indexnow.mjs'), 'utf8')
  .match(/export const CLAVE = '([0-9a-f]+)'/)[1];

const esDelSitio = (nombre, esDir) => {
  if (nombre.startsWith('.')) return true; // el CLI no los sube
  if (esDir) return ['assets', 'css', 'js', 'en', 'pt'].includes(nombre);
  return nombre.endsWith('.html') ||
    ['sitemap.xml', 'robots.txt', '_redirects', '_headers', `${claveIndexNow}.txt`].includes(nombre);
};

test('los archivos internos de la raíz no se sirven: 404 forzada', () => {
  const reglas = reglasActivas();
  const raiz = path.join(__dirname, '..');
  // Lo que se publica es el árbol comiteado (el deploy se hace siempre desde
  // un árbol limpio), así que se mira lo que git rastrea: lo que un runner
  // deja suelto en la raíz (node_modules, e2e/) no es parte del deploy.
  const { execFileSync } = require('node:child_process');
  const rastreados = execFileSync('git', ['ls-files'], { cwd: raiz, encoding: 'utf8' })
    .split('\n').filter(Boolean);
  const primeros = new Map();
  for (const ruta of rastreados) {
    const [primero, ...resto] = ruta.split('/');
    primeros.set(primero, primeros.get(primero) || resto.length > 0);
  }
  assert.ok(primeros.has('index.html'), 'git ls-files no listó el sitio');
  const internos = [...primeros]
    .filter(([nombre, esDir]) => !esDelSitio(nombre, esDir))
    .map(([nombre, esDir]) => (esDir ? `/${nombre}/*` : `/${nombre}`));
  // Los que el análisis del 10/10 pidió por nombre, existan o no hoy.
  for (const fijo of ['/README.md', '/package.json', '/package-lock.json', '/tests/*', '/scripts/*']) {
    if (!internos.includes(fijo)) internos.push(fijo);
  }
  for (const origen of internos) {
    const i = reglas.findIndex(([o]) => o === origen);
    assert.ok(i > -1, `${origen} se publica y no tiene regla que lo esconda`);
    assert.deepStrictEqual(reglas[i].slice(1), ['/404.html', '404!'],
      `${origen} tiene que ir a /404.html con 404! (sin ! Netlify sirve el archivo igual)`);
  }
  assert.ok(fs.existsSync(path.join(raiz, '404.html')), 'falta la 404.html a la que apuntan');
});

// /en/contact y /en/about daban 404 (curl 10/10/2026). Van a la sección de la
// portada inglesa, igual que /contact → /en/#contact. Tienen que ir ANTES del
// comodín /en/* (Netlify aplica la primera regla que matchea), y el ancla
// tiene que existir en en/index.html.
test('/en/contact y /en/about redirigen con 301 a su sección en inglés', () => {
  const { paginasEn } = require('./util.js');
  const reglas = reglasActivas();
  const comodin = reglas.findIndex(([o]) => o === '/en/*');
  assert.ok(comodin > -1, 'falta el comodín /en/* de la 404 inglesa');
  for (const [origen, destino] of [['/en/contact', '/en/#contact'], ['/en/about', '/en/#about']]) {
    const i = reglas.findIndex(([o]) => o === origen);
    assert.ok(i > -1, `falta la regla de ${origen}`);
    assert.deepStrictEqual(reglas[i].slice(1), [destino, '301'], `${origen} no va a ${destino} con 301`);
    assert.ok(i < comodin, `${origen} queda detrás del comodín /en/* y nunca se aplica`);
    const ancla = destino.split('#')[1];
    assert.match(paginasEn['en/index.html'], new RegExp(`\\bid="${ancla}"`),
      `en/index.html no tiene la sección #${ancla}`);
  }
});

// Cargas refrigeradas a las minas: servicio principal junto con turismo y
// personal (Lautaro, 03/11/2026). Desde el 05/11/2026 (estructura aprobada,
// decisión c) las cargas salen del H1 y del hero y son la tercera puerta de la
// primera pantalla, «Cargas», cuya línea nombra las refrigeradas; la
// descripción de la página las sigue nombrando. Sin grúa en ningún idioma.
test('portada: las cargas refrigeradas tienen su puerta, sin grúa', () => {
  // En español son dos puertas de empresas, personal y cargas (01/01/2027).
  const cargas = index.match(/<article class="negocio" id="cargas">[\s\S]*?<\/article>/)[0];
  assert.match(cargas, /<h3><a href="\/empresas-y-mineria\.html#cargas">Cargas<\/a><\/h3>\s*<p>Refrigeradas/);
  assert.doesNotMatch(index.replace(/<!--[\s\S]*?-->|<[^>]+>/g, ' '), /\bgr[uú]a\b/i);
  for (const [portada, titulo, destino] of [
    ['en/index.html', 'Freight', '/en/business-and-mining.html#freight'],
    ['pt/index.html', 'Cargas', '/empresas-y-mineria.html#cargas'],
  ]) {
    const html = paginas[portada].replace(/<!--[\s\S]*?-->/g, '');
    const puertas = [...html.match(/<section class="puertas"[\s\S]*?<\/section>/)[0]
      .matchAll(/<article class="puerta">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
    assert.strictEqual(puertas.length, 3, `${portada}: se esperaban 3 puertas`);
    assert.ok(puertas[2].includes(`href="${destino}"`), `${portada}: la tercera puerta no va a ${destino}`);
    assert.match(puertas[2], new RegExp(`<h2><a [^>]*>${titulo}</a></h2>`), `${portada}: la tercera puerta no se llama ${titulo}`);
    assert.match(puertas[2], /refrigera(d|t)/i, `${portada}: la tercera puerta no nombra las refrigeradas`);
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\bgr[uú]a\b|tow truck|guincho/i, `${portada}: volvió la grúa`);
  }
  assert.match(index.match(/<meta name="description" content="([^"]+)">/)[1], /cargas refrigeradas/);
  assert.match(paginas['en/index.html'].match(/<meta name="description" content="([^"]+)">/)[1], /refrigerated freight/);
  assert.match(paginas['pt/index.html'].match(/<meta name="description" content="([^"]+)">/)[1], /cargas refrigeradas/);
});

// La portada en portugués sigue la misma decisión (03/11/2026): abre con
// pasajeros y la grúa no aparece en el título, la descripción ni el hero.
// Desde el 05/11/2026 (estructura aprobada) el hero lleva «Ligar para 387
// 526-9009» como segundo botón (4-textos.md §1.1: la línea de la empresa, no
// un socorro) y las puertas de empresas van al hub en español con hreflang.
// Ninguna puerta ofrece socorro.
test('la portada en portugués abre con pasajeros y ninguna tarjeta ofrece socorro', () => {
  const pt = paginas['pt/index.html'].replace(/<!--[\s\S]*?-->/g, '');
  const titulo = pt.match(/<title>([^<]+)<\/title>/)[1];
  const desc = pt.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.match(titulo, /^Transporte de passageiros em Salta/, titulo);
  for (const palabra of ['Passeios', 'mineração', 'aeroporto', 'charter']) assert.ok(titulo.includes(palabra), `falta "${palabra}": ${titulo}`);
  assert.strictEqual(pt.match(/<meta property="og:title" content="([^"]+)">/)[1], titulo, 'og:title distinto del <title>');
  const hero = pt.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(`${titulo} ${desc} ${hero}`, /guincho|reboque|socorro/i, 'la portada en portugués todavía vende la grúa arriba');
  const llamadas = [...hero.matchAll(/href="tel:([^"]+)"/g)].map((m) => m[1]);
  assert.ok(llamadas.every((t) => t === '+5493875269009'), `el hero llama a otra línea: ${llamadas}`);
  const puertas = pt.match(/<section class="puertas"[\s\S]*?<\/section>/)[0].split('<article').slice(1);
  assert.strictEqual(puertas.length, 3);
  for (const t of puertas) {
    assert.ok(!t.includes('tel:'), 'una puerta lleva una llamada de socorro');
    assert.doesNotMatch(t.replace(/<[^>]+>/g, ' '), /guincho|reboque|socorro/i, 'volvió una puerta de socorro');
  }
  for (const t of puertas.slice(1)) assert.match(t, /href="\/empresas-y-mineria\.html#[a-z]+" hreflang="es"/);
});
