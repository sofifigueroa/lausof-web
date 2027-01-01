// Fotos en las páginas (fase 1, 05/11/2026): la galería que maneja el
// visitante, la regla de que nada se mueve solo y los techos de fotos por
// tipo de página. Diseño: web/imagenes-2026-11-05/3b-diseno-sitio.md §1–§3;
// textos: 4-textos.md §2. Lo que necesita un navegador de verdad (teclado,
// <dialog>, foco, 390 px) lo controla scripts/galeria-navegador.mjs.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { conPlantilla, paginas, index, sinComentarios } = require('./util.js');

const raiz = path.join(__dirname, '..');
const leer = (r) => fs.readFileSync(path.join(raiz, r), 'utf8');
const attr = (etiqueta, nombre) => etiqueta.match(new RegExp(`\\s${nombre}(?:="([^"]*)")?[\\s>]`))?.[1];
const texto = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const IDIOMA = (nombre) => (nombre.startsWith('en/') ? 'en' : nombre.startsWith('pt/') ? 'pt' : 'es');
const ROL = { es: ['galería', 'foto', 'de'], en: ['gallery', 'photo', 'of'], pt: ['galeria', 'foto', 'de'] };

// Cada <section class="galeria"> con su marcado completo.
function galeriasDe(html) {
  const limpio = sinComentarios(html);
  const lista = [];
  for (const m of limpio.matchAll(/<section class="galeria"([^>]*)>([\s\S]*?)\n\s*<\/section>/g)) {
    const cuadros = [...m[2].matchAll(/<figure([^>]*)>([\s\S]*?)<\/figure>/g)]
      .map(([, a, cuerpo]) => ({ a, cuerpo, img: cuerpo.match(/<img\s[^>]*>/)?.[0] || '' }));
    lista.push({ abre: `<section${m[1]}>`, cuerpo: m[2], cuadros });
  }
  return lista;
}

test('cada galería: 3 a 5 cuadros con rol, número, miniatura, alt y pie', () => {
  let vistas = 0;
  for (const [nombre, html] of Object.entries(paginas)) {
    const [rolGaleria, rolFoto, de] = ROL[IDIOMA(nombre)];
    for (const g of galeriasDe(html)) {
      vistas++;
      assert.strictEqual(attr(g.abre, 'aria-roledescription'), rolGaleria, `${nombre}: aria-roledescription de la galería`);
      assert.ok(attr(g.abre, 'aria-label'), `${nombre}: galería sin aria-label`);
      assert.doesNotMatch(attr(g.abre, 'aria-label'), /carrusel|carousel|galer[ií]a/i,
        `${nombre}: la etiqueta repite el rol («${attr(g.abre, 'aria-label')}»)`);
      assert.match(g.cuerpo, /<div class="galeria-pista" tabindex="0"/, `${nombre}: la pista no se enfoca con el teclado`);
      const n = g.cuadros.length;
      assert.ok(n >= 3 && n <= 5, `${nombre}: «${attr(g.abre, 'aria-label')}» tiene ${n} cuadros (van de 3 a 5)`);
      g.cuadros.forEach((c, k) => {
        const donde = `${nombre}, «${attr(g.abre, 'aria-label')}» cuadro ${k + 1}`;
        assert.strictEqual(attr(`<figure${c.a}>`, 'role'), 'group', `${donde}: role="group"`);
        assert.strictEqual(attr(`<figure${c.a}>`, 'aria-roledescription'), rolFoto, `${donde}: aria-roledescription`);
        assert.strictEqual(attr(`<figure${c.a}>`, 'aria-label'), `${k + 1} ${de} ${n}`, `${donde}: aria-label`);
        assert.ok(attr(`<figure${c.a}>`, 'data-miniatura'), `${donde}: sin etiqueta corta para la miniatura`);
        assert.ok(c.img, `${donde}: sin <img>`);
        assert.ok(attr(c.img, 'alt'), `${donde}: alt vacío`);
        assert.match(c.img, /\swidth="\d+" height="\d+"/, `${donde}: sin medidas`);
        const pie = c.cuerpo.match(/<figcaption>([\s\S]*?)<\/figcaption>/);
        assert.ok(pie && texto(pie[1]).length > 0, `${donde}: sin pie de foto`);
        assert.notStrictEqual(texto(pie[1]), attr(c.img, 'alt'), `${donde}: el pie copia el alt`);
      });
    }
  }
  assert.ok(vistas >= 3, `se esperaban al menos las 3 galerías de la página de flota y hay ${vistas}`);
});

