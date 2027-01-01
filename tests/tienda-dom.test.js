// Vitrina en un documento: el contador «Personas», la región viva, lo que se
// guarda y sólo pesos (3c §5–§6, 3e §5 A). js/tienda.js corre
// sobre la página que arma scripts/tienda.mjs con el perfil demo, en jsdom,
// con el catálogo de prueba y un reloj propio: sin navegador, sin red y sin
// esperas reales (testing-principles §2: lo más barato que prueba el
// comportamiento del DOM). Lo que no se puede probar acá (lo que de verdad lee
// VoiceOver o TalkBack, el corrimiento medido) es de la auditoría en la caja.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { paginasDeAntes: paginas } = require('./util.js');
const tienda = require('../js/tienda.js');
const preciosHost = require('../js/precios-host.js');

const SITIO = 'https://apacheta-demo-sitio.vercel.app';
const DEMO = 'https://lausof-demo-uvhgjf.netlify.app';
const perfilDemo = (tiendaExtra = {}) => ({
  nombre: 'demo', host: DEMO, marcaDemo: true,
  tienda: { activa: true, empresa: 'lausof', sitio: SITIO, app: 'https://apacheta-demo.vercel.app', clave: 'clavePublicaDePrueba0123456789ab', ...tiendaExtra },
});
// La forma del catálogo vivo del 18/11 (`reservar: null`); conCompra le pone la compra que Apacheta mandaba antes.
const catalogo = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'tienda-catalogo-demo.json'), 'utf8'));
const conCompra = (cat = catalogo()) => { for (const s of cat.servicios) s.reservar = `${SITIO}/lausof/reservar?servicio=${s.clave}&idioma=es`; return cat; };

/** Un reloj que avanza sólo cuando el test lo dice. */
function reloj() {
  let ahora = 0;
  let siguiente = 1;
  const pendientes = new Map();
  return {
    setTimeout: (fn, ms = 0) => { const id = siguiente++; pendientes.set(id, { fn, cuando: ahora + ms }); return id; },
    clearTimeout: (id) => { pendientes.delete(id); },
    avanzar(ms) {
      const hasta = ahora + ms;
      for (;;) {
        const listos = [...pendientes.entries()].filter(([, p]) => p.cuando <= hasta).sort((a, b) => a[1].cuando - b[1].cuando);
        if (!listos.length) break;
        const [id, p] = listos[0];
        pendientes.delete(id);
        ahora = p.cuando;
        p.fn();
      }
      ahora = hasta;
    },
  };
}

/**
 * Arma la página con el perfil demo y corre la vitrina en jsdom.
 * `antes(window)` prepara el almacenamiento; `cat` es el catálogo (null = el
 * pedido falla); `host` es el host desde el que se mira; los primeros
 * `colgados` pedidos nunca se contestan: sólo los termina el corte de la página.
 */
async function abrir(archivo, { cat = catalogo(), antes, host = 'lausof-demo-uvhgjf.netlify.app', perfil = perfilDemo(), colgados = 0 } = {}) {
  const { transformarPagina, leerPerfil } = await import('../scripts/tienda.mjs');
  const html = transformarPagina(paginas[archivo], archivo, leerPerfil(perfil));
  const dom = new JSDOM(html, { url: `https://${host}/${archivo}` });
  const win = dom.window;
  const r = reloj();
  win.setTimeout = r.setTimeout;
  win.clearTimeout = r.clearTimeout;
  win.console.warn = () => {};
  win.LausofPrecios = preciosHost;
  const pedidos = [];
  const opcionesPedido = [];
  win.fetch = async (url, opciones) => {
    pedidos.push(url);
    opcionesPedido.push(opciones);
    if (pedidos.length <= colgados) {
      const sinRespuesta = new Promise((_, cortar) => opciones.signal.addEventListener('abort', () => cortar(opciones.signal.reason)));
      r.avanzar(8000);
      return sinRespuesta;
    }
    if (!cat) throw new Error('sin red');
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(cat)) };
  };
  if (antes) antes(win);
  const vitrina = await tienda.iniciar(win.document, win);
  const doc = win.document;
  const $ = (sel) => doc.querySelector(sel);
  const $$ = (sel) => [...doc.querySelectorAll(sel)];
  const campo = () => $('#personas-precios') || $('#personas-destinos');
  return {
    dom, win, doc, r, vitrina, pedidos, opcionesPedido, $, $$,
    campo,
    menos: () => campo().closest('[data-tienda-controles]').querySelector('[data-tienda-menos]'),
    mas: () => campo().closest('[data-tienda-controles]').querySelector('[data-tienda-mas-uno]'),
    vivo: () => campo().closest('section').querySelector('[data-tienda-vivo]').textContent,
    // El texto de cada zona, una línea tras otra (cada línea es su propio elemento).
    zonas: () => $$('[data-tienda-zona]').map((z) => {
      const w = doc.createTreeWalker(z, win.NodeFilter.SHOW_TEXT);
      const partes = [];
      while (w.nextNode()) partes.push(w.currentNode.nodeValue);
      return partes.join(' ').replace(/\s+/g, ' ').trim();
    }),
    enlaces: () => $$('[data-tienda-accion]').map((a) => new URL(a.getAttribute('href'))),
    clic: (el) => el.dispatchEvent(new win.MouseEvent('click', { bubbles: true })),
    tecla: (el, key) => el.dispatchEvent(new win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    tipear: (valor) => { campo().value = valor; campo().dispatchEvent(new win.Event('input', { bubbles: true })); },
    salir: () => campo().dispatchEvent(new win.FocusEvent('blur')),
  };
}

test('al cargar: el contador en 2 y habilitado, el tramo de 1 a 4 en cada tarjeta y en el encabezado, nada anunciado (3c §5)', async () => {
  const p = await abrir('traslado-salta-cafayate.html');
  assert.strictEqual(p.pedidos.length, 1);
  assert.strictEqual(p.campo().value, '2');
  assert.strictEqual(p.campo().disabled, false);
  assert.strictEqual(p.campo().getAttribute('aria-valuenow'), '2');
  assert.strictEqual(p.campo().getAttribute('aria-valuetext'), '2 personas');
  assert.strictEqual(p.menos().getAttribute('aria-disabled'), 'false');
  assert.ok(!p.$('[data-tienda-controles]').hasAttribute('data-inerte'));
  assert.strictEqual(p.vivo(), '', 'el «Cargando precios…» se va sin anunciar nada');
  assert.deepStrictEqual(p.zonas(), [
    'Para 1 a 4 personas ARS 101.000 Precio sin impuestos nacionales: ARS 91.403 ARS 50.500 por persona',
    'Para 1 a 4 personas ARS 201.000 Precio sin impuestos nacionales: ARS 181.900 ARS 100.500 por persona',
    'Para 1 a 4 personas ARS 401.000 Precio sin impuestos nacionales: ARS 362.896 ARS 200.500 por persona',
  ]);
  assert.match(p.$('[data-tienda-cabeza]').textContent, /^Cafayate \(Quebrada de las Conchas\) · para 1 a 4 personas ARS 101\.000 PRUEBA/);
  assert.strictEqual(p.$('#precios-h2').textContent, 'Salta – Cafayate PRECIOS DE PRUEBA', 'el título no cambia');
  assert.ok(p.$('#precios-h2 [data-tienda-chip]').hasAttribute('data-visible'), 'el chip del HTML se muestra con el catálogo de prueba');
  assert.ok(p.enlaces().every((u) => u.host === 'wa.me'), 'sin compra en el catálogo, «Reservar» es el chat');
  assert.strictEqual(p.$('[data-tienda-bloque]').hasAttribute('aria-busy'), false);
  const conLaCompra = await abrir('traslado-salta-cafayate.html', { cat: conCompra() });
  for (const u of conLaCompra.enlaces()) assert.strictEqual(u.searchParams.get('pasajeros'), '2');
});

