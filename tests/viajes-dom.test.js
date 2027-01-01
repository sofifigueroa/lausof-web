// Elegir y pedir en la página de un viaje (js/viaje.js), en jsdom, sin red.
// www: elegir cambia el contenido y el mensaje de WhatsApp, y nunca aparece un
// precio ni «Reservar». La copia con precios: lo mismo más el catálogo de
// prueba (montos sintéticos: servicio k, k·100.000 + 1.000 / + 2.000).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { paginas } = require('./util.js');
const viaje = require('../js/viaje.js');
const principal = require('../js/principal.js');
const tienda = require('../js/tienda.js');
const preciosHost = require('../js/precios-host.js');

const CAFAYATE = 'traslado-salta-cafayate.html';
const guion = import('../scripts/viajes.mjs');

function pagina(html, url) {
  const dom = new JSDOM(html, { url });
  const win = dom.window;
  win.Element.prototype.scrollIntoView = () => {};
  win.console.warn = () => {};
  const doc = win.document;
  const $ = (sel) => doc.querySelector(sel);
  const p = {
    win, doc, $,
    $$: (sel) => [...doc.querySelectorAll(sel)],
    elegir(nombre, valor) { const i = $(`input[name="${nombre}"][value="${valor}"]`); i.checked = true; i.dispatchEvent(new win.Event('change', { bubbles: true })); },
    personas(n) { for (let i = Number($('.personas output').textContent); i !== n; i += i < n ? 1 : -1) $(i < n ? '[data-mas]' : '[data-menos]').click(); },
    fecha(valor) { const f = $('input[data-fecha]'); f.value = valor; f.dispatchEvent(new win.Event('change', { bubbles: true })); },
    mensaje: (sel = '.compra a[data-wa-viaje]') => decodeURIComponent($(sel).getAttribute('href').split('?text=')[1]).split('\n').slice(1),
    // Lo que no está escondido por la elección, en el texto de la página.
    aLaVista(sel) { return [...doc.querySelectorAll(sel)].filter((e) => !e.closest('[hidden]')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()); },
  };
  return p;
}

function abrirWww(archivo, hash = '') {
  const p = pagina(paginas[archivo], `https://www.lausof.com/${archivo}${hash}`);
  principal.iniciar(p.doc, p.win);
  viaje.iniciar(p.doc, p.win);
  return p;
}

const catalogo = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'tienda-catalogo-demo.json'), 'utf8'));
/** La copia: `cambiar(cat)` prepara el catálogo; con `null`, no responde. */
async function abrirCopia(archivo, cambiar = () => {}) {
  const { transformarPagina, leerPerfil } = await import('../scripts/tienda.mjs');
  const { PERFILES } = await import('../scripts/entorno.mjs');
  const perfil = structuredClone(PERFILES.foursa);
  const p = pagina(transformarPagina(paginas[archivo], archivo, leerPerfil(perfil)), `https://lausof-demo-uvhgjf.netlify.app/${archivo}`);
  let cat = null;
  if (cambiar) {
    cat = catalogo();
    cat.demo = false;
    for (const s of cat.servicios) {
      s.reservar = `${perfil.tienda.sitio}/empresa-inventada/reservar?servicio=${s.clave}&idioma=es`;
      // El lugar compartido: 100 pesos sobre la décima parte de su combi.
      if (['cafayate', 'cachi', 'quebrada', 'hornocal', 'salinas_purma'].includes(s.clave)) {
        const total = Number(s.precio.tramos[1].total) / 10 + 100;
        s.compartido = { por_persona: total.toFixed(2), por_persona_texto: `ARS ${total.toLocaleString('es-AR')}`, neto_texto: 'ARS 9.999', pasajeros_max: 18 };
      }
    }
    cambiar(cat);
  }
  p.win.LausofPrecios = preciosHost;
  p.win.LausofTienda = tienda;
  p.win.fetch = async () => { if (!cat) throw new Error('sin red'); return { ok: true, status: 200, json: async () => structuredClone(cat) }; };
  principal.iniciar(p.doc, p.win);
  viaje.iniciar(p.doc, p.win);
  p.antes = { reservar: p.$('[data-reservar]').className, monto: p.$('[data-precio]').textContent.trim() };
  await tienda.iniciar(p.doc, p.win);
  p.precio = () => (p.$('#precio').hidden ? null : p.$$('#precio > p:not([data-p="prueba"])').filter((e) => !e.hidden).map((e) => e.textContent));
  p.reservar = () => (p.$('#pedir [data-reservar]').hidden ? null : new URL(p.$('#pedir [data-reservar]').href));
  return p;
}

/* ---- www ---- */

