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
  // Con permiso de viaje por salida: el renglón dice con cuánta anticipación se reserva.
  spa_ida: S('internacional', 'Salta – San Pedro de Atacama, solo ida'),
  spa_ida_vuelta: S('internacional_varios_dias', 'Salta – San Pedro de Atacama, ida y vuelta con un día libre'),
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
// que se reserva: www cotiza cada viaje y elige la unidad por el camino, la
// época o el equipaje, o nombra sólo la combi; el catálogo la da por la cantidad
// de personas, igual en todos los servicios (TRAMOS_DICHOS; si cambia, armar lo
// avisa). Cada par: la frase de www y la de la vitrina. En UNIDADES, las de
// <main>, en el orden de la página y una vez por cada vez que aparece; en
// UNIDADES_HEAD, las de <head> (título, descripciones y JSON-LD), que cambian
// en todos los lugares donde están. Los viajes internacionales llevan además acá
// su respuesta de «¿Cuánto cuesta?» y lo que el viaje incluye.
// Los eventos conservan su combi: son viajes de grupo, a medida.
export const TRAMOS_DICHOS = '1-4 camioneta 4x4, 5-19 combi 19+1';
const TRAMOS = {
  es: 'Camioneta 4x4 hasta 4 personas; combi de 19+1 plazas de 5 a 19',
  en: '4x4 pickup for up to 4 people; 19-seat minibus for 5 to 19',
  pt: 'Caminhonete 4x4 até 4 pessoas; van de 19+1 lugares de 5 a 19',
};
const VIAJE = {
  es: 'viaje privado con chofer profesional, en camioneta 4x4 hasta 4 personas y en combi de 19+1 plazas de 5 a 19',
  en: 'A private trip with a professional driver, in a 4x4 pickup for up to 4 people or a 19-seat minibus for 5 to 19',
  pt: 'viagem privativa com motorista profissional, em caminhonete 4x4 até 4 pessoas e em van de 19+1 lugares de 5 a 19',
};
const HASTA_4 = {
  es: 'Camionetas 4x4 para grupos de hasta 4 personas',
  en: '4x4 pickups for groups of up to 4',
  pt: 'Caminhonetes 4x4 para grupos de até 4 pessoas',
};
const EN_LA_TARJETA = {
  es: 'La tarjeta de cada servicio muestra la unidad para su grupo',
  en: 'The card for each service shows the vehicle for your group',
};
const FOTO_4X4 = {
  es: 'Una camioneta 4x4 de Lausof en un camino de ripio.',
  en: 'A Lausof 4x4 pickup on a gravel road.',
};
const POR_GRUPO = {
  es: 'La unidad depende de cuántas personas viajen: hasta 4, en camioneta 4x4; de 5 a 19, en una combi de 19+1 plazas.',
  en: 'The vehicle depends on how many of you are traveling: up to 4 people, a 4x4 pickup; 5 to 19, a 19-seat minibus.',
  pt: 'O veículo depende de quantas pessoas viajam: até 4, em caminhonete 4x4; de 5 a 19, em uma van de 19+1 lugares.',
};
const PRECIO_EN_LA_TARJETA = {
  es: 'El precio de cada viaje está en su tarjeta, en «Precios y reserva», más arriba en esta página. Es el total por la unidad completa, privada y con chofer, según cuántas personas viajan: hasta 4, en camioneta 4x4; de 5 a 19, en combi de 19+1 plazas. Para otro recorrido o un grupo más grande, el presupuesto se arma por WhatsApp.',
  en: 'The price of each trip is on its card, in «Prices and booking», further up this page. It is the total for the whole private vehicle, with a driver, by how many people travel: up to 4, in a 4x4 pickup; 5 to 19, in a 19-seat minibus. For a different route or a larger group, the quote is put together on WhatsApp.',
  pt: 'O preço de cada viagem está no seu cartão, em «Preços e reserva», mais acima nesta página. É o total pelo veículo inteiro, privativo e com motorista, conforme quantas pessoas viajam: até 4, em caminhonete 4x4; de 5 a 19, em van de 19+1 lugares. Para outro roteiro ou um grupo maior, o orçamento é montado pelo WhatsApp.',
};
const PERMISO = {
  es: ['<b>Seguro de pasajeros</b> vigente', '<b>Permiso internacional</b> tramitado por nosotros'],
  en: ['<b>Passenger insurance</b> in force', '<b>International trip permit</b> filed by us'],
  pt: ['<b>Seguro de passageiros</b> em dia', '<b>Autorização internacional</b> providenciada por nós'],
};
const INCLUYE = {
  es: (pais) => [`permiso internacional de la unidad, seguro con extensión a ${pais} y las paradas del grupo`, 'permiso internacional de la unidad y las paradas del grupo'],
  en: (pais) => [`the vehicle's international trip permit, insurance extended to ${pais} and your stops`, "the vehicle's international trip permit and your stops"],
  pt: (pais) => [`autorização internacional do veículo, seguro com extensão para ${pais} e paradas do grupo`, 'autorização internacional do veículo e paradas do grupo'],
};
const ANTICIPACION = {
  es: (pais) => [`una semana de anticipación. La unidad viaja con su seguro con extensión a ${pais}.`, 'una semana de anticipación.'],
  en: (pais) => [`Book at least a week ahead. The vehicle travels with its insurance extended to ${pais}.`, 'Book at least a week ahead.'],
  pt: (pais) => [`uma semana de antecedência. O veículo viaja com seguro com extensão para ${pais}.`, 'uma semana de antecedência.'],
};
const VIAJES_INTERNACIONALES = {
  'traslado-salta-san-pedro-de-atacama.html': [
    PERMISO.es, INCLUYE.es('Chile'), ANTICIPACION.es('Chile'),
    ['El precio depende de la fecha, de cuántos viajan, de si es solo ida o ida y vuelta y de la unidad que hace falta. Envíenos esos datos y le respondemos con la cotización.', PRECIO_EN_LA_TARJETA.es],
  ],
  'en/salta-to-san-pedro-de-atacama.html': [
    PERMISO.en, INCLUYE.en('Chile'), ANTICIPACION.en('Chile'),
    ['The price depends on the date, the number of travelers, one way or return, and the vehicle the group needs. Send us those details and we reply with a price.', PRECIO_EN_LA_TARJETA.en],
  ],
  'pt/traslado-salta-san-pedro-de-atacama.html': [
    PERMISO.pt, INCLUYE.pt('o Chile'), ANTICIPACION.pt('o Chile'),
    ['O preço depende da data, de quantas pessoas viajam, de ser só ida ou ida e volta e do veículo necessário. Mande esses dados e respondemos com o orçamento.', PRECIO_EN_LA_TARJETA.pt],
  ],
  'traslado-san-pedro-de-atacama-salta.html': [PERMISO.es, INCLUYE.es('Chile'), ANTICIPACION.es('Chile')],
  'en/san-pedro-de-atacama-to-salta.html': [PERMISO.en, INCLUYE.en('Chile'), ANTICIPACION.en('Chile')],
  'traslado-salta-uyuni.html': [PERMISO.es, INCLUYE.es('Bolivia'), ANTICIPACION.es('Bolivia')],
  'en/salta-to-uyuni.html': [PERMISO.en, INCLUYE.en('Bolivia'), ANTICIPACION.en('Bolivia')],
  'pt/traslado-salta-uyuni.html': [PERMISO.pt, INCLUYE.pt('a Bolívia'), ANTICIPACION.pt('a Bolívia')],
  'traslado-uyuni-salta.html': [
    PERMISO.es,
    ['Chofer profesional, permiso internacional de la unidad, seguro con extensión a Bolivia, sin cambiar de vehículo', 'Chofer profesional y permiso internacional de la unidad, sin cambiar de vehículo'],
    ANTICIPACION.es('Bolivia'),
  ],
  'en/uyuni-to-salta.html': [
    PERMISO.en,
    ["Professional driver, the vehicle's international trip permit, insurance extended to Bolivia, same vehicle all the way", "Professional driver and the vehicle's international trip permit, same vehicle all the way"],
    ANTICIPACION.en('Bolivia'),
  ],
  'viajes-internacionales.html': [
    PERMISO.es,
    ['Chofer profesional, el permiso de viaje internacional de la unidad y el seguro con extensión al país de destino', 'Chofer profesional y el permiso de viaje internacional de la unidad'],
    ['<b>Seguro con extensión al país de destino.</b> La unidad viaja con la cobertura que exige el permiso internacional.', '<b>El trámite lo hacemos nosotros.</b> Tramitamos el permiso de viaje internacional de la unidad y le decimos qué documentos lleva cada pasajero.'],
  ],
  'en/international-trips.html': [
    PERMISO.en,
    ["Professional driver, the vehicle's international trip permit and insurance extended to the destination country", "Professional driver and the vehicle's international trip permit"],
    ['<b>Insurance extended to the destination country.</b> The vehicle travels with the cover the international permit requires.', "<b>We handle the paperwork.</b> We file the vehicle's international trip permit and tell you which documents each passenger needs."],
  ],
};
export const UNIDADES = Object.freeze({
  ...VIAJES_INTERNACIONALES,
  'turismo.html': [
    ['Combi o 4x4, según el grupo y el equipaje.', 'Combi o 4x4, según el grupo.'],
    ['o solo ida como traslado. Combi.', 'o solo ida como traslado. Combi o 4x4, según el grupo.'],
    ['Camionetas 4x4 para ripio y altura', `${HASTA_4.es}, preparadas para ripio y altura`],
    ['En las rutas asfaltadas, una combi de 19+1 plazas. Donde el camino pasa a ser de ripio o sube a la Puna (Iruya, el Hornocal), usamos una camioneta 4x4 o una combi preparada para esos caminos. Se lo indicamos al cotizar, para que no haya sorpresas al momento de la búsqueda.',
      'Depende de cuántas personas viajen: hasta 4, en camioneta 4x4; de 5 a 19, en una combi de 19+1 plazas. Es así en todos los destinos, en asfalto o en ripio, y la tarjeta de cada destino muestra la unidad para su grupo.'],
  ],
  'en/tours-and-transfers.html': [
    ['Minibus or 4x4, chosen for the group and the luggage.', 'Minibus or 4x4, depending on the group.'],
    ['or one way as a transfer. Minibus.', 'or one way as a transfer. Minibus or 4x4, depending on the group.'],
    ['4x4 pickups for gravel roads and high altitude', `${HASTA_4.en}, prepared for gravel roads and high altitude`],
    ['On the paved routes, a 19-seat minibus. Where the road turns to gravel or climbs into the Puna (Iruya, the Hornocal, the approach to the salt flats), we use a 4x4 pickup or a minibus prepared for those roads. We tell you which one when we quote, so there are no surprises at pickup.',
      'It depends on how many of you are traveling: up to 4 people, a 4x4 pickup; 5 to 19, a 19-seat minibus. It is the same for every destination, on paved or gravel roads, and each destination card shows the vehicle for your group.'],
  ],
  'pt/passeios-e-traslados.html': [
    ['Van ou 4x4, conforme o grupo e a bagagem.', 'Van ou 4x4, conforme o grupo.'],
    ['ou só ida como traslado. Van.', 'ou só ida como traslado. Van ou 4x4, conforme o grupo.'],
    ['Caminhonetes 4x4 para cascalho e altitude', `${HASTA_4.pt}, preparadas para cascalho e altitude`],
    ['Nas estradas asfaltadas, uma van de 19+1 lugares. Onde a estrada passa a ser de cascalho ou sobe muito (Iruya, o Hornocal), usamos uma caminhonete 4x4 ou uma van preparada para esses caminhos. Informamos no orçamento, para que não haja surpresas na hora de buscar vocês.',
      'Depende de quantas pessoas viajam: até 4, em caminhonete 4x4; de 5 a 19, em uma van de 19+1 lugares. É assim em todos os destinos, no asfalto ou no cascalho, e o cartão de cada destino mostra o veículo para o seu grupo.'],
  ],
  'traslado-salta-cafayate.html': [
    ['Traslado de Salta a Cafayate en combi con chofer', 'Traslado privado de Salta a Cafayate con chofer'],
    ['La unidad se elige según el grupo y el equipaje.', POR_GRUPO.es],
    ['La combi queda con el grupo: Cafayate', 'La unidad queda con el grupo: Cafayate'],
    ['Con una combi con chofer, nadie', 'Con un traslado con chofer, nadie'],
    ['Camionetas 4x4 para grupos chicos', HASTA_4.es],
    ['La misma combi sigue por la Ruta 40', 'La misma unidad sigue por la Ruta 40'],
    ['La unidad se elige según el grupo y el equipaje.', POR_GRUPO.es],
  ],
  'en/salta-to-cafayate-transfer.html': [
    ['We choose the vehicle for the group and the luggage.', POR_GRUPO.en],
    ['The minibus stays with you: Cafayate', 'The vehicle stays with you: Cafayate'],
    ['4x4 pickups for small groups', HASTA_4.en],
    ['the same minibus carries on along Ruta 40', 'the same vehicle carries on along Ruta 40'],
    ['We choose the vehicle for the group and the luggage.', POR_GRUPO.en],
  ],
  'pt/traslado-salta-cafayate.html': [
    ['Traslado e passeio de Salta a Cafayate em van com motorista', 'Traslado e passeio privativo de Salta a Cafayate com motorista'],
    ['O veículo é escolhido conforme o grupo e a bagagem.', POR_GRUPO.pt],
    ['A van fica com o grupo: Cafayate', 'O veículo fica com o grupo: Cafayate'],
    ['Com uma van com motorista, ninguém', 'Com um traslado com motorista, ninguém'],
    ['Caminhonetes 4x4 para grupos pequenos', HASTA_4.pt],
    ['A mesma van segue pela Ruta 40', 'O mesmo veículo segue pela Ruta 40'],
    ['O veículo é escolhido conforme o grupo e a bagagem.', POR_GRUPO.pt],
  ],
  'traslado-salta-cachi.html': [
    ['la unidad elegida según la época y el camino, y paradas', 'la unidad según cuántas personas viajen, y paradas'],
    ['Combis de 19+1 plazas preparadas para ripio y camionetas 4x4', `${TRAMOS.es}, preparadas para ripio`],
    ['Combi o camioneta 4x4 con chofer, elegida según la época y el estado del camino', 'Camioneta 4x4 o combi de 19+1 plazas con chofer, según el grupo'],
    ['Por eso elegimos la unidad según la época y el estado del camino.', 'Por eso la camioneta 4x4 y la combi van preparadas para ripio.'],
    ['Camionetas 4x4 para grupos chicos o cuando el camino lo pide', HASTA_4.es],
    ['Le decimos qué unidad va al cotizar, según la época y el estado de la ruta', EN_LA_TARJETA.es],
    ['Para los tramos de ripio también hay camionetas 4x4.', FOTO_4X4.es],
  ],
  'en/salta-to-cachi-transfer.html': [
    ['the vehicle chosen for the season and the road, and stops', 'the vehicle for the size of your group, and stops'],
    ['19-seat minibuses prepared for gravel and 4x4 pickups', `${TRAMOS.en}, prepared for gravel`],
    ['A minibus or 4x4 pickup with a driver, chosen for the season and the road', 'A 4x4 pickup or 19-seat minibus with a driver, depending on your group'],
    ['That is why we choose the vehicle by season and by the state of the road.', 'That is why both the 4x4 pickup and the minibus are prepared for gravel.'],
    ['4x4 pickups for small groups or when the road calls for it', HASTA_4.en],
    ['We tell you which vehicle when we quote, based on the season and the road', EN_LA_TARJETA.en],
    ['For the gravel, 4x4 pickups as well.', FOTO_4X4.en],
  ],
  'traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Traslado en combi de Salta a Purmamarca', 'Traslado privado de Salta a Purmamarca'],
    ['Una combi privada de 19+1 plazas con chofer profesional, desde su hotel', `Un ${VIAJE.es}, desde su hotel`],
    ['Combi privada de 19+1 plazas; 4x4 o combi para ripio con el Hornocal', TRAMOS.es],
    ['Combi privada de 19+1 plazas con chofer, desde', 'Camioneta 4x4 o combi de 19+1 plazas con chofer, según el grupo, desde'],
    ['Una combi privada de 19+1 plazas con chofer profesional; para más', 'Una unidad privada con chofer profesional: camioneta 4x4 hasta 4 personas, combi de 19+1 plazas de 5 a 19; para más'],
    ['Camioneta 4x4 o combi preparada para ripio cuando el plan incluye el Hornocal', 'Las dos unidades van preparadas para el ripio del Hornocal, si el plan lo incluye'],
    ['Cotizamos la combi completa', 'Cotizamos la unidad completa'],
    ['¿Cuánto equipaje entra en la combi?', '¿Cuánto equipaje entra en la unidad?'],
  ],
  'en/salta-to-purmamarca-tilcara-humahuaca.html': [
    ['Salta to Purmamarca, Tilcara and Humahuaca by private minibus.', 'Private transfer from Salta to Purmamarca, Tilcara and Humahuaca.'],
    ['A private 19-seat minibus with a professional driver, from your hotel', `${VIAJE.en}, from your hotel`],
    ['A private 19-seat minibus; a 4x4 or gravel-ready minibus for the Hornocal', TRAMOS.en],
    ['A private 19-seat minibus with a driver, from', 'A private 4x4 pickup or 19-seat minibus with a driver, depending on your group, from'],
    ['A private 19-seat minibus for the group, with a professional driver; a group of 4 to 10 travels with room to spare, and larger groups', 'A private vehicle with a professional driver: a 4x4 pickup for up to 4 people, a 19-seat minibus for 5 to 19; larger groups'],
    ['A 4x4 pickup or a minibus prepared for gravel when the plan includes the Hornocal', 'Both vehicles are prepared for the gravel road to the Hornocal, if the plan includes it'],
    ['How much luggage fits in the minibus?', 'How much luggage fits in the vehicle?'],
  ],
  'pt/traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Traslado de van de Salta a Purmamarca', 'Traslado privativo de Salta a Purmamarca'],
    ['Uma van privativa de 19+1 lugares com motorista profissional, do seu hotel', `Uma ${VIAJE.pt}, do seu hotel`],
    ['Van privativa de 19+1 lugares; 4x4 ou van para cascalho no Hornocal', TRAMOS.pt],
    ['Van privativa de 19+1 lugares com motorista, do seu', 'Caminhonete 4x4 ou van de 19+1 lugares com motorista, conforme o grupo, do seu'],
    ['Uma van privativa de 19+1 lugares para o grupo, com motorista profissional: um grupo de 4 a 10 pessoas viaja com espaço de sobra, e os grupos maiores', 'Um veículo privativo com motorista profissional: caminhonete 4x4 até 4 pessoas, van de 19+1 lugares de 5 a 19; os grupos maiores'],
    ['Caminhonete 4x4 ou van preparada para cascalho quando o plano inclui o Hornocal', 'Os dois veículos vão preparados para o cascalho do Hornocal, se o plano incluir esse trecho'],
    ['O orçamento é da van inteira', 'O orçamento é do veículo inteiro'],
    ['Quanta bagagem cabe na van?', 'Quanta bagagem cabe no veículo?'],
  ],
  'salinas-grandes-desde-salta.html': [
    ['Una combi privada con chofer profesional, desde su hotel', `Un ${VIAJE.es}, desde su hotel`],
    ['Combi privada de 19+1 plazas o camioneta 4x4, preparadas para la altura', `${TRAMOS.es}, preparadas para la altura`],
    ['Combi privada con chofer, desde su hotel', 'Camioneta 4x4 o combi de 19+1 plazas con chofer, según el grupo, desde su hotel'],
    ['Una combi privada de 19+1 plazas con chofer profesional; para más', 'Una unidad privada con chofer profesional: camioneta 4x4 hasta 4 personas, combi de 19+1 plazas de 5 a 19; para más'],
    ['O una camioneta 4x4, según el grupo; unidades preparadas para la altura', 'Unidades preparadas para la altura'],
    ['Cotizamos la combi completa', 'Cotizamos la unidad completa'],
  ],
  'en/salinas-grandes-from-salta.html': [
    ['A private minibus with a professional driver, from your hotel', `${VIAJE.en}, from your hotel`],
    ['A private 19-seat minibus or a 4x4 pickup, prepared for altitude', `${TRAMOS.en}, prepared for altitude`],
    ['A private minibus with a driver, from your hotel', 'A private 4x4 pickup or 19-seat minibus with a driver, depending on your group, from your hotel'],
    ['A private 19-seat minibus for the group, with a professional driver; a group of 4 to 10 travels with room to spare, and larger groups', 'A private vehicle with a professional driver: a 4x4 pickup for up to 4 people, a 19-seat minibus for 5 to 19; larger groups'],
    ['Or a 4x4 pickup, chosen for the group; vehicles prepared for altitude', 'Vehicles prepared for altitude'],
  ],
  'pt/salinas-grandes-saindo-de-salta.html': [
    ['Uma van privativa com motorista profissional, do seu hotel', `Uma ${VIAJE.pt}, do seu hotel`],
    ['Van privativa de 19+1 lugares ou caminhonete 4x4, preparadas para a altitude', `${TRAMOS.pt}, preparadas para a altitude`],
    ['Van privativa com motorista, do seu hotel', 'Caminhonete 4x4 ou van de 19+1 lugares com motorista, conforme o grupo, do seu hotel'],
    ['Uma van privativa de 19+1 lugares para o grupo, com motorista profissional: um grupo de 4 a 10 pessoas viaja com espaço de sobra, e os grupos maiores', 'Um veículo privativo com motorista profissional: caminhonete 4x4 até 4 pessoas, van de 19+1 lugares de 5 a 19; os grupos maiores'],
    ['Ou uma caminhonete 4x4, conforme o grupo; veículos preparados para a altitude', 'Veículos preparados para a altitude'],
    ['O orçamento é pela van inteira', 'O orçamento é pelo veículo inteiro'],
  ],
  'traslado-salta-san-antonio-de-los-cobres.html': [
    ['Combis de 19+1 plazas o camionetas 4x4, según el grupo y el camino', TRAMOS.es],
    ['El viaducto, en combi', 'El viaducto, por la Ruta 40'],
    ['Combis de 19+1 plazas o camionetas 4x4, según el grupo y el camino', TRAMOS.es],
  ],
  'en/salta-to-san-antonio-de-los-cobres.html': [
    ['19-seat minibuses or 4x4 pickups, chosen for the group and the road', TRAMOS.en],
    ['19-seat minibuses or 4x4 pickups, chosen for the group and the road', TRAMOS.en],
  ],
  'traslado-tren-a-las-nubes.html': [
    ['Combi de 19+1 plazas para grupos, o camioneta 4x4 para grupos chicos o caminos de ripio', TRAMOS.es],
    ['Combi para grupos, 4x4 para pocos o para seguir viaje', '4x4 hasta 4 personas, combi de 5 a 19'],
    ['Para grupos chicos o si después del tren quieren seguir por caminos de ripio de la Puna, por ejemplo hacia Salinas Grandes.', 'Para grupos de hasta 4 personas, preparada para el ripio si después del tren quieren seguir por la Puna, por ejemplo hacia Salinas Grandes.'],
    ['Camionetas 4x4 para seguir por los caminos de la Puna.', FOTO_4X4.es],
  ],
  'en/train-to-the-clouds-transfer.html': [
    ['Private minibus or 4x4; a 4x4 if you want to continue on Puna gravel roads', TRAMOS.en],
    ['For small groups we use 4x4 pickups.', 'For up to 4 people we use a 4x4 pickup.'],
    ['4x4 pickups if you want to continue on Puna gravel roads.', FOTO_4X4.en],
  ],
  'traslado-salta-jujuy.html': [
    ['Traslado de Salta a Jujuy, en combi con chofer', 'Traslado privado de Salta a Jujuy, con chofer'],
    ['es el camino que hace la combi cuando', 'es el camino que hacemos cuando'],
    ['la combi puede seguir a Purmamarca', 'la unidad puede seguir a Purmamarca'],
    ['la combi también puede ir directo a Jujuy', 'la unidad también puede ir directo a Jujuy'],
    ['Desde Jujuy la combi sigue por', 'Desde Jujuy la unidad sigue por'],
    ['¿Cuánto equipaje entra en la combi?', '¿Cuánto equipaje entra en la unidad?'],
  ],
  'en/salta-to-jujuy-transfer.html': [
    ['Salta to Jujuy transfer, by minibus with a driver', 'Private Salta to Jujuy transfer, with a driver'],
    ['it is the road the minibus takes when', 'it is the road we take when'],
    ['the minibus can go on to Purmamarca', 'the vehicle can go on to Purmamarca'],
    ['the minibus can also drive straight to Jujuy', 'the vehicle can also drive straight to Jujuy'],
    ['From Jujuy the minibus continues', 'From Jujuy the vehicle continues'],
  ],
  'traslado-aeropuerto-salta.html': [
    ['Traslado del aeropuerto de Salta a su hotel, en combi con chofer', 'Traslado del aeropuerto de Salta a su hotel, con chofer'],
    ['la combi puede salir del aeropuerto', 'la unidad puede salir del aeropuerto'],
    ['Una combi para el grupo entero', 'Una unidad para el grupo entero'],
    ['Camionetas 4x4 para grupos chicos o cuando el viaje sigue por ripio', HASTA_4.es],
    ['avísenos al cotizar y elegimos la unidad', 'avísenos al cotizar y lo planificamos'],
    ['Para grupos chicos y caminos de ripio, camionetas 4x4.', `${HASTA_4.es}.`],
    ['La combi sale del aeropuerto', 'La unidad sale del aeropuerto'],
    ['y elegimos la unidad según el equipaje.', 'y lo planificamos.'],
  ],
  'en/salta-airport-transfer.html': [
    ['Salta airport transfer to your hotel, by private minibus', 'Private Salta airport transfer to your hotel'],
    ['the minibus can leave the airport', 'the vehicle can leave the airport'],
    ['The whole group in a minibus', 'The whole group in one vehicle'],
    ['4x4 pickups for small groups or when the trip continues on gravel', HASTA_4.en],
    ['Tell us when you ask for a price and we choose the vehicle', 'Tell us when you ask for a price and we plan for them'],
    ['For small groups and gravel roads, 4x4 pickups.', `${HASTA_4.en}.`],
    ['The minibus leaves the airport', 'The vehicle leaves the airport'],
    ['and we choose the vehicle to fit them.', 'and we plan for them.'],
  ],
  'alquiler-combi-con-chofer-salta.html': [
    ['Camionetas 4x4 para grupos chicos, ripio y altura', `${HASTA_4.es}, preparadas para ripio y altura`],
    ['Le decimos qué unidad va al cotizar, según el recorrido y la época', EN_LA_TARJETA.es],
    ['Para grupos chicos y caminos de ripio, camionetas 4x4.', `${HASTA_4.es}.`],
  ],
  'en/minibus-with-driver-salta.html': [
    ['4x4 pickups for small groups, gravel and altitude', `${HASTA_4.en}, prepared for gravel and altitude`],
    ['We tell you which vehicle goes when we price the trip, based on the route and the season', EN_LA_TARJETA.en],
    ['For small groups and gravel roads, 4x4 pickups.', `${HASTA_4.en}.`],
  ],
  'traslados-trail-jujuy-utmb.html': [
    ['Combi de 19+1 plazas; camioneta 4x4 para equipaje o caminos de ripio', TRAMOS.es],
    ['Camionetas 4x4 para equipaje o caminos de ripio.', `${HASTA_4.es}.`],
  ],
  'en/jujuy-utmb-trail-race-transfers.html': [
    ['19-seat minibus; 4x4 pickup for extra luggage or gravel roads', TRAMOS.en],
    ['4x4 pickups for extra luggage or gravel roads.', `${HASTA_4.en}.`],
  ],
  'semana-santa-salta-jujuy.html': [
    ['Combi de 19+1 plazas, o camioneta 4x4 para grupos chicos o caminos de ripio', TRAMOS.es],
    ['Para grupos chicos o caminos de ripio usamos camionetas 4x4', 'Para grupos de hasta 4 personas usamos camionetas 4x4'],
  ],
  'en/holy-week-salta-jujuy.html': [
    ['For small groups or gravel roads we use 4x4 pickups', 'For groups of up to 4 we use 4x4 pickups'],
  ],
});
export const UNIDADES_HEAD = Object.freeze({
  'traslado-salta-cafayate.html': [
    ['Traslado de Salta a Cafayate en combi con chofer', 'Traslado privado de Salta a Cafayate con chofer'],
    ['varios días. Combis de 19+1 con chofer.', 'varios días. En 4x4 o combi con chofer.'],
    ['Traslado turístico de pasajeros en combi con chofer', 'Traslado turístico de pasajeros en camioneta 4x4 o combi con chofer'],
  ],
  'en/salta-to-cafayate-transfer.html': [
    ['Salta to Cafayate Private Transfer by Minibus', 'Salta to Cafayate Private Transfer with a Driver'],
    ['Private passenger transfer by minibus with', 'Private passenger transfer by 4x4 pickup or minibus with'],
  ],
  'pt/traslado-salta-cafayate.html': [
    ['Traslado e passeio de Salta a Cafayate de van', 'Traslado e passeio privativo de Salta a Cafayate'],
    ['ou vários dias, de van com motorista.', 'ou vários dias, de 4x4 ou van com motorista.'],
    ['Traslado de Salta a Cafayate em van com motorista', 'Traslado privativo de Salta a Cafayate com motorista'],
    ['Traslado turístico de passageiros em van com', 'Traslado turístico de passageiros em caminhonete 4x4 ou van com'],
  ],
  'traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Combi con chofer de Salta o el aeropuerto', 'Combi o 4x4 con chofer de Salta o el aeropuerto'],
    ['Traslado en combi con chofer de Salta', 'Traslado privado con chofer de Salta'],
    ['Traslado privado y excursión en combi con', 'Traslado privado y excursión en camioneta 4x4 o combi con'],
    ['Combi privada de 19+1 plazas con chofer profesional desde el hotel', `Un ${VIAJE.es}, desde el hotel`],
  ],
  'en/salta-to-purmamarca-tilcara-humahuaca.html': [
    ['Private minibus with driver from Salta', 'Private 4x4 or minibus with driver from Salta'],
    ['Private minibus transfer from Salta', 'Private transfer from Salta'],
    ['Private group transfer and day trip by minibus with', 'Private transfer and day trip by 4x4 pickup or minibus with'],
    ['A private 19-seat minibus with a professional driver from a hotel', `${VIAJE.en}, from a hotel`],
  ],
  'pt/traslado-salta-purmamarca-tilcara-humahuaca.html': [
    ['Traslado de van com motorista de Salta', 'Traslado de 4x4 ou van com motorista de Salta'],
    ['Traslado em van com motorista de Salta', 'Traslado privativo com motorista de Salta'],
    ['Traslado privativo e passeio em van com', 'Traslado privativo e passeio em caminhonete 4x4 ou van com'],
    ['Van privativa de 19+1 lugares com motorista profissional, do hotel', `Uma ${VIAJE.pt}, do hotel`],
  ],
  'salinas-grandes-desde-salta.html': [
    ['unos 255 km y 4 h en combi', 'unos 255 km y 4 h con chofer'],
    ['Excursión en combi con chofer, en el día', 'Excursión en 4x4 o combi con chofer, en el día'],
    ['Excursión en combi con chofer de Salta', 'Excursión privada con chofer de Salta'],
    ['Excursión y traslado privado en combi con', 'Excursión y traslado privado en camioneta 4x4 o combi con'],
    ['Combi privada con chofer profesional desde el hotel', `Un ${VIAJE.es}, desde el hotel`],
  ],
  'en/salinas-grandes-from-salta.html': [
    ['Private minibus with driver for groups.', 'Private 4x4 or minibus with driver.'],
    ['Private minibus day trip from Salta', 'Private day trip from Salta'],
    ['Private group day trip and transfer by minibus with', 'Private day trip and transfer by 4x4 pickup or minibus with'],
    ['A private minibus with a professional driver from a hotel', `${VIAJE.en}, from a hotel`],
  ],
  'pt/salinas-grandes-saindo-de-salta.html': [
    ['Salinas Grandes saindo de Salta: passeio de van', 'Salinas Grandes saindo de Salta: passeio com motorista'],
    ['Passeio privativo de van com motorista, no', 'Passeio privativo de 4x4 ou van com motorista, no'],
    ['Passeio de van com motorista de Salta', 'Passeio privativo com motorista de Salta'],
    ['Passeio e traslado privativo de van com', 'Passeio e traslado privativo de caminhonete 4x4 ou van com'],
    ['Van privativa com motorista profissional saindo do hotel', `Uma ${VIAJE.pt}, saindo do hotel`],
  ],
  'traslado-salta-jujuy.html': [
    ['Combi 19+1 con chofer, en los dos sentidos.', 'Combi o 4x4 con chofer, en los dos sentidos.'],
  ],
  'en/salta-to-jujuy-transfer.html': [
    ['19-seat minibus with driver, both ways', 'Minibus or 4x4 with driver, both ways'],
  ],
  'traslado-aeropuerto-salta.html': [
    ['en combi 19+1 con chofer.', 'en combi o 4x4 con chofer.'],
  ],
  'en/salta-airport-transfer.html': [
    ['Salta Airport Transfer (SLA) by Private Minibus', 'Private Salta Airport Transfer (SLA) with a Driver'],
    ['Cachi or Jujuy, by 19-seat minibus.', 'Cachi or Jujuy, by minibus or 4x4.'],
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