test('ningún bloque queda ocupado: tampoco el que se oculta porque el catálogo no trae su servicio (la 4x4 mensual)', async () => {
  const p = await abrir('alquiler-4x4.html');
  const segundo = p.$('[data-tienda-bloque="1"]');
  assert.ok(segundo && segundo.closest('section').hidden, 'el bloque de la 4x4 mensual se oculta: el catálogo de prueba no la trae');
  assert.deepStrictEqual(p.$$('[aria-busy]').map((z) => z.getAttribute('data-tienda-bloque')), []);
  const sinRed = await abrir('alquiler-4x4.html', { cat: null });
  assert.deepStrictEqual(sinRed.$$('[aria-busy]').map((z) => z.getAttribute('data-tienda-bloque')), [], 'sin catálogo tampoco');
});

test('− y +: cambian el tramo al instante, el enlace lleva la cantidad, se guarda en la sesión y se anuncia 500 ms después', async () => {
  const p = await abrir('traslado-salta-cafayate.html', { cat: conCompra() });
  p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas());
  assert.strictEqual(p.campo().value, '5');
  assert.match(p.zonas()[0], /^Para 5 a 19 personas ARS 102\.000 Precio sin impuestos nacionales: ARS 92\.308 ARS 20\.400 por persona$/);
  assert.strictEqual(p.$('[data-tienda-info]').textContent, 'En combi con chofer. Entradas y comidas aparte.');
  assert.ok(p.enlaces().every((u) => u.searchParams.get('pasajeros') === '5'));
  assert.match(p.$('[data-tienda-cabeza]').textContent, /· para 5 a 19 personas ARS 102\.000/);
  assert.strictEqual(p.win.sessionStorage.getItem('lausof.personas'), '5');
  p.r.avanzar(499);
  assert.strictEqual(p.vivo(), '', 'el anuncio espera a que el visitante pare');
  p.r.avanzar(1);
  assert.strictEqual(p.vivo(), '5 personas. Cafayate (Quebrada de las Conchas): ARS 102.000, ARS 20.400 por persona. Salta – Cafayate (un tramo): ARS 202.000, ARS 40.400 por persona. Vuelta a los Valles Calchaquíes (noche en Cafayate o Cachi): ARS 402.000, ARS 80.400 por persona.');
  // Una tanda de cambios rápidos da un solo anuncio, el del final.
  p.clic(p.menos()); p.r.avanzar(200); p.clic(p.menos());
  p.r.avanzar(500);
  assert.match(p.vivo(), /^3 personas\. /);
});

test('en 1 el − queda marcado aria-disabled pero conserva el foco; nunca baja de 1 ni pasa de 99', async () => {
  const p = await abrir('traslado-salta-cafayate.html');
  p.clic(p.menos());
  assert.strictEqual(p.campo().value, '1');
  assert.strictEqual(p.menos().getAttribute('aria-disabled'), 'true');
  assert.strictEqual(p.menos().disabled, false, 'no `disabled`: el foco del teclado no se pierde');
  p.menos().focus();
  p.clic(p.menos());
  assert.strictEqual(p.campo().value, '1');
  assert.strictEqual(p.doc.activeElement, p.menos());
  assert.doesNotMatch(p.zonas()[0], /por persona/, 'a 1 persona no hay línea por persona');
  assert.strictEqual(p.campo().getAttribute('aria-valuetext'), '1 persona');
  p.tipear('99'); p.salir();
  p.clic(p.mas());
  assert.strictEqual(p.campo().value, '99');
  assert.strictEqual(p.mas().getAttribute('aria-disabled'), 'true');
});

test('flechas del teclado en el campo: ↑ suma, ↓ resta (APG spinbutton)', async () => {
  const p = await abrir('traslado-salta-cafayate.html');
  p.tecla(p.campo(), 'ArrowUp');
  p.tecla(p.campo(), 'ArrowUp');
  assert.strictEqual(p.campo().value, '4');
  assert.strictEqual(p.campo().getAttribute('aria-valuenow'), '4');
  p.tecla(p.campo(), 'ArrowDown');
  assert.strictEqual(p.campo().value, '3');
});

test('al tipear: las tarjetas siguen al número, queda a los 700 ms o con Enter; lo inválido vuelve en silencio al salir', async () => {
  const p = await abrir('traslado-salta-cafayate.html');
  p.tipear('7');
  assert.match(p.zonas()[0], /^Para 5 a 19 personas/, 'siguen mientras se tipea');
  assert.strictEqual(p.win.sessionStorage.getItem('lausof.personas'), null, 'todavía no quedó');
  p.r.avanzar(700);
  assert.strictEqual(p.win.sessionStorage.getItem('lausof.personas'), '7');
  p.tipear('3');
  p.tecla(p.campo(), 'Enter');
  assert.strictEqual(p.win.sessionStorage.getItem('lausof.personas'), '3');
  for (const malo of ['', '0', 'abc']) {
    p.tipear(malo);
    p.salir();
    assert.strictEqual(p.campo().value, '3', `«${malo}» vuelve al último válido`);
    assert.match(p.zonas()[0], /^Para 1 a 4 personas/);
  }
  p.tipear('4b');
  assert.strictEqual(p.campo().value, '4', 'sólo dígitos');
  p.r.avanzar(1000);
  assert.match(p.vivo(), /^4 personas\. /);
});

test('más que el vehículo más grande: «Pedir presupuesto» en la tarjeta y en el encabezado, con la cantidad (3c §4)', async () => {
  const p = await abrir('traslado-salta-cafayate.html', { cat: conCompra() });
  p.tipear('20'); p.salir();
  assert.deepStrictEqual(p.zonas(), Array(3).fill('Para 20 personas Para más de 19 personas, se coordina con Lausof.'));
  const a = p.$('[data-tienda-accion]');
  assert.strictEqual(a.textContent, 'Pedir presupuesto');
  assert.strictEqual(a.className, 'btn btn-presupuesto');
  assert.strictEqual(new URL(a.href).searchParams.get('pasajeros'), '20');
  assert.strictEqual(p.$('[data-tienda-info]').hidden, true, 'sin la línea del vehículo; la zona guarda su alto');
  assert.match(p.$('[data-tienda-cabeza]').textContent, /^Cafayate \(Quebrada de las Conchas\) · para 20 personas Pedir presupuesto$/);
  p.r.avanzar(500);
  assert.strictEqual(p.vivo(), '20 personas. Cafayate (Quebrada de las Conchas): pedir presupuesto. Salta – Cafayate (un tramo): pedir presupuesto. Vuelta a los Valles Calchaquíes (noche en Cafayate o Cachi): pedir presupuesto.');
  p.tipear('19'); p.salir();
  assert.strictEqual(p.$('[data-tienda-accion]').textContent, 'Reservar');
  assert.strictEqual(p.$('[data-tienda-info]').hidden, false);
});

test('sólo pesos: con `monedas` y `aprox` en el catálogo y una moneda guardada de antes, todo en pesos; nada lee ni guarda una moneda (3e §5 A, D13)', async () => {
  const cat = catalogo();
  assert.ok(cat.monedas.length > 0, 'el catálogo de prueba manda monedas (3e §10 Δ8)');
  const escritos = [];
  // Un visitante que eligió USD en la versión con «Ver en» (3d) vuelve.
  const p = await abrir('traslado-salta-cafayate.html', {
    cat,
    antes: (w) => {
      w.localStorage.setItem('lausof.moneda', 'USD');
      const original = w.Storage.prototype.setItem;
      w.Storage.prototype.setItem = function (k, v) { escritos.push(k); return original.call(this, k, v); };
    },
  });
  const sinMoneda = () => {
    const texto = p.$('#precios').textContent + p.$('[data-tienda-cabeza]').textContent;
    assert.doesNotMatch(texto, /Aprox|aproximad|BCRA|USD|EUR|BRL|CLP|Ver en/);
    assert.ok(p.zonas().every((z) => /^Para \d+ a \d+ personas ARS [\d.]+ Precio sin impuestos nacionales: ARS [\d.]+/.test(z)), p.zonas().join(' | '));
    assert.strictEqual(p.$$('[data-tienda-moneda], [data-tienda-nota], .tienda-aprox, input[type="radio"]').length, 0, 'sin chips, sin nota, sin «Aprox.»');
    assert.ok(p.enlaces().every((u) => !u.searchParams.has('moneda')), 'sin moneda en el enlace');
    assert.ok(!p.doc.documentElement.hasAttribute('data-moneda'));
  };
  sinMoneda();
  p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas());
  sinMoneda();
  p.r.avanzar(500);
  assert.doesNotMatch(p.vivo(), /aproximad|USD|EUR|BRL/);
  assert.deepStrictEqual(escritos.filter((k) => k !== 'lausof.personas'), [], 'sólo se guardan las personas');
  assert.strictEqual(p.win.localStorage.getItem('lausof.moneda'), 'USD', 'la de antes ni se lee ni se toca');
});

