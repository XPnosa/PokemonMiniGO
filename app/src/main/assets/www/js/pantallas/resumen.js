// Resumen de liberar (antes resumen.html / resumen.js): caramelos conseguidos al liberar Pokémon.
//   App.ir("resumen", {caramelos: [18 cantidades, en el orden de pk_types]})
//   Solo se muestran los tipos con más de 0 (como el original).
//   PokemonMiniRO (vertical): fichas del mismo tamaño que en Caramelos (base 3×6). Las filas justas
//   (ceil(n / 3)), con el reparto igualado y las más largas abajo, en pirámide; todo centrado:
//     1-3 → una fila, 4 → 2+2, 5 → 2+3, 7 → 2+2+3, 8 → 2+3+3, 10 → 2+2+3+3, 18 → 3×6.
//   (En la RG, base 6×3 y se elegía el número de filas que igualaba los márgenes.)
//   Aceptar, tocar en cualquier sitio, ← o Atrás: volver a la Caja.
(function () {
  "use strict";

  function ficha(t, c) {
    return '<div class="caramelo" style="--tipo: var(--t-' + t + ')">' +
           '<span class="caramelo-img"></span>' +
           '<span class="caramelo-tipo">' + t + "</span>" +
           '<span class="caramelo-cantidad">' + formatoNumero(c) + "</span></div>";
  }

  function filasIgualadas(fichas) {
    var n = fichas.length;
    if (!n) return "";
    var filas = Math.ceil(n / 3), base = Math.floor(n / filas), extra = n % filas;
    var html = "", k = 0;
    for (var f = 0; f < filas; f++) {
      var cuantas = base + (f >= filas - extra ? 1 : 0); // las largas, abajo
      html += '<div class="resumen-fila">' + fichas.slice(k, k + cuantas).join("") + "</div>";
      k += cuantas;
    }
    return html;
  }

  App.registrar("resumen", {
    crear: function (el) {
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Caramelos conseguidos</h1></header>' +
        '<div class="cuerpo resumen-cuerpo"><div class="resumen-rejilla"></div>' +
        '<button type="button" class="boton-grande">Aceptar</button></div>';
      el.querySelector(".resumen-cuerpo").addEventListener("click", function () { App.volver(); });
    },
    entrar: function (p) {
      var caramelos = (p && p.caramelos) || [];
      var fichas = [];
      pk_types.forEach(function (t, i) {
        var c = parseInt(caramelos[i], 10) || 0;
        if (c > 0) fichas.push(ficha(t, c));
      });
      document.querySelector("#p-resumen .resumen-rejilla").innerHTML = filasIgualadas(fichas);
    }
  });
})();
