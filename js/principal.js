/* Páginas principales: lo que se mueve (diseño del 31/12/2026).

   La cargan sólo las páginas con el diseño nuevo, con css/principal.css. Sin
   este archivo la página está completa: se ven todas las tarjetas y cada
   «Consultar» abre WhatsApp con el nombre del viaje ya escrito.

   Qué hace:
   - Personas: cada `.personas` muestra el mismo número. Al cambiarlo, cada
     tarjeta dice para cuántas personas es y en qué vehículo ([data-p]).
   - Mensajes de WhatsApp: completa los renglones «Personas:» (o «Pasajeros:»)
     y «Fecha:» del texto que cada enlace ya trae escrito en el HTML. El texto
     vive en el HTML; acá no hay ninguno. Si la página cambia el viaje elegido,
     pone el texto nuevo en `data-mensaje` del enlace y avisa con
     `lausof:mensaje`.
   - Filtros por tipo de viaje ([data-filtro], section[data-grupo]) y por zona
     ([data-filtro-zona], .tarjeta[data-zona]).
   - Un enlace a un viaje que el filtro escondió, o a una sección plegada, la
     muestra.
   - Al pasar por un renglón, se enciende su ruta en el mapa de al lado.

   El número de personas se guarda en la sesión con la misma clave que
   js/tienda.js y se avisa con el evento `lausof:personas`.

   No lee ni manda datos, y nunca muestra un precio. */