test('las personas vuelven en la sesión y no se anuncian al cargar', async () => {
  const p = await abrir('traslado-salta-cafayate.html', { antes: (w) => w.sessionStorage.setItem('lausof.personas', '6') });
  assert.strictEqual(p.campo().value, '6');
  assert.match(p.zonas()[0], /^Para 5 a 19 personas ARS 102\.000/);
  assert.strictEqual(p.vivo(), '', 'tampoco se anuncia lo que vino guardado');
});

test('si el almacenamiento falla (modo privado, sitio bloqueado): 2 personas y la vitrina funciona igual', async () => {
  const p = await abrir('traslado-salta-cafayate.html', {
    antes: (w) => {
      for (const cual of ['localStorage', 'sessionStorage']) Object.defineProperty(w, cual, { configurable: true, get() { throw new Error('bloqueado'); } });
    },
  });
  assert.strictEqual(p.campo().value, '2');
  p.clic(p.mas());
  assert.strictEqual(p.campo().value, '3');
  assert.match(p.zonas()[0], /^Para 1 a 4 personas ARS 101\.000 /);
});

test('el catálogo no responde: el estado de error con WhatsApp, sin compra armada y sin contador (3c §5)', async () => {
  const p = await abrir('traslado-salta-cafayate.html', { cat: null });
  const error = p.$('.tienda-error');
  assert.ok(error);
  assert.match(error.textContent, /Los precios no se pudieron mostrar en este momento\./);
  assert.strictEqual(error.querySelector('.btn-reservar'), null, 'sin catálogo no hay dirección de compra');
  assert.strictEqual(new URL(error.querySelector('.btn-wa').href).host, 'wa.me');
  assert.strictEqual(p.$('[data-tienda-controles]').hidden, true);
  assert.strictEqual(p.$('[data-tienda-cabeza]').hidden, true);
  assert.strictEqual(p.$('[data-tienda-ir]').textContent, 'Ver opciones y reservar');
  assert.strictEqual(p.vivo(), 'Los precios no se pudieron mostrar en este momento.', 'el lector también lo oye');
});

test('un catálogo de producción en la demo: ningún monto, ni contador, ni PRUEBA (precios-host.js, 3b G10)', async () => {
  const cat = catalogo();
  cat.demo = false;
  // Con la dirección que ya le puso demo/catalogo.mjs (tests/catalogo-copia.test.js).
  const p = await abrir('traslado-salta-cafayate.html', { cat });
  assert.doesNotMatch(p.$('#precios').textContent.replace(p.$('#precios-h2 [data-tienda-chip]').textContent, ''), /ARS \d|PRUEBA/);
  assert.ok(!p.$('#precios-h2 [data-tienda-chip]').hasAttribute('data-visible'), 'el chip queda invisible');
  assert.strictEqual(p.$('[data-tienda-controles]').hidden, true);
  assert.ok(p.$$('[data-tienda-accion]').every((a) => a.textContent === 'Reservar'));
});

test('el hub: un contador bajo la bajada mueve las seis tarjetas; el valor sigue a la página del destino (3c §3)', async () => {
  const p = await abrir('en/tours-and-transfers.html');
  assert.strictEqual(p.$('#routes h2').textContent, 'Destinations TEST PRICES');
  assert.strictEqual(p.$$('[data-tienda-hub]:not([hidden])').length, 6);
  assert.ok(p.zonas().every((z) => z.startsWith('For 1 to 4 people ARS ')));
  p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas());
  assert.ok(p.zonas().every((z) => z.startsWith('For 5 to 19 people ARS ')));
  p.r.avanzar(500);
  assert.match(p.vivo(), /^6 people\. Cafayate \(Quebrada de las Conchas\): ARS 102\.000, ARS 17\.000 per person\. .+\. .+\. And 3 more prices in this section\.$/);
  // La tarjeta del hub conserva su foto, su texto y su enlace a la página.
  assert.ok(p.$('.card.circuito .ruta-link[href="/en/salta-to-cafayate-transfer.html"]'));
  const guardadas = p.win.sessionStorage.getItem('lausof.personas');
  const destino = await abrir('traslado-salta-cafayate.html', { antes: (w) => w.sessionStorage.setItem('lausof.personas', guardadas) });
  assert.strictEqual(destino.campo().value, '6');
});

test('la página del evento: el por día por tramo y el presupuesto del evento; arriba de 19 los dos son presupuesto (3c §8)', async () => {
  const p = await abrir('traslado-serenata-a-cafayate.html', { cat: conCompra() });
  assert.deepStrictEqual(p.zonas(), ['Para 1 a 4 personas ARS 2.301.000 por día Precio sin impuestos nacionales: ARS 2.082.353', 'Precio a medida del viaje.']);
  assert.strictEqual(p.$('[data-tienda-info]').textContent, 'En 4x4 con chofer. Hasta 250 km por día.');
  p.tipear('25'); p.salir();
  assert.deepStrictEqual(p.$$('[data-tienda-accion]').map((a) => a.textContent), ['Pedir presupuesto', 'Pedir presupuesto']);
  assert.ok(p.enlaces().every((u) => u.searchParams.get('pasajeros') === '25'));
  p.r.avanzar(500);
  assert.strictEqual(p.vivo(), '25 personas. Vehículo con chofer a disposición (día, hasta 250 km): pedir presupuesto.', 'la tarjeta a medida no se nombra');
});

test('sin compra en el catálogo (`reservar: null`, 18/11): «Reservar» y «Pedir presupuesto» abren el chat al cargar y después de cada cambio', async () => {
  const cat = catalogo();
  // Un servicio con compra y los demás sin: cada botón sigue a su servicio.
  cat.servicios.find((s) => s.clave === 'tr_cafayate').reservar = `${SITIO}/lausof/reservar?servicio=tr_cafayate&idioma=es`;
  const p = await abrir('traslado-salta-cafayate.html', { cat });
  const botones = () => p.$$('[data-tienda-accion]');
  const esChat = (a) => new URL(a.href).host === 'wa.me' && a.target === '_blank' && a.rel === 'noopener' && a.hasAttribute('data-asistente-abrir');
  const esCompra = (a) => new URL(a.href).pathname === '/lausof/reservar' && !a.hasAttribute('target') && !a.hasAttribute('rel') && !a.hasAttribute('data-asistente-abrir');
  const ver = (n) => {
    const [caf, tr, valles] = botones();
    assert.ok(esChat(caf) && esChat(valles), `n=${n}: sin compra, el chat`);
    assert.ok(esCompra(tr), `n=${n}: con compra, la compra`);
    assert.strictEqual(new URL(tr.href).searchParams.get('pasajeros'), String(n));
    assert.strictEqual(new URL(caf.href).href, new URL(p.$('.wa-bar .btn-wa').href).href, 'el mismo WhatsApp de la barra de la página');
  };
  ver(2);
  p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas());
  ver(5);
  p.tipear('20'); p.salir();
  ver(20);
  assert.deepStrictEqual(botones().map((a) => a.textContent), Array(3).fill('Pedir presupuesto'));
  // «o armarlo en el chat» sólo donde el botón no abre ya el chat.
  assert.deepStrictEqual(p.$$('[data-tienda-tarjeta] .tienda-chat').map((a) => a.hidden), [true, false, true]);
  assert.ok(esChat(p.$('[data-tienda-cabeza] a')), 'el presupuesto del encabezado también');
  p.tipear('3'); p.salir();
  ver(3);
  assert.deepStrictEqual(p.$$('[data-tienda-tarjeta] .tienda-chat').map((a) => a.hidden), [true, true, true]);
  // Sin chat en la página: WhatsApp, sin el enganche del chat.
  const sin = await abrir('traslado-salta-cafayate.html', { perfil: perfilDemo({ clave: null }) });
  assert.ok(sin.$$('[data-tienda-accion]').every((a) => new URL(a.href).host === 'wa.me' && a.target === '_blank' && !a.hasAttribute('data-asistente-abrir')));
  assert.strictEqual(sin.$$('[data-asistente-abrir]').length, 0);
});

