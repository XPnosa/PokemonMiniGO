// Galería de la Pokédex (antes #gallery de pokedex.js): sprite a pantalla completa.
//   App.ir("galeria", {id: "025", forma: 2, alCambiarForma: fn}) desde la lista (Y): empieza en la forma
//   seleccionada y recorre solo las formas CAPTURADAS (estadoForma), dando la vuelta como la lista y la
//   ficha; cada cambio se le avisa a la lista, que al volver se queda en la última forma vista.
//   App.ir("galeria", {id: "025", forma: 2, fija: true}) desde la ficha (A): solo la forma que se estaba
//   viendo, sin cambio de forma (decidido el 2026-11-21).
//   Halo con el color dominante del propio sprite (no el del tipo). Sin Pokéballs de las formas (quitadas
//   el 2026-11-25: la forma se cambia con L/R; los extraball_N.png siguen en comun/img por si acaso).
//   PokemonMiniRO (solo táctil): deslizar o las flechas ‹ ›: forma anterior/siguiente (dando la vuelta),
//   con "1/3" debajo. Tocar en cualquier otro sitio o Atrás: cerrar (vuelve a la ficha o a la lista).
(function () {
  "use strict";

  var el, id, formas = [1], actual = 0, params = {};

  // ---- Color dominante de un sprite ----
  // Se dibuja en 48×48, se descartan los píxeles transparentes y los casi grises (contornos,
  // brillos), se agrupan los demás en cubos de color (4 bits por canal) y gana el cubo con más
  // peso (más peso a los colores vivos). Si casi todo es gris, la media. Se guarda en memoria.
  var cacheColores = {};
  var lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 48;
  var ctx = lienzo.getContext("2d", { willReadFrequently: true });

  // Halo de sprites oscuros (decidido el 2026-11-16; antes se dejaba tal cual): si el color es muy
  // oscuro se aclara hasta LUZ_MIN conservando tono y saturación (el morado de Giratina sigue siendo
  // morado); los grises sin tono quedan en un gris medio. Los colores que ya se ven no cambian.
  var LUZ_MIN = 0.45;
  function aclarar(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
    if (l >= LUZ_MIN) return "rgb(" + Math.round(r * 255) + "," + Math.round(g * 255) + "," + Math.round(b * 255) + ")";
    if (max !== min) {
      var d = max - min;
      s = d / (max + min); // l < 0,5
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return "hsl(" + Math.round(h) + "," + Math.round(s * 100) + "%," + Math.round(LUZ_MIN * 100) + "%)";
  }

  function colorDominante(img) {
    if (cacheColores[img.src]) return cacheColores[img.src];
    ctx.clearRect(0, 0, 48, 48);
    ctx.drawImage(img, 0, 0, 48, 48);
    var d = ctx.getImageData(0, 0, 48, 48).data;
    var cubos = {}, mejor = null, sr = 0, sg = 0, sb = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      var r = d[i], g = d[i + 1], b = d[i + 2];
      sr += r; sg += g; sb += b; n++;
      var max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max === 0 ? 0 : (max - min) / max;
      if (max < 40 || max > 245 && sat < 0.1 || sat < 0.18) continue; // negro, blanco, grises
      var k = (r >> 4) + "," + (g >> 4) + "," + (b >> 4);
      var c = cubos[k] || (cubos[k] = { p: 0, r: 0, g: 0, b: 0, n: 0 });
      c.p += 0.5 + sat; c.r += r; c.g += g; c.b += b; c.n++;
      if (!mejor || c.p > mejor.p) mejor = c;
    }
    var color = mejor && mejor.n >= 12 ? aclarar(mejor.r / mejor.n, mejor.g / mejor.n, mejor.b / mejor.n)
      : n ? aclarar(sr / n, sg / n, sb / n) : "#888";
    cacheColores[img.src] = color;
    return color;
  }

  function pintar() {
    var pk = pk_dict[id];
    el.querySelector(".galeria-titulo").innerHTML =
      '<span class="galeria-num">#' + String(+id).padStart(4, "0") + "</span> " + pk.nombre;
    el.querySelector(".galeria-sprite").src = spriteDe(id, formas[actual]);
    el.querySelector(".galeria-formas").textContent = formas.length > 1 ? (actual + 1) + "/" + formas.length : "";
  }

  function cambiar(paso) {
    if (formas.length < 2) return;
    actual = (actual + paso + formas.length) % formas.length; // dando la vuelta
    if (params.alCambiarForma) params.alCambiarForma(formas[actual]);
    pintar();
  }

  App.registrar("galeria", {
    crear: function (e) {
      el = e;
      el.innerHTML =
        '<div class="galeria">' +
          '<p class="galeria-titulo"></p>' +
          '<img class="galeria-sprite" alt="">' +
          '<div class="galeria-formas"></div>' + // "1/3" si hay más de una forma
          '<button type="button" class="galeria-flecha izq" aria-label="Forma anterior">‹</button>' +
          '<button type="button" class="galeria-flecha der" aria-label="Forma siguiente">›</button>' +
        "</div>";
      var galeria = el.querySelector(".galeria"), sprite = el.querySelector(".galeria-sprite");
      // PokemonMiniRO (2026-11-26): tocar en cualquier sitio = B (cerrar); las flechas, cambiar de forma
      galeria.addEventListener("click", function (ev) {
        var f = ev.target.closest(".galeria-flecha");
        if (f) cambiar(f.classList.contains("izq") ? -1 : 1);
        else App.volver();
      });
      // Deslizar: forma siguiente (izquierda) o anterior (derecha); no cierra
      App.deslizable(galeria, { izquierda: function () { cambiar(1); }, derecha: function () { cambiar(-1); } });
      // Al cargar cada sprite, el halo toma su color dominante
      sprite.addEventListener("load", function () {
        galeria.style.setProperty("--halo", colorDominante(sprite));
      });
    },

    entrar: function (p) {
      id = p.id;
      params = p;
      // Desde la ficha, una sola forma: así no se puede cambiar (sin flechas)
      formas = p.fija ? [p.forma || 1] : formasDe(id).filter(function (f) { return estadoForma(id, f) === "capturado"; });
      if (!formas.length) formas = [p.forma || 1]; // no debería pasar: la lista solo abre formas capturadas
      actual = Math.max(formas.indexOf(p.forma || 1), 0);
      el.querySelector(".galeria").classList.toggle("con-formas", formas.length > 1);
      pintar();
    }
  });
})();
