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
    { id: '7a', desde: 1, hasta: 7 },
    { id: '7b', desde: 8, hasta: 15 },
    { id: '15', desde: 1, hasta: 15 }
  ];
  // Calendario: el Día 1 es D.INICIO.
  const fecha = function (n) { return new Date(D.INICIO[0], D.INICIO[1] - 1, D.INICIO[2] + n - 1); };
  const conFormato = function (op) {
    const f = new Intl.DateTimeFormat('es-CO', op);
    return function (n) { return f.format(fecha(n)); };
  };
  const semana = conFormato({ weekday: 'short' }), mes = conFormato({ month: 'short' });
  const fechaLarga = conFormato({ weekday: 'long', day: 'numeric', month: 'long' });
  const fechaCompleta = conFormato({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fechaCorta = function (n) { return semana(n).replace('.', '') + ' ' + fecha(n).getDate() + ' ' + mes(n).replace('.', ''); };
  const diaMes = conFormato({ day: 'numeric', month: 'long' });
  RANGOS.forEach(function (r) { r.nombre = (r.hasta - r.desde + 1) + ' días (' + diaMes(r.desde) + ' al ' + diaMes(r.hasta) + ')'; });
  // Número de día del plan que corresponde a hoy, o 0 si hoy está por fuera.
  const hoy = function () {
    const a = new Date();
    for (let n = 1; n <= D.DIAS.length; n++) if (fecha(n).toDateString() === a.toDateString()) return n;
    return 0;
  };
  const CATEGORIAS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Salsa', 'Postre', 'Otro'];
  const TANDAS = D.SALSAS.concat(D.VINAGRETAS);
  const SUBS = ['salsas', 'vinagretas', 'pollo', 'reels', 'misrecetas'];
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
      plan: D.VERSION_PLAN,
      tema: null,
      metas: Object.assign({}, D.METAS),
      diaActual: 1,
      dias: D.DIAS.map(function (_, i) { return diaInicial(i); }),
      lista: {
        personas: 1, rango: '15', salsas: {}, marcados: {}, ocultos: {}, tiendas: {}, manuales: [],
        presupuesto: { activo: false, tope: 0, precios: {} }
      },
      reels: [],
      recetas: []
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
          // Al cambiar de versión, lo que seguía igual al plan anterior toma el plan nuevo.
          if (raw.plan !== D.VERSION_PLAN && c.id === D.DIAS_V1[i][b.id]) c.id = D.DIAS[i][b.id];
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
      if (esObj(l.salsas)) TANDAS.forEach(function (s) { if (l.salsas[s.id] === true) e.lista.salsas[s.id] = true; });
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
    const texto = function (v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; };
    const cat = function (v) { return CATEGORIAS.includes(v) ? v : 'Otro'; };
    if (Array.isArray(raw.reels)) raw.reels.filter(esObj).slice(0, 1000).forEach(function (r) {
      const url = leerEnlace(texto(r.url, 2000));
      if (url) e.reels.push({ id: 'v_' + nuevoId(), url: url, nombre: texto(r.nombre, 100) || 'Receta sin nombre', cat: cat(r.cat), nota: texto(r.nota, 300), hecha: r.hecha === true });
    });
    if (Array.isArray(raw.recetas)) {
      const vistos = {};
      raw.recetas.filter(esObj).slice(0, 500).forEach(function (r) {
        // El id se conserva porque enlaza la receta con su foto.
        const id = /^r_[a-z0-9]{4,40}$/.test(r.id) && !vistos[r.id] ? r.id : 'r_' + nuevoId();
        vistos[id] = true;
        const n = {};
        MACROS.forEach(function (m) { n[m.k] = numero(esObj(r.nutri) ? r.nutri[m.k] : 0, 0, 10000, 0); });
        e.recetas.push({
          id: id, nombre: texto(r.nombre, 100) || 'Receta sin nombre', cat: cat(r.cat),
          min: numero(r.min, 0, 1440, 0), porc: numero(r.porc, 0, 100, 0),
          ing: texto(r.ing, 4000), prep: texto(r.prep, 8000), enlace: leerEnlace(texto(r.enlace, 2000)) || '', nutri: n
        });
      });
    }
    return e;
  }

  // Extrae el primer enlace http(s) de un texto pegado. Devuelve null si no hay uno válido.
  function leerEnlace(txt) {
    let s = String(txt || '').trim();
    const m = s.match(/https?:\/\/[^\s<>"']+/i);
    if (m) s = m[0];
    else if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*$/i.test(s)) s = 'https://' + s;
    else return null;
    try {
      const u = new URL(s);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
    } catch (err) { return null; }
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
  if (hoy()) E.diaActual = hoy(); // durante el plan, abre en el día de hoy
  let filtro = 'todos';
  let busqueda = '';
  let vista = 'plan';
  let sub = 'salsas';
  let catReel = 'Todos';
  let porcPollo = 1;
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

  // Pasa de lo que piden las recetas a lo que se compra en la tienda.
  function calcularCompra(g, bruto) {
    if (!g.pack) {
      if (g.u === 'und') {
        const n = Math.ceil(bruto - 1e-9);
        return { texto: n + ' und', uso: '', unidades: n, base: 'unidad', resto: 0 };
      }
      const gramos = Math.ceil(bruto / 50 - 1e-9) * 50;
      return { texto: textoCantidad(gramos, 'g') + ' · ' + nf1.format(gramos / 500) + ' lb', uso: '', unidades: gramos / 500, base: 'libra (500 g)', resto: 0 };
    }
    const tam = g.pack[0], chico = g.packChico;
    let n = Math.floor(bruto / tam + 1e-9), extra = 0;
    const falta = bruto - n * tam;
    // Si con los empaques completos falta 6 % o menos, no se abre otro.
    if (falta > 1e-6 && !(n > 0 && falta <= bruto * 0.06)) {
      if (chico && falta <= chico[0]) extra = 1; else n++;
    }
    const comprado = n * tam + (extra ? chico[0] : 0), sobra = comprado - bruto;
    const partes = [];
    if (n) partes.push(n + ' ' + (n === 1 ? g.pack[1] : g.pack[2]) + ' (' + g.pack[3] + ')');
    if (extra) partes.push('1 ' + chico[1]);
    const usa = g.u === 'und' ? Math.ceil(bruto - 1e-9) : Math.ceil(bruto / 10 - 1e-9) * 10;
    let uso = 'Usas ' + textoCantidad(usa, g.u);
    if (sobra < -1e-6) uso += ', alcanza casi justo';
    else if (sobra / comprado >= 0.2) uso += ', te sobran ' + textoCantidad(g.u === 'und' ? Math.floor(sobra) : Math.round(sobra / 10) * 10, g.u);
    return { texto: partes.join(' + '), uso: uso, unidades: comprado / tam, base: g.pack[1] + ' ' + g.pack[3], resto: Math.max(0, sobra / comprado) };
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
    // Cada salsa elegida suma una tanda completa.
    TANDAS.forEach(function (s) {
      if (L.salsas[s.id]) Object.keys(s.ing).forEach(function (id) { suma[id] = (suma[id] || 0) + s.ing[id]; });
    });
    const items = [];
    Object.keys(D.INGREDIENTES).forEach(function (id) {
      if (!suma[id]) return;
      const g = D.INGREDIENTES[id];
      const compra = calcularCompra(g, suma[id] * (g.merma || 1));
      items.push(Object.assign({
        id: id, nombre: g.nombre, tienda: L.tiendas[id] || g.tienda, listo: !!L.marcados[id],
        despensa: D.DESPENSA.includes(id) && compra.resto >= 0.4
      }, compra));
    });
    D.FIJOS.forEach(function (f) {
      const cant = f.cant * (f.porPersona ? L.personas : 1);
      items.push({
        id: f.id, nombre: f.nombre, tienda: L.tiendas[f.id] || f.tienda,
        texto: cant + ' ' + f.und + (f.unaVez ? ' · compra única' : ''),
        unidades: cant, base: f.und === 'cabezas' ? 'cabeza' : (f.und === 'und' ? 'unidad' : f.und), listo: !!L.marcados[f.id], despensa: !!f.despensa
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

  function htmlVinagreta(comida) {
    if (!comida.vinagreta) return '';
    const v = TANDAS.find(function (x) { return x.id === comida.vinagreta; });
    return '<p class="con-vinagreta">Ensalada con ' + v.nombre.toLowerCase() + ' <button type="button" class="btn-texto" data-act="ver-vinagreta" data-id="' + v.id + '">Ver receta</button></p>';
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
      '<div class="comida-cab">' + ico(b.id) + '<span>' + (enResultados && n ? 'Día ' + n + ' (' + fechaCorta(n) + '), ' + b.nombre.toLowerCase() : b.nombre) + '</span>' +
      '<span class="tiempo">' + ico('reloj', 'chico') + comida.min + ' min</span></div>' +
      '<h3>' + esc(comida.nombre) + '</h3>' +
      (rasgos.length ? '<div class="rasgos">' + rasgos.join('') + '</div>' : '') + htmlVinagreta(comida) +
      htmlMacros(sumar(cero(), comida.nutri, x)) +
      '<details data-dk="' + clave + '"><summary data-fk="s-' + clave + '">Ingredientes y preparación</summary><div class="detalle">' +
      htmlIngredientes(comida, x) +
      '<p>' + esc(comida.prep) + '</p><p><strong>Cambio rápido:</strong> ' + esc(comida.cambio) + '</p></div></details>' +
      '<div class="comida-pie">' + pie + '</div></article>';
  }

  function renderDias() {
    pintar($('#dias'), E.dias.map(function (_, i) {
      const n = i + 1;
      return '<button type="button" data-act="dia" data-dia="' + n + '" data-fk="dia-' + n + '"' + (n === E.diaActual ? ' aria-current="true"' : '') +
        ' aria-label="Día ' + n + ', ' + fechaCompleta(n) + (n === hoy() ? ', hoy' : '') + '"><span>' + (n === hoy() ? 'hoy' : semana(n).replace('.', '')) + '</span>' + fecha(n).getDate() + '<span>' + mes(n).replace('.', '') + '</span></button>';
    }).join(''));
  }
  function centrarDia() {
    const cont = $('#dias');
    const act = cont.querySelector('[aria-current]');
    if (act) cont.scrollLeft = act.offsetLeft - cont.offsetLeft - (cont.clientWidth - act.offsetWidth) / 2;
  }

  function coincide(comida) {
    if (filtro === 'proteina' && !comida.altaProteina) return false;
    if (filtro === 'pescadopollo' && !comida.pescadoPollo) return false;
    if (filtro === 'rapidos' && !comida.rapida) return false;
    if (filtro === 'sincocinar' && comida.cocina) return false;
    if (!busqueda) return true;
    const texto = normal(comida.nombre + (comida.vinagreta ? ' vinagreta ensalada ' : ' ') + comida.bloque + ' ' + Object.keys(comida.ingredientes).map(function (id) { return D.INGREDIENTES[id].nombre; }).join(' '));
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
      '<div class="dia-cab"><div class="dia-cab-fila"><h2>Día ' + n + ' <small>' + fechaLarga(n) + '</small></h2>' +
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
      return filaTabla('<button type="button" class="btn-texto" data-act="dia" data-dia="' + (i + 1) + '">Día ' + (i + 1) + '</button> <span class="ayuda">' + fechaCorta(i + 1) + '</span>', totalDia(i + 1));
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
        '<ul class="items">' + items.filter(function (i) { return !i.despensa; }).map(function (i) { return htmlItem(i, presu); }).join('') + '</ul>' +
        (items.some(function (i) { return i.despensa; }) ? '<div class="despensa"><h4>Despensa</h4><p class="ayuda">Rinden más que estos días. Revisa primero si ya tienes en casa.</p></div><ul class="items">' +
          items.filter(function (i) { return i.despensa; }).map(function (i) { return htmlItem(i, presu); }).join('') + '</ul>' : '') +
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
      '<span><span class="nombre">' + esc(i.nombre) + '</span>' + (i.texto ? '<small>' + esc(i.texto) + '</small>' : '') + (i.uso ? '<small class="uso">' + i.uso + '</small>' : '') + '</span></label>' +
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
    else if (vista === 'recetas') renderRecetas();
  }
  function cambiarYGuardar() { guardar(); render(); }

  // ---------- Intercambio ----------
  function abrirCambio(n, bloque) {
    cambio = { dia: n, bloque: bloque };
    const actual = comidaDe(n, bloque);
    const x = diaE(n).comidas[bloque].x;
    const b = D.BLOQUES.find(function (q) { return q.id === bloque; });
    const lista = Object.values(D.COMIDAS).filter(function (c) { return c.bloque === bloque && c.id !== actual.id; });
    // Más parecidas primero: la proteína pesa más que las calorías, y res y cerdo van después.
    const distancia = function (c) { return (c.carneRoja ? 150 : 0) + Math.abs(c.nutri.p - actual.nutri.p) * 8 + Math.abs(c.nutri.kcal - actual.nutri.kcal); };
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

  // ---------- Recetas: salsas, reels y propias ----------
  function renderRecetas() {
    SUBS.forEach(function (s) { $('#s-' + s).hidden = s !== sub; });
    document.querySelectorAll('.subnav a').forEach(function (a) {
      if (a.dataset.sub === sub) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const nav = $('.subnav'), act = nav.querySelector('[aria-current]');
    nav.scrollLeft = act.offsetLeft - nav.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2;
    if (sub === 'salsas') renderTandas('#c-salsas', D.SALSAS);
    else if (sub === 'vinagretas') renderTandas('#c-vinagretas', D.VINAGRETAS);
    else if (sub === 'pollo') renderPollo();
    else if (sub === 'reels') renderReels();
    else renderMisRecetas();
  }

  // Días del plan que usan una vinagreta, con los intercambios actuales.
  function diasCon(id) {
    const out = [];
    for (let n = 1; n <= E.dias.length; n++) D.BLOQUES.forEach(function (b) {
      if (comidaDe(n, b.id).vinagreta === id) out.push(fechaCorta(n) + ' (' + b.nombre.toLowerCase() + ')');
    });
    return out;
  }

  // Salsas y vinagretas comparten la misma tarjeta.
  function renderTandas(sel, lista) {
    pintar($(sel), lista.map(function (s) {
      const dias = diasCon(s.id);
      const en = !!E.lista.salsas[s.id];
      return '<article class="tarjeta receta comida"><h3>' + s.nombre + '</h3>' +
        '<div class="rasgos"><span>' + s.min + ' min</span><span>Rinde ' + s.rinde + ' porciones de ' + s.porcion + '</span></div>' +
        htmlMacros(s.nutri) + '<p><strong>Va con:</strong> ' + s.usos + '</p>' +
        (dias.length ? '<p class="plataforma">En tu plan: ' + dias.join(', ') + '</p>' : '') +
        '<details data-dk="' + s.id + '"><summary data-fk="s-' + s.id + '">Ver receta</summary><div class="detalle">' + htmlIngredientes({ ingredientes: s.ing }, 1) +
        '<p><strong>Al gusto:</strong> ' + s.alGusto + '</p><br><ol>' + s.pasos.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>' +
        '<p><strong>Consejo:</strong> ' + s.tip + '</p><p><strong>Conservación:</strong> ' + s.guarda + '.</p></div></details>' +
        '<div class="acciones"><button type="button" class="btn ' + (en ? 'secundario' : '') + '" data-act="salsa-lista" data-id="' + s.id + '" data-fk="sl-' + s.id + '">' +
        (en ? 'Quitar de la lista' : dias.length ? 'Agregar tanda extra a la lista' : 'Agregar a la lista') + '</button>' +
        '<button type="button" class="btn secundario" data-act="salsa-dia" data-id="' + s.id + '" data-fk="sd-' + s.id + '">Sumar al Día ' + E.diaActual + '</button></div></article>';
    }).join(''));
  }

  function renderPollo() {
    pintar($('#pollo-porc'), [1, 2, 3, 4].map(function (n) {
      return '<button type="button" data-act="pollo-porc" data-n="' + n + '" data-fk="pp-' + n + '" aria-pressed="' + (n === porcPollo) + '">' + n + (n === 1 ? ' porción' : '') + '</button>';
    }).join(''));
    pintar($('#c-pollo'), D.POLLO.map(function (r) {
      const c = D.COMIDAS[r.id];
      const enPlan = diaE(E.diaActual).comidas[c.bloque].id === c.id;
      const b = c.bloque === 'cena' ? 'la cena' : 'el almuerzo';
      return '<article class="tarjeta receta comida"><h3>' + c.nombre + '</h3>' +
        '<div class="rasgos"><span>' + (c.bloque === 'cena' ? 'Cena' : 'Almuerzo') + '</span><span>' + c.min + ' min</span>' + (c.altaProteina ? '<span class="ap">Alto en proteína</span>' : '') + '</div>' +
        htmlVinagreta(c) + htmlMacros(c.nutri) +
        '<details data-dk="' + r.id + '"><summary data-fk="s-' + r.id + '">Ver receta</summary><div class="detalle">' + htmlIngredientes(c, porcPollo) +
        '<p><strong>Al gusto:</strong> ' + r.alGusto + '</p><br><ol>' + r.pasos.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>' +
        '<p><strong>Consejo:</strong> ' + r.tip + '</p></div></details>' +
        '<div class="acciones">' + (enPlan ? '<p class="plataforma">Ya es ' + b + ' del Día ' + E.diaActual + '</p>' :
          '<button type="button" class="btn" data-act="usar" data-id="' + r.id + '" data-fk="up-' + r.id + '">Usar en ' + b + ' del Día ' + E.diaActual + '</button>') + '</div></article>';
    }).join(''));
  }

  // Reconoce la plataforma y, si se puede, arma el enlace del reproductor.
  function infoReel(url) {
    const u = new URL(url), h = u.hostname.replace(/^(www|m)\./, '');
    const es = function (d) { return h === d || h.endsWith('.' + d); };
    let m;
    if (es('instagram.com')) {
      m = u.pathname.match(/\/(reel|reels|p|tv)\/([\w-]+)/);
      return { nombre: 'Instagram', embed: m ? 'https://www.instagram.com/' + (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] + '/embed' : null };
    }
    if (es('tiktok.com')) {
      m = u.pathname.match(/\/video\/(\d+)/);
      return { nombre: 'TikTok', embed: m ? 'https://www.tiktok.com/embed/v2/' + m[1] : null };
    }
    if (es('youtube.com') || h === 'youtu.be') {
      const corto = u.pathname.match(/^\/shorts\/([\w-]+)/);
      const id = h === 'youtu.be' ? u.pathname.slice(1) : (corto ? corto[1] : u.searchParams.get('v'));
      return { nombre: 'YouTube', ancho: !corto, embed: id && /^[\w-]+$/.test(id) ? 'https://www.youtube-nocookie.com/embed/' + id : null };
    }
    if (es('facebook.com') || es('fb.watch')) return { nombre: 'Facebook', embed: null };
    return { nombre: h, embed: null };
  }

  function renderReels() {
    const cats = CATEGORIAS.filter(function (c) { return E.reels.some(function (r) { return r.cat === c; }); });
    if (!cats.includes(catReel)) catReel = 'Todos';
    pintar($('#reels-filtro'), cats.length < 2 ? '' : ['Todos'].concat(cats).map(function (c) {
      return '<button type="button" class="chip" data-act="reel-cat" data-v="' + c + '" data-fk="rcat-' + c + '" aria-pressed="' + (c === catReel) + '">' + c + '</button>';
    }).join(''));
    const lista = E.reels.filter(function (r) { return catReel === 'Todos' || r.cat === catReel; });
    pintar($('#c-reels'), lista.map(function (r) {
      const info = infoReel(r.url);
      return '<article class="tarjeta receta"><div class="dia-cab-fila"><span class="plataforma">' + esc(info.nombre) + '</span><span class="ayuda">' + r.cat + '</span></div>' +
        '<h3>' + esc(r.nombre) + '</h3>' + (r.nota ? '<p>' + esc(r.nota) + '</p>' : '') +
        '<label class="interruptor"><input type="checkbox" data-hecha="' + r.id + '" data-fk="he-' + r.id + '"' + (r.hecha ? ' checked' : '') + '> <span>Ya la preparé</span></label>' +
        '<div data-visor="' + r.id + '"></div>' +
        '<div class="acciones"><a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">Abrir reel</a>' +
        (info.embed ? '<button type="button" class="btn secundario" data-act="reel-ver" data-id="' + r.id + '" data-fk="rv-' + r.id + '">Ver aquí</button>' : '') +
        '<button type="button" class="btn secundario" data-act="reel-receta" data-id="' + r.id + '">Pasar a receta</button>' +
        '<button type="button" class="btn-texto" data-act="reel-borrar" data-id="' + r.id + '" aria-label="Borrar ' + esc(r.nombre) + '">Borrar</button></div></article>';
    }).join('') || '<p class="vacio">Todavía no has guardado reels. Pega el primer enlace arriba.</p>');
  }

  function renderMisRecetas() {
    pintar($('#c-misrecetas'), E.recetas.map(function (r) {
      const foto = fotos.get(r.id);
      const conMacros = MACROS.some(function (m) { return r.nutri[m.k] > 0; });
      const lineas = r.ing.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      const datos = [r.cat];
      if (r.min) datos.push(nf0.format(r.min) + ' min');
      if (r.porc) datos.push(nf1.format(r.porc) + (r.porc === 1 ? ' porción' : ' porciones'));
      return '<article class="tarjeta receta comida">' + (foto ? '<img class="foto" src="' + foto + '" alt="Foto de ' + esc(r.nombre) + '">' : '') +
        '<h3>' + esc(r.nombre) + '</h3><div class="rasgos">' + datos.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
        (conMacros ? htmlMacros(r.nutri) : '') +
        (lineas.length || r.prep ? '<details data-dk="' + r.id + '"><summary data-fk="s-' + r.id + '">Ver receta</summary><div class="detalle">' +
          (lineas.length ? '<ul class="lineas">' + lineas.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
          (r.prep ? '<p>' + esc(r.prep) + '</p>' : '') + '</div></details>' : '') +
        '<div class="acciones">' +
        (conMacros ? '<button type="button" class="btn" data-act="receta-dia" data-id="' + r.id + '" data-fk="rd-' + r.id + '">Sumar al Día ' + E.diaActual + '</button>' : '') +
        (lineas.length ? '<button type="button" class="btn secundario" data-act="receta-lista" data-id="' + r.id + '" data-fk="rl-' + r.id + '">Ingredientes a la lista</button>' : '') +
        (r.enlace ? '<a class="btn secundario" href="' + esc(r.enlace) + '" target="_blank" rel="noopener noreferrer">Abrir enlace</a>' : '') +
        '<button type="button" class="btn secundario" data-act="receta-editar" data-id="' + r.id + '" data-fk="re-' + r.id + '">Editar</button>' +
        '<button type="button" class="btn-texto" data-act="receta-borrar" data-id="' + r.id + '" aria-label="Borrar ' + esc(r.nombre) + '">Borrar</button></div></article>';
    }).join('') || '<p class="vacio">Aquí van tus recetas, con foto, ingredientes y pasos. Crea la primera o pasa un reel guardado a receta.</p>');
  }

  // Las fotos van en IndexedDB porque localStorage se llena con pocas imágenes.
  const fotos = new Map();
  const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  function conDB(modo, fn) {
    return new Promise(function (ok, mal) {
      const ab = indexedDB.open(CLAVE, 1);
      ab.onupgradeneeded = function () { ab.result.createObjectStore('fotos'); };
      ab.onerror = function () { mal(ab.error); };
      ab.onsuccess = function () {
        const db = ab.result, tx = db.transaction('fotos', modo);
        const req = fn(tx.objectStore('fotos'));
        tx.oncomplete = function () { db.close(); ok(req && req.result); };
        tx.onerror = tx.onabort = function () { db.close(); mal(tx.error); };
      };
    });
  }
  function guardarFoto(id, data) {
    if (data) fotos.set(id, data); else fotos.delete(id);
    return conDB('readwrite', function (st) { return data ? st.put(data, id) : st.delete(id); }).catch(function () {
      toast('No se pudo guardar la foto en este navegador. Exporta el JSON para no perderla.');
    });
  }
  function cargarFotos() {
    let claves;
    return conDB('readonly', function (st) { return st.getAllKeys(); })
      .then(function (k) { claves = k; return conDB('readonly', function (st) { return st.getAll(); }); })
      .then(function (v) {
        claves.forEach(function (k, i) { if (typeof v[i] === 'string' && FOTO_OK.test(v[i])) fotos.set(k, v[i]); });
        if (vista === 'recetas') renderRecetas();
      }).catch(function () { /* sin IndexedDB la página funciona, pero sin fotos guardadas */ });
  }
  // Reduce la foto a 1000 px y JPEG para que ocupe poco.
  function reducirFoto(archivo) {
    return new Promise(function (ok, mal) {
      const url = URL.createObjectURL(archivo), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('imagen')); };
      img.onload = function () {
        const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        const data = c.toDataURL('image/jpeg', 0.8);
        if (FOTO_OK.test(data)) ok(data); else mal(new Error('imagen'));
      };
      img.src = url;
    });
  }

  let editando = null; // { id, foto, turno } mientras el formulario está abierto
  function abrirReceta(r, nueva) {
    editando = { id: nueva ? null : r.id, foto: nueva ? null : fotos.get(r.id) || null, turno: 0 };
    $('#dlg-receta-titulo').textContent = nueva ? 'Crear receta' : 'Editar receta';
    $('#rc-nombre').value = r.nombre || '';
    $('#rc-cat').value = r.cat || 'Almuerzo';
    $('#rc-min').value = r.min || '';
    $('#rc-porc').value = r.porc || '';
    $('#rc-ing').value = r.ing || '';
    $('#rc-prep').value = r.prep || '';
    $('#rc-enlace').value = r.enlace || '';
    MACROS.forEach(function (m) { $('#rc-m-' + m.k).value = r.nutri && r.nutri[m.k] ? r.nutri[m.k] : ''; });
    $('#rc-error').textContent = '';
    pintarPrevia();
    $('#dlg-receta').showModal();
    $('#form-receta').scrollTop = 0;
  }
  function pintarPrevia() {
    const f = editando.foto;
    $('#rc-previa').innerHTML = f ? '<img src="' + f + '" alt="Vista previa de la foto">' : '';
    $('#rc-foto-txt').textContent = f ? 'Cambiar foto' : 'Agregar foto';
    $('#rc-foto-quitar').hidden = !f;
  }
  function sumarExtra(nombre, nutri) {
    const antes = foto();
    diaE(E.diaActual).extras.push({ uid: nuevoId(), nombre: nombre.slice(0, 80), cant: 1, nutri: Object.assign({}, nutri) });
    cambiarYGuardar();
    toast(nombre + ': 1 porción sumada al Día ' + E.diaActual, antes);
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
      items.sort(function (a, z) { return !!a.despensa - !!z.despensa; }).forEach(function (i, pos) {
        if (i.despensa && (!pos || !items[pos - 1].despensa)) out.push('  Despensa (revisa si ya tienes):');
        const c = L.presupuesto.activo ? costo(i) : 0;
        total += c;
        out.push((i.listo ? '[x] ' : '[ ] ') + i.nombre + (i.texto ? ': ' + i.texto : '') + (i.uso ? '. ' + i.uso : '') + (c ? ' = ' + cop(c) : ''));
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
      if (esObj(raw.fotos)) E.recetas.forEach(function (r) {
        const f = tiene(raw.fotos, r.id) ? raw.fotos[r.id] : null;
        if (typeof f === 'string' && FOTO_OK.test(f)) guardarFoto(r.id, f);
      });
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
    const esSub = SUBS.includes(h);
    if (esSub) { sub = h; $('#nav-recetas').href = '#' + h; }
    const nueva = esSub ? 'recetas' : (['plan', 'resumen', 'lista', 'guia'].includes(h) ? h : 'plan');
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
      const imgs = {};
      E.recetas.forEach(function (r) { if (fotos.has(r.id)) imgs[r.id] = fotos.get(r.id); });
      descargar('mercado-15d-ajustes.json', JSON.stringify({ app: CLAVE, version: 2, exportado: new Date().toISOString(), ajustes: E, fotos: imgs }, null, 2), 'application/json');
      toast('Ajustes exportados en JSON');
    },
    'imp-json': function () { $('#archivo-json').click(); },
    'reset-todo': function () {
      if (!confirm('¿Borrar metas, intercambios, porciones, extras y lista? Tus reels y recetas propias se conservan.')) return;
      const antes = foto(), viejo = E;
      E = estadoInicial(); E.tema = viejo.tema; E.reels = viejo.reels; E.recetas = viejo.recetas;
      todo();
      toast('Ajustes borrados', antes);
    },
    'salsa-lista': function (d) {
      const s = TANDAS.find(function (x) { return x.id === d.id; }), L = E.lista;
      if (L.salsas[d.id]) delete L.salsas[d.id];
      else {
        L.salsas[d.id] = true;
        // Lo que se había quitado o marcado vuelve a hacer falta.
        Object.keys(s.ing).forEach(function (id) { delete L.ocultos[id]; delete L.marcados[id]; });
      }
      cambiarYGuardar();
      toast(L.salsas[d.id] ? 'Ingredientes de ' + s.nombre + ' en la lista' : s.nombre + ' quitada de la lista');
    },
    'salsa-dia': function (d) {
      const s = TANDAS.find(function (x) { return x.id === d.id; });
      sumarExtra(s.nombre, s.nutri);
    },
    'ver-vinagreta': function (d) {
      history.pushState(null, '', '#vinagretas');
      navegar();
      const det = document.querySelector('details[data-dk="' + d.id + '"]');
      det.open = true;
      det.closest('article').scrollIntoView({ block: 'start' });
      det.querySelector('summary').focus({ preventScroll: true });
    },
    'pollo-porc': function (d) { porcPollo = Number(d.n); renderPollo(); },
    'reel-cat': function (d) { catReel = d.v; renderReels(); },
    'reel-ver': function (d, btn) {
      const caja = document.querySelector('[data-visor="' + d.id + '"]');
      if (caja.firstChild) { caja.innerHTML = ''; btn.textContent = 'Ver aquí'; return; }
      const r = E.reels.find(function (x) { return x.id === d.id; }), info = infoReel(r.url);
      caja.innerHTML = '<iframe class="visor' + (info.ancho ? ' ancho-video' : '') + '" src="' + esc(info.embed) + '" title="' + esc(r.nombre) +
        '" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '<p class="ayuda">Si no carga, usa «Abrir reel». Los videos privados solo se ven en su aplicación.</p>';
      btn.textContent = 'Cerrar video';
    },
    'reel-receta': function (d) {
      const r = E.reels.find(function (x) { return x.id === d.id; });
      abrirReceta({ nombre: r.nombre, cat: r.cat, enlace: r.url, prep: r.nota }, true);
    },
    'reel-borrar': function (d) {
      const antes = foto();
      E.reels = E.reels.filter(function (x) { return x.id !== d.id; });
      cambiarYGuardar(); toast('Reel borrado', antes);
    },
    'receta-nueva': function () { abrirReceta({}, true); },
    'receta-editar': function (d) { abrirReceta(E.recetas.find(function (x) { return x.id === d.id; }), false); },
    'receta-borrar': function (d) {
      const antes = foto();
      // La foto se conserva hasta la próxima visita para poder deshacer.
      E.recetas = E.recetas.filter(function (x) { return x.id !== d.id; });
      cambiarYGuardar(); toast('Receta borrada', antes);
    },
    'receta-dia': function (d) {
      const r = E.recetas.find(function (x) { return x.id === d.id; });
      sumarExtra(r.nombre, r.nutri);
    },
    'receta-lista': function (d) {
      const antes = foto(), r = E.recetas.find(function (x) { return x.id === d.id; });
      const lineas = r.ing.split('\n').map(function (x) { return x.trim().slice(0, 80); }).filter(Boolean);
      lineas.forEach(function (x) { E.lista.manuales.push({ id: 'm_' + nuevoId(), nombre: x, cant: 'Para ' + r.nombre.slice(0, 25), tienda: 'plaza', listo: false }); });
      cambiarYGuardar();
      toast(lineas.length + (lineas.length === 1 ? ' ingrediente agregado' : ' ingredientes agregados') + ' a la lista', antes);
    },
    'cerrar-receta': function () { $('#dlg-receta').close(); },
    'foto-elegir': function () { $('#rc-foto').click(); },
    'foto-quitar': function () { editando.turno++; editando.foto = null; pintarPrevia(); },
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
    else if (t.dataset.hecha) { E.reels.find(function (x) { return x.id === t.dataset.hecha; }).hecha = t.checked; guardar(); }
    else if (t.id === 'rc-foto' && t.files[0]) {
      const ed = editando, turno = ++ed.turno;
      $('#rc-error').textContent = '';
      ed.espera = reducirFoto(t.files[0]).then(function (data) {
        if (editando === ed && ed.turno === turno) { ed.foto = data; pintarPrevia(); }
      }, function () { $('#rc-error').textContent = 'No se pudo leer esa imagen. Prueba con una foto JPG o PNG.'; });
      t.value = '';
    }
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
  $('#form-reel').addEventListener('submit', function (ev) {
    ev.preventDefault();
    const url = leerEnlace($('#re-url').value), err = $('#re-error');
    err.textContent = '';
    if (!url) { err.textContent = 'Pega un enlace completo, que empiece por https://'; $('#re-url').focus(); return; }
    if (E.reels.some(function (r) { return r.url === url; })) { err.textContent = 'Ese reel ya está guardado.'; return; }
    const nombre = $('#re-nombre').value.trim() || 'Receta de ' + infoReel(url).nombre;
    E.reels.unshift({ id: 'v_' + nuevoId(), url: url, nombre: nombre, cat: $('#re-cat').value, nota: $('#re-nota').value.trim(), hecha: false });
    catReel = 'Todos';
    cambiarYGuardar();
    this.reset();
    toast('Reel guardado');
  });

  $('#form-receta').addEventListener('submit', function (ev) {
    ev.preventDefault();
    const ed = editando, err = $('#rc-error');
    err.textContent = '';
    const nombre = $('#rc-nombre').value.trim(), crudo = $('#rc-enlace').value.trim(), enlace = leerEnlace(crudo);
    if (!nombre) { err.textContent = 'Ponle un nombre a la receta.'; $('#rc-nombre').focus(); return; }
    if (crudo && !enlace) { err.textContent = 'El enlace debe empezar por https://'; $('#rc-enlace').focus(); return; }
    const nutri = {};
    MACROS.forEach(function (m) { nutri[m.k] = numero($('#rc-m-' + m.k).value, 0, 10000, 0); });
    // Si la foto todavía se está procesando, espera a que termine.
    Promise.resolve(ed.espera).then(function () {
      if (editando !== ed || err.textContent) return;
      const r = {
        id: ed.id || 'r_' + nuevoId(), nombre: nombre, cat: $('#rc-cat').value,
        min: numero($('#rc-min').value, 0, 1440, 0), porc: numero($('#rc-porc').value, 0, 100, 0),
        ing: $('#rc-ing').value.trim(), prep: $('#rc-prep').value.trim(), enlace: enlace || '', nutri: nutri
      };
      const i = E.recetas.findIndex(function (x) { return x.id === r.id; });
      if (i >= 0) E.recetas[i] = r; else E.recetas.unshift(r);
      $('#dlg-receta').close();
      toast('Receta guardada');
      if (ed.foto !== (fotos.get(r.id) || null)) guardarFoto(r.id, ed.foto);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      guardar();
      if (sub !== 'misrecetas') location.hash = 'misrecetas'; else render();
    });
  });
  $('#dlg-receta').addEventListener('close', function () { editando = null; });

  ['#form-metas', '#form-gramo'].forEach(function (f) { $(f).addEventListener('submit', function (ev) { ev.preventDefault(); }); });

  window.addEventListener('hashchange', navegar);
  // Mantiene sincronizadas dos pestañas abiertas del mismo sitio.
  window.addEventListener('storage', function (ev) {
    if (ev.key === CLAVE && ev.newValue) { E = cargar(); cargarFotos(); aplicarTema(); renderMetas(); $('#presu-tope').value = E.lista.presupuesto.tope || ''; render(); }
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (!E.tema) aplicarTema(); });

  // ---------- Inicio ----------
  $('#extra-sel').innerHTML = D.EXTRAS.map(function (x) { return '<option value="' + x.id + '">' + esc(x.nombre) + '</option>'; }).join('') + '<option value="propio">Otro (escribir valores)</option>';
  $('#it-tienda').innerHTML = D.TIENDAS.map(function (t) { return '<option value="' + t.id + '">' + t.nombre + '</option>'; }).join('');
  $('#presu-tope').value = E.lista.presupuesto.tope || '';
  $('#re-cat').innerHTML = $('#rc-cat').innerHTML = CATEGORIAS.map(function (c) { return '<option>' + c + '</option>'; }).join('');
  $('#rc-macros').innerHTML = MACROS.map(function (m) {
    return '<div class="campo"><label for="rc-m-' + m.k + '">' + m.nombre + ' (' + m.u + ')</label><input id="rc-m-' + m.k + '" type="number" inputmode="decimal" min="0" step="any"></div>';
  }).join('');
  aplicarTema();
  renderMetas();
  navegar();
  cargarFotos().then(function () {
    // Limpia fotos de recetas ya borradas, solo si el estado guardado se leyó bien.
    let g = null;
    try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch (err) { return; }
    if (!esObj(g) || !Array.isArray(g.recetas)) return;
    Array.from(fotos.keys()).forEach(function (id) {
      if (!g.recetas.some(function (r) { return r.id === id; }) && !E.recetas.some(function (r) { return r.id === id; })) guardarFoto(id, null);
    });
  });
})();
