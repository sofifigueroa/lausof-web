// Vitrina (scripts/tienda.mjs): qué ofrece cada página, página → servicios del
// catálogo de Apacheta, en orden (el más pedido primero, UI-69; diseño en
// ~/lausof/web/demo-reservas-2026-11-06/3a-diseno-experiencia.md §2). Es el único dato
// propio de Web en la vitrina: precios, nombres, descripciones, vehículos y
// capacidades salen siempre del catálogo (contrato §3.2, RC-0b).
//
// Las claves son las del tarifario v2 (`productos.prod_id`). El catálogo se
// cruza por `servicios[].clave` y, si no la trae, por `servicios[].id`
// (pedido R13 a Apacheta, 7-contrato-overlay.md). Una clave que el catálogo
// no trae no dibuja su tarjeta (3a §3.3).

// Cada servicio: qué renglón de unidad lleva (4-textos §2.3; null = sin
// precio publicado, la tarjeta es «Pedir presupuesto») y su nombre en
// castellano en la semilla de la demo de Apacheta (lane/demo-semilla,
// scripts/demo/reservas/tarifario-v2-0411.json, columna tipo_de_servicio).
// El nombre sólo cruza el mapa con el catálogo mientras el catálogo no traiga
// `clave` (pedido R13); nunca se muestra: lo que se ve sale del catálogo.
const S = (unidad, nombre = null) => Object.freeze({ unidad, nombre });
export const SERVICIOS = Object.freeze({
  cafayate: S('excursion', 'Cafayate (Quebrada de las Conchas)'),
  tr_cafayate: S('traslado', 'Salta – Cafayate (un tramo)'),
  valles_1d: S('excursion', 'Vuelta a los Valles en 1 día (Cachi – Ruta 40 – Cafayate)'),
  valles_2d: S('varios_dias', 'Vuelta a los Valles Calchaquíes (noche en Cafayate o Cachi)'),
  valles_3d: S('varios_dias', 'Valles en 3 días (Cachi – Molinos – Angastaco – Cafayate)'),
  cachi: S('excursion', 'Cachi (Cuesta del Obispo y Los Cardones)'),
  tr_cachi: S('traslado', 'Salta – Cachi (un tramo)'),
  quebrada: S('excursion', 'Quebrada de Humahuaca (Purmamarca, Tilcara, Humahuaca)'),
  hornocal: S('excursion', 'Quebrada de Humahuaca + Serranías del Hornocal'),
  tr_purmamarca: S('traslado', 'Salta – Purmamarca (un tramo)'),
  tr_tilcara: S('traslado', 'Salta – Tilcara (un tramo)'),
  tr_humahuaca: S('traslado', 'Salta – Humahuaca (un tramo)'),
  salinas_purma: S('excursion', 'Salinas Grandes por Purmamarca y Cuesta de Lipán'),
  salinas_sac: S('excursion', 'Vuelta a las Nubes (S. A. de los Cobres – Salinas Grandes – Purmamarca)'),
  sac_viaducto: S('excursion', 'San Antonio de los Cobres y Viaducto La Polvorilla'),
  iruya_2d: S('varios_dias', 'Iruya en 2 días (noche en Iruya)'),
  tren_combo: S('tren', 'Tren a las Nubes «Solo Tren» + traslado privado (pasaje aparte)'),
  salta_jujuy: S('traslado', 'Salta – San Salvador de Jujuy (un tramo)'),
  aeropuerto: S('traslado', 'Aeropuerto – centro de Salta (un tramo)'),
  spa_ida: S('traslado', 'Salta – San Pedro de Atacama, solo ida'),
  spa_ida_vuelta: S('varios_dias', 'Salta – San Pedro de Atacama, ida y vuelta con un día libre'),
  uyuni_ida: S('traslado', 'Salta – Uyuni (pueblo), solo ida; el salar con operador boliviano, aparte'),
  // Por día: el renglón lleva los km incluidos de la opción (4-textos §2.3, por_dia).
  charter_dia: S('por_dia', 'Vehículo con chofer a disposición (día, hasta 250 km)'),
  charter_medio: S('traslado', 'Vehículo con chofer a disposición (4 h, hasta 40 km)'),
  // Sin renglón en el tarifario: Apacheta los lista con `precio: null` (R9; R14 para el resto).
  spa_vuelta: S(null, 'San Pedro de Atacama → Salta'),
  uyuni_vuelta: S(null, 'Uyuni → Salta'),
  '4x4_mensual': S(null),
  ev_carnaval: S(null), ev_serenata: S(null), ev_milagro: S(null), ev_trail: S(null), ev_semana_santa: S(null), ev_feriados: S(null),
  ev_recitales: S(null), ev_casamiento: S(null), ev_clubes: S(null), ev_golf: S(null), ev_peregrinacion: S(null), ev_estudio: S(null),
});

