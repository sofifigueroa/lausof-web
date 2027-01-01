/* Las fotos de cada viaje: cuáles van, qué lugar muestran y en qué paso se ven.

   Sólo fotos aprobadas del repo, cada una con su lugar verdadero (tabla y
   evidencia: paginas-principales-2026-12-28/15-viaje-mejor.md). Una foto sin
   lugar seguro lo dice así, o no va. Un viaje con pocas fotos muestra pocas.

   FOTOS_DE[página]
     orden   la galería, en este orden; la primera es la principal y las dos
             siguientes la acompañan en el escritorio
     pasos   título del paso → una foto, o dos. Si el título no existe, la página no se arma.

   Cada foto: src, medidas, alt, `lugar` y `detalle` (el pie en la galería) y
   `foco`/`zoom` (qué se ve cuando se recorta). `marco` la recorta también en la
   galería: deja afuera la insignia pegada a una foto vieja, o un poste. */

import { FOTOS } from './comunes.mjs';

const F = {
  conchas: { src: '/assets/turismo/garganta-del-diablo-cafayate-lausof.webp', ancho: 970, alto: 546, foco: '50% 42%', alt: 'Paredes de roca rojiza en la Quebrada de las Conchas, camino a Cafayate', lugar: 'Quebrada de las Conchas', detalle: 'Las paredes de roca, al costado de la Ruta 68.' },
  ruta68: { src: '/assets/turismo/ruta-68-cafayate-salta-lausof.webp', ancho: 1600, alto: 1067, foco: '50% 58%', alt: 'La Ruta 68 entre cerros rojos, camino a Cafayate', lugar: 'Ruta 68', detalle: 'En la Quebrada de las Conchas, camino a Cafayate.' },
  salta: { src: '/assets/turismo/catedral-de-salta-atardecer-lausof.webp', ancho: 1200, alto: 800, foco: '60% 40%', alt: 'La Catedral de Salta iluminada, al atardecer', lugar: 'Salta', detalle: 'La Catedral, en la plaza 9 de Julio.' },
  flechas: { src: '/assets/turismo/quebrada-de-las-flechas-angastaco-lausof.webp', ancho: 900, alto: 506, foco: '50% 45%', alt: 'La Ruta 40 en la Quebrada de las Flechas, en Angastaco', lugar: 'Quebrada de las Flechas', detalle: 'La Ruta 40 en Angastaco. En el viaje de varios días.' },
  combiFlechas: { src: '/assets/pasajeros-4-ruta-v3.webp', ancho: 834, alto: 718, foco: '16% 55%', alt: 'Combi de Lausof en el ripio de la Ruta 40, entre las rocas de la Quebrada de las Flechas', lugar: 'Ruta 40', detalle: 'Una combi nuestra en la Quebrada de las Flechas. En el viaje de varios días.' },
  iglesia: { src: '/assets/fotos/turismo-destinos/iglesia-de-cachi-noche-lausof-v1.webp', ancho: 1280, alto: 720, foco: '8% 60%', alt: 'La iglesia de Cachi y las recovas de la plaza, de noche', lugar: 'Cachi', detalle: 'La iglesia y las recovas, de noche.' },
  cachi: { src: '/assets/fotos/turismo-destinos/valle-cultivos-pueblo-lausof-v1.webp', ancho: 1600, alto: 1200, foco: '50% 82%', alt: 'Cachi y sus cultivos junto al río, vistos desde lo alto', lugar: 'Cachi', detalle: 'El pueblo y los cultivos, desde lo alto.' },
  obispo: { src: '/assets/fotos/turismo-destinos/camino-de-cornisa-cerros-verdes-lausof-v1.webp', ancho: 1600, alto: 900, foco: '50% 75%', alt: 'El camino de la Cuesta del Obispo entre cerros verdes, con nubes bajas', lugar: 'Cuesta del Obispo', detalle: 'El camino, entre cerros verdes y nubes bajas.' },
  purmamarca: { src: '/assets/fotos/turismo-destinos/purmamarca-cerro-de-los-siete-colores-lausof-v2.webp', ancho: 1280, alto: 732, foco: '98% 30%', zoom: 1.5, marco: { ancho: 900, alto: 560, foco: '98% 30%', zoom: 1.4 }, alt: 'El cerro de los Siete Colores, en Purmamarca', lugar: 'Purmamarca', detalle: 'El cerro de los Siete Colores.' },
  quebrada: { src: '/assets/galeria/turismo-humahuaca-purmamarca-lausof.webp', ancho: 1200, alto: 675, foco: '92% 50%', marco: { ancho: 984, alto: 553, foco: '100% 80%', zoom: 1.22 }, alt: 'Combi de Lausof al costado de la ruta, en la Quebrada de Humahuaca', lugar: 'Quebrada de Humahuaca', detalle: 'Una parada al costado de la ruta.' },
  hornocal: { src: '/assets/charter/charter-1-hornocal-v3.webp', ancho: 1280, alto: 960, foco: '52% 0%', zoom: 1.5, marco: { ancho: 1280, alto: 640, foco: '50% 0%' }, alt: 'Combi de Lausof frente a la Serranía del Hornocal, en Jujuy', lugar: 'Mirador del Hornocal', detalle: 'Una combi nuestra frente a la serranía. En el viaje con el Hornocal.' },
  salar: { src: '/assets/fotos/pasajeros-combis/combi-sprinter-salinas-grandes-lausof-v2.webp', ancho: 1280, alto: 960, foco: '50% 56%', alt: 'Combi de Lausof al costado de la ruta, frente a las Salinas Grandes', lugar: 'Salinas Grandes', detalle: 'Una combi nuestra junto a la ruta, frente al salar.' },
  reflejo: { src: '/assets/fotos/pasajeros-combis/minibus-salinas-grandes-reflejo-lausof-v2.webp', ancho: 622, alto: 1280, foco: '50% 48%', alt: 'Minibús de Lausof sobre el salar cubierto de agua, que lo refleja', lugar: 'Salinas Grandes', detalle: 'El salar con agua, que refleja el cielo.' },
  salinas: { src: '/assets/turismo/salinas-grandes-turismo-lausof.webp', ancho: 751, alto: 500, foco: '50% 60%', alt: 'Un grupo y una camioneta sobre la sal, en las Salinas Grandes', lugar: 'Salinas Grandes', detalle: 'Un grupo sobre la sal.' },
  salinas4x4: { src: '/assets/4x4-1-salinas-v3.webp', ancho: 780, alto: 672, foco: '50% 72%', alt: 'Camionetas 4x4 estacionadas sobre la sal, en las Salinas Grandes', lugar: 'Salinas Grandes', detalle: 'Camionetas 4x4 sobre la sal.' },
  polvorilla: { src: '/assets/galeria/lausof-combi-trenalasnubes-apaisada.webp', ancho: 768, alto: 540, foco: '50% 74%', alt: 'Combi de Lausof al pie del viaducto La Polvorilla, en la Puna salteña', lugar: 'Viaducto La Polvorilla', detalle: 'Una combi al pie de las torres.' },
  viaducto: { src: '/assets/pasajeros-2-viaducto.webp', ancho: 834, alto: 718, foco: '50% 45%', alt: 'Combi de Lausof junto a un viaducto del ferrocarril, entre cerros con niebla', lugar: 'Un viaducto del ferrocarril', detalle: 'Una combi nuestra, entre cerros con niebla.' },
  vicunas: { src: '/assets/fotos/turismo-destinos/vicunas-camino-de-ripio-puna-lausof-v1.webp', ancho: 1600, alto: 1200, foco: '50% 60%', alt: 'Vicuñas caminando por un camino de ripio, en la Puna', lugar: 'La Puna', detalle: 'Vicuñas en un camino de ripio.' },
  tren: { src: '/assets/fotos/turismo-destinos/tren-de-carga-puna-lausof-v1.webp', ancho: 1280, alto: 960, foco: '50% 60%', alt: 'Un tren entre cerros de la Puna, con cumbres nevadas', lugar: 'La Puna', detalle: 'Un tren, entre cerros nevados.' },
  ladera: { src: '/assets/fotos/turismo-destinos/vicunas-ladera-puna-lausof-v1.webp', ancho: 725, alto: 1599, foco: '50% 60%', alt: 'Vicuñas en una ladera de la Puna', lugar: 'La Puna', detalle: 'Vicuñas en una ladera.' },
  combi: { ...FOTOS.combi, clase: undefined, foco: '50% 56%', alt: 'Combi de Lausof junto a la ruta, en las Salinas Grandes', lugar: 'La combi', detalle: 'De 19+1 plazas. Foto en las Salinas Grandes.' },
  camioneta: { ...FOTOS.camioneta, clase: undefined, foco: '57% 78%', alt: 'Camioneta 4x4 de Lausof en un camino de ripio de altura', lugar: 'La camioneta 4x4', detalle: 'En un camino de ripio de altura.' },
};

