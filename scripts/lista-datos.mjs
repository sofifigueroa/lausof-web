/* =============================================================================
   LOS VIAJES Y TRASLADOS — los lee scripts/lista.mjs
   -----------------------------------------------------------------------------
   Lo que dice la tarjeta de cada servicio en las páginas principales (diseño
   del 31/12/2026). Las claves son las del catálogo (scripts/tienda-mapa.mjs,
   SERVICIOS). Acá nunca va un precio: www no los muestra y la copia los lee en
   vivo del catálogo (js/tienda.js).

     nombre   el título de la tarjeta
     viaje    cómo lo nombra el mensaje de WhatsApp, si el título no alcanza
     href     su página; sin página, el título no lleva enlace y queda el botón
     datos    cuánto dura y a cuánto está
     linea    qué se ve, en una frase
     otra     [texto, enlace] a otra forma de hacer el mismo viaje
     zona     las zonas del filtro, separadas por espacio
     id       el ancla de la tarjeta, si otra la enlaza
     sinGuia  su Compartido no lleva guía
     enMapa   en un renglón, qué ruta del mapa de al lado enciende (js/mapas.js)
     foto     { src, ancho, alto, alt, sizes, foco }; `foco` es la clase del
              encuadre (css/principal.css, «encuadre de cada foto»)
     mapa     en vez de foto: { ruta, rotulos, tono, alt } y, si hace falta,
              lados, fin, mx, my (js/mapas.js)
   ============================================================================= */