// El título del bloque (4-textos §2.1) es el nombre corto de la página, el de
// sus migas; sin migas, el <h1> de la página, que es su propio nombre para lo
// que ofrece.
// `titulo` (por idioma): el título del bloque de esa página, antes que las
//   migas, cuando el nombre de la miga calla algo que el precio necesita decir.
//   Sólo la 4x4: su miga es «Camionetas 4x4», pero el viajero siempre va con
//   chofer (regla de Lautaro), así que el bloque dice «4x4 con chofer».
// `cabeza`: servicio de la línea de precio del encabezado (null = sin línea).
// `barra`: la barra del teléfono pasa a WhatsApp · Reservar (3a §6.1).
// `tramos: 'primero'`: la tarjeta muestra sólo el primer tramo de personas (el
//   del vehículo más chico, que es el que la compra asigna a esas personas);
//   más personas, «Pedir presupuesto». Es la página de la 4x4 (3c §8): Web no
//   elige un vehículo, acota el rango a lo que la página ofrece. La página de
//   la combi muestra todos los tramos hasta que el catálogo publique el por día
//   por vehículo (R18, diferido por Apacheta 06/11: dato de la semilla).
// `despues`: el bloque va después de esa sección (por idioma) en lugar de
//   después de las migas.
const destino = (servicios, extra = {}) => ({ tipo: 'destino', bloques: [{ servicios: servicios.map((clave) => ({ clave })) }], cabeza: servicios[0], barra: true, ...extra });

const evento = (clave, extra = {}) => ({
  tipo: 'evento',
  // El vehículo con chofer por día, por tramo de personas, y el viaje del evento a medida (3c §8, wireframe 05).
  bloques: [{ servicios: [{ clave: 'charter_dia' }, { clave }] }],
  cabeza: null,
  barra: false,
  ...extra,
});