test('`enlaces.privacidad` en null, vacío o ausente (Apacheta, 03/12): la vitrina se dibuja igual, en es/en/pt, sin un enlace muerto', async () => {
  const conPrivacidad = (valor) => { const cat = catalogo(); cat.enlaces.privacidad = valor; return cat; };
  const sinClave = () => { const cat = catalogo(); delete cat.enlaces.privacidad; return cat; };
  const sinEnlaces = () => { const cat = catalogo(); delete cat.enlaces; return cat; };
  for (const archivo of ['traslado-salta-cafayate.html', 'en/salta-to-cafayate-transfer.html', 'pt/traslado-salta-cafayate.html']) {
    const base = await abrir(archivo, { cat: conPrivacidad(`${SITIO}/lausof/privacidad`) });
    const cuerpo = base.doc.body.innerHTML;
    assert.ok(base.zonas().some(Boolean), `${archivo}: la vitrina dibujó precios`);
    for (const [que, cat] of [['null', conPrivacidad(null)], ['vacío', conPrivacidad('')], ['sin la clave', sinClave()], ['sin enlaces', sinEnlaces()]]) {
      const p = await abrir(archivo, { cat });
      assert.strictEqual(p.doc.body.innerHTML, cuerpo, `${archivo}, privacidad ${que}: la página cambió`);
      assert.ok(p.$$('a').every((a) => { const h = a.getAttribute('href'); return h && h !== 'null' && h !== 'undefined'; }), `${archivo}, ${que}: un enlace muerto`);
    }
  }
});

test('el catálogo se pide en el idioma de la página, y los nombres y vehículos se muestran como llegan', async () => {
  for (const [archivo, idioma] of [['traslado-salta-cafayate.html', 'es'], ['en/salta-to-cafayate-transfer.html', 'en'], ['pt/traslado-salta-cafayate.html', 'pt']]) {
    const p = await abrir(archivo);
    assert.deepStrictEqual(p.pedidos, [`${SITIO}/api/publico/lausof/catalogo?idioma=${idioma}`], archivo);
  }
  // Lo que manda el catálogo en inglés (GET ?idioma=en, 18/11): el nombre y el vehículo en inglés.
  const cat = catalogo();
  const tr = cat.servicios.find((s) => s.clave === 'tr_cafayate');
  tr.nombre = 'Salta – Cafayate (one way)';
  tr.precio.tramos[1].vehiculo = 'minibus';
  const p = await abrir('en/salta-to-cafayate-transfer.html', { cat });
  assert.strictEqual(p.$$('[data-tienda-tarjeta] h3')[1].textContent, 'Salta – Cafayate (one way)');
  p.tipear('6'); p.salir();
  assert.strictEqual(p.$$('[data-tienda-info]')[1].textContent, 'By minibus with a driver.');
  assert.strictEqual(p.$('#precios-h2').firstChild.textContent.trim(), 'Salta to Cafayate', 'el título del bloque es de la página, no del catálogo');
});

test('en inglés: los mismos controles con sus palabras', async () => {
  const p = await abrir('en/salta-to-cafayate-transfer.html');
  assert.strictEqual(p.campo().getAttribute('aria-valuetext'), '2 people');
  p.clic(p.menos());
  assert.strictEqual(p.campo().getAttribute('aria-valuetext'), '1 person');
  assert.doesNotMatch(p.zonas().join(' '), /Approx|USD|EUR/);
  p.r.avanzar(500);
  assert.match(p.vivo(), /^1 person\. /);
});

/* ---- lo que el chat sabe de la tarjeta (contrato vitrina → chat v1 de Apacheta) ---- */

/**
 * Lo que el boton.js de Apacheta lee al hacer clic (rama lane/demo-contexto-contrato,
 * src/lib/asistente/pagina.ts, `deElemento`): en `document`, el `closest('[data-asistente-abrir]')`
 * del clic y sus cinco `data-asistente-<campo>`, en ese momento. Acá se escucha igual.
 */
const CAMPOS = ['v', 'servicio', 'pasajeros', 'fecha', 'idioma'];
function escucharComoElChat(p) {
  const leidos = [];
  p.doc.addEventListener('click', (ev) => {
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-asistente-abrir]') : null;
    if (!el) return;
    ev.preventDefault();
    const c = {};
    for (const k of CAMPOS) { const x = el.getAttribute(`data-asistente-${k}`); if (x !== null) c[k] = x; }
    leidos.push(c);
  });
  return leidos;
}
const contextoDe = (a) => Object.fromEntries(CAMPOS.filter((k) => a.hasAttribute(`data-asistente-${k}`)).map((k) => [k, a.getAttribute(`data-asistente-${k}`)]));

test('chat con contexto: al hacer clic, el chat lee la clave, las personas del contador (también después de cambiarlas) y el idioma de la página; en es/en/pt', async () => {
  for (const [archivo, idioma] of [['traslado-salta-cafayate.html', 'es'], ['en/salta-to-cafayate-transfer.html', 'en'], ['pt/traslado-salta-cafayate.html', 'pt']]) {
    const p = await abrir(archivo);
    // El <html lang> que el chat usa si falta el atributo (boton.js toma las dos primeras letras: «es-AR» → es).
    assert.strictEqual(p.doc.documentElement.lang.slice(0, 2).toLowerCase(), idioma, archivo);
    const leidos = escucharComoElChat(p);
    const botones = () => p.$$('[data-tienda-accion]');
    const claves = ['cafayate', 'tr_cafayate', 'valles_2d'];
    assert.deepStrictEqual(botones().map(contextoDe), claves.map((servicio) => ({ v: '1', servicio, pasajeros: '2', idioma })), archivo);
    p.clic(p.mas()); p.clic(p.mas()); p.clic(p.mas());
    p.clic(botones()[1]);
    assert.deepStrictEqual(leidos.pop(), { v: '1', servicio: 'tr_cafayate', pasajeros: '5', idioma }, `${archivo}: el clic lee las 5 personas nuevas`);
    // Tipeado, y pasado el máximo («coordinar»): «Pedir presupuesto» con las personas que eligió.
    p.tipear('20'); p.salir();
    assert.ok(botones().every((a) => a.className === 'btn btn-presupuesto'));
    p.clic(botones()[0]);
    assert.deepStrictEqual(leidos.pop(), { v: '1', servicio: 'cafayate', pasajeros: '20', idioma });
    p.clic(p.$('[data-tienda-cabeza] a'));
    assert.deepStrictEqual(leidos.pop(), { v: '1', servicio: 'cafayate', pasajeros: '20', idioma }, 'el presupuesto del encabezado');
    // Mientras se tipea (antes de los 700 ms) el botón ya sigue al número.
    p.tipear('7');
    assert.ok(botones().every((a) => a.getAttribute('data-asistente-pasajeros') === '7'));
    assert.strictEqual(p.$$('[data-asistente-fecha]').length, 0, 'la vitrina no elige día: ninguna fecha');
    assert.strictEqual(p.pedidos.length, 1, 'ningún pedido nuevo');
  }
});

