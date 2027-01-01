/* =============================================================================
   LO QUE COMPARTEN LAS PÁGINAS DE UN VIAJE — textos y piezas de los datos
   -----------------------------------------------------------------------------
   Lo usan los archivos de scripts/viajes/ (un archivo por viaje) y
   scripts/viajes.mjs, que arma la página. `si` es true sólo en la copia con
   precios: el HTML del repo siempre sale con `si` en false.
   ============================================================================= */

import { FICHA, TEL_HREF } from '../empresa.mjs';
import { renglonResenas } from '../bloques.mjs';
import { mensajeDe } from '../lista.mjs';

export const CNRT = FICHA.identifier.value;
export const NUMERO = TEL_HREF.replace(/\D/g, '');
export const ESTADO_DE_RUTAS = 'https://www.argentina.gob.ar/obras-publicas/vialidad-nacional/estado-de-las-rutas';
export const ACTUALIZADO = 'Actualizado el 10 de octubre de 2026.';

export const hrefWa = (viaje) => `https://wa.me/${NUMERO}?text=${encodeURIComponent(mensajeDe(viaje))}`;

/** Un enlace a WhatsApp dentro de un texto, siempre para el mismo viaje. js/viaje.js le suma personas y fecha. */
export const waDe = (viaje, texto = 'consultar por WhatsApp') =>
  `<a href="${hrefWa(viaje)}" target="_blank" rel="noopener" data-wa-viaje data-fijo>${texto}</a>`;

export const recorrido = (destino, paradas = []) => {
  const q = (s) => encodeURIComponent(s).replace(/%20/g, '+');
  return `https://www.google.com/maps/dir/?api=1&amp;origin=${q('Salta, Argentina')}&amp;destination=${q(destino)}${paradas.length ? `&amp;waypoints=${paradas.map(q).join('%7C')}` : ''}&amp;travelmode=driving`;
};

export const afuera = (href, texto) => `<a href="${href}" target="_blank" rel="noopener">${texto}</a>`;

/** Una lista de tramos: [nombre, distancia, detalle]. */
export const tramos = (filas) => `<dl class="tramos">${filas.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd>${c ? `<dd>${c}</dd>` : ''}</div>`).join('')}</dl>`;

/* ---- fotos que se repiten ------------------------------------------------- */

/** Las fotos de los vehículos. Las del viaje están en fotos.mjs. */
export const FOTOS = {
  camioneta: { src: '/assets/fotos/4x4/camioneta-4x4-amarok-ripio-de-altura-lausof-v1.webp', ancho: 1600, alto: 1200, clase: 'v-4x4', alt: 'Camioneta 4x4 de Lausof en un camino de ripio de altura' },
  combi: { src: '/assets/fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v2.webp', ancho: 1280, alto: 960, clase: 'v-combi', alt: 'Combi de Lausof junto a la ruta, en las Salinas Grandes' },
};

/* ---- la vuelta a los Valles: la usan Cafayate y Cachi --------------------- */

export const VALLES = {
  opcion: {
    id: 'valles', ancla: 'varios-dias', nombre: 'Varios días', que: 'Cafayate, la Ruta 40 y Cachi', icono: 'gira',
    segunda: { leyenda: 'Cuántos días', items: [
      { id: 'noche', nombre: 'Con una noche', que: 'En Cafayate o Cachi', viaje: 'Vuelta a los Valles Calchaquíes', clave: 'valles_2d' },
      { id: 'tres', nombre: 'En tres días', que: 'Con dos noches', viaje: 'Vuelta a los Valles Calchaquíes en tres días', clave: 'valles_3d' },
    ] },
  },
  datos: { ver: 'valles', items: [['500 km', 'la vuelta completa'], ['1 o 2 noches', 'en los Valles'], ['Ripio', 'en la Ruta 40']] },
  incluye: { ver: 'valles', items: ['El vehículo y el chofer, con el grupo todo el viaje', 'Salida de su hotel, la terminal o el aeropuerto', 'Paradas en la Cuesta del Obispo y el Parque Nacional Los Cardones', 'Regreso a Salta'] },
  paseo: {
    ver: 'valles', titulo: 'La vuelta a los Valles, paso a paso', mapa: 'valles',
    nota: 'El viaje puede empezar por Cafayate o por Cachi.',
    pasos: [
      ['De Salta a Cafayate', '<p>Por la Ruta 68 y la Quebrada de las Conchas. Unos 190 km de asfalto.</p>'],
      ['Cafayate', '<p>Las bodegas y el pueblo, sin apuro.</p>'],
      ['La Ruta 40', '<p>San Carlos, la Quebrada de las Flechas en Angastaco, Molinos y Seclantás. Unos 160 km, casi todos de ripio.</p>'],
      ['Cachi', '<p>El pueblo y su iglesia, a unos 157 km de Salta.</p>'],
      ['Regreso por la Cuesta del Obispo', '<p>La Recta del Tin Tin, entre los cardones del Parque Nacional, y la Piedra del Molino, a unos 3.348 m.</p>'],
    ],
  },
  enUnDia: `<h3>¿Se puede dar la vuelta en un solo día?</h3>