export const PAGINAS = Object.freeze({
  'traslado-salta-cafayate.html': destino(['cafayate', 'tr_cafayate', 'valles_2d'],
    { en: 'en/salta-to-cafayate-transfer.html', pt: 'pt/traslado-salta-cafayate.html' }),
  'traslado-salta-cachi.html': destino(['cachi', 'tr_cachi', 'valles_1d', 'valles_2d', 'valles_3d'],
    { en: 'en/salta-to-cachi-transfer.html' }),
  'traslado-salta-purmamarca-tilcara-humahuaca.html': destino(['quebrada', 'hornocal', 'tr_purmamarca', 'tr_tilcara', 'tr_humahuaca'],
    { en: 'en/salta-to-purmamarca-tilcara-humahuaca.html', pt: 'pt/traslado-salta-purmamarca-tilcara-humahuaca.html' }),
  'salinas-grandes-desde-salta.html': destino(['salinas_purma', 'salinas_sac'],
    { en: 'en/salinas-grandes-from-salta.html', pt: 'pt/salinas-grandes-saindo-de-salta.html' }),
  'traslado-salta-san-antonio-de-los-cobres.html': destino(['sac_viaducto'],
    { en: 'en/salta-to-san-antonio-de-los-cobres.html' }),
  'traslado-tren-a-las-nubes.html': destino(['tren_combo'],
    { en: 'en/train-to-the-clouds-transfer.html' }),
  'traslado-salta-jujuy.html': destino(['salta_jujuy'], { en: 'en/salta-to-jujuy-transfer.html' }),
  'traslado-aeropuerto-salta.html': destino(['aeropuerto'], { en: 'en/salta-airport-transfer.html' }),
  'traslado-salta-san-pedro-de-atacama.html': destino(['spa_ida', 'spa_ida_vuelta'],
    { en: 'en/salta-to-san-pedro-de-atacama.html', pt: 'pt/traslado-salta-san-pedro-de-atacama.html' }),
  'traslado-salta-uyuni.html': destino(['uyuni_ida'],
    { en: 'en/salta-to-uyuni.html', pt: 'pt/traslado-salta-uyuni.html' }),
  // Sentido inverso: sin renglón en el tarifario hasta R9; sólo «Pedir presupuesto».
  'traslado-san-pedro-de-atacama-salta.html': destino(['spa_vuelta'],
    { tipo: 'presupuesto', cabeza: null, barra: false, en: 'en/san-pedro-de-atacama-to-salta.html' }),
  'traslado-uyuni-salta.html': destino(['uyuni_vuelta'],
    { tipo: 'presupuesto', cabeza: null, barra: false, en: 'en/uyuni-to-salta.html' }),
  'viajes-internacionales.html': destino(['spa_ida', 'spa_ida_vuelta', 'uyuni_ida'],
    { cabeza: null, barra: false, en: 'en/international-trips.html' }),
  'alquiler-combi-con-chofer-salta.html': destino(['charter_dia', 'charter_medio'],
    { en: 'en/minibus-with-driver-salta.html' }),
  'alquiler-4x4.html': {
    tipo: 'destino',
    bloques: [
      { servicios: [{ clave: 'charter_dia', tramos: 'primero' }, { clave: 'charter_medio', tramos: 'primero' }] },
      // La 4x4 mensual para empresas: presupuesto, después de la sección que la presenta (3a §2, A7).
      { servicios: [{ clave: '4x4_mensual' }], despues: { es: 'para-quien', en: 'who-its-for' } },
    ],
    cabeza: 'charter_dia',
    cabezaTramos: 'primero',
    barra: true,
    // El turista siempre va con chofer: el bloque lo dice aunque la miga no (ver `titulo` arriba).
    titulo: { es: '4x4 con chofer', en: '4x4 with a driver' },
    en: 'en/4x4-rental.html',
  },
  // Eventos y grupos (3c §8): el vehículo por día con precio + el viaje del evento a medida.
  'traslado-carnaval-quebrada-de-humahuaca.html': evento('ev_carnaval', { en: 'en/transfer-carnival-quebrada-de-humahuaca.html' }),
  'traslado-serenata-a-cafayate.html': evento('ev_serenata'),
  'traslados-fiesta-del-milagro.html': evento('ev_milagro'),
  'traslados-trail-jujuy-utmb.html': evento('ev_trail', { en: 'en/jujuy-utmb-trail-race-transfers.html' }),
  'semana-santa-salta-jujuy.html': evento('ev_semana_santa', { en: 'en/holy-week-salta-jujuy.html' }),
  'feriados-fines-de-semana-largos.html': evento('ev_feriados'),
  'charter-recitales.html': evento('ev_recitales'),
  'traslados-casamientos.html': evento('ev_casamiento', { en: 'en/wedding-transportation.html' }),
  'clubes-deportivos.html': evento('ev_clubes'),
  'golf-torneos.html': evento('ev_golf'),
  'peregrinaciones-eventos.html': evento('ev_peregrinacion'),
  'viajes-de-estudio.html': evento('ev_estudio'),
});