const PAGINAS = {
  'traslado-salta-cafayate.html': {
    orden: ['conchas', 'ruta68', 'flechas', 'combiFlechas', 'cachi', 'iglesia', 'obispo', 'salta', 'combi', 'camioneta'],
    pasos: { Salta: 'salta', 'Quebrada de las Conchas': ['ruta68', 'conchas'], 'De Salta a Cafayate': ['ruta68', 'conchas'], 'La Ruta 40': ['flechas', 'combiFlechas'], Cachi: ['cachi', 'iglesia'], 'Regreso por la Cuesta del Obispo': 'obispo' },
  },
  'traslado-salta-cachi.html': {
    orden: ['iglesia', 'obispo', 'cachi', 'flechas', 'combiFlechas', 'conchas', 'ruta68', 'salta', 'camioneta', 'combi'],
    pasos: { Salta: 'salta', 'Cuesta del Obispo': 'obispo', Cachi: ['cachi', 'iglesia'], 'De Salta a Cafayate': ['conchas', 'ruta68'], 'La Ruta 40': ['flechas', 'combiFlechas'], 'Regreso por la Cuesta del Obispo': 'obispo' },
  },
  'traslado-salta-purmamarca-tilcara-humahuaca.html': {
    orden: ['purmamarca', 'hornocal', 'quebrada', 'salta', 'camioneta', 'combi'],
    pasos: { Salta: 'salta', Purmamarca: 'purmamarca', 'Mirador del Hornocal': 'hornocal' },
  },
  'salinas-grandes-desde-salta.html': {
    orden: ['salar', 'salinas', 'purmamarca', 'reflejo', 'salinas4x4', 'salta', 'camioneta'],
    pasos: { Salta: 'salta', Purmamarca: 'purmamarca', 'Salinas Grandes': ['salinas', 'reflejo'] },
  },
  'traslado-salta-san-antonio-de-los-cobres.html': {
    orden: ['polvorilla', 'viaducto', 'tren', 'vicunas', 'ladera', 'salta', 'camioneta', 'combi'],
    pasos: { Salta: 'salta', 'Viaducto La Polvorilla': 'polvorilla' },
  },
  'traslado-salta-san-pedro-de-atacama.html': {
    orden: ['salar', 'salinas', 'purmamarca', 'reflejo', 'salta', 'camioneta'],
    pasos: { Salta: 'salta', Purmamarca: 'purmamarca', 'Salinas Grandes': ['salinas', 'reflejo'] },
  },
};

export const FOTOS_DE = Object.freeze(Object.fromEntries(Object.entries(PAGINAS).map(([pagina, { orden, pasos }]) => {
  for (const clave of [...orden, ...Object.values(pasos).flat()]) if (!F[clave] || !orden.includes(clave)) throw new Error(`${pagina}: la foto «${clave}» no está en la galería`);
  return [pagina, { galeria: orden.map((clave) => ({ clave, ...F[clave] })), pasos }];
})));
