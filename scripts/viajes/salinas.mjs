/* Salinas Grandes por Purmamarca y la Cuesta de Lipán. Se vende sólo ida y vuelta en el día. */
import { ACTUALIZADO, AIRE, CONSULTE_AL_MEDICO, EQUIPAJE_COMBI, GUIA_APARTE, INCLUYE_COMPARTIDO, INGLES, SINTOMAS, SUELTOS, cambios, comoIr, cuantoCuesta, habilitaciones, queDatos, recorrido, tramos, waDe } from './comunes.mjs';

export default (si) => ({
  tono: 'quebrada',
  h1: ['Excursión a las Salinas Grandes desde Salta', 'Salinas Grandes, por Purmamarca y la Cuesta de Lipán'],
  frase: `El salar queda a unos 255 km y 4 h 10 de Salta, por el cerro de los Siete Colores y la Cuesta de Lipán. ${si ? 'Excursión compartida o privada,' : 'Excursión privada'} en 4x4 o combi con chofer.`,
  datos: [{ items: [['255 km', '4 h 10 hasta el salar'], ['Más de 8 h', 'de manejo, ida y vuelta'], ['4.170 m', 'el punto más alto']] }],
  opciones: [{ id: 'dia', nombre: 'Ida y vuelta en el día', viaje: 'Salinas Grandes', clave: 'salinas_purma', modos: true }],
  incluye: [
    { modo: 'compartido', items: [INCLUYE_COMPARTIDO, 'Chofer profesional', 'Ida y vuelta de Salta a las Salinas Grandes', 'Paradas en Purmamarca y la Cuesta de Lipán'] },
    { modo: 'privado', items: ['Chofer profesional', 'Salida de su hotel en Salta o del aeropuerto', 'Paradas donde elija el grupo: Purmamarca, los miradores de la Cuesta de Lipán y el salar', 'Aire acondicionado'] },
  ],
  aparte: [{ texto: 'Entradas y comidas' }, GUIA_APARTE],
  paseos: [{
    id: 'ruta', titulo: 'El día, paso a paso', mapa: 'salinas', enlaceMapa: recorrido('Salinas Grandes, Jujuy, Argentina', ['Purmamarca, Jujuy, Argentina']),
    pasos: [
      ['Salta', [['privado', 'Salida temprano, de su hotel o del aeropuerto. Por la autopista hasta San Salvador de Jujuy.'], ['compartido', 'Salida temprano, con guía. Por la autopista hasta San Salvador de Jujuy.']]],
      ['Purmamarca', '<p>El pueblo y el <b>cerro de los Siete Colores</b>, a unas 2 h 50 de Salta.</p>'],
      ['Cuesta de Lipán', '<p>La Ruta 52 sube de 2.324 a unos <b>4.170 m</b>, por asfalto. Subimos sin apuro y con paradas.</p>'],
      ['Salinas Grandes', '<p>Un salar de unos 212 km², a unos 3.450 m de altura, entre Jujuy y Salta.</p>'],
      ['Regreso a Salta', '<p>El mismo día, por el mismo camino.</p>', 'vuelta'],
    ],
  }],
  vehiculo: 'Los dos van preparados para la altura.',
  plegados: [
    { id: 'altura', titulo: 'La altura: de 1.200 m a 4.170 m en una mañana', html: `<p>La ciudad de Salta está a unos 1.200 m, Purmamarca a 2.324 m, el abra de la Cuesta de Lipán a unos 4.170 m y el salar a unos 3.450 m. La mayor parte de la subida se hace en la hora siguiente a Purmamarca. Es la excursión clásica más alta de las que salen de Salta, y casi todos sienten la altura.</p>
<p>Los Centros para el Control y la Prevención de Enfermedades de Estados Unidos (CDC) señalan que por encima de unos 2.440 m pueden aparecer síntomas de mal de altura. Subir en el día y dormir más abajo es una de las pautas que recomiendan, y es lo que hace esta excursión. También aconsejan no tomar alcohol ni hacer ejercicio intenso durante las primeras 48 horas en altura.</p>
<p>${SINTOMAS}: en esta ruta, volver hacia Purmamarca. Paramos cuando el grupo lo necesita y, si alguien se siente mal, volvemos.</p>
<p>${CONSULTE_AL_MEDICO}</p>` },
    { titulo: 'La ruta, tramo por tramo', html: `<p>Vamos por Jujuy: la autopista con peaje hasta San Salvador de Jujuy (RN 9, RN 34 y RN 66), la RN 9 hacia el norte hasta Purmamarca y la RN 52 por la Cuesta de Lipán hasta el salar. Es asfalto todo el camino.</p>
${tramos([['Salta – Purmamarca', '188 km', 'Unas 2 h 50. Purmamarca está a 2.324 m.'], ['Purmamarca – Salinas Grandes', '66 km', 'Alrededor de 1 h 25 por la RN 52, asfaltada.'], ['Salta – Salinas Grandes', '255 km', 'Unas 4 h 10 solo ida. Ida y vuelta son unos 510 km y más de ocho horas de manejo, sin contar las paradas.'], ['Aeropuerto de Salta – Salinas Grandes', '258 km', 'Unas 4 h 20 solo ida. El aeropuerto queda a unos 11 km del centro.']])}
<h3>¿Se puede ir por San Antonio de los Cobres?</h3>
<p>Sí, a pedido. Al salar también se llega del lado salteño, por San Antonio de los Cobres, un pueblo de la Puna a unos 3.775 m. Es un día más alto y más largo, y la oficina le confirma la fecha: ${waDe('Vuelta a las Nubes')}.</p>
<p class="nota">Distancias y tiempos: estimaciones de Google Maps consultadas el 10 de octubre de 2026, sin paradas. Los 66 km desde Purmamarca, los 4.170 m de la cuesta, los 3.450 m de altura y los 212 km² son los que publica la Secretaría de Turismo de la Nación.</p>` },
    comoIr('las Salinas Grandes', [
      ['El camino', 'Unos 255 km por San Salvador de Jujuy, Purmamarca y la Cuesta de Lipán, todo de asfalto: unas 4 h 10 de manejo sin paradas.'],
      ['Ida y vuelta en el día', `Una excursión ${si ? 'compartida o privada' : 'privada'} de día completo, con paradas en Purmamarca y la Cuesta de Lipán.`],
      ['Con una noche en Purmamarca', `El viaje se reparte en dos días, con más tiempo en el salar: ${waDe('Salinas Grandes, con una noche en Purmamarca')}.`],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    { id: 'viaje', titulo: 'Un día largo, o una noche en Purmamarca', html: `<h3>¿Se puede ir y volver en el día?</h3>
<p>Sí, en un día largo: más de ocho horas de manejo antes de las paradas. Saliendo temprano queda tiempo para Purmamarca y para el salar.</p>
<h3>Con una noche en Purmamarca</h3>
<p>Repartir el viaje deja tiempo para el pueblo y para el salar sin correr. La Secretaría de Turismo de la Nación sugiere quedarse en el salar hasta el final del día para ver el atardecer, algo que solo tiene sentido si el grupo duerme en Purmamarca y no en Salta. Lo armamos a pedido: ${waDe('Salinas Grandes, con una noche en Purmamarca')}.</p>
<h3>Junto con la Quebrada</h3>
<p>Purmamarca es también la puerta de Tilcara y Humahuaca: en <a href="/traslado-salta-purmamarca-tilcara-humahuaca.html">Salta a Purmamarca, Tilcara y Humahuaca</a> están los datos para armar un viaje de dos o tres días.</p>` },
    { titulo: 'Qué llevar, y en qué época', html: `<p>La Secretaría de Turismo recomienda ropa de abrigo, anteojos de sol y gorro: el clima es árido, con mucha diferencia de temperatura entre el día y la noche, y la sal refleja el sol. De diciembre a marzo es temporada de lluvias.</p>` },
    { titulo: 'Aeropuerto y equipaje', html: `<h3>¿Pueden buscarnos en el aeropuerto y pasar por el salar camino a Purmamarca?</h3>
<p>Se puede, pero significa pasar del avión a más de 4.000 m en pocas horas. Muchos viajeros prefieren una primera noche en Purmamarca (2.324 m) y el salar a la mañana siguiente. Con el vuelo a la vista lo organizamos juntos.</p>
<h3>¿Podemos llevar el equipaje si seguimos viaje?</h3>
<p>Sí. ${EQUIPAJE_COMBI}</p>
<p>${AIRE}</p>` },
    queDatos(si, ['La fecha, y si es ida y vuelta en el día desde Salta o con una noche en Purmamarca.', 'Dónde empieza y dónde termina: el hotel, o el número de vuelo y la hora de llegada al aeropuerto de Salta.', 'Cuántas personas viajan y, si hay equipaje a bordo, cuántas valijas.', 'Cualquier dato sobre la altura o la salud que debamos tener en cuenta.', 'Un nombre y un contacto.']),
    cuantoCuesta(si, { conModos: true, depende: 'la ruta, la fecha y la cantidad de personas' }),
    ...(si ? [cambios] : []),
    habilitaciones({ extra: [INGLES] }),
  ],
  fecha: `${ACTUALIZADO} Distancias y tiempos consultados ese día.`,
  otros: ['quebrada', 'cafayate', 'cachi'],
  sueltos: [
    ['/traslado-salta-san-antonio-de-los-cobres.html', 'San Antonio de los Cobres y la Puna'],
    ['/traslado-salta-san-pedro-de-atacama.html', 'San Pedro de Atacama por Jama'],
    ['/traslado-carnaval-quebrada-de-humahuaca.html', 'Combi al Carnaval de la Quebrada'],
    ['/alquiler-4x4.html', 'Alquiler de camionetas 4x4'],
    ...SUELTOS,
  ],
});
