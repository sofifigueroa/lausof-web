// Guardias de la DEMO de la vitrina (3b-diseno-entorno.md §2: G6–G9, G11, G12).
// El armado corre de verdad, con el manifiesto real, sobre una copia del árbol
// sin las fotos (assets/ no cambia nunca y pesa 63 MB), en una carpeta
// temporal. Cada guardia tiene su control en rojo: el mismo armado roto a
// propósito tiene que dar el problema que la guardia promete atrapar.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const raiz = path.join(__dirname, '..');
const importar = (rel) => import(pathToFileURL(path.join(raiz, rel)).href);
const demo = importar('scripts/demo.mjs');
const entorno = importar('scripts/entorno.mjs');
const llave = importar('demo/llave.mjs');

const SHA = 'a'.repeat(40);
const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-test-'));
test.after(() => fs.rmSync(temporal, { recursive: true, force: true }));

// El árbol que el deploy publica (lo rastreado, más lo nuevo sin commitear
// mientras se trabaja), sin assets/.
const rastreados = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: raiz, encoding: 'utf8' })
  .split('\n').filter((rel) => rel && fs.existsSync(path.join(raiz, rel)));
const fotos = rastreados.filter((rel) => rel.startsWith('assets/'));
rastreados.splice(0, rastreados.length, ...rastreados.filter((rel) => !rel.startsWith('assets/')));

let contador = 0;
const copiarArbol = (cambiar) => {
  const dir = path.join(temporal, `origen-${contador += 1}`);
  for (const rel of rastreados) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.copyFileSync(path.join(raiz, rel), path.join(dir, rel));
  }
  // Las fotos van vacías: G13 sólo mira que cada enlace resuelva a un archivo.
  for (const rel of fotos) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), '');
  }
  if (cambiar) cambiar(dir);
  return dir;
};

// armar sin git: copia el origen a <salida>/sitio y aplica el manifiesto.
// `enlaces`: los del catálogo, que armar lee de la red (acá, sin red: null salvo que el test los dé).
// `base`: lo que Apacheta sirve al armar la copia de Foursa (acá, el catálogo sintético de los tests).
const catalogoFoursa = () => {
  const cat = JSON.parse(fs.readFileSync(path.join(__dirname, 'tienda-catalogo-demo.json'), 'utf8'));
  return { ...cat, demo: false, empresa: { slug: 'foursa', nombre: 'Foursa' }, tarifario: { version: 'prueba', huella: 'a' } };
};
const baseFoursa = () => ({ es: catalogoFoursa(), en: catalogoFoursa(), pt: catalogoFoursa() });
const armarDesde = async (origen, { perfil, manifiesto, despues, enlaces = null, base: respaldo = baseFoursa() } = {}) => {
  const d = await demo;
  const salida = path.join(temporal, `salida-${contador += 1}`);
  fs.cpSync(origen, path.join(salida, 'sitio'), { recursive: true });
  const p = perfil || (await entorno).PERFILES.demo;
  await d.aplicarManifiesto({ salida, perfil: p, sha: SHA, ahora: new Date('2026-11-06T12:00:00Z'), manifiesto, enlaces, base: respaldo });
  if (despues) despues(path.join(salida, 'sitio'));
  return { salida, problemas: d.verificarSalida({ salida, origen, perfil: p, manifiesto }) };
};

const editar = (dir, rel, fn) => fs.writeFileSync(path.join(dir, rel), fn(fs.readFileSync(path.join(dir, rel), 'utf8')));

let base;
const armadoBase = async () => {
  if (!base) {
    const origen = copiarArbol();
    base = { origen, ...(await armarDesde(origen)) };
  }
  return base;
};

test('G6–G9: el armado real pasa todas las guardias de la salida', async () => {
  const { problemas, salida } = await armadoBase();
  assert.deepStrictEqual(problemas, []);
  const version = JSON.parse(fs.readFileSync(path.join(salida, 'sitio', 'version-demo.json'), 'utf8'));
  assert.strictEqual(version.sha, SHA);
  assert.deepStrictEqual(version.manifiesto.map((r) => r.id), ['O4', 'O12', 'O6', 'O1', 'O2', 'O3', 'O11', 'O13', 'O5', 'O7', 'O10']);
  assert.deepStrictEqual(fs.readdirSync(path.join(salida, 'netlify')), ['edge-functions'], 'la demo lleva sólo su puerta');
  assert.deepStrictEqual(fs.readdirSync(path.join(salida, 'netlify', 'edge-functions')), ['llave.js']);
});

test('O4: el «Botón de arrepentimiento» del pie va a enlaces.cancelar del catálogo, que lee armar; sin él, sin enlace y un pendiente', async () => {
  const { salida, origen } = await armadoBase();
  const leerSalida = (s, rel) => fs.readFileSync(path.join(s, 'sitio', rel), 'utf8');
  assert.doesNotMatch(leerSalida(salida, 'index.html'), /pie-arrepentimiento/, 'sin enlaces del catálogo: ningún enlace armado por Web');
  const version = JSON.parse(leerSalida(salida, 'version-demo.json'));
  assert.ok(version.pendientes.some((x) => /^O4: sin los enlaces del catálogo/.test(x)), version.pendientes.join(' | '));
  const sitio = (await entorno).PERFILES.demo.tienda.sitio;
  const con = await armarDesde(origen, { enlaces: { cancelar: `${sitio}/lausof/cancelar`, condiciones: null } });
  assert.deepStrictEqual(con.problemas, []);
  for (const rel of ['index.html', 'en/index.html', 'traslado-salta-cafayate.html']) {
    assert.match(leerSalida(con.salida, rel), new RegExp(`<a class="pie-arrepentimiento" href="${sitio.replace(/[.]/g, '\\.')}/lausof/cancelar">Botón de arrepentimiento`), rel);
  }
  assert.ok(!JSON.parse(leerSalida(con.salida, 'version-demo.json')).pendientes.some((x) => x.startsWith('O4:')));
});

