// Las páginas de un viaje (scripts/viajes.mjs, scripts/viajes/, js/viaje.js):
// lo que se lee en el HTML y las reglas puras. Lo que pasa al elegir está en
// tests/viajes-dom.test.js.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { paginas, sinComentarios } = require('./util.js');
const v = require('../js/viaje.js');
const tienda = require('../js/tienda.js');

const guion = import('../scripts/viajes.mjs');
const visible = (html) => sinComentarios(html).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const mainDe = (html) => sinComentarios(html).match(/<main>([\s\S]*)<\/main>/)[1];

// Lo que cada página decía antes del diseño del 31/12/2026 y no puede perder:
// las anclas (hay enlaces y anuncios que las usan) y sus datos. Salieron a
// propósito los de colectivos, excursiones de otros y el sitio del tren
// (la regla está en tests/registro.test.js).
const ANTES = {
  'traslado-salta-cafayate.html': {
    anclas: ['datos-del-viaje', 'como-llegar', 'ruta', 'formas', 'bodegas', 'unidad', 'preguntas', 'relacionados'],
    datos: ['190 km', '2 h 30', '36 km', '70 km', '83 km', '80 km', '1.600 metros', 'entre tres y cuatro horas', 'Garganta del Diablo', 'Anfiteatro', 'Los Castillos', 'médanos',
      'Museo de la Vid y el Vino', 'tolerancia cero', 'Martín Miguel de Güemes', 'San Carlos', 'Angastaco', 'Cuesta del Obispo', 'El 9 y 10 de octubre de 2026'],
    enlaces: ['/traslado-salta-cachi.html', '/traslado-salta-san-antonio-de-los-cobres.html', '/traslados-casamientos.html', '/traslado-salta-purmamarca-tilcara-humahuaca.html',
      '/salinas-grandes-desde-salta.html', '/traslado-serenata-a-cafayate.html', '/turismo.html'],
  },
  'salinas-grandes-desde-salta.html': {
    anclas: ['datos-del-viaje', 'como-llegar', 'ruta', 'altura', 'viaje', 'unidad', 'reservar', 'preguntas'],
    datos: ['255 km', '4 h 10', '258 km', '4 h 20', '188 km', '66 km', '1 h 25', '510 km', 'más de ocho horas', '4.170 m', '3.450 m', '212 km²', '2.440 m', 'primeras 48 horas', '3.775 m',
      'RN 52', 'De diciembre a marzo', 'valijas grandes', 'Google Maps', 'una noche en Purmamarca'],
    enlaces: ['/traslado-salta-purmamarca-tilcara-humahuaca.html', '/traslado-salta-san-antonio-de-los-cobres.html', '/traslado-salta-san-pedro-de-atacama.html', '/traslado-carnaval-quebrada-de-humahuaca.html',
      '/alquiler-4x4.html', '/turismo.html'],
  },
  'traslado-salta-purmamarca-tilcara-humahuaca.html': {
    anclas: ['datos-del-viaje', 'como-llegar', 'ruta', 'viaje', 'altura', 'unidad', 'reservar', 'preguntas'],
    datos: ['155 km', 'UNESCO', '188 km', '2 h 50', '191 km', '2 h 55', '70 km', '26 km', '250 km', '3 h 45', '253 km', '3 h 55', '23 km', '45 min', '158 km', '3 h 15', '500 km', 'más de siete horas',
      '2.324 m', '2.465 m', '3.012 m', '4.350 m', '2.440 m', '2.750 m', '66 km', 'La Caldera', 'Huacalera', 'Trópico de Capricornio', 'Pucará', 'Paseo de los Colorados', 'Enero Tilcareño', 'de abril a noviembre', 'valijas grandes'],
    enlaces: ['/salinas-grandes-desde-salta.html', '/traslado-salta-jujuy.html', '/traslado-salta-cafayate.html', '/traslado-salta-uyuni.html', '/traslado-carnaval-quebrada-de-humahuaca.html', '/charter-recitales.html', '/turismo.html'],
  },
  'traslado-salta-cachi.html': {
    anclas: ['datos-del-viaje', 'como-llegar', 'cuesta', 'ruta40', 'formas', 'unidad', 'preguntas', 'relacionados'],
    datos: ['157 km', '2 h 30', '36 km', '67 km', '44 km', '10 km', '15 km', '18 km', '3.348', '3.000 metros', '64.000 hectáreas', '4 km', '160 km', '190 km', '500 km', 'entre tres horas y media y cuatro horas',
      'Quebrada de Escoipe', 'Piedra del Molino', 'Recta del Tin Tin', 'Seclantás', 'Molinos', 'Angastaco', 'San Carlos', 'Quebrada de las Flechas', 'río Vallecito', 'Valle Encantado', 'agosto de 2026', 'factura A'],
    enlaces: ['/traslado-salta-cafayate.html', '/traslado-salta-san-antonio-de-los-cobres.html', '/traslado-salta-purmamarca-tilcara-humahuaca.html', '/salinas-grandes-desde-salta.html', '/alquiler-4x4.html', '/turismo.html'],
  },
  'traslado-salta-san-antonio-de-los-cobres.html': {
    anclas: ['datos-del-viaje', 'como-llegar', 'ruta', 'viaducto', 'altura', 'tren', 'preguntas', 'relacionados'],
    datos: ['164 km', '29 km', '102 km', '16 a 18 km', '4.080 m', '4.200 m', '3.775', '2.900 metros', '224 metros', '63 de alto', 'Ruta Nacional 51', 'La Poma', 'teléfono satelital', 'más de una década',
      'no opera el tren ni vende sus boletos', 'puede cancelarse por el clima'],
    enlaces: ['/traslado-tren-a-las-nubes.html', '/logistica-minera.html', '/traslado-salta-cachi.html', '/salinas-grandes-desde-salta.html', '/traslado-salta-cafayate.html', '/traslado-salta-purmamarca-tilcara-humahuaca.html',
      '/turismo.html'],
  },
  'traslado-salta-san-pedro-de-atacama.html': {
    fecha: 'Actualizado el 10/10/2026',
    anclas: ['datos-del-viaje', 'como-llegar', 'camino', 'frontera', 'documentos', 'paradas', 'reservar', 'preguntas'],
    datos: ['590 km', '8 horas', '188 km', '250 km', '160 km', '4.200 m', '4.170 m', '3.450 m', '3.896 m', '1.700 m', '2.500 m', '9:00 a 19:15', '8:00 a 20:00', '72 horas', 'una semana de anticipación', 'seguro con extensión a Chile',
      'hasta 90 días', 'Tarjeta Única Migratoria', 'DNI vigente', 'autorización de viaje para menores', 'viento blanco', 'invierno altiplánico', 'horario de verano', 'El Tribuno de Jujuy'],
    enlaces: ['/viajes-internacionales.html', '/traslado-salta-uyuni.html', '/traslado-san-pedro-de-atacama-salta.html', '/turismo.html', 'https://www.argentina.gob.ar/seguridad/pasosinternacionales/detalle/ruta/19/Jama',
      'https://www.sag.gob.cl/ambitos-de-accion/declaracion-jurada-sag-de-ingreso-chile', 'https://serviciomigraciones.cl/permanencia-transitoria/', 'https://www.consulado.gob.cl/informacion-sobre-visas-para-ingresar-a-chile'],
  },
};
// Lo que decían todas.
const DE_TODAS = ['CNRT N.º 60284', 'agencia de turismo habilitada', 'Seguro de pasajeros vigente', 'psicofísico', 'Factura A o B', 'desde 2010', 'por escrito', 'Combi de 19+1', 'más de un vehículo'];
const ENLACES_DE_TODAS = ['/feriados-fines-de-semana-largos.html', '/traslado-aeropuerto-salta.html', '/alquiler-combi-con-chofer-salta.html'];

