// Núcleo de PokemonMiniRO (igual que el de PokemonMiniRG): datos y lógica común (antes en js/index.js de PokemonMiniGO).
//
// Se mantienen los mismos nombres globales que usa la lógica del juego original
// (pk_types, last_pokemon, pk_dict, ev_dict, cp_dict, xp_dict, cpTotal) para poder trasladarla
// casi tal cual. Diferencias con el original:
//   - Los tres JSON se cargan una sola vez y a la vez (Nucleo.cargar), no en cadena por página.
//   - Sin migraciones de partidas antiguas: en la RG todas las partidas son nuevas.
//   - Sin jQuery.
//   - tiempoJuego se pausa con Mando.ciclo("pausa") (RG) o al ocultar la pestaña (PC), no con los
//     eventos pause/resume de Cordova.

// Orden oficial de los tipos (numeración de los iconos de pokemon.com: img/tipos/1.svg … 18.svg).
// El original ponía Acero antes que Siniestro; ninguna clave guardada depende del orden.
var pk_types = ["Normal","Fuego","Agua","Eléctrico","Planta","Hielo","Lucha","Veneno","Tierra","Volador","Psíquico","Bicho","Roca","Fantasma","Dragón","Siniestro","Acero","Hada"];

// Icono oficial de un tipo (SVG de pokemon.com, numerado en el orden de pk_types)
function iconoTipo(tipo) { return "img/tipos/" + (pk_types.indexOf(tipo) + 1) + ".svg"; }

// Grito de una especie (gritos/<n>.ogg, "latest" de PokeAPI/cries, 1-1025). id con o sin ceros
// ("025" o 25). Con forma, el suyo si lo tiene (GRITOS_FORMA en formas.js: gritos/<n>_f<forma>.ogg) y
// si no, el de la especie. Solo suena a petición: Y en la ficha y ▼ en la Ruta. Un grito nuevo corta el anterior.
var grito = (function () {
  var audio = null;
  return function (id, forma) {
    if (audio) audio.pause();
    var propio = forma && window.GRITOS_FORMA && GRITOS_FORMA[String(+id).padStart(3, "0") + ":" + forma];
    audio = new Audio("gritos/" + (+id) + (propio ? "_f" + forma : "") + ".ogg");
    var p = audio.play();
    // Sin sonido no es un error del juego, pero se deja en la consola para poder ver el motivo
    if (p && p.catch) p.catch(function (e) { console.warn("grito: " + (e && e.message)); });
  };
})();

var last_pokemon = 1025;

var pk_dict, ev_dict, cp_dict, xp_dict;
var fm_dict = {}; // json/formas.json: {"019:2": {tipo, altura, peso, cp}} solo con lo que cambia respecto a la especie
var desc_dict = {}; // json/descripciones.json (wikidex, desde la 1.1.1; sustituye a info_x/info_y)

// Descripciones de una especie: [{forma, texto}], la forma normal primero y cronológicas dentro de cada
// forma. En el JSON, un texto suelto es de la forma 1 y [n, "texto"] de la forma n.
function descripcionesDe(id) {
  var d = desc_dict[id];
  if (!d || !d.length) return [{ forma: 1, texto: pk_dict[id].info_x }];
  return d.map(function (t) { return Array.isArray(t) ? { forma: t[0], texto: t[1] } : { forma: 1, texto: t }; });
}

// Forma de un Pokémon de la caja (fm{n}; sin clave = 1, la normal: partidas anteriores a la 1.1.1)
function formaDe(idx) {
  var f = parseInt(window.localStorage.getItem("fm" + idx), 10);
  return isNaN(f) || f < 1 ? 1 : f;
}

// Tipo, altura y peso de una forma (los de la especie si la forma no cambia nada)
function datosDe(id, forma) {
  var pk = pk_dict[id], fm = fm_dict[id + ":" + (forma || 1)] || {};
  return { tipo: fm.tipo || pk.tipo, altura: fm.altura || pk.altura, peso: fm.peso || pk.peso };
}
function tiposDe(id, forma) { return datosDe(id, forma).tipo; }
// CP base (total de estadísticas) de una forma: el de cp.json salvo las 12 formas que tienen otro
// (Rotom con electrodoméstico, Kyurem blanco/negro, Zygarde 10 %, Hoopa desatado, Necrozma fusionado y
// Ursaluna Luna Carmesí) y las especies que cambiaron después de generar cp.json (Cresselia 580,
// Aegislash 500: en formas.json como "id:1"). Lo usan la Ruta, el inicial, el CP individual, el
// potencial y la evolución.
function cpBase(id, forma) {
  var fm = fm_dict[id + ":" + (forma || 1)];
  return fm && fm.cp ? fm.cp : parseInt(cp_dict[id]["CP"], 10);
}
// Tipos de un Pokémon de la caja, según su forma (caramelos, Cajas Pokémon, compañero...)
function tiposDeCaja(idx) { return tiposDe(window.localStorage.getItem("pk" + idx), formaDe(idx)); }

// Número con separador de miles siempre ("3.000", "48.750"). toLocaleString() en español no separa
// los de cuatro cifras ("3000").
var formatoNumero = (function () {
  var f = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
  return function (n) { return f.format(n); };
})();