test('enlacesDelCatalogo: los `enlaces` del catálogo de la demo (?idioma=es); null si no responde', async () => {
  const { enlacesDelCatalogo } = await demo;
  const { PERFILES } = await entorno;
  const pedidos = [];
  const responde = (status, cuerpo) => async (url) => { pedidos.push(url); return { status, json: async () => cuerpo }; };
  const enlaces = { cancelar: null, condiciones: `${PERFILES.demo.tienda.sitio}/lausof/condiciones` };
  assert.deepStrictEqual(await enlacesDelCatalogo(PERFILES.demo, responde(200, { ok: true, servicios: [], enlaces })), enlaces);
  assert.deepStrictEqual(pedidos, [`${PERFILES.demo.tienda.sitio}/api/publico/${PERFILES.demo.tienda.empresa}/catalogo?idioma=es`]);
  assert.deepStrictEqual(await enlacesDelCatalogo(PERFILES.demo, responde(200, { ok: true, servicios: [] })), {}, 'sin `enlaces`: ninguno');
  assert.strictEqual(await enlacesDelCatalogo(PERFILES.demo, responde(307, null)), null, 'una redirección no es el catálogo');
  assert.strictEqual(await enlacesDelCatalogo(PERFILES.demo, responde(200, { ok: false })), null);
  assert.strictEqual(await enlacesDelCatalogo(PERFILES.demo, async () => { throw new Error('sin red'); }), null);
  assert.strictEqual(await enlacesDelCatalogo(PERFILES.produccion, responde(200, { ok: true, enlaces })), null, 'con la vitrina apagada no se pide nada');
});

test('O13 y G14: el aviso de privacidad de la demo nombra lo que la demo tiene; producción, no', async () => {
  const { salida, origen } = await armadoBase();
  const p = await importar('scripts/privacidad.mjs');
  const version = JSON.parse(fs.readFileSync(path.join(salida, 'sitio', 'version-demo.json'), 'utf8'));
  assert.deepStrictEqual(version.manifiesto.find((r) => r.id === 'O13').cambiados, Object.values(p.AVISOS));
  for (const [idioma, rel] of Object.entries(p.AVISOS)) {
    const demoHtml = fs.readFileSync(path.join(salida, 'sitio', rel), 'utf8');
    for (const zona of p.ZONAS) assert.ok(demoHtml.includes(p.TEXTOS[idioma][zona].tienda), `${rel}: la demo sin ${zona}`);
    assert.deepStrictEqual(p.problemasDeZonas(fs.readFileSync(path.join(origen, rel), 'utf8'), idioma, false), [], `${rel}: el origen es el de producción`);
  }
  // Control en rojo: el manifiesto sin O13 sirve en la demo el texto de producción.
  const d = await demo;
  const { problemas } = await armarDesde(base.origen, { manifiesto: d.MANIFIESTO.filter((e) => e.id !== 'O13') });
  assert.strictEqual(problemas.filter((x) => x.startsWith('G14 ')).length, 9, problemas.join('\n'));
});

