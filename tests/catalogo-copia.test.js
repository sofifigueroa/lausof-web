// El catálogo de la copia con las reservas de Foursa (demo/catalogo.mjs): una
// lectura sirve a todos 5 minutos y ninguna falla de Apacheta deja las tarjetas
// vacías. Con reloj, almacén y respuestas propios: sin red y sin esperas.
// Los montos son sintéticos.
'use strict';

const test = require('node:test');
const assert = require('node:assert');

const modulo = import('../demo/catalogo.mjs');
const MIN = 60 * 1000;
const HORA = 60 * MIN;

const bueno = (total = '101', huella = 'a') => ({
  ok: true, demo: false, empresa: { slug: 'foursa', nombre: 'Foursa', logo: 'x' }, tarifario: { version: 'prueba', huella }, textos: { neto: 'n' }, enlaces: { cancelar: null },
  servicios: [
    { id: '1', clave: 'a', nombre: 'A', descripcion: null, precio: { desde: total, tramos: [{ pasajeros_min: 1, total }] }, reservar: 'https://getapacheta.com/foursa/reservar?servicio=a' },
    { id: '2', clave: 'b', nombre: 'B', descripcion: null, precio: null, reservar: null },
  ],
});
const responde = (cuerpo, status = 200) => async () => Response.json(cuerpo, { status });

/** Una copia con su reloj y su almacén; `apacheta` es lo que contesta el servidor de Apacheta. */
async function copia({ almacenRoto = false, colgado = [] } = {}) {
  const { responder, sinMontos } = await modulo;
  const direcciones = { a: 'https://getapacheta.com/inventada/reservar?servicio=a' };
  const entradas = new Map();
  const nunca = new Promise(() => {});
  const c = {
    t: Date.parse('2026-12-28T12:00:00Z'),
    pedidos: [],
    apacheta: responde(bueno()),
    entradas,
    escrituras: [],
    // Como la Cache API: una entrada vencida (max-age) no se devuelve.
    almacen: {
      async match(clave) {
        if (almacenRoto) throw new Error('sin almacén');
        if (colgado.includes('leer')) return nunca;
        const e = entradas.get(clave);
        return e && c.t < e.vence ? new Response(e.texto) : undefined;
      },
      async put(clave, r) {
        if (almacenRoto) throw new Error('sin almacén');
        if (colgado.includes('guardar')) return nunca;
        if (c.demoraAlGuardar) await new Promise((listo) => { setTimeout(listo, c.demoraAlGuardar); });
        const [, s] = r.headers.get('cache-control').match(/^max-age=(\d+)$/);
        entradas.set(clave, { texto: await r.text(), vence: c.t + Number(s) * 1000 });
      },
    },
    base: Object.fromEntries(['es', 'en', 'pt'].map((i) => [i, sinMontos(bueno())])),
    async pedir(url, opciones) { c.pedidos.push({ url, opciones }); return c.apacheta(url, opciones); },
    async abrir(ruta = '/api/publico/foursa/catalogo?idioma=es', init) {
      const r = await responder(new Request(`https://copia.example${ruta}`, init), { base: c.base, direcciones, almacen: colgado.includes('abrir') ? nunca : c.almacen, seguir: (p) => c.escrituras.push(p), pedir: c.pedir, ahora: () => c.t });
      const texto = await r.text();
      // Lo que Netlify termina después de responder; con el almacén colgado no se espera.
      if (!colgado.length) await Promise.all(c.escrituras.splice(0));
      return { status: r.status, estado: r.headers.get('x-catalogo'), cabeceras: r.headers, json: texto ? JSON.parse(texto) : null };
    },
  };
  return c;
}
const total = (r) => r.json.servicios[0].precio.tramos[0]?.total;

test('una lectura sirve a todos durante 5 minutos; después se vuelve a leer', async () => {
  const c = await copia();
  assert.strictEqual((await c.abrir()).estado, 'vivo');
  c.apacheta = responde(bueno('102', 'b'));
  for (let i = 0; i < 100; i += 1) {
    c.t += 2900; // 100 aperturas en 4 min 50 s
    const r = await c.abrir();
    assert.deepStrictEqual([r.estado, total(r)], ['guardado', '101']);
  }
  assert.strictEqual(c.pedidos.length, 1, 'cien aperturas, una lectura');
  c.t += 15000;
  const r = await c.abrir();
  assert.deepStrictEqual([r.estado, total(r), c.pedidos.length], ['vivo', '102', 2]);
});

test('dos horas de oficina, 20 aperturas por minuto en los tres idiomas: nunca más de 60 lecturas en 10 minutos, tampoco con Apacheta caída', async () => {
  for (const apacheta of [responde(bueno()), responde({}, 429)]) {
    const c = await copia();
    c.apacheta = apacheta;
    const horas = [];
    c.pedir = async (url) => { horas.push(c.t); return c.apacheta(url); };
    for (let i = 0; i < 2400; i += 1) { c.t += 3000; await c.abrir(`/api/publico/foursa/catalogo?idioma=${['es', 'en', 'pt'][i % 3]}`); }
    const peor = Math.max(...horas.map((h) => horas.filter((x) => x >= h && x < h + 10 * MIN).length));
    assert.ok(peor <= 18, `${peor} lecturas en 10 minutos`);
  }
});

