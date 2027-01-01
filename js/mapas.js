/* Mapas de los recorridos (diseño del 31/12/2026), sin librerías ni imágenes.

   Dibuja un SVG dentro de cada `.mapa[data-ruta]`. Los puntos están en su
   longitud y latitud; el trazo entre ellos es esquemático. Sin este archivo
   queda el texto que cada mapa trae adentro («Salta · Humahuaca · Iruya»).

     data-ruta      claves de TRAZOS, separadas por coma
     data-rotulos   los puntos con nombre (por defecto, las rutas y Salta)
     data-fin       los puntos de llegada, más grandes (por defecto, las rutas)
     data-lados     de qué lado va un nombre: «salta:i,jama:b» (i, d, a, b)
     data-mx, -my   margen en píxeles alrededor del dibujo
     data-alt       qué muestra, para el lector de pantalla
     data-tono      el color del fondo (css/principal.css) */
(function () {
  'use strict';

  var L = {
    salta: [-65.41, -24.79], aeropuerto: [-65.486, -24.856], lorenzo: [-65.487, -24.733], guemes: [-65.05, -24.67],
    perico: [-65.12, -24.38], jujuy: [-65.3, -24.186], volcan: [-65.46, -23.92], purmamarca: [-65.5, -23.746],
    tilcara: [-65.397, -23.577], humahuaca: [-65.35, -23.205], hornocal: [-65.17, -23.22], iturbe: [-65.35, -22.97],
    abraiturbe: [-65.27, -22.87], iruya: [-65.217, -22.79], lipan: [-65.66, -23.69], salinas: [-65.89, -23.61],
    susques: [-66.37, -23.4], jama: [-67.02, -23.24], altiplano: [-67.6, -23.05], atacama: [-68.2, -22.91],
    quijano: [-65.64, -24.91], toro: [-65.83, -24.68], tastil: [-65.95, -24.45], abrablanca: [-66.13, -24.29],
    cobres: [-66.32, -24.21], polvorilla: [-66.41, -24.23], ruta40n: [-66.12, -23.88], carril: [-65.49, -25.07],
    escoipe: [-65.72, -25.17], obispo: [-65.86, -25.18], tintin: [-66.0, -25.12], payogasta: [-66.1, -25.05],
    cachi: [-66.162, -25.121], molinos: [-66.311, -25.445], angastaco: [-66.165, -25.68], sancarlos: [-65.94, -25.89],
    cafayate: [-65.976, -26.073], conchas: [-65.77, -25.98], alemania: [-65.61, -25.62], vina: [-65.57, -25.47]
  };
  var NOMBRES = {
    salta: 'Salta', aeropuerto: 'Aeropuerto', lorenzo: 'San Lorenzo', jujuy: 'Jujuy', purmamarca: 'Purmamarca', tilcara: 'Tilcara',
    humahuaca: 'Humahuaca', hornocal: 'Hornocal', iruya: 'Iruya', salinas: 'Salinas Grandes', jama: 'Paso de Jama',
    atacama: 'San Pedro de Atacama', cobres: 'San Antonio de los Cobres', polvorilla: 'La Polvorilla', cachi: 'Cachi',
    molinos: 'Molinos', angastaco: 'Angastaco', cafayate: 'Cafayate'
  };
  var NORTE = ['salta', 'guemes', 'perico', 'jujuy', 'volcan', 'purmamarca'];
  var COBRES = ['salta', 'quijano', 'toro', 'tastil', 'abrablanca', 'cobres'];
  var CACHI = ['salta', 'carril', 'escoipe', 'obispo', 'tintin', 'payogasta', 'cachi'];
  var TRAZOS = {
    aeropuerto: ['salta', 'aeropuerto'],
    lorenzo: ['salta', 'lorenzo'],
    jujuy: NORTE.slice(0, 4),
    purmamarca: NORTE,
    tilcara: NORTE.concat('tilcara'),
    humahuaca: NORTE.concat('tilcara', 'humahuaca'),
    hornocal: NORTE.concat('tilcara', 'humahuaca', 'hornocal'),
    iruya: NORTE.concat('tilcara', 'humahuaca', 'iturbe', 'abraiturbe', 'iruya'),
    salinas: NORTE.concat('lipan', 'salinas'),
    atacama: NORTE.concat('lipan', 'salinas', 'susques', 'jama', 'altiplano', 'atacama'),
    cobres: COBRES,
    polvorilla: COBRES.concat('polvorilla'),
    nubes: COBRES.concat('ruta40n', 'salinas', 'lipan', 'purmamarca', 'volcan', 'jujuy', 'perico', 'guemes', 'salta'),
    cachi: CACHI,
    cafayate: ['salta', 'carril', 'vina', 'alemania', 'conchas', 'cafayate'],
    valles: CACHI.concat('molinos', 'angastaco', 'sancarlos', 'cafayate', 'conchas', 'alemania', 'vina', 'carril', 'salta')
  };
  var FONDO = ['iruya', 'atacama', 'polvorilla', 'valles', 'hornocal', 'nubes'];   // los demás caminos, apenas marcados
  var CERROS = [[-66.39, -24.93, 1.5], [-66.17, -24.4, 1], [-65.74, -24.06, 1.15], [-65.05, -23.35, 1.2], [-66.7, -23.9, 1.2], [-67.88, -22.83, 1.1], [-67.3, -23.65, 1.3], [-66.6, -25.7, 1.2], [-65.2, -25.4, 1.1], [-66.0, -22.85, 1.1], [-64.75, -24.1, 1], [-65.35, -26.3, 1.1], [-67.9, -24.3, 1.3], [-67.2, -22.4, 1.2]];
  var LIMITE = [[-67.18, -22.3], [-67.0, -22.7], [-67.02, -23.24], [-67.33, -24.02], [-68.3, -24.4], [-68.4, -25.1]];

  var redondo = function (p) { return p.map(function (v) { return Number(v.toFixed(1)); }); };
  var plano = function (g) { return [g[0] * 0.912, -g[1]]; };   // 0,912: el coseno de la latitud de Salta

  /** Una curva que pasa por todos los puntos. */
  function suave(p, cerrada) {
    var n = p.length;
    var en = function (i) { return cerrada ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; };
    var d = 'M' + p[0];
    for (var i = 0; i < (cerrada ? n : n - 1); i += 1) {
      var a = en(i - 1), b = en(i), c = en(i + 1), e = en(i + 2), k = 5.5;
      d += 'C' + redondo([b[0] + (c[0] - a[0]) / k, b[1] + (c[1] - a[1]) / k, c[0] - (e[0] - b[0]) / k, c[1] - (e[1] - b[1]) / k, c[0], c[1]]);
    }
    return d;
  }

  function cerros(T, k) {
    return CERROS.map(function (cerro, i) {
      var c = T(cerro), R = Math.min(k * 0.42 * cerro[2], 420), s = '';
      for (var a = 5; a >= 1; a -= 1) {
        var p = [];
        for (var t = 0; t < 10; t += 1) {
          var an = t / 10 * Math.PI * 2;
          var r = R * a / 5 * (1 + 0.16 * Math.sin(an * 2 + i) + 0.1 * Math.cos(an * 3 + i * 2 + a * 0.35));
          p.push(redondo([c[0] + Math.cos(an) * r * 0.86, c[1] + Math.sin(an) * r * 1.12]));
        }
        s += '<path class="curva' + (a % 2 ? ' cerro' : '') + '" d="' + suave(p, true) + 'Z"/>';
      }
      return s;
    }).join('');
  }

  function dibujar(m) {
    var W = m.clientWidth, H = m.clientHeight, medida = W + 'x' + H;
    if (!W || !H || m.getAttribute('data-hecho') === medida) return;
    m.setAttribute('data-hecho', medida);
    var dato = function (n) { return (m.getAttribute('data-' + n) || '').split(',').filter(Boolean); };
    var rutas = dato('ruta').filter(function (r) { return TRAZOS[r]; });
    if (!rutas.length) return;
    var rotulos = dato('rotulos').filter(function (r) { return L[r]; });
    if (!rotulos.length) rotulos = rutas.concat('salta');
    var fin = dato('fin');
    if (!fin.length) fin = rutas;
    var lados = {};
    dato('lados').forEach(function (x) { var par = x.split(':'); lados[par[0]] = par[1]; });

    var chico = W < 180;
    var puntos = rutas.reduce(function (t, r) { return t.concat(TRAZOS[r]); }, []).concat(rotulos).map(function (c) { return plano(L[c]); });
    var xs = puntos.map(function (p) { return p[0]; }), ys = puntos.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var mx = chico ? 18 : Number(m.getAttribute('data-mx') || Math.min(110, W * 0.22));
    var my = chico ? 18 : Number(m.getAttribute('data-my') || 34);
    var k = Math.min((W - 2 * mx) / Math.max(x1 - x0, 0.05), (H - 2 * my) / Math.max(y1 - y0, 0.05), 900);
    var ox = W / 2 - k * (x0 + x1) / 2, oy = H / 2 - k * (y0 + y1) / 2;
    var T = function (g) { var p = plano(g); return redondo([p[0] * k + ox, p[1] * k + oy]); };
    var trazo = function (r) { return suave(TRAZOS[r].map(function (c) { return T(L[c]); })); };

    var s = cerros(T, k);
    var sal = T(L.salinas);
    s += '<ellipse class="sal" cx="' + (sal[0] - k * 0.03) + '" cy="' + (sal[1] - k * 0.05) + '" rx="' + (k * 0.13).toFixed(1) + '" ry="' + (k * 0.09).toFixed(1) + '" transform="rotate(-24 ' + sal + ')"/>';
    s += '<path class="limite" d="' + suave(LIMITE.map(T)) + '"/>';
    FONDO.forEach(function (r) { if (rutas.indexOf(r) < 0) s += '<path class="camino" d="' + trazo(r) + '"/>'; });
    rutas.forEach(function (r) { s += '<path class="ruta" data-tramo="' + r + '" d="' + trazo(r) + '"/>'; });
    if (rutas.indexOf('atacama') >= 0 && !chico) {
      [['Chile', -67.75, -23.75], ['Argentina', -66.55, -23.95]].forEach(function (z) {
        var p = T([z[1], z[2]]);
        s += '<text class="rotulo--zona" text-anchor="middle" x="' + p[0] + '" y="' + p[1] + '">' + z[0] + '</text>';
      });
    }
    rotulos.forEach(function (r) {
      var p = T(L[r]), llegada = fin.indexOf(r) >= 0 && r !== 'salta';
      s += '<circle class="punto' + (llegada ? ' punto--fin' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (chico ? 5 : llegada ? 7 : 5.5) + '"/>';
      if (chico) return;
      var lado = lados[r] || (r === 'salta' || p[0] > W * 0.62 ? 'i' : 'd');
      var corre = { d: [14, 5, 'start'], i: [-14, 5, 'end'], a: [0, -15, 'middle'], b: [0, 24, 'middle'] }[lado];
      var nombre = W < 460 && r === 'cobres' ? 'San Antonio' : NOMBRES[r] || r;
      var medio = nombre.length * (llegada ? 9.1 : 7.5) / 2;
      var x = p[0] + corre[0];
      if (corre[2] === 'middle') x = Math.max(10 + medio, Math.min(W - 10 - medio, x));
      s += '<text' + (llegada ? ' class="rotulo--fin"' : '') + ' data-punto="' + r + '" text-anchor="' + corre[2] + '" x="' + x + '" y="' + (p[1] + corre[1]) + '">' + nombre + '</text>';
    });
    m.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (m.getAttribute('data-alt') || 'Mapa del recorrido') + '">' + s + '</svg>';
  }

  function dibujarTodos() { Array.prototype.forEach.call(document.querySelectorAll('.mapa[data-ruta]'), dibujar); }
  dibujarTodos();
  window.addEventListener('resize', dibujarTodos);
  document.addEventListener('lausof:filtro', dibujarTodos);
})();