test('chat con contexto: con compra, el botón no lleva nada del chat y «o armarlo en el chat» lleva el contexto y sigue al contador', async () => {
  const p = await abrir('traslado-salta-cafayate.html', { cat: conCompra() });
  const leidos = escucharComoElChat(p);
  assert.ok(p.$$('[data-tienda-accion]').every((a) => CAMPOS.every((k) => !a.hasAttribute(`data-asistente-${k}`)) && !a.hasAttribute('data-asistente-abrir')));
  p.tipear('25'); p.salir();
  const aparte = p.$$('[data-tienda-tarjeta] .tienda-chat');
  assert.deepStrictEqual(aparte.map((a) => a.hidden), [false, false, false]);
  assert.deepStrictEqual(aparte.map(contextoDe), ['cafayate', 'tr_cafayate', 'valles_2d'].map((servicio) => ({ v: '1', servicio, pasajeros: '25', idioma: 'es' })));
  p.clic(aparte[2]);
  assert.deepStrictEqual(leidos.pop(), { v: '1', servicio: 'valles_2d', pasajeros: '25', idioma: 'es' });
  // El renglón «¿Otro recorrido?» no es de una tarjeta: sólo el idioma.
  assert.deepStrictEqual(contextoDe(p.$('[data-tienda-mas] .tienda-chat')), { v: '1', idioma: 'es' });
});

test('chat con contexto: el hub lleva cada destino y sus personas; sin contador visible, sin personas; sin chat, ningún atributo', async () => {
  const hub = await abrir('en/tours-and-transfers.html');
  const botones = () => hub.$$('[data-tienda-hub]:not([hidden]) [data-tienda-accion]');
  assert.deepStrictEqual(botones().map((a) => a.getAttribute('data-asistente-servicio')), ['cafayate', 'cachi', 'quebrada', 'salinas_purma', 'iruya_2d', 'sac_viaducto']);
  hub.clic(hub.mas());
  assert.ok(botones().every((a) => a.getAttribute('data-asistente-pasajeros') === '3' && a.getAttribute('data-asistente-idioma') === 'en'));
  // Un catálogo de producción en la demo: sin montos ni contador, así que sin personas elegidas.
  const cat = catalogo();
  cat.demo = false;
  // Con la dirección que ya le puso demo/catalogo.mjs (tests/catalogo-copia.test.js).
  const sinPrecios = await abrir('traslado-salta-cafayate.html', { cat });
  assert.strictEqual(sinPrecios.$('[data-tienda-controles]').hidden, true);
  assert.deepStrictEqual(sinPrecios.$$('[data-tienda-accion]').map(contextoDe), ['cafayate', 'tr_cafayate', 'valles_2d'].map((servicio) => ({ v: '1', servicio, idioma: 'es' })));
  // Sólo «Precio a medida» (Uyuni → Salta): el contador se oculta; el botón lleva el servicio.
  const uyuni = await abrir('traslado-uyuni-salta.html');
  assert.deepStrictEqual(uyuni.$$('[data-tienda-accion]').map(contextoDe), [{ v: '1', servicio: 'uyuni_vuelta', idioma: 'es' }]);
  // Sin chat en la página: WhatsApp de siempre, ningún data-asistente-*.
  const sin = await abrir('traslado-salta-cafayate.html', { perfil: perfilDemo({ clave: null }) });
  sin.tipear('25'); sin.salir();
  assert.strictEqual(sin.doc.body.innerHTML.match(/data-asistente-(?!servicios=)/g), null);
});

/* ---- la copia con las reservas de producción de Foursa (28/12/2026) ------- */

const abrirFoursa = async (archivo, cambiar = () => {}, mas = {}) => {
  const { PERFILES } = await import('../scripts/entorno.mjs');
  const perfil = structuredClone(PERFILES.foursa);
  const cat = catalogo();
  cat.demo = false;
  // Con la dirección que ya le puso demo/catalogo.mjs (tests/catalogo-copia.test.js).
  for (const s of cat.servicios) s.reservar = `${perfil.tienda.sitio}/empresa-inventada/reservar?servicio=${s.clave}&idioma=es`;
  cambiar(cat, perfil);
  return abrir(archivo, { cat, perfil, ...mas });
};

test('foursa: precios y «Reservar» del catálogo que llega por la misma dirección, sin chat', async () => {
  const p = await abrirFoursa('traslado-salta-cafayate.html');
  assert.strictEqual(p.pedidos[0], '/api/publico/foursa/catalogo?idioma=es');
  assert.strictEqual(p.opcionesPedido[0].credentials, 'same-origin', 'la puerta pide la cookie');
  const botones = p.$$('[data-tienda-accion]');
  assert.deepStrictEqual(botones.map((a) => a.textContent), Array(3).fill('Reservar'));
  for (const a of botones) {
    const u = new URL(a.href);
    assert.strictEqual(u.origin + u.pathname, 'https://getapacheta.com/empresa-inventada/reservar');
    assert.deepStrictEqual([...u.searchParams.keys()], ['servicio', 'idioma', 'pasajeros', 'desde']);
  }
  assert.strictEqual(p.$$('.tienda-total').length, 4, 'el del encabezado y las tres tarjetas');
  assert.strictEqual(p.$$('[data-asistente-abrir], .tienda-chat, .tienda-chip').length, 0);
  assert.doesNotMatch(p.$('#precios').textContent, /chat|prueba/i);
  // Control en rojo: un catálogo de prueba no muestra ni un monto.
  const prueba = await abrirFoursa('traslado-salta-cafayate.html', (cat) => { cat.demo = true; });
  assert.strictEqual(prueba.$$('.tienda-total').length, 0);
});

test('foursa: un primer pedido del catálogo sin respuesta se corta y se pide de nuevo: precios y «Reservar»; dos sin respuesta, el estado de error', async () => {
  for (const [archivo, n] of [['en/tours-and-transfers.html', 6], ['traslado-salta-cafayate.html', 3]]) {
    const p = await abrirFoursa(archivo, undefined, { colgados: 1 });
    assert.strictEqual(p.pedidos.length, 2, archivo);
    assert.strictEqual(p.opcionesPedido[0].signal.aborted, true, 'el primero queda cortado');
    assert.strictEqual(p.opcionesPedido[1].signal.aborted, false, 'el segundo lleva su propio corte');
    assert.deepStrictEqual(p.$$('[data-tienda-accion]').map((a) => a.textContent), Array(n).fill(archivo.startsWith('en/') ? 'Book' : 'Reservar'), archivo);
    assert.ok(p.zonas().every((z) => /ARS \d/.test(z)), archivo);
    assert.strictEqual(p.$$('.tienda-error').filter((e) => !e.closest('noscript')).length, 0, archivo);
  }
  const caido = await abrirFoursa('traslado-salta-cafayate.html', undefined, { colgados: 2 });
  assert.strictEqual(caido.pedidos.length, 2, 'un solo reintento');
  assert.ok(caido.$('[data-tienda-bloque] .tienda-error'));
});

test('foursa: «Reservar» lleva la página a la que se vuelve, sin la llave, en los tres idiomas; con `volver` apagado, no', async () => {
  const desdes = (p) => [...new Set(p.$$('[data-tienda-accion]').map((a) => new URL(a.href).searchParams.get('desde')))];
  for (const archivo of ['traslado-salta-cafayate.html', 'en/tours-and-transfers.html', 'pt/passeios-e-traslados.html']) {
    const p = await abrirFoursa(archivo, undefined, { antes: (win) => win.history.replaceState(null, '', '?llave=secreta') });
    assert.deepStrictEqual(desdes(p), [`https://lausof-demo-uvhgjf.netlify.app/${archivo}`], archivo);
    const apagado = await abrirFoursa(archivo, (cat, perfil) => { perfil.tienda.volver = false; });
    assert.deepStrictEqual(desdes(apagado), [null], archivo);
  }
});

