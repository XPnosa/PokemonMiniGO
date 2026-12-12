// Compañero (antes pokemon.html / pokemon.js). Pantalla "pokemon" del menú.
//   Sprite grande, nombre, tipos, nivel, CP (cpTotal) y experiencia con una barra de progreso hasta
//   el siguiente nivel. "Faltan" = xp_dict[nivel+1] - experiencia, como el "Sig" del original.
//   Potencial: 0-5 estrellas con el nombre oficial (potencial() en nucleo.js).
//   PokemonMiniRO (vertical, solo táctil): tocar el sprite o "Cambiar compañero": Cajas Pokémon.
//   Atrás / ←: volver al menú.
(function () {
  "use strict";

  var el;

  function entero(clave) {
    var n = parseInt(window.localStorage.getItem(clave), 10);
    return isNaN(n) ? 0 : n;
  }

  App.registrar("pokemon", {
    crear: function (e) {
      el = e;
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Compañero</h1></header>' +
        '<div class="cuerpo companero"></div>';
      el.querySelector(".companero").addEventListener("click", function (ev) {
        if (ev.target.closest(".companero-sprite") || ev.target.closest(".companero-cambiar")) App.ir("tipos");
      });
    },

    entrar: function () {
      var lider = window.localStorage.getItem("lider");
      var id = window.localStorage.getItem("pk" + lider);
      var pk = pk_dict[id];
      var nivel = entero("lv" + lider), xp = entero("xp" + lider);
      var maximo = nivel >= 100;
      var desde = xp_dict[nivel] || 0, hasta = maximo ? desde : xp_dict[nivel + 1];
      var progreso = maximo ? 1 : Math.max(0, Math.min(1, (xp - desde) / (hasta - desde)));
      var faltan = maximo ? 0 : Math.max(0, hasta - xp);
      var pot = potencial(lider);

      el.querySelector(".companero").innerHTML =
        '<div class="ficha-imagen"><img class="ficha-sprite companero-sprite" src="' + spriteDe(id, formaDe(lider)) + '" alt=""></div>' +
        '<div class="ficha-datos">' +
          '<div><p class="ficha-num">Tu compañero</p>' +
          '<h2 class="ficha-nombre">' + pk.nombre + "</h2></div>" +
          '<div class="ficha-tipos">' + tiposDeCaja(lider).map(function (t) { // los de su forma
            return '<span class="tipo ' + t + '"><img src="' + iconoTipo(t) + '" alt=""><span>' + t + "</span></span>";
          }).join("") + "</div>" +
          '<section class="panel companero-bloque companero-dos">' +
            '<div><h3 class="panel-titulo">Nivel</h3><p class="cifra-grande">' + nivel + "</p></div>" +
            '<div><h3 class="panel-titulo">CP</h3><p class="cifra-grande">' + formatoNumero(cpTotal(lider)) + "</p></div>" +
          "</section>" +
          '<section class="panel companero-bloque companero-xp"><h3 class="panel-titulo">Experiencia</h3>' +
            '<p class="cifra-grande">' + formatoNumero(xp) + "</p>" +
            '<div class="barra"><div class="barra-relleno" style="width:' + (progreso * 100).toFixed(1) + '%"></div></div>' +
            '<p class="companero-faltan">' + (maximo ? "Nivel máximo"
              : "Faltan <b>" + formatoNumero(faltan) + "</b> para el nivel " + (nivel + 1)) + "</p>" +
          "</section>" +
          '<section class="panel companero-bloque"><h3 class="panel-titulo">Potencial</h3>' +
            '<p class="companero-potencial">' + Iconos.estrellas(pot.estrellas) + "<span>" + pot.nombre + "</span></p>" +
          "</section>" +
        "</div>" +
        '<button type="button" class="boton-grande companero-cambiar">Cambiar compañero</button>';
    }
  });
})();
