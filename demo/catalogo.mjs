/* =============================================================================
   EL CATÁLOGO DE LA COPIA — edge function de Netlify, detrás de la puerta
   -----------------------------------------------------------------------------
   Sólo la lleva el perfil `foursa` (scripts/entorno.mjs). Vive en demo/ y no en
   netlify/ por lo mismo que demo/llave.mjs: el deploy de producción la
   empaquetaría. `node scripts/demo.mjs armar` la copia al lado de la salida,
   con la lista de respaldo (sinMontos de lo que Apacheta sirve al armar).

   Por qué no un reenvío: la página pública de Apacheta admite pocas lecturas
   por conexión, y acá todos los visitantes salen por la misma. Una respuesta
   buena sirve a todos durante 5 minutos (Cache API de Netlify, compartida por
   región: docs.netlify.com/build/caching/cache-api, leída el 28/12/2026).

   Qué responde, en orden:
   1. lo guardado, si se leyó hace menos de 5 minutos;
   2. lo que Apacheta contesta ahora, si es un catálogo bueno (y se guarda);
   3. lo último bueno, si es de la versión de precios más nueva que se vio y no
      pasó las 24 horas;
   4. la misma lista sin montos: cada tarjeta queda con «Reservar».
   Un 429, un 500, una demora, un catálogo de prueba o el de otra empresa nunca
   pisan lo último bueno, y después de una lectura fallida se esperan 2 minutos
   para volver a pedir.

   Un almacén colgado no retiene la respuesta: una lectura que tarda más de
   ALMACEN_MAXIMO_MS cuenta como vacía, y las escrituras van por `seguir`
   (context.waitUntil de Netlify), que las termina después de responder: Netlify
   sostiene la función sólo hasta que esa promesa se cumple, así que cada
   escritura tiene su propio plazo, GUARDAR_MAXIMO_MS, y no el de las lecturas.
   Lo más que se tarda en responder son tres lecturas y un pedido: 6,5 s.

   `responder` recibe el reloj, el pedido y el almacén: los tests la corren con
   Node, sin red (tests/catalogo-copia.test.js).
   ============================================================================= */

export const RUTA = '/api/publico/foursa/catalogo';
export const ORIGEN = `https://getapacheta.com${RUTA}`;
export const EMPRESA = 'foursa';
export const IDIOMAS = ['es', 'en', 'pt'];
export const FRESCO_MS = 5 * 60 * 1000;
export const VIDA_MS = 24 * 60 * 60 * 1000;
export const PAUSA_MS = 2 * 60 * 1000;
export const TIEMPO_MAXIMO_MS = 5000; // con las lecturas del almacén, menos que los 8 s que espera js/tienda.js
export const ALMACEN_MAXIMO_MS = 500;
export const GUARDAR_MAXIMO_MS = 3000;

const versionDe = (json) => {
  const t = json.tarifario;
  return t && typeof t.version === 'string' && t.version ? `${t.version}|${t.huella || ''}` : null;
};

/** ¿Es el catálogo real de esta empresa, con su versión de precios? */
export const esBueno = (json) => Boolean(json && json.ok === true && json.demo === false
  && json.empresa && json.empresa.slug === EMPRESA
  && Array.isArray(json.servicios) && json.servicios.some(Boolean) && versionDe(json));

/** El mismo catálogo sin un solo monto: nombres y «Reservar». Es también la lista de respaldo del armado. */
export const sinMontos = (json) => ({
  ok: true,
  demo: false,
  empresa: { slug: json.empresa.slug, nombre: json.empresa.nombre },
  textos: json.textos || {},
  servicios: json.servicios.filter(Boolean).map((s) => ({
    id: s.id, clave: s.clave, nombre: s.nombre, descripcion: s.descripcion || null, precio: s.precio ? { tramos: [] } : null, reservar: s.reservar || null,
  })),
});

/** Cada «Reservar» va a la dirección de la tabla (reservas.direcciones del perfil); sin dirección, sin compra: nunca a la empresa de los precios. */
export const conDirecciones = (json, direcciones) => ({
  ...json, servicios: json.servicios.filter(Boolean).map((s) => ({ ...s, reservar: (s.precio && direcciones[s.clave]) || null })),
});