test('foursa: un servicio a consultar va sin precio ni «Reservar», con WhatsApp, y la página no promete precios', async () => {
  for (const archivo of ['traslado-salta-san-pedro-de-atacama.html', 'viajes-internacionales.html']) {
    const p = await abrirFoursa(archivo, (cat, perfil) => {
      cat.servicios = cat.servicios.filter((s) => s.clave !== 'uyuni_ida');
      perfil.tienda.consultar = ['spa_ida', 'spa_ida_vuelta', 'uyuni_ida'];
    });
    const botones = p.$$('[data-tienda-accion]');
    assert.deepStrictEqual(botones.map((a) => a.textContent), Array(2).fill('Consultar por WhatsApp'), archivo);
    assert.ok(botones.every((a) => new URL(a.href).host === 'wa.me'), archivo);
    assert.strictEqual(p.$$('.tienda-total, [data-tienda-ir], [data-tienda-barra], [data-tienda-controles], .btn-reservar').length, 0, archivo);
    assert.strictEqual(p.$('[data-tienda-kicker]').textContent, 'Presupuesto', archivo);
  }
  // Control en rojo: sin la lista, los mismos servicios muestran precio y compra.
  const sin = await abrirFoursa('traslado-salta-san-pedro-de-atacama.html', (cat, perfil) => { perfil.tienda.consultar = []; });
  assert.deepStrictEqual(sin.$$('[data-tienda-accion]').map((a) => a.textContent), ['Reservar', 'Reservar']);
  // Uyuni, con precio en el catálogo, sigue a consultar en el perfil vigente.
  const uyuni = await abrirFoursa('traslado-salta-uyuni.html');
  assert.deepStrictEqual(uyuni.$$('[data-tienda-accion]').map((a) => a.textContent), ['Consultar por WhatsApp']);
});

test('foursa: los viajes internacionales que se reservan muestran precio, la línea sin impuestos nacionales, «Reservar» y con cuánta anticipación, sin decir «IVA incluido», en cada página que los ofrece; sin montos, la anticipación sigue a la vista', async () => {
  const { PAGINAS } = await import('../scripts/tienda-mapa.mjs');
  const { sinMontos } = await import('../demo/catalogo.mjs');
  const CLAVES = ['spa_ida', 'spa_ida_vuelta'];
  // El neto de estos dos es su total, como en el catálogo vivo.
  const comoVivo = (cat) => {
    for (const s of cat.servicios) if (CLAVES.includes(s.clave)) for (const x of s.precio.tramos) x.neto_texto = x.total_texto;
    return cat;
  };
  const INCLUIDO = /\bIVA\b|\bVAT\b|(impuestos?|tax(es)?|impostos?) (inclu|inclus)|inclu\w* (de )?(impuestos?|tax|impostos?)/i;
  const lista = Object.entries(PAGINAS).filter(([, o]) => o.bloques[0].servicios.some((s) => CLAVES.includes(s.clave)))
    .flatMap(([es, o]) => [es, o.en, o.pt].filter(Boolean));
  assert.strictEqual(lista.length, 5);
  for (const archivo of lista) {
    const p = await abrirFoursa(archivo, comoVivo);
    const tarjetas = p.$$('[data-tienda-tarjeta]').filter((a) => a.querySelector('.tienda-total'));
    assert.deepStrictEqual(tarjetas.map((a) => new URL(a.querySelector('.btn-reservar').href).searchParams.get('servicio')), CLAVES, archivo);
    for (const a of tarjetas) {
      assert.match(a.querySelector('[data-tienda-info]:not([hidden])').textContent, /\b72 (horas|hours)\b/, archivo);
      // La línea que lleva toda tarjeta: acá, el mismo monto que el total.
      assert.match(a.querySelector('.tienda-neto').textContent, /^Precio sin impuestos nacionales\b.*: ARS/, archivo);
      assert.ok(a.querySelector('.tienda-neto').textContent.endsWith(a.querySelector('.tienda-total').textContent.trim()), archivo);
    }
    p.$$('script').forEach((e) => e.remove());
    assert.doesNotMatch(p.$('main').textContent, INCLUIDO, archivo);
    // La lista de respaldo: quedan «Reservar» y el aviso, que dice la anticipación.
    const respaldo = await abrirFoursa(archivo, (cat) => { Object.assign(cat, sinMontos({ ...cat, empresa: { slug: 'foursa', nombre: 'Foursa' } })); });
    assert.strictEqual(respaldo.$$('.tienda-total').length, 0, archivo);
    assert.strictEqual(respaldo.$$('[data-tienda-tarjeta] .btn-reservar').length, 2, archivo);
    assert.match(respaldo.vivo(), /\b72 (horas|hours)\b/, archivo);
  }
});

test('una página sin ningún servicio en el catálogo no deja un botón que lleve a un bloque oculto', async () => {
  const p = await abrirFoursa('traslado-salta-cafayate.html', (cat) => { cat.servicios = cat.servicios.filter((s) => s.clave === 'aeropuerto'); });
  assert.strictEqual(p.$('#precios').hidden, true);
  assert.strictEqual(p.$$('[data-tienda-ir], [data-tienda-barra]').length, 0);
});

test('el tren: la línea que remite al chat sólo va donde hay chat', async () => {
  const info = (p) => p.$('[data-tienda-info]').textContent;
  assert.match(info(await abrir('traslado-tren-a-las-nubes.html')), /se puede coordinar en el chat/);
  assert.doesNotMatch(info(await abrirFoursa('traslado-tren-a-las-nubes.html')), /chat/);
});

test('foursa: con la lista de respaldo (sin montos) cada tarjeta queda con «Reservar», también en turismo', async () => {
  const { sinMontos } = await import('../demo/catalogo.mjs');
  const respaldo = (cat) => { Object.assign(cat, sinMontos({ ...cat, empresa: { slug: 'foursa', nombre: 'Foursa' } })); };
  for (const [archivo, n] of [['en/tours-and-transfers.html', 6], ['traslado-salta-cafayate.html', 3]]) {
    const p = await abrirFoursa(archivo, respaldo);
    const botones = p.$$('[data-tienda-accion]');
    assert.deepStrictEqual(botones.map((a) => a.textContent), Array(n).fill(archivo.startsWith('en/') ? 'Book' : 'Reservar'), archivo);
    assert.ok(botones.every((a) => a.href.startsWith('https://getapacheta.com/empresa-inventada/reservar?servicio=')), archivo);
    assert.strictEqual(p.$$('.tienda-total, .tienda-error').filter((e) => !e.closest('noscript')).length, 0, archivo);
  }
});

test('foursa: sin precios en turismo, un aviso a la vista con WhatsApp, en inglés y portugués; las tarjetas siguen y el foco no se mueve', async () => {
  const { sinMontos } = await import('../demo/catalogo.mjs');
  const respaldo = (cat) => { Object.assign(cat, sinMontos({ ...cat, empresa: { slug: 'foursa', nombre: 'Foursa' } })); };
  const dice = {
    'en/tours-and-transfers.html': ["Prices couldn't be shown right now.", 'Message us on WhatsApp'],
    'pt/passeios-e-traslados.html': ['Não foi possível mostrar os preços agora.', 'Falar pelo WhatsApp'],
  };
  const avisoDe = (p) => p.campo().closest('section').querySelector('[data-tienda-vivo]');
  const revisar = (p, [mensaje, boton], caso) => {
    const aviso = avisoDe(p);
    assert.strictEqual(aviso.querySelector('span')?.textContent, mensaje, caso);
    assert.strictEqual(aviso.querySelector('a').textContent, boton, caso);
    assert.strictEqual(new URL(aviso.querySelector('a').href).host, 'wa.me', caso);
    assert.ok(!aviso.classList.contains('tienda-sr'), `${caso}: a la vista`);
    assert.strictEqual(aviso.getAttribute('aria-live'), 'polite', caso);
    assert.strictEqual(p.doc.activeElement, p.doc.body, `${caso}: el foco no se mueve`);
  };
  for (const [archivo, textos] of Object.entries(dice)) {
    // Ningún pedido contestado: quedan la foto, la línea y el enlace de cada tarjeta.
    const caido = await abrirFoursa(archivo, undefined, { colgados: 2 });
    revisar(caido, textos, `${archivo}, sin catálogo`);
    assert.strictEqual(caido.$$('.card.circuito a.ruta-link').length, 6, archivo);
    // La lista de respaldo: cada tarjeta conserva «Reservar».
    const sinPrecios = await abrirFoursa(archivo, respaldo);
    revisar(sinPrecios, textos, `${archivo}, sin montos`);
    assert.strictEqual(sinPrecios.$$('[data-tienda-hub]:not([hidden]) [data-tienda-accion]').length, 6, archivo);
    // Con precios no hay aviso, tampoco para un grupo que se pide a medida.
    for (const personas of ['2', '60']) {
      const bien = await abrirFoursa(archivo, undefined, { antes: (w) => w.sessionStorage.setItem('lausof.personas', personas) });
      assert.strictEqual(avisoDe(bien).textContent, '', `${archivo}, ${personas} personas`);
    }
  }
  // Una página de destino con la lista de respaldo lleva el mismo aviso.
  revisar(await abrirFoursa('traslado-salta-cafayate.html', respaldo), ['Los precios no se pudieron mostrar en este momento.', 'Consultar por WhatsApp'], 'destino');
});

