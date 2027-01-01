/* Qué dibuja el mapa de cada viaje (scripts/viajes-mapa.mjs explica cada campo). Los lugares están en su
   longitud y latitud, de OpenStreetMap. Las alturas son las que ya dice cada página. */

const L = {
  salta: [-65.411, -24.789], carril: [-65.49, -25.076], moldes: [-65.479, -25.284], vina: [-65.569, -25.468], alemania: [-65.613, -25.624],
  garganta: [-65.7, -25.849], castillos: [-65.808, -26.004], medanos: [-65.905, -26.066], cafayate: [-65.976, -26.073],
  escoipe: [-65.66, -25.172], molino: [-65.866, -25.193], tintin: [-65.995, -25.145], cachi: [-66.162, -25.12],
  sancarlos: [-65.938, -25.895], angastaco: [-66.165, -25.684], molinos: [-66.305, -25.443], seclantas: [-66.247, -25.331],
  jujuy: [-65.3, -24.186], purmamarca: [-65.498, -23.746], tilcara: [-65.394, -23.577], huacalera: [-65.35, -23.436], humahuaca: [-65.349, -23.205], hornocal: [-65.189, -23.201],
  lipan: [-65.63, -23.688], salinas: [-65.9, -23.597], susques: [-66.367, -23.4], jama: [-67.023, -23.237], atacama: [-68.2, -22.911],
  quijano: [-65.64, -24.91], toro: [-65.79, -24.72], tastil: [-65.95, -24.455], abrablanca: [-66.126, -24.315], cobres: [-66.319, -24.214], polvorilla: [-66.405, -24.213],
};

const QUEBRADA = {
  alto: 470, rutas: ['norte', 'quebrada'], fondo: ['lipan', 'hornocal', 'jama'], tropico: true, margen: [44, 62, 40, 46],
  pines: [[L.salta, 'd', 'Salta'], [L.purmamarca, 'i', 'Purmamarca', '2.324 m'], [L.tilcara, 'd', 'Tilcara', '2.465 m'], [L.humahuaca, 'i', 'Humahuaca', '3.012 m']],
  notas: [[L.jujuy, 'd', 'San Salvador', 'de Jujuy'], [L.huacalera, ['i', -2, 11], 'Huacalera']],
  rotulos: [[[-64.97, -23.418], 'Trópico de Capricornio', 'zona']],
};

