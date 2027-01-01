/* Salta – San Pedro de Atacama por Jama. Se vende sólo privado: ida, o ida y vuelta con un día libre. */
import { SUELTOS, afuera, cambios, comoIr, cuantoCuesta, habilitaciones, recorrido, tramos, waDe } from './comunes.mjs';

const MAPA = recorrido('San Pedro de Atacama, Chile', ['Purmamarca, Jujuy, Argentina', 'Salinas Grandes, Jujuy, Argentina', 'Paso de Jama, Jujuy, Argentina']);
const NOTA = 'Se reserva con al menos 72 horas de anticipación. La oficina le confirma la fecha.';

/** Los pasos de la ida, iguales en los dos viajes; `fin` es lo que sigue en San Pedro. */
const pasos = (...fin) => [
  ['Salta', '<p>Salida temprano, de su hotel o del aeropuerto, para cruzar la frontera de día.</p>'],
  ['Purmamarca', '<p>La última localidad grande antes de la subida: buen lugar para cargar agua y estirar las piernas.</p>'],
  ['Salinas Grandes', '<p>Por la Cuesta de Lipán, que llega a unos 4.170 m. El salar está a unos 3.450 m.</p>'],
  ['Paso de Jama', '<p>Después de Susques, el complejo fronterizo, a <b>4.200 m</b>. La salida de la Argentina y la entrada a Chile se hacen en una sola parada.</p>'],
  ['San Pedro de Atacama', '<p>Unos 160 km de bajada por la ruta 27 CH, hasta su alojamiento.</p>'],
  ...fin,
];