test('Iruya: la tarjeta que dice «En dos días» ofrece y reserva «Iruya en 2 días», en inglés y portugués', async () => {
  const dice = { 'en/tours-and-transfers.html': null, 'pt/passeios-e-traslados.html': null };
  for (const [archivo, texto] of Object.entries(dice)) {
    // El catálogo vivo trae las dos salidas con otras claves: se cruza por el nombre.
    const p = await abrirFoursa(archivo, (cat, perfil) => {
      const dos = cat.servicios.find((s) => s.clave === 'iruya_2d');
      dos.clave = 'iruya_en_2_dias_noche_en_iruya';
      const uno = structuredClone(dos);
      uno.clave = 'iruya_en_el_dia';
      uno.nombre = 'Iruya en el día';
      for (const s of [dos, uno]) s.reservar = `${perfil.tienda.sitio}/empresa-inventada/reservar?servicio=${s.clave}&idioma=es`;
      cat.servicios.unshift(uno);
    });
    const zona = p.$('[data-tienda-hub="iruya_2d"]');
    assert.strictEqual(new URL(zona.querySelector('[data-tienda-accion]').href).searchParams.get('servicio'), 'iruya_en_2_dias_noche_en_iruya', archivo);
    assert.ok(zona.querySelector('.tienda-total'), archivo);
    if (texto) assert.ok(zona.closest('article').textContent.includes(texto), archivo);
  }
});

/* ---- la lista de turismo.html (scripts/lista.mjs + js/principal.js) ------ */

const principal = require('../js/principal.js');
const tarjetaDe = (p, clave) => p.$(`.tarjeta[data-servicio="${clave}"]`);
// Lo que se lee en el pie de una tarjeta: sólo lo que está a la vista.
const pieDe = (p, clave) => [...tarjetaDe(p, clave).querySelectorAll('.tarjeta__pie > :not([hidden])')]
  .flatMap((e) => (e.matches('a') ? [e.textContent] : [...e.children].map((x) => x.textContent)));
const consultarDe = (p, clave) => tarjetaDe(p, clave).querySelector('a[data-viaje]');
const masPersonas = (p, n) => { for (let i = 0; i < n; i += 1) p.clic(p.$('.personas [data-mas]')); };
// El catálogo de prueba con dos viajes que también se venden compartidos (montos sintéticos).
const conCompartido = (cat) => {
  cat.servicios.find((s) => s.clave === 'cafayate').compartido = { por_persona_texto: 'ARS 100.100', neto_texto: 'ARS 90.588', pasajeros_max: 18 };
  cat.servicios.find((s) => s.clave === 'aeropuerto').compartido = { por_persona_texto: 'ARS 100.200', neto_texto: 'ARS 90.679', pasajeros_max: 19 };
};
const abrirLista = (preparar = conCompartido, opciones = {}) => abrirFoursa('turismo.html', preparar, {
  ...opciones,
  antes: (w) => { if (opciones.antes) opciones.antes(w); principal.iniciar(w.document, w); },
});
const enlaceDe = (p, clave) => new URL(tarjetaDe(p, clave).querySelector('.boton--reservar').href).searchParams;
const pasajerosDe = (p, clave) => enlaceDe(p, clave).get('pasajeros');

test('la lista: un precio por tarjeta, por persona donde se vende compartido y por vehículo en los demás, y sigue al contador', async () => {
  const p = await abrirLista();
  assert.strictEqual(p.$$('.tarjeta[data-servicio]').length, 25);
  assert.deepStrictEqual(pieDe(p, 'cafayate'), ['Compartido, con guía', 'ARS 100.100 por persona', 'Precio sin impuestos nacionales: ARS 90.588', 'Reservar']);
  assert.deepStrictEqual(pieDe(p, 'aeropuerto').slice(0, 2), ['Compartido', 'ARS 100.200 por persona']);
  const deCuatro = pieDe(p, 'tr_cafayate');
  assert.match(deCuatro[0], /^(Camioneta )?4x4, 1 a 4 personas$/i);
  assert.match(deCuatro[1], /^ARS [\d.]+ por vehículo$/);
  assert.strictEqual(pasajerosDe(p, 'cafayate'), '2');

  masPersonas(p, 4);
  assert.match(pieDe(p, 'tr_cafayate')[0], /5 a 19 personas$/);
  assert.notStrictEqual(pieDe(p, 'tr_cafayate')[1], deCuatro[1]);
  assert.strictEqual(pieDe(p, 'cafayate')[1], 'ARS 100.100 por persona', 'el precio por persona no cambia con el grupo');
  assert.strictEqual(pasajerosDe(p, 'cafayate'), '6');

  masPersonas(p, 13); // 19: ya no entra en Compartido (18)
  assert.match(pieDe(p, 'cafayate')[1], /por vehículo$/);
  assert.strictEqual(enlaceDe(p, 'cafayate').get('forma'), 'privado');
  masPersonas(p, 1); // 20: ningún vehículo solo
  for (const clave of ['cafayate', 'tr_cafayate']) assert.deepStrictEqual(pieDe(p, clave), ['Para 20 personas', 'A medida', 'Pedir presupuesto']);
});

test('la lista: «Reservar» lleva la forma del precio que se ve y la fecha elegida', async () => {
  const p = await abrirLista();
  assert.deepStrictEqual([enlaceDe(p, 'cafayate').get('forma'), enlaceDe(p, 'cafayate').has('fecha')], ['compartido', false]);
  assert.strictEqual(enlaceDe(p, 'tr_cafayate').has('forma'), false, 'se vende de una sola forma');
  const fecha = p.$('input[data-fecha]');
  for (const [valor, va] of [['2027-02-08', '2027-02-08'], ['', null]]) {
    fecha.value = valor;
    fecha.dispatchEvent(new p.win.Event('change', { bubbles: true }));
    for (const clave of ['cafayate', 'tr_cafayate']) assert.strictEqual(enlaceDe(p, clave).get('fecha'), va, `${clave} «${valor}»`);
  }
});

test('las tarjetas con el precio por vehículo reservan en Privado un viaje que también se vende compartido', async () => {
  const p = await abrirFoursa('en/tours-and-transfers.html', conCompartido);
  const u = (clave) => new URL(p.$(`[data-tienda-hub="${clave}"] [data-tienda-accion]`).href).searchParams;
  assert.strictEqual(u('cafayate').get('forma'), 'privado');
  assert.strictEqual(u('iruya_2d').has('forma'), false);
});

test('la lista: la cantidad que el visitante eligió en otra página vale al entrar', async () => {
  const p = await abrirLista(conCompartido, { antes: (w) => w.sessionStorage.setItem('lausof.personas', '7') });
  assert.strictEqual(p.$('.personas output').textContent, '7');
  assert.match(pieDe(p, 'tr_cafayate')[0], /5 a 19 personas$/);
});