// Hub de turismo (3a §2, wireframe 02): cada tarjeta de circuito, en el orden
// en que aparece en la página, suma la zona de precio del día completo y
// «Reservar»; un solo contador «Personas» bajo la bajada las mueve a todas (3c §3).
export const HUB = Object.freeze({
  paginas: { es: 'turismo.html', en: 'en/tours-and-transfers.html', pt: 'pt/passeios-e-traslados.html' },
  circuitos: ['cafayate', 'cachi', 'quebrada', 'salinas_purma', 'iruya_2d', 'sac_viaducto'], // Iruya: la tarjeta dice «En dos días»
  // La línea de la tarjeta donde reserva un servicio más preciso que el viaje a
  // pedido de www (scripts/tarjetas-datos.mjs): dice lo que dice el nombre del
  // servicio. Salinas va por Purmamarca y Cuesta de Lipán, no por San Antonio
  // de los Cobres; el Hornocal es otro servicio de la Quebrada.
  lineas: {
    quebrada: {
      es: 'El cerro de los Siete Colores y los pueblos de la Quebrada.',
      en: 'The Cerro de los Siete Colores and the villages of the gorge.',
      pt: 'O Cerro de los Siete Colores e os povoados da Quebrada.',
    },
    salinas_purma: {
      es: 'Por Purmamarca y la Cuesta de Lipán, en unidades preparadas para la altura.',
      en: 'Through Purmamarca and the Cuesta de Lipán, in vehicles prepared for altitude.',
      pt: 'Por Purmamarca e pela Cuesta de Lipán, em veículos preparados para a altitude.',
    },
  },
});

