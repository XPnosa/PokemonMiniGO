// Ficha de un Pokémon de la Pokédex (antes el panel #details de pokedex.js).
//   App.ir("ficha", {id: "025", forma: 2, alCambiarForma: fn})  — desde la lista, solo con la forma capturada.
//   Sprite grande (sin halo de color: eso queda para la galería), sin las Pokéballs de sus formas (desde
//   la 1.1.1: la forma la marca cada texto). Número, nombre, tipos, altura, peso y descripción.
//   Descripciones (desde la 1.1.1): las de los juegos principales de wikidex (descripcionesDe() en
//   nucleo.js), sin repetidos, la forma normal primero y cronológicas dentro de cada forma. Al abrir
//   desde la lista, siempre la primera; al volver de la galería, la que se estaba viendo; X: la siguiente, en orden y volviendo a la
//   primera (solo si hay más de una: si no, X no hace nada ni sale en la ayuda). Cada texto es de una
//   forma: el sprite, los tipos, la altura y el peso son los de esa forma (datosDe()), y A abre la
//   galería en ella. La forma no se nombra nunca.
// Registro por forma (desde 2026-11-25): solo existen las formas CAPTURADAS (estadoForma): sus textos son
//   los únicos que salen y las demás no se alcanzan ni con X ni con L/R. Hay una forma que se ve (sprite,
//   tipos, medidas, grito y galería), que puede no coincidir con la del texto: las formas sin texto propio
//   (Deoxys, Vivillon, Furfrou...) solo cambian el sprite y los datos, y el texto se queda.
//   Al abrir desde la lista: la forma seleccionada allí y su primer texto (si no tiene, el primero de la
//   especie). Al volver de la galería se conserva todo.
//   PokemonMiniRO (solo táctil): ‹ › junto al sprite o deslizarlo: forma capturada anterior/siguiente,
//   dando la vuelta; pasa a su primer texto si tiene. Tocar la descripción: el texto siguiente al que se
//   ve (dando la vuelta, "1/3" abajo); cambia la forma solo si el texto es de otra forma concreta (desde
//   una forma sin texto, otro texto de la forma normal deja el sprite).
//   Cada cambio de forma se le avisa a la lista (alCambiarForma), que al volver se queda en ella.
//   Tocar el sprite: galería.  Altavoz: oír el grito (grito() en nucleo.js; nada suena solo).
//   Atrás / ←: volver a la lista.
//   (Antes de la 1.1.1: info_x/info_y al azar, Y = galería y X = volver.)
(function () {
  "use strict";

  var el, id, params = {};
  var textos = [], texto = 0; // [{forma, texto}] de las formas capturadas y el que se ve
  var formas = [], forma = 1; // formas capturadas y la que se ve

  function capturada(f) { return estadoForma(id, f) === "capturado"; }
  function tieneTexto(f) { return textos.some(function (t) { return t.forma === f; }); }
  function primerTexto(f) {
    for (var i = 0; i < textos.length; i++) if (textos[i].forma === f) return i;
    return -1;
  }

  function verForma(f) {
    if (f === forma) return;
    forma = f;
    if (params.alCambiarForma) params.alCambiarForma(f);
  }

  function pintar() {
    var t = textos[texto], d = datosDe(id, forma);
    el.querySelector(".ficha-sprite").src = spriteDe(id, forma);
    el.querySelector(".ficha-tipos").innerHTML = d.tipo.map(function (tp) {
      return '<span class="tipo ' + tp + '"><img src="' + iconoTipo(tp) + '" alt=""><span>' + tp + "</span></span>";
    }).join("");
    el.querySelector(".ficha-altura").textContent = d.altura;
    el.querySelector(".ficha-peso").textContent = d.peso;
    el.querySelector(".ficha-desc").textContent = t.texto;
    el.querySelector(".ficha-indice").textContent = textos.length > 1 ? (texto + 1) + "/" + textos.length : "";
  }

  // Galería solo con la forma que se ve (sin Pokéballs ni cambio de forma)
  function galeria() { App.ir("galeria", { id: id, forma: forma, fija: true }); }

  // L/R: forma capturada anterior/siguiente (dando la vuelta); su primer texto, si tiene
  function cambiarForma(d) {
    if (formas.length < 2) return;
    verForma(formas[(formas.indexOf(forma) + d + formas.length) % formas.length]);
    var i = primerTexto(forma);
    if (i >= 0) texto = i;
    pintar();
  }

  // X: texto siguiente; la forma cambia si el texto es de otra forma concreta
  function siguienteTexto() {
    texto = (texto + 1) % textos.length;
    var f = textos[texto].forma;
    if (f !== forma && !(f === 1 && !tieneTexto(forma))) verForma(f);
    pintar();
  }

  App.registrar("ficha", {
    crear: function (e) {
      el = e;
      el.innerHTML = '<header class="cabecera"><h1 class="cabecera-titulo">Pokédex</h1></header>' +
        '<div class="cuerpo ficha"></div>';
      // Toques (PokemonMiniRO): sprite = galería; ‹ › = forma; altavoz = grito; descripción = la siguiente
      var cuerpo = el.querySelector(".ficha");
      cuerpo.addEventListener("click", function (ev) {
        var t = ev.target;
        if (t.closest(".ficha-flecha")) cambiarForma(+t.closest(".ficha-flecha").dataset.d);
        else if (t.closest(".ficha-sprite")) galeria();
        else if (t.closest(".ficha-grito")) grito(id, forma); // el de la forma que se ve
        else if (t.closest(".ficha-desc-panel") && textos.length > 1) siguienteTexto();
      });
      // Deslizar sobre el sprite: forma siguiente (izquierda) o anterior (derecha)
      App.deslizable(cuerpo, {
        izquierda: function (t) { if (t.closest(".ficha-imagen")) cambiarForma(1); },
        derecha: function (t) { if (t.closest(".ficha-imagen")) cambiarForma(-1); }
      });
    },

    entrar: function (p, vuelta) {
      // Al volver de la galería se conserva todo; desde la lista, la forma elegida y su primer texto
      var conservar = vuelta && id === p.id && textos.length;
      id = p.id;
      params = p;
      var pk = pk_dict[id];
      formas = formasDe(id).filter(capturada);
      if (!formas.length) formas = [1]; // no debería pasar: la lista solo abre formas capturadas
      textos = descripcionesDe(id).filter(function (t) { return capturada(t.forma); });
      if (!textos.length) textos = descripcionesDe(id).slice(0, 1);
      if (!conservar || texto >= textos.length) {
        forma = formas.indexOf(p.forma) >= 0 ? p.forma : formas[0];
        texto = Math.max(primerTexto(forma), 0);
      }
      // Vertical: sprite arriba (con ‹ › si hay más de una forma capturada), y debajo número, nombre con
      // el altavoz, tipos, medidas y la descripción (con "1/3" si hay más de una)
      var flechas = formas.length > 1;
      el.querySelector(".ficha").innerHTML =
        '<div class="ficha-imagen">' +
          (flechas ? '<button type="button" class="ficha-flecha izq" data-d="-1" aria-label="Forma anterior">‹</button>' : "") +
          '<img class="ficha-sprite" alt="">' +
          (flechas ? '<button type="button" class="ficha-flecha der" data-d="1" aria-label="Forma siguiente">›</button>' : "") +
        "</div>" +
        '<div class="ficha-cab">' +
          '<div class="ficha-titulo"><p class="ficha-num">#' + String(+id).padStart(4, "0") + "</p>" +
          '<h2 class="ficha-nombre">' + pk.nombre + "</h2></div>" +
          '<button type="button" class="ficha-grito" aria-label="Grito">' + Iconos.svg("altavoz") + "</button>" +
        "</div>" +
        '<div class="ficha-tipos"></div>' +
        '<div class="panel datos-fila ficha-medidas">' +
          '<div class="dato"><span class="dato-etiqueta">Altura</span><span class="dato-valor ficha-altura"></span></div>' +
          '<div class="dato"><span class="dato-etiqueta">Peso</span><span class="dato-valor ficha-peso"></span></div>' +
        "</div>" +
        '<div class="panel ficha-desc-panel"><p class="ficha-desc"></p><span class="ficha-indice"></span></div>';
      pintar();
    }
  });
})();
