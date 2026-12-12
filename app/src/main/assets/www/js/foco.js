// Elementos tocables de una lista o rejilla (en la RG era el foco de la cruceta).
//
//   var f = Foco.crear(contenedor, {
//     selector: ".enfocable",           // elementos tocables dentro del contenedor
//     inicial: 0,                       // índice del elegido al crear
//     alCambiar: function (i, el) {},   // al cambiar el elegido
//     alElegir: function (i, el) {}     // al tocar un elemento
//   });
//   f.indice(), f.elemento(), f.poner(i), f.refrescar()
//
// PokemonMiniRO (móvil, sin cruceta): no se pinta ningún foco ni se mueve con botones; solo se recuerda
// el último elemento tocado (o puesto con poner) y se avisa del toque. refrescar() vuelve a leer los
// elementos (p. ej. tras una búsqueda o al reordenar).
var Foco = (function () {
  "use strict";

  function crear(cont, op) {
    op = op || {};
    var selector = op.selector || ".enfocable";
    var items = [];
    var i = -1;

    function refrescar() {
      items = Array.prototype.slice.call(cont.querySelectorAll(selector));
      items.forEach(function (el, k) {
        el._focoIndice = k;
        if (el._focoEnlazado) return;
        el._focoEnlazado = true;
        el.addEventListener("click", function () {
          poner(el._focoIndice);
          if (op.alElegir) op.alElegir(el._focoIndice, el);
        });
      });
      if (!items.length) { i = -1; return; }
      poner(Math.min(Math.max(i, 0), items.length - 1), true);
    }

    function poner(n, forzar) {
      if (n < 0 || n >= items.length) return;
      if (n === i && !forzar) return;
      i = n;
      if (op.alCambiar) op.alCambiar(i, items[i]);
    }

    i = op.inicial || 0;
    refrescar();

    return {
      indice: function () { return i; },
      elemento: function () { return items[i]; },
      poner: function (n) { poner(n); },
      refrescar: refrescar
    };
  }

  return { crear: crear };
})();