export const VIAJES = Object.freeze({
  // un-dia
  // Su foto se ve al abrir turismo en el teléfono: 58vw (mide 92vw) baja la de 640 px, la mitad de bytes.
  cafayate: {
    nombre: 'Cafayate y la Quebrada de las Conchas',
    href: '/traslado-salta-cafayate.html',
    datos: 'Día completo · 2 h 30 hasta Cafayate',
    linea: 'La Ruta 68, la Garganta del Diablo y los viñedos, con asfalto todo el camino.',
    zona: 'valles',
    foto: { src: '/assets/turismo/garganta-del-diablo-cafayate-lausof.webp', ancho: 970, alto: 546, sizes: '(max-width: 480px) 58vw, (max-width: 720px) 94vw, 860px', foco: 'f-garganta',
      alt: 'Paredes de roca rojiza en la Quebrada de las Conchas, camino a Cafayate' },
  },
  quebrada: {
    nombre: 'Quebrada de Humahuaca y Purmamarca',
    href: '/traslado-salta-purmamarca-tilcara-humahuaca.html',
    datos: 'Día completo · 2 h 50 hasta Purmamarca',
    linea: 'El cerro de los Siete Colores, Tilcara y Humahuaca.',
    zona: 'quebrada',
    foto: { src: '/assets/fotos/turismo-destinos/purmamarca-cerro-de-los-siete-colores-lausof-v2.webp', ancho: 1280, alto: 732, sizes: '(max-width: 720px) 140vw, 620px', foco: 'f-purmamarca',
      alt: 'Purmamarca, al pie del cerro de los Siete Colores, en Jujuy' },
  },
  salinas_purma: {
    nombre: 'Salinas Grandes',
    href: '/salinas-grandes-desde-salta.html',
    datos: 'Día completo · 4 h 10 hasta el salar',
    linea: 'El salar, Purmamarca y la Cuesta de Lipán, que sube a unos 4.170 m.',
    zona: 'quebrada',
    foto: { src: '/assets/turismo/salinas-grandes-turismo-lausof.webp', ancho: 751, alto: 500, sizes: '(max-width: 720px) 200px, (max-width: 880px) 46vw, 420px', foco: 'f-salinas',
      alt: 'Un grupo y una camioneta sobre la sal, en las Salinas Grandes' },
  },
  cachi: {
    nombre: 'Cachi y la Cuesta del Obispo',
    href: '/traslado-salta-cachi.html',
    datos: 'Día completo · 2 h 30 hasta Cachi',
    linea: 'El camino de montaña a los Valles Calchaquíes, con un tramo de ripio en la subida.',
    zona: 'valles',
    foto: { src: '/assets/fotos/turismo-destinos/iglesia-de-cachi-noche-lausof-v1.webp', ancho: 1280, alto: 720, sizes: '(max-width: 720px) 200px, (max-width: 880px) 46vw, 420px', foco: 'f-cachi',
      alt: 'Iglesia y galería de arcos de Cachi, de noche' },
  },
  hornocal: {
    nombre: 'Quebrada de Humahuaca y el Hornocal',
    href: '/traslado-salta-purmamarca-tilcara-humahuaca.html',
    datos: 'Día completo · 3 h 45 hasta Humahuaca',
    linea: 'Los pueblos de la Quebrada y el mirador del Hornocal, a unos 4.350 m, por camino de ripio.',
    zona: 'quebrada',
    foto: { src: '/assets/charter/charter-1-hornocal-v3.webp', ancho: 1280, alto: 960, sizes: '(max-width: 720px) 300px, 560px', foco: 'f-hornocal',
      alt: 'Combi de Lausof frente a la Serranía del Hornocal, en Jujuy' },
  },
  sac_viaducto: {
    nombre: 'San Antonio de los Cobres y el viaducto La Polvorilla',
    href: '/traslado-salta-san-antonio-de-los-cobres.html',
    datos: 'Día completo · 3 h hasta San Antonio',
    linea: 'La Quebrada del Toro, el Abra Blanca y el viaducto, a más de 4.200 m.',
    zona: 'puna',
    foto: { src: '/assets/galeria/lausof-combi-trenalasnubes.webp', ancho: 768, alto: 1280, sizes: '(max-width: 720px) 240px, 420px', foco: 'f-polvorilla',
      alt: 'Combi de Lausof al pie del viaducto La Polvorilla' },
  },
  city_tour: {
    nombre: 'City Tour Salta y San Lorenzo',
    datos: 'En la ciudad y sus alrededores',
    linea: 'La ciudad y la villa de San Lorenzo, al pie de los cerros.',
    zona: 'ciudad',
    foto: { src: '/assets/turismo/catedral-de-salta-atardecer-lausof.webp', ancho: 1200, alto: 800, sizes: '(max-width: 720px) 240px, 860px', foco: 'f-catedral',
      alt: 'Catedral de Salta al atardecer, frente a la plaza 9 de Julio' },
  },
  salinas_sac: {
    nombre: 'Vuelta a las Nubes',
    datos: 'Un día largo · por la Puna',
    linea: 'San Antonio de los Cobres, las Salinas Grandes y Purmamarca, en un solo recorrido.',
    zona: 'puna quebrada',
    foto: { src: '/assets/fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v2.webp', ancho: 1280, alto: 960, sizes: '(max-width: 720px) 200px, (max-width: 880px) 46vw, 420px', foco: 'f-salar',
      alt: 'Combi de Lausof al costado de la ruta, frente a las Salinas Grandes' },
  },
  valles_1d: {
    nombre: 'Vuelta a los Valles Calchaquíes en un día',
    datos: 'Un día largo · ripio en la Ruta 40',
    linea: 'Cachi, la Ruta 40 y Cafayate, en una sola vuelta.',
    otra: ['Ver la opción con una noche', '/turismo.html#valles-noche'],
    zona: 'valles',
    foto: { src: '/assets/pasajeros-4-ruta-v3.webp', ancho: 834, alto: 718, sizes: '(max-width: 720px) 200px, (max-width: 880px) 46vw, 420px', foco: 'f-ruta40',
      alt: 'Combi de Lausof en la Ruta 40, en la Quebrada de las Flechas' },
  },
  iruya_1d: {
    nombre: 'Iruya en el día',
    datos: 'Un día largo · camino de ripio',
    linea: 'Por la Quebrada de Humahuaca hasta el pueblo, entre montañas.',
    otra: ['Ver la opción con una noche', '/turismo.html#iruya-noche'],
    zona: 'quebrada',
    mapa: { ruta: 'iruya', rotulos: 'salta,purmamarca,humahuaca,iruya', tono: 'quebrada',
      alt: 'Recorrido de Salta a Iruya por la Quebrada de Humahuaca' },
  },
  // varios-dias
  valles_2d: {
    nombre: 'Vuelta a los Valles Calchaquíes',
    datos: 'Con una noche en Cafayate o en Cachi',
    linea: 'La Cuesta del Obispo, la Ruta 40 y la Quebrada de las Conchas, sin apuro.',
    zona: 'valles',
    id: 'valles-noche',
    foto: { src: '/assets/turismo/quebrada-de-las-flechas-angastaco-lausof.webp', ancho: 900, alto: 506, sizes: '(max-width: 720px) 94vw, 420px',
      alt: 'Quebrada de las Flechas en Angastaco, Valles Calchaquíes' },
  },
  iruya_2d: {
    nombre: 'Iruya en dos días',
    datos: 'Con una noche en el pueblo',
    linea: 'El camino es de ripio y lento: con una noche hay tiempo para el pueblo.',
    zona: 'quebrada',
    id: 'iruya-noche',
    mapa: { ruta: 'iruya', rotulos: 'salta,humahuaca,iruya', tono: 'quebrada',
      alt: 'Recorrido de Salta a Iruya por la Quebrada de Humahuaca' },
  },
  valles_3d: {
    nombre: 'Vuelta a los Valles Calchaquíes en tres días',
    datos: 'Con dos noches en los Valles',
    linea: 'Cachi, Molinos, Angastaco y Cafayate, por la Ruta 40.',
    zona: 'valles',
    foto: { src: '/assets/galeria/lausof-pasajeros-combi-cafayate-v3.webp', ancho: 1032, alto: 774, sizes: '(max-width: 720px) 260px, 600px', foco: 'f-valles3',
      alt: 'Combi de Lausof en los Valles Calchaquíes' },
  },
  // traslados
  aeropuerto: {
    sinGuia: true, nombre: 'Aeropuerto – centro de Salta',
    viaje: 'Aeropuerto – centro de Salta, solo ida',
    href: '/traslado-aeropuerto-salta.html',
    datos: 'Unos 20 minutos · 11 a 13 km',
    zona: 'ciudad',
    enMapa: 'aeropuerto',
  },
  salta_jujuy: {
    nombre: 'Salta – San Salvador de Jujuy',
    viaje: 'Salta – San Salvador de Jujuy, solo ida',
    href: '/traslado-salta-jujuy.html',
    datos: '1 h 35 · 120 km por la autopista',
    zona: 'quebrada',
    enMapa: 'jujuy',
  },
  tr_purmamarca: {
    nombre: 'Salta – Purmamarca',
    viaje: 'Salta – Purmamarca, solo ida',
    href: '/traslado-salta-purmamarca-tilcara-humahuaca.html',
    datos: '2 h 50 · 188 km',
    zona: 'quebrada',
    enMapa: 'purmamarca',
  },
  tr_tilcara: {
    nombre: 'Salta – Tilcara',
    viaje: 'Salta – Tilcara, solo ida',
    href: '/traslado-salta-purmamarca-tilcara-humahuaca.html',
    datos: 'A 26 km de Purmamarca, hacia el norte',
    zona: 'quebrada',
    enMapa: 'tilcara',
  },
  tr_humahuaca: {
    nombre: 'Salta – Humahuaca',
    viaje: 'Salta – Humahuaca, solo ida',
    href: '/traslado-salta-purmamarca-tilcara-humahuaca.html',
    datos: '3 h 45 · 250 km',
    zona: 'quebrada',
    enMapa: 'humahuaca',
  },
  tr_cafayate: {
    nombre: 'Salta – Cafayate',
    viaje: 'Salta – Cafayate, solo ida',
    href: '/traslado-salta-cafayate.html',
    datos: '2 h 30 · 190 km',
    zona: 'valles',
    enMapa: 'cafayate',
  },
  tr_cachi: {
    nombre: 'Salta – Cachi',
    viaje: 'Salta – Cachi, solo ida',
    href: '/traslado-salta-cachi.html',
    datos: '2 h 30 · 157 km',
    zona: 'valles',
    enMapa: 'cachi',
  },
  // chile-y-tren
  spa_ida_vuelta: {
    nombre: 'San Pedro de Atacama, ida y vuelta',
    href: '/traslado-salta-san-pedro-de-atacama.html',
    datos: 'Con un día libre en San Pedro',
    linea: 'El permiso internacional del vehículo lo tramitamos nosotros.',
    zona: 'chile',
    enMapa: 'atacama',
  },
  spa_ida: {
    nombre: 'San Pedro de Atacama, solo ida',
    href: '/traslado-salta-san-pedro-de-atacama.html',
    datos: 'Un día completo de viaje',
    linea: 'Por Purmamarca, la Cuesta de Lipán y el Paso de Jama.',
    zona: 'chile',
    enMapa: 'atacama',
  },
  tren_combo: {
    nombre: 'Traslado al Tren a las Nubes',
    href: '/traslado-tren-a-las-nubes.html',
    datos: 'Ida y vuelta en el día',
    linea: 'Lo llevamos a la estación de San Antonio de los Cobres y lo esperamos. El pasaje del tren se compra aparte.',
    zona: 'puna',
    enMapa: 'cobres',
  },
  // con-chofer
  charter_dia: {
    nombre: 'Vehículo con chofer por un día',
    href: '/alquiler-combi-con-chofer-salta.html',
    datos: 'Hasta 250 km',
    linea: 'El chofer y el vehículo quedan con el grupo y esperan en cada parada.',
    zona: 'ciudad valles quebrada puna',
    foto: { src: '/assets/fotos/4x4/camioneta-4x4-amarok-ripio-de-altura-lausof-v1.webp', ancho: 1600, alto: 1200, sizes: '(max-width: 720px) 240px, 640px', foco: 'f-amarok',
      alt: 'Camioneta 4x4 de Lausof en un camino de ripio de altura' },
  },
  charter_medio: {
    nombre: 'Vehículo con chofer por 4 horas',
    href: '/alquiler-combi-con-chofer-salta.html',
    datos: 'Hasta 40 km',
    linea: 'Para moverse por la ciudad y los alrededores.',
    zona: 'ciudad',
    foto: { src: '/assets/fotos/pasajeros-combis/combi-sprinter-dique-lausof-v2.webp', ancho: 1600, alto: 1067, sizes: '(max-width: 720px) 260px, 640px', foco: 'f-dique',
      alt: 'Combi de Lausof junto al dique, con cerros verdes' },
  },
});