(function (raiz) {
  'use strict';

  var MAXIMO = 60;
  var POR_DEFECTO = 2;
  var CLAVE = 'lausof.personas';

  /* ---- reglas puras (tests/principal.test.js) ---- */

  /** Para cuántas personas es el viaje y en qué vehículo van. */
  function grupoDe(n) {
    if (n > 19) return { quien: 'Para ' + n + ' personas', vehiculo: 'Viaje a medida' };
    if (n > 4) return { quien: '5 a 19 personas, con chofer', vehiculo: 'Combi' };
    return { quien: '1 a 4 personas, con chofer', vehiculo: 'Camioneta 4x4' };
  }

  /** «2027-02-08» → «08/02/2027»; sin fecha, ''. */
  function fechaCorta(valor) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }

  /** El mensaje con sus renglones de personas y fecha completos. Un dato vacío deja el renglón como estaba. */
  function completar(texto, datos) {
    return texto.split('\n').map(function (renglon) {
      if (datos.personas && /^(Personas|Pasajeros):/.test(renglon)) return renglon.split(':')[0] + ': ' + datos.personas;
      if (datos.fecha && /^Fecha:/.test(renglon)) return 'Fecha: ' + datos.fecha;
      return renglon;
    }).join('\n');
  }

  /** El enlace wa.me con el mensaje completo, o el mismo si no trae texto. */
  function enlaceCompleto(href, datos) {
    var i = href.indexOf('?text=');
    if (i < 0) return href;
    return href.slice(0, i + 6) + encodeURIComponent(completar(decodeURIComponent(href.slice(i + 6)), datos));
  }

  /** ¿Una tarjeta entra en lo elegido? `zonas`: su data-zona, separadas por espacio. */
  function entra(grupo, zonas, filtro) {
    return (filtro.grupo === 'todos' || filtro.grupo === grupo)
      && (filtro.zona === 'todas' || String(zonas || '').split(' ').indexOf(filtro.zona) >= 0);
  }

  function personasValidas(valor) {
    var n = Number(valor);
    return Number.isInteger(n) && n >= 1 ? Math.min(n, MAXIMO) : null;
  }

  /* ---- la página ---- */

  function iniciar(doc, win) {
    var todos = function (sel, base) { return Array.prototype.slice.call((base || doc).querySelectorAll(sel)); };
    var guardado = null;
    try { guardado = win.sessionStorage.getItem(CLAVE); } catch (e) { /* modo privado */ }
    var personas = personasValidas(guardado) || POR_DEFECTO;
    var tocado = Boolean(personasValidas(guardado));   // el visitante eligió una cantidad
    var fecha = '';

    // Los WhatsApp de la página, con el enlace que trae el HTML.
    var enlaces = todos('a[href^="https://wa.me/"]').map(function (a) { return { a: a, href: a.getAttribute('href'), viaje: a.hasAttribute('data-viaje') }; });

    function pintarEnlaces() {
      enlaces.forEach(function (x) {
        var mensaje = x.a.getAttribute('data-mensaje');
        var base = mensaje ? x.href.split('?')[0] + '?text=' + encodeURIComponent(mensaje) : x.href;
        // En un viaje el contador está a la vista y manda. En los demás sólo va lo que el visitante eligió.
        x.a.setAttribute('href', enlaceCompleto(base, {
          personas: x.viaje || tocado ? personas : null,
          fecha: fecha || (x.viaje ? 'todavía sin fecha' : null)
        }));
      });
    }

    function pintarPersonas() {
      var g = grupoDe(personas);
      todos('.personas').forEach(function (p) {
        p.querySelector('output').textContent = personas;
        p.querySelector('[data-menos]').disabled = personas <= 1;
        p.querySelector('[data-mas]').disabled = personas >= MAXIMO;
      });
      todos('[data-p="quien"]').forEach(function (e) { e.textContent = g.quien; });
      todos('[data-p="vehiculo"]').forEach(function (e) { e.textContent = g.vehiculo; });
      pintarEnlaces();
    }

    todos('.personas').forEach(function (p) {
      p.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        personas = Math.min(MAXIMO, Math.max(1, personas + (b.hasAttribute('data-mas') ? 1 : -1)));
        tocado = true;
        try { win.sessionStorage.setItem(CLAVE, String(personas)); } catch (err) { /* sólo se pierde la comodidad */ }
        pintarPersonas();
        doc.dispatchEvent(new win.CustomEvent('lausof:personas', { detail: personas }));
      });
    });

    var fechas = todos('input[data-fecha]');
    var hoy = new Date();
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };
    fechas.forEach(function (campo) {
      campo.min = hoy.getFullYear() + '-' + dos(hoy.getMonth() + 1) + '-' + dos(hoy.getDate());
      campo.addEventListener('change', function () {
        fecha = fechaCorta(campo.value);
        fechas.forEach(function (otro) { otro.value = campo.value; });
        pintarEnlaces();
      });
    });
    doc.addEventListener('lausof:mensaje', pintarEnlaces);
    pintarPersonas();

    /* ---- filtros ---- */
    var filtro = { grupo: 'todos', zona: 'todas' };
    var grupos = todos('section[data-grupo]');
    var barra = doc.querySelector('.filtros');
    var lista = doc.querySelector('[data-lista]');

    function filtrar() {
      var total = 0;
      grupos.forEach(function (s) {
        var visibles = 0;
        todos('.tarjeta', s).forEach(function (t) {
          t.hidden = !entra(s.getAttribute('data-grupo'), t.getAttribute('data-zona'), filtro);
          if (!t.hidden) visibles += 1;
        });
        s.hidden = !visibles;
        total += visibles;
        todos('.grilla', s).forEach(function (g) { g.classList.toggle('es-filtrada', filtro.zona !== 'todas'); });
      });
      todos('[data-filtro]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filtro') === filtro.grupo)); });
      todos('[data-filtro-zona]').forEach(function (s) { s.value = filtro.zona; });
      todos('[data-cuenta]').forEach(function (e) { e.textContent = total === 1 ? '1 viaje' : total + ' viajes'; });
      todos('[data-vacio]').forEach(function (e) { e.hidden = total > 0; });
      doc.dispatchEvent(new win.CustomEvent('lausof:filtro'));   // js/mapas.js dibuja lo que reaparece
    }

    /** Con la barra ya pegada arriba, vuelve al principio de la lista. */
    function alPrincipio() {
      var arriba = doc.querySelector('header.topbar');
      if (!lista || !barra || !arriba) return;
      var alto = arriba.offsetHeight;
      if (barra.getBoundingClientRect().top <= alto + 1) win.scrollTo({ top: lista.getBoundingClientRect().top + win.scrollY - alto - barra.offsetHeight });
    }

    todos('[data-filtro]').forEach(function (b) {
      b.addEventListener('click', function () { filtro.grupo = b.getAttribute('data-filtro'); filtrar(); alPrincipio(); });
    });
    todos('[data-filtro-zona]').forEach(function (s) {
      s.addEventListener('change', function () { filtro.zona = s.value; filtrar(); });
    });
    function verTodo() { filtro.grupo = 'todos'; filtro.zona = 'todas'; filtrar(); }
    todos('[data-ver-todo]').forEach(function (b) { b.addEventListener('click', verTodo); });

    // En el teléfono la fila de filtros sigue hacia la derecha: la flecha la corre y se va al llegar al final.
    var fila = doc.querySelector('.filtros__lista');
    var sigue = doc.querySelector('.filtros__sigue');
    if (fila && sigue) {
      var ver = function () { sigue.hidden = fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - 4; };
      sigue.addEventListener('click', function () { fila.scrollBy({ left: fila.clientWidth * 0.7, behavior: 'smooth' }); });
      fila.addEventListener('scroll', ver, { passive: true });
      win.addEventListener('resize', ver);
      ver();
    }

    /* ---- anclas: nada queda escondido ---- */
    function mostrarDestino(hash) {
      var destino = hash && hash.length > 1 ? doc.getElementById(decodeURIComponent(hash.slice(1))) : null;
      if (!destino) return;
      if (destino.closest('[hidden]')) { verTodo(); destino.scrollIntoView(); }
      if (destino.tagName === 'DETAILS') destino.open = true;
    }
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (a && a.pathname === win.location.pathname) mostrarDestino(a.hash);
    });
    win.addEventListener('hashchange', function () { mostrarDestino(win.location.hash); });
    mostrarDestino(win.location.hash);

    /* ---- el renglón enciende su ruta ---- */
    todos('.recorrido').forEach(function (r) {
      var marcar = function (clave) {
        todos('[data-tramo]', r).forEach(function (p) { p.classList.toggle('es-apagada', Boolean(clave) && p.getAttribute('data-tramo') !== clave); });
      };
      todos('[data-en-mapa]', r).forEach(function (f) {
        var prender = function () { marcar(f.getAttribute('data-en-mapa')); };
        var apagar = function () { marcar(null); };
        f.addEventListener('pointerenter', prender);
        f.addEventListener('focusin', prender);
        f.addEventListener('pointerleave', apagar);
        f.addEventListener('focusout', apagar);
      });
    });
  }

  var api = { grupoDe: grupoDe, fechaCorta: fechaCorta, completar: completar, enlaceCompleto: enlaceCompleto, entra: entra, personasValidas: personasValidas, iniciar: iniciar };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else iniciar(raiz.document, raiz);
})(this);