export const MAPAS = {
  cafayate: {
    alto: 470, rutas: ['ruta68'], fondo: ['cachi', 'ruta40', 'norte', 'cobres'], areas: ['dique'], margen: [40, 46, 52, 46],
    alt: 'Mapa del recorrido de Salta a Cafayate por la Ruta 68: Salta, el Valle de Lerma, la Quebrada de las Conchas y Cafayate',
    pines: [[L.salta, 'd', 'Salta'], [L.moldes, 'i', 'Valle de Lerma', 'Ruta 68'], [[-65.667, -25.765], 'i', 'Quebrada de', 'las Conchas'], [L.cafayate, 'i', 'Cafayate']],
    notas: [[L.alemania, 'd', 'Alemanía'], [L.garganta, ['d', 3, 9], 'Garganta del Diablo', 'y el Anfiteatro'], [L.castillos, ['d', 1, 5], 'Los Castillos'], [L.medanos, ['d', 1, 11], 'Los médanos']],
    rotulos: [[[-65.215, -25.3], ['Dique', 'Cabra Corral'], 'agua']],
  },
  cachi: {
    alto: 320, rutas: ['cachi'], fondo: ['ruta68', 'ruta40', 'norte', 'cobres'], areas: ['dique'], margen: [40, 34, 66, 74],
    alt: 'Mapa del recorrido de Salta a Cachi: El Carril, la Quebrada de Escoipe, la Cuesta del Obispo y la Recta del Tin Tin',
    pines: [[L.salta, 'i', 'Salta'], [L.escoipe, ['b', 16, 1], 'Quebrada', 'de Escoipe'], [[-65.838, -25.178], ['b', -12, 3], 'Cuesta', 'del Obispo'], [L.tintin, ['d', -3, -24], 'Recta', 'del Tin Tin'], [L.cachi, 'i', 'Cachi']],
    notas: [[L.carril, ['i', 2, -12], 'El Carril']],
  },
  valles: {
    alto: 470, rutas: ['ruta68', '-ruta40', '-cachi'], fondo: ['norte', 'cobres'], areas: ['dique'], margen: [40, 40, 52, 62],
    alt: 'Mapa de la vuelta a los Valles Calchaquíes: de Salta a Cafayate por la Ruta 68, a Cachi por la Ruta 40 y a Salta por la Cuesta del Obispo',
    pines: [[L.salta, 'i', 'Salta'], [L.cafayate, 'i', 'Cafayate'], [[-66.12, -25.735], 'd', 'Quebrada de', 'las Flechas'], [L.cachi, 'i', 'Cachi'], [L.molino, ['b', 8, 2], 'Cuesta', 'del Obispo']],
    notas: [[L.sancarlos, 'd', 'San Carlos'], [L.angastaco, 'i', 'Angastaco'], [L.molinos, 'd', 'Molinos'], [L.seclantas, 'i', 'Seclantás'], [[-65.667, -25.765], ['d', 0, 0], 'Quebrada de', 'las Conchas']],
  },
  quebrada: { ...QUEBRADA, alt: 'Mapa del recorrido de Salta a la Quebrada de Humahuaca: San Salvador de Jujuy, Purmamarca, Tilcara y Humahuaca' },
  hornocal: {
    ...QUEBRADA, rutas: ['norte', 'quebrada', 'hornocal'], fondo: ['lipan', 'jama'],
    alt: 'Mapa del recorrido de Salta a la Quebrada de Humahuaca y el mirador del Hornocal',
    pines: [...QUEBRADA.pines, [L.hornocal, 'd', 'Hornocal', '4.350 m']],
  },
  salinas: {
    alto: 470, rutas: ['norte', 'lipan'], fondo: ['jama', 'quebrada', 'cobres'], areas: ['salar'], margen: [66, 46, 46, 46],
    alt: 'Mapa del recorrido de Salta a las Salinas Grandes: por San Salvador de Jujuy, Purmamarca y la Cuesta de Lipán',
    pines: [[L.salta, 'i', 'Salta'], [L.purmamarca, ['d', 0, 0], 'Purmamarca', '2.324 m'], [L.lipan, ['b', -45, 4], 'Cuesta de Lipán', '4.170 m'], [L.salinas, ['a', 22, -4], 'Salinas Grandes', '3.450 m']],
    notas: [[L.jujuy, 'i', 'San Salvador', 'de Jujuy']],
  },
  cobres: {
    alto: 340, rutas: ['cobres', 'polvorilla'], fondo: ['norte', 'cachi'], margen: [60, 40, 48, 46],
    alt: 'Mapa del recorrido de Salta al viaducto La Polvorilla: la Quebrada del Toro, Santa Rosa de Tastil, el Abra Blanca y San Antonio de los Cobres',
    pines: [[L.salta, 'a', 'Salta'], [L.toro, 'i', 'Quebrada', 'del Toro'], [L.tastil, 'd', 'Santa Rosa', 'de Tastil'], [L.abrablanca, ['d', 0, -8], 'Abra Blanca', '4.080 m'], [L.cobres, ['a', 26, 0], 'San Antonio', 'de los Cobres'], [L.polvorilla, ['b', 6, 6], 'Viaducto', 'La Polvorilla']],
    notas: [[L.quijano, ['b', 0, 0], 'Campo Quijano']],
  },
  jama: {
    alto: 330, rutas: ['norte', 'lipan', 'jama'], fondo: ['quebrada', 'cobres', 'polvorilla'], areas: ['salar'], limite: true, margen: [62, 34, 44, 40],
    alt: 'Mapa del recorrido de Salta a San Pedro de Atacama: Purmamarca, Salinas Grandes, Susques, el Paso de Jama y la bajada a San Pedro',
    pines: [[L.salta, 'i', 'Salta'], [L.purmamarca, ['a', 15, -9], 'Purmamarca'], [L.salinas, ['b', -12, 2], 'Salinas', 'Grandes'], [L.jama, ['a', 34, -3], 'Paso de Jama', '4.200 m'], [L.atacama, ['a', 16, 0], 'San Pedro', 'de Atacama']],
    notas: [[L.susques, 'a', 'Susques']],
    rotulos: [[[-67.72, -23.9], 'CHILE', 'pais'], [[-66.72, -24.3], 'ARGENTINA', 'pais']],
  },
};
