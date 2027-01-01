/* =============================================================================
   FOTOS QUE CAMBIARON DE NOMBRE — node scripts/fotos-renombradas.mjs [--comprobar]
   -----------------------------------------------------------------------------
   Una foto que cambia, cambia de nombre (README, «Fotos responsive»). El
   31/12/2026 se rehicieron las patentes de las fotos: el retoque ocupa sólo
   la patente, que queda lisa, sin caracteres. Una más se recortó, para sacar
   del cuadro tres borrones sobre personas. Este script lleva todo el repo al
   nombre nuevo, en los tres idiomas:

     1. cambia el nombre en las páginas, hojas, scripts, tests y README, y en
        assets/fotos/biblioteca.json, donde además pone el sha256 del archivo
        nuevo, la fecha de revisión y los `usos` de cada foto. La que cambió
        de medida (MEDIDAS) lleva también su ancho y alto nuevos;
     2. borra del repo los archivos con el nombre viejo y sus variantes;
     3. arma los recortes de teléfono y las variantes (scripts/recortes.mjs,
        scripts/imagenes.mjs) y pone al día sitemap.xml (scripts/lastmod.mjs).

   Es idempotente: se corre de nuevo después de unir otra rama que todavía
   nombre una foto vieja. `--comprobar` no escribe y sale con 1 si queda algo.
   ============================================================================= */

import { readFileSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { raiz, paginas } from './rutas-raiz.mjs';

const REVISADA = '2026-12-31';

// [nombre viejo, nombre nuevo], desde assets/ y sin extensión.
export const RENOMBRADAS = [
  ['4x4-1-salinas-v2', '4x4-1-salinas-v3'],
  ['4x4-3-cerros-v2', '4x4-3-cerros-v3'],
  ['alquiler-4x4/og-alquiler-4x4-v2', 'alquiler-4x4/og-alquiler-4x4-v3'],
  ['cargas-5-flota-v2', 'cargas-5-flota-v3'],
  ['charter/charter-1-hornocal-v2', 'charter/charter-1-hornocal-v3'],
  ['charter/charter-3-minibus-v2', 'charter/charter-3-minibus-v3'],
  ['charter/og-charter-v2', 'charter/og-charter-v3'],
  ['clubes/clubes-minibus-delegaciones-lausof-v2', 'clubes/clubes-minibus-delegaciones-lausof-v3'],
  ['clubes/clubes-minibus-nieve-lausof-v2', 'clubes/clubes-minibus-nieve-lausof-v3'],
  ['clubes/clubes-minibus-ruta-noa-lausof-v2', 'clubes/clubes-minibus-ruta-noa-lausof-v3'],
  ['clubes/og-clubes-v2', 'clubes/og-clubes-v3'],
  ['empresas/og-empresas-v2', 'empresas/og-empresas-v3'],
  ['eventos/og-serenata-cafayate-v2', 'eventos/og-serenata-cafayate-v3'],
  ['fotos/4x4/camioneta-4x4-baliza-cerros-nevados-lausof-v1', 'fotos/4x4/camioneta-4x4-baliza-cerros-nevados-lausof-v2'],
  ['fotos/4x4/camioneta-4x4-y-camion-termico-tierra-roja-lausof-v1', 'fotos/4x4/camioneta-4x4-y-camion-termico-tierra-roja-lausof-v2'],
  ['fotos/4x4/camionetas-4x4-barro-lausof-v1', 'fotos/4x4/camionetas-4x4-barro-lausof-v2'],
  ['fotos/4x4/camionetas-4x4-cerros-de-roca-lausof-v1', 'fotos/4x4/camionetas-4x4-cerros-de-roca-lausof-v2'],
  ['fotos/4x4/caravana-flota-tolar-grande-lausof-v1', 'fotos/4x4/caravana-flota-tolar-grande-lausof-v2'],
  ['fotos/autoelevadores/autoelevadores-lonking-patio-atras-lausof-v1', 'fotos/autoelevadores/autoelevadores-lonking-patio-atras-lausof-v2'],
  ['fotos/cargas-frio/camion-4x4-refrigerado-atardecer-lausof-v1', 'fotos/cargas-frio/camion-4x4-refrigerado-atardecer-lausof-v2'],
  ['fotos/cargas-frio/camion-4x4-refrigerado-frente-lausof-v1', 'fotos/cargas-frio/camion-4x4-refrigerado-frente-lausof-v2'],
  ['fotos/cargas-frio/camion-4x4-refrigerado-puertas-abiertas-lausof-v1', 'fotos/cargas-frio/camion-4x4-refrigerado-puertas-abiertas-lausof-v2'],
  ['fotos/cargas-frio/camion-termico-camino-nevado-lausof-v1', 'fotos/cargas-frio/camion-termico-camino-nevado-lausof-v2'],
  ['fotos/cargas-frio/camion-termico-furgon-abierto-rampa-lausof-v1', 'fotos/cargas-frio/camion-termico-furgon-abierto-rampa-lausof-v2'],
  ['fotos/cargas-frio/camion-termico-iveco-frente-volcan-lausof-v1', 'fotos/cargas-frio/camion-termico-iveco-frente-volcan-lausof-v2'],
  ['fotos/cargas-frio/camion-termico-iveco-puna-lausof-v1', 'fotos/cargas-frio/camion-termico-iveco-puna-lausof-v2'],
  ['fotos/cargas-frio/camion-termico-ripio-puna-lausof-v1', 'fotos/cargas-frio/camion-termico-ripio-puna-lausof-v2'],
  ['fotos/cargas-frio/camiones-termicos-y-camionetas-puna-lausof-v1', 'fotos/cargas-frio/camiones-termicos-y-camionetas-puna-lausof-v2'],
  ['fotos/cargas-frio/camioneta-y-camion-termico-altura-lausof-v1', 'fotos/cargas-frio/camioneta-y-camion-termico-altura-lausof-v2'],
  ['fotos/cargas-frio/camioneta-y-camion-termico-nieve-lausof-v1', 'fotos/cargas-frio/camioneta-y-camion-termico-nieve-lausof-v2'],
  ['fotos/pasajeros-combis/combi-sprinter-dique-lausof-v1', 'fotos/pasajeros-combis/combi-sprinter-dique-lausof-v2'],
  ['fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v1', 'fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-cartel-la-caldera-lausof-v1', 'fotos/pasajeros-combis/minibus-cartel-la-caldera-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-entrada-la-caldera-lausof-v1', 'fotos/pasajeros-combis/minibus-entrada-la-caldera-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-formaciones-de-roca-lausof-v1', 'fotos/pasajeros-combis/minibus-formaciones-de-roca-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-lago-cordillera-lausof-v1', 'fotos/pasajeros-combis/minibus-lago-cordillera-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-portal-fiambala-lausof-v1', 'fotos/pasajeros-combis/minibus-portal-fiambala-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-puente-la-caldera-lausof-v1', 'fotos/pasajeros-combis/minibus-puente-la-caldera-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-ruta-monte-lausof-v1', 'fotos/pasajeros-combis/minibus-ruta-monte-lausof-v2'],
  ['fotos/pasajeros-combis/minibus-salinas-grandes-reflejo-lausof-v1', 'fotos/pasajeros-combis/minibus-salinas-grandes-reflejo-lausof-v2'],
  ['fotos/turismo-destinos/purmamarca-cerro-de-los-siete-colores-lausof-v1', 'fotos/turismo-destinos/purmamarca-cerro-de-los-siete-colores-lausof-v2'],
  ['galeria/lausof-combis-vehiculos-turismo-salta-v2', 'galeria/lausof-combis-vehiculos-turismo-salta-v3'],
  ['galeria/lausof-minibus-nieve-v2', 'galeria/lausof-minibus-nieve-v3'],
  ['galeria/lausof-pasajeros-combi-cafayate-v2', 'galeria/lausof-pasajeros-combi-cafayate-v3'],
  ['galeria/lausof-salinasgrandes-combis-v2', 'galeria/lausof-salinasgrandes-combis-v3'],
  ['mineria-personal-v2', 'mineria-personal-v3'],
  ['nosotros-flota-mixta-lausof-v2', 'nosotros-flota-mixta-lausof-v3'],
  ['og-combi-dique', 'og-combi-dique-v2'],
  ['og-flota-v2', 'og-flota-v3'],
  ['og-mineria-v2', 'og-mineria-v3'],
  ['pasajeros-3-taller-v2', 'pasajeros-3-taller-v3'],
  ['pasajeros-4-ruta-v2', 'pasajeros-4-ruta-v3'],
  ['pasajeros-5-flota-v2', 'pasajeros-5-flota-v3'],
  ['personal/personal-1-lacaldera-v2', 'personal/personal-1-lacaldera-v3'],
  ['producciones/og-producciones-v2', 'producciones/og-producciones-v3'],
  ['refrigerados-3-interior-v2', 'refrigerados-3-interior-v3'],
  ['refrigerados-4-trasera-v2', 'refrigerados-4-trasera-v3'],
  ['unidades/amarok-v6-2023-v2', 'unidades/amarok-v6-2023-v3'],
  ['unidades/sprinter-2019-v2', 'unidades/sprinter-2019-v3'],
];

// Las que además cambiaron de medida: nombre nuevo → [ancho, alto].
export const MEDIDAS = {
  'fotos/turismo-destinos/purmamarca-cerro-de-los-siete-colores-lausof-v2': [1280, 732],
};

const PROPIO = 'scripts/fotos-renombradas.mjs';
const MANIFIESTO = 'assets/fotos/biblioteca.json';
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// El nombre entero: ni el final de otro (pasajeros-5-flota-v2 no es flota-v2)
// ni el principio de otra versión.
const REGLAS = RENOMBRADAS.map(([vieja, nueva]) =>
  [new RegExp(`(?<![\\w-])${escapar(basename(vieja))}(?=\\.|-movil|-\\d+w|[^\\w-]|$)`, 'g'), basename(nueva)]);

// El width y height del <img>, y el `ancho: …, alto: …` de los datos en scripts/.
const REGLAS_MEDIDA = Object.entries(MEDIDAS).flatMap(([nueva, [ancho, alto]]) => [
  [new RegExp(`(<img\\s[^>]*src="[^"]*/${escapar(basename(nueva))}\\.webp"[^>]*?\\swidth=")\\d+(" height=")\\d+`, 'g'), `$1${ancho}$2${alto}`],
  [new RegExp(`(/${escapar(basename(nueva))}\\.webp', ancho: )\\d+(, alto: )\\d+`, 'g'), `$1${ancho}$2${alto}`],
]);

/** El texto con los nombres nuevos, y su medida si cambió. Pura e idempotente. */
export const conNombresNuevos = (texto) => [...REGLAS, ...REGLAS_MEDIDA].reduce((t, [re, nueva]) => t.replace(re, nueva), texto);

const archivosDe = (carpeta, re) => (existsSync(join(raiz, carpeta)) ? readdirSync(join(raiz, carpeta), { recursive: true }) : [])
  .map((a) => join(carpeta, String(a))).filter((a) => re.test(a));
const textos = () => [...new Set([...paginas(), ...readdirSync(raiz).filter((a) => /\.(?:xml|txt|md|toml)$|^_(?:headers|redirects)$/.test(a)),
  ...archivosDe('css', /\.css$/), ...archivosDe('js', /\.js$/), ...archivosDe('scripts', /\.mjs$/), ...archivosDe('tests', /\.js$/), MANIFIESTO])]
  .filter((a) => a !== PROPIO);

// Archivos que siguen en assets/ con un nombre viejo (la foto, sus anchos y su recorte).
export function archivosViejos() {
  return RENOMBRADAS.flatMap(([vieja]) => {
    const re = new RegExp(`^${escapar(basename(vieja))}(?:-movil)?(?:-\\d+w)?\\.(?:webp|avif|jpg)$`);
    const carpeta = join('assets', dirname(vieja));
    return readdirSync(join(raiz, carpeta)).filter((a) => re.test(a)).map((a) => join(carpeta, a));
  });
}

const leer = (a) => readFileSync(join(raiz, a), 'utf8');
const sha = (a) => createHash('sha256').update(readFileSync(join(raiz, 'assets', a))).digest('hex');

// El manifiesto con nombre, sha256 y fecha de las fotos renombradas, sin
// entradas repetidas (dos ramas pueden sumar la misma), y los `usos` contados.
function manifiestoNuevo(texto, leerPagina) {
  const m = JSON.parse(conNombresNuevos(texto));
  const nuevas = new Set(RENOMBRADAS.map(([, n]) => n));
  const es = (archivo) => nuevas.has(archivo.replace(/\.(?:webp|jpg)$/, ''));
  for (const f of m.fotos) {
    if (es(`fotos/${f.archivo}`)) f.sha256 = sha(`fotos/${f.archivo}`);
    const medida = MEDIDAS[`fotos/${f.archivo.replace(/\.webp$/, '')}`];
    if (medida) [f.ancho, f.alto] = medida;
    f.usos = paginas().filter((p) => leerPagina(p).replace(/<!--[\s\S]*?-->/g, '').match(new RegExp(`<img\\s[^>]*src="/assets/fotos/${escapar(f.archivo)}"`))).sort();
  }
  const vistos = new Set();
  m.en_uso = m.en_uso.filter((e) => !vistos.has(e.archivo) && vistos.add(e.archivo))
    .map((e) => (es(e.archivo) ? { ...e, revisada: REVISADA, sha256: sha(e.archivo) } : e));
  return `${JSON.stringify(m, null, 1)}\n`;
}

/** Lo que cambiaría: { escribir: Map(archivo → texto), borrar: [archivos] }. */
export function pendiente() {
  const escribir = new Map();
  for (const a of textos()) {
    if (a === MANIFIESTO) continue;
    const t = leer(a); const n = conNombresNuevos(t);
    if (n !== t) escribir.set(a, n);
  }
  const t = leer(MANIFIESTO); const n = manifiestoNuevo(t, (p) => escribir.get(p) ?? leer(p));
  if (n !== t) escribir.set(MANIFIESTO, n);
  return { escribir, borrar: archivosViejos() };
}

function principal() {
  for (const [, nueva] of RENOMBRADAS) {
    if (!['webp', 'jpg'].some((e) => existsSync(join(raiz, 'assets', `${nueva}.${e}`)))) throw new Error(`falta assets/${nueva}`);
  }
  const { escribir, borrar } = pendiente();
  if (process.argv.includes('--comprobar')) {
    for (const a of escribir.keys()) console.log(`desactualizado ${a}`);
    for (const a of borrar) console.log(`sobra ${a}`);
    process.exit(escribir.size || borrar.length ? 1 : 0);
  }
  for (const [a, texto] of escribir) writeFileSync(join(raiz, a), texto);
  for (const a of borrar) rmSync(join(raiz, a));
  console.log(`${escribir.size} archivos con nombres nuevos, ${borrar.length} fotos viejas borradas.`);
  for (const s of ['recortes', 'imagenes', 'lastmod']) execFileSync(process.execPath, [join(raiz, 'scripts', `${s}.mjs`)], { stdio: 'inherit' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