const CABECERAS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=60', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
const armarRespuesta = (json, estado, leido) => new Response(JSON.stringify(json), {
  status: 200, headers: { ...CABECERAS, 'X-Catalogo': estado, ...(leido ? { 'X-Catalogo-Leido': new Date(leido).toISOString() } : {}) },
});
const rechazo = (status, extra = {}) => new Response(null, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...extra } });

// El almacén: tres clases de entrada en la Cache API, con direcciones que no
// existen en el sitio. Si el almacén (o su promesa) falla o se cuelga, se sigue sin él.
const claveDe = (nombre) => `${ORIGEN}/copia/${nombre}`;
const conLimite = (ms, usar) => {
  let reloj;
  const limite = new Promise((listo) => { reloj = setTimeout(listo, ms, null); });
  return Promise.race([usar().catch(() => null), limite]).finally(() => clearTimeout(reloj));
};
const leer = (almacen, nombre) => conLimite(ALMACEN_MAXIMO_MS, async () => {
  const r = await (await almacen).match(claveDe(nombre));
  return r ? r.json() : null;
});
const guardar = (almacen, nombre, valor, ms) => conLimite(GUARDAR_MAXIMO_MS, async () => {
  await (await almacen).put(claveDe(nombre), new Response(JSON.stringify(valor), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${Math.round(ms / 1000)}` } }));
});

// Nada del visitante viaja: ni cookies, ni cabeceras, ni otro parámetro.
async function pedirVivo(idioma, pedir) {
  try {
    const r = await pedir(`${ORIGEN}?idioma=${idioma}`, { headers: { accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS) });
    if (r.status !== 200) return null;
    const json = await r.json();
    return esBueno(json) ? json : null;
  } catch { return null; }
}

export async function responder(request, { base, direcciones, almacen, seguir, pedir = fetch, ahora = Date.now }) {
  const respuesta = (json, ...resto) => armarRespuesta(conDirecciones(json, direcciones), ...resto);
  if (request.method !== 'GET') return rechazo(405, { Allow: 'GET' });
  const url = new URL(request.url);
  const idioma = url.searchParams.get('idioma');
  if (url.pathname !== RUTA || [...url.searchParams.keys()].join() !== 'idioma' || !IDIOMAS.includes(idioma)) return rechazo(400);

  const t = ahora();
  const guardado = await leer(almacen, idioma);
  if (guardado && t - guardado.leido < FRESCO_MS) return respuesta(guardado.json, 'guardado', guardado.leido);

  // Otra lectura en curso, o una que falló hace poco: con algo guardado no se
  // pide de nuevo; sin nada guardado, sólo se espera después de una falla.
  const pausa = await leer(almacen, `pausa-${idioma}`);
  const enPausa = pausa && t - pausa.desde < PAUSA_MS && (guardado || pausa.fallo);
  if (!enPausa) {
    const enCurso = guardar(almacen, `pausa-${idioma}`, { desde: t, fallo: false }, PAUSA_MS);
    seguir(enCurso);
    const json = await pedirVivo(idioma, pedir);
    if (json) {
      seguir(guardar(almacen, idioma, { leido: t, json }, VIDA_MS));
      seguir(guardar(almacen, 'version', { version: versionDe(json) }, VIDA_MS));
      return respuesta(json, 'vivo', t);
    }
    // Después de la otra: las dos escriben la misma entrada y vale la última.
    seguir(enCurso.then(() => guardar(almacen, `pausa-${idioma}`, { desde: t, fallo: true }, PAUSA_MS)));
  }

  if (!guardado) return respuesta(base[idioma], 'respaldo');
  const ultima = await leer(almacen, 'version');
  const vale = t - guardado.leido < VIDA_MS && ultima && ultima.version === versionDe(guardado.json);
  return vale ? respuesta(guardado.json, 'anterior', guardado.leido) : respuesta(sinMontos(guardado.json), 'sin-montos', guardado.leido);
}
