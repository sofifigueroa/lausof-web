// Fotos de la biblioteca «Fotos para mostrar» (lote 1, 06/11/2026). Diseño:
// web/imagenes-2026-11-05/3a-diseno-biblioteca.md §5 (manifiesto y guardia) y
// 3b-diseno-sitio.md §1.1 (regla de tamaño por lugar). Todo lo que está en
// assets/fotos/ es una foto que Lautaro aprobó: la guardia corta cualquier
// archivo o página que use una foto fuera de assets/fotos/biblioteca.json, y
// cualquier archivo cuyos bytes cambien sin cambiar de nombre (/assets/* se
// sirve immutable por un año, así que el que ya la bajó no vería el cambio).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { paginas, sinComentarios } = require('./util.js');

const raiz = path.join(__dirname, '..');
const dir = path.join(raiz, 'assets', 'fotos');
const manifiesto = JSON.parse(fs.readFileSync(path.join(dir, 'biblioteca.json'), 'utf8'));
const fotos = manifiesto.fotos;
const porSrc = new Map(fotos.map((f) => [`/assets/fotos/${f.archivo}`, f]));
const sha = (archivo) => crypto.createHash('sha256').update(fs.readFileSync(archivo)).digest('hex');

// Una foto de la biblioteca en una página: el src de su <img> (las variantes
// del srcset salen de ese archivo).
const usosDe = (html) => [...sinComentarios(html).matchAll(/<img\s[^>]*src="(\/assets\/fotos\/[^"]+)"/g)].map((m) => m[1]);

test('el manifiesto tiene sólo fotos aprobadas, con id único y campos públicos', () => {
  const ids = new Set();
  const rechazadas = new Set(manifiesto.rechazadas.map((r) => r.id));
  for (const f of fotos) {
    assert.match(f.id, /^F\d{4}$/, `${f.archivo}: id`);
    assert.ok(!ids.has(f.id), `${f.id} repetida`);
    ids.add(f.id);
    assert.ok(!rechazadas.has(f.id), `${f.id} está rechazada y no puede ir al sitio`);
    assert.ok(f.alt_es && f.credito && f.lote && f.aprobada, `${f.id}: faltan alt_es, crédito, lote o fecha`);
    assert.match(f.archivo, /^[a-z0-9-]+\/[a-z0-9-]+-lausof-v\d+\.webp$/, `${f.id}: el nombre lleva categoría, «-lausof» y versión (-vN)`);
    // Nada privado en el manifiesto público (3a §6): ni patentes ni GPS.
    for (const prohibido of ['patente', 'gps', 'consentimiento', 'carpeta', 'sha_origen']) {
      assert.ok(!Object.keys(f).some((k) => k.toLowerCase().includes(prohibido)), `${f.id}: campo privado «${prohibido}»`);
    }
  }
});

test('cada foto del manifiesto existe y sus bytes no cambiaron desde que se aprobó', () => {
  for (const f of fotos) {
    const webp = path.join(dir, f.archivo);
    assert.ok(fs.existsSync(webp), `${f.archivo} no existe`);
    assert.ok(fs.existsSync(webp.replace(/\.webp$/, '.jpg')), `${f.archivo}: falta el máster .jpg`);
    assert.strictEqual(sha(webp), f.sha256,
      `${f.archivo} cambió de bytes con el mismo nombre: una foto que cambia, cambia de nombre (-v${Number(f.archivo.match(/-v(\d+)\.webp$/)[1]) + 1})`);
  }
});

test('en assets/fotos/ no hay ningún archivo fuera del manifiesto', () => {
  const bases = new Set(fotos.map((f) => f.archivo.replace(/\.webp$/, '')));
  for (const cat of fs.readdirSync(dir)) {
    const sub = path.join(dir, cat);
    if (!fs.statSync(sub).isDirectory()) {
      assert.strictEqual(cat, 'biblioteca.json', `assets/fotos/${cat}: suelto, fuera de una categoría`);
      continue;
    }
    for (const archivo of fs.readdirSync(sub)) {
      // Variantes de una foto aprobada: sus anchos (-400w…) y el recorte de
      // teléfono del encabezado (-movil, scripts/recortes.mjs, ronda 7), que
      // sale del mismo .webp publicado.
      const base = `${cat}/${archivo}`.replace(/(?:-movil)?(?:-\d+w)?\.(?:webp|avif|jpg)$/, '');
      assert.ok(bases.has(base), `assets/fotos/${cat}/${archivo} no es una foto aprobada (falta en biblioteca.json)`);
    }
  }
});