test('Cafayate: elegir cambia los datos, lo que incluye, el recorrido y el mensaje', () => {
  const p = abrirWww(CAFAYATE);
  assert.deepStrictEqual(p.mensaje(), ['Viaje: Cafayate y la Quebrada de las Conchas, en el día', 'Personas: 2', 'Fecha: todavía sin fecha']);
  assert.deepStrictEqual(p.aLaVista('.paseo h3')[4], 'Regreso a Salta');
  p.elegir('viaje', 'ida');
  p.personas(6);
  p.fecha('2027-02-08');
  assert.deepStrictEqual(p.mensaje(), ['Viaje: Salta – Cafayate, solo ida', 'Personas: 6', 'Fecha: 08/02/2027']);
  assert.deepStrictEqual(p.aLaVista('[data-lleva]'), ['Combi de 19+1 con chofer', 'De 5 a 19 personas']);
  p.elegir('ida', 'de');
  assert.strictEqual(p.mensaje()[0], 'Viaje: Cafayate – Salta, solo ida');
  p.elegir('viaje', 'valles');
  assert.strictEqual(p.mensaje()[0], 'Viaje: Vuelta a los Valles Calchaquíes');
  assert.deepStrictEqual(p.aLaVista('.datos dd'), ['500 km', '1 o 2 noches', 'Ripio']);
  assert.deepStrictEqual(p.aLaVista('.viaje__resto h2').filter((t) => /paso a paso|camino a/.test(t)), ['La vuelta a los Valles, paso a paso']);
  p.elegir('valles', 'tres');
  assert.strictEqual(p.mensaje()[0], 'Viaje: Vuelta a los Valles Calchaquíes en tres días');
  // La barra del teléfono lleva el mismo mensaje; un enlace de un viaje fijo conserva el suyo.
  assert.strictEqual(p.$('.wa-bar .btn-wa').getAttribute('href'), p.$('.compra a[data-wa-viaje]').getAttribute('href'));
  assert.deepStrictEqual(p.mensaje('a[data-fijo]'), ['Viaje: Vuelta a los Valles Calchaquíes en un día', 'Personas: 6', 'Fecha: 08/02/2027']);
});

