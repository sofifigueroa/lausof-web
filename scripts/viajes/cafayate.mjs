/* Salta – Cafayate. Fuentes de cada dato: web/growth-2026-10/facts/salta-cafayate.md (fuera del repo). */
import { ACTUALIZADO, ESTADO_DE_RUTAS, INCLUYE_COMPARTIDO, QUIEN_GUIA, SUELTOS, VALLES, afuera, cambios, comoIr, cuantoCuesta, habilitaciones, recorrido, tramos } from './comunes.mjs';

const MAPA = recorrido('Cafayate, Salta, Argentina');

export default (si) => ({
  tono: 'valles',
  h1: ['Traslado o excursión de Salta a Cafayate', 'Cafayate y la Quebrada de las Conchas'],
  frase: `La Ruta 68, la Garganta del Diablo, el Anfiteatro y las bodegas. ${si ? 'Excursión de día completo, compartida o privada,' : 'Excursión privada de día completo'} o traslado en 4x4 o combi con chofer.`,
  datos: [
    { ver: 'dia ida', items: [['190 km', 'desde Salta'], ['2 h 30', 'de manejo, sin paradas'], ['Asfalto', 'todo el camino']] },
    VALLES.datos,
  ],
  opciones: [
    { id: 'dia', nombre: 'Ida y vuelta en el día', que: 'La Quebrada y Cafayate', icono: 'vuelve', viaje: 'Cafayate y la Quebrada de las Conchas, en el día', clave: 'cafayate', modos: true },
    { id: 'ida', ancla: 'solo-ida', nombre: 'Solo ida', que: 'De Salta a Cafayate, o de vuelta', icono: 'va', segunda: { leyenda: 'Sentido del viaje', items: [
      { id: 'a', nombre: 'A Cafayate', que: 'Desde Salta', viaje: 'Salta – Cafayate, solo ida', clave: 'tr_cafayate' },
      { id: 'de', nombre: 'A Salta', que: 'Desde Cafayate', viaje: 'Cafayate – Salta, solo ida', clave: 'tr_cafayate' },
    ] } },
    VALLES.opcion,
  ],
  incluye: [
    { ver: 'dia', modo: 'compartido', items: [INCLUYE_COMPARTIDO, 'Chofer profesional', 'Ida y vuelta de Salta a Cafayate', 'Paradas en la Quebrada de las Conchas'] },
    { ver: 'dia', modo: 'privado', items: ['Chofer profesional, que espera al grupo', 'Salida de su hotel, la terminal o el aeropuerto', 'Paradas en la Quebrada, donde elija el grupo', 'Traslado entre bodegas'] },
    { ver: 'ida', items: ['Chofer profesional', 'De su hotel, la terminal o el aeropuerto a su alojamiento en Cafayate, o de vuelta', 'Paradas en la Quebrada de las Conchas', 'Vehículo según el grupo y el equipaje'] },
    VALLES.incluye,
  ],
  aparte: [
    { ver: 'valles', texto: 'Alojamiento' },
    { ver: 'dia valles', texto: 'Entradas y comidas' },
    { ver: 'dia valles', modo: 'privado', texto: 'Visitas y degustaciones, que se reservan con cada bodega' },
    { modo: 'privado', texto: 'Guía de turismo, si quiere sumarlo: lo coordinamos' },
  ],
  paseos: [
    {
      ver: 'dia', id: 'ruta', titulo: 'El día, paso a paso', mapa: 'cafayate', enlaceMapa: MAPA,
      pasos: [
        ['Salta', [['privado', 'Salida temprano, de su hotel, la terminal o el aeropuerto.'], ['compartido', 'Salida con guía.']]],
        ['Valle de Lerma', '<p>Cerrillos, El Carril, Coronel Moldes y La Viña, por la Ruta 68.</p>'],
        ['Quebrada de las Conchas', '<p>Unos 80 km de formaciones rojas. Las paradas clásicas son la <b>Garganta del Diablo</b>, <b>el Anfiteatro</b>, donde se prueba la acústica natural, <b>Los Castillos</b> y <b>los médanos</b>.</p><p>Con las paradas, la ida lleva entre tres y cuatro horas.</p>'],
        ['Cafayate', [['privado', 'Almuerzo y bodegas: torrontés, malbec y otros vinos de altura.'], ['compartido', 'El pueblo del torrontés, el malbec y otros vinos de altura.']]],
        ['Regreso a Salta', [['privado', 'A la tarde o a la noche, según la hora de salida y el tiempo que el grupo quiera pasar en las bodegas.'], ['compartido', 'El mismo día, por la Ruta 68.']], 'vuelta'],
      ],
    },
    {
      ver: 'ida', titulo: 'El camino a Cafayate', mapa: 'cafayate', enlaceMapa: MAPA,
      pasos: [
        ['Salta', '<p>En su hotel, la terminal o el aeropuerto. Con el número de vuelo coordinamos la hora de búsqueda.</p>'],
        ['Valle de Lerma', '<p>Cerrillos, El Carril, Coronel Moldes y La Viña, por la Ruta 68.</p>'],
        ['Quebrada de las Conchas', '<p>Sin paradas, el viaje completo son unas 2 h 30. Si el grupo quiere parar en la Garganta del Diablo, el Anfiteatro o Los Castillos, entre tres y cuatro horas.</p>'],
        ['Cafayate', '<p>Hasta su alojamiento.</p>'],
        ['También de Cafayate a Salta', '<p>Con la hora del vuelo o del compromiso en Salta, calculamos la hora de salida desde Cafayate.</p>', 'vuelta'],
      ],
    },
    VALLES.paseo,
  ],
  plegados: [
    { id: 'bodegas', titulo: 'Bodegas, sin que nadie maneje', html: `<p>Cafayate es el centro de la Ruta del Vino de Altura: torrontés, malbec, cabernet sauvignon, tannat y otras variedades, bodegas grandes y artesanales, y el Museo de la Vid y el Vino. Las visitas y degustaciones las elige el grupo, y se reservan con cada bodega. En un viaje privado hacemos el traslado entre una y otra, y la vuelta al hotel o a Salta.</p>
<p>En Salta rige la tolerancia cero de alcohol para conducir. Con chofer, nadie del grupo tiene que manejar después de la degustación.</p>` },
    { titulo: 'La Ruta 68, tramo por tramo', html: `<p>De Salta a Cafayate son unos 190 km por la Ruta Nacional 68 y unas dos horas y media de manejo sin paradas. Con paradas en la Quebrada, la ida lleva entre tres y cuatro horas; el tiempo real depende de cuántas haga el grupo.</p>
${tramos([['Salta – El Carril', '36 km', 'Por el Valle de Lerma. Asfalto.'], ['El Carril – Alemania', '70 km', 'Por Coronel Moldes y La Viña. Asfalto.'], ['Alemania – Cafayate', '83 km', 'Por la Quebrada de las Conchas, con curvas y miradores. Asfalto.']])}
<h3>¿El camino tiene ripio?</h3>
<p>La Ruta 68 está asfaltada en todo el trayecto entre Salta y Cafayate. El ripio aparece si el viaje sigue hacia Cachi por la Ruta 40.</p>
<h3>Las paradas</h3>
<p>En la Quebrada están la Garganta del Diablo, el Anfiteatro, Los Castillos y los médanos de la llegada a Cafayate. ${si ? 'En Privado, el' : 'El'} chofer se detiene donde el grupo quiera, siempre que la ruta lo permita con seguridad.</p>
<h3>Altura y clima</h3>
<p>Cafayate está a más de 1.600 metros. No es la altura de la Puna, pero el sol y el aire seco se notan: agua, protector solar y algo de abrigo para la vuelta.</p>
<p class="nota">Distancias y tiempos aproximados, en auto y sin paradas, consultados el 10/10/2026. El 9 y 10 de octubre de 2026 la Ruta 68 no figuraba con cortes en el informe de Vialidad Nacional. Antes de salir conviene revisar el ${afuera(ESTADO_DE_RUTAS, 'estado de las rutas nacionales')}.</p>` },
    comoIr('Cafayate', [
      ['El camino', 'Unos 190 km por la Ruta 68, toda de asfalto: unas 2 h 30 de manejo sin paradas.'],
      ['Ida y vuelta en el día', `Una excursión ${si ? 'compartida o privada' : 'privada'} de día completo, con paradas en la Quebrada de las Conchas.`],
      ['Solo ida', 'De su hotel, la terminal o el aeropuerto a su alojamiento en Cafayate, o de vuelta. El grupo elige la hora de salida y dónde parar.'],
      ['Varios días', 'El vehículo queda con el grupo, para seguir por la Ruta 40 hasta Cachi.'],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    { titulo: 'Aeropuerto y equipaje', html: `<h3>¿Nos pueden buscar en el aeropuerto de Salta y llevarnos directo a Cafayate?</h3>
<p>Sí, del aeropuerto Martín Miguel de Güemes directo a Cafayate. Con el número de vuelo coordinamos la hora de búsqueda.</p>
<h3>¿Hacen el traslado de Cafayate a Salta o al aeropuerto?</h3>
<p>Sí, en los dos sentidos. Con la hora del vuelo o del compromiso en Salta, calculamos la hora de salida desde Cafayate.</p>
<h3>¿Entra todo nuestro equipaje?</h3>
<p>El vehículo se elige según el grupo y el equipaje. Indíquenos cuántas valijas llevan y lo planificamos.</p>` },
    { titulo: 'El guía y el regreso en el día', html: `<h3>¿Se puede ir y volver en el día?</h3>
<p>Sí, es la salida más pedida. ${si ? 'En Privado, el' : 'El'} regreso a Salta es a la tarde o a la noche.</p>
<h3>¿El chofer hace de guía?</h3>
<p>El chofer es profesional y conoce el camino. ${si ? 'En Compartido, el guía está incluido. En Privado, se puede coordinar un guía de turismo habilitado.' : 'Si el grupo quiere, se puede coordinar un guía de turismo habilitado; indíquelo al consultar.'} ${QUIEN_GUIA}</p>` },
    { titulo: 'Varios días por los Valles', html: `<p>El vehículo queda con el grupo: Cafayate, San Carlos, Angastaco y Cachi por la Ruta 40, y la vuelta a Salta por la Cuesta del Obispo. Son unos 500 km en total, y lo recomendamos con una noche o más en Cafayate o en Cachi.</p>
<p>Entre Cachi y Cafayate la Ruta 40 es casi toda de ripio y, sin paradas largas, lleva entre tres horas y media y cuatro horas. Antes de cada salida revisamos el estado de las rutas; si el camino no está en condiciones, se reprograma o se cambia el recorrido con el grupo.</p>
<p>El detalle está en <a href="/traslado-salta-cachi.html">Salta – Cachi y la Ruta 40</a>.</p>
${VALLES.enUnDia}` },
    cuantoCuesta(si, { conModos: true, depende: 'la fecha, la cantidad de personas, el vehículo y si es solo ida, ida y vuelta o varios días' }),
    ...(si ? [cambios] : []),
    habilitaciones(),
  ],
  fecha: `${ACTUALIZADO} Distancias, tiempos y estado de rutas consultados ese día.`,
  otros: ['cachi', 'quebrada', 'salinas_purma'],
  sueltos: [
    ['/traslado-serenata-a-cafayate.html', 'Combi a la Serenata a Cafayate'],
    ['/traslados-casamientos.html', 'Casamientos, también en bodegas'],
    ['/traslado-salta-san-antonio-de-los-cobres.html', 'San Antonio de los Cobres y la Puna'],
    ...SUELTOS,
  ],
});