test('G6: cada página lleva noindex, la franja en su idioma y «[Demo]»; sin sitemap, IndexNow ni GA4 de producción', async () => {
  const { salida } = await armadoBase();
  const sitio = path.join(salida, 'sitio');
  const html = (rel) => fs.readFileSync(path.join(sitio, rel), 'utf8');
  const { FRANJA } = await importar('demo/textos.mjs');
  // La marca: copy 4 (4-textos §7.1), un tester que no la ve puede tomar los
  // precios de prueba como reales.
  assert.ok(html('index.html').includes(`role="note" aria-label="${FRANJA.es.aria}"><span class="demo-franja-etiqueta">DEMO</span>${FRANJA.es.texto}</div>`));
  assert.ok(html('en/index.html').includes(FRANJA.en.texto));
  assert.ok(html('pt/index.html').includes(FRANJA.pt.texto));
  assert.match(html('404.html'), /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(html('index.html'), /googletagmanager\.com\/gtag/);
  assert.match(html('index.html'), /<style id="demo-marca">\.demo-franja\{[^<]+<\/style>\n<\/head>/);
  assert.ok(!fs.existsSync(path.join(sitio, 'css', 'demo.css')));
  assert.strictEqual(fs.readFileSync(path.join(sitio, 'robots.txt'), 'utf8'), 'User-agent: *\nAllow: /\n');
  for (const rel of ['sitemap.xml', 'd1eb0835b80b7ebe76ad80c22dc86589.txt', 'google40eac84837fa77f1.html']) {
    assert.ok(!fs.existsSync(path.join(sitio, rel)), `${rel} sigue en la demo`);
  }
  // Control en rojo: el manifiesto sin O2.
  const d = await demo;
  const sinO2 = d.MANIFIESTO.filter((e) => e.id !== 'O2');
  const { problemas } = await armarDesde(base.origen, { manifiesto: sinO2 });
  assert.ok(problemas.some((p) => p.startsWith('G6 index.html: sin <meta name="robots" content="noindex, nofollow">')), problemas.join('\n'));
});

test('G7: la demo nunca apunta a la Apacheta de producción', async () => {
  const { salida } = await armadoBase();
  const headers = fs.readFileSync(path.join(salida, 'sitio', '_headers'), 'utf8');
  const { APACHETA } = await entorno;
  assert.ok(headers.includes(`${APACHETA.demo.app};`) || headers.includes(`${APACHETA.demo.app} `));
  assert.ok(!headers.includes('getapacheta.com'));
  // Control en rojo: el perfil demo con el APP de producción.
  const perfil = structuredClone((await entorno).PERFILES.demo);
  perfil.tienda.app = APACHETA.produccion.app;
  const { problemas } = await armarDesde(base.origen, { perfil });
  assert.ok(problemas.some((p) => p.startsWith('G7 perfil demo')), problemas.join('\n'));
  assert.ok(problemas.some((p) => p === 'G7 _headers: nombra un host de producción de Apacheta'), problemas.join('\n'));
  // Control en rojo: una página carga el chat de la demo y la política no lo nombra.
  const sinHosts = copiarArbol((dir) => {
    editar(dir, '_headers', (h) => h.split(` ${APACHETA.produccion.app}`).join('').split(` ${APACHETA.produccion.sitio}`).join(''));
    editar(dir, 'turismo.html', (h) => h.replace('</body>', `<script src="${APACHETA.demo.app}/asistente/x/boton.js" async></script></body>`));
  });
  const csp = await armarDesde(sinHosts);
  assert.deepStrictEqual(csp.problemas.filter((p) => p.startsWith('G7')),
    ['G7 _headers: script-src sin el APP de la demo', 'G7 _headers: frame-src sin el APP de la demo', 'G7 _headers: connect-src sin el SITIO de la demo']);
});

test('G8: la demo difiere del árbol de producción sólo en lo que declara el manifiesto', async () => {
  // Control en rojo 1: un cambio suelto, fuera del manifiesto.
  const suelto = await armarDesde(base.origen, { despues: (sitio) => editar(sitio, 'js/menu.js', (t) => `${t}\n// suelto\n`) });
  assert.deepStrictEqual(suelto.problemas, ['G8 js/menu.js: cambia y no está en el manifiesto']);
  // Control en rojo 2: una entrada que no cambió nada (robots ya como el de la demo).
  const origen = copiarArbol((dir) => editar(dir, 'robots.txt', () => 'User-agent: *\nAllow: /\n'));
  const quieto = await armarDesde(origen);
  assert.ok(quieto.problemas.some((p) => p.startsWith('G8 O5: no cambió nada')), quieto.problemas.join('\n'));
});

test('G9: los enlaces de la demo no salen a www.lausof.com', async () => {
  // Control en rojo: un enlace absoluto a producción en una página.
  const origen = copiarArbol((dir) => editar(dir, 'turismo.html', (h) => h.replace('</main>', '<a href="https://www.lausof.com/galeria.html">x</a></main>')));
  const { problemas } = await armarDesde(origen);
  assert.deepStrictEqual(problemas, ['G9 turismo.html: enlace absoluto a producción https://www.lausof.com/galeria.html']);
});

test('O11: la respuesta del precio cambia sólo donde la vitrina existe', async () => {
  const { RESPUESTA_PRECIO, FAQ_PRECIO } = await importar('demo/textos.mjs');
  const { salida } = await armadoBase();
  const cafayate = fs.readFileSync(path.join(salida, 'sitio', 'traslado-salta-cafayate.html'), 'utf8');
  const d = await demo;
  if (!d.zonaTienda(cafayate)) assert.match(cafayate, /<summary>¿Cuánto cuesta\?<\/summary>\s*<p>[^<]*la cotización se envía por escrito/);
  // Con la vitrina (simulada en el origen como la escribiría el generador), la
  // respuesta pasa a la de 4-textos §5. El ancla de la vitrina es #precios
  // (#reservar sigue siendo «Cómo reservar» en producción).
  const paginasConVitrina = ['traslado-salta-cafayate.html', 'traslado-serenata-a-cafayate.html', 'en/salta-to-cafayate-transfer.html', 'pt/traslado-salta-cafayate.html'];
  const bloque = (atributos) => `<!-- GENERADO:TIENDA bloque -->\n<section class="block tienda" id="precios" ${atributos}></section>\n<!-- /GENERADO:TIENDA -->\n</main>`;
  // Sin el generador en la copia: O4 queda pendiente y la vitrina simulada no se
  // vuelve a llenar con la de scripts/tienda.mjs (que lleva data-tienda-con-precio).
  const conVitrina = (atributos, extra = '') => copiarArbol((dir) => {
    fs.rmSync(path.join(dir, 'scripts', 'tienda.mjs'));
    for (const rel of paginasConVitrina) editar(dir, rel, (h) => h.replace('</main>', `${extra}${bloque(atributos)}`));
  });
  const { salida: s2, problemas } = await armarDesde(conVitrina('data-servicios="x" data-tienda-con-precio'));
  assert.deepStrictEqual(problemas, []);
  // Control en rojo 1: la vitrina sin tarjeta con precio (eventos «solo presupuesto») deja el texto de hoy.
  const sinPrecio = await armarDesde(conVitrina('data-servicios="x"'));
  const respuestaFaq = (h) => h.match(/<summary>¿Cuánto cuesta\?<\/summary>\s*<p>([\s\S]*?)<\/p>/)[1];
  const serenata = 'traslado-serenata-a-cafayate.html';
  assert.strictEqual(respuestaFaq(fs.readFileSync(path.join(sinPrecio.salida, 'sitio', serenata), 'utf8')),
    respuestaFaq(fs.readFileSync(path.join(raiz, serenata), 'utf8')));
  // Control en rojo 2: #precios doble en la página.
  const doble = await armarDesde(conVitrina('data-tienda-con-precio', '<p id="precios"></p>'));
  assert.strictEqual(doble.problemas.length, paginasConVitrina.length);
  assert.ok(doble.problemas.every((p) => p.endsWith('O11 enlaza a #precios y el ancla no es única o no está en la vitrina')), doble.problemas.join('\n'));
  const html = (rel) => fs.readFileSync(path.join(s2, 'sitio', rel), 'utf8');
  assert.ok(html('traslado-salta-cafayate.html').includes(`<summary>¿Cuánto cuesta?</summary>\n          <p>${RESPUESTA_PRECIO.es.precio}</p>`));
  assert.ok(html('traslado-serenata-a-cafayate.html').includes(RESPUESTA_PRECIO.es.evento));
  assert.ok(html('en/salta-to-cafayate-transfer.html').includes(RESPUESTA_PRECIO.en.precio));
  assert.ok(html('pt/traslado-salta-cafayate.html').includes(RESPUESTA_PRECIO.pt.precio));
  assert.doesNotMatch(html('traslado-salta-cafayate.html'), /<summary>¿Cuánto cuesta\?<\/summary>\s*<p>[^<]*la cotización se envía por escrito/);
  // Cada página de la lista existe y tiene la pregunta (si no, O11 corta el armado).
  for (const rel of Object.keys(FAQ_PRECIO)) assert.ok(fs.existsSync(path.join(raiz, rel)), rel);
});

test('O8 y O9: netlify.toml y la puerta van al lado de sitio/, nunca adentro', async () => {
  const { salida } = await armadoBase();
  const toml = fs.readFileSync(path.join(salida, 'netlify.toml'), 'utf8');
  assert.match(toml, /publish = "sitio"/);
  assert.match(toml, /excludedPath = \["\/assets\/\*", "\/robots\.txt"\]/);
  assert.strictEqual(fs.readFileSync(path.join(salida, 'netlify', 'edge-functions', 'llave.js'), 'utf8'),
    fs.readFileSync(path.join(raiz, 'demo', 'llave.mjs'), 'utf8'));
});

test('G13: la demo sube sólo la lista de permitidos de producción más version-demo.json', async () => {
  const { salida, problemas } = await armadoBase();
  assert.deepStrictEqual(problemas.filter((x) => x.startsWith('G13')), []);
  const sitio = path.join(salida, 'sitio');
  for (const rel of ['README.md', 'CLAUDE.md', 'package.json', 'scripts', 'tests', 'demo']) assert.ok(!fs.existsSync(path.join(sitio, rel)), rel);
  assert.ok(fs.existsSync(path.join(sitio, 'version-demo.json')));
  // Control en rojo: un archivo interno que aparece después del armado.
  const suelto = await armarDesde(base.origen, { despues: (s) => fs.writeFileSync(path.join(s, 'Claude.md'), 'x') });
  assert.deepStrictEqual(suelto.problemas.filter((x) => x.startsWith('G13')),
    ['G13 Claude.md: un .md no se publica nunca', 'G13 Claude.md: CLAUDE.md / README no se publica nunca', 'G13 Claude.md: no está en la lista de permitidos']);
  // Control en rojo: una página que no está en el sitemap de producción (la demo no lleva el suyo).
  const pagina = await armarDesde(base.origen, { despues: (s) => fs.writeFileSync(path.join(s, 'revision.html'), '<p>x</p>') });
  assert.deepStrictEqual(pagina.problemas.filter((x) => x.startsWith('G13')),
    ['G13 revision.html: página que no está en sitemap.xml ni en PAGINAS_FUERA_DEL_SITEMAP']);
});

// ---------------------------------------------------------------------------
// La copia con las reservas de producción de Foursa (perfil `foursa`, 28/12/2026).
// ---------------------------------------------------------------------------
// Con direcciones inventadas: las de verdad están sólo en scripts/entorno.mjs.
const RESERVAS = 'https://getapacheta.com/empresa-inventada';
const perfilFoursa = async (cambiar = () => {}) => {
  const p = structuredClone((await entorno).PERFILES.foursa);
  p.tienda.arrepentimiento = '';
  p.tienda.reservas = {
    empresa: 'empresa-inventada',
    catalogo: 'https://getapacheta.com/api/publico/empresa-inventada/catalogo?idioma=es',
    direcciones: Object.fromEntries(catalogoFoursa().servicios.filter((s) => s.precio).map((s) => [s.clave, `${RESERVAS}/reservar?servicio=${s.clave}`])),
  };
  cambiar(p);
  return p;
};

test('foursa: el armado pasa las guardias, sin nada que diga «prueba», y la vitrina de lausof.com sigue apagada', async () => {
  await armadoBase();
  const e = await entorno;
  assert.strictEqual(e.PERFILES.produccion.tienda.activa, false, 'lausof.com no enciende la vitrina');
  assert.strictEqual(e.COPIA_VIGENTE, 'foursa');
  assert.deepStrictEqual(e.PERFILES.foursa.netlify, e.PERFILES.demo.netlify, 'el mismo sitio de la copia, nunca el de producción');
  const { salida, problemas } = await armarDesde(base.origen, { perfil: await perfilFoursa(), enlaces: { cancelar: null } });
  assert.deepStrictEqual(problemas, []);
  const html = (rel) => fs.readFileSync(path.join(salida, 'sitio', rel), 'utf8');
  for (const rel of ['index.html', 'turismo.html', 'traslado-salta-cafayate.html', 'en/salta-to-cafayate-transfer.html', 'pt/traslado-salta-cafayate.html']) {
    assert.doesNotMatch(html(rel), /demo-franja|\[Demo\]|data-tienda-chip>|googletagmanager\.com\/gtag|boton\.js/, rel);
    assert.match(html(rel), /<meta name="robots" content="noindex, nofollow">/, rel);
  }
  // El catálogo: una función detrás de la puerta (Netlify corre las dos en el orden del archivo) y su respaldo sin montos.
  const alLado = (rel) => fs.readFileSync(path.join(salida, rel), 'utf8');
  assert.deepStrictEqual([...alLado('netlify.toml').matchAll(/function = "(\w+)"\n {2}path = "([^"]+)"/g)].map((m) => m.slice(1)), [['llave', '/*'], ['catalogo', '/api/publico/foursa/catalogo']]);
  const respaldo = (await import(pathToFileURL(path.join(salida, 'netlify', 'catalogo-base.mjs')).href)).default;
  assert.deepStrictEqual(Object.keys(respaldo), ['es', 'en', 'pt']);
  assert.deepStrictEqual([...new Set(respaldo.es.servicios.map((s) => JSON.stringify(s.precio)))].sort(), ['null', '{"tramos":[]}']);
  assert.doesNotMatch(alLado('netlify/catalogo-base.mjs'), /ARS|\d{4,}\.\d\d/);
  // La función tal como se sube, con Apacheta caída y sin almacén (Node no tiene `caches`): responde la lista de respaldo.
  const { default: funcion } = await import(pathToFileURL(path.join(salida, 'netlify', 'edge-functions', 'catalogo.js')).href);
  const deVerdad = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 429 });
  try {
    const r = await funcion(new Request('https://copia.example/api/publico/foursa/catalogo?idioma=en'), { waitUntil() {} });
    assert.deepStrictEqual([r.status, r.headers.get('x-catalogo'), await r.json()], [200, 'respaldo', respaldo.en]);
  } finally { globalThis.fetch = deVerdad; }
  // Sin chat, la respuesta del precio que remite al chat no va: queda la de hoy.
  const respuesta = (h) => h.match(/<summary>¿Cuánto cuesta\?<\/summary>\s*<p>([\s\S]*?)<\/p>/)[1];
  assert.strictEqual(respuesta(html('traslado-salta-cafayate.html')), respuesta(fs.readFileSync(path.join(raiz, 'traslado-salta-cafayate.html'), 'utf8')));
  // Ningún monto escrito en lo servido: los precios se leen en vivo.
  assert.doesNotMatch(html('traslado-salta-cafayate.html'), /ARS\s*[\d.]{4,}/);
});

test('foursa: con su dirección en el perfil, el pie de cada página lleva el «Botón de arrepentimiento»; vacía, ninguna, y producción nunca', async () => {
  await armadoBase();
  const { idiomaDe } = await import('../scripts/tienda-mapa.mjs');
  const texto = { es: 'Botón de arrepentimiento', en: 'Botón de arrepentimiento (withdraw from a purchase)', pt: 'Botón de arrepentimiento (desistir da compra)' };
  const paginasDe = (s) => fs.readdirSync(path.join(s, 'sitio'), { recursive: true }).filter((rel) => rel.endsWith('.html'));
  const enlaceDe = (s, rel) => fs.readFileSync(path.join(s, 'sitio', rel), 'utf8').match(/<div class="wrap legal">[\s\S]*?<\/div>/)?.[0].match(/<a class="pie-arrepentimiento"[\s\S]*?<\/a>/g) || [];
  for (const enlaces of [null, { cancelar: null }]) {
    const { salida, problemas } = await armarDesde(base.origen, { perfil: await perfilFoursa((p) => { p.tienda.arrepentimiento = `${RESERVAS}/cancelar`; }), enlaces });
    assert.deepStrictEqual(problemas, []);
    const paginas = paginasDe(salida);
    assert.ok(paginas.length > 50, `${paginas.length} páginas`);
    for (const rel of paginas) {
      assert.deepStrictEqual(enlaceDe(salida, rel), [`<a class="pie-arrepentimiento" href="${RESERVAS}/cancelar">${texto[idiomaDe(rel)]}</a>`], rel);
    }
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(salida, 'sitio', 'version-demo.json'), 'utf8')).pendientes.filter((x) => x.startsWith('O4:')), []);
  }
  // Vacío (aunque el catálogo de Foursa mande la suya) o fuera de Apacheta: el pie no lo lleva.
  for (const arrepentimiento of ['', 'https://otro.example/x/cancelar']) {
    const { salida } = await armarDesde(base.origen, { perfil: await perfilFoursa((p) => { p.tienda.arrepentimiento = arrepentimiento; }), enlaces: { cancelar: 'https://getapacheta.com/foursa/cancelar' } });
    assert.deepStrictEqual(paginasDe(salida).flatMap((rel) => enlaceDe(salida, rel)), []);
  }
  for (const rel of fs.readdirSync(base.origen, { recursive: true }).filter((x) => x.endsWith('.html'))) {
    assert.doesNotMatch(fs.readFileSync(path.join(base.origen, rel), 'utf8'), /pie-arrepentimiento/, `producción: ${rel}`);
  }
});

