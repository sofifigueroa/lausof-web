// Las fotos con la patente rehecha el 31/12/2026 cambiaron de nombre
// (scripts/fotos-renombradas.mjs). Una rama que se une después puede traer de
// vuelta un nombre viejo: la página quedaría sin foto o con el borrón grande.
'use strict';

const test = require('node:test');
const assert = require('node:assert');

const guion = import('../scripts/fotos-renombradas.mjs');

test('ninguna página nombra una foto con el nombre viejo ni queda su archivo (correr node scripts/fotos-renombradas.mjs)', async () => {
  const { escribir, borrar } = (await guion).pendiente();
  assert.deepStrictEqual([...escribir.keys()], [], 'desactualizados');
  assert.deepStrictEqual(borrar, [], 'archivos viejos en assets/');
});

test('conNombresNuevos cambia la foto, sus anchos y su recorte, y no toca otro nombre parecido', async () => {
  const { conNombresNuevos, RENOMBRADAS } = await guion;
  const [vieja, nueva] = RENOMBRADAS.find(([v]) => v.startsWith('og-flota'));
  for (const fin of ['.jpg', '-400w.avif 400w', '-movil-560w.webp', '`']) {
    assert.strictEqual(conNombresNuevos(`/assets/${vieja}${fin}`), `/assets/${nueva}${fin}`);
  }
  for (const otra of [`x${vieja}.jpg`, `x-${vieja}.jpg`, `${vieja}0.jpg`]) assert.strictEqual(conNombresNuevos(otra), otra);
  for (const [, n] of RENOMBRADAS) assert.strictEqual(conNombresNuevos(`/assets/${n}.webp`), `/assets/${n}.webp`, 'no es idempotente');
});

test('una foto recortada lleva su ancho y su alto nuevos en la página y en los datos, y la foto de al lado queda igual', async () => {
  const { conNombresNuevos, RENOMBRADAS, MEDIDAS } = await guion;
  const { medidasWebp } = await import('../scripts/imagenes.mjs');
  const otra = '<img src="/assets/otra.webp" width="1280" height="960">';
  for (const [nueva, [ancho, alto]] of Object.entries(MEDIDAS)) {
    const [vieja] = RENOMBRADAS.find(([, n]) => n === nueva);
    const img = (n, w, h) => `<img src="/assets/${n}.webp" srcset="/assets/${n}-400w.webp 400w" alt="x" width="${w}" height="${h}">${otra}`;
    const dato = (n, w, h) => `{ src: '/assets/${n}.webp', ancho: ${w}, alto: ${h} }`;
    assert.strictEqual(conNombresNuevos(img(vieja, 1, 2)), img(nueva, ancho, alto));
    assert.strictEqual(conNombresNuevos(dato(vieja, 1, 2)), dato(nueva, ancho, alto));
    assert.deepStrictEqual(medidasWebp(`${__dirname}/../assets/${nueva}.webp`), { ancho, alto });
  }
});