// Lo que cambia de una tarjeta en la portada (index.html): menos texto y otra foto. Lo demás es lo de arriba.
export const EN_PORTADA = Object.freeze({
  salinas_purma: {
    linea: 'El salar, Purmamarca y la Cuesta de Lipán.',
    foto: { src: '/assets/fotos/pasajeros-combis/minibus-salinas-grandes-reflejo-lausof-v2.webp', ancho: 622, alto: 1280, sizes: '(max-width: 880px) 94vw, 510px', foco: 'f-reflejo',
      alt: 'Vehículo de Lausof reflejado en el agua de las Salinas Grandes' },
  },
  cafayate: {
    datos: 'Día completo · 2 h 30 de ida',
    linea: 'La Ruta 68, la Garganta del Diablo y los viñedos.',
    foto: { ...VIAJES.cafayate.foto, sizes: '(max-width: 720px) 260px, (max-width: 880px) 46vw, 380px' },
  },
  valles_2d: {
    id: null,
    linea: 'Por la Ruta 40 y la Quebrada de las Flechas.',
    foto: { ...VIAJES.valles_2d.foto, sizes: '(max-width: 720px) 260px, (max-width: 880px) 46vw, 380px', foco: 'f-flechas',
      alt: 'Camino entre las rocas de la Quebrada de las Flechas, en los Valles Calchaquíes' },
  },
  quebrada: {
    foto: { ...VIAJES.quebrada.foto, sizes: '(max-width: 720px) 330px, 560px', alt: 'El cerro de los Siete Colores, en Purmamarca' },
  },
  cachi: {
    datos: 'Día completo · 2 h 30 de ida',
    linea: 'El camino de montaña a los Valles Calchaquíes.',
    foto: { ...VIAJES.cachi.foto, sizes: '(max-width: 720px) 260px, (max-width: 880px) 46vw, 380px' },
  },
  aeropuerto: {
    id: 'aeropuerto',
    linea: 'A la llegada o a la salida del vuelo.',
    mapa: { ruta: 'aeropuerto', rotulos: 'salta,aeropuerto', lados: 'salta:d,aeropuerto:i', tono: 'ciudad', alt: 'Mapa del aeropuerto al centro de Salta' },
  },
  spa_ida_vuelta: {
    id: 'san-pedro',
    linea: 'Por la Cuesta de Lipán y el Paso de Jama.',
    mapa: { ruta: 'atacama', rotulos: 'salta,jama,atacama', lados: 'salta:i,jama:b,atacama:a', mx: 70, my: 52, tono: 'atacama', alt: 'Mapa del viaje de Salta a San Pedro de Atacama por el Paso de Jama' },
  },
});
