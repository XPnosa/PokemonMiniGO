// SOLO PARA PRUEBAS: crea una partida de prueba en localStorage (borra la que haya).
//
//   ?prueba=nueva     recién empezada: exactamente lo que guarda saveData() del original
//   ?prueba=avanzada  ~200 Pokémon en la caja, liberados, especies vistas, dinero, caramelos...
//   ?prueba=maxima    la avanzada con todos los contadores en su tope (para probar desbordes):
//                     9.999.999 de dinero, Pokéballs, derrotados, capturados y liberados;
//                     999:59:59 de juego; 9.999 caramelos por tipo; las 1.025 especies capturadas
//   ?prueba=tope      la máxima, pero con 9.999.950 de cada Pokéball (tope de compra en la Tienda)
//   ?prueba=llena     la avanzada, pero con la caja llena: CAJA_MAX (1.150) Pokémon activos (peor caso de la Caja)
//   ?prueba=livedex   la máxima (Pokédex al 100 %), con 1.000 especies distintas en la caja (faltan 25)
//   ?prueba=livedexformas  la máxima, con todas las formas capturables en la caja menos 25 (20 alternativas
//                     y 5 normales, semilla fija): para probar la LiveDex por formas de la 1.2.3
//   ?prueba=regionales  la máxima, con además todas las formas regionales capturadas (registro por forma)
//   &ajustes=dinero=1000,pokeball=5   opcional: cambia claves sueltas después de crear la partida
//     (en la RG: --es ajustes dinero=1000)
//
// En el PC se activa con el parámetro en la URL; en la RG, solo en la versión de depuración, con
//   adb shell am start -n espinosa.minigo.plus/.MainActivity --es prueba avanzada
// Mismas claves que el juego original (inicial.js saveData, ruta.js updatePokedex, caja.js printBox).
// Registro por forma (formas.js, desde 2026-11-25): todo lo capturado o visto pasa por registrarForma(),
// así las especies con regional tienen su df{id}:{forma}. En la máxima y las que salen de ella, las
// especies están todas capturadas pero las formas regionales solo las que tocaron en la avanzada.
// La partida "avanzada" usa una semilla fija: sale siempre igual.
var Prueba = (function () {
  "use strict";

  var STARTER = "004"; // Charmander

  function azar(semilla) { // mulberry32
    return function () {
      semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0;
      var t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function guardar(k, v) { window.localStorage.setItem(k, v); }
  // Forma al azar entre las obtenibles (como en la Ruta), para ver formas en las partidas de prueba
  // (Math.random y no r(): así no cambia la secuencia de la semilla ni las especies de cada partida)
  function formaAlAzar(pk) { var fs = formasObtenibles(pk); return fs[Math.floor(Math.random() * fs.length)]; }
  // Y la guarda como forma del hueco n de la caja (y la registra como capturada)
  function formaPrueba(n, pk) { var f = formaAlAzar(pk); if (f > 1) guardar("fm" + n, f); registrarForma(pk, f, "capturado"); return f; }

  // Lo mismo que inicial.js saveData()
  function nueva() {
    guardar("partidaIniciada", "1");
    guardar("pk0", STARTER);
    guardar("lv0", 5);
    guardar("xp0", 250);
    guardar("cp0", cpInicial(STARTER)); // el CP de su especie (0 %)
    registrarForma(STARTER, 1, "capturado");
    guardar("pokeball", 10);
    guardar("superball", 0);
    guardar("ultraball", 0);
    guardar("dinero", 3000);
    guardar("lider", 0);
    guardar("ganar", 0);
    guardar("total", 0);
    guardar("libre", 0);
    guardar("activeSlots", JSON.stringify([0]));
    guardar("tiempoJuego", 0);
    pk_types.forEach(function (t) { guardar("caramelo" + t, 0); });
  }

  function avanzada() {
    nueva();
    var r = azar(20261115);
    var especies = Object.keys(pk_dict);
    var CAPTURAS = 230, LIBERADOS = 30, SIN_ABRIR = 5;
    var activos = [0];
    var liberar = {};
    while (Object.keys(liberar).length < LIBERADOS) liberar[1 + Math.floor(r() * CAPTURAS)] = true;

    // Compañero: Charizard a nivel 62
    guardar("pk0", "006"); guardar("lv0", 62); guardar("xp0", xp_dict[62]); guardar("cp0", 500);
    ["004", "005", "006"].forEach(function (pk) { registrarForma(pk, 1, "capturado"); });

    for (var n = 1; n <= CAPTURAS; n++) {
      var pk = especies[Math.floor(r() * especies.length)];
      if (liberar[n]) { registrarForma(pk, formaAlAzar(pk), "capturado"); continue; } // liberado: sin claves del hueco
      var lv = 5 + Math.floor(Math.pow(r(), 1.6) * 60);
      var help = 1 + Math.floor(r() * 3);
      guardar("pk" + n, pk); var base = cpBase(pk, formaPrueba(n, pk));
      guardar("lv" + n, lv);
      guardar("xp" + n, xp_dict[lv]);
      guardar("hp" + n, help);
      if (n > CAPTURAS - SIN_ABRIR) {
        guardar("cp" + n, base * lv); // capturado y aún sin ver en la caja: sin normalizar
      } else {
        var sup = base / 9, inf = -base / 9 + (help - 1) * (2 * base / 9) / 99;
        guardar("cp" + n, Math.round(base + inf + r() * (sup - inf)));
        guardar("st" + n, "ok");
      }
      activos.push(n);
    }
    // Especies vistas y no capturadas
    for (var v = 0; v < 160; v++) {
      var e = especies[Math.floor(r() * especies.length)];
      registrarForma(e, formaAlAzar(e), "visto"); // no baja de capturado a visto
    }

    guardar("total", CAPTURAS);
    guardar("libre", LIBERADOS);
    guardar("activeSlots", JSON.stringify(activos));
    guardar("ganar", 642);
    guardar("dinero", 48750);
    guardar("pokeball", 57);
    guardar("superball", 23);
    guardar("ultraball", 9);
    guardar("tiempoJuego", (12 * 3600 + 34 * 60 + 56) * 10);
    pk_types.forEach(function (t, i) { guardar("caramelo" + t, i % 7 === 3 ? 0 : Math.floor(r() * 320)); });
  }

  // Topes del juego original (ruta.js, caja.js, index.js)
  function maxima() {
    avanzada();
    var MAX = 9999999;
    ["dinero", "pokeball", "superball", "ultraball", "ganar", "total", "libre"].forEach(function (k) { guardar(k, MAX); });
    guardar("tiempoJuego", (999 * 3600 + 59 * 60 + 59) * 10);
    pk_types.forEach(function (t) { guardar("caramelo" + t, 9999); });
    Object.keys(pk_dict).forEach(function (pk) { guardar("dx" + pk, "capturado"); });
  }

  function ajustar(ajustes) {
    (ajustes || "").split(",").forEach(function (par) {
      var kv = par.split("=");
      if (kv.length === 2 && kv[0]) guardar(kv[0], kv[1]);
    });
  }

  // Caja llena: CAJA_MAX - 1 capturas sin liberar + el compañero = CAJA_MAX activos (1.150; antes 1.025)
  function llena() {
    avanzada();
    var r = azar(1025), especies = Object.keys(pk_dict), activos = [0];
    Object.keys(window.localStorage).forEach(function (k) {
      if (/^(pk|lv|xp|cp|st|hp|fm)[1-9]\d*$/.test(k)) window.localStorage.removeItem(k);
    });
    for (var n = 1; n < CAJA_MAX; n++) {
      var pk = especies[Math.floor(r() * especies.length)], lv = 5 + Math.floor(r() * 60);
      guardar("pk" + n, pk); guardar("lv" + n, lv); guardar("xp" + n, xp_dict[lv]); guardar("hp" + n, 1); var base = cpBase(pk, formaPrueba(n, pk));
      guardar("cp" + n, Math.round(base * (8 / 9 + r() * 2 / 9))); guardar("st" + n, "ok");
      activos.push(n);
    }
    guardar("total", CAJA_MAX - 1); guardar("libre", 0);
    guardar("activeSlots", JSON.stringify(activos));
  }

  // LiveDex por formas (1.2.3): Pokédex al 100 % y en la caja todas las formas capturables (CAJA_MAX = 1.150)
  // menos 25: 20 formas alternativas y 5 normales, elegidas con semilla fija. El compañero (Charizard, pk0)
  // ya cuenta como "006" normal.
  function livedexFormas() {
    maxima();
    var r = azar(1150), activos = [0], alt = [], normales = [];
    Object.keys(pk_dict).forEach(function (pk) {
      formasObtenibles(pk).forEach(function (f) {
        if (pk === "006" && f === 1) return;
        (f > 1 ? alt : normales).push([pk, f]);
      });
    });
    function barajar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var faltan = barajar(alt).slice(0, 20).concat(barajar(normales).slice(0, 5));
    var clave = {}; faltan.forEach(function (x) { clave[x[0] + ":" + x[1]] = true; });
    Object.keys(window.localStorage).forEach(function (k) {
      if (/^(pk|lv|xp|cp|st|hp|fm)[1-9]\d*$/.test(k)) window.localStorage.removeItem(k);
    });
    var n = 0;
    normales.concat(alt).forEach(function (x) {
      if (clave[x[0] + ":" + x[1]]) return;
      n++;
      var pk = x[0], f = x[1], lv = 5 + Math.floor(r() * 60);
      guardar("pk" + n, pk); guardar("lv" + n, lv); guardar("xp" + n, xp_dict[lv]); guardar("hp" + n, 1);
      if (f > 1) guardar("fm" + n, f);
      registrarForma(pk, f, "capturado");
      guardar("cp" + n, Math.round(cpBase(pk, f) * (8 / 9 + r() * 2 / 9))); guardar("st" + n, "ok");
      activos.push(n);
    });
    guardar("total", n); guardar("libre", 0);
    guardar("activeSlots", JSON.stringify(activos));
    console.log("[prueba] livedexformas: " + activos.length + " activos; faltan: " + Object.keys(clave).join(", "));
  }

  // Pokédex completa y 1.000 especies distintas en la caja: Charizard (compañero) + 999 más, sin las
  // 25 últimas del orden al azar (para probar la ayuda en modo LiveDex)
  function livedex() {
    maxima();
    var r = azar(1000), activos = [0];
    var especies = Object.keys(pk_dict).filter(function (pk) { return pk !== "006"; });
    for (var i = especies.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = especies[i]; especies[i] = especies[j]; especies[j] = t; }
    Object.keys(window.localStorage).forEach(function (k) {
      if (/^(pk|lv|xp|cp|st|hp|fm)[1-9]\d*$/.test(k)) window.localStorage.removeItem(k);
    });
    for (var n = 1; n <= 999; n++) {
      var pk = especies[n - 1], lv = 5 + Math.floor(r() * 60);
      guardar("pk" + n, pk); guardar("lv" + n, lv); guardar("xp" + n, xp_dict[lv]); guardar("hp" + n, 1); var base = cpBase(pk, formaPrueba(n, pk));
      guardar("cp" + n, Math.round(base * (8 / 9 + r() * 2 / 9))); guardar("st" + n, "ok");
      activos.push(n);
    }
    guardar("total", 999); guardar("libre", 0);
    guardar("activeSlots", JSON.stringify(activos));
  }

  // La máxima con todas las formas regionales capturadas (la normal incluida)
  function regionales() {
    maxima();
    Object.keys(FORMAS_REGIONALES).forEach(function (pk) {
      formasDe(pk).forEach(function (f) { registrarForma(pk, f, "capturado"); });
    });
  }

  function crear(tipo, ajustes) {
    window.localStorage.clear();
    if (tipo === "nueva") nueva();
    else if (tipo === "avanzada") avanzada();
    else if (tipo === "maxima") maxima();
    else if (tipo === "llena") llena();
    else if (tipo === "livedex") livedex();
    else if (tipo === "livedexformas") livedexFormas();
    else if (tipo === "regionales") regionales();
    else if (tipo === "tope") { maxima(); ["pokeball", "superball", "ultraball"].forEach(function (k) { guardar(k, 9999950); }); }
    else throw new Error("Partida de prueba desconocida: " + tipo);
    ajustar(ajustes);
    console.log("[Prueba] partida '" + tipo + "' creada");
  }

  // Encuentros forzados en la Ruta (para probar formas concretas): Prueba.forzar("038", 2) pone en cola
  // un Ninetales de Alola; la Ruta saca de la cola el siguiente encuentro (sin objetos) y, vacía, sortea
  var cola = [];
  function forzar(id, forma) { cola.push([String(id).padStart(3, "0"), forma || 1]); return cola.length; }
  function forzado() { return cola.shift() || null; }

  return { crear: crear, forzar: forzar, forzado: forzado };
})();
