/* Purmamarca, Tilcara y Humahuaca: el día, el día con el Hornocal y solo ida a cada pueblo. */
import { ACTUALIZADO, AIRE, CONSULTE_AL_MEDICO, EQUIPAJE_COMBI, GUIA_APARTE, INCLUYE_COMPARTIDO, INGLES, QUIEN_GUIA, SINTOMAS, SUELTOS, cambios, comoIr, cuantoCuesta, habilitaciones, queDatos, recorrido, tramos, waDe } from './comunes.mjs';

const MAPA = recorrido('Humahuaca, Jujuy, Argentina', ['Purmamarca, Jujuy, Argentina', 'Tilcara, Jujuy, Argentina']);
const PUEBLOS = [['purmamarca', 'Purmamarca', '188 km, unas 2 h 50'], ['tilcara', 'Tilcara', '26 km más al norte'], ['humahuaca', 'Humahuaca', '250 km, unas 3 h 45']];

export default (si) => ({
  tono: 'quebrada',
  h1: ['Traslado o excursión de Salta a Purmamarca, Tilcara y Humahuaca', 'Quebrada de Humahuaca y Purmamarca'],
  frase: `El cerro de los Siete Colores, el Pucará de Tilcara y el pueblo de Humahuaca, en un valle Patrimonio Mundial. ${si ? 'Excursión de día completo, compartida o privada,' : 'Excursión privada de día completo'} o traslado en 4x4 o combi con chofer.`,
  datos: [
    { ver: 'dia', items: [['500 km', 'ida y vuelta'], ['Más de 7 h', 'de manejo, sin paradas'], ['3.012 m', 'en Humahuaca']] },
    { ver: 'hornocal', items: [['3 h 45', 'hasta Humahuaca'], ['23 km', 'de ripio, hasta el mirador'], ['4.350 m', 'en el mirador']] },
    { ver: 'ida-purmamarca', items: [['188 km', 'desde Salta'], ['2 h 50', 'de manejo, sin paradas'], ['2.324 m', 'de altura']] },
    { ver: 'ida-tilcara', items: [['26 km', 'después de Purmamarca'], ['Asfalto', 'todo el camino'], ['2.465 m', 'de altura']] },
    { ver: 'ida-humahuaca', items: [['250 km', 'desde Salta'], ['3 h 45', 'de manejo, sin paradas'], ['3.012 m', 'de altura']] },
  ],
  opciones: [
    { id: 'dia', nombre: 'Ida y vuelta en el día', que: 'Purmamarca, Tilcara y Humahuaca', icono: 'vuelve', viaje: 'Quebrada de Humahuaca y Purmamarca', clave: 'quebrada', modos: true },
    { id: 'hornocal', ancla: 'hornocal', nombre: 'El día, con el Hornocal', que: 'La Quebrada y el mirador', icono: 'sube', viaje: 'Quebrada de Humahuaca y el Hornocal', clave: 'hornocal', modos: true },
    { id: 'ida', ancla: 'solo-ida', nombre: 'Solo ida', que: 'De Salta a un pueblo, o de vuelta', icono: 'va', nota: 'Si viaja del pueblo a Salta, indíquelo en el mensaje de WhatsApp.', segunda: { leyenda: 'A qué pueblo', items: PUEBLOS.map(([id, nombre, que]) => ({ id, nombre, que, viaje: `Salta – ${nombre}, solo ida`, clave: `tr_${id}` })) } },
  ],
  incluye: [
    { ver: 'dia', modo: 'compartido', items: [INCLUYE_COMPARTIDO, 'Chofer profesional', 'Ida y vuelta de Salta a la Quebrada', 'Paradas en Purmamarca, Tilcara y Humahuaca'] },
    { ver: 'hornocal', modo: 'compartido', items: [INCLUYE_COMPARTIDO, 'Chofer profesional', 'Ida y vuelta de Salta a la Quebrada', 'Subida al mirador del Hornocal, si el camino está transitable'] },
    { ver: 'dia', modo: 'privado', items: ['Chofer profesional', 'Salida de su hotel en Salta o del aeropuerto', 'Paradas donde elija el grupo', 'Aire acondicionado'] },
    { ver: 'hornocal', modo: 'privado', items: ['Chofer profesional', 'Salida de su hotel en Salta o del aeropuerto', 'Vehículo preparado para ripio', 'Subida al mirador del Hornocal, si el camino está transitable'] },
    { ver: 'ida', items: ['Chofer profesional', 'De su hotel o el aeropuerto a su alojamiento en la Quebrada, o de vuelta', 'Paradas donde elija el grupo', 'Vehículo según el grupo y el equipaje'] },
  ],
  aparte: [{ ver: 'dia hornocal', texto: 'Entradas y comidas' }, { ver: 'ida', texto: 'Alojamiento y comidas' }, GUIA_APARTE],
  paseos: [
    {
      ver: 'dia', id: 'ruta', titulo: 'El día, paso a paso', mapa: 'quebrada', enlaceMapa: MAPA,
      pasos: [
        ['Salta', [['privado', 'Salida temprano, de su hotel o del aeropuerto. Por la autopista hasta San Salvador de Jujuy.'], ['compartido', 'Salida temprano, con guía. Por la autopista hasta San Salvador de Jujuy.']]],
        ['Purmamarca', '<p>El <b>cerro de los Siete Colores</b> y el Paseo de los Colorados, cuyos cerros cambian de color con la luz del día.</p>'],
        ['Tilcara', '<p>El <b>Pucará</b>, una fortaleza prehispánica, y el pueblo. Más al norte, en Huacalera, el monumento al Trópico de Capricornio.</p>'],
        ['Humahuaca', '<p>El pueblo que le da nombre a la Quebrada, a unos 3.012 m.</p>'],
        ['Regreso a Salta', '<p>El mismo día, por la Ruta 9 y la autopista.</p>', 'vuelta'],
      ],
    },
    {
      ver: 'hornocal', titulo: 'El día con el Hornocal, paso a paso', mapa: 'hornocal', enlaceMapa: MAPA,
      pasos: [
        ['Salta', '<p>Salida temprano: con el Hornocal, es el día más largo de la Quebrada.</p>'],
        ['Purmamarca', '<p>El <b>cerro de los Siete Colores</b>, a unas 2 h 50 de Salta.</p>'],
        ['Tilcara', '<p>El pueblo y el <b>Pucará</b>, de paso hacia el norte.</p>'],
        ['Humahuaca', '<p>Desde acá sale el camino al mirador.</p>'],
        ['Mirador del Hornocal', '<p>Unos 23 km de ripio por la ruta provincial 73, alrededor de 45 minutos por tramo. Conviene llegar por la tarde, cuando el sol resalta los colores del cerro.</p>'],
        ['Regreso a Salta', '<p>El mismo día. Si las lluvias cortan el camino de ripio, el recorrido se cambia con el grupo.</p>', 'vuelta'],
      ],
    },
    {
      ver: 'ida', titulo: 'El camino a la Quebrada', mapa: 'quebrada', enlaceMapa: MAPA,
      pasos: [
        ['Salta', '<p>En su hotel o en el aeropuerto. Con el número de vuelo coordinamos la hora de búsqueda.</p>'],
        ['Purmamarca', '<p>Unos 188 km y 2 h 50 de manejo, sin paradas.</p>'],
        ['Tilcara', '<p>A unos 26 km de Purmamarca.</p>'],
        ['Humahuaca', '<p>Unos 250 km y 3 h 45 desde Salta, sin paradas.</p>'],
        ['También de la Quebrada a Salta', '<p>A su hotel en Salta o al aeropuerto. Con la hora del vuelo, calculamos la hora de salida.</p>', 'vuelta'],
      ],
    },
  ],
  vehiculo: 'Si el viaje incluye el Hornocal, va una camioneta 4x4 o una combi preparada para ripio.',
  plegados: [
    { titulo: 'La ruta, tramo por tramo', html: `<p>La Quebrada de Humahuaca es un valle de unos 155 km en Jujuy, declarado Patrimonio Mundial por la UNESCO. Desde Salta se llega por <a href="/traslado-salta-jujuy.html">San Salvador de Jujuy</a>: Purmamarca es el primer pueblo y, más al norte, siguen Tilcara y Humahuaca.</p>
${tramos([['Salta – Purmamarca', '188 km', 'Unas 2 h 50 por la autopista con peaje hasta San Salvador de Jujuy (RN 9, RN 34 y RN 66), la RN 9 hacia el norte y los últimos 3 km por la RN 52. Está a 2.324 m.'], ['Aeropuerto de Salta – Purmamarca', '191 km', 'Unas 2 h 55. El aeropuerto queda a unos 11 km del centro.'], ['Purmamarca – Humahuaca', '70 km', 'Alrededor de 1 h 15 por la RN 9. Tilcara queda a unos 26 km de Purmamarca, a 2.465 m.'], ['Salta – Humahuaca', '250 km', 'Unas 3 h 45 solo ida; desde el aeropuerto, unos 253 km y 3 h 55. Está a unos 3.012 m.'], ['Humahuaca – Hornocal', '23 km', 'De ripio, por la ruta provincial 73: alrededor de 45 min por tramo. El mirador está a unos 4.350 m.']])}
<p>Hay una opción más corta y más lenta por la RN 9 vieja, por La Caldera: unos 158 km y 3 h 15 hasta Purmamarca.</p>
<p class="nota">Distancias y tiempos: estimaciones de Google Maps consultadas el 10 de octubre de 2026, sin paradas. En la práctica el viaje lleva más por las paradas para fotos, el tránsito a la salida de Salta y de Jujuy y las obras en la ruta. Alturas: Secretaría de Turismo de la Nación (Purmamarca, Tilcara, Humahuaca) y la guía Jujuy Turismo (Hornocal).</p>` },
    { id: 'viaje', titulo: 'Un día largo, o varios días', html: `<h3>¿Se pueden conocer los tres pueblos en un solo día desde Salta?</h3>
<p>Sí, en un día largo: unos 500 km ida y vuelta y más de siete horas de manejo sin contar las paradas. Muchos grupos prefieren dormir una noche en Purmamarca o en Tilcara y repartir el recorrido.</p>
<h3>Varios días</h3>
<p>Con el itinerario y las noches previstas, organizamos el vehículo y el chofer para todo el viaje: ${waDe('Quebrada de Humahuaca, varios días')}.</p>
<h3>¿Se pueden sumar las Salinas Grandes?</h3>
<p>Sí. Quedan unos 66 km al oeste de Purmamarca por la RN 52, pasando por la Cuesta de Lipán, y entran en el mismo viaje con una noche en Purmamarca. El detalle está en <a href="/salinas-grandes-desde-salta.html">Salinas Grandes desde Salta</a>.</p>` },
    { titulo: 'El camino al Hornocal', html: `<p>Se sube desde Humahuaca, siempre que el camino de ripio esté transitable: las lluvias y la erosión pueden cortarlo o volverlo más lento. La guía Jujuy Turismo recomienda ir por la tarde. Es un día largo, de unas nueve horas de manejo; con una noche en la Quebrada se hace más llevadero.</p>` },
    { id: 'altura', titulo: 'La altura', html: `<p>Salta capital está a unos 1.200 m. La ruta sube a 2.324 m en Purmamarca, 2.465 m en Tilcara y unos 3.012 m en Humahuaca. El mirador del Hornocal está a unos 4.350 m.</p>
<p>Los Centros para el Control y la Prevención de Enfermedades de Estados Unidos (CDC) señalan que por encima de unos 2.440 m pueden aparecer síntomas de mal de altura, y aconsejan no pasar en un mismo día de una altura baja a dormir por encima de unos 2.750 m. Purmamarca y Tilcara quedan por debajo de ese límite para la primera noche; Humahuaca queda por encima. Subir en el día y dormir más abajo es justamente lo que recomiendan.</p>
<p>${SINTOMAS}, que en esta ruta significa volver valle abajo. Subimos sin apuro, paramos cuando el grupo lo necesita y, si alguien se siente mal, volvemos.</p>
<p>${CONSULTE_AL_MEDICO}</p>` },
    comoIr('Purmamarca, Tilcara y Humahuaca', [
      ['El camino', 'Por San Salvador de Jujuy y la Ruta 9, todo de asfalto. Hasta Purmamarca son unos 188 km y 2 h 50 de manejo sin paradas; hasta Humahuaca, unos 250 km y 3 h 45.'],
      ['Ida y vuelta en el día', `Una excursión ${si ? 'compartida o privada' : 'privada'} de día completo por los tres pueblos, con el Hornocal o sin él.`],
      ['Solo ida', 'De su hotel o el aeropuerto a su alojamiento en la Quebrada, o de vuelta. El grupo elige la hora de salida y dónde parar.'],
      ['Varios días', 'Con el itinerario y las noches previstas, organizamos el vehículo y el chofer para todo el viaje.'],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    { titulo: 'En qué época ir', html: `<p>La temporada de lluvias va de diciembre a marzo; la Secretaría de Turismo de la Nación indica de abril a noviembre como la mejor época. En invierno (julio a septiembre) las noches son frías y conviene llevar abrigo. En enero, Tilcara celebra el Enero Tilcareño, y en febrero llega el <a href="/traslado-carnaval-quebrada-de-humahuaca.html">Carnaval de la Quebrada</a>.</p>` },
    { titulo: 'Aeropuerto, equipaje y guía', html: `<h3>¿Pueden buscarnos en el aeropuerto de Salta y llevarnos directo a Purmamarca?</h3>
<p>Sí. Necesitamos el número de vuelo y la hora de llegada. Son unos 191 km y cerca de tres horas de viaje sin paradas.</p>
<h3>¿Cuánto equipaje entra?</h3>
<p>${EQUIPAJE_COMBI}</p>
<p>${AIRE}</p>
<h3>¿Es una excursión guiada?</h3>
<p>${si ? 'En Compartido, sí: el guía está incluido. En Privado va un' : 'Puede serlo. Va un'} chofer profesional que conoce el camino; si quieren sumar un guía de turismo habilitado, para todo el recorrido o para un lugar en particular, lo coordinamos. ${QUIEN_GUIA}</p>` },
    queDatos(si, ['La fecha o las fechas, y si es solo ida, ida y vuelta en el día o un viaje de varios días.', 'Dónde empieza y dónde termina: el hotel, o el número de vuelo y la hora de llegada al aeropuerto de Salta.', 'Cuántas personas viajan y cuántas valijas llevan.', 'Las paradas que les interesan, si ya las tienen pensadas (con Hornocal o sin Hornocal).', 'Un nombre y un contacto.']),
    cuantoCuesta(si, { conModos: true, depende: 'la ruta, las fechas y la cantidad de personas' }),
    ...(si ? [cambios] : []),
    habilitaciones({ extra: [INGLES] }),
  ],
  fecha: `${ACTUALIZADO} Distancias y tiempos consultados ese día.`,
  otros: ['salinas_purma', 'cafayate', 'cachi'],
  sueltos: [
    ['/traslado-carnaval-quebrada-de-humahuaca.html', 'Combi al Carnaval de la Quebrada'],
    ['/traslado-salta-uyuni.html', 'Salta a Uyuni por La Quiaca'],
    ['/charter-recitales.html', 'Combis a recitales y festivales'],
    ...SUELTOS,
  ],
});
