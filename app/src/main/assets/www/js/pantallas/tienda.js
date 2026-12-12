// Tienda (antes tienda.html / tienda.js). PokemonMiniRO: solo táctil, botones en cada tarjeta.
//   + / −: cantidad. Misma lógica que mas()/menos() del original: pasos de
//     1, 10 o 100 según la cantidad, de 0 a 1.000 por compra. Además (nuevo): si el siguiente valor
//     ya no cabe en la bolsa (9.999.999 en total), la cantidad se queda donde está (no se inventan
//     valores intermedios: con 9.999.950 se para en 40). El original cobraba aunque no cupieran.
//   Máx: máximo posible para esa Pokéball (el valor más alto de la secuencia que cabe en
//      la bolsa y se puede pagar con lo que queda tras las otras Pokéballs).  0: ponerla a 0.
//   Comprar: total 0: nada. Sin dinero suficiente: aviso. Si no, confirmación y se queda en la
//     Tienda con las cantidades a 0 (el original volvía al menú).
//   Atrás / ←: volver al menú principal.
(function () {
  "use strict";

  var MAX = 9999999;
  var BOLAS = [
    { nombre: "Pokéball",  clave: "pokeball",  precio: 200,  img: 1 },
    { nombre: "Superball", clave: "superball", precio: 600,  img: 2 },
    { nombre: "Ultraball", clave: "ultraball", precio: 1200, img: 3 }
  ];
  var cantidades = [0, 0, 0];
  var el;

  function entero(clave) {
    var n = parseInt(window.localStorage.getItem(clave), 10);
    return isNaN(n) ? 0 : n;
  }

  function total() {
    return BOLAS.reduce(function (s, b, i) { return s + cantidades[i] * b.precio; }, 0);
  }

  // Igual que mas() / menos() del original
  function mas(c) {
    if (c >= 1000) return c;
    return c >= 100 ? c + 100 : c >= 10 ? c + 10 : c + 1;
  }
  function menos(c) {
    if (c <= 0) return c;
    return c > 100 ? c - 100 : c > 10 ? c - 10 : c - 1;
  }

  // Lo que aún cabe en la bolsa de esa Pokéball
  function cabe(i) { return Math.max(0, MAX - entero(BOLAS[i].clave)); }

  function cambiar(i, subir) {
    var c = cantidades[i];
    if (subir) { var n = mas(c); cantidades[i] = n <= cabe(i) ? n : c; }
    else cantidades[i] = menos(c);
    pintar();
  }

  // Máx: el valor más alto de la secuencia 1…10…100…1.000 que cabe en la bolsa y se puede pagar
  function valorMaximo(i) {
    var resto = entero("dinero") - (total() - cantidades[i] * BOLAS[i].precio);
    var c = 0;
    while (mas(c) !== c && mas(c) <= cabe(i) && mas(c) * BOLAS[i].precio <= resto) c = mas(c);
    return c;
  }
  function maximo(i) {
    cantidades[i] = valorMaximo(i);
    pintar();
  }

  function pintar() {
    BOLAS.forEach(function (b, i) {
      var t = el.querySelectorAll(".producto")[i];
      var tengo = entero(b.clave), c = cantidades[i];
      t.querySelector(".producto-cantidad").textContent = formatoNumero(c);
      // Solo el valor que quedará en la bolsa (2026-11-26): "9.998.999 → 9.999.999" no cabía
      // en la tarjeta y en dos líneas no le gustó
      t.querySelector(".producto-tengo").innerHTML = "<span>En la bolsa:</span><b>" +
        formatoNumero(Math.min(tengo + c, MAX)) + "</b>";
      t.classList.toggle("con-cantidad", c > 0);
      t.querySelector('[data-accion="mas"]').classList.toggle("tope", mas(c) === c || mas(c) > cabe(i));
      t.querySelector('[data-accion="menos"]').classList.toggle("tope", c === 0);
      t.querySelector('[data-accion="cero"]').classList.toggle("tope", c === 0);
      t.querySelector('[data-accion="max"]').classList.toggle("tope", valorMaximo(i) === c);
    });
    var dinero = entero("dinero"), tot = total();
    el.querySelector(".tienda-dinero").innerHTML = dineroHTML(dinero);
    var totalEl = el.querySelector(".tienda-total");
    totalEl.innerHTML = dineroHTML(tot);
    totalEl.classList.toggle("insuficiente", tot > dinero);
    el.querySelector(".tienda-comprar").disabled = tot === 0;
  }

  function comprar() {
    var tot = total();
    if (tot === 0) return;
    var dinero = entero("dinero");
    if (tot > dinero) { Modal.aviso("No tienes dinero suficiente"); return; }
    Modal.confirmar("¿Pagar " + dineroHTML(tot) + " por la compra?", {
      html: true,
      aceptar: function () {
        BOLAS.forEach(function (b, i) {
          window.localStorage.setItem(b.clave, Math.min(entero(b.clave) + cantidades[i], MAX));
        });
        window.localStorage.setItem("dinero", dinero - tot);
        cantidades = [0, 0, 0];
        pintar();
      }
    });
  }

  App.registrar("tienda", {
    crear: function (e) {
      el = e;
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Tienda</h1></header>' +
        '<div class="cuerpo tienda">' +
          '<div class="productos">' +
          BOLAS.map(function (b, i) {
            return '<div class="producto" data-i="' + i + '">' +
                     '<img src="comun/img/ball_' + b.img + '.png" alt="">' +
                     '<span class="producto-nombre">' + b.nombre + "</span>" +
                     '<span class="producto-precio">' + dineroHTML(b.precio) + "</span>" +
                     '<span class="producto-tengo"></span>' +
                     // PokemonMiniRO: todo con botones en la tarjeta (en la RG, X = ninguna e Y = máximo)
                     '<div class="selector">' +
                       '<button type="button" class="selector-boton texto" data-accion="cero" aria-label="Ninguna">0</button>' +
                       '<button type="button" class="selector-boton" data-accion="menos" aria-label="Menos">−</button>' +
                       '<span class="producto-cantidad">0</span>' +
                       '<button type="button" class="selector-boton" data-accion="mas" aria-label="Más">+</button>' +
                       '<button type="button" class="selector-boton texto" data-accion="max" aria-label="Máximo">Máx</button>' +
                     "</div>" +
                   "</div>";
          }).join("") +
          "</div>" +
          '<div class="panel tienda-pie">' +
            '<div><span class="panel-titulo">Dinero</span><span class="tienda-dinero"></span></div>' +
            '<div><span class="panel-titulo">Total</span><span class="tienda-total"></span></div>' +
            '<button type="button" class="tienda-comprar">Comprar</button>' +
          "</div>" +
        "</div>";

      el.querySelector(".productos").addEventListener("click", function (ev) {
        var btn = ev.target.closest(".selector-boton");
        if (!btn) return;
        var i = +btn.closest(".producto").dataset.i;
        var accion = btn.dataset.accion;
        if (accion === "mas") cambiar(i, true);
        else if (accion === "menos") cambiar(i, false);
        else if (accion === "max") maximo(i);
        else { cantidades[i] = 0; pintar(); }
      });
      el.querySelector(".tienda-comprar").addEventListener("click", comprar);
    },

    entrar: function () {
      cantidades = [0, 0, 0];
      pintar();
    },

    boton: function () { return false; } // solo táctil; B (Atrás) vuelve por defecto
  });
})();
