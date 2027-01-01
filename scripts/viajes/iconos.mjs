/* Los dibujos de «¿Cómo quiere viajar?»: el mismo paisaje, con lo que cambia en cada forma. 48×48.
   Las clases toman el azul de la marca y el color del viaje (css/viaje.css). */

const fondo = (clase) => `<rect class="${clase}" width="48" height="48" rx="9"/>`;
const CERROS = '<path class="lejos" d="M0 33 9 24l6 5 12-14 9 10 4-3 8 8v8H0z"/>';
const SUELO = '<path class="cerca" d="M0 34c9-4 17-4 25-1 8 2.600 16 2 23-1v7a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9z"/>'.replace('600', '6');

export const ICONOS = {
  // el día: el sol, y el camino que va y vuelve
  vuelve: `${fondo('cielo')}<circle class="astro" cx="37" cy="12" r="5"/>${CERROS}${SUELO}<path class="camino" d="M33 41H17.500c-6 0-6-8.500 0-8.500H32"/><path class="camino" d="m28.500 28.500 4 4-4 4"/>`,
  // solo ida: el camino termina en el destino
  va: `${fondo('cielo')}${CERROS}${SUELO}<path class="camino" d="M9 45c6-1 5-6 12-6.500 8-.500 10-3 10.500-7"/><path class="astro borde" d="M31.500 30.500c-5-6-7-8.500-7-12a7 7 0 0 1 14 0c0 3.500-2 6-7 12z"/><circle class="ojo" cx="31.500" cy="18.500" r="2.600"/>`,
  // varios días: la noche en el camino
  gira: `${fondo('noche')}<path class="luna" d="M37 6.500a7 7 0 1 0 5 10.500 6 6 0 0 1-5-10.500z"/><path class="luna" d="m12 8 1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1zM23 5.500l.700 1.800 1.800.700-1.800.700-.700 1.800-.700-1.800-1.800-.700 1.800-.700z"/>${CERROS}${SUELO}<path class="camino" d="M10 45c0-5 7-4 13-5.500s5-4 15-4"/>`,
  // el Hornocal: las capas en zigzag
  sube: `${fondo('cielo')}<circle class="astro" cx="38" cy="10" r="4"/><path class="lejos" d="M0 25l8-9 8 9 8-11 8 11 8-8 8 8v14a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9z"/><path class="capa" d="M0 31l8-9 8 9 8-11 8 11 8-8 8 8"/><path class="capa capa--tono" d="M0 37.500l8-9 8 9 8-11 8 11 8-8 8 8"/><path class="capa" d="M0 44l8-9 8 9 8-11 8 11 8-8 8 8"/>`,
};
for (const k of Object.keys(ICONOS)) ICONOS[k] = ICONOS[k].replace(/(\.\d)00/g, '$1');