test('ninguna falla pisa lo último bueno: 429, 500, demora, texto que no es JSON, catálogo de prueba, otra empresa, vacío o sin versión', async () => {
  const fallas = {
    429: responde(bueno('999'), 429), // con un catálogo entero en el cuerpo: manda el estado
    500: responde(bueno('999'), 500),
    redireccion: async () => new Response(null, { status: 307, headers: { location: '/ingresar' } }),
    demora: async () => { throw new DOMException('tarde', 'TimeoutError'); },
    'no es JSON': async () => new Response('<html>'),
    prueba: responde({ ...bueno('999'), demo: true }),
    'otra empresa': responde({ ...bueno('999'), empresa: { slug: 'lausof' } }),
    vacio: responde({ ...bueno(), servicios: [] }),
    'sin version': responde({ ...bueno('999'), tarifario: null }),
  };
  for (const [nombre, falla] of Object.entries(fallas)) {
    const c = await copia();
    await c.abrir();
    c.apacheta = falla;
    c.t += 6 * MIN;
    let r = await c.abrir();
    assert.deepStrictEqual([r.status, r.estado, total(r)], [200, 'anterior', '101'], nombre);
    // En los 2 minutos que siguen no se vuelve a pedir.
    c.t += MIN;
    r = await c.abrir();
    assert.deepStrictEqual([r.estado, total(r), c.pedidos.length], ['anterior', '101', 2], nombre);
    // Cuando Apacheta vuelve, su respuesta es la que vale.
    c.apacheta = responde(bueno('103', 'c'));
    c.t += 2 * MIN;
    r = await c.abrir();
    assert.deepStrictEqual([r.estado, total(r)], ['vivo', '103'], nombre);
  }
});

test('lo último bueno deja de mostrar montos a las 24 horas, o si ya se vio otra versión de los precios', async () => {
  const c = await copia();
  await c.abrir();
  c.apacheta = responde({}, 500);
  c.t += 24 * HORA - MIN;
  assert.strictEqual((await c.abrir()).estado, 'anterior');
  c.t += 2 * MIN;
  let r = await c.abrir();
  assert.deepStrictEqual([r.estado, total(r), r.json.servicios[0].reservar], ['respaldo', undefined, 'https://getapacheta.com/inventada/reservar?servicio=a']);
  // El inglés leyó la lista nueva; el castellano falla y lo suyo es de la anterior.
  const d = await copia();
  await d.abrir();
  d.t += 6 * MIN;
  d.apacheta = async (url) => (url.endsWith('=en') ? Response.json(bueno('202', 'b')) : Response.json({}, { status: 500 }));
  await d.abrir('/api/publico/foursa/catalogo?idioma=en');
  r = await d.abrir();
  assert.deepStrictEqual([r.estado, total(r), r.json.servicios[0].reservar], ['sin-montos', undefined, 'https://getapacheta.com/inventada/reservar?servicio=a']);
});

test('sin nada guardado y con Apacheta caída: la lista del armado, con «Reservar» y sin montos; nunca vacía ni un error', async () => {
  const c = await copia();
  c.apacheta = responde({}, 429);
  const r = await c.abrir();
  assert.deepStrictEqual([r.status, r.estado], [200, 'respaldo']);
  assert.deepStrictEqual(r.json.servicios.map((s) => [s.nombre, s.precio, s.reservar]), [['A', { tramos: [] }, 'https://getapacheta.com/inventada/reservar?servicio=a'], ['B', null, null]]);
  assert.doesNotMatch(JSON.stringify(r.json), /101/);
});

test('«Reservar» sale siempre con la dirección de la tabla: en vivo, guardado y de respaldo; un servicio que no está queda sin compra, nunca en Foursa', async () => {
  const c = await copia();
  const nuevo = bueno();
  nuevo.servicios.push({ ...nuevo.servicios[0], id: '3', clave: 'c', nombre: 'C', reservar: 'https://getapacheta.com/foursa/reservar?servicio=c' });
  c.apacheta = responde(nuevo);
  const reservar = (r) => [r.estado, ...r.json.servicios.map((s) => s.reservar)];
  const tabla = 'https://getapacheta.com/inventada/reservar?servicio=a';
  assert.deepStrictEqual(reservar(await c.abrir()), ['vivo', tabla, null, null]);
  assert.deepStrictEqual(reservar(await c.abrir()), ['guardado', tabla, null, null]);
  c.apacheta = responde({}, 500);
  assert.deepStrictEqual(reservar(await c.abrir('/api/publico/foursa/catalogo?idioma=en')), ['respaldo', tabla, null]);
});

