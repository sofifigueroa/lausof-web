/* =============================================================================
   PERFILES DE ENTORNO — producción (www.lausof.com) y la demo de la vitrina
   -----------------------------------------------------------------------------
   El único lugar donde producción y la demo difieren. La vitrina (catálogo,
   «Reservar», chat) y el armado de la demo (scripts/demo.mjs) leen de acá sus
   hosts y sus llaves de encendido; nada más en el repo nombra un host de la
   demo. Diseño: ~/lausof/web/demo-reservas-2026-11-06/3b-diseno-entorno.md §1.2.

   Excepción a la regla «sin entornos de prueba» pedida por Lautaro el
   06/11/2026: ver CLAUDE.md de este repo. Se cierra el día que la vitrina se
   enciende en producción (3b §7): ese mismo release borra el perfil demo.

   Lo que vale para los dos:
   - `tienda.clave` es la clave PÚBLICA del chat (asistente_sitios.clave_publica
     de Apacheta). Es pública por diseño, como el ID de GA4.
   - Ningún precio vive en el repo: la vitrina lee el catálogo de
     `{tienda.sitio}/api/publico/{empresa}/catalogo` en el navegador.
   - `pendientes` dice qué falta para que el perfil esté completo. Mientras haya
     algo, `node scripts/demo.mjs comprobar` sale en rojo y lo nombra.
   ============================================================================= */

export const HOST_PRODUCCION = 'https://www.lausof.com';
export const GA4_PRODUCCION = 'G-GHHRS5LDE7';

// Sitio de Netlify de producción (WEB-LANE-HANDOFF, «Procedimiento de deploy»).
// `publicar` rehúsa este id pase lo que pase.
export const NETLIFY_PRODUCCION = { id: '0abef4b8-2f02-4123-9f79-fcfd58750ac8', nombre: 'lausof' };

// Orígenes de Apacheta (handoff de Apacheta asistente-demo-plan-0611.md §3):
// las rutas son las mismas en los dos, cambian sólo las dos URL base.
export const APACHETA = {
  produccion: { app: 'https://app.getapacheta.com', sitio: 'https://getapacheta.com' },
  demo: { app: 'https://apacheta-demo.vercel.app', sitio: 'https://apacheta-demo-sitio.vercel.app' },
};

export const PERFILES = {
  produccion: {
    nombre: 'produccion',
    host: HOST_PRODUCCION,
    indexar: true,          // robots con Sitemap, sitemap.xml, IndexNow, Search Console
    ga4: GA4_PRODUCCION,
    marcaDemo: false,
    netlify: NETLIFY_PRODUCCION,
    tienda: {
      activa: false,        // pasa a true sólo en el release que enciende la vitrina (3b §7)
      ...APACHETA.produccion,
      empresa: 'lausof',
      clave: null,
    },
    pendientes: [],
  },
  demo: {
    nombre: 'demo',
    // Sitio de Netlify creado el 06/11/2026 por el CLI en el equipo Free
    // «Proyecto 0», sin git ni dominio propio.
    host: 'https://lausof-demo-uvhgjf.netlify.app',
    indexar: false,
    // Opción B de 3b §4: sin GA4 en la demo. La cuenta de servicio de
    // medición es Viewer de la propiedad y la Admin API respondió 403 al crear
    // una propiedad aparte (06/11/2026). Con un ID de demo, va acá y O1 cambia
    // el ID en vez de sacar las dos líneas de gtag.
    ga4: null,
    marcaDemo: true,
    netlify: { id: '6050134e-9ca4-4c37-b621-ae3536fb8e29', nombre: 'lausof-demo-uvhgjf' },
    // Llave del enlace de acceso (3b §3): en el Llavero de la Mac y en la
    // variable DEMO_LLAVE del sitio de Netlify. Nunca en el repo.
    llave: { servicio: 'lausof-demo-llave', cuenta: 'lausof-web', variable: 'DEMO_LLAVE' },
    tienda: {
      activa: true,
      ...APACHETA.demo,
      empresa: 'lausof',
      // Clave pública del chat de la demo (asistente_sitios.clave_publica de la
      // base demo de Apacheta), recibida el 18/11/2026 y renovada el 24/11/2026
      // tras el redeploy de la demo de Apacheta. Pública por diseño: va
      // en el <script> del chat de cada página de la demo (3b §1.2).
      clave: 'HLJSubejtGcL-e-RntiPONFh9N7KiRgv',
    },
    // Lo que falta de Apacheta (main lo pasa en una línea). Al llegar, se
    // completa el valor de arriba y se borra su renglón. Hosts confirmados en
    // línea y clave recibida el 18/11/2026 (catálogo 200 con "demo": true y
    // CORS para el host de la demo).
    pendientes: [],
  },
};