// En qué unidad se viaja, donde la página lo dice de otro modo que el servicio
// que se reserva: www cotiza cada viaje y elige la unidad por el camino; el
// catálogo la da por la cantidad de personas, igual en todos los servicios
// (TRAMOS_DICHOS; si cambia, armar lo avisa). Cada par: la frase de www, que
// aparece una sola vez en <main>, y la de la vitrina; en el orden de la página.
export const TRAMOS_DICHOS = '1-4 camioneta 4x4, 5-19 combi 19+1';
export const UNIDADES = Object.freeze({
  'turismo.html': [
    ['o solo ida como traslado. Combi.', 'o solo ida como traslado. Combi o 4x4, según el grupo.'],
    ['En las rutas asfaltadas, una combi de 19+1 plazas. Donde el camino pasa a ser de ripio o sube a la Puna (Iruya, el Hornocal), usamos una camioneta 4x4 o una combi preparada para esos caminos. Se lo indicamos al cotizar, para que no haya sorpresas al momento de la búsqueda.',
      'Depende de cuántas personas viajen: hasta 4, en camioneta 4x4; de 5 a 19, en una combi de 19+1 plazas. Es así en todos los destinos, en asfalto o en ripio, y la tarjeta de cada destino muestra la unidad para su grupo.'],
  ],
  'en/tours-and-transfers.html': [
    ['or one way as a transfer. Minibus.', 'or one way as a transfer. Minibus or 4x4, depending on the group.'],
    ['On the paved routes, a 19-seat minibus. Where the road turns to gravel or climbs into the Puna (Iruya, the Hornocal, the approach to the salt flats), we use a 4x4 pickup or a minibus prepared for those roads. We tell you which one when we quote, so there are no surprises at pickup.',
      'It depends on how many of you are traveling: up to 4 people, a 4x4 pickup; 5 to 19, a 19-seat minibus. It is the same for every destination, on paved or gravel roads, and each destination card shows the vehicle for your group.'],
  ],
  'pt/passeios-e-traslados.html': [
    ['ou só ida como traslado. Van.', 'ou só ida como traslado. Van ou 4x4, conforme o grupo.'],
    ['Nas estradas asfaltadas, uma van de 19+1 lugares. Onde a estrada passa a ser de cascalho ou sobe muito (Iruya, o Hornocal), usamos uma caminhonete 4x4 ou uma van preparada para esses caminhos. Informamos no orçamento, para que não haja surpresas na hora de buscar vocês.',
      'Depende de quantas pessoas viajam: até 4, em caminhonete 4x4; de 5 a 19, em uma van de 19+1 lugares. É assim em todos os destinos, no asfalto ou no cascalho, e o cartão de cada destino mostra o veículo para o seu grupo.'],
  ],
  'traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Traslado en combi de Salta a Purmamarca', 'Traslado privado de Salta a Purmamarca'],
    ['Una combi privada de 19+1 plazas con chofer profesional, desde su hotel', 'Un viaje privado con chofer profesional, en camioneta 4x4 hasta 4 personas y en combi de 19+1 plazas de 5 a 19, desde su hotel'],
    ['Combi privada de 19+1 plazas; 4x4 o combi para ripio con el Hornocal', 'Camioneta 4x4 hasta 4 personas; combi de 19+1 plazas de 5 a 19'],
    ['Combi privada de 19+1 plazas con chofer, desde', 'Camioneta 4x4 o combi de 19+1 plazas con chofer, según el grupo, desde'],
    ['Una combi privada de 19+1 plazas con chofer profesional; para más', 'Una unidad privada con chofer profesional: camioneta 4x4 hasta 4 personas, combi de 19+1 plazas de 5 a 19; para más'],
    ['Cotizamos la combi completa', 'Cotizamos la unidad completa'],
  ],
  'en/salta-to-purmamarca-tilcara-humahuaca.html': [
    ['Salta to Purmamarca, Tilcara and Humahuaca by private minibus.', 'Private transfer from Salta to Purmamarca, Tilcara and Humahuaca.'],
    ['A private 19-seat minibus with a professional driver, from your hotel', 'A private trip with a professional driver, in a 4x4 pickup for up to 4 people or a 19-seat minibus for 5 to 19, from your hotel'],
    ['A private 19-seat minibus; a 4x4 or gravel-ready minibus for the Hornocal', '4x4 pickup for up to 4 people; 19-seat minibus for 5 to 19'],
    ['A private 19-seat minibus with a driver, from', 'A private 4x4 pickup or 19-seat minibus with a driver, depending on your group, from'],
    ['A private 19-seat minibus for the group, with a professional driver; a group of 4 to 10 travels with room to spare, and larger groups', 'A private vehicle with a professional driver: a 4x4 pickup for up to 4 people, a 19-seat minibus for 5 to 19; larger groups'],
  ],
  'pt/traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Traslado de van de Salta a Purmamarca', 'Traslado privativo de Salta a Purmamarca'],
    ['Uma van privativa de 19+1 lugares com motorista profissional, do seu hotel', 'Uma viagem privativa com motorista profissional, em caminhonete 4x4 até 4 pessoas e em van de 19+1 lugares de 5 a 19, do seu hotel'],
    ['Van privativa de 19+1 lugares; 4x4 ou van para cascalho no Hornocal', 'Caminhonete 4x4 até 4 pessoas; van de 19+1 lugares de 5 a 19'],
    ['Van privativa de 19+1 lugares com motorista, do seu', 'Caminhonete 4x4 ou van de 19+1 lugares com motorista, conforme o grupo, do seu'],
    ['Uma van privativa de 19+1 lugares para o grupo, com motorista profissional: um grupo de 4 a 10 pessoas viaja com espaço de sobra, e os grupos maiores', 'Um veículo privativo com motorista profissional: caminhonete 4x4 até 4 pessoas, van de 19+1 lugares de 5 a 19; os grupos maiores'],
    ['O orçamento é da van inteira', 'O orçamento é do veículo inteiro'],
  ],
});

/** Los servicios con precio del catálogo cuya unidad por personas no es la que dicen los textos de UNIDADES. */
export const unidadesDistintas = (catalogo) => catalogo.servicios
  .filter((s) => s && s.precio && (s.precio.tramos || []).map((x) => `${x.pasajeros_min}-${x.pasajeros_max} ${x.vehiculo}`).join(', ') !== TRAMOS_DICHOS)
  .map((s) => s.clave || s.id);

/** Idioma de un archivo del sitio por su carpeta. */
export const idiomaDe = (archivo) => (archivo.startsWith('en/') ? 'en' : archivo.startsWith('pt/') ? 'pt' : 'es');

/**
 * Lo que la vitrina pone en un archivo, en su idioma, o null si no lleva nada.
 */
export function ofertaDe(archivo) {
  const idioma = idiomaDe(archivo);
  for (const [es, p] of Object.entries(PAGINAS)) {
    const propio = idioma === 'es' ? es : p[idioma];
    if (propio !== archivo) continue;
    return { ...p, idioma, es };
  }
  return null;
}