test('un `null` entre los servicios se saltea, en vivo y sin montos; una lista sólo de `null` no pisa la buena', async () => {
  const { sinMontos } = await modulo;
  const conNulo = (json) => ({ ...json, servicios: [null, ...json.servicios] });
  const c = await copia();
  c.apacheta = responde(conNulo(bueno()));
  const nombres = (r) => [r.estado, ...r.json.servicios.map((s) => s.nombre)];
  assert.deepStrictEqual(nombres(await c.abrir()), ['vivo', 'A', 'B']);
  c.t += 6 * MIN;
  c.apacheta = responde({ ...bueno(), servicios: [null] });
  assert.deepStrictEqual(nombres(await c.abrir()), ['anterior', 'A', 'B']);
  assert.deepStrictEqual(sinMontos(conNulo(bueno())).servicios.map((s) => s.nombre), ['A', 'B']);
});

test('sin almacén: cada apertura lee en vivo, y si falla va el respaldo', async () => {
  const c = await copia({ almacenRoto: true });
  assert.strictEqual((await c.abrir()).estado, 'vivo');
  c.apacheta = responde({}, 500);
  assert.strictEqual((await c.abrir()).estado, 'respaldo');
});

// Sin el límite, estas respuestas no llegan nunca: el plazo del test es el control en rojo.
test('un almacén colgado no retiene la respuesta: la lectura cuenta como vacía y la escritura termina después', { timeout: 10000 }, async () => {
  const { ALMACEN_MAXIMO_MS, TIEMPO_MAXIMO_MS } = await modulo;
  assert.ok(3 * ALMACEN_MAXIMO_MS + TIEMPO_MAXIMO_MS < 8000, 'el peor caso entra en los 8 s de js/tienda.js');
  const casos = [[['guardar'], 0], [['leer'], 2], [['leer', 'guardar'], 2], [['abrir'], 2]]
    .flatMap(([colgado, lecturas]) => [[colgado, lecturas, responde(bueno()), 'vivo'], [colgado, lecturas, responde({}, 500), 'respaldo']]);
  await Promise.all(casos.map(async ([colgado, lecturas, apacheta, estado]) => {
    const c = await copia({ colgado });
    c.apacheta = apacheta;
    const desde = performance.now();
    const r = await c.abrir();
    const ms = performance.now() - desde;
    assert.deepStrictEqual([r.status, r.estado], [200, estado], `${colgado}`);
    assert.ok(ms < lecturas * ALMACEN_MAXIMO_MS + 400, `${colgado}, ${estado}: ${Math.round(ms)} ms`);
    await Promise.all(c.escrituras); // cada escritura colgada también se suelta: no deja la función abierta
  }));
});

test('una escritura más lenta que el plazo de lectura se sostiene hasta que queda guardada, sin demorar la respuesta', async () => {
  const { ALMACEN_MAXIMO_MS } = await modulo;
  const c = await copia({ colgado: ['nada'] }); // abrir() no espera las escrituras
  c.demoraAlGuardar = 2 * ALMACEN_MAXIMO_MS;
  const desde = performance.now();
  assert.strictEqual((await c.abrir()).estado, 'vivo');
  assert.ok(performance.now() - desde < ALMACEN_MAXIMO_MS, 'la respuesta no espera a la escritura');
  assert.strictEqual(c.entradas.size, 0);
  // Netlify corta la función cuando se cumple lo que recibió waitUntil: en ese momento ya tiene que estar todo guardado.
  await Promise.all(c.escrituras);
  assert.strictEqual(c.entradas.size, 3, 'el catálogo, su versión y la pausa');
  c.demoraAlGuardar = 0;
  assert.strictEqual((await c.abrir()).estado, 'guardado');
});

test('una sola dirección, sólo GET, sólo es, en o pt, y nada del visitante viaja a Apacheta', async () => {
  const c = await copia();
  const ruta = '/api/publico/foursa/catalogo';
  assert.strictEqual((await c.abrir(`${ruta}?idioma=es`, { method: 'POST' })).status, 405);
  for (const mala of [ruta, `${ruta}?idioma=fr`, `${ruta}?idioma=es&idioma=en`, `${ruta}?idioma=es&url=https://x.example`, '/api/publico/lausof/catalogo?idioma=es', `${ruta}/../reservar?idioma=es`]) {
    assert.strictEqual((await c.abrir(mala)).status, 400, mala);
  }
  assert.strictEqual(c.pedidos.length, 0);
  const r = await c.abrir(`${ruta}?idioma=pt`, { headers: { cookie: 'lausof_demo=secreta', authorization: 'x', 'x-forwarded-for': '1.2.3.4' } });
  assert.strictEqual(r.estado, 'vivo');
  assert.strictEqual(c.pedidos[0].url, 'https://getapacheta.com/api/publico/foursa/catalogo?idioma=pt');
  assert.deepStrictEqual(c.pedidos[0].opciones.headers, { accept: 'application/json' });
  assert.match(r.cabeceras.get('x-robots-tag'), /noindex/);
});

test('sin la llave, la puerta contesta 401 antes de llegar al catálogo', async () => {
  const { decidir } = await import('../demo/llave.mjs');
  const r = await decidir(new Request('https://copia.example/api/publico/foursa/catalogo?idioma=es'), { llave: 'f'.repeat(64) });
  assert.strictEqual(r.status, 401);
});
