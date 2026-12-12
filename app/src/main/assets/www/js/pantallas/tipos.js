// Cajas Pokémon (antes tipos.html / tipos.js): 18 tipos + "Mostrar todos".
//   Rejilla 3×6 a toda altura con el icono oficial y el nombre de cada tipo; "Mostrar todos" debajo, a
//   todo el ancho. Tocar: abrir la caja (App.ir("caja", {tipo})). Una caja con 0 Pokémon no se abre: aviso.
//   Atrás / ←: volver a Compañero.
// El recuento se recalcula cada vez que se entra (cambia al capturar o liberar).
(function () {
  "use strict";

  var foco, cuentas = {};

  function recuento() {
    var porTipo = {};
    pk_types.forEach(function (t) { porTipo[t] = 0; });
    var slots = JSON.parse(window.localStorage.getItem("activeSlots") || "[]");
    slots.forEach(function (idx) {
      var pk = window.localStorage.getItem("pk" + idx);
      if (!pk || !pk_dict[pk]) return;
      tiposDeCaja(idx).forEach(function (t) { if (t in porTipo) porTipo[t]++; }); // tipos de su forma
    });
    return porTipo;
  }

  App.registrar("tipos", {
    crear: function (el) {
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Cajas Pokémon</h1></header>' +
        '<div class="cuerpo"><div class="rejilla tipos-rejilla">' +
        pk_types.map(function (t) {
          return '<div class="tipo grande enfocable ' + t + '">' +
                 '<img class="tipo-icono" src="' + iconoTipo(t) + '" alt="">' +
                 '<span class="tipo-nombre">' + t + "</span></div>";
        }).join("") +
        '<div class="tipo grande enfocable todos">Mostrar todos</div></div></div>';
      foco = Foco.crear(el.querySelector(".tipos-rejilla"), {
        inicial: pk_types.length, // "Mostrar todos" al arrancar; luego se recuerda la última
        alElegir: function (i) {
          var tipo = i < pk_types.length ? pk_types[i] : null; // null = todos
          if (tipo && cuentas[tipo] === 0) {
            Modal.aviso("La caja de tipo " + tipo + " está vacía");
            return;
          }
          App.ir("caja", { tipo: tipo });
        }
      });
    },
    entrar: function () {
      cuentas = recuento(); // ya no se muestra, pero decide el aviso de caja vacía
    },
  });
})();