test('las páginas usan sólo fotos del manifiesto y el manifiesto dice dónde está cada una', () => {
  const usos = new Map(fotos.map((f) => [f.id, []]));
  for (const [nombre, html] of Object.entries(paginas)) {
    assert.doesNotMatch(sinComentarios(html), /\/assets\/fotos\/(?![a-z0-9-]+\/[a-z0-9-]+-lausof-v\d+(?:-movil)?(?:-\d+w)?\.(?:webp|avif)[\s",])/,
      `${nombre}: pide de assets/fotos/ algo que no es una foto ni una variante`);
    for (const src of usosDe(html)) {
      const f = porSrc.get(src);
      assert.ok(f, `${nombre}: ${src} no está en assets/fotos/biblioteca.json`);
      if (!usos.get(f.id).includes(nombre)) usos.get(f.id).push(nombre);
    }
  }
  for (const f of fotos) {
    assert.deepStrictEqual([...f.usos].sort(), usos.get(f.id).sort(), `${f.id} (${f.archivo}): «usos» no coincide con las páginas`);
  }
});

// 3b §1.1 r6: ninguna foto nueva va en un encabezado a todo el ancho por
// debajo de 1600 px (se vería estirada a 1440). Sin foto que cumpla, el
// encabezado queda sin foto.
// Una excepción, del 31/12/2026: en Salinas Grandes y San Pedro de Atacama la
// combi frente al salar (original de 1280 px, no hay uno más grande) reemplaza
// a una foto de 1200 px de un estacionamiento con autos ajenos.
const ENCABEZADO_1280 = '/assets/fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v2.webp';
test('una foto de la biblioteca en un encabezado mide al menos 1600 px de ancho', () => {
  for (const [nombre, html] of Object.entries(paginas)) {
    const cabeza = sinComentarios(html).match(/<div class="page-head-photo[^"]*" role="presentation">([\s\S]*?)<\/div>/);
    if (!cabeza) continue;
    for (const src of usosDe(cabeza[1])) {
      const f = porSrc.get(src);
      const minimo = src === ENCABEZADO_1280 ? 1280 : 1600;
      assert.ok(f && f.ancho >= minimo, `${nombre}: el encabezado usa ${src}, de ${f && f.ancho} px (mínimo ${minimo})`);
      assert.ok(f.ancho > f.alto, `${nombre}: el encabezado usa una foto vertical (${src})`);
    }
  }
});

// Ninguna patente legible en una página pública (Lautaro, 05/11/2026). El
// control semanal mira la carpeta de Drive, no lo que ya está publicado: así 16
// fotos en uso pasaron con la patente a la vista hasta el 28/12/2026. No se
// intenta leer patentes: se exige que alguien haya mirado cada foto en uso, y
// que haya mirado esos bytes. `en_uso` cubre todo assets/, no sólo assets/fotos/.
const NOMBRE_DE_VEHICULO = /combi|minibus|camion|4x4|flota|vehiculo|sprinter|amarok|hilux|pasajeros|charter|refrigerad|transporte|^unidades\//;
const enUso = new Map(manifiesto.en_uso.map((f) => [f.archivo, f]));

// Fotos que piden las páginas, las hojas y los scripts (img, srcset, og:image,
// JSON-LD, url()), cada una por su original: sin -400w, sin -movil y sin .avif.
const fotosEn = (texto) => [...sinComentarios(texto).matchAll(/assets\/([\w./-]+\.(?:webp|avif|jpe?g|png))/g)]
  .map((m) => m[1].replace(/(?:-movil)?(?:-\d+w)?\.(?:webp|avif)$/, '.webp'))
  .filter((a) => !/(?:^|\/)(?:logo-|favicon|apple-touch-icon)/.test(a));

function sinRevisar(archivo, ficha, huella) {
  if (!ficha) return `${archivo}: no está en «en_uso» de biblioteca.json. Mirarla a tamaño completo, difuminar toda patente y recién ahí anotarla`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ficha.revisada || '')) return `${archivo}: falta la fecha en que se revisó`;
  if (typeof ficha.vehiculo !== 'boolean') return `${archivo}: falta decir si se ve un vehículo`;
  if (!ficha.vehiculo && NOMBRE_DE_VEHICULO.test(archivo)) return `${archivo}: el nombre dice vehículo y la ficha dice que no`;
  if (ficha.sha256 !== huella) return `${archivo}: cambió después de revisada (${ficha.revisada}); volver a mirarla`;
  return null;
}

test('cada foto en uso está revisada: ninguna patente legible', () => {
  const textos = Object.values(paginas);
  for (const [carpeta, ext] of [['css', '.css'], ['js', '.js']]) {
    for (const a of fs.readdirSync(path.join(raiz, carpeta))) if (a.endsWith(ext)) textos.push(fs.readFileSync(path.join(raiz, carpeta, a), 'utf8'));
  }
  const usadas = [...new Set(textos.flatMap(fotosEn))].sort();
  assert.ok(usadas.length > 50, `sólo ${usadas.length} fotos en uso: el patrón dejó de encontrarlas`);
  const problemas = usadas.map((a) => sinRevisar(a, enUso.get(a), sha(path.join(raiz, 'assets', a)))).filter(Boolean);
  assert.deepStrictEqual(problemas, []);
});

test('una foto de vehículo nueva, sin fecha, mal anotada o cambiada no pasa la revisión', () => {
  const ficha = { vehiculo: true, revisada: '2026-12-28', sha256: 'a' };
  assert.deepStrictEqual(fotosEn('<img srcset="/assets/galeria/combi-nueva-movil-400w.avif 400w">'), ['galeria/combi-nueva.webp']);
  assert.strictEqual(sinRevisar('galeria/combi-nueva.webp', ficha, 'a'), null);
  assert.match(sinRevisar('galeria/combi-nueva.webp', undefined, 'a'), /no está en «en_uso»/);
  assert.match(sinRevisar('galeria/combi-nueva.webp', { ...ficha, revisada: '' }, 'a'), /falta la fecha/);
  assert.match(sinRevisar('galeria/combi-nueva.webp', { ...ficha, vehiculo: false }, 'a'), /el nombre dice vehículo/);
  assert.match(sinRevisar('galeria/combi-nueva.webp', ficha, 'b'), /cambió después de revisada/);
});