// La foto que pinta primero (LCP) es la del encabezado; en una página sin foto
// de encabezado puede serlo el primer cuadro de la primera galería, marcado
// data-lcp. Todo lo demás de una galería carga diferido.
test('sólo el primer cuadro de una galería marcada data-lcp carga sin demora', () => {
  for (const [nombre, html] of Object.entries(paginas)) {
    const galerias = galeriasDe(html);
    const conEncabezado = /<div class="(?:hero-photo|page-head-photo)[^"]*" role="presentation">/.test(sinComentarios(html));
    galerias.forEach((g, k) => {
      const lcp = /\sdata-lcp[\s>]/.test(g.abre);
      if (lcp) {
        assert.ok(k === 0 && !conEncabezado, `${nombre}: data-lcp sólo en la primera galería de una página sin foto de encabezado`);
      }
      g.cuadros.forEach((c, i) => {
        if (lcp && i === 0) {
          assert.match(c.img, /fetchpriority="high"/, `${nombre}: el primer cuadro (LCP) sin fetchpriority="high"`);
          assert.doesNotMatch(c.img, /loading="lazy"/, `${nombre}: el primer cuadro (LCP) con loading="lazy"`);
        } else {
          assert.match(c.img, /loading="lazy"/, `${nombre}: cuadro ${i + 1} sin loading="lazy"`);
          assert.doesNotMatch(c.img, /fetchpriority/, `${nombre}: cuadro ${i + 1} compite con la LCP`);
        }
      });
    });
  }
});

test('las páginas con galería cargan js/galeria.js y su hoja una sola vez; las demás no', () => {
  for (const [nombre, html] of Object.entries(paginas)) {
    const tiene = galeriasDe(html).length > 0;
    const js = (html.match(/<script defer src="\/js\/galeria\.js\?v=[0-9a-f]+"><\/script>/g) || []).length;
    const hoja = (html.match(/<link rel="stylesheet" href="\/css\/galeria-componente\.css\?v=[0-9a-f]+">/g) || []).length;
    assert.strictEqual(js, tiene ? 1 : 0, `${nombre}: js/galeria.js cargado ${js} veces`);
    assert.strictEqual(hoja, tiene ? 1 : 0, `${nombre}: css/galeria-componente.css cargada ${hoja} veces`);
  }
});

