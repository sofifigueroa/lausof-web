/* La página de un viaje: elegir y pedir (diseño del 31/12/2026).

   La arma scripts/viajes.mjs; va después de js/principal.js, que lleva el
   contador de personas y la fecha. Qué hace este archivo:
   - Al elegir el viaje muestra sus datos, lo que incluye, su mapa y sus pasos
     ([data-ver], [data-modo]) y esconde los de los otros.
   - Pone en cada enlace a WhatsApp y en el correo el viaje elegido, las
     personas y la fecha.
   - Dice en qué vehículo va el grupo.
   - Abre las fotos en grande ([data-foto-de]) y une cada paso con su punto
     del mapa.
   - #solo-ida, #varios-dias… (el id de una opción) abren la página con ese
     viaje elegido.
   - En la copia con precios, cuando js/tienda.js avisa que leyó el catálogo
     (`lausof:catalogo`), muestra el precio y «Reservar». Sin catálogo, o sin
     precio para ese viaje, queda WhatsApp y nada roto.

   Nunca calcula un importe para mostrarlo: imprime los que manda el catálogo.

   Sin este archivo la página se lee entera y WhatsApp lleva el nombre del viaje. */
(function (raiz) {
  'use strict';

  var MAXIMO = 19;   // el vehículo más grande, si el catálogo no dice otra cosa

  /* ---- reglas puras (tests/viajes.test.js) ---- */

  /** El mensaje con el viaje, las personas y la fecha en sus renglones. */
  function mensaje(texto, datos) {
    return texto.split('\n').map(function (renglon) {
      if (/^Viaje:/.test(renglon) && datos.viaje) return 'Viaje: ' + datos.viaje;
      if (/^Personas:/.test(renglon)) return 'Personas: ' + datos.personas;
      if (/^Fecha:/.test(renglon)) return 'Fecha: ' + (datos.fecha || 'todavía sin fecha');
      return renglon;
    }).join('\n');
  }

  /** En qué va el grupo: el título, quiénes y qué foto. `cupo`: el máximo de Compartido, si es lo elegido. */
  function vehiculoDe(n, cupo) {
    if (cupo) return { que: 'Con guía incluido', quien: 'Hasta ' + cupo + ' personas', foto: 'combi' };
    if (n > MAXIMO) return { que: 'Más de un vehículo, con chofer', quien: 'Coordinamos para que viajen juntos', foto: 'combi' };
    if (n > 4) return { que: 'Combi de 19+1 con chofer', quien: 'De 5 a 19 personas', foto: 'combi' };
    return { que: 'Camioneta 4x4 con chofer', quien: 'De 1 a 4 personas', foto: '4x4' };
  }

  /** ¿Se ve una parte? `ver`: las opciones que la muestran; `modo`: compartido o privado. */
  function seVe(ver, modo, elegidas, modoElegido) {
    return (!ver || ver.split(' ').some(function (v) { return elegidas.indexOf(v) >= 0; })) && (!modo || modo === modoElegido);
  }

  /** Lo compartido de un servicio, si el catálogo lo vende por persona y llega completo; si no, null. */
  function compartidoDe(servicio) {
    var c = servicio && servicio.compartido;
    return c && c.por_persona_texto && c.neto_texto && Number.isInteger(c.pasajeros_max) && c.pasajeros_max > 0 ? c : null;
  }

  /**
   * Lo que dice el lugar del precio: { tipo, monto, unidad, neto }.
   * tipo: 'precio', 'medida' (más personas que el máximo) o 'nada' (sin precio).
   * `T`: las funciones de js/tienda.js, que validan los tramos del catálogo.
   */
  function precioDe(servicio, modo, n, T) {
    var tramos = servicio ? T.tramosDe(servicio) : [];
    if (!tramos.length) return { tipo: 'nada' };
    var x = n <= T.maximoDe(servicio, tramos) ? T.tramoPara(tramos, n) : null;
    var c = compartidoDe(servicio);
    if (modo === 'compartido' && c && n <= c.pasajeros_max) {
      return { tipo: 'precio', monto: c.por_persona_texto, unidad: 'por persona', neto: c.neto_texto };
    }
    if (!x) return { tipo: 'medida' };
    return { tipo: 'precio', monto: x.total, unidad: 'por vehículo', neto: x.neto };
  }

  /* ---- la página ---- */

  function iniciar(doc, win) {
    var compra = doc.querySelector('[data-compra]');
    if (!compra) return;
    var todos = function (sel, base) { return Array.prototype.slice.call((base || doc).querySelectorAll(sel)); };
    var elegido = function (nombre) { return compra.querySelector('input[name="' + nombre + '"]:checked'); };
    var marcar = function (nombre, valor) { var i = compra.querySelector('input[name="' + nombre + '"][value="' + valor + '"]'); if (i) i.checked = true; };
    var pagina = doc.querySelector('.viaje');
    var barra = doc.querySelector('.wa-bar');
    var campoFecha = doc.querySelector('input[data-fecha]');
    var contador = doc.querySelector('.personas output');
    var conPrecios = Boolean(doc.querySelector('[data-precio]'));
    var catalogo = null, ctx = null, sinCatalogo = false;
    var cedido = false;   // pasó a Privado porque el grupo no entra en Compartido

    var enlaces = todos('a[data-wa-viaje]').map(function (a) {
      var href = a.getAttribute('href'), i = href.indexOf('?text=') + 6;
      return { a: a, base: href.slice(0, i), texto: decodeURIComponent(href.slice(i)), fijo: a.hasAttribute('data-fijo') };
    });
    var deLaBarra = barra && barra.querySelector('.btn-wa');
    // Los correos de la página, con su asunto: el texto es el del WhatsApp del bloque.
    var correos = todos('a[href^="mailto:"][href*="body="]').map(function (a) {
      var href = a.getAttribute('href');
      return { a: a, base: href.slice(0, href.indexOf('body=') + 5) };
    });

    var personas = function () { return Number(contador && contador.textContent) || 2; };
    var fecha = function () {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((campoFecha && campoFecha.value) || '');
      return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
    };

    /** Lo elegido: { opciones, viaje, clave, modo }. */
    function eleccion() {
      var primera = elegido('viaje');
      var segunda = elegido(primera.value);
      var ultima = segunda || primera;
      var modos = primera.hasAttribute('data-modos') && !compra.hasAttribute('data-sin-compartido');
      var modo = modos ? elegido('modo').value : 'privado';
      return {
        opciones: [primera.value].concat(segunda ? primera.value + '-' + segunda.value : []),
        viaje: ultima.getAttribute('data-viaje') + (modos ? ', ' + modo : ''),
        clave: ultima.getAttribute('data-clave'),
        modo: modo,
        modos: modos
      };
    }

    function servicioDe(clave) {
      if (!catalogo) return null;
      return win.LausofTienda.buscar(catalogo, { clave: clave, nombre: (ctx.nombres || {})[clave] });
    }

    function pintarPrecio(e, n) {
      if (!conPrecios) return;
      var T = win.LausofTienda;
      var s = servicioDe(e.clave);
      var p = catalogo && ctx.mostrarPrecios ? precioDe(s, e.modo, n, T) : { tipo: 'nada' };
      var compraEnLinea = p.tipo === 'precio' ? T.urlReservar(s, ctx, { pasajeros: n, forma: e.modo, fecha: campoFecha && campoFecha.value }) : null;
      var espera = !catalogo && !sinCatalogo;
      todos('[data-precio]').forEach(function (caja) {
        var poner = function (cual, texto) { var x = caja.querySelector('[data-p="' + cual + '"]'); if (x) { x.textContent = texto; x.hidden = !texto && !espera; } };
        var monto = caja.querySelector('[data-p="monto"]');
        poner('monto', p.tipo === 'medida' ? 'A medida' : p.monto || '');
        if (p.unidad) { var chico = doc.createElement('small'); chico.textContent = p.unidad; monto.appendChild(doc.createTextNode(' ')); monto.appendChild(chico); }
        poner('neto', p.neto ? ctx.leyenda + ': ' + p.neto : '');
        poner('prueba', p.tipo === 'precio' && ctx.chips ? ctx.textos['demo.chip.bloque'] : '');
        caja.hidden = p.tipo === 'nada' && !espera;
        caja.removeAttribute('aria-busy');
      });
      todos('[data-reservar]').forEach(function (a) {
        a.classList.toggle('es-espera', espera);
        a.hidden = !espera && !compraEnLinea;
        if (compraEnLinea) a.setAttribute('href', compraEnLinea);
      });
      // Sin compra en línea, WhatsApp es el botón principal.
      var principal = compra.querySelector('a[data-wa-viaje]');
      var solo = !espera && !compraEnLinea;
      principal.classList.toggle('boton--wa', solo);
      principal.classList.toggle('boton--linea', !solo);
      principal.lastChild.textContent = p.tipo === 'medida' ? 'Pedir presupuesto' : 'Consultar por WhatsApp';
      if (barra) barra.classList.toggle('es-solo-wa', solo);
    }

    function pintarEnlaces(e, n) {
      enlaces.forEach(function (x) {
        x.a.setAttribute('href', x.base + encodeURIComponent(mensaje(x.texto, { viaje: x.fijo ? '' : e.viaje, personas: n, fecha: fecha() })));
      });
      var principal = compra.querySelector('a[data-wa-viaje]').getAttribute('href');
      if (deLaBarra) deLaBarra.setAttribute('href', principal);
      // En un correo el renglón se corta con CRLF (RFC 6068).
      var cuerpo = principal.slice(principal.indexOf('?text=') + 6).replace(/%0A/g, '%0D%0A');
      correos.forEach(function (x) { x.a.setAttribute('href', x.base + cuerpo); });
    }

    function pintar() {
      var n = personas();
      var e = eleccion();
      var c = e.modos ? compartidoDe(servicioDe(e.clave)) : null;
      var modo = compra.querySelector('input[name="modo"][value="compartido"]');
      if (c && modo) {
        // Un grupo más grande que el cupo pasa a Privado, y vuelve si baja.
        var entra = n <= c.pasajeros_max;
        modo.disabled = !entra;
        compra.querySelector('[data-cupo]').textContent = entra ? 'Con guía incluido' : 'Hasta ' + c.pasajeros_max + ' personas';
        if (!entra && modo.checked) { cedido = true; marcar('modo', 'privado'); e = eleccion(); }
        else if (entra && cedido) { cedido = false; marcar('modo', 'compartido'); e = eleccion(); }
      }
      todos('[data-ver],[data-modo]').forEach(function (x) {
        x.hidden = !seVe(x.getAttribute('data-ver'), x.getAttribute('data-modo'), e.opciones, e.modo);
      });
      if (compra.hasAttribute('data-sin-compartido')) todos('[data-elige-modo]').forEach(function (x) { x.hidden = true; });
      pagina.setAttribute('data-listo', '');

      var comparte = e.modo === 'compartido';
      var v = vehiculoDe(n, comparte && c ? c.pasajeros_max : 0);
      if (comparte && !c) v = { que: 'Con guía incluido', quien: 'Se paga por persona', foto: 'combi' };
      compra.querySelector('[data-lleva="que"]').textContent = v.que;
      compra.querySelector('[data-lleva="quien"]').textContent = v.quien;
      todos('[data-foto]', compra).forEach(function (f) { f.hidden = f.getAttribute('data-foto') !== v.foto; });

      pintarPrecio(e, n);
      pintarEnlaces(e, n);
    }

    todos('input[type="radio"]', compra).forEach(function (i) {
      i.addEventListener('change', function () { cedido = false; pintar(); });
    });
    // js/principal.js mueve el contador y la fecha antes de avisar: acá ya están al día.
    doc.addEventListener('lausof:personas', pintar);
    if (campoFecha) campoFecha.addEventListener('change', pintar);

    if (conPrecios) {
      doc.addEventListener('lausof:catalogo', function (ev) {
        catalogo = ev.detail.catalogo;
        ctx = ev.detail.ctx;
        sinCatalogo = !catalogo;
        // Compartido se ofrece sólo si el catálogo lo vende y hay precios que mostrar.
        var hay = catalogo && ctx.mostrarPrecios && todos('input[data-modos]', compra).every(function (i) { return compartidoDe(servicioDe(i.getAttribute('data-clave'))); });
        if (!hay) compra.setAttribute('data-sin-compartido', '');
        pintar();
      });
    }

    /** #solo-ida, #varios-dias…: la opción con ese id queda elegida. */
    function desdeHash() {
      var destino = win.location.hash.length > 1 ? doc.getElementById(win.location.hash.slice(1)) : null;
      var radio = destino && compra.contains(destino) ? destino.querySelector('input[name="viaje"]') : null;
      if (radio && !radio.checked) { radio.checked = true; pintar(); }
      // Una parte de otro viaje: se elige el viaje que la muestra, así el enlace no lleva a la nada.
      var parte = destino && destino.closest('[data-ver][hidden]');
      if (parte) { marcar('viaje', parte.getAttribute('data-ver').split(' ')[0].split('-')[0]); pintar(); destino.scrollIntoView(); }
    }
    win.addEventListener('hashchange', desdeHash);
    pintar();
    desdeHash();

    unirMapa(doc, win, todos);
    verFotos(doc, win, todos);

    // El bloque acompaña al bajar, y si es más alto que la pantalla deja ver el botón.
    if (win.ResizeObserver) new win.ResizeObserver(function () { compra.style.setProperty('--panel', compra.offsetHeight + 'px'); }).observe(compra);
    // En el teléfono, la barra se corre mientras el botón del bloque está a la vista.
    if (barra && win.IntersectionObserver) {
      new win.IntersectionObserver(function (x) { barra.classList.toggle('es-de-mas', x[0].isIntersecting); }, { threshold: 0.6 }).observe(doc.getElementById('pedir'));
    }
  }

  /* ---- el mapa y los pasos ---- */

  /** El paso que se lee, se señala o tiene el foco se marca también en el mapa. Los enlaces entre los dos ya están en el HTML. */
  function unirMapa(doc, win, todos) {
    todos('.paseo').forEach(function (paseo) {
      var pasos = todos('.pasos > li', paseo), pines = todos('.pin', paseo), svg = paseo.querySelector('svg');
      var leido = 0, mapa = paseo.querySelector('.paseo__mapa');
      function marcar(n) {
        var alLado = win.getComputedStyle(mapa).position === 'sticky';   // el mapa acompaña a los pasos
        pasos.forEach(function (x, i) { x.classList.toggle('es-actual', i === n); });
        pines.forEach(function (x, i) { x.classList.toggle('es-actual', i === n); x.classList.toggle('es-hecho', i < n); });
        paseo.classList.toggle('es-vivo', alLado);
        var t = pasos[n].getAttribute('data-avance');
        if (t !== null) svg.style.setProperty('--avance', alLado ? t : 100);
      }
      pasos.forEach(function (x, i) {
        x.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') marcar(i); });
        x.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') marcar(leido); });
        x.addEventListener('focusin', function () { marcar(i); });
      });
      pines.forEach(function (x, i) {
        ['pointerenter', 'focus'].forEach(function (que) { x.addEventListener(que, function () { marcar(i); }); });
      });
      if (!win.IntersectionObserver) return;
      // El paso que cruza el medio de la pantalla es el que se lee.
      var mira = new win.IntersectionObserver(function (xs) {
        xs.forEach(function (x) { if (x.isIntersecting) { leido = pasos.indexOf(x.target); marcar(leido); } });
      }, { rootMargin: '-42% 0px -56% 0px' });
      pasos.forEach(function (x) { mira.observe(x); });
    });
  }

  /* ---- las fotos en grande ---- */

  var FLECHA = { ant: 'M15 5l-7 7 7 7', sig: 'M9 5l7 7-7 7', cerrar: 'M6 6l12 12M18 6L6 18' };

  /** El <dialog> con todas las fotos: se desliza con el dedo, y tiene flechas, teclado y miniaturas. Atrás lo cierra. */
  function verFotos(doc, win, todos) {
    var caja = doc.getElementById('fotos');
    if (!caja || !caja.showModal) return;
    var tira = caja.querySelector('.fotos__tira'), fotos = todos('li', tira), total = fotos.length;
    var quieto = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)');
    var n = 0, minis = [], cuenta, oido, ant, sig, conHistoria = false, vuelve = null;

    function medir(accion) {
      if (typeof win.gtag !== 'function') return;
      var b = doc.body;
      win.gtag('event', 'galeria', { accion: accion, seccion: b.getAttribute('data-seccion') || undefined, tipo: b.getAttribute('data-tipo') || undefined });
    }
    function boton(clase, nombre, dibujo, alTocar) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'fotos__boton ' + clase; b.setAttribute('aria-label', nombre);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + dibujo + '"/></svg>';
      b.addEventListener('click', alTocar);
      return b;
    }
    function armar() {
      var cabeza = doc.createElement('div');
      cabeza.className = 'fotos__cabeza';
      cabeza.innerHTML = '<p class="fotos__cuenta" aria-hidden="true"></p><p class="solo-lectura" aria-live="polite"></p>';
      cuenta = cabeza.firstChild; oido = cabeza.lastChild;
      cabeza.appendChild(boton('fotos__cerrar', 'Cerrar las fotos', FLECHA.cerrar, cerrar));
      caja.insertBefore(cabeza, tira);
      ant = boton('fotos__ir', 'Foto anterior', FLECHA.ant, function () { mover(n - 1, 'anterior'); });
      sig = boton('fotos__ir fotos__ir--sig', 'Foto siguiente', FLECHA.sig, function () { mover(n + 1, 'siguiente'); });
      caja.appendChild(ant); caja.appendChild(sig);
      var fila = doc.createElement('div');
      fila.className = 'fotos__minis';
      minis = fotos.map(function (f, i) {
        var b = doc.createElement('button'), p = f.querySelector('picture').cloneNode(true);
        todos('source, img', p).forEach(function (x) { x.setAttribute('sizes', '84px'); });
        p.querySelector('img').alt = '';
        b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1) + ': ' + f.querySelector('figcaption b').textContent);
        b.appendChild(p);
        b.addEventListener('click', function () { mover(i, 'miniatura'); });
        fila.appendChild(b);
        return b;
      });
      caja.appendChild(fila);
    }
    /** Pone al día el contador, las flechas y las miniaturas, y adelanta las fotos vecinas. */
    function pintar(i) {
      n = i;
      cuenta.textContent = (i + 1) + ' de ' + total;
      oido.textContent = 'Foto ' + (i + 1) + ' de ' + total + ': ' + fotos[i].querySelector('figcaption').textContent;
      ant.disabled = i === 0; sig.disabled = i === total - 1;
      minis.forEach(function (b, k) { if (k === i) { b.setAttribute('aria-current', 'true'); b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.clientWidth / 2 + 42; } else b.removeAttribute('aria-current'); });
      [i, i + 1, i - 1].forEach(function (k) { if (fotos[k]) fotos[k].querySelector('img').loading = 'eager'; });
    }
    function mover(i, accion) {
      if (i < 0 || i >= total || i === n) return;
      tira.scrollTo({ left: i * tira.clientWidth, behavior: quieto && quieto.matches ? 'auto' : 'smooth' });
      if (Math.abs(i - n) > 1) tira.scrollLeft = i * tira.clientWidth;
      pintar(i);
      medir(accion);
    }
    function abrir(i, desde) {
      vuelve = desde;
      if (!cuenta) armar();
      caja.showModal();
      doc.documentElement.classList.add('con-fotos');
      tira.scrollLeft = i * tira.clientWidth;
      pintar(i);
      caja.querySelector('.fotos__cerrar').focus();
      win.history.pushState({ fotos: true }, '');
      conHistoria = true;
      medir('ampliar');
    }
    function cerrar() { caja.close(); }

    caja.addEventListener('close', function () {
      doc.documentElement.classList.remove('con-fotos');
      if (vuelve) vuelve.focus({ preventScroll: true });
      if (conHistoria) { conHistoria = false; win.history.back(); }
    });
    win.addEventListener('popstate', function () { if (caja.open) { conHistoria = false; cerrar(); } });
    win.addEventListener('resize', function () { if (caja.open) tira.scrollLeft = n * tira.clientWidth; });
    caja.addEventListener('keydown', function (e) {
      var a = { ArrowLeft: [n - 1, 'anterior'], ArrowRight: [n + 1, 'siguiente'], Home: [0, 'anterior'], End: [total - 1, 'siguiente'] }[e.key];
      if (a) { e.preventDefault(); mover(a[0], a[1]); }
    });
    // Con el dedo la tira se mueve sola: al quedar quieta se cuenta la foto que se ve.
    var espera;
    tira.addEventListener('scroll', function () {
      win.clearTimeout(espera);
      espera = win.setTimeout(function () {
        var i = Math.round(tira.scrollLeft / tira.clientWidth);
        if (caja.open && i !== n && fotos[i]) { medir(i > n ? 'siguiente' : 'anterior'); pintar(i); }
      }, 90);
    }, { passive: true });
    todos('[data-foto-de]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        abrir(fotos.indexOf(doc.getElementById('foto-' + a.getAttribute('data-foto-de'))), a);
      });
    });
  }

  var api = { mensaje: mensaje, vehiculoDe: vehiculoDe, seVe: seVe, compartidoDe: compartidoDe, precioDe: precioDe, iniciar: iniciar };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else iniciar(raiz.document, raiz);
})(this);
