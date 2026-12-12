// Bolsa: estadísticas de la partida (antes bolsa.html / bolsa.js).
//   Tocar "Bolsa de Caramelos": abrir Caramelos.  Atrás / ←: volver al menú principal.
// Mismos datos y cálculos que el original. "Pokédex completada" es intencionadamente
// (vistas + capturadas) / (2 × 1025): una especie vista cuenta media y una capturada, entera.
(function () {
  "use strict";

  var reloj = null;

  function entero(clave) {
    var n = parseInt(window.localStorage.getItem(clave), 10);
    return isNaN(n) ? 0 : n;
  }

  function libres() { return Math.min(entero("libre"), 9999999); }

  function contarPokedex() {
    var vistas = 0, capturadas = 0;
    for (var i = 1; i <= last_pokemon; i++) {
      var id = i < 10 ? "00" + i : i < 100 ? "0" + i : String(i);
      var dx = window.localStorage.getItem("dx" + id);
      if (dx != null) vistas++;
      if (dx == "capturado") capturadas++;
    }
    return { vistas: vistas, capturadas: capturadas };
  }

  function tiempo() {
    var tg = Math.floor(entero("tiempoJuego") / 10); // décimas -> segundos
    var h = Math.floor(tg / 3600), m = Math.floor((tg % 3600) / 60), s = tg % 60;
    return h + ":" + (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
  }

  function dato(etiqueta, valor) {
    return '<div class="dato"><span class="dato-etiqueta">' + etiqueta + '</span><span class="dato-valor">' + valor + "</span></div>";
  }

  function pintar(el) {
    var dx = contarPokedex();
    var completado = Math.floor((100 * (dx.vistas + dx.capturadas)) / (last_pokemon * 2));
    var bolas = [
      ["Pokéball", "pokeball", 1], ["Superball", "superball", 2], ["Ultraball", "ultraball", 3]
    ];
    el.querySelector(".cuerpo").innerHTML =
      '<div class="bolsa-rejilla">' +
        '<section class="panel bolsa-dinero"><h2 class="panel-titulo">Dinero</h2>' +
          '<p class="cifra-grande">' + dineroHTML(entero("dinero")) + "</p></section>" +
        '<section class="panel bolsa-tiempo"><h2 class="panel-titulo">Tiempo de juego</h2>' +
          '<p class="cifra-grande tiempo">' + tiempo() + "</p></section>" +
        '<button type="button" class="bolsa-caramelos" aria-label="Bolsa de Caramelos">' +
          '<img src="comun/img/candy.png" alt="">Bolsa de Caramelos</button>' +
        '<div class="bolsa-bolas">' +
          bolas.map(function (b) {
            return '<section class="panel bola"><img src="comun/img/ball_' + b[2] + '.png" alt="">' +
                   '<div><h2 class="panel-titulo">' + b[0] + '</h2><p class="bola-cantidad">' +
                   formatoNumero(entero(b[1])) + "</p></div></section>";
          }).join("") +
        "</div>" +
        '<section class="panel bolsa-combates"><h2 class="panel-titulo">Combates</h2><div class="datos-lista">' +
          dato("Pokémon derrotados", formatoNumero(entero("ganar"))) +
          dato("Pokémon capturados", formatoNumero(entero("total"))) +
          dato("Pokémon liberados", formatoNumero(libres())) +
        "</div></section>" +
        '<section class="panel bolsa-pokedex"><h2 class="panel-titulo">Pokédex</h2><div class="datos-lista">' +
          dato("Especies vistas", formatoNumero(dx.vistas) + " / " + formatoNumero(last_pokemon)) +
          dato("Especies capturadas", formatoNumero(dx.capturadas) + " / " + formatoNumero(last_pokemon)) +
          dato("Registro completado", completado + "%") +
          '</div><div class="barra"><div class="barra-relleno" style="width:' + completado + '%"></div></div>' +
        "</section>" +
      "</div>";
  }

  App.registrar("bolsa", {
    crear: function (el) {
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Bolsa</h1></header><div class="cuerpo"></div>';
    },
    entrar: function () {
      var el = document.getElementById("p-bolsa");
      pintar(el);
      el.querySelector(".bolsa-caramelos").addEventListener("click", function () { App.ir("caramelos"); });
      // El tiempo de juego sigue corriendo: se refresca mientras la pantalla está a la vista
      reloj = setInterval(function () { el.querySelector(".tiempo").textContent = tiempo(); }, 1000);
    },
    salir: function () { clearInterval(reloj); reloj = null; }
  });
})();