export default (si) => ({
  tono: 'atacama',
  h1: ['Traslado privado de Salta a San Pedro de Atacama', 'San Pedro de Atacama, por el Paso de Jama'],
  frase: 'De Salta a Chile por Purmamarca, la Cuesta de Lipán y las Salinas Grandes. Traslado privado en 4x4 o combi con chofer: tramitamos el permiso del vehículo y le decimos qué documentos lleva cada pasajero.',
  datos: [{ items: [['590 km', 'solo ida, todo asfalto'], ['Cerca de 8 h', 'de manejo, sin paradas'], ['4.200 m', 'en el Paso de Jama']] }],
  opciones: [
    { id: 'vuelta', ancla: 'ida-y-vuelta', nombre: 'Ida y vuelta', que: 'Con un día libre en San Pedro', icono: 'vuelve', viaje: 'San Pedro de Atacama, ida y vuelta', clave: 'spa_ida_vuelta', nota: `${NOTA} Si prefiere volver otro día, lo acordamos.` },
    { id: 'ida', ancla: 'solo-ida', nombre: 'Solo ida', que: 'De Salta a su alojamiento', icono: 'va', viaje: 'San Pedro de Atacama, solo ida', clave: 'spa_ida', nota: NOTA },
  ],
  incluye: [
    { ver: 'vuelta', items: ['Chofer profesional', 'De su hotel o el aeropuerto a su alojamiento en San Pedro, y de regreso', 'Un día libre en San Pedro', 'Permiso internacional del vehículo', ...(si ? [] : ['Seguro con extensión a Chile']), 'Las paradas del grupo'] },
    { ver: 'ida', items: ['Chofer profesional', 'De su hotel o el aeropuerto a su alojamiento en San Pedro', 'Permiso internacional del vehículo', ...(si ? [] : ['Seguro con extensión a Chile']), 'Las paradas del grupo'] },
  ],
  aparte: [{ texto: 'Alojamiento y comidas' }, { texto: 'Excursiones en San Pedro' }, { texto: 'Visas y documentos de cada pasajero' }],
  paseos: [
    { ver: 'vuelta', titulo: 'El viaje, paso a paso', mapa: 'jama', enlaceMapa: MAPA, pasos: pasos(['Un día libre', '<p>Para recorrer San Pedro por su cuenta.</p>'], ['Regreso', '<p>Lo buscamos en San Pedro y lo traemos a Salta, o al aeropuerto de Salta o de Jujuy.</p>', 'vuelta']) },
    { ver: 'ida', titulo: 'El camino, paso a paso', mapa: 'jama', enlaceMapa: MAPA, pasos: pasos() },
  ],
  plegados: [
    { id: 'frontera', titulo: 'La frontera: horarios y cierres del Paso de Jama', html: `<p>En Jama funciona un complejo integrado, del lado argentino, donde los organismos de los dos países hacen el control en el mismo edificio: migraciones, aduana y el control agrícola chileno (SAG).</p>
<h3>Horarios</h3>
<p>Los que publican los dos gobiernos no coinciden y cambian según la temporada. El 10/10/2026, la página oficial argentina mostraba atención de 9:00 a 19:15, y la chilena, de 8:00 a 20:00 (hora de Chile). Por eso planificamos el cruce de día, con margen, y revisamos el horario el día anterior a la salida.</p>
<h3>¿Qué pasa si el paso está cerrado?</h3>
<p>El paso cierra por nieve y viento blanco, en invierno y también en verano. En agosto de 2026 estuvo cerrado desde el 11 por nevadas, viento blanco y temperaturas bajo cero, con tramos de la ruta 27 CH intransitables. En enero también hubo cierres por el invierno altiplánico. Revisamos el estado el día anterior y antes de salir: si está cerrado, no salimos, le avisamos y buscamos con usted la fecha más cercana en que esté habilitado.</p>
<p class="nota">Estado en vivo: ${afuera('https://www.argentina.gob.ar/seguridad/pasosinternacionales/detalle/ruta/19/Jama', 'Paso Jama en argentina.gob.ar')} (Gendarmería, Vialidad Nacional y Servicio Meteorológico) y ${afuera('https://www.pasosfronterizos.gov.cl/noticias/conoce-el-estado-diario-y-horario-de-funcionamiento-de-los-complejos-fronterizos/', 'estado diario de los complejos fronterizos de Chile')}. Cierre de agosto de 2026: El Tribuno de Jujuy, 22/08/2026. Consultado el 10/10/2026.</p>` },
    { id: 'documentos', titulo: 'Los documentos de cada pasajero, y la comida', html: `<dl>
  <dt>Argentinos</dt><dd>DNI vigente o pasaporte.</dd>
  <dt>Ciudadanos de países del Mercosur y asociados</dt><dd>Por ejemplo, Chile, Bolivia, Brasil, Uruguay, Paraguay, Perú, Colombia o Ecuador: la cédula o el documento de identidad que reconoce el acuerdo del Mercosur, o el pasaporte, salvo que su nacionalidad necesite visa.</dd>
  <dt>Resto de las nacionalidades</dt><dd>Pasaporte vigente. Chile da al turista una permanencia de hasta 90 días; algunas nacionalidades necesitan una autorización previa o visa del consulado chileno, que se tramita antes del viaje.</dd>
  <dt>Menores de edad</dt><dd>Para salir de Argentina, el permiso de viaje depende de con quién viajen. Lo explica Migraciones en su página de autorización de viaje para menores.</dd>
  <dt>Al entrar a Chile</dt><dd>La Policía de Investigaciones registra la estadía en la Tarjeta Única Migratoria. Conviene guardarla hasta salir del país.</dd>
</dl>
<h3>¿Puedo llevar comida al cruzar?</h3>
<p>Nuestro consejo: no lleve comida fresca y declare cualquier alimento, aunque esté envasado. La ley chilena obliga a declarar bajo juramento, ante el control agrícola (SAG), todo producto de origen vegetal o animal que se lleve encima, en el equipaje o en el vehículo. La fruta fresca no se permite, y la fruta y verdura, los lácteos, la miel y la carne, fresca o elaborada, están entre los productos más controlados. No declarar se multa.</p>
<p class="nota">Fuentes oficiales, consultadas el 10/10/2026: ${afuera('https://www.argentina.gob.ar/migraciones/documentos-de-viaje-del-mercosur', 'documentos de viaje del Mercosur')} (Migraciones), ${afuera('https://serviciomigraciones.cl/permanencia-transitoria/', 'Permanencia Transitoria')} (Servicio Nacional de Migraciones de Chile), ${afuera('https://www.consulado.gob.cl/informacion-sobre-visas-para-ingresar-a-chile', 'visas para ingresar a Chile')} (Cancillería de Chile), ${afuera('https://www.argentina.gob.ar/servicio/autorizacion-de-viaje-para-menores-de-edad', 'autorización de viaje para menores')} y ${afuera('https://www.sag.gob.cl/ambitos-de-accion/declaracion-jurada-sag-de-ingreso-chile', 'Declaración Jurada SAG')}. Los requisitos cambian: antes de viajar, confírmelos con el consulado de su país.</p>` },
    { id: 'reservar', titulo: 'El permiso y con cuánta anticipación reservar', html: `<p>Cada viaje al exterior lleva un permiso propio de la CNRT, que tramitamos nosotros. Se pide al menos 72 horas antes de la salida e incluye la lista de pasajeros. Por eso, al confirmar le pedimos el nombre completo y el número de documento de cada persona, y conviene reservar con al menos una semana de anticipación.${si ? '' : ' La unidad viaja con su seguro con extensión a Chile.'}</p>${si ? '' : '\n<p>Para cotizar, envíenos la fecha, cuántos viajan, dónde los buscamos, si es solo ida o ida y vuelta, y las paradas que quiere hacer. Con esos datos, la cotización se envía por escrito.</p>'}` },
    { id: 'camino', titulo: 'El camino, tramo por tramo', html: `<p>Son unos 590 km, todos asfaltados. El manejo sin paradas ronda las 8 horas. En la práctica es un viaje de día completo: hay que sumar las paradas, el control de frontera y el ritmo que pide la altura.</p>
${tramos([['Salta – Purmamarca', '188 km', 'Por la ruta 9 y Jujuy.'], ['Purmamarca – Paso de Jama', '250 km', 'La ruta 52 sube por la Cuesta de Lipán, que pasa los 4.100 m (4.170 m en el punto más alto), y cruza Salinas Grandes, a unos 3.450 m, y Susques, a 3.896 m. Desde ahí, altiplano abierto hasta Jama: es el punto más expuesto al viento y a la nieve.'], ['Jama – San Pedro de Atacama', '160 km', 'Por la ruta 27 CH. El camino desciende unos 1.700 m: San Pedro está a unos 2.500 m de altura.']])}
<p class="nota">Distancias y tiempos aproximados, en auto y sin paradas, consultados el 10/10/2026. Alturas: Visit Argentina (Lipán, Salinas Grandes, Susques), ${afuera('https://www.pasosfronterizos.gov.cl/complejos-fronterizos/antofagasta/paso-jama/', 'Unidad de Pasos Fronterizos de Chile')} (Jama) y Aduana de Chile (San Pedro de Atacama).</p>` },
    { titulo: 'La altura y la hora de Chile', html: `<h3>¿La altura afecta?</h3>
<p>El camino pasa los 4.000 m en la Cuesta de Lipán y en Jama, a 4.200 m. Muchas personas lo sienten. Subimos sin apuro, paramos, y conviene tomar agua y comer liviano. Si alguien tiene una condición de salud, consulte a su médico antes del viaje.</p>
<h3>¿Chile tiene la misma hora que la Argentina?</h3>
<p>Entre septiembre y abril, sí: Chile continental usa el horario de verano. El resto del año está una hora atrás. Lo tenemos en cuenta para el horario del cruce y de la búsqueda.</p>` },
    { id: 'paradas', titulo: 'Paradas, regreso y viajes combinados', html: `<p>Es un traslado privado: las paradas las elige el grupo. Las que más se piden son el cerro de los Siete Colores en Purmamarca, el mirador de la Cuesta de Lipán, Salinas Grandes y el pueblo de Susques. Si quiere sumar alguna, díganos cuál y la incluimos en el horario.</p>
<dl>
  <dt>Solo ida</dt><dd>Lo dejamos en su alojamiento de San Pedro de Atacama.</dd>
  <dt>Ida y vuelta</dt><dd>Lo buscamos en San Pedro en la fecha que acuerde y lo traemos de regreso a Salta, o al aeropuerto de Salta o de Jujuy.</dd>
  <dt>De San Pedro a Salta</dt><dd>¿Viaja en sentido contrario? Vea el <a href="/traslado-san-pedro-de-atacama-salta.html">traslado de San Pedro de Atacama a Salta</a>.</dd>
  <dt>Viaje combinado</dt><dd>San Pedro como parte de un recorrido más largo por Salta y Jujuy, o junto con Bolivia. Lo armamos a pedido: ${waDe('San Pedro de Atacama, viaje combinado')}.</dd>
</dl>` },
    comoIr('San Pedro de Atacama', [
      ['El camino', 'Unos 590 km por Purmamarca, las Salinas Grandes y el Paso de Jama, todo de asfalto: cerca de 8 h de manejo sin paradas. Con las paradas y la frontera, es un día completo.'],
      ['Ida y vuelta', 'Con un día libre en San Pedro. Si prefiere volver otro día, lo acordamos.'],
      ['Solo ida', 'De su hotel en Salta o el aeropuerto hasta su alojamiento en San Pedro, con las paradas que quiera el grupo.'],
      ['El vehículo', 'Camioneta 4x4 hasta 4 personas, o combi de 19+1 plazas, con chofer.'],
    ]),
    cuantoCuesta(si, { conModos: false, depende: 'la fecha, cuántos viajan, si es solo ida o ida y vuelta y el vehículo que hace falta' }),
    ...(si ? [cambios] : []),
    habilitaciones({ seguro: !si }),
  ],
  fecha: 'Actualizado el 10/10/2026. Los horarios de frontera y los requisitos de ingreso los publican los gobiernos de Argentina y Chile, y pueden cambiar.',
  otros: ['salinas_purma', 'quebrada', 'sac_viaducto'],
  sueltos: [
    ['/viajes-internacionales.html', 'Viajes internacionales'],
    ['/traslado-salta-uyuni.html', 'Salta a Uyuni, Bolivia'],
    ['/traslado-san-pedro-de-atacama-salta.html', 'De San Pedro de Atacama a Salta'],
    ...SUELTOS,
  ],
});