test('cada página de viaje está al día con sus datos (correr node scripts/viajes.mjs)', async () => {
  const { DATOS, conViaje, conPlantilla } = await guion;
  assert.deepStrictEqual(Object.keys(DATOS).sort(), Object.keys(ANTES).sort(), 'cada viaje con la lista de lo que no puede perder');
  for (const pagina of Object.keys(DATOS)) {
    assert.ok(conPlantilla(paginas[pagina]), pagina);
    assert.ok(conViaje(paginas[pagina], pagina) === paginas[pagina], `${pagina}: no está al día`);
  }
  // Control en rojo: un cambio a mano en la zona se pisa.
  const [una] = Object.keys(DATOS);
  assert.notStrictEqual(conViaje(paginas[una].replace('<h1', '<h1 data-a-mano'), una), paginas[una].replace('<h1', '<h1 data-a-mano'));
});

for (const [pagina, { anclas, datos, enlaces, fecha = 'Actualizado el 10 de octubre de 2026' }] of Object.entries(ANTES)) {
  test(`${pagina}: conserva sus anclas, sus datos y sus enlaces`, () => {
    const html = paginas[pagina];
    const texto = visible(mainDe(html)).toLowerCase();
    for (const id of anclas) assert.strictEqual(html.split(` id="${id}"`).length, 2, `#${id}`);
    for (const d of [...DE_TODAS, fecha, ...datos]) assert.ok(texto.includes(d.toLowerCase()), `ya no dice «${d}»`);
    for (const e of [...enlaces, ...ENLACES_DE_TODAS]) assert.ok(mainDe(html).includes(`href="${e}"`), `ya no enlaza ${e}`);
    const ids = [...sinComentarios(html).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepStrictEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [], 'ids repetidos');
  });

  test(`${pagina}: sin precio, reserva ni «Compartido»; WhatsApp ya lleva el viaje`, () => {
    const main = mainDe(paginas[pagina]);
    assert.doesNotMatch(main, /ARS|\$\s?\d|data-precio|data-reservar|data-modo|es-espera/);
    assert.doesNotMatch(visible(main), /compartid[oa] o|en compartido|en privado|reservar(?! )|página de reserva/i);
    const mensajes = [...main.matchAll(/href="https:\/\/wa\.me\/5493875269009\?text=([^"]+)"/g)].map((m) => decodeURIComponent(m[1]));
    assert.ok(mensajes.length >= 1);
    for (const m of mensajes) assert.match(m, /^Hola Lausof, quiero consultar este viaje\.\nViaje: .+\nPersonas: \nFecha: $/);
  });

  test(`${pagina}: todo se lee sin JavaScript`, () => {
    const main = mainDe(paginas[pagina]);
    // Lo único escondido en el HTML es la segunda foto del vehículo y el radio de un viaje con una sola forma.
    for (const [etiqueta] of main.matchAll(/<[a-z][^>]*\shidden[\s>][^>]*/g)) assert.match(etiqueta, /data-foto="combi"|<input type="radio"/, etiqueta);
    for (const d of main.matchAll(/<details\b[^>]*>/g)) assert.match(d[0], /class="plegado"/);
  });

  test(`${pagina}: el bloque de cómo llegar no nombra a otras empresas (14A)`, () => {
    const m = mainDe(paginas[pagina]).match(/<details class="plegado" id="como-llegar">[\s\S]*?<\/details>/);
    assert.ok(m, 'sin #como-llegar');
    assert.doesNotMatch(visible(m[0]), /Rome2Rio|Omio|Civitatis|Ruta0|OSRM|Flecha Bus|Balut|Andesmar|Pullman|Ale Hnos|SAETA|Viator|GetYourGuide|Tripadvisor|agencias/i);
    assert.match(visible(m[0]), /consultad[oa]s el \d{2}\/\d{2}\/2026/, 'sin la fecha de su fuente');
  });
}