// La copia de lausof.com sobre las reservas de PRODUCCIÓN de Foursa (Lautaro,
// 28/12/2026): el mismo sitio de Netlify, la misma puerta y el mismo noindex
// que la demo, con el catálogo real. Lo que la distingue de la demo son estos
// valores; las guardias de scripts/demo.mjs (G6, G7, C4) y js/precios-host.js
// (G10) exigen cada uno. Encender algo es cambiar un renglón.
// La empresa de demostración que recibe las reservas de la copia, y sus servicios: la
// misma clave que en el catálogo de Foursa (`demo.mjs precios` compara los dos).
const EMPRESA_DE_RESERVAS = 'transportes-alto-toro';
const SERVICIOS_CON_RESERVA = [
  'aeropuerto_centro_de_salta_un_tramo',
  'cachi_cuesta_del_obispo_y_los_cardones',
  'cafayate_quebrada_de_las_conchas',
  'city_tour_salta_y_san_lorenzo',
  'iruya_en_2_dias_noche_en_iruya',
  'iruya_en_el_dia',
  'quebrada_de_humahuaca_purmamarca_tilcara',
  'quebrada_de_humahuaca_serranias_del_horn',
  'salinas_grandes_por_purmamarca_y_cuesta',
  'salta_cachi_un_tramo',
  'salta_cafayate_un_tramo',
  'salta_humahuaca_un_tramo',
  'salta_purmamarca_un_tramo',
  'salta_san_pedro_de_atacama_ida_y_vuelta',
  'salta_san_pedro_de_atacama_solo_ida',
  'salta_san_salvador_de_jujuy_un_tramo',
  'salta_tilcara_un_tramo',
  'san_antonio_de_los_cobres_y_viaducto_la',
  'tren_a_las_nubes_solo_tren_traslado_priv',
  'valles_en_3_dias_cachi_molinos_angastaco',
  'vehiculo_con_chofer_a_disposicion_4_h_ha',
  'vehiculo_con_chofer_a_disposicion_dia_ha',
  'vuelta_a_las_nubes_s_a_de_los_cobres_sal',
  'vuelta_a_los_valles_calchaquies_noche_en',
  'vuelta_a_los_valles_en_1_dia_cachi_ruta',
];
PERFILES.foursa = {
  ...PERFILES.demo,
  nombre: 'foursa',
  marcaDemo: false,          // sin franja «precios de prueba · no se cobra» ni «[Demo]»: serían falsas
  tienda: {
    activa: true,
    ...APACHETA.produccion,
    empresa: 'foursa',
    preciosReales: true,     // el catálogo tiene que decir "demo": false; uno de prueba no muestra montos
    catalogoPropio: true,    // el navegador pide el catálogo a esta misma dirección y lo contesta demo/catalogo.mjs
    clave: null,             // chat: apagado. Encender = la clave pública del sitio en Apacheta
    volver: true,            // «Reservar» manda `desde` (la página a la que se vuelve). Pide el origen de la copia en la lista de sitios de la empresa de las reservas
    // Los precios son de `empresa`; las reservas las recibe esta otra, de demostración. El único lugar con sus direcciones.
    reservas: {
      empresa: EMPRESA_DE_RESERVAS,
      catalogo: `${APACHETA.produccion.sitio}/api/publico/${EMPRESA_DE_RESERVAS}/catalogo?idioma=es`,
      // clave del servicio → dirección de «Reservar»
      direcciones: Object.fromEntries(SERVICIOS_CON_RESERVA.map((clave) => [clave, `${APACHETA.produccion.sitio}/${EMPRESA_DE_RESERVAS}/reservar?servicio=${clave}&idioma=es`])),
    },
    arrepentimiento: `${APACHETA.produccion.sitio}/${EMPRESA_DE_RESERVAS}/cancelar`, // «Botón de arrepentimiento» del pie: la dirección en la empresa de las reservas. Vacío = el pie no lo lleva
    // Sin precio ni «Reservar», con «Consultar por WhatsApp». Encender uno = sacarlo de la lista,
    // pero no alcanza con que los precios coincidan: los motivos y quién da el sí están en
    // WEB-LANE-HANDOFF.md, «San Pedro de Atacama y Uyuni en la copia» (30/12/2026).
    consultar: ['spa_ida', 'spa_ida_vuelta', 'uyuni_ida'],
    elecciones: { porPersona: 'nunca' },
  },
  pendientes: [],
};

// Lo que el sitio de la copia muestra hoy: scripts/demo.mjs lo usa si no se le
// pasa --perfil. Volver a la demo es poner 'demo' acá (o --perfil demo una vez).
export const COPIA_VIGENTE = 'foursa';

export const perfil = (nombre) => {
  const p = PERFILES[nombre];
  if (!p) throw new Error(`perfil desconocido: ${nombre} (hay: ${Object.keys(PERFILES).join(', ')})`);
  return p;
};

// Hosts de producción de lausof.com. Cualquier otro host (la demo, localhost)
// no es producción. Lo usa js/precios-host.js con la misma lista.
export const HOSTS_PRODUCCION = ['www.lausof.com', 'lausof.com'];
