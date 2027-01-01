// Las piezas comunes de las páginas principales (diseño del 31/12/2026):
// js/principal.js (contador, filtros y mensajes de WhatsApp) y las tarjetas
// que escribe scripts/lista.mjs. Lo que se ve en el navegador se mira a mano
// con capturas; acá va lo que decide qué lee o manda el visitante.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { paginas } = require('./util.js');
const principal = require('../js/principal.js');

const lista = import('../scripts/lista.mjs');
const datos = import('../scripts/lista-datos.mjs');

const mensaje = (href) => decodeURIComponent(href.split('?text=')[1]);

test('el mensaje de un viaje lleva el viaje, las personas y la fecha', async () => {
  const { mensajeDe } = await lista;
  const href = `https://wa.me/5490000000000?text=${encodeURIComponent(mensajeDe('Salinas Grandes'))}`;
  const completo = principal.enlaceCompleto(href, { personas: 7, fecha: principal.fechaCorta('2027-02-08') });
  assert.strictEqual(mensaje(completo), 'Hola Lausof, quiero consultar este viaje.\nViaje: Salinas Grandes\nPersonas: 7\nFecha: 08/02/2027');
  assert.ok(completo.startsWith('https://wa.me/5490000000000?text='), 'cambió el número');
  // Lo que todavía no se eligió deja el renglón en blanco para que lo escriba la persona.
  assert.strictEqual(principal.enlaceCompleto(href, { personas: null, fecha: null }), href);
});

test('el mensaje general completa «Pasajeros» y no toca los demás renglones', () => {
  const texto = 'Hola Lausof, quiero consultar\nDestino: \nFecha: \nPasajeros: \nLugar de salida: ';
  assert.strictEqual(principal.completar(texto, { personas: 12, fecha: '01/03/2027' }),
    'Hola Lausof, quiero consultar\nDestino: \nFecha: 01/03/2027\nPasajeros: 12\nLugar de salida: ');
});

test('el vehículo sale de la cantidad de personas: hasta 4, de 5 a 19 y más', () => {
  const de = (n) => principal.grupoDe(n).vehiculo;
  assert.deepStrictEqual([1, 4, 5, 19, 20].map(de), ['Camioneta 4x4', 'Camioneta 4x4', 'Combi', 'Combi', 'Viaje a medida']);
});

test('una cantidad guardada que no sirve no se usa, y ninguna pasa el máximo', () => {
  assert.deepStrictEqual(['', null, '0', 'x', '2.5', '8', '999'].map(principal.personasValidas), [null, null, null, null, null, 8, 60]);
});

test('los filtros cruzan el tipo de viaje con la zona, y un viaje puede ser de dos zonas', () => {
  const f = (grupo, zona) => ({ grupo, zona });
  assert.ok(principal.entra('dia', 'puna quebrada', f('todos', 'todas')));
  assert.ok(principal.entra('dia', 'puna quebrada', f('dia', 'quebrada')));
  assert.ok(!principal.entra('dia', 'puna quebrada', f('dia', 'valles')));
  assert.ok(!principal.entra('dia', 'puna quebrada', f('varios', 'puna')));
});

test('cada página está al día con scripts/lista.mjs (correr node scripts/lista.mjs)', async () => {
  const { conLista } = await lista;
  for (const [nombre, html] of Object.entries(paginas)) assert.ok(conLista(html, nombre) === html, `${nombre}: las tarjetas de viajes no están al día`);
});

test('las tarjetas enlazan páginas y anclas que existen, y ningún dato dice un precio', async () => {
  const { VIAJES } = await datos;
  const { SERVICIOS } = await import('../scripts/tienda-mapa.mjs');
  for (const [clave, v] of Object.entries(VIAJES)) {
    assert.ok(SERVICIOS[clave], `${clave} no es una clave del catálogo`);
    for (const href of [v.href, v.otra && v.otra[1]].filter(Boolean)) assert.ok(paginas[href.slice(1).split('#')[0]], `${clave}: ${href} no existe`);
    if (v.otra) assert.ok(Object.values(VIAJES).some((x) => `/turismo.html#${x.id}` === v.otra[1]), `${clave}: nadie tiene el ancla ${v.otra[1]}`);
    assert.doesNotMatch(JSON.stringify(v), /\$|ARS|USD|\bpesos\b/, `${clave} dice un precio`);
  }
});

test('la duración y la distancia de cada tarjeta salen de la página del viaje o del nombre del servicio', async () => {
  const { VIAJES, EN_PORTADA } = await datos;
  const { SERVICIOS } = await import('../scripts/tienda-mapa.mjs');
  const llano = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ');
  let vistos = 0;
  for (const [clave, v] of Object.entries(VIAJES)) {
    if (!v.href) continue;
    const texto = `${llano(paginas[v.href.slice(1).split('#')[0]])} ${JSON.stringify(SERVICIOS[clave])}`;
    const datosDe = `${v.datos} ${(EN_PORTADA[clave] || {}).datos || ''}`;
    for (const [dato] of datosDe.matchAll(/\d+ h(?: \d+)?|\d+ km/g)) {
      vistos += 1;
      assert.ok(new RegExp(`(?<!\\d)${dato}(?!\\d)`).test(texto), `${clave}: «${dato}» no está en ${v.href}`);
    }
  }
  assert.ok(vistos >= 15, `sólo ${vistos} datos con fuente`);
});

test('una clave que no existe o una clase mal escrita en la zona LISTA corta con error', async () => {
  const { conLista } = await lista;
  const zona = (x) => `<!-- GENERADO:LISTA grilla ${x} -->\n<!-- /GENERADO:LISTA -->`;
  assert.throws(() => conLista(zona('no_existe'), 'x.html'), /no está en scripts\/lista-datos/);
  assert.throws(() => conLista(zona('cachi.enorme'), 'x.html'), /las clases de la zona LISTA/);
  const hecha = conLista(zona('cachi.ancha hornocal'), 'x.html');
  assert.strictEqual(conLista(hecha, 'x.html'), hecha, 'no es idempotente');
  assert.strictEqual((hecha.match(/<article /g) || []).length, 2);
});

// Entre 881 y 960 px el botón tapaba «Camioneta 4x4» y «A medida»; a 320 px, «1 a 4 personas» (auditoría del 31/12/2026).
test('el botón de una tarjeta no tapa su texto: baja con tres columnas angostas y en el teléfono el texto baja de renglón', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'principal.css'), 'utf8');
  assert.match(css, /@media\(min-width:881px\) and \(max-width:1080px\)\{\.tarjeta:not\(\.tarjeta--fila\) \.tarjeta__pie\{flex-direction:column/);
  assert.match(css, /\.tarjeta :is\(\.precio__quien,\.precio__monto,\.precio__vehiculo\)\{grid-column:1\}/);
});