// 31/12/2026: con sizes="100vw" el teléfono bajaba el archivo de 960 px (hasta 139 KB) y la foto tardaba hasta 0,6 s más.
test('la foto principal de cada viaje baja liviana en el teléfono, y es apaisada como su lugar', async () => {
  const { DATOS } = await guion;
  for (const pagina of Object.keys(DATOS)) {
    const foto = mainDe(paginas[pagina]).match(/<div class="foto foto--inicio">([\s\S]*?)<\/div>/)[1];
    const [, srcset, sizes] = foto.match(/<source type="image\/avif" srcset="([^"]+)" sizes="([^"]+)"/);
    const ancho = (Number(sizes.match(/^\(max-width: 880px\) (\d+)vw,/)[1]) / 100) * 390 * 2; // un teléfono de 390 px y densidad 2
    const elegida = srcset.split(', ').map((x) => x.split(' ')).find(([, w]) => parseInt(w, 10) >= ancho);
    const kb = fs.statSync(path.join(__dirname, '..', elegida[0])).size / 1024;
    assert.ok(kb <= 85, `${pagina}: ${elegida[0]} pesa ${Math.round(kb)} KB`);
    const [w, h] = ['width', 'height'].map((x) => Number(foto.match(new RegExp(` ${x}="(\\d+)"`))[1]));
    assert.ok(w / h >= 1.3, `${pagina}: la foto es de ${w}×${h} y se ve sólo una franja`);
  }
});

