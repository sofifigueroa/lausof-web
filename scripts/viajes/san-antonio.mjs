/* San Antonio de los Cobres y el viaducto La Polvorilla. Se vende sólo privado, en el día. */
import { ACTUALIZADO, SUELTOS, cambios, comoIr, cuantoCuesta, habilitaciones, recorrido, tramos, waDe } from './comunes.mjs';

export default (si) => ({
  tono: 'puna',
  h1: ['Traslado o excursión de Salta a San Antonio de los Cobres', 'San Antonio de los Cobres y el viaducto La Polvorilla'],
  frase: 'La Quebrada del Toro, el Abra Blanca y el viaducto, por una ruta que sube casi 2.900 metros. Excursión privada de día completo, en 4x4 o combi con chofer.',
  datos: [{ items: [['164 km', '3 h hasta el pueblo'], ['Asfalto', 'hasta San Antonio'], ['+4.200 m', 'en el viaducto']] }],
  opciones: [{ id: 'dia', nombre: 'Ida y vuelta en el día', viaje: 'San Antonio de los Cobres y el viaducto La Polvorilla', clave: 'sac_viaducto' }],
  incluye: [{ items: ['Chofer profesional', 'Salida de la ciudad de Salta, a la hora que elige el grupo', 'Paradas para que el cuerpo se acomode a la altura', 'Teléfono satelital a bordo'] }],
  aparte: [{ texto: 'Entradas y comidas' }, { texto: 'Boletos del Tren a las Nubes' }, { texto: 'Guía de turismo, si quiere sumarlo: lo coordinamos' }],
  paseos: [{
    id: 'ruta', titulo: 'El día, paso a paso', mapa: 'cobres', enlaceMapa: recorrido('San Antonio de los Cobres, Salta, Argentina'),
    pasos: [
      ['Salta', '<p>Salida de la ciudad, a la hora que elige el grupo. Por Campo Quijano, a unos 29 km.</p>'],
      ['Quebrada del Toro', '<p>La Ruta 51 sube junto al río. Acá empiezan las paradas: el cuerpo se acomoda mejor si la subida es gradual.</p>'],
      ['Santa Rosa de Tastil', '<p>A unos 102 km de Salta.</p>'],
      ['Abra Blanca', '<p>El punto más alto de la Ruta 51, a unos <b>4.080 m</b>.</p>'],
      ['San Antonio de los Cobres', '<p>El pueblo, a unos 3.775 m.</p>'],
      ['Viaducto La Polvorilla', '<p>Unos 16 a 18 km más por la Ruta 40, un camino angosto. Mide <b>224 metros de largo y 63 de alto</b>, y se ve desde abajo y desde los miradores.</p>'],
      ['Regreso a Salta', '<p>El mismo día, por la Ruta 51.</p>', 'vuelta'],
    ],
  }],
  vehiculo: 'El vehículo se elige según el grupo y el camino.',
  plegados: [
    { id: 'altura', titulo: 'La altura, y cómo hacemos la subida', html: `<p>San Antonio de los Cobres está a unos 3.775 metros y el camino pasa los 4.000. En total sube casi 2.900 metros, y mucha gente lo siente el primer día.</p>
<p>Subimos despacio y con paradas. Si alguien no se siente bien, paramos, y si hace falta, volvemos. Llevamos teléfono satelital a bordo en los servicios de altura. Conocemos la zona por más de una década de trabajo en la Puna.</p>` },
    { titulo: 'La Ruta 51, tramo por tramo', html: `<p>Son unos 164 km desde la ciudad de Salta por la Ruta Nacional 51, asfaltada en todo el trayecto, y unas tres horas de manejo sin paradas. Como subimos con paradas, la ida lleva más.</p>
${tramos([['Campo Quijano', '29 km', 'Entrada a la Quebrada del Toro.'], ['Santa Rosa de Tastil', '102 km'], ['Abra Blanca', '4.080 m', 'El punto más alto de la Ruta 51.'], ['San Antonio de los Cobres', '164 km', 'A unos 3.775 m. Alrededor de 3 h de manejo sin paradas.'], ['Viaducto La Polvorilla', '16 a 18 km más', 'Por la Ruta 40, camino angosto, a más de 4.200 m.']])}
<p class="nota">Distancias y tiempos aproximados, en auto y sin paradas, consultados el 10/10/2026; alturas según fuentes de turismo de la provincia y del operador del tren.</p>` },
    { id: 'viaducto', titulo: 'Cómo se llega al viaducto La Polvorilla', html: `<p>Está a unos 16 a 18 km de San Antonio de los Cobres por la Ruta 40, un camino más angosto. Se llega en combi o en camioneta.</p>
<p>El 9 de octubre de 2026 Vialidad Nacional informaba la Ruta 40 entre La Poma y San Antonio de los Cobres habilitada, con máquinas trabajando en toda la zona. Revisamos el estado del camino antes de cada salida.</p>` },
    { id: 'tren', titulo: 'Si el viaje incluye el Tren a las Nubes', html: `<p>Lo llevamos hasta la estación y coordinamos la salida con el horario de su boleto. El tren llega al viaducto La Polvorilla y sale todo el año. El detalle está en <a href="/traslado-tren-a-las-nubes.html">traslado al Tren a las Nubes desde Salta</a>.</p>
<p>El boleto se compra aparte: Lausof es una empresa de transporte independiente, y no opera el tren ni vende sus boletos. Es una excursión de alta montaña y puede cancelarse por el clima.</p>
<p>Al viaducto también lo llevamos por ruta, en el día: <a href="#formas">elegir cómo viajar</a>.</p>` },
    comoIr('San Antonio de los Cobres', [
      ['El camino', 'Unos 164 km por la Ruta 51, toda de asfalto hasta el pueblo: unas 3 h de manejo sin paradas.'],
      ['Ida y vuelta en el día', 'Una excursión privada de día completo por la Quebrada del Toro, hasta el pueblo y el viaducto La Polvorilla. El grupo elige la hora de salida y dónde parar.'],
      ['Solo ida, o varios días por la Puna', `Lo armamos a pedido: ${waDe('San Antonio de los Cobres y la Puna, a medida')}.`],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    { titulo: 'Solo ida, o seguir viaje por la Puna', html: `<h3>¿Se puede ir y volver en el día?</h3>
<p>Sí. Es una salida de día completo desde Salta, con el viaducto incluido si el grupo quiere. También puede ser solo ida, o el primer tramo de un viaje más largo por la Puna: ${waDe('San Antonio de los Cobres y la Puna, a medida')}.</p>
<h3>¿Siguen hacia Chile u otros puntos de la Puna?</h3>
<p>San Antonio de los Cobres está en el camino del paso internacional hacia San Pedro de Atacama, en Chile, y hacemos viajes internacionales. Para trabajos en la zona minera, vea <a href="/logistica-minera.html">logística minera</a>.</p>` },
    cuantoCuesta(si, { conModos: false, depende: 'la fecha, cuántas personas viajan, dónde los buscamos y si es en el día, solo ida o parte de un viaje más largo' }),
    ...(si ? [cambios] : []),
    habilitaciones(),
  ],
  fecha: `${ACTUALIZADO} Distancias, tiempos y estado de rutas consultados ese día.`,
  otros: ['salinas_purma', 'cachi', 'cafayate'],
  sueltos: [
    ['/traslado-tren-a-las-nubes.html', 'Traslado al Tren a las Nubes'],
    ['/traslado-salta-purmamarca-tilcara-humahuaca.html', 'Purmamarca, Tilcara y Humahuaca'],
    ['/traslado-salta-san-pedro-de-atacama.html', 'San Pedro de Atacama por Jama'],
    ...SUELTOS,
  ],
});