test('foursa: cada «Reservar» va a la empresa de las reservas; G7 no deja armar sin su dirección, con una de afuera o con algo que mande a Foursa', async () => {
  await armadoBase();
  const con = async (cambiar, despues) => (await armarDesde(base.origen, { perfil: await perfilFoursa(cambiar), despues })).problemas;
  const tiene = (problemas, texto) => assert.ok(problemas.some((x) => x.includes(texto)), `${texto}\n${problemas.join('\n')}`);
  const { salida, problemas } = await armarDesde(base.origen, { perfil: await perfilFoursa() });
  assert.deepStrictEqual(problemas, []);
  // La lista de respaldo ya lleva las direcciones de la tabla, y ninguna de Foursa.
  const respaldo = (await import(pathToFileURL(path.join(salida, 'netlify', 'catalogo-base.mjs')).href)).default;
  for (const i of ['es', 'en', 'pt']) for (const s of respaldo[i].servicios) assert.strictEqual(s.reservar, s.precio ? `${RESERVAS}/reservar?servicio=${s.clave}` : null, s.clave);

  tiene(await con((p) => { delete p.tienda.reservas.direcciones.cachi; }), 'G7 reservas es: cachi tiene precio y no tiene dirección');
  for (const mala of ['https://otro.example/empresa-inventada/reservar', 'https://getapacheta.com/otra/reservar', 'https://getapacheta.com/foursa/reservar?servicio=cachi', 'https://getapacheta.com/empresa-inventada/../foursa/reservar', 'nada']) {
    tiene(await con((p) => { p.tienda.reservas.direcciones.cachi = mala; }), `G7 reservas es: cachi va a ${mala}, fuera de ${RESERVAS}/`);
  }
  tiene(await con((p) => { p.tienda.arrepentimiento = 'https://getapacheta.com/foursa/cancelar'; }), 'G7 reservas es: arrepentimiento va a');
  // Sin empresa o con la de los precios.
  for (const empresa of ['', 'foursa']) tiene(await con((p) => { p.tienda.reservas.empresa = empresa; }), 'falta la empresa que recibe las reservas');
  // Una página que manda a Foursa, y una función con otras direcciones que las del perfil.
  tiene(await con(undefined, (s) => editar(s, 'turismo.html', (h) => h.replace('</main>', '<a href="https://getapacheta.com/foursa/reservar">Reservar</a></main>'))), 'G7 turismo.html: manda a foursa');
  tiene(await con(undefined, (s) => { const f = path.join(s, '..', 'netlify', 'edge-functions', 'catalogo.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('empresa-inventada', 'foursa')); }), 'G7 netlify/edge-functions/catalogo.js: falta o no es');
});

test('foursa: la tabla del repo tiene los 25 servicios, cada uno a su dirección en la empresa de demostración', async () => {
  const { problemasDeReservas } = await demo;
  const { PERFILES } = await entorno;
  const { reservas } = PERFILES.foursa.tienda;
  const tabla = Object.entries(reservas.direcciones);
  assert.strictEqual(tabla.length, 25);
  assert.strictEqual(PERFILES.foursa.tienda.arrepentimiento, 'https://getapacheta.com/transportes-alto-toro/cancelar');
  for (const [clave, v] of tabla) assert.strictEqual(new URL(v).searchParams.get('servicio'), clave);
  assert.deepStrictEqual(problemasDeReservas(PERFILES.foursa, { servicios: tabla.map(([clave, reservar]) => ({ clave, precio: {}, reservar })) }), []);
});

test('foursa: G6 y G7 rehúsan otra empresa, otro host, la marca de prueba, sin noindex, sin puerta y otro reenvío', async () => {
  await armadoBase();
  const d = await demo;
  const e = await entorno;
  const con = async (opciones) => (await armarDesde(base.origen, { perfil: await perfilFoursa(), ...opciones })).problemas;
  const tiene = (problemas, texto) => assert.ok(problemas.some((p) => p.startsWith(texto)), `${texto}\n---\n${problemas.slice(0, 8).join('\n')}`);
  // Otra empresa y otros hosts, en el perfil y en lo que la página lee.
  const otra = await con({ perfil: await perfilFoursa((p) => { p.tienda.empresa = 'lausof'; }) });
  tiene(otra, 'G7 perfil foursa: tienda.empresa es «lausof»');
  tiene(otra, 'G7 traslado-salta-cafayate.html: la vitrina lee lausof');
  tiene(otra, 'G7 catalogo-base.mjs es: es de la empresa «foursa» y el perfil pide «lausof»');
  for (const campo of ['app', 'sitio']) {
    tiene(await con({ perfil: await perfilFoursa((p) => { p.tienda[campo] = e.APACHETA.demo[campo]; }) }), `G7 perfil foursa: tienda.${campo} es`);
  }
  tiene(await con({ despues: (s) => editar(s, 'turismo.html', (h) => h.replace('</main>', `<i>${e.APACHETA.demo.sitio}</i></main>`)) }), 'G7 turismo.html: nombra un host de la demo');
  // Producción sin declarar precios reales cae en las guardias de la demo, que la rehúsan como hoy.
  tiene(await con({ perfil: await perfilFoursa((p) => { delete p.tienda.preciosReales; }) }), 'G7 perfil demo: app/sitio tienen que ser');
  tiene(await con({ despues: (s) => editar(s, 'turismo.html', (h) => h.replace('"preciosReales":true,', '')) }), 'G7 turismo.html: la vitrina no declara precios reales');
  // La marca de prueba sobre precios reales.
  tiene(await con({ perfil: await perfilFoursa((p) => { p.marcaDemo = true; }) }), 'G6 index.html: dice que los precios son de prueba y son reales');
  // Sin noindex: la página, y la cabecera.
  tiene(await con({ manifiesto: d.MANIFIESTO.filter((x) => x.id !== 'O2') }), 'G6 index.html: sin <meta name="robots" content="noindex, nofollow">');
  tiene(await con({ despues: (s) => editar(s, '_headers', (h) => h.replace('  X-Robots-Tag: noindex, nofollow\n', '')) }), 'G6 _headers: sin X-Robots-Tag');
  // Sin la puerta de la llave.
  tiene(await con({ despues: (s) => fs.rmSync(path.join(s, '..', 'netlify', 'edge-functions', 'llave.js')) }), 'G6 netlify/edge-functions/llave.js: falta la puerta');
  // Un reenvío, otra función, la del catálogo cambiada o ausente, y un respaldo con montos o de prueba.
  tiene(await con({ despues: (s) => editar(s, '_redirects', (r) => `/api/* https://getapacheta.com/api/:splat 200\n${r}`) }), 'G7 _redirects: la copia no lleva ningún reenvío');
  const alLado = (s, rel) => path.join(s, '..', 'netlify', rel);
  tiene(await con({ despues: (s) => fs.writeFileSync(alLado(s, 'edge-functions/otra.js'), 'x') }), 'G7 netlify/edge-functions: tiene «catalogo.js,llave.js,otra.js»');
  tiene(await con({ despues: (s) => fs.appendFileSync(alLado(s, 'catalogo.mjs'), '// x') }), 'G7 netlify/catalogo.mjs: falta o no es el del repo');
  tiene(await con({ despues: (s) => fs.rmSync(alLado(s, 'edge-functions/catalogo.js')) }), 'G7 netlify/edge-functions/catalogo.js: falta');
  tiene(await con({ despues: (s) => fs.rmSync(alLado(s, 'catalogo-base.mjs')) }), 'G7 netlify/catalogo-base.mjs: falta la lista');
  tiene(await con({ despues: (s) => fs.writeFileSync(alLado(s, 'catalogo-base.mjs'), `export default ${JSON.stringify(baseFoursa())};\n`) }), 'G7 catalogo-base.mjs es: la lista de respaldo lleva montos');
  await assert.rejects(con({ base: null }), /O14: falta el catálogo/);
});

test('C4: el catálogo tiene que ser el que el perfil declara', async () => {
  const { problemasDelCatalogo } = await demo;
  const { PERFILES } = await entorno;
  const bien = { status: 200, json: { ok: true, demo: false, empresa: { slug: 'foursa' }, servicios: [{ clave: 'a' }] } };
  const cambiado = (x) => ({ ...bien, json: { ...bien.json, ...x } });
  assert.deepStrictEqual(problemasDelCatalogo(PERFILES.foursa, bien), []);
  assert.deepStrictEqual(problemasDelCatalogo(PERFILES.foursa, cambiado({ demo: true })), ['"demo" es true y el perfil foursa pide false']);
  assert.strictEqual(problemasDelCatalogo(PERFILES.foursa, cambiado({ demo: undefined })).length, 1);
  assert.deepStrictEqual(problemasDelCatalogo(PERFILES.foursa, cambiado({ empresa: { slug: 'lausof' } })), ['es de la empresa «lausof» y el perfil pide «foursa»']);
  assert.strictEqual(problemasDelCatalogo(PERFILES.foursa, cambiado({ servicios: [] })).length, 1);
  assert.strictEqual(problemasDelCatalogo(PERFILES.foursa, { status: 401, json: null }).length, 1);
  // La demo sigue pidiendo un catálogo de prueba.
  assert.strictEqual(problemasDelCatalogo(PERFILES.demo, cambiado({ empresa: { slug: 'lausof' } })).length, 1);
  assert.deepStrictEqual(problemasDelCatalogo(PERFILES.demo, cambiado({ demo: true, empresa: { slug: 'lausof' } })), []);
});

test('comprobarPrecios: verde si la copia sirve lo mismo que Apacheta; rojo con un precio viejo, un servicio de menos o sin llave', async () => {
  const { comprobarPrecios } = await demo;
  const p = await perfilFoursa();
  const cat = (total) => ({ ok: true, demo: false, empresa: { slug: 'foursa' }, tarifario: { version: 'x' }, servicios: [{ clave: 'a', nombre: 'A', precio: { total }, reservar: null }, { clave: 'b', nombre: 'B', precio: null, reservar: null }] });
  const tabla = p.tienda.reservas.direcciones = { a: `${RESERVAS}/reservar?servicio=a` };
  // Lo que sirve la copia y lo que da la empresa de las reservas: los precios de Foursa con las direcciones de la tabla.
  const mapeado = (c, reservar = tabla.a) => ({ ...c, servicios: c.servicios.map((s) => ({ ...s, reservar: s.precio ? reservar : null })) });
  const suyo = (c, reservar) => ({ ...mapeado(c, reservar), empresa: { slug: 'empresa-inventada' } });
  const correr = (copia, vivo, llaveDada = 'k', deReservas = suyo(vivo)) => comprobarPrecios(p, {
    llave: llaveDada, esperar: 0,
    pedir: async (url, { headers } = {}) => {
      if (url.includes('?llave=')) return new Response(null, { status: 302, headers: { 'set-cookie': 'c=1; Path=/' } });
      if (url === p.tienda.reservas.catalogo) return deReservas ? Response.json(deReservas) : new Response('', { status: 404 });
      if (!url.startsWith(p.host)) return Response.json(vivo);
      return headers.cookie === 'c=1' ? Response.json(copia) : new Response('', { status: 401 });
    },
  });
  assert.deepStrictEqual((await correr(mapeado(cat('101')), cat('101'))).map((l) => l.slice(0, 5)), ['VERDE', 'VERDE', 'VERDE', 'VERDE']);
  // «Reservar» a otra dirección que la de la tabla, y la empresa de las reservas con otro precio, otra dirección, sin responder o sin catálogo.
  assert.match((await correr(mapeado(cat('101'), 'https://getapacheta.com/foursa/reservar?servicio=a'), cat('101')))[0], /^ROJO .*a no dice lo mismo/);
  for (const [otro, dice] of [[suyo(cat('102')), /: a$/], [suyo(cat('101'), `${RESERVAS}/reservar?servicio=b`), /: a$/], [null, /no responde su catálogo/], [cat('101'), /no responde su catálogo/]]) {
    const lineas = await correr(mapeado(cat('101')), cat('101'), 'k', otro);
    assert.deepStrictEqual(lineas.map((l) => l.slice(0, 5)), ['VERDE', 'VERDE', 'VERDE', 'ROJO ']);
    assert.match(lineas[3], dice);
  }
  const { catalogo } = p.tienda.reservas;
  p.tienda.reservas.catalogo = '';
  assert.match((await correr(mapeado(cat('101')), cat('101')))[3], /^ROJO .*falta la dirección de su catálogo/);
  p.tienda.reservas.catalogo = catalogo;
  assert.match((await correr(mapeado(cat('100')), cat('101')))[0], /^ROJO .*a no dice lo mismo que Apacheta/);
  const menos = mapeado(cat('101')); menos.servicios.pop();
  assert.match((await correr(menos, cat('101')))[0], /^ROJO .*b no dice lo mismo que Apacheta/);
  assert.match((await correr(mapeado(cat('101')), cat('101'), null))[0], /^ROJO /);
});

test('catalogosEnVivo: los tres idiomas, y corta el armado con un catálogo de prueba, de otra empresa o sin respuesta', async () => {
  const { catalogosEnVivo } = await demo;
  const p = await perfilFoursa();
  const pedidos = [];
  const sirve = (cambio, status = 200) => async (url) => { pedidos.push(url); return Response.json({ ...catalogoFoursa(), ...cambio }, { status }); };
  assert.deepStrictEqual(Object.keys(await catalogosEnVivo(p, sirve({}))), ['es', 'en', 'pt']);
  assert.deepStrictEqual(pedidos, ['es', 'en', 'pt'].map((i) => `https://getapacheta.com/api/publico/foursa/catalogo?idioma=${i}`));
  await assert.rejects(catalogosEnVivo(p, sirve({ demo: true })), /"demo" es true/);
  await assert.rejects(catalogosEnVivo(p, sirve({ empresa: { slug: 'lausof' } })), /es de la empresa «lausof»/);
  await assert.rejects(catalogosEnVivo(p, sirve({}, 429)), /responde 429/);
});

// ---------------------------------------------------------------------------
// G11: publicar no puede apuntar a producción.
// ---------------------------------------------------------------------------
test('G11: publicar rehúsa producción, un sitio sin «demo», un árbol sucio y un sha fuera de la rama', async () => {
  const { motivosParaNoPublicar } = await demo;
  const { PERFILES, NETLIFY_PRODUCCION } = await entorno;
  const bien = { sitio: PERFILES.demo.netlify, limpio: true, head: SHA, sha: SHA, enRama: true, problemas: [] };
  assert.deepStrictEqual(motivosParaNoPublicar(bien), []);
  // Controles en rojo, uno por motivo.
  assert.deepStrictEqual(motivosParaNoPublicar({ ...bien, sitio: { id: NETLIFY_PRODUCCION.id, nombre: 'lausof-demo-x' } }), ['el destino es el sitio de PRODUCCIÓN']);
  assert.deepStrictEqual(motivosParaNoPublicar({ ...bien, sitio: { id: 'x', nombre: 'lausof' } }), ['el sitio «lausof» no tiene «demo» en el nombre']);
  assert.deepStrictEqual(motivosParaNoPublicar({ ...bien, limpio: false }), ['el árbol tiene cambios sin commitear']);
  assert.deepStrictEqual(motivosParaNoPublicar({ ...bien, enRama: false }), ['el sha no está en origin/rediseno-agosto-2026']);
  assert.strictEqual(motivosParaNoPublicar({ ...bien, head: 'b'.repeat(40) }).length, 1);
  assert.deepStrictEqual(motivosParaNoPublicar({ ...bien, problemas: ['G6 x'] }), ['1 guardia(s) de la salida en rojo']);
  assert.ok(motivosParaNoPublicar({ ...bien, sitio: null }).includes('sin sitio de destino'));
});

// Hasta el 30/12/2026 cada `demo.mjs publicar` dejaba su armado (100–156 MB) en
// la carpeta temporal. Corre las órdenes de verdad en un repo de juguete, sin red:
// fetch y npx son de mentira, y HOME y PATH no llegan ni a la sesión ni al CLI reales.
test('publicar (la copia y producción) borra el armado que creó, salga bien o mal; el de --salida queda', async () => {
  const { PERFILES } = await entorno;
  const repo = fs.realpathSync(copiarArbol()); // en la Mac /var es un enlace, y el script sólo corre por su ruta real
  const g = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8' }).trim();
  g('init', '-q', '-b', 'rediseno-agosto-2026');
  g('add', '-A');
  g('commit', '-q', '-m', 'juguete');
  g('remote', 'add', 'origin', repo);
  g('fetch', '-q', 'origin');
  const sha = g('rev-parse', 'HEAD');

  const aparte = fs.mkdtempSync(path.join(temporal, 'publicar-'));
  const en = (...p) => path.join(aparte, ...p);
  for (const d of ['tmp', 'bin', 'casa/Library/Preferences/netlify']) fs.mkdirSync(en(d), { recursive: true });
  fs.writeFileSync(en('casa/Library/Preferences/netlify/config.json'), JSON.stringify({ userId: 'u', users: { u: { auth: { token: 'de-mentira' } } } }));
  // $7 es la carpeta de --dir: anota que en el momento del deploy el armado estaba.
  fs.writeFileSync(en('bin', 'npx'), '#!/bin/sh\n[ -f "$7/index.html" ] && echo subido >> "$SUBIDAS"\nexit "$SALE_CON"\n', { mode: 0o755 });
  fs.writeFileSync(en('sin-red.mjs'), `import fs from 'node:fs';
globalThis.fetch = async (url) => {
  const u = new URL(url);
  if (u.hostname === 'api.netlify.com') return Response.json(${JSON.stringify({ id: PERFILES.demo.netlify.id, name: PERFILES.demo.netlify.nombre })});
  if (u.hostname === 'www.lausof.com') return new Response(fs.readFileSync(${JSON.stringify(repo)} + u.pathname));
  return new Response('', { status: 404 });
};\n`);

  const correr = (script, saleCon, ...mas) => {
    fs.writeFileSync(en('subidas'), '');
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(en('sin-red.mjs')).href, path.join(repo, 'scripts', script), 'publicar', '--sha', sha, ...mas], {
      encoding: 'utf8',
      env: { PATH: `${en('bin')}:/usr/bin:/bin`, HOME: en('casa'), TMPDIR: en('tmp'), SUBIDAS: en('subidas'), SALE_CON: String(saleCon) },
    });
    assert.strictEqual(fs.readFileSync(en('subidas'), 'utf8'), 'subido\n', `${script}: no llegó al deploy con el armado en su lugar\n${r.stderr}`);
    return { status: r.status, quedan: fs.readdirSync(en('tmp')).filter((n) => n.startsWith('lausof-')) };
  };
  for (const [script, ...mas] of [['demo.mjs', '--perfil', 'demo'], ['publicacion.mjs']]) {
    assert.deepStrictEqual(correr(script, 0, ...mas), { status: 0, quedan: [] }, `${script}, deploy bueno`);
    assert.deepStrictEqual(correr(script, 1, ...mas), { status: 1, quedan: [] }, `${script}, deploy fallido`);
    const pedida = en(`pedida-${script}`);
    assert.strictEqual(correr(script, 0, ...mas, '--salida', pedida).status, 0);
    assert.ok(fs.existsSync(pedida), `${script}: borró la carpeta que le pidieron con --salida`);
  }
});

// ---------------------------------------------------------------------------
// G12: la puerta de la llave falla cerrada.
// ---------------------------------------------------------------------------
const LLAVE = 'f'.repeat(64);
const pedido = (url, cookie) => new Request(url, { headers: cookie ? { cookie } : {} });

test('G12: con la llave correcta, 302 a la misma ruta sin la llave y con la cookie', async () => {
  const { decidir, COOKIE, firmaDe, DURACION_COOKIE } = await llave;
  const r = await decidir(pedido('https://lausof-demo-x.netlify.app/turismo.html?llave=' + LLAVE + '&a=1'), { llave: LLAVE });
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.get('location'), '/turismo.html?a=1');
  assert.strictEqual(r.headers.get('set-cookie'), `${COOKIE}=${await firmaDe(LLAVE)}; Max-Age=${DURACION_COOKIE}; Path=/; HttpOnly; Secure; SameSite=Lax`);
  assert.strictEqual(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  // Con la cookie, pasa (null = la página sigue su curso).
  assert.strictEqual(await decidir(pedido('https://lausof-demo-x.netlify.app/', `otra=1; ${COOKIE}=${await firmaDe(LLAVE)}`), { llave: LLAVE }), null);
});

test('G12: sin variable, con llave equivocada o cookie equivocada, 401 con X-Robots-Tag', async () => {
  const { decidir, COOKIE, firmaDe } = await llave;
  const url = 'https://lausof-demo-x.netlify.app/';
  const casos = [
    ['sin variable', pedido(`${url}?llave=${LLAVE}`), undefined],
    ['variable vacía', pedido(`${url}?llave=`), ''],
    ['llave corta', pedido(`${url}?llave=abc`), 'abc'],
    ['llave equivocada', pedido(`${url}?llave=${'e'.repeat(64)}`), LLAVE],
    ['sin nada', pedido(url), LLAVE],
    ['cookie de otra llave', pedido(url, `${COOKIE}=${await firmaDe('e'.repeat(64))}`), LLAVE],
    ['cookie con la llave en claro', pedido(url, `${COOKIE}=${LLAVE}`), LLAVE],
  ];
  for (const [nombre, req, valor] of casos) {
    const r = await decidir(req, { llave: valor });
    assert.ok(r, `${nombre}: dejó pasar`);
    assert.strictEqual(r.status, 401, nombre);
    assert.strictEqual(r.headers.get('x-robots-tag'), 'noindex, nofollow', nombre);
    assert.strictEqual(r.headers.get('set-cookie'), null, nombre);
    const cuerpo = await r.text();
    assert.ok(cuerpo.includes('Esta página se abre con el enlace de acceso completo.'), nombre);
    assert.ok(!cuerpo.includes(LLAVE), `${nombre}: el 401 repite la llave`);
  }
});

test('G12: el envoltorio de Netlify sin DEMO_LLAVE responde 401 (falla cerrada)', async () => {
  const puerta = (await llave).default;
  const anterior = globalThis.Netlify;
  globalThis.Netlify = { env: { get: () => undefined } };
  try {
    const r = await puerta(pedido(`https://lausof-demo-x.netlify.app/?llave=${LLAVE}`), { next: () => 'siguió' });
    assert.strictEqual(r.status, 401);
    globalThis.Netlify = { env: { get: () => LLAVE } };
    assert.strictEqual((await puerta(pedido(`https://lausof-demo-x.netlify.app/?llave=${LLAVE}`), { next: () => 'siguió' })).status, 302);
  } finally {
    globalThis.Netlify = anterior;
  }
});