test('el correo lleva lo mismo que WhatsApp: el viaje, las personas y la fecha elegidos', () => {
  for (const [archivo, opcion, elegido] of [
    [CAFAYATE, 'ida', 'Salta – Cafayate, solo ida'],
    ['traslado-salta-san-antonio-de-los-cobres.html', null, 'San Antonio de los Cobres y el viaducto La Polvorilla'],
  ]) {
    const p = abrirWww(archivo);
    const asuntos = [...paginas[archivo].matchAll(/href="(mailto:[^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, '&')).searchParams.get('subject'));
    if (opcion) p.elegir('viaje', opcion);
    p.personas(6);
    p.fecha('2027-02-08');
    const correos = p.$$('a[href^="mailto:"]').map((a) => new URL(a.href).searchParams);
    assert.ok(p.$('.compra a[href^="mailto:"]'), archivo);
    for (const c of correos) {
      assert.strictEqual(c.get('body'), ['Hola Lausof, quiero consultar este viaje.', `Viaje: ${elegido}`, 'Personas: 6', 'Fecha: 08/02/2027'].join('\r\n'), archivo);
    }
    assert.deepStrictEqual(correos.map((c) => c.get('subject')), asuntos, `${archivo}: el asunto no cambia`);
  }
});

// jsdom no trae showModal ni acomoda nada: alcanza con abrir y cerrar. Lo que se ve se controla en un navegador.
function conDialogo(archivo) {
  const p = pagina(paginas[archivo], `https://www.lausof.com/${archivo}`);
  const D = p.win.HTMLDialogElement.prototype;
  D.showModal = function () { this.setAttribute('open', ''); };
  D.close = function () { this.removeAttribute('open'); this.dispatchEvent(new p.win.Event('close')); };
  p.win.Element.prototype.scrollTo = () => {};
  p.medido = [];
  p.win.gtag = (...x) => p.medido.push(x[2].accion);
  viaje.iniciar(p.doc, p.win);
  p.tecla = (key) => p.$('#fotos').dispatchEvent(new p.win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  return p;
}

test('las fotos se abren en la que se tocó, se pasan con flechas y teclado, y al cerrar vuelve el foco', () => {
  const p = conDialogo(CAFAYATE);
  const total = p.$$('#fotos li').length;
  const tocada = p.$('.paso__fotos [data-foto-de=ruta68]');
  tocada.click();
  const cuenta = () => p.$('.fotos__cuenta').textContent;
  assert.ok(p.$('#fotos').open);
  assert.strictEqual(cuenta(), `2 de ${total}`);
  assert.match(p.$('.fotos__cabeza [aria-live]').textContent, /^Foto 2 de \d+: Ruta 68 /);
  assert.strictEqual(p.doc.activeElement, p.$('.fotos__cerrar'));
  p.tecla('ArrowLeft');
  assert.strictEqual(cuenta(), `1 de ${total}`);
  assert.ok(p.$('[aria-label="Foto anterior"]').disabled);
  p.tecla('End');
  assert.strictEqual(cuenta(), `${total} de ${total}`);
  assert.ok(p.$('[aria-label="Foto siguiente"]').disabled);
  p.$$('.fotos__minis button')[2].click();
  assert.strictEqual(cuenta(), `3 de ${total}`);
  assert.strictEqual(p.$('.fotos__minis [aria-current]'), p.$$('.fotos__minis button')[2]);
  p.$('.fotos__cerrar').click();
  assert.ok(!p.$('#fotos').open);
  assert.strictEqual(p.doc.activeElement, tocada);
  assert.deepStrictEqual(p.medido, ['ampliar', 'anterior', 'siguiente', 'miniatura']);
});

test('el paso que se señala o tiene el foco se marca en el mapa, y el punto del mapa marca su paso', () => {
  const p = conDialogo(CAFAYATE);
  const actuales = () => p.$$('#paseo-1 + .paseo .es-actual').map((e) => e.id || e.getAttribute('href'));
  p.$('#paso-1-3 .paso__fotos a').focus();
  assert.deepStrictEqual(actuales(), ['#paso-1-3', 'paso-1-3']);
  p.$('.pin[href="#paso-1-4"]').focus();
  assert.deepStrictEqual(actuales(), ['#paso-1-4', 'paso-1-4']);
});

test('una dirección con #varios-dias o #solo-ida abre la página con ese viaje elegido; otra ancla, no', () => {
  assert.strictEqual(abrirWww(CAFAYATE, '#varios-dias').mensaje()[0], 'Viaje: Vuelta a los Valles Calchaquíes');
  assert.strictEqual(abrirWww(CAFAYATE, '#solo-ida').mensaje()[0], 'Viaje: Salta – Cafayate, solo ida');
  assert.strictEqual(abrirWww(CAFAYATE, '#bodegas').mensaje()[0], 'Viaje: Cafayate y la Quebrada de las Conchas, en el día');
});

test('www: en ningún viaje, con ninguna elección, aparece un precio, «Reservar» o «Compartido»', async () => {
  const { DATOS } = await guion;
  for (const archivo of Object.keys(DATOS)) {
    const p = abrirWww(archivo);
    const vistos = new Set();
    for (const i of p.$$('.compra input[type="radio"]')) {
      p.elegir(i.name, i.value);
      for (const n of [2, 12, 25]) {
        p.personas(n);
        vistos.add(p.mensaje()[0]);
        assert.strictEqual(p.mensaje()[1], `Personas: ${n}`, archivo);
        assert.doesNotMatch(p.$('main').textContent + p.$('.wa-bar').textContent, /ARS|\bReservar\b|Compartido/, archivo);
        assert.strictEqual(p.$$('[data-reservar],[data-precio],a[href*="/reservar"]').length, 0, archivo);
      }
      // Cada elección deja a la vista un juego de datos, algo que incluye y un recorrido.
      assert.strictEqual(p.$$('.datos').filter((e) => !e.hidden).length, 1, `${archivo} ${i.name}=${i.value}: datos`);
      assert.strictEqual(p.$$('.incluye ul').filter((e) => !e.closest('[hidden]')).length, 2, `${archivo} ${i.name}=${i.value}: incluye`);
      assert.strictEqual(p.$$('.paseo').filter((e) => !e.closest('[hidden]')).length, 1, `${archivo} ${i.name}=${i.value}: recorrido`);
    }
    assert.ok([...vistos].every((m) => /^Viaje: .{5,}/.test(m)), archivo);
  }
});

/* ---- la copia con precios ---- */

test('copia: Compartido por persona, Privado por vehículo, y «Reservar» con las personas', async () => {
  const p = await abrirCopia(CAFAYATE);
  assert.match(p.antes.reservar, /es-espera/, 'el lugar del botón queda guardado hasta que llega el catálogo');
  assert.strictEqual(p.antes.monto, '', 'ningún monto en el HTML');
  assert.deepStrictEqual(p.precio(), ['ARS 10.300 por persona', 'Precio sin impuestos nacionales: ARS 9.999']);
  assert.strictEqual(p.reservar().searchParams.get('pasajeros'), '2');
  assert.strictEqual(p.reservar().searchParams.get('servicio'), 'cafayate');
  assert.strictEqual(p.mensaje()[0], 'Viaje: Cafayate y la Quebrada de las Conchas, en el día, compartido');
  // La página de reserva abre en lo que se eligió acá (31/12/2026: sin `forma` abría en Compartido).
  assert.strictEqual(p.reservar().searchParams.get('forma'), 'compartido');
  assert.strictEqual(p.reservar().searchParams.has('fecha'), false, 'sin fecha elegida no va ninguna');
  p.fecha('2027-02-08');
  p.elegir('modo', 'privado');
  for (const a of p.$$('[data-reservar]')) {
    const u = new URL(a.href).searchParams;
    assert.deepStrictEqual([u.get('forma'), u.get('fecha'), u.get('pasajeros')], ['privado', '2027-02-08', '2']);
  }
  assert.deepStrictEqual(p.precio(), ['ARS 101.000 por vehículo', 'Precio sin impuestos nacionales: ARS 91.403']);
  assert.ok(!p.aLaVista('.incluye li').includes('Guía de turismo'), 'el guía es de Compartido');
  p.elegir('viaje', 'valles');
  assert.strictEqual(p.precio()[0], 'ARS 401.000 por vehículo');
  assert.strictEqual(p.reservar().searchParams.get('servicio'), 'valles_2d');
  assert.strictEqual(p.reservar().searchParams.has('forma'), false, 'se vende de una sola forma');
  assert.strictEqual(p.$('.wa-bar .precio__monto').textContent, 'ARS 401.000 por vehículo');
});

// El guía puede ser el mismo chofer: al elegir, tampoco se promete «guía y chofer».
test('copia: elija lo que elija, dice «Con guía incluido» y no compara Compartido con Privado', async () => {
  const p = await abrirCopia(CAFAYATE);
  for (const n of [2, 11, 18, 19, 3]) {
    p.personas(n);
    assert.doesNotMatch(p.aLaVista('.compra')[0], /gu[ií]a[^.]{0,14} y (?:el )?chofer|cuesta (?:menos|lo mismo)/, `${n} personas`);
  }
  assert.match(p.aLaVista('.compra')[0], /Con guía incluido/);
});

test('copia: un grupo que no entra en Compartido pasa a Privado y vuelve; desde 20, a medida', async () => {
  const p = await abrirCopia(CAFAYATE);
  p.personas(10);
  assert.deepStrictEqual(p.precio(), ['ARS 10.300 por persona', 'Precio sin impuestos nacionales: ARS 9.999']);
  p.personas(19);
  assert.strictEqual(p.$('input[name="modo"]:checked').value, 'privado');
  assert.strictEqual(p.$('input[value="compartido"]').disabled, true);
  assert.strictEqual(p.reservar().searchParams.get('forma'), 'privado');
  assert.strictEqual(p.$('[data-cupo]').textContent, 'Hasta 18 personas');
  p.personas(18);
  assert.strictEqual(p.$('input[name="modo"]:checked').value, 'compartido');
  p.personas(20);
  assert.deepStrictEqual(p.precio(), ['A medida']);
  assert.strictEqual(p.reservar(), null);
  assert.strictEqual(p.$('#pedir a[data-wa-viaje]').textContent.trim(), 'Pedir presupuesto');
});

test('copia: sin catálogo, sin precio o sin compartido, WhatsApp queda y nada promete lo que no hay', async () => {
  const caido = await abrirCopia(CAFAYATE, null);
  assert.strictEqual(caido.precio(), null);
  assert.strictEqual(caido.reservar(), null);
  assert.ok(caido.$('#pedir a[data-wa-viaje]').className.includes('boton--wa'));
  assert.ok(caido.$('.wa-bar').className.includes('es-solo-wa'));
  assert.strictEqual(caido.mensaje()[0], 'Viaje: Cafayate y la Quebrada de las Conchas, en el día');
  const sin = await abrirCopia(CAFAYATE, (cat) => { for (const s of cat.servicios) delete s.compartido; });
  assert.ok(sin.$('[data-elige-modo]').hidden);
  assert.strictEqual(sin.precio()[0], 'ARS 101.000 por vehículo');
});

test('copia: cada elección de cada viaje encuentra su servicio en el catálogo', async () => {
  const { DATOS } = await guion;
  for (const archivo of Object.keys(DATOS)) {
    const p = await abrirCopia(archivo);
    for (const i of p.$$('.compra input[type="radio"]')) {
      p.elegir(i.name, i.value);
      assert.match(p.precio()[0], /^ARS [\d.]+ por (persona|vehículo)$/, `${archivo} ${i.name}=${i.value}`);
      assert.ok(p.reservar(), `${archivo} ${i.name}=${i.value}: sin «Reservar»`);
    }
  }
});