// CP total de la caja: cp{n} * lv{n} con un bonus de floor(lv/div)% (div 4 para legendarios).
function cpTotal(idx) {
  var pkmn = window.localStorage.getItem("pk" + idx);
  var cp = parseInt(window.localStorage.getItem("cp" + idx), 10);
  var lv = parseInt(window.localStorage.getItem("lv" + idx), 10);
  var div = (ev_dict[pkmn]["form"] == 3) ? 4 : 5;
  return Math.round(cp * lv * (1 + Math.floor(lv / div) / 100));
}

// Potencial de un Pokémon de la caja (0-5 estrellas), con los nombres oficiales del Juez de IV y
// rangos propios (decididos el 2026-11-16) sobre la desviación de su CP individual (cp{n},
// sorteado entre -11,1 % y +11,1 % del CP de la especie):
//   0 Cojea un poco: el mínimo posible (-11,1 %)   1 No está mal: -11,1 % a -5,5 %
//   2 Notable: -5,5 % a 0 %   3 Genial: 0 % a +5,5 %   4 Espectacular: +5,5 % a +11,1 %
//   5 Inmejorable: el máximo posible (+11,1 %)
// Los extremos se comparan con el CP mínimo/máximo que puede salir (entero, redondeado como en el
// sorteo); el corte de 5,5 % es la mitad exacta del tramo (100/18 %); en un corte, cuenta el nivel
// de arriba. Al evolucionar se conserva el porcentaje (evolucion.js), así que las estrellas no cambian.
// CP individual del inicial (decidido el 2026-11-16): el CP de su especie en cp.json, es
// decir, 0 % (★★★ Genial) para todos, Pikachu y Eevee incluidos. El original daba 300 (335 a
// Pikachu) a todos, y como cada especie tiene otra media, cada uno llevaba un porcentaje distinto.
function cpInicial(pkmn) {
  return cpBase(pkmn, 1);
}

var POTENCIALES = ["Cojea un poco", "No está mal", "Notable", "Genial", "Espectacular", "Inmejorable"];
// Estrellas de un CP individual cualquiera para una especie y forma (también lo usa evolucion.js)
function estrellasDe(pkmn, cp, forma) {
  var base = cpBase(pkmn, forma);
  var r = (cp - base) / (base / 9); // -1 .. +1 (fracción del tramo de 11,1 %)
  return cp <= Math.round(base * 8 / 9) ? 0 :
         cp >= Math.round(base * 10 / 9) ? 5 :
         r < -0.5 ? 1 : r < 0 ? 2 : r < 0.5 ? 3 : 4;
}
function potencial(idx) {
  var estrellas = estrellasDe(window.localStorage.getItem("pk" + idx), parseInt(window.localStorage.getItem("cp" + idx), 10), formaDe(idx));
  return { estrellas: estrellas, nombre: POTENCIALES[estrellas] };
}

var Nucleo = (function () {
  "use strict";

  var RUTA_JSON = "comun/json/";

  // Curva nivel -> XP acumulada (niveles 1-100), igual para todas las especies.
  // Misma fórmula que setXpDict({0:0}) del original.
  function calcularXp() {
    var base = { 0: 0 };
    for (var n = 1; n <= 100; n++) base[n] = base[n - 1] + n;
    var exp = {};
    for (var i = 1; i <= 100; i++) {
      var xp = 0;
      for (var j = 1; j <= i; j++) xp += base[j];
      exp[i] = Math.floor((xp + (i - 1) * i / 33) * 250 / 43);
    }
    return exp;
  }

  function leer(nombre, ruta) {
    return fetch((ruta || RUTA_JSON) + nombre).then(function (r) {
      if (!r.ok) throw new Error(nombre + ": HTTP " + r.status);
      return r.json();
    });
  }

  var carga = null;
  function cargar() {
    if (!carga) {
      carga = Promise.all([leer("cp.json"), leer("evol.json"), leer("pokedex.json"), leer("formas.json", "json/"), leer("descripciones.json", "json/")]).then(function (d) {
        cp_dict = d[0];
        ev_dict = d[1];
        pk_dict = d[2];
        fm_dict = d[3];
        desc_dict = d[4];
        xp_dict = calcularXp();
      });
    }
    return carga;
  }

  // ---- Tiempo de juego (décimas de segundo, máximo 999:59:59) ----
  var PLAYTIME_MAX = (999 * 3600 + 59 * 60 + 59) * 10;
  var pausado = false;
  var reloj = null;

  function tick() {
    if (pausado || document.hidden) return;
    var t = parseInt(window.localStorage.getItem("tiempoJuego"), 10);
    if (isNaN(t)) t = 0;
    if (t < PLAYTIME_MAX) t++;
    window.localStorage.setItem("tiempoJuego", t);
  }

  function iniciarReloj() {
    if (reloj) return;
    reloj = setInterval(tick, 100);
    if (window.Mando) {
      Mando.escucharCiclo(function (estado) {
        if (estado === "pausa") pausado = true;
        else if (estado === "reanudar") pausado = false;
      });
    }
  }

  return {
    cargar: cargar,
    calcularXp: calcularXp,
    iniciarReloj: iniciarReloj
  };
})();
