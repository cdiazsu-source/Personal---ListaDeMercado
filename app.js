/* Mercado 15D: lógica de la aplicación (JavaScript vanilla, sin dependencias) */
(function () {
  'use strict';

  const D = window.PLAN15D;
  const CLAVE = 'mercado15d';
  const PORCIONES = [0.5, 1, 1.5, 2];
  const MACROS = [
    { k: 'kcal', nombre: 'Calorías', corto: 'kcal', u: 'kcal', limite: true, max: 10000 },
    { k: 'p', nombre: 'Proteína', corto: 'Prot.', u: 'g', max: 500 },
    { k: 'g', nombre: 'Grasas', corto: 'Grasa', u: 'g', limite: true, max: 500 },
    { k: 'c', nombre: 'Carbohidratos', corto: 'Carb.', u: 'g', limite: true, max: 1000 },
    { k: 'f', nombre: 'Fibra', corto: 'Fibra', u: 'g', max: 200 }
  ];
  const RANGOS = [
    { id: '7a', nombre: '7 días (1 a 7)', desde: 1, hasta: 7 },
    { id: '7b', nombre: '7 días (8 a 14)', desde: 8, hasta: 14 },
    { id: '15', nombre: '15 días', desde: 1, hasta: 15 }
  ];
  const TIENDA_IDS = D.TIENDAS.map(function (t) { return t.id; });

  // ---------- Utilidades ----------
  const $ = function (sel) { return document.querySelector(sel); };
  const esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  const normal = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  const nf0 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
  const cop = function (n) { return '$' + nf0.format(Math.round(n)); };
  const ico = function (id, clase) { return '<svg class="ico ' + (clase || '') + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; };
  const cero = function () { return { kcal: 0, p: 0, g: 0, c: 0, f: 0 }; };
  const sumar = function (a, b, m) {
    MACROS.forEach(function (x) { a[x.k] += b[x.k] * (m === undefined ? 1 : m); });
    return a;
  };
  const numero = function (v, min, max, def) {
    const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
    return Number.isFinite(n) && n >= min && n <= max ? n : def;
  };
  const esObj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
  const tiene = function (obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); };
  const nuevoId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

  // ---------- Estado ----------
  function diaInicial(i) {
    const dia = { comidas: {}, extras: [] };
    D.BLOQUES.forEach(function (b) { dia.comidas[b.id] = { id: D.DIAS[i][b.id], x: 1 }; });
    return dia;
  }
  function estadoInicial() {
    return {
      tema: null,
      metas: Object.assign({}, D.METAS),
      diaActual: 1,
      dias: D.DIAS.map(function (_, i) { return diaInicial(i); }),
      lista: {
        personas: 1, rango: '15', marcados: {}, ocultos: {}, tiendas: {}, manuales: [],
        presupuesto: { activo: false, tope: 0, precios: {} }
      }
    };
  }

  // Reconstruye el estado campo por campo: sirve para datos viejos, dañados o importados.
  function sanear(raw) {
    const e = estadoInicial();
    if (!esObj(raw)) return e;
    if (raw.tema === 'claro' || raw.tema === 'oscuro') e.tema = raw.tema;
    if (esObj(raw.metas)) MACROS.forEach(function (m) { e.metas[m.k] = numero(raw.metas[m.k], 1, m.max, e.metas[m.k]); });
    e.diaActual = Math.round(numero(raw.diaActual, 1, D.DIAS.length, 1));
    if (Array.isArray(raw.dias)) {
      e.dias.forEach(function (dia, i) {
        const r = raw.dias[i];
        if (!esObj(r)) return;
        D.BLOQUES.forEach(function (b) {
          const c = esObj(r.comidas) ? r.comidas[b.id] : null;
          if (!esObj(c)) return;
          if (tiene(D.COMIDAS, c.id) && D.COMIDAS[c.id].bloque === b.id) dia.comidas[b.id].id = c.id;
          if (PORCIONES.includes(c.x)) dia.comidas[b.id].x = c.x;
        });
        if (Array.isArray(r.extras)) {
          dia.extras = r.extras.filter(esObj).slice(0, 100).map(function (x) {
            const n = cero();
            MACROS.forEach(function (m) { n[m.k] = numero(esObj(x.nutri) ? x.nutri[m.k] : 0, 0, 10000, 0); });
            return { uid: nuevoId(), nombre: String(x.nombre || 'Extra').slice(0, 80), cant: numero(x.cant, 0.01, 100, 1), nutri: n };
          });
        }
      });
    }
    const l = raw.lista;
    if (esObj(l)) {
      e.lista.personas = Math.round(numero(l.personas, 1, 4, 1));
      if (RANGOS.some(function (r) { return r.id === l.rango; })) e.lista.rango = l.rango;
      const valido = function (id) { return tiene(D.INGREDIENTES, id) || D.FIJOS.some(function (f) { return f.id === id; }); };
      ['marcados', 'ocultos'].forEach(function (campo) {
        if (esObj(l[campo])) Object.keys(l[campo]).forEach(function (id) { if (valido(id) && l[campo][id] === true) e.lista[campo][id] = true; });
      });
      if (esObj(l.tiendas)) Object.keys(l.tiendas).forEach(function (id) {
        if (valido(id) && TIENDA_IDS.includes(l.tiendas[id])) e.lista.tiendas[id] = l.tiendas[id];
      });
      const pr = esObj(l.presupuesto) ? l.presupuesto : {};
      const precios = esObj(pr.precios) ? pr.precios : {};
      e.lista.presupuesto.activo = pr.activo === true;
      e.lista.presupuesto.tope = numero(pr.tope, 0, 1e9, 0);
      Object.keys(precios).forEach(function (id) {
        const v = numero(precios[id], 0, 1e8, 0);
        if (valido(id) && v) e.lista.presupuesto.precios[id] = v;
      });
      if (Array.isArray(l.manuales)) {
        l.manuales.filter(esObj).slice(0, 300).forEach(function (m) {
          const id = 'm_' + nuevoId();
          const nombre = String(m.nombre || '').trim().slice(0, 80);
          if (!nombre) return;
          e.lista.manuales.push({
            id: id, nombre: nombre, cant: String(m.cant || '').slice(0, 30),
            tienda: TIENDA_IDS.includes(m.tienda) ? m.tienda : 'plaza', listo: m.listo === true
          });
          const precio = numero(precios[m.id], 0, 1e8, 0);
          if (precio) e.lista.presupuesto.precios[id] = precio;
        });
      }
    }
    return e;
  }

  function cargar() {
    try { return sanear(JSON.parse(localStorage.getItem(CLAVE) || 'null')); }
    catch (err) { return estadoInicial(); }
  }
  let avisoGuardado = false;
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(E)); }
    catch (err) {
      if (!avisoGuardado) toast('Este navegador no permite guardar. Exporta el JSON antes de cerrar.');
      avisoGuardado = true;
    }
  }

  let E = cargar();
  let filtro = 'todos';
  let busqueda = '';
  let vista = 'plan';
  let cambio = null; // { dia, bloque } mientras el diálogo está abierto

  // ---------- Cálculos ----------
  const diaE = function (n) { return E.dias[n - 1]; };
  const comidaDe = function (n, bloque) { return D.COMIDAS[diaE(n).comidas[bloque].id]; };

  function totalBloque(n, bloque) {
    const c = diaE(n).comidas[bloque];
    return sumar(cero(), D.COMIDAS[c.id].nutri, c.x);
  }
  function totalExtras(n) {
    return diaE(n).extras.reduce(function (t, x) { return sumar(t, x.nutri, x.cant); }, cero());
  }
  function totalDia(n) {
    const t = totalExtras(n);
    D.BLOQUES.forEach(function (b) { sumar(t, totalBloque(n, b.id)); });
    return t;
  }
  function promedio(fn) {
    const t = cero();
    for (let n = 1; n <= E.dias.length; n++) sumar(t, fn(n), 1 / E.dias.length);
    return t;
  }

  function textoCantidad(cant, u) {
    if (u === 'und') return nf1.format(cant) + ' und';
    if (cant >= 1000) return nf2.format(cant / 1000) + (u === 'ml' ? ' L' : ' kg');
    return nf0.format(cant) + ' ' + u;
  }

  // Lista generada: suma ingredientes del rango × porción × personas y redondea a compra.
  function construirLista() {
    const L = E.lista;
    const rango = RANGOS.find(function (r) { return r.id === L.rango; });
    const suma = {};
    for (let n = rango.desde; n <= rango.hasta; n++) {
      D.BLOQUES.forEach(function (b) {
        const c = diaE(n).comidas[b.id];
        const ing = D.COMIDAS[c.id].ingredientes;
        Object.keys(ing).forEach(function (id) { suma[id] = (suma[id] || 0) + ing[id] * c.x * L.personas; });
      });
    }
    const items = [];
    Object.keys(D.INGREDIENTES).forEach(function (id) {
      if (!suma[id]) return;
      const g = D.INGREDIENTES[id];
      const bruto = suma[id] * (g.merma || 1);
      let texto, unidades, base;
      if (g.pack) {
        unidades = Math.ceil(bruto / g.pack[0] - 1e-9);
        texto = textoCantidad(g.u === 'und' ? Math.ceil(bruto) : Math.ceil(bruto / 10) * 10, g.u) +
          ' · ' + unidades + ' ' + (unidades === 1 ? g.pack[1] : g.pack[2]) + ' (' + g.pack[3] + ')';
        base = g.pack[1] + ' ' + g.pack[3];
      } else if (g.u === 'und') {
        unidades = Math.ceil(bruto - 1e-9);
        texto = unidades + ' und';
        base = 'unidad';
      } else {
        const gramos = Math.ceil(bruto / 50 - 1e-9) * 50;
        unidades = gramos / 500;
        texto = textoCantidad(gramos, 'g') + ' · ' + nf1.format(unidades) + ' lb';
        base = 'libra (500 g)';
      }
      items.push({ id: id, nombre: g.nombre, tienda: L.tiendas[id] || g.tienda, texto: texto, unidades: unidades, base: base, listo: !!L.marcados[id] });
    });
    D.FIJOS.forEach(function (f) {
      const cant = f.cant * (f.porPersona ? L.personas : 1);
      items.push({
        id: f.id, nombre: f.nombre, tienda: L.tiendas[f.id] || f.tienda,
        texto: cant + ' ' + f.und + (f.unaVez ? ' · compra única' : ''),
        unidades: cant, base: f.und === 'cabezas' ? 'cabeza' : (f.und === 'und' ? 'unidad' : f.und), listo: !!L.marcados[f.id]
      });
    });
    const visibles = items.filter(function (i) { return !L.ocultos[i.id]; });
    L.manuales.forEach(function (m) {
      visibles.push({ id: m.id, nombre: m.nombre, tienda: m.tienda, texto: m.cant, unidades: 1, base: 'total', listo: m.listo, manual: true });
    });
    return { items: visibles, ocultos: items.length - visibles.filter(function (i) { return !i.manual; }).length };
  }
  const costo = function (item) { return (E.lista.presupuesto.precios[item.id] || 0) * item.unidades; };

  // ---------- Render ----------
  // Conserva el foco y los <details> abiertos cuando se reemplaza el HTML.
  function pintar(el, html) {
    const act = document.activeElement;
    const foco = act && el.contains(act) ? act.dataset.fk : null;
    const abiertos = Array.from(el.querySelectorAll('details[open][data-dk]')).map(function (d) { return d.dataset.dk; });
    el.innerHTML = html;
    el.querySelectorAll('details[data-dk]').forEach(function (d) { if (abiertos.includes(d.dataset.dk)) d.open = true; });
    if (foco) {
      const nuevo = Array.from(el.querySelectorAll('[data-fk]')).find(function (x) { return x.dataset.fk === foco; });
      if (nuevo) nuevo.focus({ preventScroll: true });
    }
  }

  function htmlMacros(n) {
    return '<dl class="macros">' + MACROS.map(function (m) {
      return '<div><dt>' + m.corto + '</dt><dd class="m-' + m.k + '">' + nf0.format(n[m.k]) + (m.k === 'kcal' ? '' : ' g') + '</dd></div>';
    }).join('') + '</dl>';
  }

  function htmlIngredientes(comida, x) {
    return '<ul class="ingredientes">' + Object.keys(comida.ingredientes).map(function (id) {
      const g = D.INGREDIENTES[id];
      return '<li><span>' + esc(g.nombre) + '</span><b>' + textoCantidad(comida.ingredientes[id] * x, g.u) + '</b></li>';
    }).join('') + '</ul>';
  }

  function segmentoPorcion(actual, n, bloque, etiqueta) {
    return '<div class="segmento" role="group" aria-label="' + esc(etiqueta) + '">' + PORCIONES.map(function (x) {
      return '<button type="button" data-act="porcion" data-dia="' + n + '" data-bloque="' + bloque + '" data-x="' + x +
        '" data-fk="x-' + n + '-' + bloque + '-' + x + '" aria-pressed="' + (x === actual) + '">' + nf1.format(x) + 'x</button>';
    }).join('') + '</div>';
  }

  // Tarjeta de una comida. n = null cuando es un comodín suelto en los resultados.
  function htmlComida(comida, n, enResultados) {
    const b = D.BLOQUES.find(function (q) { return q.id === comida.bloque; });
    const x = n ? diaE(n).comidas[b.id].x : 1;
    const original = n ? D.DIAS[n - 1][b.id] === comida.id : true;
    const clave = (n || 'k') + '-' + comida.id;
    const rasgos = [];
    if (comida.altaProteina) rasgos.push('<span class="ap">Alto en proteína</span>');
    if (!comida.cocina) rasgos.push('<span>Sin cocinar</span>');
    if (!n) rasgos.push('<span>Comodín</span>');
    if (!original) rasgos.push('<span class="cambiada">Intercambiada</span>');

    let pie;
    if (!n) {
      pie = '<button type="button" class="btn secundario" data-act="usar" data-id="' + comida.id + '">Usar en el Día ' + E.diaActual + '</button>';
    } else if (enResultados) {
      pie = '<button type="button" class="btn secundario" data-act="dia" data-dia="' + n + '">Ver Día ' + n + '</button>';
    } else {
      pie = segmentoPorcion(x, n, b.id, 'Porción de ' + b.nombre.toLowerCase()) +
        '<button type="button" class="btn secundario con-ico" data-act="cambiar" data-dia="' + n + '" data-bloque="' + b.id +
        '" data-fk="cambiar-' + b.id + '">' + ico('cambio') + 'Intercambiar con comodín</button>';
    }
    return '<article class="tarjeta comida">' +
      '<div class="comida-cab">' + ico(b.id) + '<span>' + (enResultados && n ? 'Día ' + n + ', ' + b.nombre.toLowerCase() : b.nombre) + '</span>' +
      '<span class="tiempo">' + ico('reloj', 'chico') + comida.min + ' min</span></div>' +
      '<h3>' + esc(comida.nombre) + '</h3>' +
      (rasgos.length ? '<div class="rasgos">' + rasgos.join('') + '</div>' : '') +
      htmlMacros(sumar(cero(), comida.nutri, x)) +
      '<details data-dk="' + clave + '"><summary data-fk="s-' + clave + '">Ingredientes y preparación</summary><div class="detalle">' +
      htmlIngredientes(comida, x) +
      '<p>' + esc(comida.prep) + '</p><p><strong>Cambio rápido:</strong> ' + esc(comida.cambio) + '</p></div></details>' +
      '<div class="comida-pie">' + pie + '</div></article>';
  }

  function renderDias() {
    pintar($('#dias'), E.dias.map(function (_, i) {
      const n = i + 1;
      return '<button type="button" data-act="dia" data-dia="' + n + '" data-fk="dia-' + n + '"' + (n === E.diaActual ? ' aria-current="true"' : '') + '><span>Día</span>' + n + '</button>';
    }).join(''));
  }
  function centrarDia() {
    const cont = $('#dias');
    const act = cont.querySelector('[aria-current]');
    if (act) cont.scrollLeft = act.offsetLeft - cont.offsetLeft - (cont.clientWidth - act.offsetWidth) / 2;
  }

  function coincide(comida) {
    if (filtro === 'proteina' && !comida.altaProteina) return false;
    if (filtro === 'rapidos' && !comida.rapida) return false;
    if (filtro === 'sincocinar' && comida.cocina) return false;
    if (!busqueda) return true;
    const texto = normal(comida.nombre + ' ' + comida.bloque + ' ' + Object.keys(comida.ingredientes).map(function (id) { return D.INGREDIENTES[id].nombre; }).join(' '));
    // Acepta plurales simples: "huevos" encuentra "huevo".
    return normal(busqueda).split(/\s+/).filter(Boolean).every(function (p) {
      return texto.includes(p) || (p.length > 4 && texto.includes(p.replace(/(es|s)$/, '')));
    });
  }

  function renderPlan() {
    document.querySelectorAll('[data-act="filtro"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === filtro)); });
    renderDias();
    const buscando = !!busqueda || filtro !== 'todos';
    $('#resultados').hidden = !buscando;
    $('#dia-vista').hidden = buscando;
    if (buscando) return renderResultados();

    const n = E.diaActual;
    const xs = D.BLOQUES.map(function (b) { return diaE(n).comidas[b.id].x; });
    const igual = xs.every(function (x) { return x === xs[0]; }) ? xs[0] : null;
    pintar($('#comidas'),
      '<div class="dia-cab"><div class="dia-cab-fila"><h2>Día ' + n + '</h2>' +
      '<button type="button" class="btn-texto" data-act="reset-dia" data-fk="reset-dia">Restablecer el día</button></div>' +
      '<div class="porcion-dia"><span class="etiqueta">Porción de todo el día</span>' + segmentoPorcion(igual, n, 'todos', 'Porción de todo el día') + '</div>' +
      '<div class="mini">' + htmlMacros(totalDia(n)) + '</div></div>' +
      D.BLOQUES.map(function (b) { return htmlComida(comidaDe(n, b.id), n, false); }).join(''));
    renderPanel();
    renderExtras();
  }

  function renderResultados() {
    const del = [];
    for (let n = 1; n <= E.dias.length; n++) {
      D.BLOQUES.forEach(function (b) { const c = comidaDe(n, b.id); if (coincide(c)) del.push([c, n]); });
    }
    const comodines = Object.values(D.COMIDAS).filter(function (c) { return c.comodin && coincide(c); });
    const total = del.length + comodines.length;
    pintar($('#resultados'),
      '<div class="dia-cab-fila"><h2>' + (total === 1 ? '1 resultado' : total + ' resultados') + '</h2>' +
      '<button type="button" class="btn-texto" data-act="limpiar">Quitar búsqueda y filtros</button></div>' +
      (total ? '' : '<p>No hay comidas con esos criterios. Prueba con otro alimento o quita el filtro.</p>') +
      (del.length ? '<h3>En tu plan</h3><div class="dos-col">' + del.map(function (r) { return htmlComida(r[0], r[1], true); }).join('') + '</div>' : '') +
      (comodines.length ? '<h3>Comodines sin cocinar</h3><div class="dos-col">' + comodines.map(function (c) { return htmlComida(c, null, true); }).join('') + '</div>' : ''));
  }

  function renderPanel() {
    const n = E.diaActual;
    const t = totalDia(n);
    const barras = MACROS.map(function (m) {
      const meta = E.metas[m.k];
      const pct = Math.round(t[m.k] / meta * 100);
      const falta = meta - t[m.k];
      const paso = m.limite && pct > 110;
      const nota = falta > 0.5 ? 'faltan ' + nf0.format(falta) + ' ' + m.u : (falta < -0.5 ? nf0.format(-falta) + ' ' + m.u + ' por encima' : 'meta cumplida');
      return '<div class="barra-fila"><span><strong class="m-' + m.k + '">' + m.nombre + '</strong></span>' +
        '<span class="valor"><b>' + nf0.format(t[m.k]) + '</b> / ' + nf0.format(meta) + ' ' + m.u + '</span>' +
        '<span class="pista m-' + m.k + '" role="progressbar" aria-label="' + m.nombre + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.min(pct, 100) +
        '" aria-valuetext="' + pct + ' % de la meta"><i style="width:' + Math.min(pct, 100) + '%"></i></span>' +
        '<span class="ayuda ' + (paso ? 'exceso' : '') + '">' + nota + '</span><span class="valor ayuda">' + pct + ' %</span></div>';
    }).join('');
    const filas = D.BLOQUES.map(function (b) { return filaTabla(b.nombre, totalBloque(n, b.id)); });
    if (diaE(n).extras.length) filas.push(filaTabla('Extras', totalExtras(n)));
    pintar($('#panel'),
      '<div class="panel-cab"><h3>Tu Día ' + n + '</h3><a href="#resumen">Editar metas</a></div>' +
      '<div class="barras">' + barras + '</div>' +
      '<div class="tabla-scroll">' + tabla('Bloque', filas, filaTabla('Total', t)) + '</div>');
  }

  function filaTabla(nombre, n) {
    return '<tr><th scope="row">' + nombre + '</th>' + MACROS.map(function (m) { return '<td>' + nf0.format(n[m.k]) + '</td>'; }).join('') + '</tr>';
  }
  function tabla(primera, filas, pie) {
    return '<table><thead><tr><th scope="col">' + primera + '</th>' + MACROS.map(function (m) { return '<th scope="col">' + m.corto + '</th>'; }).join('') +
      '</tr></thead><tbody>' + filas.join('') + '</tbody>' + (pie ? '<tfoot>' + pie + '</tfoot>' : '') + '</table>';
  }

  function renderExtras() {
    const ex = diaE(E.diaActual).extras;
    pintar($('#extras'), ex.map(function (x) {
      return '<div class="extra"><span>' + esc(x.nombre) + '<small>' + nf2.format(x.cant) + (x.cant === 1 ? ' porción' : ' porciones') + ' · ' +
        nf0.format(x.nutri.kcal * x.cant) + ' kcal · ' + nf1.format(x.nutri.p * x.cant) + ' g de proteína</small></span>' +
        '<button type="button" class="btn-icono" data-act="quitar-extra" data-id="' + x.uid + '" aria-label="Quitar ' + esc(x.nombre) + '">' + ico('x') + '</button></div>';
    }).join(''));
  }

  function renderResumen() {
    const prom = promedio(totalDia);
    pintar($('#promedio'), '<div class="promedio">' + MACROS.map(function (m) {
      return '<div><span>' + m.nombre + ' al día</span><strong class="m-' + m.k + '">' + nf0.format(prom[m.k]) + ' <small>' + m.u + '</small></strong>' +
        '<span>' + nf0.format(prom[m.k] / E.metas[m.k] * 100) + ' % de tu meta</span></div>';
    }).join('') + '</div>');

    const filas = D.BLOQUES.map(function (b) { return filaTabla(b.nombre, promedio(function (n) { return totalBloque(n, b.id); })); });
    const ext = promedio(totalExtras);
    if (ext.kcal > 0 || ext.p > 0) filas.push(filaTabla('Extras', ext));
    pintar($('#prom-bloques'), tabla('Bloque', filas, filaTabla('Promedio', prom)));

    pintar($('#tabla-dias'), tabla('Día', E.dias.map(function (_, i) {
      return filaTabla('<button type="button" class="btn-texto" data-act="dia" data-dia="' + (i + 1) + '">Día ' + (i + 1) + '</button>', totalDia(i + 1));
    }), filaTabla('Promedio', prom)));
    notaMetas();
  }

  function renderMetas() {
    $('#form-metas').innerHTML = MACROS.map(function (m) {
      return '<div class="campo"><label for="meta-' + m.k + '">' + m.nombre + ' (' + m.u + ')</label>' +
        '<input id="meta-' + m.k + '" data-meta="' + m.k + '" type="number" inputmode="decimal" min="1" max="' + m.max + '" step="any" value="' + E.metas[m.k] + '"></div>';
    }).join('');
  }
  function notaMetas() {
    const k = E.metas.p * 4 + E.metas.g * 9 + E.metas.c * 4;
    const dif = Math.abs(k / E.metas.kcal - 1);
    $('#metas-nota').textContent = 'Tus metas de macros suman cerca de ' + nf0.format(k) + ' kcal' + (dif > 0.08 ? ', distinto de tu meta de calorías. Revisa si quieres que coincidan.' : '.');
  }

  function renderLista() {
    const L = E.lista;
    pintar($('#seg-personas'), [1, 2, 3, 4].map(function (n) {
      return '<button type="button" data-act="personas" data-n="' + n + '" data-fk="per-' + n + '" aria-pressed="' + (n === L.personas) + '">' + n + '</button>';
    }).join(''));
    pintar($('#seg-dias'), RANGOS.map(function (r) {
      return '<button type="button" data-act="rango" data-id="' + r.id + '" data-fk="ran-' + r.id + '" aria-pressed="' + (r.id === L.rango) + '">' + r.nombre + '</button>';
    }).join(''));
    const presu = L.presupuesto.activo;
    $('#presu-on').checked = presu;
    $('#presupuesto').hidden = !presu;

    const datos = construirLista();
    pintar($('#tiendas'), D.TIENDAS.map(function (t) {
      const items = datos.items.filter(function (i) { return i.tienda === t.id; });
      const listos = items.filter(function (i) { return i.listo; }).length;
      const todos = items.length > 0 && listos === items.length;
      return '<section class="tarjeta tienda" data-t="' + t.id + '" aria-label="' + t.nombre + '"><div class="franja" aria-hidden="true"></div>' +
        '<div class="tienda-cab"><div><h3>' + t.nombre + '</h3><p class="ayuda">' + t.nota + '</p></div>' +
        (items.length ? '<button type="button" class="btn-texto" data-act="marcar-tienda" data-t="' + t.id + '" data-fk="mt-' + t.id + '" data-v="' + (todos ? '' : '1') + '">' +
          (todos ? 'Desmarcar todo' : 'Marcar todo') + ' (' + listos + '/' + items.length + ')</button>' : '') + '</div>' +
        '<ul class="items">' + items.map(function (i) { return htmlItem(i, presu); }).join('') + '</ul>' +
        (presu ? '<div class="subtotal"><span>Subtotal</span><span data-sub="' + t.id + '"></span></div>' : '') + '</section>';
    }).join(''));

    const listos = datos.items.filter(function (i) { return i.listo; }).length;
    pintar($('#progreso-lista'), '<div class="dia-cab-fila"><p><strong class="num">' + listos + ' de ' + datos.items.length + '</strong> productos listos</p>' +
      (datos.ocultos ? '<button type="button" class="btn-texto" data-act="mostrar-ocultos">Restaurar ' + datos.ocultos + (datos.ocultos === 1 ? ' producto quitado' : ' productos quitados') + '</button>' : '') + '</div>');
    renderPresupuesto();
  }

  function htmlItem(i, presu) {
    const precio = E.lista.presupuesto.precios[i.id] || '';
    return '<li class="item' + (i.listo ? ' listo' : '') + '"><label class="item-check"><input type="checkbox" data-check="' + i.id + '" data-fk="ck-' + i.id + '"' + (i.listo ? ' checked' : '') + '>' +
      '<span><span class="nombre">' + esc(i.nombre) + '</span>' + (i.texto ? '<small>' + esc(i.texto) + '</small>' : '') + '</span></label>' +
      '<button type="button" class="btn-icono" data-act="opciones" data-id="' + i.id + '" data-fk="op-' + i.id + '" aria-expanded="false" aria-controls="op-' + i.id +
      '" aria-label="Opciones de ' + esc(i.nombre) + '"><span class="mas" aria-hidden="true">⋯</span></button>' +
      (presu ? '<div class="item-precio"><label for="pr-' + i.id + '">Precio por ' + esc(i.base) + '</label><input id="pr-' + i.id + '" data-precio="' + i.id +
        '" type="number" inputmode="numeric" min="0" max="100000000" step="any" placeholder="COP" value="' + precio + '"></div>' : '') +
      '<div class="item-op" id="op-' + i.id + '" hidden><div class="campo"><label for="ti-' + i.id + '">Comprar en</label><select id="ti-' + i.id + '" data-mover="' + i.id + '">' +
      D.TIENDAS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === i.tienda ? ' selected' : '') + '>' + t.nombre + '</option>'; }).join('') +
      '</select></div><button type="button" class="btn peligro" data-act="quitar-item" data-id="' + i.id + '">Quitar de la lista</button></div></li>';
  }

  function renderPresupuesto() {
    const P = E.lista.presupuesto;
    if (!P.activo) return;
    const items = construirLista().items;
    let total = 0, sinPrecio = 0;
    D.TIENDAS.forEach(function (t) {
      let sub = 0;
      items.filter(function (i) { return i.tienda === t.id; }).forEach(function (i) {
        sub += costo(i);
        if (!P.precios[i.id]) sinPrecio++;
      });
      total += sub;
      const el = $('[data-sub="' + t.id + '"]');
      if (el) el.textContent = cop(sub);
    });
    const resta = P.tope - total;
    $('#presu-total').innerHTML = '<p>Total estimado: <strong>' + cop(total) + '</strong></p>' +
      (P.tope ? '<p class="' + (resta < 0 ? 'exceso' : '') + '">' + (resta < 0 ? 'Te pasas por ' + cop(-resta) : 'Te quedan ' + cop(resta)) + '</p>' : '') +
      (sinPrecio ? '<p class="ayuda">' + sinPrecio + (sinPrecio === 1 ? ' producto sin precio' : ' productos sin precio') + '</p>' : '');
  }

  function render() {
    if (vista === 'plan') renderPlan();
    else if (vista === 'resumen') renderResumen();
    else if (vista === 'lista') renderLista();
  }
  function cambiarYGuardar() { guardar(); render(); }

  // ---------- Intercambio ----------
  function abrirCambio(n, bloque) {
    cambio = { dia: n, bloque: bloque };
    const actual = comidaDe(n, bloque);
    const x = diaE(n).comidas[bloque].x;
    const b = D.BLOQUES.find(function (q) { return q.id === bloque; });
    const lista = Object.values(D.COMIDAS).filter(function (c) { return c.bloque === bloque && c.id !== actual.id; });
    // Más parecidas primero: la proteína pesa más que las calorías.
    const distancia = function (c) { return Math.abs(c.nutri.p - actual.nutri.p) * 8 + Math.abs(c.nutri.kcal - actual.nutri.kcal); };
    lista.sort(function (a, z) { return distancia(a) - distancia(z); });
    const signo = function (v, u) { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '±') + nf0.format(Math.abs(r)) + ' ' + u; };
    const opcion = function (c) {
      return '<button type="button" class="opcion" data-act="elegir" data-id="' + c.id + '"><strong>' + esc(c.nombre) + '</strong>' +
        '<span>' + nf0.format(c.nutri.kcal * x) + ' kcal · ' + nf0.format(c.nutri.p * x) + ' g de proteína · ' + c.min + ' min</span>' +
        '<span>Frente a la actual: ' + signo((c.nutri.kcal - actual.nutri.kcal) * x, 'kcal') + ', ' + signo((c.nutri.p - actual.nutri.p) * x, 'g de proteína') + '</span></button>';
    };
    const original = D.COMIDAS[D.DIAS[n - 1][bloque]];
    $('#dlg-titulo').textContent = b.nombre + ' del Día ' + n;
    $('#dlg-cuerpo').innerHTML = '<p>Ahora tienes: <strong>' + esc(actual.nombre) + '</strong></p>' +
      (original.id !== actual.id ? '<h3>Comida original del plan</h3>' + opcion(original) : '') +
      '<h3>Comodines sin cocinar</h3>' + lista.filter(function (c) { return c.comodin; }).map(opcion).join('') +
      '<h3>Otras opciones equivalentes</h3>' + lista.filter(function (c) { return !c.comodin && c.id !== original.id; }).map(opcion).join('');
    $('#dlg-cambio').showModal();
    $('#dlg-cuerpo').scrollTop = 0;
  }
  function ponerComida(n, bloque, id) {
    const antes = foto();
    diaE(n).comidas[bloque].id = id;
    cambiarYGuardar();
    toast('Día ' + n + ': ' + D.COMIDAS[id].nombre, antes);
  }

  // ---------- Avisos con deshacer ----------
  const foto = function () { return JSON.stringify(E); };
  let previo = null, reloj = null;
  function toast(msg, antes) {
    previo = antes || null;
    const el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (antes ? '<button type="button" data-act="deshacer">Deshacer</button>' : '');
    el.classList.add('ver');
    clearTimeout(reloj);
    reloj = setTimeout(function () { el.classList.remove('ver'); }, antes ? 7000 : 3500);
  }

  // ---------- Exportar / importar ----------
  function descargar(nombre, contenido, tipo) {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo + ';charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function textoLista() {
    const L = E.lista;
    const datos = construirLista();
    const rango = RANGOS.find(function (r) { return r.id === L.rango; });
    const out = ['MERCADO 15D: LISTA DE MERCADO', rango.nombre + ', ' + L.personas + (L.personas === 1 ? ' persona' : ' personas'), ''];
    let total = 0;
    D.TIENDAS.forEach(function (t) {
      const items = datos.items.filter(function (i) { return i.tienda === t.id; });
      if (!items.length) return;
      out.push(t.nombre.toUpperCase());
      items.forEach(function (i) {
        const c = L.presupuesto.activo ? costo(i) : 0;
        total += c;
        out.push((i.listo ? '[x] ' : '[ ] ') + i.nombre + (i.texto ? ': ' + i.texto : '') + (c ? ' = ' + cop(c) : ''));
      });
      out.push('');
    });
    if (total) out.push('Total estimado: ' + cop(total), '');
    out.push('Cantidades aproximadas.');
    return out.join('\n');
  }
  function copiarTexto(txt) {
    const viejo = function () {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    };
    const fin = function (ok) { toast(ok ? 'Lista copiada' : 'No se pudo copiar. Usa «Exportar TXT».'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(function () { fin(true); }, function () { fin(viejo()); });
    } else fin(viejo());
  }
  function importar(archivo) {
    archivo.text().then(function (txt) {
      const raw = JSON.parse(txt);
      if (!esObj(raw) || raw.app !== CLAVE || !esObj(raw.ajustes)) throw new Error('formato');
      const antes = foto();
      E = sanear(raw.ajustes);
      todo();
      toast('Ajustes importados', antes);
    }).catch(function () { toast('Ese archivo no es un JSON exportado desde Mercado 15D.'); });
  }

  // ---------- Tema y navegación ----------
  function aplicarTema() {
    const tema = E.tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
    document.documentElement.dataset.tema = tema;
    const btn = $('#btn-tema');
    btn.setAttribute('aria-label', tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    btn.innerHTML = ico(tema === 'oscuro' ? 'sol' : 'luna');
    $('meta[name="theme-color"]').content = tema === 'oscuro' ? '#16221c' : '#1d6b43';
  }
  function navegar() {
    const h = location.hash.slice(1);
    if (h === 'contenido' && document.querySelector('.nav [aria-current]')) return; // enlace "Saltar al contenido"
    const nueva = ['plan', 'resumen', 'lista', 'guia'].includes(h) ? h : 'plan';
    const cambia = nueva !== vista;
    vista = nueva;
    document.querySelectorAll('.vista').forEach(function (v) { v.hidden = v.id !== 'v-' + vista; });
    document.querySelectorAll('.nav a').forEach(function (a) {
      if (a.dataset.vista === vista) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    render();
    if (vista === 'plan') centrarDia();
    if (cambia) window.scrollTo(0, 0);
  }
  function irADia(n) {
    E.diaActual = n; filtro = 'todos'; busqueda = ''; $('#buscar').value = '';
    guardar();
    if (vista !== 'plan') location.hash = 'plan'; else { renderPlan(); centrarDia(); }
  }
  // Refresca todo tras importar, deshacer o borrar.
  function todo() {
    guardar(); aplicarTema(); renderMetas();
    $('#presu-tope').value = E.lista.presupuesto.tope || '';
    render();
    if (vista === 'plan') centrarDia();
  }

  // ---------- Eventos ----------
  const acciones = {
    tema: function () {
      E.tema = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
      guardar(); aplicarTema();
    },
    filtro: function (d) { filtro = d.v; renderPlan(); },
    limpiar: function () { filtro = 'todos'; busqueda = ''; $('#buscar').value = ''; renderPlan(); $('#buscar').focus(); },
    dia: function (d) { irADia(Number(d.dia)); },
    porcion: function (d) {
      const comidas = diaE(Number(d.dia)).comidas;
      D.BLOQUES.forEach(function (b) { if (d.bloque === 'todos' || d.bloque === b.id) comidas[b.id].x = Number(d.x); });
      cambiarYGuardar();
    },
    cambiar: function (d) { abrirCambio(Number(d.dia), d.bloque); },
    'cerrar-dlg': function () { $('#dlg-cambio').close(); },
    elegir: function (d) {
      const c = cambio;
      $('#dlg-cambio').close();
      ponerComida(c.dia, c.bloque, d.id);
    },
    usar: function (d) {
      const n = E.diaActual;
      filtro = 'todos'; busqueda = ''; $('#buscar').value = '';
      ponerComida(n, D.COMIDAS[d.id].bloque, d.id);
    },
    'reset-dia': function () {
      const antes = foto(), n = E.diaActual;
      E.dias[n - 1] = diaInicial(n - 1);
      cambiarYGuardar();
      toast('Día ' + n + ' restablecido: comidas, porciones y extras', antes);
    },
    'quitar-extra': function (d) {
      const antes = foto(), dia = diaE(E.diaActual);
      dia.extras = dia.extras.filter(function (x) { return x.uid !== d.id; });
      cambiarYGuardar();
      toast('Extra quitado', antes);
    },
    'metas-def': function () {
      const antes = foto();
      E.metas = Object.assign({}, D.METAS);
      renderMetas(); cambiarYGuardar();
      toast('Metas por defecto restauradas', antes);
    },
    personas: function (d) { E.lista.personas = Number(d.n); cambiarYGuardar(); },
    rango: function (d) { E.lista.rango = d.id; cambiarYGuardar(); },
    'marcar-tienda': function (d) {
      construirLista().items.filter(function (i) { return i.tienda === d.t; }).forEach(function (i) { marcar(i.id, !!d.v); });
      cambiarYGuardar();
    },
    opciones: function (d, btn) {
      const p = document.getElementById('op-' + d.id);
      p.hidden = !p.hidden;
      btn.setAttribute('aria-expanded', String(!p.hidden));
    },
    'quitar-item': function (d) {
      const antes = foto(), L = E.lista;
      if (d.id.startsWith('m_')) {
        L.manuales = L.manuales.filter(function (m) { return m.id !== d.id; });
        delete L.presupuesto.precios[d.id];
      } else L.ocultos[d.id] = true;
      cambiarYGuardar();
      toast('Producto quitado de la lista', antes);
    },
    'mostrar-ocultos': function () { E.lista.ocultos = {}; cambiarYGuardar(); },
    copiar: function () { copiarTexto(textoLista()); },
    'exp-txt': function () { descargar('lista-mercado-15d.txt', '\ufeff' + textoLista().replace(/\n/g, '\r\n'), 'text/plain'); toast('Lista exportada en TXT'); },
    'exp-json': function () {
      descargar('mercado-15d-ajustes.json', JSON.stringify({ app: CLAVE, version: 1, exportado: new Date().toISOString(), ajustes: E }, null, 2), 'application/json');
      toast('Ajustes exportados en JSON');
    },
    'imp-json': function () { $('#archivo-json').click(); },
    'reset-todo': function () {
      if (!confirm('¿Borrar metas, intercambios, porciones, extras y lista de este navegador?')) return;
      const antes = foto(), tema = E.tema;
      E = estadoInicial(); E.tema = tema;
      todo();
      toast('Ajustes borrados', antes);
    },
    deshacer: function () {
      if (!previo) return;
      E = JSON.parse(previo); previo = null;
      todo();
      $('#toast').classList.remove('ver');
    }
  };
  function marcar(id, v) {
    const m = E.lista.manuales.find(function (x) { return x.id === id; });
    if (m) m.listo = v;
    else if (v) E.lista.marcados[id] = true;
    else delete E.lista.marcados[id];
  }

  document.addEventListener('click', function (ev) {
    const btn = ev.target.closest('[data-act]');
    if (btn && acciones[btn.dataset.act]) acciones[btn.dataset.act](btn.dataset, btn);
  });
  $('#dlg-cambio').addEventListener('click', function (ev) { if (ev.target === this) this.close(); });
  $('#dlg-cambio').addEventListener('close', function () {
    // El botón que abrió el diálogo pudo haberse vuelto a pintar.
    const c = cambio; cambio = null;
    if (c) setTimeout(function () { const b = $('[data-fk="cambiar-' + c.bloque + '"]'); if (b) b.focus({ preventScroll: true }); }, 0);
  });

  document.addEventListener('change', function (ev) {
    const t = ev.target;
    if (t.dataset.check) { marcar(t.dataset.check, t.checked); cambiarYGuardar(); }
    else if (t.dataset.mover) {
      const m = E.lista.manuales.find(function (x) { return x.id === t.dataset.mover; });
      if (m) m.tienda = t.value; else E.lista.tiendas[t.dataset.mover] = t.value;
      cambiarYGuardar();
    } else if (t.id === 'presu-on') { E.lista.presupuesto.activo = t.checked; cambiarYGuardar(); }
    else if (t.id === 'extra-sel') $('#extra-propio').hidden = t.value !== 'propio';
    else if (t.id === 'archivo-json' && t.files[0]) { importar(t.files[0]); t.value = ''; }
    else if (t.dataset.meta) t.value = E.metas[t.dataset.meta]; // descarta valores inválidos
  });

  // Los campos numéricos actualizan totales sin volver a pintar el campo que se edita.
  document.addEventListener('input', function (ev) {
    const t = ev.target;
    if (t.id === 'buscar') { busqueda = t.value.trim(); renderPlan(); }
    else if (t.dataset.meta) {
      const m = MACROS.find(function (x) { return x.k === t.dataset.meta; });
      const v = numero(t.value, 1, m.max, null);
      if (v !== null) { E.metas[m.k] = v; guardar(); renderResumen(); }
    } else if (t.dataset.precio) {
      const v = numero(t.value, 0, 1e8, 0);
      if (v) E.lista.presupuesto.precios[t.dataset.precio] = v; else delete E.lista.presupuesto.precios[t.dataset.precio];
      guardar(); renderPresupuesto();
    } else if (t.id === 'presu-tope') { E.lista.presupuesto.tope = numero(t.value, 0, 1e9, 0); guardar(); renderPresupuesto(); }
    else if (t.form && t.form.id === 'form-gramo') compararGramo();
  });

  function compararGramo() {
    const val = function (id) { return Number($(id).value); };
    const a = val('#ga-p') / val('#ga-g') * 100, b = val('#gb-p') / val('#gb-g') * 100;
    const okA = Number.isFinite(a) && a > 0, okB = Number.isFinite(b) && b > 0;
    const txt = function (n, v) { return n + ': ' + cop(v) + ' por 100 g'; };
    let r = 'Escribe precio y contenido para comparar.';
    if (okA && okB) {
      const dif = Math.abs(a - b) / Math.max(a, b) * 100;
      r = txt('A', a) + '. ' + txt('B', b) + '. ' + (dif < 0.5 ? 'Cuestan lo mismo.' : 'Conviene ' + (a < b ? 'A' : 'B') + ': ' + nf0.format(dif) + ' % más barata.');
    } else if (okA) r = txt('A', a);
    else if (okB) r = txt('B', b);
    $('#gramo-res').textContent = r;
  }

  $('#form-extra').addEventListener('submit', function (ev) {
    ev.preventDefault();
    const cant = numero($('#extra-cant').value, 0.01, 100, 1);
    const sel = $('#extra-sel').value;
    let nombre, nutri;
    if (sel === 'propio') {
      nombre = $('#ex-nombre').value.trim() || 'Extra';
      nutri = cero();
      MACROS.forEach(function (m) { nutri[m.k] = numero($('#ex-' + m.k).value, 0, 10000, 0); });
      if (!MACROS.some(function (m) { return nutri[m.k] > 0; })) { toast('Escribe al menos las calorías del extra.'); $('#ex-kcal').focus(); return; }
    } else {
      const x = D.EXTRAS.find(function (q) { return q.id === sel; });
      nombre = x.nombre; nutri = Object.assign({}, x.nutri);
    }
    diaE(E.diaActual).extras.push({ uid: nuevoId(), nombre: nombre, cant: cant, nutri: nutri });
    cambiarYGuardar();
    this.reset();
    $('#extra-propio').hidden = true;
    toast(nombre + ' sumado al Día ' + E.diaActual);
  });

  $('#form-item').addEventListener('submit', function (ev) {
    ev.preventDefault();
    const nombre = $('#it-nombre').value.trim();
    if (!nombre) return;
    const tienda = $('#it-tienda').value;
    E.lista.manuales.push({ id: 'm_' + nuevoId(), nombre: nombre, cant: $('#it-cant').value.trim(), tienda: tienda, listo: false });
    cambiarYGuardar();
    this.reset();
    $('#it-tienda').value = tienda;
    $('#it-nombre').focus();
    toast(nombre + ' agregado');
  });
  ['#form-metas', '#form-gramo'].forEach(function (f) { $(f).addEventListener('submit', function (ev) { ev.preventDefault(); }); });

  window.addEventListener('hashchange', navegar);
  // Mantiene sincronizadas dos pestañas abiertas del mismo sitio.
  window.addEventListener('storage', function (ev) {
    if (ev.key === CLAVE && ev.newValue) { E = cargar(); aplicarTema(); renderMetas(); $('#presu-tope').value = E.lista.presupuesto.tope || ''; render(); }
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (!E.tema) aplicarTema(); });

  // ---------- Inicio ----------
  $('#extra-sel').innerHTML = D.EXTRAS.map(function (x) { return '<option value="' + x.id + '">' + esc(x.nombre) + '</option>'; }).join('') + '<option value="propio">Otro (escribir valores)</option>';
  $('#it-tienda').innerHTML = D.TIENDAS.map(function (t) { return '<option value="' + t.id + '">' + t.nombre + '</option>'; }).join('');
  $('#presu-tope').value = E.lista.presupuesto.tope || '';
  aplicarTema();
  renderMetas();
  navegar();
})();
