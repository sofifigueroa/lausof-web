/* Salta – Cachi por la Cuesta del Obispo, y la vuelta por la Ruta 40. */
import { ACTUALIZADO, ESTADO_DE_RUTAS, GUIA_APARTE, INCLUYE_COMPARTIDO, QUIEN_GUIA, SUELTOS, VALLES, afuera, cambios, comoIr, cuantoCuesta, habilitaciones, recorrido, tramos, waDe } from './comunes.mjs';

const MAPA = recorrido('Cachi, Salta, Argentina');

export default (si) => ({
  tono: 'valles',
  h1: ['Traslado o excursión de Salta a Cachi', 'Cachi y la Cuesta del Obispo'],
  frase: `A unos 157 km y 2 h 30 de Salta, por la Cuesta del Obispo y los cardones de la Recta del Tin Tin. ${si ? 'Excursión de día completo, compartida o privada;' : 'Excursión privada de día completo,'} traslado o varios días por la Ruta 40.`,
  datos: [
    { ver: 'dia ida', items: [['157 km', 'unas 2 h 30 de manejo'], ['15 km', 'de ripio, en la Cuesta'], ['3.348 m', 'el punto más alto']] },
    VALLES.datos,
  ],
  opciones: [
    { id: 'dia', nombre: 'Ida y vuelta en el día', que: 'La Cuesta del Obispo y Cachi', icono: 'vuelve', viaje: 'Cachi y la Cuesta del Obispo', clave: 'cachi', modos: true },
    { id: 'ida', ancla: 'solo-ida', nombre: 'Solo ida', que: 'De Salta a Cachi, o de vuelta', icono: 'va', segunda: { leyenda: 'Sentido del viaje', items: [
      { id: 'a', nombre: 'A Cachi', que: 'Desde Salta', viaje: 'Salta – Cachi, solo ida', clave: 'tr_cachi' },
      { id: 'de', nombre: 'A Salta', que: 'Desde Cachi', viaje: 'Cachi – Salta, solo ida', clave: 'tr_cachi' },
    ] } },
    { ...VALLES.opcion, que: 'Cachi, la Ruta 40 y Cafayate' },
  ],
  incluye: [
    { ver: 'dia', modo: 'compartido', items: [INCLUYE_COMPARTIDO, 'Chofer profesional', 'Ida y vuelta de Salta a Cachi', 'Paradas en la Cuesta del Obispo y el Parque Nacional Los Cardones'] },
    { ver: 'dia', modo: 'privado', items: ['Chofer profesional', 'Salida de su hotel en Salta o del aeropuerto', 'Paradas en la Cuesta del Obispo y el Parque Nacional Los Cardones', 'Tiempo para recorrer el pueblo'] },
    { ver: 'ida', items: ['Chofer profesional', 'De su hotel o el aeropuerto a su alojamiento en Cachi, o de vuelta', 'Paradas en la Cuesta y en el Parque Nacional', 'Vehículo según el grupo y el equipaje'] },
    VALLES.incluye,
  ],
  aparte: [{ ver: 'valles', texto: 'Alojamiento' }, { ver: 'dia valles', texto: 'Entradas y comidas' }, GUIA_APARTE],
  paseos: [
    {
      ver: 'dia', titulo: 'El día, paso a paso', mapa: 'cachi', enlaceMapa: MAPA,
      pasos: [
        ['Salta', [['privado', 'Salida temprano, de su hotel o del aeropuerto. Por la Ruta 68 hasta El Carril.'], ['compartido', 'Salida con guía. Por la Ruta 68 hasta El Carril.']]],
        ['Quebrada de Escoipe', '<p>La Ruta 33 entra a la montaña por Chicoana.</p>'],
        ['Cuesta del Obispo', '<p>La subida a la <b>Piedra del Molino</b>, a unos 3.348 m. Quedan unos 15 km de ripio, que se hacen despacio y con paradas.</p>'],
        ['Recta del Tin Tin', '<p>18 km en línea recta entre cardones, dentro del <b>Parque Nacional Los Cardones</b>.</p>'],
        ['Cachi', '<p>El pueblo y su iglesia, con tiempo para recorrerlos.</p>'],
        ['Regreso a Salta', '<p>El mismo día, por el mismo camino.</p>', 'vuelta'],
      ],
    },
    {
      ver: 'ida', titulo: 'El camino a Cachi', mapa: 'cachi', enlaceMapa: MAPA,
      pasos: [
        ['Salta', '<p>En su hotel o en el aeropuerto.</p>'],
        ['Quebrada de Escoipe', '<p>Por la Ruta 33, después de Chicoana.</p>'],
        ['Cuesta del Obispo', '<p>Hasta la Piedra del Molino, a unos 3.348 m, con unos 15 km de ripio.</p>'],
        ['Recta del Tin Tin', '<p>Entre los cardones del Parque Nacional.</p>'],
        ['Cachi', '<p>Hasta su alojamiento. Sin paradas, son unas 2 h 30 de manejo; con la Cuesta y las paradas, lleva más.</p>'],
        ['También de Cachi a Salta', '<p>Con la hora del vuelo o del compromiso en Salta, calculamos la hora de salida.</p>', 'vuelta'],
      ],
    },
    VALLES.paseo,
  ],
  vehiculo: si ? 'Los dos van preparados para el ripio.' : 'Los dos van preparados para el ripio; según la época y el estado del camino puede convenir la 4x4, y se lo decimos al cotizar.',
  plegados: [
    { id: 'cuesta', titulo: 'El camino a Cachi, tramo por tramo', html: `<p>El camino sale de Salta por la Ruta 68 hasta El Carril, toma la Ruta Provincial 33 por Chicoana y la Quebrada de Escoipe, y sube la Cuesta del Obispo hasta la Piedra del Molino, a unos 3.348 metros. Del otro lado, la Recta del Tin Tin cruza 18 km en línea recta, a unos 3.000 metros, entre cardones. En Payogasta empalma con la Ruta 40, y quedan 10 km hasta Cachi.</p>
${tramos([['Salta – El Carril', '36 km', 'Por la Ruta 68. Asfalto.'], ['El Carril – Piedra del Molino', '67 km', 'Por la Ruta 33, con la Cuesta del Obispo. Asfalto y unos 15 km de ripio.'], ['Piedra del Molino – Payogasta', '44 km', 'Por la Recta del Tin Tin. Asfalto.'], ['Payogasta – Cachi', '10 km', 'Por la Ruta 40. Asfalto.'], ['Total', '157 km', 'Alrededor de 2 h 30 de manejo sin paradas. Con la Cuesta y las paradas, la ida lleva más.']])}
<h3>¿El camino es de ripio?</h3>
<p>En parte. En la Cuesta del Obispo quedan unos 15 km de ripio, y el resto es asfalto. Vialidad de Salta anunció en agosto de 2026 la obra para asfaltarlos; mientras tanto, el tramo se hace despacio y con cuidado.</p>
<h3>El Parque Nacional Los Cardones</h3>
<p>Protege más de 64.000 hectáreas y tiene acceso gratuito. El desvío al Valle Encantado (4 km con mucha pendiente) no se recomienda en vehículo si el camino está húmedo.</p>
<p class="nota">Distancias y tiempos aproximados, en auto y sin paradas, consultados el 10/10/2026; kilómetros de ripio según Vialidad de Salta, citada por El Tribuno el 20/08/2026.</p>` },
    { titulo: 'Altura, nieve y lluvias', html: `<h3>¿Se siente la altura?</h3>
<p>La Piedra del Molino está a unos 3.348 metros y la Recta del Tin Tin a unos 3.000. Hay quien lo nota. Subimos con paradas, y si alguien no se siente bien, lo atendemos antes de seguir.</p>
<h3>¿Qué pasa si nieva o llueve fuerte?</h3>
<p>En invierno la Cuesta puede amanecer con nieve, y en verano las lluvias cortan o desvían tramos de la Ruta 40. Revisamos el estado de las rutas antes de salir y, si el camino no está en condiciones, se reprograma o se cambia el recorrido con el grupo.</p>` },
    { id: 'ruta40', titulo: 'La vuelta por la Ruta 40 hasta Cafayate', html: `<p>Entre Cachi y Cafayate la Ruta 40 recorre unos 160 km por Seclantás, Molinos, Angastaco, San Carlos y la Quebrada de las Flechas. Casi todo el tramo es de ripio, con partes de arena y de serrucho: el asfalto aparece recién cerca de Cafayate. Sin paradas largas, lleva entre tres horas y media y cuatro horas.</p>
${tramos([['Salta – Cachi', '157 km', 'Por la Ruta 33 y la Cuesta del Obispo.'], ['Cachi – Cafayate', '160 km', 'Por la Ruta 40, casi todo ripio.'], ['Cafayate – Salta', '190 km', 'Por la Ruta 68, asfaltada.']])}
<p>El circuito completo suma unos 500 km y lo recomendamos en dos días o más, con noche en Cachi o en Cafayate. El vehículo queda con el grupo. Para la vuelta por la Ruta 68, vea <a href="/traslado-salta-cafayate.html">Salta – Cafayate</a>.</p>
${VALLES.enUnDia}
<h3>¿Hacen el traslado de Cachi a Cafayate, solo ida?</h3>
<p>Sí. Es el tramo de la Ruta 40 y se hace en combi preparada para ripio o en camioneta 4x4: ${waDe('Cachi – Cafayate, solo ida')}.</p>
<p class="nota">El 9 de octubre de 2026 Vialidad Nacional informaba la ruta habilitada, con máquinas trabajando entre Seclantás y el río Vallecito y entre Molinos y Angastaco, y pedía circular con precaución. Después de las lluvias de verano algunos tramos se desvían por caminos alternativos. Antes de cada salida revisamos el ${afuera(ESTADO_DE_RUTAS, 'estado de las rutas nacionales')}. Distancias y tiempos aproximados por tramos; estado del 09/10/2026, 8:30, consultado el 10/10/2026.</p>` },
    comoIr('Cachi', [
      ['El camino', 'Unos 157 km por la Ruta 68, la Ruta 33 y la Cuesta del Obispo, con unos 15 km de ripio: unas 2 h 30 de manejo sin paradas.'],
      ['Ida y vuelta en el día', `Una excursión ${si ? 'compartida o privada' : 'privada'} de día completo, con paradas en la Cuesta del Obispo y el Parque Nacional Los Cardones.`],
      ['Solo ida', 'De su hotel o el aeropuerto a su alojamiento en Cachi, o de vuelta. El grupo elige la hora de salida y dónde parar.'],
      ['Varios días', 'El circuito por la Ruta 40 y Cafayate, con el vehículo a disposición del grupo.'],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    { titulo: 'El guía, el regreso y las agencias', html: `<h3>¿Se puede ir y volver a Cachi en el día?</h3>
<p>Sí: Salta – Cachi – Salta por el mismo camino, con tiempo para recorrer el pueblo. Es un día largo de montaña.</p>
<h3>¿El chofer hace de guía?</h3>
<p>El chofer conoce el camino. ${si ? 'En Compartido, el guía está incluido. En Privado, se puede coordinar.' : 'Si el grupo quiere guía, se puede coordinar; indíquelo al consultar.'} ${QUIEN_GUIA}</p>
<h3>Para agencias</h3>
<p>Vehículos con chofer para programas de varios días en los Valles, con factura A.</p>` },
    cuantoCuesta(si, { conModos: true, depende: 'la fecha, la cantidad de personas, el vehículo y los días' }),
    ...(si ? [cambios] : []),
    habilitaciones(),
  ],
  fecha: `${ACTUALIZADO} Distancias, tiempos y estado de rutas consultados ese día.`,
  otros: ['cafayate', 'quebrada', 'salinas_purma'],
  sueltos: [
    ['/traslado-salta-san-antonio-de-los-cobres.html', 'San Antonio de los Cobres y la Puna'],
    ['/alquiler-4x4.html', 'Alquiler de camionetas 4x4'],
    ...SUELTOS,
  ],
});