/* ---- reglas puras de js/viaje.js ---- */

test('el mensaje lleva el viaje, las personas y la fecha en sus renglones', () => {
  const base = 'Hola Lausof, quiero consultar este viaje.\nViaje: A\nPersonas: \nFecha: ';
  assert.strictEqual(v.mensaje(base, { viaje: 'B', personas: 6, fecha: '08/02/2027' }), 'Hola Lausof, quiero consultar este viaje.\nViaje: B\nPersonas: 6\nFecha: 08/02/2027');
  assert.strictEqual(v.mensaje(base, { viaje: '', personas: 2, fecha: '' }).split('\n').slice(1).join('|'), 'Viaje: A|Personas: 2|Fecha: todavía sin fecha');
});

test('el vehículo según las personas: 4x4 hasta 4, combi de 5 a 19, más de uno desde 20', () => {
  assert.deepStrictEqual([1, 4, 5, 19, 20].map((n) => v.vehiculoDe(n).foto + '|' + v.vehiculoDe(n).que), ['4x4|Camioneta 4x4 con chofer', '4x4|Camioneta 4x4 con chofer',
    'combi|Combi de 19+1 con chofer', 'combi|Combi de 19+1 con chofer', 'combi|Más de un vehículo, con chofer']);
  assert.strictEqual(v.vehiculoDe(3, 18).quien, 'Hasta 18 personas');
});

// Montos sintéticos: 1 a 4 personas, 101.000; 5 a 19, 102.000; el lugar compartido, 10.100.
const servicio = (compartido = { por_persona: '10100.00', por_persona_texto: 'ARS 10.100', neto_texto: 'ARS 9.140', pasajeros_max: 18 }) => ({
  clave: 'x', compartido,
  precio: { pasajeros_max_reservable: 19, tramos: [
    { pasajeros_min: 1, pasajeros_max: 4, total: '101000.00', total_texto: 'ARS 101.000', neto_texto: 'ARS 91.403', vehiculo: '4x4' },
    { pasajeros_min: 5, pasajeros_max: 19, total: '102000.00', total_texto: 'ARS 102.000', neto_texto: 'ARS 92.308', vehiculo: 'combi' }] },
});

test('el precio se imprime como llega: por persona en Compartido, por vehículo en Privado, a medida si no entra', () => {
  const p = (modo, n, s = servicio()) => v.precioDe(s, modo, n, tienda);
  assert.deepStrictEqual(p('compartido', 2), { tipo: 'precio', monto: 'ARS 10.100', unidad: 'por persona', neto: 'ARS 9.140' });
  assert.deepStrictEqual(p('privado', 2), { tipo: 'precio', monto: 'ARS 101.000', unidad: 'por vehículo', neto: 'ARS 91.403' });
  assert.strictEqual(p('privado', 5).monto, 'ARS 102.000');
  assert.deepStrictEqual(p('privado', 20), { tipo: 'medida' });
  assert.deepStrictEqual(p('compartido', 2, null), { tipo: 'nada' });
  // Un compartido incompleto no se muestra: queda el precio por vehículo.
  assert.strictEqual(p('compartido', 2, servicio({ por_persona: '10100.00', por_persona_texto: 'ARS 10.100' })).unidad, 'por vehículo');
});