test('la lista: sin catálogo, sin el visto del host o sin un viaje, queda «Consultar» con su mensaje', async () => {
  const caido = await abrirLista(conCompartido, { colgados: 2 });
  assert.strictEqual(caido.$$('.boton--reservar').length, 0);
  assert.deepStrictEqual(pieDe(caido, 'cafayate'), ['1 a 4 personas, con chofer', 'Camioneta 4x4', 'Consultar']);
  assert.strictEqual(caido.$('.lista__nota').textContent, 'Los precios no se pudieron mostrar en este momento.');
  assert.doesNotMatch(caido.$('main').textContent, /muestra su precio/, 'sin catálogo no se promete el precio');
  assert.match(decodeURIComponent(consultarDe(caido, 'cafayate').href), /Viaje: Cafayate y la Quebrada de las Conchas\nPersonas: 2\n/);

  const falta = await abrirLista((cat) => { conCompartido(cat); cat.servicios = cat.servicios.filter((s) => s.clave !== 'cachi'); });
  assert.strictEqual(pieDe(falta, 'cachi').at(-1), 'Consultar');
  assert.strictEqual(pieDe(falta, 'cafayate').at(-1), 'Reservar');

  const otroEntorno = await abrirLista((cat) => { conCompartido(cat); cat.demo = true; });
  assert.doesNotMatch(otroEntorno.$('main').textContent, /ARS \d/, 'un catálogo de prueba en la copia con precios reales no muestra montos');
});

test('la lista: con la lista de respaldo (sin montos) cada viaje se reserva igual', async () => {
  const { sinMontos } = await import('../demo/catalogo.mjs');
  const p = await abrirLista((cat) => { Object.assign(cat, sinMontos({ ...cat, empresa: { slug: 'foursa', nombre: 'Foursa' } })); });
  assert.deepStrictEqual(pieDe(p, 'cafayate'), ['1 a 4 personas, con chofer', 'Camioneta 4x4', 'Reservar']);
  assert.doesNotMatch(p.$('main').textContent, /ARS \d/);
});

test('la portada en la copia: siete viajes con precio, el Carnaval a consultar y los pasos con la reserva', async () => {
  const abrirInicio = (preparar = conCompartido, opciones = {}) => abrirFoursa('index.html', preparar, { ...opciones, antes: (w) => principal.iniciar(w.document, w) });
  const p = await abrirInicio();
  assert.strictEqual(p.$$('.tarjeta[data-servicio]').length, 7);
  assert.strictEqual(p.$$('.boton--reservar').length, 7);
  assert.deepStrictEqual(pieDe(p, 'cafayate').slice(0, 2), ['Compartido, con guía', 'ARS 100.100 por persona']);
  assert.strictEqual(enlaceDe(p, 'cafayate').get('forma'), 'compartido');
  masPersonas(p, 4);
  assert.match(pieDe(p, 'valles_2d')[0], /5 a 19 personas$/);
  const carnaval = p.$('#carnaval');
  assert.doesNotMatch(carnaval.textContent, /ARS|Reservar/);
  assert.match(decodeURIComponent(carnaval.querySelector('.boton').href), /Carnaval 2027\nPueblo: \nFecha: \nPersonas: 6$/);
  assert.match(p.$('#como-funciona').textContent, /Se reserva en línea\s*Con el precio en pesos argentinos\./);
  assert.match(tarjetaDe(p, 'spa_ida_vuelta').textContent, /La oficina le confirma la fecha\./);

  const caido = await abrirInicio(conCompartido, { colgados: 2 });
  assert.strictEqual(caido.$$('.boton--reservar').length, 0);
  assert.strictEqual(pieDe(caido, 'cafayate').at(-1), 'Consultar');
  assert.strictEqual(caido.$('.lista__nota').textContent, 'Los precios no se pudieron mostrar en este momento.');
  assert.match(caido.$('#como-funciona').textContent, /Llega la cotización\s*Por escrito, para esa ruta y esas fechas\./);
  assert.doesNotMatch(caido.$('main').textContent, /en línea|precio en pesos/, 'sin catálogo no se promete reserva ni precio');
});

test('www: los 25 viajes sin precio ni reserva; el filtro, las anclas y los mensajes con viaje, personas y fecha', () => {
  const html = paginas['turismo.html'];
  assert.doesNotMatch(html.slice(html.indexOf('<body')), /ARS|\$ ?\d|tienda|reservar\?|getapacheta|>Reservar</, 'www no muestra precios ni reserva');
  const { window: win } = new JSDOM(html, { url: 'https://www.lausof.com/turismo.html' });
  const doc = win.document;
  const todos = (s) => [...doc.querySelectorAll(s)];
  const visibles = () => todos('.tarjeta[data-servicio]').filter((t) => !t.closest('[hidden]'));
  assert.strictEqual(visibles().length, 25, 'sin JavaScript');
  assert.strictEqual(todos('a[data-viaje]').length, 25);
  win.scrollTo = () => {};
  win.HTMLElement.prototype.scrollIntoView = () => {};
  principal.iniciar(doc, win);
  const clic = (el) => el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
  const cambiar = (el, v) => { el.value = v; el.dispatchEvent(new win.Event('change', { bubbles: true })); };

  clic(doc.querySelector('[data-filtro="traslados"]'));
  assert.strictEqual(visibles().length, 7);
  assert.strictEqual(doc.querySelector('[data-cuenta]').textContent, '7 viajes');
  assert.strictEqual(doc.querySelector('[data-filtro="traslados"]').getAttribute('aria-pressed'), 'true');
  cambiar(doc.querySelector('[data-filtro-zona]'), 'chile');
  assert.strictEqual(visibles().length, 0);
  assert.strictEqual(doc.querySelector('[data-vacio]').hidden, false);
  clic(doc.querySelector('[data-ver-todo]'));
  assert.strictEqual(visibles().length, 25);

  // «Ver la opción con una noche» lleva a una tarjeta que el filtro había escondido; «Grupos y eventos» abre su plegado.
  clic(doc.querySelector('[data-filtro="dia"]'));
  clic(doc.querySelector('a[href="/turismo.html#iruya-noche"]'));
  assert.ok(visibles().includes(doc.getElementById('iruya-noche')));
  clic(doc.querySelector('nav a[href="/turismo.html#eventos"]'));
  assert.strictEqual(doc.getElementById('eventos').open, true);

  for (let i = 0; i < 6; i += 1) clic(doc.querySelector('.personas [data-mas]'));
  cambiar(doc.querySelector('[data-fecha]'), '2027-02-08');
  const mensajes = todos('a[data-viaje]').map((a) => decodeURIComponent(new URL(a.href).search.slice('?text='.length)));
  assert.strictEqual(new Set(mensajes).size, 25, 'cada viaje, su mensaje');
  for (const m of mensajes) assert.match(m, /^Hola Lausof, quiero consultar este viaje\.\nViaje: .+\nPersonas: 8\nFecha: 08\/02\/2027$/);
  for (const t of todos('[data-p="vehiculo"]')) assert.strictEqual(t.textContent, 'Combi');
  assert.match(decodeURIComponent(doc.querySelector('.nav-cta').href), /Fecha: 08\/02\/2027\nPasajeros: 8\n/);
});

test('un enlace con data-mensaje toma el texto nuevo cuando la página avisa, con las personas y la fecha puestas', () => {
  const { window: win } = new JSDOM('<div class="personas"><button data-menos></button><output></output><button data-mas></button></div><input type="date" data-fecha><a data-viaje href="https://wa.me/5493875269009?text=Viaje%3A%20Uno%0APersonas%3A%20%0AFecha%3A%20">Consultar</a>', { url: 'https://www.lausof.com/' });
  const doc = win.document;
  principal.iniciar(doc, win);
  const a = doc.querySelector('a');
  const mensaje = () => decodeURIComponent(a.getAttribute('href').split('?text=')[1]);
  assert.strictEqual(mensaje(), 'Viaje: Uno\nPersonas: 2\nFecha: todavía sin fecha');
  a.setAttribute('data-mensaje', 'Viaje: Dos & más\nPersonas: \nFecha: ');
  doc.dispatchEvent(new win.Event('lausof:mensaje'));
  assert.strictEqual(mensaje(), 'Viaje: Dos & más\nPersonas: 2\nFecha: todavía sin fecha');
  doc.querySelector('[data-mas]').click();
  assert.strictEqual(mensaje(), 'Viaje: Dos & más\nPersonas: 3\nFecha: todavía sin fecha', 'el contador sigue mandando sobre el texto nuevo');
});
