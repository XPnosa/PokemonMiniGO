// Elegir a tu compañero (antes inicial.html / inicial.js). Pantalla raíz cuando no hay partida.
//   PokemonMiniRO (vertical, solo táctil): arriba el inicial elegido y el mensaje ("¡Elige a tu
//   compañero!" / "¿Eliges a X?"); abajo una rejilla de 3 × 9: una columna por tipo (Planta, Fuego,
//   Agua, con su icono encima) y una fila por generación.
//   Tocar una casilla: mirar ese inicial.  Tocar el inicial: "Tu compañero será X" y crea la partida.
//   Secretos (nuevos, del 2026-11-26; sustituyen a los de PokemonMiniGO: Atrás + 10 s y
//   deslizar el sprite), solo con la pantalla vacía (la Pokéball grande, sin ningún inicial mirado
//   todavía ni otro secreto); no se anuncian:
//     Pikachu: tocar la Pokéball grande (antes elegía Bulbasaur sin querer).
//     Eevee: tocar la lente azul de la cabecera (donde en otras pantallas va la flecha ←).
//   Con el secreto en pantalla, tocarlo pide "Tu compañero será X", como con cualquier inicial.
//   Atrás (pantalla raíz): "¿Salir de la aplicación?", como en el menú.
// La partida se crea como saveData() del original, salvo el CP individual: cpInicial() (el CP de
// su especie, 0 %; decidido el 2026-11-16).
(function () {
  "use strict";

  // Orden del original (getInitial): por generación, Planta, Fuego y Agua
  var INICIALES = ["001", "004", "007", "152", "155", "158", "252", "255", "258",
                   "387", "390", "393", "495", "498", "501", "650", "653", "656",
                   "722", "725", "728", "810", "813", "816", "906", "909", "912"];
  var FILAS = ["Planta", "Fuego", "Agua"], COLUMNAS = 9;

  var el, celdas = [];
  var elegido = -1;   // índice en INICIALES (-1 = ninguno)
  var secreto = null; // "025" / "133" mientras se muestra un secreto

  function celda(col, fila) { return col * 3 + fila; } // índice en INICIALES

  // La imagen nueva se carga aparte y solo al terminar se cambian a la vez la imagen y el tamaño (Pokéball
  // 90 px, Pokémon 150 px): si no, mientras cargaba el sprite se veía la Pokéball ya a 150 px (2026-11-26)
  var cargando = null;
  function mostrar(pk) {
    var sprite = el.querySelector(".inicial-sprite");
    var src = pk ? spriteDe(pk, 1) : "comun/img/ball_1.png";
    el.querySelector(".inicial-mensaje").textContent = pk ? "¿Eliges a " + pk_dict[pk].nombre + "?" : "¡Elige a tu compañero!";
    var img = new Image();
    cargando = img;
    img.onload = img.onerror = function () {
      if (cargando !== img) return; // ya se ha pedido otra
      sprite.src = src;
      sprite.classList.toggle("vacio", !pk);
    };
    img.src = src;
  }

  function elegir(i) {
    if (celdas[elegido]) celdas[elegido].classList.remove("foco");
    elegido = i;
    secreto = null;
    celdas[i].classList.add("foco");
    mostrar(INICIALES[i]);
  }

  function actual() { return secreto || (elegido >= 0 ? INICIALES[elegido] : null); }

  // Los secretos solo salen con la pantalla vacía: ni un inicial mirado ni otro secreto delante
  function verSecreto(pk) {
    if (actual()) return;
    secreto = pk;
    mostrar(pk);
  }

  // Igual que saveData() del original (salvo cp0)
  function crearPartida(pk) {
    var s = window.localStorage;
    if (s.getItem("partidaIniciada") != null) return;
    s.setItem("partidaIniciada", "1");
    s.setItem("pk0", pk);
    s.setItem("lv0", 5);
    s.setItem("xp0", 250);
    s.setItem("cp0", cpInicial(pk));
    registrarForma(pk, 1, "capturado");
    s.setItem("pokeball", 10);
    s.setItem("superball", 0);
    s.setItem("ultraball", 0);
    s.setItem("dinero", 3000);
    s.setItem("lider", 0);
    s.setItem("ganar", 0);
    s.setItem("total", 0);
    s.setItem("libre", 0);
    s.setItem("activeSlots", JSON.stringify([0]));
    s.setItem("tiempoJuego", 0);
    pk_types.forEach(function (t) { s.setItem("caramelo" + t, 0); });
  }

  function confirmar() {
    var pk = actual();
    if (!pk) { verSecreto("025"); return; } // la Pokéball grande: Pikachu secreto
    Modal.confirmar("Tu compañero será " + pk_dict[pk].nombre, {
      aceptar: function () { crearPartida(pk); App.inicio("menu"); }
    });
  }

  App.registrar("inicial", {
    volver: false, // pantalla raíz: sin flecha ←
    crear: function (e) {
      el = e;
      // Vertical: los tres iconos de tipo arriba y una fila por generación (los índices no cambian)
      var rejilla = FILAS.map(function (t) { return '<img class="inicial-tipo" src="' + iconoTipo(t) + '" alt="' + t + '">'; }).join("");
      for (var c = 0; c < COLUMNAS; c++) {
        for (var f = 0; f < 3; f++) {
          rejilla += '<button type="button" class="inicial-celda" style="--tipo: var(--t-' + FILAS[f] + ')" data-i="' + celda(c, f) + '">' +
                     '<img src="comun/img/ball_1.png" alt=""></button>';
        }
      }
      el.innerHTML =
        // La lente de la cabecera se puede tocar (Eevee secreto): botón invisible sobre ella, que se ve igual
        '<header class="cabecera"><button type="button" class="cabecera-lente" aria-hidden="true" tabindex="-1"></button>' +
          '<h1 class="cabecera-titulo">Elige a tu compañero</h1></header>' +
        '<div class="cuerpo inicial">' +
          '<div class="inicial-escena"><img class="inicial-sprite" alt=""><p class="inicial-mensaje"></p></div>' +
          '<div class="inicial-rejilla">' + rejilla + "</div>" +
        "</div>";
      celdas = [];
      el.querySelectorAll(".inicial-celda").forEach(function (b) { celdas[+b.dataset.i] = b; });
      el.querySelector(".inicial-rejilla").addEventListener("click", function (ev) {
        var b = ev.target.closest(".inicial-celda");
        if (b) elegir(+b.dataset.i);
      });
      el.querySelector(".inicial-sprite").addEventListener("click", confirmar);
      el.querySelector(".cabecera-lente").addEventListener("click", function () { verSecreto("133"); });
    },

    entrar: function () {
      if (celdas[elegido]) celdas[elegido].classList.remove("foco");
      elegido = -1;
      secreto = null;
      mostrar(null);
    },

    // Atrás del sistema (llega como B): salir, con confirmación, como en el menú
    boton: function (ev) {
      if (ev.tipo !== "pulsar" || ev.repetido || ev.nombre !== "B") return false;
      Modal.confirmar("¿Salir de la aplicación?", { aceptar: App.salir });
      return true;
    }
  });
})();