<p>Se puede, en un día muy largo: son unos 500 km, con mucho ripio en el medio, y se ve poco. Lo recomendamos en dos días o más. Si quiere hacerlo en uno, la oficina le confirma la fecha: ${waDe('Vuelta a los Valles Calchaquíes en un día')}.</p>`,
};

/* ---- plegados que se repiten ---------------------------------------------- */

export const cuantoCuesta = (si, { depende, conModos, extra = '' }) => ({
  titulo: '¿Cuánto cuesta?',
  html: si
    ? `<p>Al elegir el viaje y las personas aparece el precio, en pesos argentinos: ${conModos ? 'por persona en Compartido y por vehículo en los demás' : 'es por vehículo, con chofer'}. <a href="#formas">Elegir el viaje</a></p>${extra}`
    : `<p>Cada viaje se cotiza según ${depende}. Con esos datos, la cotización se envía por escrito. La disponibilidad depende de la fecha: conviene consultar con tiempo.</p>${extra}`,
});

export const cambios = { titulo: 'Cambios y cancelación', html: '<p>Las condiciones están en la página de reserva y se leen antes de confirmar.</p>' };

/** Las habilitaciones, plegadas. `extra`: los renglones propios de un viaje. */
export const habilitaciones = ({ seguro = true, extra = [] } = {}) => ({
  titulo: seguro ? 'Habilitaciones, seguro y factura' : 'Habilitaciones y factura',
  html: `<p>Lausof SRL es una empresa familiar de transporte de Salta. Llevamos pasajeros desde 2010.</p>
<dl>
  <dt>Habilitación CNRT N.º ${CNRT}</dt><dd>De la Comisión Nacional de Regulación del Transporte, para viajes entre provincias.</dd>
  <dt>Habilitación AMT</dt><dd>De la Autoridad Metropolitana de Transporte, para viajes dentro de Salta.</dd>
  <dt>Agencia de turismo habilitada</dt>
  ${seguro ? '<dt>Seguro de pasajeros vigente</dt>\n  ' : ''}<dt>Choferes profesionales</dt><dd>Con licencia habilitante, examen psicofísico y cobertura laboral (ART) al día.</dd>
  <dt>Factura A o B</dt><dd>Para empresas, agencias y particulares. CUIT ${FICHA.taxID}.</dd>${extra.map(([a, b]) => `\n  <dt>${a}</dt><dd>${b}</dd>`).join('')}
</dl>
<p><a href="/#nosotros">Conozca la empresa</a></p>`,
});

export const INGLES = ['Atención en inglés', 'Por correo y por WhatsApp, para pasajeros de otros países.'];

/** Los puntos de confianza que quedan a la vista; abajo va el puntaje de Google, con el renglón de todo el sitio. */
export const CONFIANZA = [
  ['Empresa familiar de Salta', 'Llevamos pasajeros desde 2010, todo el año.'],
  ['Agencia de turismo habilitada', `Con habilitación nacional de transporte, CNRT N.º ${CNRT}.`],
  ['Choferes profesionales', 'Con licencia habilitante, examen psicofísico y ART al día.'],
  ['Mantenimiento en taller propio', 'Con nuestro equipo mecánico. Cada vehículo se revisa antes de la salida.'],
];
export const RESENAS = renglonResenas('es');

/** Los enlaces de abajo que llevan todas, más los propios de cada viaje. */
export const SUELTOS = [
  ['/feriados-fines-de-semana-largos.html', 'Feriados y fines de semana largos'],
  ['/traslado-aeropuerto-salta.html', 'Traslado desde el aeropuerto'],
  ['/alquiler-combi-con-chofer-salta.html', 'Combi con chofer por día'],
];

/* ---- lo que comparten los viajes por Jujuy --------------------------------- */

/* El guía puede ser el chofer, o un guía que viaja con él: ningún texto promete una sola forma. */
export const INCLUYE_COMPARTIDO = '<b>Guía</b>: el mismo chofer, o un guía que viaja con el grupo';
export const QUIEN_GUIA = 'Según el viaje, el guía es el mismo chofer o una persona que va con él.';
export const GUIA_APARTE = { modo: 'privado', texto: 'Guía de turismo, si quiere sumarlo: lo coordinamos' };

/** Los datos que hacen falta para cotizar. En la copia el viaje se reserva en línea y esto queda para lo que se consulta. */
export const queDatos = (si, items) => ({
  id: 'reservar', titulo: si ? 'Si prefiere consultarnos: qué datos necesitamos' : 'Qué datos necesitamos para cotizar',
  html: `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>${si ? '' : '\n<p>El precio depende de la ruta, las fechas y la cantidad de personas. Con esos datos, la cotización se envía por escrito.</p>'}`,
});

export const EQUIPAJE_COMBI = 'El espacio para equipaje en una combi es limitado: las normas de la CNRT no permiten valijas grandes ni bultos que obstruyan el pasillo. Indíquenos cuántas valijas lleva el grupo y planificamos el vehículo.';
export const AIRE = 'Todos los vehículos tienen aire acondicionado y se revisan antes de cada salida.';

/** «Cómo ir de Salta a…»: el camino y nuestras formas de viajar. Nunca otro medio ni otro operador. */
export const comoIr = (destino, filas) => ({
  id: 'como-llegar', titulo: `Cómo ir de Salta a ${destino}`,
  html: `<dl>
${filas.map(([que, texto]) => `  <dt>${que}</dt><dd>${texto}</dd>`).join('\n')}
</dl>
<p><a href="#formas">Elegir cómo viajar</a></p>
<p class="nota">Distancias y tiempos aproximados, en auto y sin paradas, consultados el 10/10/2026.</p>`,
});
export const CONSULTE_AL_MEDICO = 'Las personas con enfermedades cardíacas o respiratorias, y las embarazadas, deberían consultar a su médico antes del viaje.';
export const SINTOMAS = 'Los síntomas habituales son dolor de cabeza, cansancio, falta de apetito y náuseas. Si empeoran, lo indicado es bajar';
