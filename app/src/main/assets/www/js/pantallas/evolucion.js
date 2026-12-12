// Evolución (antes evolucion.html / evolucion.js).  App.ir("evolucion", {idx: n}) desde la Caja.
//   Arriba: el Pokémon actual → el candidato elegido (sprite, nombre, CP que tendría) y el coste en
//   caramelos de cada tipo del candidato (lo que tienes / lo que hace falta, en rojo si no llega).
//   Abajo, si hay más de uno (Eevee 8, Tyrogue y Applin 3): la fila de candidatos.
//   PokemonMiniRO (vertical, solo táctil): el actual arriba, flecha hacia abajo y el destino con su coste;
//   debajo los candidatos (filas de 4) y el botón Evolucionar.
//   Tocar un candidato: elegirlo.  Evolucionar (o tocar el destino): evolucionar, con
//   confirmación que nombra el destino ("¿Evolucionar a Vaporeon?"; el original nombraba el actual
//   por error); sin caramelos suficientes, aviso "Caramelos insuficientes".  Atrás / ←: volver a la Caja.
// Como el original: el candidato se ve según la Pokédex (capturado normal, visto en gris,
// desconocido en silueta y "???"); coste = 2^(forma actual + forma destino) × 25 caramelos, repartido
// 60 % / 40 % si el destino tiene dos tipos; al evolucionar se marca el destino como capturado.
// Formas (desde la 1.1.1): los candidatos salen de candidatosEvolucion() (formas.js): cada uno es
// {id, forma}; la forma destino (y el sexo oculto) puede decidirla el CP total actual, así que no se
// elige: solo se elige entre especies distintas o entre la forma normal y la regional (Pikachu ->
// Raichu / Raichu de Alola). La forma nunca se nombra. Coste con los tipos de la forma destino; al
// evolucionar se guarda la forma (fm{n}; sin clave = 1).
// Registro por forma (desde 2026-11-25, como la lista y la ficha): el candidato se pinta según el estado
// de SU forma (estadoForma: en especies sin regional es el de la especie): color si capturada, gris si
// vista, silueta si no; el nombre sale si la especie es conocida en cualquier forma (si no, "???").
// Al evolucionar se registra la especie y esa forma (registrarForma).
// CP individual (decidido el 2026-11-16, distinto del original): conserva el PORCENTAJE
// sobre la media de la especie, no la diferencia absoluta (el original sumaba base destino − base
// actual, y un Pokémon perfecto perdía estrellas al evolucionar). Los extremos se conservan
// exactos (mínimo/máximo posible de una especie → mínimo/máximo de la otra) y, si el redondeo deja
// el CP justo al otro lado de un corte de estrellas, se mueve 1 punto: las estrellas no cambian.
(function () {
  "use strict";

  var el, idx, pkActual, candidatos = [], elegido = 0, evolucionando = false;

  function entero(clave) {
    var n = parseInt(window.localStorage.getItem(clave), 10);
    return isNaN(n) ? 0 : n;
  }

  // Estado de la forma del candidato (para su sprite)
  function estadoDex(id, forma) {
    var e = estadoForma(id, forma);
    return e === "capturado" ? "capturado" : e === "visto" ? "visto" : "desconocido";
  }

  // El nombre, si la especie es conocida (vista o capturada en cualquier forma)
  function nombreVisible(id) {
    return window.localStorage.getItem("dx" + id) == null ? "???" : pk_dict[id].nombre;
  }

  // Coste del candidato {id, forma}: [{tipo, tienes, necesitas}] (como checkEvo() del original, con los
  // tipos de la forma destino)
  function coste(cand) {
    var evo = cand.id;
    var ratio = Math.pow(2, ev_dict[pkActual]["form"] + ev_dict[evo]["form"]) * 25;
    var tipos = tiposDe(evo, cand.forma);
    var reparto = tipos.length == 1 ? [ratio] : [ratio * 0.6, ratio * 0.4];
    return tipos.map(function (t, j) {
      return { tipo: t, tienes: entero("caramelo" + t), necesitas: reparto[j] };
    });
  }

  // CP individual tras evolucionar al candidato {id, forma} (con el CP base de cada forma)
  function cpIndividualTras(cand) {
    var cp = entero("cp" + idx), forma = formaDe(idx), evo = cand.id;
    var base = cpBase(pkActual, forma), destino = cpBase(evo, cand.forma);
    var min = Math.round(destino * 8 / 9), max = Math.round(destino * 10 / 9);
    if (cp >= Math.round(base * 10 / 9)) return max;
    if (cp <= Math.round(base * 8 / 9)) return min;
    var nuevo = Math.max(min, Math.min(max, Math.round(cp * destino / base)));
    var objetivo = estrellasDe(pkActual, cp, forma);
    for (var paso = 0; paso < 3 && estrellasDe(evo, nuevo, cand.forma) !== objetivo; paso++) {
      nuevo += estrellasDe(evo, nuevo, cand.forma) < objetivo ? 1 : -1;
    }
    return nuevo;
  }

  // Misma fórmula que cpTotal() de nucleo.js, para la especie de destino
  function cpTotalTras(cand) {
    var lv = entero("lv" + idx), div = ev_dict[cand.id]["form"] == 3 ? 4 : 5;
    return Math.round(cpIndividualTras(cand) * lv * (1 + Math.floor(lv / div) / 100));
  }

  function pintarDestino() {
    var cand = candidatos[elegido], evo = cand.id;
    var c = coste(cand);
    el.querySelector(".evo-destino").innerHTML =
      '<img class="evo-sprite dex-' + estadoDex(evo, cand.forma) + '" src="' + spriteDe(evo, cand.forma) + '" alt="">' +
      '<p class="evo-nombre">' + nombreVisible(evo) + "</p>" +
      '<p class="evo-cp"><small>CP</small> ' + formatoNumero(cpTotalTras(cand)) + "</p>";
    var html = c.map(function (k) {
      var falta = k.tienes < k.necesitas;
      return '<div class="evo-coste-fila' + (falta ? " falta" : "") + '">' +
        '<span class="tipo ' + k.tipo + '"><img src="' + iconoTipo(k.tipo) + '" alt=""><span>' + k.tipo + "</span></span>" +
        '<img class="evo-caramelo" src="comun/img/candy.png" alt="">' +
        '<span class="evo-cantidad"><b>' + formatoNumero(k.tienes) + "</b> / " + formatoNumero(k.necesitas) + "</span></div>";
    }).join("");
    el.querySelector(".evo-panel-destino .evo-coste").innerHTML = html;
    el.querySelectorAll(".evo-candidato").forEach(function (b, k) { b.classList.toggle("foco", k === elegido); });
  }

  function elegir(k) {
    if (k < 0 || k >= candidatos.length || k === elegido) return;
    elegido = k;
    pintarDestino();
  }

  function evolucionar() {
    if (evolucionando) return;
    var cand = candidatos[elegido], evo = cand.id;
    var c = coste(cand);
    if (c.some(function (k) { return k.tienes < k.necesitas; })) {
      Modal.aviso("Caramelos insuficientes");
      return;
    }
    var nombre = pk_dict[evo].nombre;
    Modal.confirmar("¿Evolucionar a " + nombre + "?", {
      aceptar: function () {
        evolucionando = true;
        c.forEach(function (k) { window.localStorage.setItem("caramelo" + k.tipo, k.tienes - k.necesitas); });
        window.localStorage.setItem("cp" + idx, cpIndividualTras(cand));
        window.localStorage.setItem("pk" + idx, evo);
        if (cand.forma > 1) window.localStorage.setItem("fm" + idx, cand.forma);
        else window.localStorage.removeItem("fm" + idx);
        registrarForma(evo, cand.forma, "capturado");
        // Como el original: se muestra ya evolucionado y, al aceptar el aviso, se vuelve a la Caja
        el.querySelector(".evo-escena").classList.add("hecho");
        el.querySelector(".evo-boton").disabled = true;
        el.querySelector(".evo-actual .evo-sprite").src = spriteDe(evo, cand.forma);
        el.querySelector(".evo-actual .evo-nombre").textContent = nombre;
        el.querySelector(".evo-actual .evo-cp").innerHTML = "<small>CP</small> " + formatoNumero(cpTotal(idx));
        Modal.aviso("¡Evolucionado a " + nombre + "!", { alCerrar: function () { App.volver(); } });
      }
    });
  }

  App.registrar("evolucion", {
    crear: function (e) {
      el = e;
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Evolución</h1></header>' +
        '<div class="cuerpo evolucion">' +
          '<div class="evo-escena">' +
            '<div class="evo-panel evo-actual"></div>' +
            '<div class="evo-flecha"><svg viewBox="0 0 24 24"><path d="M4 12h14M13 6l6 6-6 6"/></svg></div>' +
            '<div class="evo-panel evo-panel-destino"><div class="evo-destino"></div><div class="evo-coste"></div></div>' +
          "</div>" +
          '<div class="evo-candidatos"></div>' +
          '<button type="button" class="boton-grande evo-boton">Evolucionar</button>' +
        "</div>";
      el.querySelector(".evo-candidatos").addEventListener("click", function (ev) {
        var b = ev.target.closest(".evo-candidato");
        if (b && !evolucionando) elegir(+b.dataset.k);
      });
      el.querySelector(".evo-panel-destino").addEventListener("click", function () { evolucionar(); });
      el.querySelector(".evo-boton").addEventListener("click", function () { evolucionar(); });
    },

    entrar: function (p) {
      idx = p.idx;
      pkActual = window.localStorage.getItem("pk" + idx);
      candidatos = candidatosEvolucion(idx);
      elegido = 0;
      evolucionando = false;
      el.querySelector(".evo-escena").classList.remove("hecho");
      el.querySelector(".evo-boton").disabled = false;
      el.querySelector(".evo-actual").innerHTML =
        '<img class="evo-sprite" src="' + spriteDe(pkActual, formaDe(idx)) + '" alt="">' +
        '<p class="evo-nombre">' + pk_dict[pkActual].nombre + "</p>" +
        '<p class="evo-cp"><small>CP</small> ' + formatoNumero(cpTotal(idx)) + "</p>"; // centrado en su panel (1.1.1)
      var tira = el.querySelector(".evo-candidatos");
      tira.hidden = candidatos.length < 2;
      el.querySelector(".evolucion").classList.toggle("varios", candidatos.length > 1);
      tira.innerHTML = candidatos.map(function (cand, k) {
        return '<button type="button" class="evo-candidato" data-k="' + k + '">' +
          '<img class="dex-' + estadoDex(cand.id, cand.forma) + '" src="' + spriteDe(cand.id, cand.forma) + '" alt="">' +
          "<span>" + nombreVisible(cand.id) + "</span></button>";
      }).join("");
      pintarDestino();
    }
  });
})();
