# Lausof SRL — Sitio web

Rediseño del sitio de [Lausof SRL](https://www.lausof.com), empresa de transporte y logística de Salta, Argentina (pasajeros, cargas generales y refrigeradas, 4x4 y taller).

## Objetivo del rediseño

- **Conversión por WhatsApp**: cada servicio tiene su botón con mensaje pre-armado, para que las consultas lleguen clasificadas.
- **Confianza**: habilitaciones, seguros, flota a la vista y testimonios reales.
- **Identidad**: paleta derivada del logo (azul marino, azules, dorado insignia).

## Estructura

```
lausof-web/
├── index.html              # página principal (one-page)
├── flota-en-venta.html     # unidades a la venta (enlace discreto en el pie)
├── robots.txt
├── sitemap.xml
├── css/
│   ├── styles.css          # estilos (tokens de color/tipografía arriba del archivo)
│   └── flota.css           # sólo lo que agrega la página de flota en venta
└── assets/
    ├── unidades/                 # fotos de portada de cada publicación
    ├── *.webp                    # fotos del sitio (calidad 80; el JPEG original queda al lado)
    ├── *-400w.webp, *.avif, …    # variantes generadas por scripts/imagenes.mjs (no se editan a mano)
    ├── *.jpg                     # originales, fuente de futuros recortes; el HTML no los usa
    ├── og-combi-dique-v2.jpg / og-flota-v3.jpg  # 1200×630 para las previews de WhatsApp/Facebook (og:image va SIEMPRE en JPEG: los scrapers no toman bien WebP)
    ├── favicon-96.png            # favicon liviano
    ├── apple-touch-icon.png      # 180×180 sobre fondo blanco
    ├── logo-horizontal.png       # original
    ├── logo-horizontal-web.webp  # optimizado (760px, navbar)
    ├── logo-insignia.png         # original
    └── logo-insignia-web.webp    # optimizado (340px, cierres de página)
```

## Convención para fotos nuevas

- **Nombre descriptivo en español, con guiones**: `servicio-lugar-lausof.webp`
  (p. ej. `auxilio-quebrada-de-las-flechas-lausof.webp`). El nombre del archivo
  es una señal para Google Imágenes; "IMG_4032.jpg" no dice nada.
- **Formato WebP calidad 80** (`cwebp -q 80 -m 6 -metadata none foto.jpg -o foto.webp`),
  guardando el JPEG original al lado. Las variantes AVIF y de menor ancho las
  genera `scripts/imagenes.mjs` (ver "Fotos responsive"). Excepción: las imágenes de `og:image`
  van en JPEG 1200×630, porque los scrapers de WhatsApp/Facebook manejan mal
  el WebP.
- **Alt descriptivo en cada `<img>`**, también en cada cuadro de una galería:
  es lo único que indexa Google Imágenes. Solo los logos decorativos de cierre
  y la foto de fondo del hero/encabezado llevan `alt=""` (las miniaturas de las
  galerías también, pero esas las arma `js/galeria.js` y no están en el HTML).
- **Patentes difuminadas** (Lautaro, 05/11/2026): toda foto que se pone en una
  página nueva o en un lugar nuevo va con las patentes ilegibles, las de Lausof
  y las de cualquier otro vehículo, en el `.jpg`, en el `.webp` y en todas sus
  variantes. Con la biblioteca de fotos lo hace la exportación. Las fotos de la
  fase 1 de fotos se difuminaron a mano (ver «Galería de fotos»). Desde el
  28/12/2026 vale para **toda** foto en uso: cada una se mira a tamaño completo
  y se anota en `en_uso` de `assets/fotos/biblioteca.json` (archivo, si se ve un
  vehículo, fecha y `sha256`). `tests/biblioteca.test.js` corta si una página
  usa una foto que no está anotada o que cambió después de revisada.
- **El retoque ocupa sólo la patente**. Nunca un borrón sobre el frente del vehículo: se saca de la foto original
  y la patente queda lisa, con su color, su marco y su ángulo, sin caracteres. Una
  patente que no se lee (barro, lejos) no se toca. Los originales y las medidas de
  cada retoque quedan **fuera del repo, que es público**. Ese día se rehicieron 58
  fotos con nombre nuevo: la lista es `RENOMBRADAS` en `scripts/fotos-renombradas.mjs`.
  Después de unir una rama que todavía nombre una foto vieja, correr
  `node scripts/fotos-renombradas.mjs`: cambia las referencias en los tres idiomas,
  borra lo viejo y arma recortes, variantes y sitemap (`tests/fotos-renombradas.test.js`).
- **Personas: primero recortar.** Si una persona desconocida se reconoce, se la saca
  del cuadro recortando; si no se puede, un desenfoque chico y suave sobre la cara,
  nunca un rectángulo sobre el cuerpo. Una foto recortada lleva nombre nuevo y su
  medida en `MEDIDAS` del mismo script, que corrige `width`/`height` en las páginas
  (Purmamarca, 31/12/2026: 1280×960 → 1280×732).

## Fotos responsive (AVIF + WebP en varios anchos)

Cada foto se escribe en el HTML como un `<img>` común **con `sizes`**, y
después se corre

```bash
node scripts/imagenes.mjs              # genera variantes y reescribe las páginas
node scripts/imagenes.mjs --comprobar  # no escribe nada; sale con 1 si falta algo
```

El script (necesita ImageMagick 7 con AVIF: `brew install imagemagick`) genera
al lado de cada `foto.webp` las variantes `foto-400w.webp`, `-560w`, `-640w`, `-960w`…
(sólo anchos menores al original) y `foto.avif`, `foto-400w.avif`…, todas a
partir del mismo `.webp` publicado (mismo recorte, mismos colores), y envuelve
el `<img>` en `<picture>` con la fuente AVIF y el `srcset`. El `.webp`
original queda como `src` (fallback). Es idempotente; `tests/imagenes.test.js`
falla si una página quedó sin regenerar o si falta una variante.

Lo que el script no decide y va escrito a mano en el `<img>`:

- **`sizes`**: cuánto mide la foto en pantalla en cada ancho. Los valores
  actuales se midieron en Chrome a 360–1920 px de ancho (10/10/2026) y, si la
  foto va con `object-fit:cover`, con el ancho que realmente ocupa la foto
  recortada. Para una foto nueva, copiar el `sizes` de otra en la misma
  grilla.
- **`width`/`height`** del archivo real (evitan saltos de layout).
- **`loading="lazy" decoding="async"`** en toda foto, salvo el logo del menú
  y la foto del hero/encabezado.
- **La foto del hero/encabezado** (la LCP de cada página) es un `<img>` con
  `fetchpriority="high"` dentro de `.hero-photo`/`.page-head-photo`; el
  encuadre que antes daba `background-position` ahora es
  `.page-head-photo img{object-position:…}` en la hoja de cada página. No se
  precarga: ya está en el HTML, y una precarga no sabe qué formato ni ancho
  va a elegir el `<picture>` (bajaría la foto dos veces). En las portadas es
  desde el 05/11/2026 la misma foto en todos los anchos (el minibús en la
  quebrada, una unidad de pasajeros): en desktop va a la derecha del texto y
  en el teléfono queda de fondo, detrás del título.
- **Recorte de teléfono** (`data-movil-media`): el encabezado de `turismo.html`
  y `en/tours-and-transfers.html` lleva
  `data-movil="…/ruta-68-cafayate-salta-lausof-movil.webp" data-movil-media="(max-width: 480px)"`.
  En un teléfono la foto queda limitada por el alto del encabezado y se ve
  sólo su franja central; el recorte es esa franja (900×1067, centrada, alto
  completo), así que se ven los mismos píxeles a la misma escala con la mitad
  de bytes (AVIF 290 KB → 143 KB). Medido el 13/10/2026 en la PC: captura a
  412 px lado a lado sin diferencia visible (RMSE 0,4–0,6 %), y LCP de
  Lighthouse 12.6.1 mobile (simulado, 3 corridas por página, servidor local)
  3,5 s → 2,7–2,9 s en las dos páginas. Para repetir la medición: servir la
  carpeta con `python3 -m http.server` y correr Lighthouse contra
  `/turismo.html` y `/en/tours-and-transfers.html` con
  `--form-factor=mobile --throttling-method=simulate`. Un recorte nuevo
  tiene que conservar el alto del original (`tests/imagenes.test.js`).
- **Recortes de teléfono en todas las páginas internas** (ronda 7, 08/11/2026):
  el mismo recorte, ahora generado, en los 28 encabezados donde ahorra al
  menos 15 % (13 fotos). Pasos:
  1. `CHROME=<chrome-headless-shell> node scripts/recortes-medir.mjs` mide la
     caja del encabezado a 320–440 px con la letra del sitio y con Arial,
     con y sin lo que la vitrina pone en el encabezado (la línea de precio y
     «Ver precios y reservar»; sin ellos el encabezado es más bajo y pide un
     recorte más ancho: ronda 10, 4x4, combi y Tren a las Nubes), y
     reescribe `scripts/recortes-datos.mjs` (ancho de cada recorte = alto ×
     la caja más ancha × 1,03; `sizes` del recorte en tres tramos; las
     páginas que quedan afuera, con su motivo en `FUERA`: las que repiten la
     foto más abajo, porque ahí el recorte sumaría bytes).
  2. `node scripts/recortes.mjs` corta `foto-movil.webp` y escribe
     `data-movil`, `data-movil-media="(max-width: 440px)"` y
     `data-movil-sizes` en el `<img>` del encabezado.
  3. `node scripts/imagenes.mjs` arma las variantes; con `data-movil-sizes`
     el recorte usa la escalera `ANCHOS_RECORTE` (suma 800 px).
  Se vuelve a medir cuando cambia el alto de un encabezado: el control en
  navegador (`scripts/galeria-navegador.mjs`, en la PC) avisa con la página,
  el ancho y cuántos píxeles de recorte pide. Medido en la Mac con
  Lighthouse 12.8.2: `charter-recitales` 3302 → 2103 ms, `alquiler-4x4`
  2402 → 1803 ms (rondas de lausof.com, `v7/CAMBIOS.md`).

Dos cosas que hay que recordar al tocar el código:

- **Todo se pide con ruta desde la raíz** (`/css/styles.css?v=28`, `/assets/…`,
  `/js/…`, y la portada como `/`, nunca `index.html`), en español igual que en
  inglés. Netlify sirve cada página también como `/turismo/` o `/turismo.html/`,
  y desde ahí una ruta relativa (`css/…`) da 404 y la página sale sin diseño
  (auditoría 03/11/2026). `node scripts/rutas-raiz.mjs` corrige las páginas
  solo; `tests/rutas-raiz.test.js` corta si vuelve una ruta relativa. Cada
  página lleva además en `_redirects` su 301 desde la variante sin `.html`
  (`/turismo` → `/turismo.html`); una página nueva necesita su renglón (hay test).
- **El `?v=` de cada hoja y script es el hash del archivo** (desde el
  08/11/2026, `scripts/versiones.mjs`). Después de tocar un `.css` o un `.js`
  se corre `node scripts/versiones.mjs`; sin eso, quien ya entró sigue viendo
  la hoja vieja (`/css/*` y `/js/*` se cachean un año) y el test lo corta.
- **Ninguna imagen se mueve sola.** La rotación de fotos de las tarjetas
  (`rotarFotos`, 3,4 s por foto, sin pausa) se borró el 05/11/2026: ninguna
  tarjeta la usaba y habría fallado WCAG 2.2.2. `tests/galeria.test.js` corta
  cualquier animación o temporizador sobre fotos (ver «Galería de fotos»).

## Galería de fotos (fase 1 de fotos, 05/11/2026)

Diseño y decisiones: `web/imagenes-2026-11-05/` (3b-diseno-sitio.md §1–§3 y
su nota del 05/11 sobre autoplay o manual por lugar; textos en 4-textos.md §2).

- **Una galería que maneja el visitante**: `js/galeria.js` (diferido, sin
  librerías) + `css/galeria-componente.css`. En el HTML va una
  `<section class="galeria">` con 3 a 5 `<figure>` (foto + pie) dentro de
  `.galeria-pista`; el marcado exacto está arriba de `js/galeria.js` y lo
  vigila `tests/galeria.test.js`. Sin JavaScript es una tira que se desliza
  con el dedo; con JavaScript suma miniaturas, anterior/siguiente, contador,
  ←/→/Inicio/Fin y «Ampliar», que abre un `<dialog>` con la foto a su ancho
  real como mucho. Mide el uso con el evento GA4 `galeria` (`accion`:
  miniatura, anterior, siguiente, ampliar).
- **Las fotos de la galería no le compiten a la del encabezado** (06/11/2026):
  con `loading="lazy"` solo, Chrome pide las fotos de una galería cercana al
  borde (su margen es 1250–2500 px) mientras baja la del encabezado. Por eso,
  con JavaScript, las fotos de la pista quedan en espera (`display:none`, el
  `<picture>` guarda el cuadro 4:3) hasta que `js/galeria.js` le pone
  `.galeria-cerca` a la sección: al acercarse a 300 px de la pantalla o al
  terminar de cargar la página, lo que pase primero. Las miniaturas se piden
  sólo al acercarse. La galería con `data-lcp` no espera. Lighthouse móvil
  simulado, cargas refrigeradas: LCP 2,25 → 1,95 s; `galeria.js` en sí no
  pesaba (sacarlo dejaba 2,25 s). Sin JavaScript carga todo como siempre.
- **Dónde va**: sólo donde el visitante mira varias vistas de una misma cosa
  (un tipo de unidad, un camión, una ruta). Con menos de 3 fotos no hay
  galería: van fijas, con su pie. Ninguna rota sola. Si algún día una tira que
  sólo ambienta tiene que rotar, se construye con pausa visible, 5–7 s, freno
  con el mouse y el foco, nada en teléfonos ni con movimiento reducido, y se
  cambia el test para exigir ese control.
- **Página de flota** (`galeria.html`): un bloque por tipo de unidad, con el
  nombre, el orden y el texto de «Qué podemos mover» de la portada
  (el test los compara). Hasta 5 fotos por tipo, elegidas a mano; ninguna
  página muestra todas las fotos que hay. Un tipo sin foto propia y limpia va
  sin galería, sin «próximamente».
- **Techos de fotos por página** (`tests/galeria.test.js`): portada en español 9, las otras dos 5, hubs 7,
  páginas de servicio y de ruta 6 (encabezado + una galería de ≤5), flota ≤5
  por tipo. `golf-torneos.html` es la única excepción fechada (caras sin
  permiso, fase 2) y sólo puede bajar.
- **Fotos retiradas**: una sola lista en `tests/servicios-retirados.test.js`
  (grúa, camión rotulado «AUXILIO», teléfono viejo), con las que quedan a
  propósito hasta la revisión del logo (~04/01/2027).
- **Anuncio al lector de pantalla** (WCAG 4.1.3): la pista se desplaza sin
  cambiar el DOM, así que no anuncia nada; anuncia el contador, una región
  `aria-live="polite"` con la parte visible («2 de 3») oculta al lector y una
  parte sólo para el lector («Foto 2 de 3: pie»). Arranca vacía y se llena
  tras un gesto del visitante (la página no anuncia las galerías al cargar);
  con la foto ampliada anuncia el contador del diálogo y el de atrás se calla.
- **Control en navegador**: `node scripts/galeria-navegador.mjs` (teclado,
  diálogo, foco, anuncio, deslizar, nada que se mueva, sin scroll horizontal a 390 y 1440 en las
  82 páginas; `--capturas DIR` guarda PNG). Desde la ronda 10 (08/11/2026), en
  cada página a 390 px: que el menú, el encabezado y cada bloque compartido
  (miga, franja, datos del viaje, cierre, pie de contacto, fila legal) se vean
  y en el orden de la página, que la barra del teléfono quede fija abajo sin
  tapar el último renglón del pie, y que el botón del chat, si está, quede
  12 px arriba de la barra. El orden en el HTML lo prueba `tests/bloques.test.js`.
  Usa chrome-headless-shell sin ventana (nunca la app de Chrome de la Mac) y el
  protocolo de DevTools, sin dependencias. En la PC de pruebas va por el gate:
  `~/.lausof-fleet/remote-gate.sh --no-db --require-clean <worktree> -- node scripts/galeria-navegador.mjs`.
- **Patentes de la fase 1**, difuminadas en `.jpg`, `.webp` y variantes:
  `refrigerados-3-interior-v3`, `refrigerados-4-trasera-v3`, `pasajeros-4-ruta-v3`,
  `4x4-1-salinas-v3`, `4x4-3-cerros-v3`, `pasajeros-3-taller-v3`, `pasajeros-5-flota-v3`
  y `galeria/lausof-salinasgrandes-combis-v3`. Las variantes se rehicieron con
  los mismos parámetros de `scripts/imagenes.mjs`, que no regenera lo que ya
  existe. El 28/12/2026 se sumaron, con el mismo método,
  `galeria/lausof-pasajeros-combi-cafayate-v3` (12 páginas) y su vista previa
  `eventos/og-serenata-cafayate-v3.jpg`; y el mismo día las últimas 15 en uso con
  patente legible (25 páginas), todas a `-v2` (hoy `-v3`): `cargas-5-flota`, `mineria-personal`,
  `nosotros-flota-mixta-lausof`, `charter/charter-1-hornocal`,
  `clubes/clubes-minibus-nieve-lausof`, `clubes/clubes-minibus-ruta-noa-lausof`,
  `galeria/lausof-combis-vehiculos-turismo-salta`, `galeria/lausof-minibus-nieve`,
  `unidades/sprinter-2019`, `unidades/amarok-v6-2023` y las vistas previas
  `og-flota`, `og-mineria`, `og-charter`, `og-clubes` y `og-empresas`. También el 28/12, las cinco
  que se leían en parte (13 páginas): `charter/charter-3-minibus-v3`,
  `clubes/clubes-minibus-delegaciones-lausof-v3`, `personal/personal-1-lacaldera-v3` y
  las vistas previas `og-alquiler-4x4-v3` y `og-producciones-v3`, que ahora salen de
  `4x4-1-salinas-v3` (`charter-3-minibus` y la de clubes son la misma foto).
- **Una foto que cambia, cambia de nombre.** `/assets/*` se sirve un año como
  `immutable` (`_headers`): si se reescriben los bytes de un archivo con el
  mismo nombre, quien ya lo vio sigue viendo el viejo. Al difuminar o
  retocar una foto publicada se le suma `-v2`, `-v3`… a todas sus variantes
  (`foto-v2.webp`, `foto-v2-400w.avif`…) y se cambian todas las referencias;
  así se hizo con las 8 de arriba (antes sin `-v2`).

## Fotos de la biblioteca (`assets/fotos/`, lote 1 del 06/11/2026)

Las fotos que Lautaro aprueba de la biblioteca «Fotos para mostrar»
(`web/imagenes-2026-11-05/3a-diseno-biblioteca.md`) entran en
`assets/fotos/<categoría>/<servicio-lugar>-lausof-vN.webp`, con su `.jpg` al
lado, 1600 px en el lado largo, sin metadatos (GPS incluido) y con **todas**
las patentes difuminadas. Cada una se revisó a tamaño completo antes de entrar.

- **`assets/fotos/biblioteca.json`** es la lista: id del registro (`F0044`…),
  archivo, medidas, `alt_es`, crédito, lote, fecha de aprobación, `sha256` del
  `.webp` y `usos` (las páginas que la muestran). Sólo campos públicos. Las
  rechazadas van en `rechazadas` (F0326, lote 1).
- **`tests/biblioteca.test.js`** corta: un archivo en `assets/fotos/` que no esté
  en la lista; una página que use de ahí una foto que no esté; una foto rechazada;
  bytes que cambian sin cambiar de nombre (el `sha256`); `usos` desactualizado;
  y una foto de la biblioteca en un encabezado con menos de 1600 px de ancho o
  vertical (3b §1.1).
- **Para sumar una foto aprobada:** exportarla con el mismo difuminado, copiarla
  a su categoría, agregarla a `biblioteca.json`, ponerla en la página, correr
  `node scripts/imagenes.mjs` y actualizar `usos`.
- **Lote 1:** 40 fotos aprobadas, 16 en uso. Encabezados que tenían la insignia
  vieja (producciones, alquiler 4x4, charter, clubes, estudio, combi con chofer,
  casamientos, internacionales, empresas; ES/EN donde existe) y el de cargas
  refrigeradas; las galerías de la página de flota; la galería del furgón en
  cargas refrigeradas ES/EN; la tira de Salinas Grandes ES/EN/PT; la foto de
  autoelevadores. Además, dos fotos con insignia salieron por su gemela limpia
  que ya estaba en el repo: `galeria/lausof-4x4-salinasgrandes` →
  `4x4-1-salinas-v3` y `galeria/lausof-combi-ruta40-cachi-cafayate` →
  `pasajeros-4-ruta-v3`.
- **Lote 2 (06/11/2026):** Lautaro aprobó 64; entran al repo sólo las 8 que
  van en una página (las demás quedan en la biblioteca de Drive y en
  `web/imagenes-2026-11-05/curaduria-2/`; tabla de lugares y motivos en
  `web/imagenes-2026-11-05/9-notas-builder-lote2.md`). Fotos con la insignia
  vieja que salen: `turismo/camino-de-ripio-4x4-lausof` de sus 18 páginas →
  la Amarok en ripio de altura (F0042), y `turismo/purmamarca-cerro-siete-colores-lausof`
  de 20 de sus 23 → Purmamarca y el cerro de los Siete Colores (F0083; queda
  en peregrinaciones y en la tarjeta de Uyuni de viajes internacionales ES/EN,
  donde la vieja muestra las combis y la nueva sería sólo paisaje). `4x4-3-cerros-v3` (insignia)
  → la camioneta con baliza (F0254). `refrigerados-1-lateral` (722 px) → el
  mismo Iveco de costado a 1280 px (F0183), en las portadas y producciones. La
  página de flota suma la galería del camión 4x4 refrigerado (F0193, F0145,
  F0152); logística minera muestra ese camión en su tarjeta (antes había un
  Iveco común) y la flota en la Puna (F0104) en «Cargas y equipos a los salares».

## Flota en venta

Los precios, los enlaces y las unidades salen de **un solo archivo**:
`scripts/unidades.mjs`. Después de editarlo hay que correr

```bash
node scripts/generar-flota.mjs
```

que reescribe las tarjetas y los datos para Google dentro de
`flota-en-venta.html` (las zonas generadas están marcadas con
`<!-- GENERADO ... -->`; no se tocan a mano). Cuando se republica una unidad
cambia su número de publicación: hay que pegar el enlace largo de Mercado
Libre, el que termina en `_JM`. Los enlaces cortos le piden al visitante que
inicie sesión y no muestran nada.

Dos cosas propias de esta página:

- **El WhatsApp no es el mismo que el de la home.** Las unidades se consultan al
  **387 509-2489**, que es la línea de ventas y se atiende por mensaje, no por
  llamada. Por eso ese número aparece sólo como enlace `wa.me` y nunca como
  `tel:`. Los teléfonos de la empresa, que sí toman llamadas, siguen siendo los
  del pie. Si cambia el número de ventas hay que tocar la constante `WHATSAPP`
  y los enlaces `wa.me` de esta página, y ninguno de `index.html`.
- **Una unidad puede estar publicada en más de un sitio** (`otrosAvisos` en su
  bloque de configuración). De esos avisos va sólo el enlace: el precio que vale
  es el de Mercado Libre, porque los demás sitios lo redondean.

## Versión en inglés

El sitio se publica en dos idiomas. El español es el original; el inglés vive
bajo `/en/` y hoy son ocho páginas más su propia 404:

| Español | Inglés |
|---|---|
| `index.html` | `en/index.html` |
| `logistica-minera.html` | `en/mining-logistics.html` |
| `transporte-de-personal.html` | `en/personnel-transport.html` |
| `turismo.html` | `en/tours-and-transfers.html` |
| `alquiler-4x4.html` | `en/4x4-rental.html` |
| `cargas-refrigeradas.html` | `en/refrigerated-freight.html` |
| `deposito-galpon.html` | `en/warehouse.html` |
| `producciones.html` | `en/film-production-logistics.html` |

**El mapa `pares` de `tests/util.js` es la única fuente de verdad** de qué
página tiene gemela. De ahí salen el hreflang, el selector de idioma, el
sitemap y la guardia de que ninguna página de `/en/` quede huérfana. `en/404.html`
no entra al mapa: no se indexa, no lleva hreflang y no va al sitemap.

Cuatro reglas que no se negocian:

- **Todas las rutas de `/en/` son root-absolutas** (`/css/styles.css?v=25`,
  `/assets/…`, `/logistica-minera.html`). Una ruta relativa desde un
  subdirectorio resuelve a `/en/assets/…` y rompe las imágenes. Hay un test.
- **El hreflang tiene que ser recíproco.** Las tres líneas (`es`, `en`,
  `x-default`) son idénticas en las dos gemelas y el `x-default` apunta
  **siempre** al español. Si una sola de las dos no apunta a la otra, Google
  descarta el bloque entero.
- **La portada de cada idioma es un directorio** (`/` y `/en/`), nunca
  `/en/index.html` (que redirige 301). Vale para la canónica, el hreflang, el
  sitemap y el `href` del selector.
- **Un solo `.lang-switch` por página**, el de la barra superior. El enlace de
  idioma del pie lleva la misma forma en las 27 páginas pero **sin** esa clase:
  con dos, la guardia del selector cuenta dos enlaces y falla.

**Para sumar una gemela nueva:** se escriben las dos páginas, se agrega el
renglón a `pares`, se le pone a la española el bloque hreflang (debajo de la
canónica), el `og:locale:alternate` y el selector deep-link, se suma el `<url>`
al sitemap y se suben los contadores de `tests/paginas.test.js` (URLs del
sitemap) y `tests/contenido.test.js` (logos decorativos). Las dos gemelas van
**en el mismo deploy**: media gemela publicada es peor que ninguna.

El generador `scripts/generar-flota.mjs` no se tocó y `flota-en-venta.html`
**no tiene gemela inglesa** (sus textos están hardcodeados en castellano dentro
del generador). Las páginas en inglés no la enlazan.

## Versión en portugués (Brasil)

Desde el 03/11/2026 hay 7 páginas en portugués de Brasil bajo `/pt/`, sólo
para el mercado brasileño de turismo (recomendación y reglas:
`web/seo-deep-2026-11-03/E-languages-markets.md` §3): portada, paseos y
traslados, San Pedro de Atacama, Uyuni, Salinas Grandes, Cafayate y la
Quebrada. El mapa es `paresPt` en `tests/util.js` (clave = página en español).

- **Grupos es/en/pt:** cada página del mapa y sus dos gemelas llevan el mismo
  bloque hreflang de cuatro líneas (es, en, pt, x-default al español). Las
  demás páginas siguen con su par ES/EN y **no** llevan `pt`.
- **Selector y pie:** en esos grupos hay un `.lang-switch` por cada otro
  idioma (orden es · en · pt) y un enlace de pie por cada otro idioma.
- `<html lang="pt-BR">`, `og:locale` pt_BR, `inLanguage` "pt-BR". El
  correo es sólo `transporte@lausof.com`; el WhatsApp abre con "Olá Lausof".
  Los renglones en portugués están en `scripts/prefill.mjs` (`pt` de cada tipo).
- Los enlaces a páginas que no tienen versión pt van a la página en español,
  con `hreflang="es"` y la aclaración "(em espanhol)".
- Los datos para el viajero brasileño (vuelo GOL Rio–Salta desde el
  17/12/2026, documentos por la Decisión MERCOSUL/CMC 10/26, julio como
  temporada alta) viven en `#brasil` de `pt/passeios-e-traslados.html`, con
  fuente y fecha; las otras páginas enlazan ahí. Guardias:
  `tests/portugues.test.js`.
- No hay 404 en portugués: una ruta inexistente bajo `/pt/` cae en la 404 en
  español. Los scripts recorren `/en/` y `/pt/` desde `CARPETAS_IDIOMA` en
  `scripts/rutas-raiz.mjs`.

## Hub «Empresas y minería» (05/11/2026)

Estructura del sitio aprobada el 05/11/2026 (`~/lausof/web/estructura-sitio-2026-11-05/`:
diseño `3a-diseno-estructura.md` §3.3 y §3.6.1, wireframes `3a-wireframes/hub-empresas-*`,
textos `4-textos.md` §2, decisiones `DECISION-2026-11-05.md`).

- **Páginas:** `empresas-y-mineria.html` y `en/business-and-mining.html`, gemelas en
  `pares`. No hay hub en portugués: el sitio pt es sólo de turismo.
- **Orden:** migas, encabezado (H1, bajada, tres caminos: WhatsApp, mail y pedido de
  documentación), las ocho pruebas en el orden de compras (CNRT, AMT, todas las zonas
  mineras, 24 h, Factura A, flota y taller, desde 2010, viajes internacionales),
  `#personal` y `#cargas` (EN `#crew`, `#freight`), `#seguridad`, `#equipamiento`,
  `#como-trabajamos`, `#documentacion` y el cierre `#contacto`. Las fichas sin página
  propia llevan ancla: `#traslado-de-vehiculos`, `#taller` (EN `#vehicle-transfers`,
  `#workshop`, `#corporate-transfers`, `#forklifts`).
- **Reglas:** todo el texto sale de lo ya publicado (seguridad de la portada,
  equipamiento de minería); sin cantidades de flota, aseguradora, número de AMT,
  clientes, portales de contratistas (salvo en el panel del servicio, abajo) ni promesa
  de tiempo de respuesta. En español,
  impersonal (sin vos ni tú).
- **Contacto:** tipo `empresa` en `scripts/prefill.mjs`; el pedido de documentación es
  un `mailto` con `data-prefill="proveedor"` y asunto «Documentación para alta de
  proveedor» (EN «Supplier registration — Lausof documents»). En teléfono la barra fija
  es Llamar · Correo · WhatsApp (`.wa-bar.tres`).
- **Servicio «Documentación de ingreso»** (EN «Mine entry documents»; aprobado el
  05/11/2026, `~/lausof/web/servicio-documentacion-2026-11-05/`, alcance D6B: vehículos
  y personal). La oficina carga y mantiene al día los papeles de los vehículos y del
  personal de un contratista en los portales de las mineras. Vive en el hub, sin página
  propia: ficha en `#personal`/`#crew` después de «4x4 mensual», panel
  `#documentacion-flota` (EN `#fleet-documents`) primero dentro de `#documentacion`,
  al lado del alta de proveedor (`.docs-par`), un ítem del menú y un enlace en
  «Otros servicios» de litio. Botones con `data-prefill="documentacion-flota"` y asunto
  propio `ASUNTO_FLOTA` (`tests/util.js`). SICOP, Exactian y Minexus se nombran sólo en
  ese panel, una vez cada uno, con la nota `.nota-marcas`; ninguna otra página los
  nombra. GA4 lo cuenta por `link_position` = `documentacion-flota` / `fleet-documents`.
  Guardias: `tests/hub-empresas.test.js` y `tests/documentacion-flota.test.js`.
- **Miga de la sección:** las 14 páginas de empresas llevan
  `Inicio › Empresas y minería › Personal para minería | Cargas › página`, visible y
  como `BreadcrumbList`. `.crumbs` vive en `styles.css` (antes en `turismo.css`).
- **Anclas nuevas:** `alquiler-4x4.html#empresas` y `en/4x4-rental.html#companies`
  (la 4x4 mensual para empresas, enlazada desde el hub).
- Guardias: `tests/hub-empresas.test.js`.

## Ficha de la empresa en los datos estructurados

Todas las páginas referencian la entidad `https://www.lausof.com/#empresa`
por su `@id`. Como cada buscador lee cada página por separado, la ficha
(razón social LAUSOF S.R.L., marca Lausof Transportes, Junín 1334, la línea
387 526-9009, CUIT, logo y la habilitación CNRT N.º 60284 como `identifier`
y `hasCertification`) va escrita en todas:

```bash
node scripts/empresa.mjs              # escribe el bloque GENERADO:EMPRESA en cada página
node scripts/empresa.mjs --comprobar  # no escribe nada; sale con 1 si falta o cambió
```

Los datos salen de un solo lugar, `FICHA` en `scripts/empresa.mjs`. La
portada no lleva el bloque generado: su JSON-LD es la ficha ampliada
(descripción, horario, fotos, catálogo) y tiene que repetir igual cada dato
de `FICHA`. Una página nueva necesita correr el script antes del commit;
`tests/empresa.test.js` falla si una página no resuelve `#empresa`, si el
bloque quedó viejo o si la ficha publica algo que la política de
afirmaciones deja afuera (número de AMT, aseguradora, otros teléfonos).

## Medición de contactos

El sitio no tiene formularios: un contacto es un clic en WhatsApp, en un
teléfono o en un mail. Cada uno de esos clics manda su propio evento a Google
Analytics 4 (propiedad `G-GHHRS5LDE7`), para poder contarlos por canal, página,
idioma y país.

| Evento | Se manda al hacer clic en… |
|---|---|
| `contact_whatsapp` | un enlace a `wa.me` o `api.whatsapp.com` |
| `contact_phone` | un enlace `tel:` |
| `contact_email` | un enlace `mailto:` |
| `map_open` | un enlace a Google Maps con un recorrido o un lugar (`google.com/maps/dir/` o `/maps/search/`, el bloque «Datos del viaje»). No es un contacto: lleva los mismos parámetros menos `contact_channel`. El perfil de reseñas (`/maps?cid=`) no se mide |

Los tres llevan los mismos parámetros:

| Parámetro | Valor |
|---|---|
| `contact_channel` | `whatsapp`, `phone` o `email` |
| `page_language` | `es` o `en` (sale del `lang` de la página) |
| `contact_page_path` | la ruta de la página (`/turismo.html`, `/en/`) |
| `link_position` | `header`, `hero`, `puerta` (las tres puertas de las portadas), `cta_final`, `quick_bar` (la barra fija de abajo), `footer`, `datos_viaje` (el bloque «Datos del viaje», en los tres idiomas), o el `id` de la sección que contiene el enlace (`servicios`, `services`…) |
| `link_text` | el texto visible del enlace ("Cotizar por WhatsApp"). Si el texto es un número o una casilla, va el nombre del canal |
| `seccion` | el `data-seccion` del `<body>`: `turismo`, `empresas`, `inicio` o `institucional` |
| `tipo` | el `data-tipo` del `<body>`: el tipo de la página en `PAGINAS` (`scripts/prefill.mjs`), p. ej. `pasajeros`, `refrigerado`, `empresa` |

`seccion` y `tipo` los escribe `scripts/menu.mjs` en cada página y sirven
para leer los contactos por sección del sitio (estructura del 05/11/2026,
`web/estructura-sitio-2026-11-05/3a-diseno-estructura.md` §7). Si una página
no los tiene, el parámetro no va.

**Dónde vive:** `js/contacto.js`, un solo listener delegado sobre el documento.
Cada página lo carga en el `<head>` con
`<script defer src="/js/contacto.js?v=2"></script>`, siempre con ruta absoluta
(las páginas de `/en/` y las 404 se sirven desde otras rutas). Un enlace de
contacto nuevo queda medido solo; una página nueva tiene que llevar esa línea
(hay un test). `/js/*` se cachea un año: **si se cambia el archivo hay que
correr `node scripts/versiones.mjs`**, que pone el hash nuevo en todas las páginas.

**Lo que no hace, a propósito:** no frena ni modifica la navegación (el enlace
se abre igual si Analytics está bloqueado o falla) y no manda ningún dato
personal: ni el número, ni la casilla, ni el mensaje pre-armado de WhatsApp.

**Por qué estos nombres** (documentación de Google consultada el 10/10/2026):

- Google pide usar un evento recomendado cuando la acción coincide con uno
  ([Custom events](https://support.google.com/analytics/answer/12229021)). El
  más cercano es `generate_lead`, que se define como "submits a form or a
  request for information"
  ([Recommended events](https://support.google.com/analytics/answer/9267735)).
  Un clic que abre WhatsApp o el teléfono todavía no envió nada, así que no se
  usa `generate_lead`: contaría como lead lo que es una intención de contacto,
  y quedaría mezclado con leads reales si un día se suma un formulario. Esto es
  una decisión de criterio, no una regla de Google. Son eventos propios, con
  nombres que cumplen las reglas (letras, números y guion bajo, empiezan con
  letra, sin nombres reservados:
  [Event naming rules](https://support.google.com/analytics/answer/13316687)).
- Son tres eventos y no uno con un parámetro porque un evento clave se marca
  por nombre de evento: así cada canal se cuenta solo, sin pasos extra.
- Límites ([Event collection limits](https://support.google.com/analytics/answer/9267744)):
  nombre de evento y de parámetro hasta 40 caracteres, valor hasta 100, 25
  parámetros por evento. El script recorta los valores a 100.
- `link_text` es un parámetro que GA4 ya conoce (dimensión "Link text"). Los
  otros seis son propios: para verlos en los informes hay que registrarlos
  como dimensiones personalizadas de evento en el administrador de GA4
  ([Custom events](https://support.google.com/analytics/answer/12229021)). La
  página y el país ya vienen solos en todos los eventos.

**Doble conteo.** La medición mejorada de GA4 sigue mandando su evento `click`
automático en los enlaces que salen del dominio
([Enhanced measurement](https://support.google.com/analytics/answer/9216061)),
o sea que un clic en WhatsApp genera `click` y `contact_whatsapp`. Son dos
eventos con nombres distintos y no se suman entre sí: los contactos se cuentan
con `contact_*`, y `click` no se marca como evento clave.

**En GA4 (no se hace desde el código):** marcar `contact_whatsapp`,
`contact_phone` y `contact_email` como eventos clave (Admin → Data display →
Events; si todavía no aparecen, "Create event" con el mismo nombre y "Mark as
key event":
[Mark events as key events](https://support.google.com/analytics/answer/13128484)),
y registrar las dimensiones personalizadas `contact_channel`, `page_language`,
`contact_page_path`, `link_position`, `seccion` y `tipo`.

**Cómo probarlo:**

- `npm test` corre `tests/medicion.test.js`: ejecuta el script de verdad contra
  un documento de utilería y revisa cada canal, los parámetros, que no viajen
  datos personales, que no haya error sin `gtag`, y que todas las páginas
  carguen el script.
- En el navegador: herramientas de desarrollo → Red → filtrar `collect`, hacer
  clic en un botón de contacto y buscar `en=contact_whatsapp` (o `_phone`,
  `_email`) en el pedido. En GA4 aparece a los pocos minutos en el informe de
  tiempo real.

## Servicios retirados (04/11/2026)

Decisiones de Lautaro del 04/11/2026; las vigila `tests/servicios-retirados.test.js`
y la parte 4x4 de `tests/alquiler-mineria.test.js`.

- **Grúa y remolque.** La grúa de plancha (Accelo 1016) se vendió y el
  remolque para particulares ya no se ofrece. `grua-salta.html` y
  `en/tow-truck-salta.html` redirigen con `301!` a `/` y `/en/`. No vuelven:
  "plancha", "grúa"/"tow truck", aseguradoras, los 7,5 t ni la tarjeta de
  auxilio 24 hs. Lo que sí se ofrece, en minería, cargas y empresas: el
  **traslado de vehículos para empresas y mineras**, cotizado a pedido y
  coordinado por Lausof (el camión lo pone un tercero que no se nombra), sin
  prometer 24 hs ni unidad propia. Los mecánicos propios pueden ir hasta el
  vehículo (asistencia mecánica en el lugar).
- **4x4 sin chofer para turistas.** No se ofrece: en Salta el alquiler a
  turistas es "rent a car" y pide habilitación provincial (Decreto 2461/00,
  modificado por los 2112/10 y 636/14; `web/tarifario/informes/alquiler.md`).
  `alquiler-4x4.html` y `en/4x4-rental.html` conservan su URL: a viajeros, 4x4
  con chofer (también a Chile y Bolivia); a empresas y contratistas, alquiler
  mensual con o sin chofer. A quien quiere manejar o dejar la camioneta en
  otra ciudad, una línea honesta: no, pero se le pueden recomendar empresas de
  alquiler habilitadas (sin nombrarlas) o hacer el viaje con chofer.
- **Pendiente fuera del código:** el logo (`logo-horizontal*`) todavía dice
  "Pasajeros | Cargas | Remolques" en la imagen (el `alt` ya es "Transportes
  Lausof"). Hace falta una versión nueva. (`og-portada.jpg`, con los camiones
  pintados con "Auxilio mecánico", se reemplazó por `og-combi-dique-v2.jpg` en v10
  y se borró del repo el 09/11/2026.)

## Mensajes pre-armados de WhatsApp y correo

Cada `wa.me` y cada `mailto:` lleva, debajo de su primera línea, los datos
para cotizar como renglones para completar (fecha, pasajeros, lugar de
salida, solo ida o ida y vuelta, y lo propio del servicio: vuelo en el
aeropuerto, ubicación y vehículo en la asistencia mecánica, días y si es
viajero o empresa en la 4x4).
Los arma `scripts/prefill.mjs`; no se escriben a mano.

```bash
node scripts/prefill.mjs              # reescribe los enlaces de todas las páginas
node scripts/prefill.mjs --comprobar  # no escribe nada; sale con 1 si algo no está al día
```

- **La primera línea** (la que nombra el servicio, la ruta o la fecha del
  evento) se escribe en el HTML y el script no la cambia.
- **Los renglones** salen del tipo de la página (`PAGINAS` en el script) o del
  atributo `data-prefill="tipo"` de un enlace que cotiza otra cosa (el
  taller en la portada, las tareas de minería y rodajes).
- **El wa.me del pie**, sin texto, toma la primera línea más usada en la página.
- **El correo** conserva destinatario, copia a transporte@ y asunto, y suma el
  `body=` con los mismos renglones.
- **Página nueva:** agregar su renglón en `PAGINAS` (tipos en `TIPOS`), correr
  el script y commitear el HTML. `tests/prefill.test.js` falla si una página con
  contacto no tiene tipo o quedó sin regenerar.
- Las zonas `<!-- GENERADO:... -->` (tarjetas de la flota) son de otro script y
  no se tocan.
- `js/contacto.js` no cambia: mide el clic por el `href` y nunca manda el texto.

## Menú, secciones y portadas (estructura del 05/11/2026)

Estructura aprobada por Lautaro el 05/11/2026 (opción A, sin mover ninguna
URL): `~/lausof/web/estructura-sitio-2026-11-05/` (diseño `3a-diseno-estructura.md`
y `3a-wireframes/`, textos `4-textos.md`, decisiones `DECISION-2026-11-05.md`).

- **Dos secciones**: «Turismo y traslados» (hub `/turismo.html`) y «Empresas y
  minería» (hub `/empresas-y-mineria.html`, en inglés
  `/en/business-and-mining.html`), con dos líneas: Personal para minería y
  Cargas. El orden de las líneas en todo el sitio es Turismo y traslados ·
  Personal para minería · Cargas.
- **El menú sale de un solo lugar**, `scripts/menu.mjs`, como el prefill:

  ```bash
  node scripts/menu.mjs              # reescribe el menú y los atributos de <body>
  node scripts/menu.mjs --comprobar  # no escribe nada; sale con 1 si algo quedó viejo
  ```

  Escribe en cada página la zona `<!-- GENERADO:MENU -->` (los dos
  desplegables de escritorio, la etiqueta de sección y el botón «Menú» con su
  hoja en el teléfono), la zona `<!-- GENERADO:PIE -->` de las portadas (las
  dos columnas de sección del pie), en el pie de todas las páginas las zonas
  `<!-- GENERADO:FACTURACION -->` («Datos de facturación»: razón social, CUIT,
  factura) y `<!-- GENERADO:LEGAL -->` (el enlace al aviso de privacidad del
  idioma, `PIE_DATOS[idioma].privacidad`, y las dos líneas del ©), con los
  textos de `PIE_DATOS` (una línea extra de una página va en
  `EXTRAS_FACTURACION`), y, en `<body>`, `data-seccion`
  (`turismo`/`empresas`/`inicio`/`institucional`), `data-linea`
  (`personal`/`cargas`, sólo empresas) y `data-tipo` (el tipo de `PAGINAS` de
  `prefill.mjs`). Esos atributos hoy no los lee nada: son el enganche del
  asistente del sitio, que se instala más adelante.
- **Página nueva**: si es de empresas, va en `EMPRESAS` (con su línea); si es
  institucional, en `INSTITUCIONAL`; si no, queda en turismo. Correr el
  script y commitear el HTML. Lo vigila `tests/menu.test.js` (menú al día e
  igual en todas las páginas de un idioma, enlaces que existen, ninguna URL
  movida, el sitemap no achica).
- **Enlaces entre secciones** (3a §3.4, `tests/cruces.test.js`): una página
  de turismo llega a las de empresas sólo por el menú y por la zona
  `<!-- GENERADO:CRUCE -->` del pie (un enlace al hub de empresas; en las de
  empresas, al hub de turismo), que también escribe `scripts/menu.mjs`. En el
  cuerpo no lleva enlaces a empresas salvo las excepciones de `PERMITIDOS`
  en el test (San Antonio de los Cobres → logística minera, agencias →
  traslados corporativos), y nunca enlaces, fotos ni prefill de cargas. Minería
  y cargas sí se enlazan entre sí. El test lee la sección de cada página de su
  `data-seccion`, así que una página nueva queda cubierta sola.
- **Desplegables con `<details>`**: abren y cierran sin JavaScript;
  `/js/menu.js` sólo cierra lo abierto al tocar afuera, con Escape o al elegir
  un enlace. En el teléfono (≤880 px) el idioma se ve como código (ES, EN, PT)
  para que entre el botón «Menú».
- **Portadas en inglés y portugués** (la española: «Páginas principales»): un H1 sólo de transporte de pasajeros y las tres líneas como
  tres puertas en la primera pantalla (1440×900 y 390 px), con la barra de
  afirmaciones debajo. El texto nuevo va en registro impersonal (las páginas
  viejas siguen en voseo, decisión d). Lo vigila `tests/portadas.test.js`.

## Bloques compartidos: franja, cierre, pie de contacto y barra (08/11/2026)

Cinco bloques que estaban copiados a mano en cada página se generan desde una
sola fuente con `scripts/bloques.mjs` (ronda 1, `~/lausof/web/rondas-2026-11-07/`):

| Zona | Qué es | De dónde sale |
|---|---|---|
| `GENERADO:CONFIANZA` | la franja de habilitaciones (`div.certs`) | `FRANJAS` de `scripts/empresa.mjs`, una por familia (pasajeros, empresas, portada, 4x4, autoelevadores) e idioma |
| `GENERADO:CIERRE` | el cierre azul (`section.cta-final`) | título y textos de cada página en `scripts/bloques-datos.mjs`; botones (WhatsApp y correo) y nota iguales por idioma (`TEXTOS_BLOQUES`) |
| `GENERADO:CONTACTO` | el pie de contacto (`div.foot-grid`) | `TEXTOS_BLOQUES` y `REDES`; los idiomas, del selector `.lang-switch` de la página; adentro sigue `GENERADO:CRUCE` de `menu.mjs` |
| `GENERADO:BARRA` | la barra del teléfono (`div.wa-bar`) | `BARRAS` de `empresa.mjs`: Llamar · WhatsApp; Llamar · Correo · WhatsApp en empresas; Email · WhatsApp en la portada en inglés |
| `GENERADO:RESENA` | el renglón del puntaje en las portadas | `RESENAS_GOOGLE` de `empresa.mjs` |

```bash
node scripts/bloques.mjs              # reescribe lo que falte o haya cambiado
node scripts/bloques.mjs --comprobar  # no escribe nada; sale con 1 si algo no coincide
```

- **El puntaje de Google es un dato** (`RESENAS_GOOGLE`): se cambia ahí y se
  corre el script; las 57 páginas y las portadas lo toman en su idioma.
- **Los enlaces** de WhatsApp y correo de estos bloques los arma `bloques.mjs`
  con las funciones de `prefill.mjs` (`armarWa`, `armarMailto`, `waDePagina`):
  número y primera línea de los enlaces de la página que quedan fuera de las
  zonas (el botón del encabezado), renglones del tipo de la página, asunto de
  `bloques-datos.mjs`. `prefill.mjs` no entra a las zonas GENERADO.
- **Página nueva**: además de `menu.mjs` y `prefill.mjs`, su renglón en
  `scripts/bloques-datos.mjs` (asunto y, si tiene encabezado, el cierre).
- **Orden al regenerar**: `bloques.mjs` antes que `menu.mjs` no importa (el
  cruce sale de la misma función), pero los dos `--comprobar` tienen que dar 0.
- **La vitrina** (`tienda-v2-0611`): `<div class="wa-bar` y su botón
  `<a class="btn btn-wa">` con `<svg>` quedan como los lee `barraNueva`; una
  zona `GENERADO:TIENDA` que quede dentro de un bloque se conserva al
  regenerar. `<div class="ctas">` queda sólo en el encabezado (el cierre usa
  `.cta-botones`).
- Lo vigila `tests/bloques.test.js` (al día, una versión por familia e idioma,
  el puntaje sin grafías a mano, el contrato de la barra, las anclas de la vitrina).

## Encabezado, migas, hojas y versiones (08/11/2026)

Ronda 2 (`~/lausof/web/rondas-2026-11-07/`). Cuatro piezas que se copiaban a mano:

| Pieza | Cómo es ahora | Script |
|---|---|---|
| Miga de pan | una sola forma (`nav.crumbs`, zona `GENERADO:MIGAS`) en las 75 páginas con encabezado o miga; las 12 de eventos dejaron su `nav.migas` dentro del encabezado y 7 páginas que no tenían la suman | `scripts/encabezado.mjs`, datos en `scripts/encabezado-datos.mjs` |
| Encabezado (`section.page-head`) | un molde: foto, kicker, título, bajada, botones (y el del hub de empresas, con la foto en su columna). Lo que dice cada encabezado sigue en la página | `scripts/encabezado.mjs` |
| CSS del encabezado y de las preguntas frecuentes | sólo en `styles.css` (antes en 14 y 13 hojas); cada hoja cambia sus variables `--ph-h1`, `--ph-lead`, `--ph-foco`, `--ph-velo`. Cortes de pantalla: 480 · 560 · 720 · 880 · 960 (más 1080/1239 del menú), lista al principio de `styles.css` | `tests/estilos.test.js` |
| `?v=` de hojas y scripts | el hash del archivo, igual en todas las páginas | `scripts/versiones.mjs` |
| Botón de la barra de arriba al pasar el encabezado (`past-hero`) | al final de `js/menu.js`, antes en línea en 82 páginas (para poder cerrar la CSP); no en un archivo propio porque un pedido más atrasaba la foto principal de `charter-recitales` (+150 ms en Lighthouse) | `tests/estilos.test.js` |

```bash
node scripts/encabezado.mjs   # miga y molde del encabezado (--comprobar para revisar)
node scripts/versiones.mjs    # después de tocar cualquier .css o .js (--comprobar)
```

- **La miga sale de un solo lugar.** `MIGAS[página]` tiene su nombre y su
  padre; el nombre de un nivel intermedio es el de esa página, o el de
  `NODOS` si en las migas se dice distinto («Turismo» en vez de «Turismo en
  Salta y Jujuy») o si es una sección de un hub (`#cargas`). El
  `BreadcrumbList` del JSON-LD tiene que decir lo mismo: `--comprobar` lo
  revisa. Las páginas con miga que no lo tienen escrito en su `@graph` (las 7
  que sumaron miga y las 3 de privacidad) lo reciben en la zona
  `GENERADO:RASTRO` del `<head>`, antes de la ficha de la empresa (ronda 10).
- **La miga va justo después del encabezado** en todas las páginas (en los
  hubs de empresas, antes). Hasta la ronda 10, 8 páginas la tenían después de
  la franja o de «Datos del viaje»; el script la mueve con la zona TIENDA
  «bloque» de la vitrina adentro, y `--comprobar` avisa si vuelve a pasar.
- **El encabezado no es una zona** porque su contenido ya tiene dueños:
  `prefill.mjs` escribe sus WhatsApp y correos (no entra a las zonas
  GENERADO) e `imagenes.mjs` su foto. `encabezado.mjs` sólo pone el orden y
  las clases; si un encabezado trae algo fuera del molde, corta y dice qué.
  Los comentarios que había adentro quedan arriba de la sección.
- **Página nueva**: su renglón en `MIGAS` y correr los dos scripts.
- **La vitrina** (`tienda-v2-0611`): `<section class="page-head"` y
  `<div class="ctas">` quedan exactos y una vez; las zonas TIENDA «cabeza» e
  «ir» se conservan donde están; la página actual de la miga es
  `<li aria-current="page">` (en eventos era `<span aria-current>`, que
  `tituloDe` también lee). `versiones.mjs` no entra a las zonas TIENDA; la
  vitrina puede usar `version('css/tienda.css')`. Desde la ronda 3
  (08/11/2026), `menu.mjs` conserva la zona TIENDA «pie» al regenerar la fila
  legal y `empresa.mjs` pone su ficha antes de la zona TIENDA «estilos» (las
  dos van justo antes de `</head>`), así las zonas de la vitrina pueden vivir
  en las páginas del repo sin que un generador las borre o las mueva. En el
  teléfono la fila legal deja 68 px libres a la derecha para el botón del
  chat (redondo, 12 px arriba de la barra).
- Lo vigilan `tests/encabezado.test.js` y `tests/estilos.test.js`.

## Salidas de contacto: una redacción por idioma (08/11/2026)

Ronda 6 (`~/lausof/web/rondas-2026-11-07/`). Los botones de WhatsApp y de
correo dicen lo mismo en todas las páginas de un idioma. Hasta ese día el
mismo botón decía 8 cosas en español, 6 en inglés y 4 en portugués.

| Pieza | Dónde | Regla |
|---|---|---|
| `ACCIONES` | `scripts/empresa.mjs` | por idioma: `cotizar` (WhatsApp y correo con el mismo verbo: «Cotizar por WhatsApp» / «Cotizar por correo», «Get a quote on WhatsApp» / «Get a quote by email», «Orçamento pelo WhatsApp» / «Orçamento por e-mail»), `consultar` (las páginas que no cotizan: `TIPOS_CONSULTA`, p. ej. la flota en venta y privacidad) y `canal` (Llamar, Correo, WhatsApp) |
| `BARRAS` | `scripts/empresa.mjs` | qué botones lleva la barra del teléfono y en qué orden; con tres es `wa-bar tres`; los rótulos son siempre el canal (con el verbo no entran en un renglón a 360 px) |
| Botones escritos a mano | `scripts/acciones.mjs` | el botón del menú (`nav-cta`), los del encabezado y los `a.btn` de contacto del cuerpo: si el rótulo es genérico (`GENERICOS`), pasa al de `ACCIONES`; si nombra lo que cotiza («Cotizar el traslado»), queda. En español «mail» pasa siempre a «correo» |
| Cierre y barra | `scripts/bloques.mjs` | toman los rótulos de `ACCIONES` |
| «Coordinar con el equipo» | `scripts/viaje.mjs` | en la fila «Unidades» de los datos del viaje, cuando esa fila nombra las plazas de la combi: «¿Más de 19 pasajeros? Coordinar con el equipo», un WhatsApp con la primera línea de la página, el renglón «Somos un grupo de más de 19 pasajeros» y los renglones de su tipo |
| Tipo `privacidad` | `scripts/prefill.mjs` | las tres páginas de privacidad piden «Consulta o pedido sobre datos personales», nunca los renglones de una cotización |

```bash
node scripts/acciones.mjs              # pone las redacciones de ACCIONES en los botones genéricos
node scripts/acciones.mjs --comprobar  # sale con 1 si algún botón genérico no está al día
```

- **Orden al regenerar:** `acciones.mjs` → `prefill.mjs` → `viaje.mjs` → `bloques.mjs` → el resto.
- **Medición:** todo enlace nuevo de WhatsApp o correo queda medido por `js/contacto.js` (por el `href`). Los del bloque «Datos del viaje» van con `link_position: datos_viaje`, y el enlace al mapa manda `map_open` (ver «Medición de contactos»).
- Lo vigila `tests/acciones.test.js`.

## Datos del viaje y preguntas frecuentes (08/11/2026)

Ronda 5 (`~/lausof/web/rondas-2026-11-07/`). Arriba en cada página de ruta,
evento o segmento, un bloque corto con lo que el viajero busca antes de
escribir: duración, distancia, salida (con el recorrido en Google Maps), qué
incluye y en qué unidades viaja. Baymard: al 83 % de los sitios de excursiones
les falta esa información a la vista, y el 57 % no muestra el punto de
encuentro en un mapa.

| Pieza | Cómo es | Script |
|---|---|---|
| Zona `GENERADO:VIAJE` | `section.block.datos-viaje` (`#datos-del-viaje`, `#trip-details`, `#dados-da-viagem`), después de la franja (o de la miga) y antes de «En esta página»; nunca dentro de otra sección | `scripts/viaje.mjs`, datos en `scripts/viaje-datos.mjs` |
| Mapa | un enlace de Google Maps (recorrido `dir/?api=1` o lugar `search/?api=1`), nunca un mapa incrustado: no pide nada al cargar | `urlMapa()` |
| Preguntas frecuentes | una sola forma en todo el sitio: el acordeón (`.faq` > `details` > `summary`); la ficha fija `.faq-item` ya no existe | `tests/viaje.test.js` |

```bash
node scripts/viaje.mjs              # escribe o actualiza el bloque
node scripts/viaje.mjs --comprobar  # sale con 1 si algo no coincide
```

- **Cada dato tiene su fuente**: en `viaje-datos.mjs` cada fila lleva las
  frases exactas de la misma página que la sostienen (`fuente`). Si la página
  deja de decirlas, `--comprobar` falla: se corrige el dato o la frase, nunca
  se inventa. El bloque no puede apoyarse en sí mismo (su zona no cuenta).
- **Sin precios ni «desde»**, sin cantidades de flota y sin plazos de
  respuesta; cada página en su idioma y su registro (usted o vos).
- **Página de ruta nueva** (las que cargan `turismo.css`, menos los hubs y las
  de personal): su renglón en `viaje-datos.mjs` con duración, salida e
  incluye; el test lo exige.
- **La vitrina**: el bloque es una sección hermana; en 4x4 queda antes de
  `#para-quien`, y el segundo bloque de la vitrina sigue después de esa sección.

## Páginas principales (01/01/2027)

El diseño nuevo de turismo y de la portada en español. Una página lo
lleva si está en `PRINCIPALES` (`scripts/menu.mjs`): carga
`css/principal.css` después de `styles.css`, `js/principal.js` y, si dibuja
recorridos, `js/mapas.js`. Lo propio de cada una va en su hoja
(`css/turismo-lista.css`, `css/portada.css`). Las demás páginas no cambian, ni las
portadas en inglés y portugués.

```bash
node scripts/lista.mjs              # escribe las tarjetas de la zona LISTA; después: imagenes y versiones
node scripts/lista.mjs --comprobar  # sale con 1 si algo no coincide
```

- **Las tarjetas** salen de `scripts/lista-datos.mjs`, un renglón por viaje
  con la clave del catálogo. La zona dice cuáles van y cómo:
  `<!-- GENERADO:LISTA grilla cafayate.ancha.grande hornocal -->`. Lo que una
  tarjeta cambia en la portada (foto, línea, mapa) está en `EN_PORTADA`.
- **La primera pantalla en el teléfono**: la foto de arriba y la primera tarjeta
  de turismo (clase `primera` de la zona) se piden con el HTML; las demás esperan a
  `js/fotos-cerca.js`. Su `sizes` dice menos de lo que mide la foto en pantallas de
  hasta 480 px, a propósito: baja la de 640 px, la mitad de bytes.
- **Las reseñas citadas** de la portada están en `CITAS_PORTADA` (`empresa.mjs`).
- **El Carnaval** (`#carnaval` de la portada) no está en el catálogo: se escribe
  a mano en `index.html` y siempre se consulta. Pasada la fecha, se cambia o se saca.
- **Lo generado que cambia en una principal**: el cierre (con `foto` en
  `bloques-datos.mjs`, o sin foto y pegado al pie), el pie de cuatro columnas, la confianza
  (`CONFIANZA_PRINCIPAL` y `CONFIANZA_PORTADA` en `empresa.mjs`) y la línea legal.
- **Sin JavaScript** se ven todos los viajes y cada «Consultar» abre WhatsApp
  con el viaje escrito. `js/principal.js` suma personas, fecha y filtros.
- **Precios**: en www, ninguno. En la copia, `scripts/tienda.mjs` pasa a la
  página la lista de sus viajes y `js/tienda.js` pone en cada tarjeta un solo
  precio y «Reservar», leídos del catálogo en vivo. Si no responde, queda
  «Consultar». Los textos que cambian con precio están en `UNIDADES`
  (`tienda-mapa.mjs`); los que llevan `true` prometen precio o reserva y, si el
  catálogo no responde, vuelven a los de www.
- **Reglas de texto**, para toda página en español con este
  diseño: sin «con chofer» en los títulos grandes; sin aclarar quién atiende el
  teléfono; el puntaje de Google sin fecha y sin cantidad hasta pasar de 50; sin
  comparar Compartido con Privado; ningún otro medio de transporte ni otro operador («Cómo ir
  de Salta a…» se contesta con el camino y nuestras formas de viajar, `comoIr` en
  `scripts/viajes/comunes.mjs`); y el guía puede ser el mismo chofer o ir con él. Las
  vigila el final de `tests/registro.test.js`; una página que entra en `PRINCIPALES`
  se revisa sola.
- **Tests**: `tests/principal.test.js` (reglas y tarjetas),
  `tests/portadas.test.js` (bloques y textos de la portada) y el final de
  `tests/tienda-dom.test.js` (la página en los dos estados; necesita jsdom).

### Las páginas de un viaje

Cafayate, Salinas Grandes, Quebrada, Cachi, San Antonio y San Pedro salen de una
sola plantilla: `scripts/viajes.mjs` escribe todo el `<main>` (zona PLANTILLA)
con los datos de `scripts/viajes/<viaje>.mjs`. Lo que se repite está en
`comunes.mjs`; los mapas, en `scripts/viajes-mapa.mjs`.

```bash
node scripts/viajes.mjs              # escribe las seis; después: acciones, imagenes y versiones
node scripts/viajes.mjs --comprobar  # sale con 1 si algo no coincide
```

- **Un viaje nuevo**: los pasos están arriba de `scripts/viajes.mjs`.
- **Elegir** (cómo viajar, personas, fecha) es `js/viaje.js`: muestra lo de esa
  elección y la pone en el WhatsApp. Cada forma tiene su ancla
  (`#solo-ida`, `#hornocal`). Sin JavaScript se lee todo, con el nombre de cada una.
- **Los dos estados**: los datos son una función de `si`, verdadero sólo en la
  copia. En www no hay precio, «Reservar» ni «Compartido»; en la copia salen del
  catálogo en vivo, y si no responde queda WhatsApp.
- **La foto principal** declara `sizes` de 70vw en el teléfono, a propósito: baja
  el archivo de 560 px y no el de 960, y aparece hasta 0,7 s antes. Tiene que ser
  apaisada: de una vertical se ve sólo una franja (San Antonio usa un recorte).
- **Las fotos**: `scripts/viajes/fotos.mjs` dice qué fotos lleva la galería de
  cada viaje, en qué paso va cada una y **qué lugar es**. Una foto entra con el lugar
  probado; si no se sabe, el epígrafe no lo afirma, y un paso sin foto propia va
  sin foto. Al entrar se baja una sola; el resto, al acercarse o al abrir la galería.
  Sin JavaScript la galería es una tira al final de la página.
- **El mapa** es un SVG escrito en el HTML, con el camino real (`scripts/viajes/geografia.mjs`,
  OpenStreetMap) sobre el relieve real (`scripts/relieve.py`, SRTM). Qué dibuja cada uno
  está en `scripts/viajes/mapas.mjs`. La licencia de OpenStreetMap pide el crédito
  que va debajo: no se saca. Un pin por paso: `pines` y `pasos` van en el mismo orden.
- **Tests**: `tests/viajes.test.js` (lo que cada página no puede perder y las
  reglas) y `tests/viajes-dom.test.js` (elegir, en los dos estados; necesita jsdom).

## Tarjetas de destino (08/11/2026)

Ronda 8 (`~/lausof/web/rondas-2026-11-07/`). Las tarjetas de los hubs
(`<article class="card circuito">` en turismo EN/PT y viajes
internacionales ES/EN) siguen el patrón de las tarjetas de Norte Travel:
foto, una etiqueta corta, el título, una línea y «Ver el viaje a … →» (o
«Consultar … →» cuando el destino no tiene página, como Iruya).

```bash
node scripts/tarjetas.mjs              # escribe etiquetas y enlaces; después: node scripts/prefill.mjs
node scripts/tarjetas.mjs --comprobar  # sale con 1 si algo no coincide
```

- **La etiqueta nunca es un dato nuevo**: en `scripts/tarjetas-datos.mjs`
  cada una nombra su fuente, la duración de «Datos del viaje» de la página de
  destino (`viaje-datos.mjs`) o la descripción de la misma tarjeta. Si la
  fuente deja de decirlo, `--comprobar` y `tests/tarjetas.test.js` fallan. En
  portugués, si el destino sólo tiene página en español, la etiqueta traduce
  esa fuente. Sin precios ni «desde».
- **Sólo escribe** la `<span class="tag">` antes del `<h3>` y el texto del
  `.ruta-link` (o el enlace entero si falta). La foto, el título, la
  descripción y las zonas TIENDA no se tocan; el href de un enlace que ya
  existe tampoco (sus renglones los pone `prefill.mjs`).
- **La vitrina**: la cantidad de tarjetas, el `<h2>`, la bajada y un
  `<a class="ruta-link"` en cada tarjeta siguen como pide `ponerZonas`; la
  zona «hub» va antes del enlace (test).
- **Tarjeta nueva en un hub**: su renglón en `tarjetas-datos.mjs`, en el mismo
  orden que en la página; el test exige que toda página con tarjetas de
  destino esté en los datos.

## Títulos y descripciones (08/11/2026)

Ronda 9 (`~/lausof/web/rondas-2026-11-07/`). El `<title>` y la meta
description de las 82 páginas salen de `scripts/metadatos-datos.mjs`, y
`scripts/metadatos.mjs` escribe también sus copias: `og:title`,
`og:description` y el `name`/`description` del nodo `WebPage` del JSON-LD.

```bash
node scripts/metadatos.mjs              # escribe las páginas
node scripts/metadatos.mjs --comprobar  # sale con 1 si algo no coincide o pasa del límite
```

- **Límites**: título hasta 65 caracteres y descripción hasta 160 (contados
  como quedan escritos en la página). Sólo las 3 portadas pasan de 65, en
  `LARGOS`, porque llevan los cinco servicios de la decisión del 03/11.
- **Forma**: la frase ganada primero y « | Lausof» al final; en español y
  portugués, mayúscula sólo al empezar y en los nombres propios. La
  descripción no repite «Cotizá por WhatsApp» (están los botones).
- **Cambiar un título**: en los datos, correr el script y, si la página está
  en el mapa de `tests/paginas.test.js`, actualizarlo ahí a conciencia.
- Tests: `tests/metadatos.test.js` (al día, límites, títulos únicos y un
  control en rojo).

## Vitrina: precios por personas y «Reservar» (sólo en la demo, 06/11/2026)

Diseño, textos y contratos en `~/lausof/web/demo-reservas-2026-11-06/` (3a, revisado por 3c «Personas»; la moneda, por 3e-diseno-mercado.md §5 A, sólo pesos, que reemplaza a 3d; 4-textos; `7-contrato-overlay.md`, con los campos del catálogo que se leen; Apacheta: `~/lausof/software/requirements/fleet/handoffs/asistente-demo-plan-0611.md` §3 y `demo-reserva-por-personas-0611.md`).

- **Apagada en producción.** `scripts/entorno.mjs` → `tienda.activa = false`: ninguna página del repo lleva la vitrina ni sus zonas. Se enciende sólo en la copia de la demo: `scripts/demo.mjs armar` (O4) llama a `generarTienda({ raiz, perfil, enlaces })` de `scripts/tienda.mjs` (`enlaces` = los del catálogo, que `armar` pide porque el generador no usa la red), que marca en cada página sus zonas `<!-- GENERADO:TIENDA <nombre> -->` y escribe sólo dentro.
- **Cómo se ve.** Cada bloque «Precios y reserva» lleva un contador «Personas − 2 +»; cada tarjeta muestra **un** total para esa cantidad, en pesos («Para 1 a 4 personas · ARS {total}», el texto del catálogo tal cual), su neto y la línea por persona (S1). **Sólo pesos** (Lautaro 06/11, D13; 3e §5 A): sin «Ver en», sin «Aprox.», sin nota del cambio; Mercado Pago cobra ARS y el banco de la tarjeta convierte. El vehículo es información («En 4x4 con chofer.»), nunca una elección. Más personas que el vehículo más grande: «Pedir presupuesto» con la cantidad. El hub de turismo tiene un contador para sus seis tarjetas. El HTML trae el contador inerte sobre un esqueleto del mismo alto (la zona de precio, 118 px), así nada se corre al llegar los precios.
- **Web no guarda, calcula, divide ni convierte precios.** `js/tienda.js` lee `GET {sitio}/api/publico/lausof/catalogo` en el navegador, después del `load` (para no correr el LCP), y elige cuál de los `precio.tramos[]` mostrar según el contador; imprime `total_texto`, `neto_texto` y `por_persona_texto[n]` tal como llegan. Si el catálogo trae `monedas` o `aprox`, se ignoran (`tests/tienda.test.js`, la guardia «sólo pesos»). Tramos con huecos o sin neto: sin montos (falla cerrado). Sin el visto de `js/precios-host.js` no muestra montos. Si el catálogo no responde (o no hay JavaScript, por `<noscript>`), o llega sin montos: el aviso y WhatsApp, también en el hub de turismo, donde las tarjetas siguen. El catálogo se pide con `?idioma=` de la página: nombres y vehículos llegan en ese idioma.
- **«Reservar»** (y «Pedir presupuesto») va a la dirección que manda el catálogo en `servicios[].reservar` (mismo origen que SITIO), en la misma pestaña, con `pasajeros=<n>&idioma=…&desde=<página>` y sin `moneda`. En un viaje que se vende de las dos formas suma `forma=compartido|privado`, la del precio que se ve (sin ella la página de reserva abre en Compartido), y si el visitante eligió día, `fecha=AAAA-MM-DD`. Con `reservar: null` (así desde el 18/11, pedido de Apacheta: la compra todavía no existe) abre el chat: el WhatsApp de la página con `data-asistente-abrir`; sin chat, WhatsApp. **Web nunca arma una dirección de Apacheta** (`/reservar?servicio=<clave>` o `/cancelar` terminaban en su pantalla de ingreso).
- **Lo que el chat sabe de la tarjeta** (contrato vitrina → chat v1 de Apacheta, `~/lausof/software/requirements/fleet/handoffs/contrato-vitrina-chat-2411.md` §1, 25/11): cada enlace con `data-asistente-abrir` lleva `data-asistente-v="1"`, `data-asistente-servicio` = la `clave` de ese servicio tal como llega en el catálogo (su `id` si no trae clave; nunca una lista escrita), `data-asistente-pasajeros` = el número del contador, sólo si el bloque muestra el contador (se actualiza en cada cambio: su `boton.js` lee los atributos al hacer clic), y `data-asistente-idioma` = el idioma de la página. Nunca `data-asistente-fecha` (la vitrina no elige día), ni precio, nombre o datos de la persona; `desde` lo pone su `boton.js`. El renglón «¿Otro recorrido?» lleva sólo `v` e `idioma`. Pruebas: `tests/tienda.test.js` y `tests/tienda-dom.test.js` («chat con contexto»).
- **«Botón de arrepentimiento»** del pie (todas las páginas): a `enlaces.cancelar` del catálogo, que lee `armar`; con `null` (hoy), el pie no lo lleva.
- **Lo que se recuerda** (en try/catch; si el navegador no deja, 2 personas): las personas en `sessionStorage` `lausof.personas`. Nada más: ni moneda ni `lausof.moneda`.
- **Qué ofrece cada página:** `scripts/tienda-mapa.mjs` (claves del tarifario v2, el más pedido primero; `tramos: 'primero'` en la página de la 4x4). El título del bloque es el nombre corto de la página (sus migas; sin migas, su `<h1>`), fijo; una página puede fijarlo con `titulo` en el mapa: la 4x4 dice «4x4 con chofer» / «4x4 with a driver» y no «Camionetas 4x4», porque el turista siempre va con chofer. **Textos:** `scripts/tienda-textos.mjs` (ids de 4-textos, revisión 4b). **Estilos:** `css/tienda.css`, que la zona `estilos` pide con un `<link>` y `?v=` = hash del archivo (antes en línea: turismo pasaba la primera ventana TCP). **Scripts:** la zona `scripts` pide `js/precios-host.js`, `js/tienda.js` y el `boton.js` del chat recién con el `load`, para no competir con la foto del encabezado.
- **Decisiones abiertas con Lautaro** (barra EN, eventos con el por día, S1 por persona `porPersona: 'demo'`, etiqueta del arrepentimiento en EN/PT, leyenda del neto, idiomas): `scripts/tienda-elecciones.mjs`, una línea cada una, o `perfil.tienda.elecciones`. `porPersona: 'demo'` nunca la enciende con el perfil de producción: eso pide `'siempre'`, con su sí.
- **Mirarla en local** sobre una copia (nunca sobre el repo; rehúsa una carpeta con `.git`): `node scripts/tienda.mjs --raiz <copia> --sitio http://127.0.0.1:<puerto>`, con un catálogo de prueba servido en `<puerto>/api/publico/lausof/catalogo` con CORS (el de los tests: `tests/tienda-catalogo-demo.json`, con tramos; guarda `monedas` y `aprox` a propósito, para que la guardia «sólo pesos» pruebe que se ignoran).
- **Tests:** `tests/tienda.test.js` (el generador y el núcleo puro, sin red ni navegador) y `tests/tienda-dom.test.js` (el contador, la región viva y lo guardado, en jsdom con un reloj propio). jsdom es la única dependencia del repo, sólo de desarrollo: `pnpm install` una vez por árbol (el gate de la caja lo instala solo).

## La copia con las reservas de producción de Foursa (28/12/2026)

El sitio de la copia (`lausof-demo-uvhgjf`, el mismo de la demo, con su llave y su noindex) muestra uno de dos perfiles de `scripts/entorno.mjs`: `demo` (la demo de Apacheta, precios de prueba) o `foursa` (la página pública de Foursa en Apacheta de producción, precios reales). Lo que sale sin decir nada es `COPIA_VIGENTE`, hoy `foursa`: las órdenes de siempre (`demo.mjs publicar` y `comprobar`, detrás de cada deploy) publican y miran esa. www.lausof.com no cambia: `produccion.tienda.activa` sigue en `false`.

- **Precios en vivo, sin rearmar.** La vitrina pide `/api/publico/foursa/catalogo` a la dirección de la copia y lo contesta `demo/catalogo.mjs`, una edge function detrás de la puerta. Lee una sola dirección de Apacheta, sólo `idioma=es|en|pt`, y guarda cada respuesta buena 5 minutos para todos (Cache API de Netlify, por región): la página pública de Apacheta admite 60 aperturas cada 10 minutos por conexión. Si una lectura falla (429, 500, demora, catálogo de prueba o de otra empresa) sirve la última buena de la misma versión de precios, hasta 24 horas; pasado eso, o sin nada guardado, la lista del armado sin montos: «Reservar» queda en cada tarjeta. Un almacén colgado no retiene la respuesta: cada lectura tiene medio segundo y las escrituras terminan después de responder. La cabecera `X-Catalogo` dice cuál de las cinco respuestas es (`vivo`, `guardado`, `anterior`, `sin-montos`, `respaldo`). **Comprobar que son los mismos:** `node scripts/demo.mjs precios` (tres líneas VERDE, precio por precio, es/en/pt; ante una diferencia espera 6 minutos y mira de nuevo). Pruebas: `tests/catalogo-copia.test.js`.
- **Volver a la demo:** `COPIA_VIGENTE = 'demo'` (o `--perfil demo` una vez) y publicar. **Volver al deploy anterior sin publicar:** la orden `restoreSiteDeploy` que `publicar` imprime antes de subir (siempre al último deploy de la demo, `DEPLOY_DE_LA_DEMO`).
- **Apagado, cada cosa con su renglón en `PERFILES.foursa.tienda`:** `clave` (chat), `consultar` (servicios sin precio ni compra, con «Consultar por WhatsApp»).
- **Los precios son de Foursa; las reservas las recibe otra empresa, de demostración.** `reservas` en `PERFILES.foursa.tienda` es el único lugar con su nombre, la dirección de su catálogo y la tabla servicio → dirección de «Reservar». `demo/catalogo.mjs` cambia la dirección de cada servicio al responder; uno que no esté en la tabla queda sin compra (WhatsApp), nunca en Foursa. G7 no deja publicar si un servicio con precio no tiene dirección, si una sale de esa empresa o si algo manda a `/foursa/`. `demo.mjs precios` compara además su catálogo con el de Foursa, precio y dirección.
- **«Botón de arrepentimiento»:** `arrepentimiento` lleva la dirección, en la empresa de las reservas; vacío, el pie no lo lleva. El nombre va en castellano en los tres idiomas, con una aclaración corta en inglés y portugués.
- **Volver de la reserva:** «Reservar» manda `desde`, la dirección de la página sin la llave (`volver: true`). El origen de la copia tiene que estar en la lista de sitios de la empresa que recibe las reservas, en Apacheta; si se saca de ahí, `volver: false` y publicar. Quien vuelve entra sin la llave: su cookie de la puerta es `SameSite=Lax`.
- **Sin chat no se lo nombra:** la respuesta de «¿Cuánto cuesta?» queda como en producción (O11 no corre), salvo en las tres páginas de Salta a San Pedro de Atacama, que remiten a la tarjeta (`UNIDADES` en `scripts/tienda-mapa.mjs`), y la tarjeta del tren no lleva su línea.
- **Guardias.** La demo conserva todas las suyas. Con `preciosReales`, G7 sólo acepta la empresa `foursa` y los dos hosts de producción de Apacheta (escritos en `DESTINO_REAL`, no leídos del perfil), la función del catálogo tal como está en el repo y ningún reenvío; G6 pide noindex y puerta, y rehúsa la franja, «[Demo]» y el chip de prueba, que serían falsos; `js/precios-host.js` (G10) y C4 rehúsan un catálogo `"demo": true`. Un rojo por cada una en `tests/demo.test.js`, `tests/entorno.test.js` y `tests/tienda-dom.test.js`.
- El repo es público: ningún precio real entra en un commit, un test ni un fixture.

## Cabeceras de seguridad

El bloque `/*` de `_headers` manda en todas las páginas `X-Content-Type-Options:
nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, un
`Permissions-Policy` que niega cámara, micrófono, ubicación, pagos y sensores, y
`Content-Security-Policy: frame-ancestors 'self'` (nadie enmarca el sitio). HSTS
lo pone Netlify solo.

La política de contenido completa va como `Content-Security-Policy-Report-Only`:
no bloquea nada, sólo avisa en la consola con "[Report Only]". No se aplica
todavía porque GA4 con funciones de anuncios pide un dominio `google.<TLD>`
por país y uno que falte cortaría la medición sin que nadie lo vea. Para
aplicarla: revisar en producción la consola de varias páginas (y un clic en
WhatsApp) sin avisos, y mover la línea a `Content-Security-Policy`. Si una
página empieza a cargar algo de otro dominio (una fuente, un mapa, un video),
`tests/cabeceras.test.js` corta hasta que se lo sume a la política. Después de
cada deploy que toque `_headers`: `curl -sI https://www.lausof.com/turismo.html`.

## Cómo verlo en local

Servirlo (abrirlo con doble click ya no sirve: las rutas son desde la raíz y
`file://` no tiene raíz):

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

## Pendientes

El sitio ya está online, así que nada de esto va al HTML hasta tenerlo
confirmado: mejor que falte un dato a que figure uno equivocado.

Cada pendiente está marcado en el HTML con un comentario `PENDIENTE:` en el
lugar exacto donde entra el dato. Se pueden buscar todos con
`grep -n PENDIENTE index.html`.

El **16/08** Lautaro confirmó una tanda de datos y esas afirmaciones ya están
publicadas: habilitaciones CNRT y AMT vigentes, seguro de carga y pasajeros
vigente, agencia de turismo habilitada, registro de temperatura durante el
viaje, psicofísicos y ART de los choferes al día, GPS en las unidades en
servicio, más de una década de trabajo en la Puna y los 120.000 km de la
ML350 (vendida: salió del sitio el 04/12/2026). (La capacidad de carga de 7,5 toneladas era del camión plancha, el
Accelo 1016, vendido: salió del sitio el 04/11/2026.) De todo eso siguen
faltando los números (CNRT, AMT, legajo de la agencia) y el nombre de la
aseguradora, que son lo único que se publica cuando lleguen.

**10/10/2026 (BUILD-BRIEF de Lautaro):** se quedan en el sitio las
afirmaciones que el cliente busca para reservar, aunque el papel esté en
trámite: atención las 24 hs, agencia de turismo habilitada,
habilitación AMT como afirmación general (nunca su número de permiso ni de
expediente) y viajes al exterior (Chile, Bolivia y otros destinos). Las
vigila `tests/contenido.test.js`.

Papeles y habilitaciones:

- [ ] **N° de habilitación CNRT y N° de habilitación AMT**. Que las dos están
      vigentes lo confirmó Lautaro el 16/08 y ya figura en la franja y en la
      tarjeta de personal; falta el número de cada una para poder publicarlo
- [ ] **N° de legajo de la agencia de turismo**. Que está habilitada ya figura en
      la tarjeta de turismo; falta el legajo
- [ ] **Aseguradora**: qué compañía y qué cubre (RC, carga, pasajeros). El seguro
      vigente ya figura en la franja y en Seguridad, pero sin nombre de compañía
- [ ] **Condición frente al IVA** (¿Responsable Inscripto?) → datos para proveedores
- [ ] **Razón social exacta como figura en el registro**: aparece como "LAUSOF
      TRANSPORTES..." en distintas fuentes, así que hasta que papá la confirme
      letra por letra va sólo "Lausof S.R.L.", que sí está confirmado → datos
      para proveedores y ficha de Google. El CUIT (30-71146774-9) ya está

Contacto:

- [x] **Atención las 24 hs**: era la guardia de auxilio, confirmada por la familia
      el 10/10/2026 (BUILD-BRIEF); desde el 04/11/2026, sin grúa, figura como
      atención de la empresa en el pie de las portadas y en el JSON-LD
- [ ] **Horarios de atención** de oficina, si se quieren publicar aparte
- [ ] **Dirección**: Junín 1334 y Siria 1333 son dos. ¿Cuál puede visitar un
      cliente? Y en las facturas figura una tercera (Los Perales 22): hay que
      saber cuál va en el sitio y cuál en los datos fiscales
- [ ] **Perfil de Google de la empresa**: el enlace, para poner "Ver las reseñas
      en Google" debajo de los testimonios. Es lo que prueba que son reales
- [ ] ¿Los **tres teléfonos** del pie siguen activos y quién atiende cada uno?
      (El WhatsApp de ventas ya está resuelto: 387 509-2489, sólo mensajes)

Servicios y capacidades:

- [ ] **Depósito**: metros disponibles para alquilar, y si la cámara frigorífica
      está funcionando hoy
- [ ] **Cantidad de teléfonos satelitales**: es un dato interno y **no se
      publica** — el sitio dice que hay teléfono satelital a bordo en los
      servicios de altura, nunca cuántos. Sirve para saber a cuántos servicios
      simultáneos se puede responder
- [ ] **Turismo**: ¿se trabaja con guías propios, de la agencia, o sólo la unidad
      con chofer? Con eso vuelve el "con o sin guía" del primer renglón
- [ ] **Año de fundación** → sección Nosotros
- [ ] **Carpeta de presentación** de la empresa en PDF: ¿existe?

Fotos que faltan (para Sofi):

- [ ] **Galpón y cámara frigorífica** — no hay ninguna, y es un servicio que
      queremos vender
- [ ] **Taller** — hay una sola foto para una tarjeta entera

Del lado técnico:

- [ ] DNS: apuntar `lausof.com` acá (ver más abajo — ojo con el mail)
- [ ] Reclamar y completar el **perfil de Google de la empresa**. Para las
      búsquedas locales rinde más que cualquier cambio del sitio

## Publicación

**Producción nunca se publica desde la raíz del repo.** Se publica una
exportación armada con una lista de permitidos (`scripts/publicacion.mjs`):
`git archive` del sha con sólo las páginas `.html` (raíz, `en/`, `pt/`),
`css/*.css`, `js/*.js`, las fotos de `assets/` que alguna página nombra, `robots.txt`, `sitemap.xml`,
`_headers`, `_redirects`, el archivo de la clave de IndexNow y `.well-known/`,
en una carpeta nueva fuera del repo. Todo lo demás (`README.md`, `CLAUDE.md`,
`package.json`, `scripts/`, `tests/`, `demo/`, `e2e/`, `assets/fotos/biblioteca.json`)
no se sube, así que no se sirve en ninguna grafía.

**Una foto que ninguna página muestra no se publica** (28/12/2026, `fotosSinUso`):
queda en el repo, pero su URL directa da 404. Se decide sola en cada exportación:
basta con que un `.html`, `.css`, `.js` o el sitemap nombre el archivo (un
comentario del HTML no cuenta). Los `.jpg` originales tampoco salen, salvo los
`og-*`. Los logos y favicons salen siempre. Una foto que un script arme por
partes (`base + '-400w.webp'`) no se detecta: hay que nombrarla entera en algún lado.

Por qué (06/11/2026, `~/lausof/web/demo-reservas-2026-11-06/8-auditoria-entorno.md`):
con `--dir .` se subía todo. Netlify guarda y sirve los archivos en minúsculas,
pero las reglas `404!` de `_redirects` distinguen mayúsculas (docs.netlify.com,
«Paths are case-sensitive»), así que `/README.md` daba 404 y `/Readme.md`,
`/Scripts/menu.mjs`, `/Tests/util.js` y `/Package.json` daban 200. Las reglas
`404!` para los internos de la raíz siguen en `_redirects` (`tests/seo.test.js`)
como segunda capa, pero lo que protege es la exportación.

```bash
node scripts/publicacion.mjs exportar --sha <sha40> --salida <carpeta nueva>   # sólo arma y revisa
node scripts/publicacion.mjs publicar --sha <sha40>                            # arma, revisa y sube a producción
node scripts/publicacion.mjs comprobar                                         # lista del deploy en vivo + sondas 404
```

- `exportar` y `publicar` revisan la carpeta antes de subir: ningún archivo
  fuera de la lista, nada de `.md`, `scripts/`, `tests/`, `demo/`, `package*.json`
  ni archivos con punto, y cada `href`/`src`/`srcset`/`url()` interno de las
  páginas y hojas resuelve a un archivo exportado (o a una regla de
  `_redirects` que no sea `404!`). Si un archivo nuevo que el sitio necesita
  no está en la lista, la revisión lo dice: se suma a `PERMITIDOS` en el mismo
  commit, nunca se vuelve a `--dir .`.
- `publicar` primero trae `origin/rediseno-agosto-2026` (`git fetch`, por si
  se empujó desde otro clon) y exige árbol limpio, HEAD = sha y sha = punta de
  `origin/rediseno-agosto-2026` (`motivosParaNoPublicar`, con un control en
  rojo por motivo en `tests/publicacion.test.js`). Por eso el sha se empuja
  antes de publicar. Sube con
  `netlify-cli deploy --prod --no-build --dir <exportación> --site 0abef4b8-…`
  y al terminar, bien o mal, borra la exportación que creó (`--conservar` para
  dejarla; la de `--salida` queda). `demo.mjs publicar` hace lo mismo con su armado.
- `comprobar` lee la lista de archivos del deploy publicado por la API de
  Netlify (en minúsculas) y pide varias grafías de rutas internas: todo tiene
  que ser permitido y 404.
- La demo usa la misma lista (`scripts/demo.mjs`, guardia G13): arma con el
  árbol completo porque el manifiesto lo necesita, y antes de subir poda todo
  lo que no está permitido, salvo `version-demo.json`.
- Guardias: `tests/publicacion.test.js` (lista, exportación real con git,
  enlaces de las 77 páginas, lista en vivo, motivos de `publicar`) y G5 de
  `tests/entorno.test.js`.
- Cada `.html` exportado tiene que estar en `sitemap.xml` o en
  `PAGINAS_FUERA_DEL_SITEMAP` (hoy las dos 404, el aviso de privacidad en sus
  tres idiomas y la verificación de Search Console; la misma lista, sin la
  verificación, es `noIndexables` de `tests/util.js`). Una página interna con forma de página (una revisión en
  la raíz, una nota en `en/`) no sale. Una página pública nueva entra al
  sitemap en el mismo commit; si no se indexa, a esa lista. `comprobar` hace
  la misma revisión contra el sitemap que se sirve, y la demo (que no lleva
  sitemap) contra el de producción.
- Los deploys viejos de Netlify (`<id>--lausof.netlify.app`) siguen sirviendo lo
  que se subió con `--dir .` hasta el 06/11/2026; borrarlos es decisión de Lautaro.

### El orden de cada deploy a producción (y la demo detrás)

Siempre en este orden, desde un worktree limpio con HEAD = el sha a publicar.
`publicar` exige que el sha ya sea la punta de `origin/rediseno-agosto-2026`,
así que el push va antes y no después:

1. **Merge**: el trabajo entra a `rediseno-agosto-2026` (merge o avance
   rápido) en el worktree del integrador; `<sha40>` es esa punta. Si el
   deploy cambia lo que dice el aviso de privacidad (o lo publica por
   primera vez), el último commit es `node scripts/privacidad.mjs vigencia`
   (hoy en Salta en las tres páginas): `publicar` lo exige (sección «Aviso de
   privacidad»).
2. **Gate**: `~/.lausof-fleet/remote-gate.sh --tier integrator --require-clean --no-db <worktree> -- npm test`
   en verde sobre ese sha.
3. **Push**: `git push origin rediseno-agosto-2026` (sólo avance rápido, nunca
   force).
4. **Publicar**: `node scripts/publicacion.mjs publicar --sha <sha40>`
   (exportación permitida + deploy a producción con el título
   `rediseno-agosto-2026 <sha40>`). Nunca `--dir .`.
5. **Comprobar**: `node scripts/publicacion.mjs comprobar` (dos líneas VERDE al
   bloque del deploy). Después, IndexNow, como dice la sección siguiente.
6. **Demo publicar**: `node scripts/demo.mjs publicar --sha <sha40>`: la demo
   de la vitrina (excepción de Lautaro del 06/11, ver `CLAUDE.md`) toma el
   mismo sha más su manifiesto y se sube a su propio sitio de Netlify.
7. **Demo comprobar**: `node scripts/demo.mjs comprobar --sha <sha40>`: una
   línea VERDE/ROJO por control (producción = sha, demo = producción +
   manifiesto, cabeceras en vivo, catálogo de la demo de Apacheta). Sus líneas
   van al bloque del deploy en `WEB-LANE-HANDOFF.md`.

Si 4 rehúsa, no se sube nada; se corrige el motivo y se vuelve a 4. Si 6 o 7
salen en rojo, producción queda como está: se anota «demo atrasada en <sha>:
<motivo>» en `WEB-LANE-HANDOFF.md` y una lane nueva lo arregla.

Nunca hay `netlify/` ni `netlify.toml` en la raíz del repo: el CLI empaquetaría
una edge function también en el deploy de producción (netlify/cli #7933). La
puerta de la demo vive en `demo/llave.mjs` y sólo `armar` la pone al lado de la
salida. `tests/entorno.test.js` (G5) lo frena.

### Antes de cada commit que toque páginas: `lastmod` desde git

El `<lastmod>` de cada URL de `sitemap.xml` es la fecha (hora de Salta) del
último commit que tocó su archivo `.html`. No se escribe a mano:

```bash
node scripts/lastmod.mjs              # reescribe los <lastmod>; sitemap.xml entra en el mismo commit
node scripts/lastmod.mjs --comprobar  # no escribe nada; sale con 1 si alguno no coincide con git
```

- Un archivo con cambios sin commitear cuenta como "hoy"; uno limpio, la
  fecha de autor de su último commit (un rebase no la mueve).
- El script no toca el `dateModified` del JSON-LD ni la línea visible
  "Actualizado el …": esa es la fecha en que se revisó el contenido y la
  cambia quien lo revisa. Los tests piden que esas dos coincidan entre sí y
  que el `lastmod` no sea anterior.
- `tests/lastmod.test.js` falla si un `<lastmod>` no coincide con git. Una
  página nueva sólo necesita su `<url>` en el sitemap; la fecha la pone el
  script.
- Por qué: Google usa el `lastmod` sólo si es consistente y verificable
  contra la última modificación de la página
  (https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap,
  leída el 13/10/2026), y `scripts/indexnow.mjs` elige qué avisar con esos
  mismos valores.

### Después de cada deploy: avisar a Bing con IndexNow

IndexNow es el protocolo con el que Bing (y Yandex, Seznam, Naver, Yep...)
se enteran enseguida de qué páginas son nuevas o cambiaron, sin esperar a que
el rastreador pase. Google no lo usa: para Google sigue valiendo el sitemap
y Search Console. Fuentes: https://www.indexnow.org/documentation y
https://www.bing.com/indexnow/getstarted (leídas el 10/10/2026).

- **Clave:** `d1eb0835b80b7ebe76ad80c22dc86589`, publicada en
  https://www.lausof.com/d1eb0835b80b7ebe76ad80c22dc86589.txt (opción 1 del
  protocolo: archivo en la raíz, cubre todo el host). No es secreta. No se
  borra ni se renombra: sin ese archivo cada aviso da 403.
- **Cuándo:** después de cada deploy a producción que agregue páginas o les
  cambie el `<lastmod>` en `sitemap.xml`. Sólo lo que cambió: Bing pide no
  reenviar URLs viejas que no cambiaron.
- **Cómo** (desde la carpeta del sitio, ya desplegado):

  ```bash
  # Lo normal: lo que cambió en el sitemap desde el commit del deploy anterior
  node scripts/indexnow.mjs --desde <sha del deploy anterior> --prueba   # mira la lista
  node scripts/indexnow.mjs --desde <sha del deploy anterior>            # envía
  # Alternativa por fecha de lastmod
  node scripts/indexnow.mjs --desde 2026-10-10
  # Todas las URLs (sólo la primera vez o con el sitio rehecho)
  node scripts/indexnow.mjs --todas
  ```

  El script compara los `<lastmod>`, que salen de git (`scripts/lastmod.mjs`),
  y con `--desde <sha>` suma las páginas cuyo archivo cambió desde ese commit.
  Si el sitemap no coincide con git, corta antes de enviar y pide correr
  `node scripts/lastmod.mjs`. Antes de enviar comprueba que el
  archivo de la clave esté en vivo; después imprime el código HTTP:
  **200 o 202 = recibido** (202: clave todavía en validación). 403 = clave no
  publicada, 422 = URL de otro host, 429 = demasiados pedidos (esperar, no
  reintentar en loop). Sale con código 1 si no fue 200/202.
- **Dónde mirar el resultado:** Bing Webmaster Tools → IndexNow. Que llegue el
  aviso no garantiza que la página se indexe.
- Tests: `tests/indexnow.test.js` (formato de la clave, archivo en la raíz,
  ninguna regla de `_redirects` lo tapa, selección de URLs y pedido).

El dominio `lausof.com` ya existe (hoy apunta a Wix). Plan:

1. Subir este repo a GitHub y activar **GitHub Pages** (o conectar a **Netlify/Cloudflare Pages**) — hosting gratuito.
2. Probar en la URL provisoria (`*.github.io` / `*.netlify.app`).
3. Con el OK de la familia, apuntar el DNS de `lausof.com` al nuevo hosting (requiere acceso al registrador del dominio).

## Aviso de privacidad

`/privacidad.html`, `/en/privacy.html` y `/pt/privacidade.html` (Ley 25.326
art. 6, versión corta del 06/11/2026; diseño, textos y auditoría en
`~/lausof/web/privacidad-2026-11-05/`). Cuatro apartados: responsable (con el
domicilio legal, `DOMICILIO_LEGAL` de `scripts/empresa.mjs`), datos y para
qué, quién los recibe (Google, Netlify, Apacheta por su marca y sin enlace,
y derechos con la leyenda de la Res. AAIP 14/2018.
- **Dice sólo lo que el sitio tiene** (auditoría B1 de
  `7-auditoria-build.md`). Las frases del asistente, la reserva en línea y
  Mercado Pago viven en `TEXTOS` de `scripts/privacidad.mjs` y se escriben en
  las zonas `<!-- GENERADO:AVISO consultas|apacheta|pago -->` según
  `PERFILES.produccion.tienda.activa` (hoy `false`: el texto P1, Apacheta
  «recibe, por cuenta de Lausof, los correos» y sin Mercado Pago).
  `node scripts/privacidad.mjs` las escribe, `--comprobar` sale con 1 si no
  coinciden. El release que enciende la vitrina pone la llave en `true`,
  corre el script y la fecha en el mismo commit; `tests/privacidad.test.js`
  falla si las frases aparecen con la llave apagada o faltan con la llave
  encendida. La demo las enciende con O13 (`scripts/demo.mjs`, guardia G14).
- No se indexan: `noindex,follow`, fuera del sitemap y de IndexNow, sin
  hreflang, canónica ni Open Graph. Se llega desde el pie de todas las
  páginas. Para que producción las publique están en
  `PAGINAS_FUERA_DEL_SITEMAP`.
- Los enlaces de idioma (barra y pie) van entre los tres avisos (`privadas`
  en `tests/util.js`).
- **«Vigente desde» es el día en que el texto se publica** (auditoría B2).
  No se escribe a mano: `node scripts/privacidad.mjs vigencia` pone hoy en
  Salta en las tres páginas, cada una en su formato (`--fecha AAAA-MM-DD`
  para otro día), y va en el commit que se publica. `publicacion.mjs publicar`
  lee los tres avisos en www.lausof.com y rehúsa si el texto (sin la línea de
  la fecha) difiere del publicado, o la página todavía no está, y la fecha no
  es hoy en Salta; también si la fecha cambia sin que cambie el texto o si
  los tres idiomas no dicen el mismo día. Sin poder leer lo publicado (red,
  un estado que no es 200 ni 404) no publica. Si `publicar` corre después de
  la medianoche de Salta, se vuelve a correr `vigencia`, gate, push y
  `publicar`.
- La forma del aviso (apartados, leyenda, responsable, que no se indexe, el
  acople con la vitrina y las tres fechas iguales) la vigila
  `tests/privacidad.test.js`.
