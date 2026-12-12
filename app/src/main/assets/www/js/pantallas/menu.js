// Menú principal (antes main.html / main.js).
//   Rejilla 2×3 (PokemonMiniRO, vertical). Tocar una opción: entrar.
//   Atrás (pantalla raíz): salir con confirmación, como la opción Salir.
//   (Sin minijuego: en PokemonMiniRO se eliminó el easter egg de las Pokéballs.)
(function () {
  "use strict";

  function confirmarSalir() {
    Modal.confirmar("¿Salir de la aplicación?", { aceptar: App.salir });
  }

  var OPCIONES = [
    { texto: "Pokédex", icono: "pokedex", color: "var(--rojo)",     ir: "pokedex" },
    { texto: "Pokémon", icono: "pokemon", color: "var(--amarillo)", ir: "pokemon" },
    { texto: "Bolsa",   icono: "bolsa",   color: "var(--verde)",    ir: "bolsa" },
    { texto: "Tienda",  icono: "tienda",  color: "var(--azul)",     ir: "tienda" },
    { texto: "Ruta",    icono: "ruta",    color: "var(--purpura)",  ir: "ruta" },
    { texto: "Salir",   icono: "salir",   color: "#93a3c2",         accion: confirmarSalir }
  ];

  var foco;

  App.registrar("menu", {
    volver: false, // pantalla raíz: sin flecha ←
    crear: function (el) {
      el.innerHTML =
        '<header class="cabecera"><h1 class="cabecera-titulo">Pokémon Mini Go</h1></header>' +
        '<div class="cuerpo"><div class="rejilla menu-rejilla">' +
        OPCIONES.map(function (o) {
          return '<div class="tarjeta enfocable" style="--color:' + o.color + '">' +
                 '<span class="icono-circulo">' + Iconos.svg(o.icono) + "</span>" +
                 "<span>" + o.texto + "</span></div>";
        }).join("") +
        "</div></div>";
      foco = Foco.crear(el.querySelector(".menu-rejilla"), {
        alElegir: function (i) {
          var o = OPCIONES[i];
          if (o.accion) o.accion();
          else App.ir(o.ir);
        }
      });
    },

    boton: function (ev) {
      if (ev.tipo !== "pulsar" || ev.repetido) return false;
      if (ev.nombre === "B") { confirmarSalir(); return true; }
      return false;
    }
  });
})();
