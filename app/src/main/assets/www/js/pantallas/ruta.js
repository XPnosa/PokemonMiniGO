// Ruta (antes ruta.html / ruta.js): un encuentro. La lógica es la del original tal cual (mismas
// fórmulas, estados y bloqueos); solo cambia la entrada (botones además del toque) y el aspecto.
//   Estados (state): 0 Pokémon salvaje delante · -1 tras fallar un lanzamiento (sigue ahí) ·
//   1 experiencia · 2 subida de nivel · 3 caramelos · 4 dinero · 5 fin del encuentro.
//   run = mostrando mensajes (A avanza); click = desbloqueado (los setTimeout del original).
//   PokemonMiniRO (vertical, solo táctil): tocar el Pokémon: luchar; con mensajes, tocar la escena: avanzar.
//   Tocar una Pokéball: lanzar Pokéball, Superball o Ultraball. Sin grito (2026-11-26).
//   Atrás del sistema: huir, solo con el Pokémon delante (estado 0 o tras fallar); con mensajes, nada.
//   Sin flecha ← en la cabecera en ningún estado: huir solo con el Atrás del sistema.
//   Varios encuentros seguidos (decidido el 2026-11-15/16): al entrar se sortea cuántos, entre 1 y
//   floor((nivel - 1) / 10) + 1 con el nivel del compañero en ese momento (no se muestra ni cambia si
//   sube de nivel). Antes de cada uno, "Recorriendo una ruta…" 1 s, sin poder volver
//   atrás (decidido el 2026-11-16): para salir hay que acabar o huir de cada encuentro. Huir cuenta como gastado. Donde el original volvía al menú (bye(), estado 5) se pasa al
//   siguiente; tras el último, aviso "Has regresado" y menú.
(function () {
  "use strict";

  var el, msg, salvaje, sprite;
  var wild_pkmn, state = 0, offset = 1, run = false, click = false;
  var candy_gained = 0, help = 0;
  var restantes = 0, buscando = false;
  var temporizadores = [];

  // setTimeout del original
  function despues(ms, fn) { temporizadores.push(setTimeout(fn, ms)); }
  function entero(clave) { var n = parseInt(window.localStorage.getItem(clave), 10); return isNaN(n) ? 0 : n; }
  function cap(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
  function getLibres() { return entero("libre"); }
  function getRandId(l) { return String(Math.floor(Math.random() * l) + 1).padStart(3, "0"); }
  function texto(html) { msg.innerHTML = html; }

  // ---- Pantalla ----
  function pintarBolas() {
    ["pokeball", "superball", "ultraball"].forEach(function (b, i) {
      el.querySelector('.ruta-bola[data-b="' + (i + 1) + '"] .ruta-cantidad').textContent = formatoNumero(entero(b));
    });
  }

  // Imagen central: sprite del Pokémon u objeto (filtro para las monedas). Se carga oculta y se
  // muestra al terminar de cargar: si no, se veía un instante la imagen del encuentro anterior
  // (p. ej. la moneda sin su tinte) antes del Pokémon nuevo.
  function mostrarImagen(src, filtro) {
    salvaje.className = "ruta-salvaje";
    sprite.className = "ruta-sprite oculto";
    sprite.style.filter = filtro || "";
    var mostrar = function () { if (sprite.dataset.src === src) sprite.classList.remove("oculto"); };
    sprite.dataset.src = src;
    sprite.onload = sprite.onerror = mostrar;
    sprite.src = src;
    if (sprite.complete) mostrar(); // ya en caché (misma imagen que antes)
  }

  // ---- Encuentro (encounter() del original) ----
  function encounter() {
    var lider = entero("lider");
    var my_lv = entero("lv" + lider);
    var my_cp = cpTotal(lider);
    var ganar = entero("ganar"), total = entero("total"), libre = getLibres();
    help = Math.min(Math.floor((ganar + total + libre) / last_pokemon) + 1, 100);
    // Con la Pokédex completa (modo LiveDex) se mira qué "especie:forma" hay ya en la caja; se calcula una
    // vez por encuentro porque el bucle de abajo puede sortear muchas veces.
    var livedex = pokedexCompleta(), enLaCaja = livedex ? formasEnCaja() : null;
    // Forma al azar entre las obtenibles, todas con la misma probabilidad (decidido el 2026-11-21), sorteada
    // con la especie: el CP de combate sale del CP base de la forma (Rotom con electrodoméstico 520 y no 440).
    // En modo LiveDex (desde la 1.2.3), si a esa especie le falta
    // alguna forma en la caja, sale una de las que faltan; si las tiene todas, cualquiera. Cada especie sigue
    // saliendo con la misma probabilidad: solo se evita que salga una forma repetida.
    function formaAlAzar(p) {
      var fs = formasObtenibles(p);
      if (livedex) {
        var faltan = fs.filter(function (f) { return !enLaCaja[p + ":" + f]; });
        if (faltan.length) fs = faltan;
      }
      return fs[Math.floor(Math.random() * fs.length)];
    }
    var pkmn = getRandId(last_pokemon), fpk = formaAlAzar(pkmn);
    var lvl = Math.floor(Math.random() * Math.floor(my_lv / 2)) + Math.floor(my_lv / 2);
    var cp = cpBase(pkmn, fpk) * lvl;
    var ev = ev_dict[pkmn]["form"];
    var ratio = 2, forma = 0, retry = 0, logged = false;
    // Sistema de ayuda: vuelve a sortear (hasta "help" veces) las especies ya capturadas. Con la
    // Pokédex completa (decidido el 2026-11-16) se adapta: mismas reglas, pero evita lo que ya está en
    // la caja (para completar la LiveDex). Desde la 1.2.3 (caja de 1.150, una plaza por forma) mira la
    // especie EN ESA FORMA: un Rattata de Kanto en la caja no evita que salga el de Alola.
    var registrado = livedex ? function (p, f) { return !!enLaCaja[p + ":" + f]; }
                             : function (p) { return window.localStorage.getItem("dx" + p) == "capturado"; };
    if (my_lv >= 25) { ratio = 1.5; forma = 1; }
    if (my_lv >= 50) { ratio = 1; forma = 2; }
    if (my_lv >= 75) { ratio = 0.5; forma = 3; }
    if (registrado(pkmn, fpk)) logged = true;
    while (my_cp < cp * ratio || ev > forma || (logged && retry < help)) {
      pkmn = getRandId(last_pokemon); fpk = formaAlAzar(pkmn);
      lvl = Math.floor(Math.random() * Math.floor(my_lv / 2)) + Math.floor(my_lv / 2);
      cp = cpBase(pkmn, fpk) * lvl;
      ev = ev_dict[pkmn]["form"];
      logged = registrado(pkmn, fpk);
      retry++;
    }
    // Solo pruebas: encuentro forzado con Prueba.forzar(id, forma) (js/dev/partida.js; la release no lo
    // lleva, así que window.Prueba no existe y esto no hace nada)
    var forzado = window.Prueba && Prueba.forzado();
    if (forzado) { pkmn = forzado[0]; fpk = forzado[1]; cp = cpBase(pkmn, fpk) * lvl; }
    // Capturarlo registra la especie en la Pokédex, como siempre, y guarda la forma (fm{n})
    wild_pkmn = [pkmn, lvl, cp, fpk];
    var item = forzado ? 99 : Math.floor(Math.random() * 30);
    if (item == 0) wildCandy(pk_dict[pkmn]["tipo"]);
    else if (item == 1) wildMoney(my_lv);
    else if (item == 2) wildBalls(my_lv);
    else wildEnter(pkmn, lvl, cp);
  }

  function finObjeto() { state = 5; despues(500, function () { run = true; click = true; }); }

  function wildCandy(tipos) {
    var tipo = tipos.length == 2 ? tipos[1] : tipos[0];
    var caramelos = Math.floor((wild_pkmn[1] - 1) / 11) + 1;
    texto("<b>¡Recibes " + caramelos + " " + (caramelos == 1 ? "Caramelo" : "Caramelos") + " " + tipo + "!</b>");
    mostrarImagen("comun/img/candy.png");
    window.localStorage.setItem("caramelo" + tipo, Math.min(9999, entero("caramelo" + tipo) + caramelos));
    finObjeto();
  }

  function wildMoney(nivel) {
    var money = nivel * (20 + Math.floor(nivel / 10));
    texto("<b>Dinero recogido: " + dineroHTML(money) + "</b>"); // en una línea: el salto solo tras un combate
    var filtro = money <= 1000 ? "hue-rotate(-45deg) grayscale(10%)" : money <= 2000 ? "grayscale(100%)" : "grayscale(10%)";
    mostrarImagen("comun/img/coin.png", filtro);
    window.localStorage.setItem("dinero", Math.min(9999999, entero("dinero") + money));
    finObjeto();
  }

  function wildBalls(nivel) {
    var idx, tipo, balls;
    if (nivel <= 33) { idx = 1; tipo = "pokeball"; balls = Math.floor(Math.random() * Math.floor(nivel / 6)) + 1; }
    else if (nivel <= 66) { idx = 2; tipo = "superball"; balls = Math.floor(Math.random() * Math.floor(nivel / 12)) + 1; }
    else { idx = 3; tipo = "ultraball"; balls = Math.floor(Math.random() * Math.floor(nivel / 18)) + 1; }
    texto("<b>¡Has encontrado " + balls + " " + cap(tipo + (balls > 1 ? "s" : "")).replace("Poke", "Poké") + "!</b>");
    mostrarImagen("comun/img/ball_" + idx + balls + ".png");
    window.localStorage.setItem(tipo, Math.min(9999999, entero(tipo) + balls));
    pintarBolas();
    finObjeto();
  }

  // "especie:forma" de todos los Pokémon de la caja (activos), para consultar rápido en el bucle de encuentro
  function formasEnCaja() {
    var r = {};
    JSON.parse(window.localStorage.getItem("activeSlots") || "[]").forEach(function (idx) {
      r[window.localStorage.getItem("pk" + idx) + ":" + formaDe(idx)] = true;
    });
    return r;
  }

  // ¿Hay al menos un Pokémon de esa especie en esa forma en la caja (activos)? Sin forma: cualquiera.
  function enCaja(pkmn, forma) {
    return JSON.parse(window.localStorage.getItem("activeSlots") || "[]").some(function (idx) {
      return window.localStorage.getItem("pk" + idx) == pkmn && (!forma || formaDe(idx) == forma);
    });
  }

  // ¿Pokédex completa? (las 1.025 especies capturadas)
  function pokedexCompleta() {
    for (var n = 1; n <= last_pokemon; n++) {
      if (window.localStorage.getItem("dx" + String(n).padStart(3, "0")) != "capturado") return false;
    }
    return true;
  }

  // Cajas de arriba (decidido el 2026-11-16), según el estado ANTES de este encuentro:
  //   izquierda (LiveDex): corazón rosa si tienes al menos uno de esa especie EN ESA FORMA en la caja
  //   (desde la 1.2.3; antes bastaba la especie); si no, vacía
  //   derecha (Pokédex, desde 2026-11-25 una Poké Ball en vez de la estrella), por el registro de ESA forma
  //   (estadoForma; en especies sin regional es el de la especie), siempre con la franja y el contorno
  //   negros: roja (arriba roja, abajo blanca) si esa forma está capturada; blanca entera si la especie
  //   está capturada pero esa forma no (solo puede pasar con regionales); gris entera si esa forma está
  //   vista; vacía si nunca se ha visto esa forma (aunque se haya visto la especie en otra)
  // En los encuentros de objeto (pkmn = null) las cajas no aparecen.
  function marcas(pkmn, forma) {
    el.querySelector(".ruta-arriba").classList.toggle("sin-marcas", !pkmn);
    if (!pkmn) return;
    var est = estadoForma(pkmn, forma), especie = window.localStorage.getItem("dx" + pkmn);
    var color = est == "capturado" ? "roja" : especie == "capturado" ? "blanca" : est == "visto" ? "gris" : null;
    // Vacías (desde 2026-11-25): solo el contorno negro del corazón y de la Poké Ball
    var caja = enCaja(pkmn, forma);
    el.querySelector(".ruta-livedex").innerHTML =
      '<span class="ruta-corazon' + (caja ? "" : " vacio") + '">' + (caja ? Iconos.corazon : Iconos.corazonVacio) + "</span>";
    el.querySelector(".ruta-pokedex").innerHTML = '<span class="ruta-registro ' + (color || "vacia") + '">' +
      Iconos.pokeball(!color ? "vacia" : color == "gris" ? "color" : "blanca") + "</span>";
  }

  function wildEnter(pkmn) {
    offset = 1;
    marcas(pkmn, wild_pkmn[3]);
    texto("<b>¡" + pk_dict[pkmn]["nombre"] + " salvaje apareció!</b>");
    mostrarImagen(spriteDe(pkmn, wild_pkmn[3]));
    registrarForma(pkmn, wild_pkmn[3], "visto"); // la especie y, si tiene regional, su forma
    despues(500, function () { click = true; });
  }

  function msgTxt(t) { var b = msg.querySelector("b"); b.innerHTML = t; }

  function wildDefeat() {
    if (!run && click) {
      click = false;
      if (defeated()) {
        msgTxt("¡" + pk_dict[wild_pkmn[0]]["nombre"] + " salvaje derrotado!");
        sprite.classList.add("defeat");
        state = 1; run = true;
      } else {
        msgTxt("¡" + pk_dict[wild_pkmn[0]]["nombre"] + " salvaje huyó!");
        sprite.classList.add("evade");
        state = 5; run = true;
      }
      despues(500, function () { click = true; });
    }
  }

  function wildCapture(ball) {
    if (buscando) return;
    var activos = entero("total") - getLibres() + 1;
    if (activos >= CAJA_MAX) { Modal.aviso("La caja está llena"); return; } // 1.150 plazas (formas.js)
    if (!run) {
      var cantidad = entero(["", "pokeball", "superball", "ultraball"][ball]);
      if (cantidad > 0) {
        if (click) {
          click = false;
          if (launch(ball)) {
            msgTxt("¡" + pk_dict[wild_pkmn[0]]["nombre"] + " salvaje capturado!");
            sprite.classList.add("catch");
            salvaje.classList.add("ball_" + ball);
            // Brilla si es nuevo: la especie o, si tiene regional, esa forma (desde 2026-11-25)
            if (estadoForma(wild_pkmn[0], wild_pkmn[3]) != "capturado") {
              despues(1000, function () { salvaje.classList.add("shiny"); });
            }
            updatePokedex(); state = 5; run = true;
          } else {
            msgTxt("¡El lanzamiento falló!");
            sprite.classList.add("fault");
            despues(500, function () { sprite.classList.remove("fault"); });
            offset++; state = -1;
          }
          despues(1000, function () { click = true; });
        }
      } else {
        msgTxt("¡No quedan unidades!");
      }
    }
  }

  function wildRun() {
    if (run && click) {
      click = false;
      var lider = entero("lider");
      var nivel = entero("lv" + lider);
      var ajuste = Math.floor(nivel / 2);
      var exp = Math.floor(wild_pkmn[2] / 50) + ajuste;
      exp += Math.floor(exp * help / 100);
      if (exp > 3000) exp = 3000;
      var cash = Math.floor(wild_pkmn[2] / 25) - ajuste;
      cash += Math.floor(cash * help / 100);
      if (cash > 5500) cash = 5500;
      if (state == 1) {
        msgTxt("Experiencia ganada:<br>" + formatoNumero(exp)); // tras un combate, cantidad sola en la 2.ª línea (2026-11-26)
        state = updateLevel(exp) ? 2 : 4;
        despues(250, function () { click = true; });
      } else if (state == 2) {
        msgTxt("¡" + pk_dict[window.localStorage.getItem("pk" + lider)]["nombre"] + " subió al nivel " + entero("lv" + lider) + "!");
        state = candy_gained > 0 ? 3 : 4;
        despues(500, function () { click = true; });
      } else if (state == 3) {
        msgTxt("¡Has obtenido " + candy_gained + " Caramelo" + (candy_gained == 1 ? "" : "s") + "!");
        state = 4;
        despues(500, function () { click = true; });
      } else if (state == 4) {
        msgTxt("Dinero recogido:<br>" + dineroHTML(cash));
        window.localStorage.setItem("dinero", Math.min(9999999, entero("dinero") + cash));
        state = 5;
        despues(250, function () { click = true; });
      } else if (state == 5) {
        terminar();
      } else {
        state = 1; click = true;
      }
    }
  }

  function updateLevel(xp) {
    var lider = window.localStorage.getItem("lider");
    var lvl = entero("lv" + lider), exp = entero("xp" + lider);
    var tipos = tiposDeCaja(lider); // caramelos según los tipos de la forma del compañero
    window.localStorage.setItem("ganar", Math.min(9999999, entero("ganar") + 1));
    if (lvl == 100) return false;
    window.localStorage.setItem("xp" + lider, exp + xp);
    if (exp + xp >= xp_dict[lvl + 1]) {
      window.localStorage.setItem("lv" + lider, lvl + 1);
      if (lvl == 99) window.localStorage.setItem("xp" + lider, xp_dict[lvl + 1]);
      var tramo = lvl + 1 <= 33 ? 3 : lvl + 1 <= 66 ? 6 : lvl + 1 <= 99 ? 9 : 0;
      candy_gained = tramo;
      if (tramo > 0) {
        if (tipos.length == 1) {
          window.localStorage.setItem("caramelo" + tipos[0], Math.min(9999, entero("caramelo" + tipos[0]) + tramo));
        } else {
          window.localStorage.setItem("caramelo" + tipos[0], Math.min(9999, entero("caramelo" + tipos[0]) + tramo * 2 / 3));
          window.localStorage.setItem("caramelo" + tipos[1], Math.min(9999, entero("caramelo" + tipos[1]) + tramo / 3));
        }
      }
      return true;
    }
    return false;
  }

  function updatePokedex() {
    var total = Math.min(9999999, entero("total") + 1);
    window.localStorage.setItem("pk" + total, wild_pkmn[0]);
    window.localStorage.setItem("lv" + total, wild_pkmn[1]);
    window.localStorage.setItem("cp" + total, wild_pkmn[2]);
    window.localStorage.setItem("xp" + total, xp_dict[wild_pkmn[1]]);
    registrarForma(wild_pkmn[0], wild_pkmn[3], "capturado");
    window.localStorage.setItem("hp" + total, help);
    if (wild_pkmn[3] > 1) window.localStorage.setItem("fm" + total, wild_pkmn[3]); // sin clave = forma 1
    window.localStorage.setItem("total", total);
    var activeSlots = JSON.parse(window.localStorage.getItem("activeSlots") || "[]");
    activeSlots.push(total);
    window.localStorage.setItem("activeSlots", JSON.stringify(activeSlots));
  }

  function launch(ball) {
    var clave = ["", "pokeball", "superball", "ultraball"][ball];
    window.localStorage.setItem(clave, entero(clave) - 1);
    pintarBolas();
    return catched(ball);
  }

  function catched(ball) {
    var lider = window.localStorage.getItem("lider");
    var my_lv = entero("lv" + lider);
    var my_cp = cpTotal(lider);
    if (ball == 2) ball = 1.5;
    if (ball == 3) ball = 2;
    var rnd = Math.floor(Math.random() * my_cp + my_lv * 10 + offset * 100 * ball);
    var leg = ev_dict[wild_pkmn[0]]["form"] == 3 ? 0.75 : 1;
    return rnd * ball * (1 + help * 0.001) * leg > wild_pkmn[2];
  }

  function defeated() {
    var lider = window.localStorage.getItem("lider");
    var my_lv = entero("lv" + lider);
    var my_cp = cpTotal(lider);
    var rnd = Math.floor(Math.random() * my_cp + my_lv * 10);
    var fac = 5 - (my_lv / 50);
    return rnd * fac * (1 + help * 0.005) > wild_pkmn[2];
  }

  // Huir: solo con el Pokémon delante (estado 0, o -1 tras fallar) y desbloqueado
  function puedeHuir() { return !run && click && (state == 0 || state == -1); }
  function huir() { if (puedeHuir()) terminar(); }

  // "Recorriendo una ruta…" antes de cada encuentro (1 s fijo: evita pulsaciones repetidas)
  function buscar() {
    buscando = true;
    state = 0; offset = 1; run = false; click = false; candy_gained = 0;
    marcas(null);
    salvaje.className = "ruta-salvaje";
    sprite.className = "ruta-sprite oculto";
    texto("<b>Recorriendo una ruta…</b>");
    despues(1000, function () {
      buscando = false;
      restantes--;
      pintarBolas();
      encounter();
    });
  }

  // Fin del encuentro (bye() del original): el siguiente, o "Has regresado" tras el último
  function terminar() {
    if (restantes > 0) { buscar(); return; }
    Modal.aviso("Has regresado", { alCerrar: function () { App.volver(); } });
  }

  App.registrar("ruta", {
    crear: function (e) {
      el = e;
      el.innerHTML =
        '<header class="cabecera"><h1 class="cabecera-titulo">Ruta</h1></header>' +
        '<div class="cuerpo ruta">' +
          '<div class="ruta-arriba"><div class="ruta-caja ruta-livedex"></div><p class="ruta-mensaje"></p>' +
            '<div class="ruta-caja ruta-pokedex"></div></div>' +
          '<div class="ruta-escena"><div class="ruta-salvaje"><img class="ruta-sprite" alt=""></div></div>' +
          '<div class="ruta-bolas">' +
            ["1", "2", "3"].map(function (b) {
              return '<button type="button" class="ruta-bola" data-b="' + b + '">' +
                '<img src="comun/img/ball_' + b + '.png" alt=""><span class="ruta-cantidad"></span></button>';
            }).join("") +
          "</div>" +
        "</div>";
      msg = el.querySelector(".ruta-mensaje");
      salvaje = el.querySelector(".ruta-salvaje");
      sprite = el.querySelector(".ruta-sprite");
      // Táctil: Pokémon = luchar; resto (también el mensaje, que ya no enseña el nivel) = avanzar mensajes
      salvaje.addEventListener("click", function (ev) { if (!run) { ev.stopPropagation(); wildDefeat(); } });
      el.querySelector(".ruta-escena").addEventListener("click", wildRun);
      el.querySelectorAll(".ruta-bola").forEach(function (b) {
        b.addEventListener("click", function (ev) { ev.stopPropagation(); wildCapture(+b.dataset.b); });
      });
    },

    entrar: function () {
      temporizadores.forEach(clearTimeout); temporizadores = [];
      var nivel = entero("lv" + entero("lider"));
      restantes = 1 + Math.floor(Math.random() * (Math.floor((nivel - 1) / 10) + 1));
      pintarBolas();
      buscar();
    },

    salir: function () { temporizadores.forEach(clearTimeout); temporizadores = []; },

    // Atrás del sistema (llega como B): huir, con los mismos bloqueos; siempre atendido, así que nunca
    // saca de la Ruta por su cuenta (en "Recorriendo una ruta…" no hace nada)
    boton: function (ev) {
      if (ev.tipo === "pulsar" && !ev.repetido && !buscando && ev.nombre === "B") huir();
      return true;
    },

    volver: false // sin flecha ← en ningún estado: huir solo con el Atrás del sistema (2026-11-26)
  });

})();