test('el mapa y los pasos se enlazan de ida y de vuelta, en el HTML', async () => {
  const { MAPAS } = await import('../scripts/viajes/mapas.mjs');
  const { marco, ANCHO } = await import('../scripts/viajes-mapa.mjs');
  for (const pagina of Object.keys(ANTES)) {
    const main = mainDe(paginas[pagina]);
    const mapas = [...main.matchAll(/<div class="paseo__mapa" id="(mapa-de-\d)">([\s\S]*?)<ol class="pasos">([\s\S]*?)<\/ol>/g)];
    assert.ok(mapas.length >= 1, pagina);
    for (const [, id, mapa, pasos] of mapas) {
      const pines = [...mapa.matchAll(/<a class="pin(?: pin--junto)?" href="#([^"]+)"[^>]*><span class="solo-lectura">Paso <\/span>\d<span class="solo-lectura">: ([^<]+)<\/span>/g)];
      assert.ok(pines.length >= 4, `${pagina} ${id}`);
      for (const [, paso, titulo] of pines) {
        const li = pasos.split('<li ').find((x) => x.startsWith(`id="${paso}"`));
        assert.ok(li && li.includes(`<h3>${titulo}</h3>`), `${pagina}: el pin «${titulo}» no lleva a su paso`);
        assert.ok(li.includes(`<a class="pasos__n" href="#${id}">`), `${pagina}: «${titulo}» no vuelve al mapa`);
      }
      assert.match(mapa, /© colaboradores de OpenStreetMap<\/a>\. Relieve: SRTM, NASA/, `${pagina}: el mapa sin su crédito`);
    }
  }
  // Cada número entra en el dibujo y no pisa a otro.
  for (const [clave, d] of Object.entries(MAPAS)) {
    const p = d.pines.map(([donde]) => marco(d).T(donde));
    p.forEach(([x, y], i) => {
      assert.ok(x > 14 && x < ANCHO - 14 && y > 14 && y < d.alto - 14, `${clave}: el ${i + 1} se sale`);
      for (const [x2, y2] of p.slice(i + 1)) assert.ok(Math.hypot(x - x2, y - y2) >= 20, `${clave}: dos números encimados`);
    });
  }
});

test('mapa: dos números pegados no se tapan el lugar para tocar', async () => {
  const { MAPAS } = await import('../scripts/viajes/mapas.mjs');
  const { pines } = await import('../scripts/viajes-mapa.mjs');
  const juntos = (clave) => [...pines(MAPAS[clave], (i) => ({ id: `p${i + 1}`, titulo: '' })).matchAll(/class="pin pin--junto" href="#p(\d)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(juntos('cobres'), ['5', '6']);
  assert.deepStrictEqual(juntos('salinas'), []);
});

test('el camino pintado avanza con los pasos y termina en el destino', async () => {
  const { MAPAS } = await import('../scripts/viajes/mapas.mjs');
  const { avance } = await import('../scripts/viajes-mapa.mjs');
  for (const [clave, d] of Object.entries(MAPAS)) {
    const a = d.pines.map((_, i) => avance(d, i));
    assert.ok(a[0] <= 1, `${clave}: ${a}`);
    assert.ok(a.every((x, i) => !i || x > a[i - 1]), `${clave}: ${a}`);
    if (clave !== 'valles') assert.ok(a.at(-1) >= 98, `${clave}: ${a}`);
  }
});

test('el mapa repetido con <use> se ve igual: su estilo cuelga del <g>, no de la caja', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../css/viaje.css'), 'utf8');
  for (const [pagina] of Object.entries(ANTES)) {
    const main = mainDe(paginas[pagina]);
    for (const [, clave] of main.matchAll(/<use href="#(mapa-[^"]+)"/g)) assert.ok(main.includes(`<g id="${clave}" class="dibujo">`), `${pagina}: ${clave}`);
  }
  assert.doesNotMatch(css, /\.trazo (?:text|\.)/);
});

test('en el mapa, el camino que falta leer se ve sobre su borde blanco: 3 a 1 en todos los colores', () => {
  const leer = (f) => fs.readFileSync(path.join(__dirname, '../css', f), 'utf8');
  const css = leer('viaje.css');
  const opacidad = Number(css.match(/\.ruta:not\(\.ruta--hecha\)\{stroke-opacity:([\d.]+)\}/)[1]);
  const luz = (rgb) => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const tonos = [...new Set([...css.matchAll(/--tono:var\(--([a-z]+)\)/g)].map((m) => m[1]))];
  assert.ok(tonos.length >= 4, String(tonos));
  for (const tono of tonos) {
    const color = leer('principal.css').match(new RegExp(`--${tono}:#([0-9a-f]{6})`))[1].match(/../g).map((x) => parseInt(x, 16));
    const contraste = 1.05 / (luz(color.map((c) => c * opacidad + 255 * (1 - opacidad))) + 0.05);
    assert.ok(contraste >= 3, `${tono}: ${contraste.toFixed(2)} a 1`);
  }
});
