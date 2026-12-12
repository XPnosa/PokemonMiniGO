// Caramelos (antes caramelos.html / caramelos.js): los 18 tipos en una rejilla de 3×6 (vertical).
// Cada ficha muestra a la vez el caramelo, el tipo y la cantidad, así que ya no hay que alternar
// textos como en el original (switchInfo): A y el toque no hacen nada.
//   Atrás / ←: volver a la Bolsa.
(function () {
  "use strict";

  function cantidad(tipo) {
    var n = parseInt(window.localStorage.getItem("caramelo" + tipo), 10);
    return isNaN(n) ? 0 : n;
  }

  App.registrar("caramelos", {
    crear: function (el) {
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Bolsa de Caramelos</h1></header>' +
        '<div class="cuerpo"><div class="rejilla caramelos-rejilla"></div></div>';
    },
    entrar: function () {
      document.querySelector("#p-caramelos .caramelos-rejilla").innerHTML = pk_types.map(function (t) {
        return '<div class="caramelo" style="--tipo: var(--t-' + t + ')">' +
               '<span class="caramelo-img"></span>' +
               '<span class="caramelo-tipo">' + t + "</span>" +
               '<span class="caramelo-cantidad">' + formatoNumero(cantidad(t)) + "</span></div>";
      }).join("");
    }
  });
})();