// Fotos de abajo que esperan a acercarse (lote 2, 06/11/2026): con
// `loading="lazy"` solo, Chrome pide las fotos que están hasta 1250–2500 px
// debajo y le quitan ancho de banda a la foto del encabezado (la LCP simulada
// de turismo pasó de 3,53 s a 3,75 s y la de la flota de 1,73 s a 1,88 s).
test('las fotos de abajo esperan a acercarse: tarjetas de turismo y galerías, nunca al load', () => {
  const HUBS = ['en/tours-and-transfers.html', 'pt/passeios-e-traslados.html'];
  for (const [nombre, html] of Object.entries(paginas)) {
    const limpio = sinComentarios(html);
    const marcadas = (limpio.match(/\sdata-fotos-cerca[\s>]/g) || []).length;
    const js = (limpio.match(/<script defer src="\/js\/fotos-cerca\.js\?v=[0-9a-f]+"><\/script>/g) || []).length;
    // Una caja marcada sin el script no mostraría nunca su foto.
    assert.strictEqual(js, marcadas ? 1 : 0, `${nombre}: ${marcadas} cajas data-fotos-cerca y js/fotos-cerca.js ${js} veces`);
    if (HUBS.includes(nombre)) {
      const tarjetas = [...limpio.matchAll(/<article class="card circuito">\s*<div class="card-photo([^>]*)>/g)];
      assert.ok(tarjetas.length > 0, `${nombre}: sin tarjetas de circuito`);
      for (const [, resto] of tarjetas) assert.match(resto, /\sdata-fotos-cerca/, `${nombre}: una tarjeta de circuito sin data-fotos-cerca`);
    }
  }
  // La lista de viajes (scripts/lista.mjs): sus fotos esperan, salvo la primera, que en el teléfono se ve
  // sin bajar la página. Esperando al JavaScript tardaba 3,0 s en aparecer (31/12/2026).
  const fotos = [...sinComentarios(paginas['turismo.html']).matchAll(/<span class="tarjeta__foto"([^>]*)>(<picture[\s\S]*?<\/picture>|<span class="mapa)/g)];
  assert.strictEqual(fotos.length, 15, 'turismo.html: tarjetas con foto o mapa');
  const [[, attrsPrimera, primera], ...resto] = fotos;
  assert.doesNotMatch(attrsPrimera, /data-fotos-cerca/, 'turismo.html: la primera foto espera al JavaScript');
  assert.match(primera, /<img [^>]*fetchpriority="high"/);
  assert.doesNotMatch(primera, /loading="lazy"/);
  for (const [, attrs, que] of resto) if (que.startsWith('<picture')) assert.match(attrs, /\sdata-fotos-cerca/, 'turismo.html: una tarjeta sin data-fotos-cerca');
  assert.match(leer('css/principal.css'), /html\.js \[data-fotos-cerca\]:not\(\.fotos-cerca\) img\{display:none\}/);
  assert.match(leer('css/turismo.css'), /html\.js \[data-fotos-cerca\]:not\(\.fotos-cerca\) img\{display:none\}/);
  const cerca = leer('js/fotos-cerca.js');
  assert.match(cerca, /IntersectionObserver/);
  assert.doesNotMatch(cerca, /setTimeout|setInterval|addEventListener\(\s*'load'/, 'js/fotos-cerca.js suelta las fotos con un temporizador o al load');
  assert.doesNotMatch(leer('js/galeria.js'), /addEventListener\(\s*'load'|readyState === 'complete'/, 'js/galeria.js vuelve a soltar las galerías al load');
});

// js/galeria.js arma los controles: si el marcado que espera cambia, se
// rompen en silencio. Se vigilan las piezas que el diseño exige.
test('js/galeria.js arma botones nativos con nombre, el diálogo y mide el uso', () => {
  const js = leer('js/galeria.js');
  assert.match(js, /el\('button'/, 'los controles no son <button>');
  assert.match(js, /setAttribute\('aria-label'/, 'los controles no llevan aria-label');
  assert.match(js, /setAttribute\('aria-current', 'true'\)/, 'la miniatura actual no lleva aria-current');
  assert.match(js, /\.showModal\(\)/, 'la foto ampliada no usa <dialog> modal');
  assert.match(js, /addEventListener\('close'[\s\S]*?\.focus\(\)/, 'el foco no vuelve al cerrar el diálogo');
  assert.match(js, /prefers-reduced-motion: reduce/, 'no respeta el movimiento reducido');
  for (const k of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.ok(js.includes(k), `falta la tecla ${k}`);
  assert.match(js, /gtag\('event', 'galeria'/, 'no mide el uso (evento galeria)');
  for (const accion of ['miniatura', 'siguiente', 'anterior', 'ampliar']) {
    assert.ok(js.includes(`'${accion}'`), `el evento galeria no distingue «${accion}»`);
  }
  // Los textos de los controles, en los tres idiomas (4-textos.md §2.3).
  for (const t of ['Foto anterior', 'Foto siguiente', 'Ampliar', 'Cerrar', 'Previous photo', 'Next photo',
    'Enlarge', 'Close', 'Próxima foto', 'Fechar']) assert.ok(js.includes(`'${t}'`), `falta el texto «${t}»`);
  assert.doesNotMatch(js, /carrusel|carousel/i, 'la palabra «carrusel» no va en ninguna etiqueta');
});

// WCAG 4.1.3 (AA): el cambio de foto se anuncia. La pista se desplaza sin
// cambiar el DOM, así que un aria-live en ella no dice nada; anuncia el
// contador (región polite), que arranca callado y se llena tras un gesto.
// En el navegador lo prueba scripts/galeria-navegador.mjs.
test('el cambio de foto se anuncia desde el contador, no desde la pista', () => {
  const js = leer('js/galeria.js');
  assert.match(js, /setAttribute\('aria-live', 'polite'\)/, 'el contador no es una región aria-live="polite"');
  assert.match(js, /setAttribute\('aria-atomic', 'true'\)/, 'el contador no se lee entero (aria-atomic)');
  assert.match(js, /contadorVivo\('span', 'galeria-contador'\)/, 'el contador de la galería no anuncia');
  assert.match(js, /contadorVivo\('p', 'galeria-dialogo-contador'\)/, 'el contador de la foto ampliada no anuncia');
  assert.match(js, /marcar\(0, false\)/, 'la galería anuncia la primera foto al cargar');
  for (const [nombre, html] of Object.entries(paginas)) {
    for (const g of galeriasDe(html)) {
      assert.doesNotMatch(g.cuerpo, /class="galeria-pista"[^>]*aria-live/, `${nombre}: aria-live en la pista (no anuncia nada)`);
    }
  }
});

// WCAG 2.2.2 (nivel A): lo que se mueve solo más de 5 s necesita un control
// para pausarlo. Hasta el 05/11/2026 el sitio tenía una rotación por CSS
// (rotarFotos, 3,4 s por foto, sin pausa) que ninguna tarjeta usaba; se borró.
// Esta guardia corta cualquier imagen que se mueva sola. Si algún día una
// tira que solo ambienta tiene que rotar (Lautaro, 05/11: «autoplay looks good
// sometimes»), se construye en js/galeria.js con: botón de pausa visible,
// 5–7 s por foto, freno con el mouse y con el foco, nada en teléfonos ni con
// movimiento reducido (3b-diseno-sitio.md, nota del 05/11 sobre el carrusel),
// y esta guardia se cambia para exigir ese control, no para saltearlo.
test('ninguna imagen se mueve sola sin un control para pausarla', () => {
  for (const hoja of fs.readdirSync(path.join(raiz, 'css'))) {
    const css = leer(`css/${hoja}`);
    assert.doesNotMatch(css, /animation[^;{}]*infinite/, `css/${hoja}: animación infinita`);
    assert.doesNotMatch(css, /rotarFotos|\.slideshow/, `css/${hoja}: volvió la rotación de fotos`);
    for (const [, selector, cuerpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\b(img|picture|figure)\b|galeria/.test(selector)) {
        assert.doesNotMatch(cuerpo, /(?:^|;)\s*animation(?:-name)?\s*:\s*(?!none)/,
          `css/${hoja}: ${selector.trim()} anima fotos`);
      }
    }
  }
  for (const archivo of fs.readdirSync(path.join(raiz, 'js'))) {
    const js = leer(`js/${archivo}`);
    assert.doesNotMatch(js, /setInterval/, `js/${archivo}: setInterval`);
    if (archivo === 'galeria.js') {
      assert.doesNotMatch(js, /setTimeout|requestAnimationFrame\([^)]*ir\(/, 'js/galeria.js cambia de foto con un temporizador');
    }
  }
  for (const [nombre, html] of Object.entries(paginas)) {
    const limpio = sinComentarios(html);
    assert.doesNotMatch(limpio, /<(?:img|video|picture|source)\b[^>]*\sautoplay\b/i, `${nombre}: autoplay`);
    assert.doesNotMatch(limpio, /data-autoplay|<marquee/i, `${nombre}: algo rota sin control de pausa`);
    assert.doesNotMatch(limpio, /class="slideshow/, `${nombre}: volvió el slideshow`);
  }
});

/* ---- techos de fotos por tipo de página (3b §1.2, ítem 2A del 05/11) ----
   Se cuentan las fotos de contenido (sin logos). El encabezado cuenta. */
const fotosDe = (html) => [...sinComentarios(html).matchAll(/<img\s[^>]*>/g)]
  .map((m) => m[0]).filter((img) => !/assets\/logo-/.test(img));
const cuerpoDe = (html) => sinComentarios(html).match(/<body([^>]*)>/)?.[1] || '';
const HUBS_TURISMO = ['en/tours-and-transfers.html', 'pt/passeios-e-traslados.html'];
const HUBS_EMPRESAS = ['empresas-y-mineria.html', 'en/business-and-mining.html'];
const PORTADAS = ['index.html', 'en/index.html', 'pt/index.html'];
// Excepciones fechadas: el techo vale, pero hoy no se cumple por algo que
// resuelve la biblioteca de fotos. Sólo pueden bajar.
const EXCEPCIONES = {
  // 12 fotos del torneo con caras: esperan el permiso de las personas
  // (3b §1.2, fila «páginas de eventos con personas»; fase 2).
  'golf-torneos.html': 12,
};

function techoDe(nombre, html) {
  if (EXCEPCIONES[nombre] !== undefined) return EXCEPCIONES[nombre];
  if (nombre === 'turismo.html') return 16;             // los 25 viajes: apertura, una por viaje con foto, la empresa y el cierre
  if (conPlantilla(html)) return Infinity;              // un viaje: lo cuida el test que sigue, por archivos y no por lugares
  if (nombre === 'index.html') return 9;                // entrada, cinco destinos, dos puertas, Nosotros (01/01/2027)
  if (PORTADAS.includes(nombre)) return 5;              // héroe, 3 puertas, Nosotros
  if (HUBS_TURISMO.includes(nombre)) return 7;          // héroe + una por circuito
  if (HUBS_EMPRESAS.includes(nombre)) return 7;         // héroe + hasta 6 miniaturas
  if (nombre === 'galeria.html') return 6 * 5;          // flota: ≤5 por tipo, ≤6 tipos
  if (nombre === 'flota-en-venta.html') return Infinity; // avisos de venta, su generador
  if (/data-seccion="(?:turismo|empresas)"/.test(cuerpoDe(html))) return 6; // héroe + galería de ≤5
  return 0;
}

test('ninguna página pasa el techo de fotos de su tipo', () => {
  for (const [nombre, html] of Object.entries(paginas)) {
    const n = fotosDe(html).length;
    const techo = techoDe(nombre, html);
    assert.ok(n <= techo, `${nombre}: ${n} fotos, el techo de su tipo es ${techo}`);
  }
});

// Un viaje muestra muchas fotos, para recorrerlas. Lo que se
// cuida no es cuántas veces aparece una foto sino cuánto se baja: una sola al entrar, y el resto a pedido.
test('un viaje tiene muchas fotos y baja una sola al entrar', () => {
  let vistas = 0;
  for (const [nombre, html] of Object.entries(paginas).filter(([, h]) => conPlantilla(h))) {
    vistas += 1;
    const fotos = fotosDe(html);
    assert.deepStrictEqual(fotos.filter((f) => !/ loading="lazy"/.test(f)).length, 1, `${nombre}: sólo la principal se pide al entrar`);
    const archivos = new Set(fotos.map((f) => attr(f, 'src')).filter((s) => !s.includes('/mapas/')));
    assert.ok(archivos.size <= 16, `${nombre}: ${archivos.size} fotos distintas`);
    const galeria = html.match(/<dialog class="fotos" id="fotos"[\s\S]*?<\/dialog>/)[0];
    const enGaleria = [...galeria.matchAll(/<li id="foto-([^"]+)">[\s\S]*?<figcaption><b>([^<]+)<\/b> ([^<]+)<\/figcaption>/g)];
    assert.strictEqual(enGaleria.length, fotosDe(galeria).length, `${nombre}: cada foto de la galería dice qué lugar es`);
    assert.ok(enGaleria.length >= 6 && enGaleria.length <= 12, `${nombre}: ${enGaleria.length} fotos en la galería`);
    // Cada foto que se toca abre una que está.
    for (const [, clave] of html.matchAll(/ data-foto-de="([^"]+)"/g)) assert.ok(enGaleria.some(([, c]) => c === clave), `${nombre}: no está #foto-${clave}`);
    assert.ok(html.includes(`Ver ${enGaleria.length} fotos`), `${nombre}: el botón dice otra cantidad`);
  }
  assert.ok(vistas >= 6);
});

test('las excepciones fechadas sólo bajan: cuando una página cumple, sale de la lista', () => {
  for (const [nombre, techo] of Object.entries(EXCEPCIONES)) {
    assert.strictEqual(fotosDe(paginas[nombre]).length, techo,
      `${nombre}: tiene ${fotosDe(paginas[nombre]).length} fotos y la excepción dice ${techo}; ajustarla o sacarla`);
  }
});

/* ---- página de flota ---- */
const flota = sinComentarios(paginas['galeria.html']);

test('la página de flota tiene hasta 5 fotos por tipo y ningún tipo con galería de relleno', () => {
  const tipos = [...flota.matchAll(/<section class="flota-tipo[^"]*" id="([^"]+)"[\s\S]*?\n  <\/section>/g)];
  assert.ok(tipos.length >= 1 && tipos.length <= 6, `${tipos.length} tipos (máximo 6)`);
  for (const [bloque, id] of tipos) {
    const n = fotosDe(bloque).length;
    assert.ok(n <= 5, `#${id}: ${n} fotos (máximo 5 por tipo)`);
    assert.doesNotMatch(texto(bloque), /pr[oó]ximamente|muy pronto|en breve/i, `#${id}: promete fotos con fecha`);
  }
});

// Los nombres, el orden y el texto de cada tipo salen de la lista
// «Qué podemos mover» de la portada (index.html #flota), así el renglón y sus
// fotos se llaman igual. Si la lista cambia, esta página tiene que acompañarla.
test('la página de flota sigue los nombres, el orden y el texto de «Qué podemos mover» de la portada', () => {
  // La portada dice «vehículos», «de» e «y» donde esta página dice «unidades» y una coma: el dato es el mismo.
  const dato = (x) => x.toLowerCase().replace(/\.$/, '').replace(/ y /g, ', ').replace(/veh[ií]culos/g, 'unidades').replace('combis de ', 'combis ');
  const tabla = sinComentarios(index).match(/<details class="plegado" id="flota">[\s\S]*?<\/dl>/)[0];
  const filas = [...tabla.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)]
    .map(([, tipo, para]) => ({ tipo, para }))
    .filter((f) => f.tipo !== 'Comunicación');
  const bloques = [...flota.matchAll(/<h2 id="t-[^"]+">([^<]+)<\/h2>\s*<p>([^<]+)<\/p>/g)]
    .map(([, h2, p]) => ({ h2, p: dato(p), tipo: dato(h2) }));
  // Taller y depósito van juntos en un bloque, con las dos filas en su texto.
  const esperados = [];
  for (const f of filas) {
    if (f.tipo === 'Taller propio' || f.tipo === 'Depósito con cámara frigorífica') continue;
    esperados.push({ tipo: dato(f.tipo), p: dato(f.para) });
  }
  assert.deepStrictEqual(bloques.slice(0, esperados.length).map(({ tipo, p }) => ({ tipo, p })), esperados, 'nombres, orden o texto distintos de la tabla');
  const taller = bloques[esperados.length];
  assert.ok(taller && taller.h2 === 'Taller y depósito', 'falta el bloque «Taller y depósito» al final');
  for (const f of filas.filter((x) => /Taller propio|Depósito con cámara/.test(x.tipo))) {
    assert.ok(taller.p.includes(dato(`${f.tipo}: ${f.para}`)), `«Taller y depósito» no dice «${f.tipo}: ${f.para}»`);
  }
});
