// Iconos de línea (SVG propios, estilo minimalista): un solo color (currentColor), trazo redondeado.
// Uso: el.innerHTML = Iconos.svg("tienda");
var Iconos = (function () {
  "use strict";

  var TRAZOS = {
    // Pokédex: cuerpo, lente con línea y pantalla
    pokedex:
      '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/>' +
      '<circle cx="8.5" cy="6.5" r="1.8"/>' +
      '<path d="M12.5 6.5h3.5"/>' +
      '<rect x="7.5" y="11" width="9" height="7" rx="1"/>',
    // Pokémon: Pokéball de línea
    pokemon:
      '<circle cx="12" cy="12" r="9.2"/>' +
      '<path d="M2.8 12h6.1M15.1 12h6.1"/>' +
      '<circle cx="12" cy="12" r="3.1"/>' +
      '<circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/>',
    // Bolsa: mochila
    bolsa:
      '<path d="M9 7V5.5a3 3 0 0 1 6 0V7"/>' +
      '<rect x="5" y="7" width="14" height="14" rx="3.5"/>' +
      '<rect x="8" y="13" width="8" height="5" rx="1.5"/>' +
      '<path d="M8 10.5h8"/>',
    // Tienda: símbolo del Pokédollar
    tienda:
      '<path d="M10.5 20.5V3.5h2.6a3.5 3.5 0 0 1 0 7h-2.6"/>' +
      '<path d="M7.5 14.3h7.5M7.5 17.5h7.5"/>',
    // Ruta: mapa tipo pergamino (bordes superior e inferior ondulados), liso
    ruta:
      '<path d="M3.5 6.5c2.8-2.2 5.7 2.2 8.5 0s5.7-2.2 8.5 0v11c-2.8-2.2-5.7 2.2-8.5 0s-5.7 2.2-8.5 0z"/>',
    // Salir: puerta con flecha
    salir:
      '<path d="M13.5 4.5v-1h-8v17h8v-1"/>' +
      '<path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5"/>',
    // Buscar: lupa (PokemonMiniRO: en la RG se buscaba con X)
    lupa:
      '<circle cx="10.5" cy="10.5" r="6"/>' +
      '<path d="M15 15l5 5"/>',
    // Grito: altavoz con ondas (PokemonMiniRO: en la RG era la Y de la Ficha)
    altavoz:
      '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>' +
      '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'
  };

  function svg(nombre) {
    return '<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
           'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (TRAZOS[nombre] || "") + "</svg>";
  }

  // Símbolo de moneda (Pokédollar) para usar dentro de un texto: mide lo que una mayúscula y apoya
  // en la línea base. Mismo dibujo que el icono "tienda", con el visor recortado y trazo más grueso.
  // El visor incluye medio trazo (1,55) por cada lado: la forma va de x 7,5 a 16,6 y de y 3,5 a 20,5.
  var MONEDA = '<svg class="moneda" viewBox="5.8 1.8 12.6 20.4" fill="none" stroke="currentColor" ' +
    'stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    TRAZOS.tienda + "</svg>";

  // Estrella rellena (para el potencial: 0-5)
  var ESTRELLA = '<svg class="estrella" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" ' +
    'd="M12 2.6l2.8 6.1 6.6.7-4.9 4.5 1.4 6.5L12 17.1l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/></svg>';
  function estrellas(n) {
    var h = '<span class="estrellas" aria-label="' + n + ' de 5">';
    for (var i = 1; i <= 5; i++) h += '<span class="' + (i <= n ? "llena" : "vacia") + '">' + ESTRELLA + "</span>";
    return h + "</span>";
  }

  // Corazón con el mismo trazado relleno que la estrella (LiveDex en la Ruta; compañero en la Caja)
  var CORAZON = '<svg class="corazon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" ' +
    'd="M12 20.6l-1.3-1.2C5.4 14.6 2 11.5 2 7.7 2 4.6 4.4 2.3 7.4 2.3c1.7 0 3.4.8 4.6 2.1 1.2-1.3 2.9-2.1 4.6-2.1 3 0 5.4 2.3 5.4 5.4 0 3.8-3.4 6.9-8.7 11.7z"/></svg>';

  // Corazón vacío: solo el contorno negro (casilla de la LiveDex en la Ruta sin ninguno en la caja)
  var CORAZON_VACIO = '<svg class="corazon" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" ' +
    'stroke="#111" stroke-width="1.6" stroke-linejoin="round" ' +
    'd="M12 20.6l-1.3-1.2C5.4 14.6 2 11.5 2 7.7 2 4.6 4.4 2.3 7.4 2.3c1.7 0 3.4.8 4.6 2.1 1.2-1.3 2.9-2.1 4.6-2.1 3 0 5.4 2.3 5.4 5.4 0 3.8-3.4 6.9-8.7 11.7z"/></svg>';

  // Poké Ball de registro en la Ruta (desde 2026-11-25; antes una estrella), como la clásica: mitad de
  // arriba del color del texto (currentColor), mitad de abajo blanca o, con abajo = "color", también
  // currentColor (botón incluido: la gris es gris entera); la franja, el contorno y el aro del botón en
  // negro, y el botón blanco en las demás.
  // Las dos mitades son del mismo círculo (centro 12,12; r 9,4) cortado por la franja: así es redonda.
  // Con abajo = "vacia": solo las líneas negras (forma nunca vista).
  function pokeball(abajo) {
    if (abajo === "vacia") {
      return '<svg class="pokeball" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#111" stroke-width="1.6">' +
        '<circle cx="12" cy="12" r="9.8"/><path d="M2.2 12H8.2M15.8 12H21.8"/><circle cx="12" cy="12" r="3.2"/></svg>';
    }
    return '<svg class="pokeball" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10.6" fill="#111"/>' +
      '<path d="M2.68 10.8A9.4 9.4 0 0 1 21.32 10.8Z" fill="currentColor"/>' +
      '<path d="M2.68 13.2A9.4 9.4 0 0 0 21.32 13.2Z" fill="' + (abajo === "color" ? "currentColor" : "#fff") + '"/>' +
      '<circle cx="12" cy="12" r="4" fill="#111"/>' +
      '<circle cx="12" cy="12" r="2.4" fill="' + (abajo === "color" ? "currentColor" : "#fff") + '"/></svg>';
  }

  return { svg: svg, moneda: MONEDA, estrellas: estrellas, estrella: ESTRELLA, corazon: CORAZON, corazonVacio: CORAZON_VACIO, pokeball: pokeball };
})();

// Cantidad de dinero en formato español: "48.750 ₽" (símbolo a la derecha, espacio que no se parte).
function dineroHTML(n) {
  return '<span class="dinero">' + formatoNumero(n) + "\u00a0" + Iconos.moneda + "</span>";
}
