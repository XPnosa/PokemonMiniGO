// Caja (antes caja.html / caja.js): los Pokémon de una caja de tipo, o de todas.
//   App.ir("caja", {tipo: "Fuego"}) / App.ir("caja", {tipo: null}) = todas.
//   Fila: sprite, nombre (nuevo), potencial en estrellas (nuevo), nivel, CP, icono de caramelo si
//   puede evolucionar (forma 0 o 1, como el original) y, al final, una casilla: la del compañero
//   lleva un corazón rosa; en las demás, la marca para liberar.
//   PokemonMiniRO (vertical, solo táctil). Fila en tres líneas: nombre, estrellas y "Nv · CP".
//   Franja bajo la cabecera: ‹ orden › (en los dos sentidos; ◀ ▶ salían como emoji en Android); con algo marcado, "N marcados" y Liberar.
//   Tocar la fila: hacer compañero (confirmación) y volver a Compañero, como el original.  Lupa (o tocar
//   el título): buscar (número o parte del nombre, como el original).  Atrás / ←: volver a Cajas Pokémon.
//   Tocar el caramelo: evolución, si la fila lo tiene.
//   Tocar la casilla: marcar/desmarcar (el compañero no).  Liberar: liberar los marcados
//   (confirmación "¿Liberar N Pokémon?", caramelos como getCandy() del original) y Resumen; al
//   volver, la caja se rehace. Las marcas se conservan al ordenar y al buscar, como el original.
// Se construye fila a fila con setInterval(0) como el original (intencionado) y se rehace cada vez
// que se entra (su contenido cambia: capturas, liberaciones, evoluciones). Al pintar cada fila se
// hacen los mismos ajustes que el printBox() original: nivel mínimo 5, experiencia mínima 250 y
// normalización del CP la primera vez que se ve una captura (st{n} == null, n > 0).
(function () {
  "use strict";

  // Los 8 órdenes del original, en su ciclo, más Potencial (nuevo). c = [idx, id, nivel, cpTotal, estrellas]
  // Desempates en el mismo sentido que el orden y, en Nivel, CP y Potencial, al final por número de
  // Pokédex de menor a mayor (decidido el 2026-11-16):
  //   Nivel -> Potencial -> CP -> número;  CP -> Nivel -> Potencial -> número;
  //   Potencial -> CP -> Nivel -> número;  Número -> Fecha (el número no indica fuerza).
  //   Fecha no necesita desempate (nunca coincide).
  // En palabras y no con ▲/▼, para que no parezcan botones como las flechas ◀ ▶ de la cabecera.
  function fuerza(campos, sentido) {
    return function (a, b) {
      for (var i = 0; i < campos.length; i++) {
        var d = (a[campos[i]] - b[campos[i]]) * sentido;
        if (d) return d;
      }
      return a[1] - b[1];
    };
  }
  var NUM = [1, 0], NIVEL = [2, 4, 3], CP = [3, 2, 4], POT = [4, 3, 2];
  var ORDENES = [
    { nombre: "Fecha ascendente",      cmp: function (a, b) { return a[0] - b[0]; } },
    { nombre: "Número ascendente",     cmp: fuerza(NUM, 1) },
    { nombre: "Nivel ascendente",      cmp: fuerza(NIVEL, 1) },
    { nombre: "CP ascendente",         cmp: fuerza(CP, 1) },
    { nombre: "Potencial ascendente",  cmp: fuerza(POT, 1) },
    { nombre: "Fecha descendente",     cmp: function (a, b) { return b[0] - a[0]; } },
    { nombre: "Número descendente",    cmp: fuerza(NUM, -1) },
    { nombre: "Nivel descendente",     cmp: fuerza(NIVEL, -1) },
    { nombre: "CP descendente",        cmp: fuerza(CP, -1) },
    { nombre: "Potencial descendente", cmp: fuerza(POT, -1) }
  ];

  var el, lista, foco = null;
  var tipo = null, orden = 0, coleccion = [], filas = {}, cargada = false, temporizador = null;
  var filtro = null, marcados = {}, nMarcados = 0;
  var ZONA_MARCA = 52; // px de la franja derecha que marca al tocar (casilla + margen)
  var ZONA_EVOL = 44;  // px a la izquierda de la anterior que abren la evolución (si hay caramelo)

  function entero(clave) {
    var n = parseInt(window.localStorage.getItem(clave), 10);
    return isNaN(n) ? 0 : n;
  }

  // Mismos ajustes que printBox() del original
  function normalizar(idx) {
    var pkmn = window.localStorage.getItem("pk" + idx);
    if (entero("lv" + idx) < 5) window.localStorage.setItem("lv" + idx, 5);
    if (entero("xp" + idx) < 250) window.localStorage.setItem("xp" + idx, 250);
    if (idx > 0 && window.localStorage.getItem("st" + idx) == null) {
      var cp = cpBase(pkmn, formaDe(idx)); // el de su forma
      var help = parseInt(window.localStorage.getItem("hp" + idx), 10);
      if (isNaN(help)) help = 1;
      var sup = cp / 9;
      var inf = -cp / 9 + (help - 1) * (2 * cp / 9) / 99;
      var delta = inf + Math.random() * (sup - inf);
      window.localStorage.setItem("cp" + idx, Math.round(cp + delta));
      window.localStorage.setItem("st" + idx, "ok");
    }
  }

  function crearFila(idx, lider) {
    normalizar(idx);
    var id = window.localStorage.getItem("pk" + idx);
    var lv = entero("lv" + idx), cp = cpTotal(idx);
    var evoluciona = candidatosEvolucion(idx).length > 0; // según su forma (Farfetch'd normal: no)
    var pot = potencial(idx).estrellas;
    var fila = document.createElement("div");
    fila.className = "pk caja-fila" + (idx == lider ? " lider" : "");
    fila.dataset.idx = idx;
    if (evoluciona) fila.dataset.evol = "1";
    fila.innerHTML =
      '<img class="pk-img" loading="lazy" decoding="async" alt="" src="' + spriteDe(id, formaDe(idx)) + '">' +
      // Tres líneas: nombre, estrellas y "Nv · CP" (en vertical no caben en una)
      '<div class="caja-texto"><span class="pk-nombre">' + pk_dict[id].nombre + "</span>" +
        '<span class="caja-potencial">' + Iconos.estrellas(pot) + "</span>" +
        '<span class="caja-datos"><small>Nv</small> ' + lv + ' <span class="caja-sep">·</span> <small>CP</small> ' +
        formatoNumero(cp) + "</span></div>" +
      '<span class="caja-evol">' + (evoluciona ? '<img src="comun/img/candy.png" alt="Puede evolucionar">' : "") + "</span>" +
      // Casilla final: el compañero (no se puede marcar) lleva su icono; en las demás, la marca
      '<span class="caja-casilla">' + (idx == lider ? '<span class="caja-companero" title="Compañero">' + Iconos.corazon + "</span>"
        : '<span class="caja-marca"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>') + "</span>";
    filas[idx] = fila;
    return [idx, +id, lv, cp, pot];
  }

  // Franja bajo la cabecera: orden con ◀ ▶ (o la búsqueda activa); con marcados, cuántos y Liberar
  function pintarCabecera() {
    var barra = el.querySelector(".caja-barra");
    el.querySelector(".caja-buscar").hidden = cargada && !coleccion.length;
    if (cargada && !coleccion.length) {
      barra.innerHTML = ""; // caja vacía: sin orden que cambiar
    } else if (nMarcados) {
      barra.innerHTML = '<span class="caja-marcados">' + formatoNumero(nMarcados) + (nMarcados === 1 ? " marcado" : " marcados") + "</span>" +
        '<button type="button" class="caja-liberar">Liberar</button>';
    } else {
      var texto = filtro ? '<span class="pk-filtro">«' + filtro.texto.replace(/[<>&]/g, "") + "» · <b>" + formatoNumero(filtro.n) + "</b></span>"
        : ORDENES[orden].nombre;
      barra.innerHTML = '<button type="button" class="caja-flecha" data-d="-1" aria-label="Orden anterior">‹</button>' +
        '<span class="caja-orden">' + texto + "</span>" +
        '<button type="button" class="caja-flecha" data-d="1" aria-label="Orden siguiente">›</button>';
    }
  }

  function cambiarOrden(d) {
    if (!cargada) return;
    orden = (orden + d + ORDENES.length) % ORDENES.length;
    ordenar();
  }

  function ordenar() {
    coleccion.sort(ORDENES[orden].cmp);
    coleccion.forEach(function (c) { lista.appendChild(filas[c[0]]); });
    pintarCabecera();
    if (foco) { foco.refrescar(); foco.poner(0); lista.scrollTop = 0; }
  }

  function evolucionar(fila) {
    if (fila && fila.dataset.evol) App.ir("evolucion", { idx: +fila.dataset.idx });
  }

  // ---- Marcar y liberar ----
  function marcar(fila) {
    var idx = +fila.dataset.idx;
    if (idx == window.localStorage.getItem("lider")) return; // el compañero no se puede marcar
    if (marcados[idx]) { delete marcados[idx]; nMarcados--; fila.classList.remove("marcada"); }
    else { marcados[idx] = true; nMarcados++; fila.classList.add("marcada"); }
    pintarCabecera();
  }

  // Caramelos al liberar: como getCandy() del original. 2^(floor(lv/25)+1) × 3 si es de un tipo;
  // con dos, ×2 para el primero y ×1 para el segundo. Tope de 9.999 por tipo.
  function caramelosDe(idx, ganados) {
    var nivel = Math.floor(entero("lv" + idx) / 25) + 1;
    var tipos = tiposDeCaja(idx); // los de su forma
    tipos.forEach(function (t, j) {
      var obtenido = Math.pow(2, nivel) * (tipos.length == 1 ? 3 : 2 - j);
      window.localStorage.setItem("caramelo" + t, Math.min(9999, entero("caramelo" + t) + obtenido));
      ganados[pk_types.indexOf(t)] += obtenido;
    });
  }

  function liberar() {
    if (!nMarcados) return;
    Modal.confirmar("¿Liberar " + formatoNumero(nMarcados) + " Pokémon?", {
      aceptar: function () {
        var ganados = pk_types.map(function () { return 0; });
        var activos = JSON.parse(window.localStorage.getItem("activeSlots") || "[]");
        Object.keys(marcados).forEach(function (k) {
          var idx = +k;
          caramelosDe(idx, ganados);
          ["pk", "lv", "xp", "cp", "st", "hp", "fm"].forEach(function (c) { window.localStorage.removeItem(c + idx); });
          var pos = activos.indexOf(idx);
          if (pos >= 0) activos.splice(pos, 1);
        });
        window.localStorage.setItem("activeSlots", JSON.stringify(activos));
        window.localStorage.setItem("libre", entero("libre") + nMarcados);
        App.ir("resumen", { caramelos: ganados.map(function (c) { return Math.min(c, 9999); }) });
      }
    });
  }

  function construir() {
    clearInterval(temporizador);
    cargada = false;
    filtro = null;
    marcados = {}; nMarcados = 0;
    filas = {}; coleccion = [];
    lista.innerHTML = "";
    lista.classList.remove("lista-cargada");
    el.querySelector(".pk-vacia").hidden = true;
    var aviso = el.querySelector(".pk-cargando");
    aviso.hidden = false;
    aviso.textContent = "Cargando…";
    var lider = window.localStorage.getItem("lider");
    var slots = JSON.parse(window.localStorage.getItem("activeSlots") || "[]").filter(function (idx) {
      var id = window.localStorage.getItem("pk" + idx);
      return id && pk_dict[id] && (!tipo || tiposDeCaja(idx).indexOf(tipo) >= 0); // por los tipos de su forma
    });
    // Las filas se crean de una en una (setInterval(0), como el original: intencionado), pero en una
    // lista que aún no está en la página: dentro, aunque oculta, cada fila nueva obligaba a
    // recalcular la maquetación de todas las anteriores (1.025 filas: 19 s). ordenar() las pasa a
    // la lista de verdad al terminar.
    var fuera = document.createElement("div");
    var i = 0;
    temporizador = setInterval(function () {
      if (i >= slots.length) {
        clearInterval(temporizador);
        cargada = true;
        aviso.hidden = true;
        // Vacía (p. ej. tras liberar todos los de una caja de tipo): mensaje y solo "B Volver"
        var vacia = el.querySelector(".pk-vacia");
        vacia.textContent = slots.length ? "Sin resultados" : "La caja está vacía";
        vacia.hidden = slots.length > 0;
        lista.classList.add("lista-cargada");
        foco = Foco.crear(lista, {
          selector: ".pk:not([hidden])",
          alElegir: function (k, fila) { hacerCompanero(+fila.dataset.idx); }
        });
        ordenar();
        return;
      }
      coleccion.push(crearFila(slots[i], lider));
      fuera.appendChild(filas[slots[i]]);
      i++;
      if (i % 20 === 0) aviso.textContent = "Cargando… " + Math.floor((100 * i) / slots.length) + "%";
    }, 0);
  }

  function hacerCompanero(idx) {
    if (idx == window.localStorage.getItem("lider")) return; // ya lo es
    var nombre = pk_dict[window.localStorage.getItem("pk" + idx)].nombre;
    Modal.confirmar("Tu compañero será " + nombre, {
      aceptar: function () {
        window.localStorage.setItem("lider", idx);
        App.volver(); // Cajas Pokémon
        App.volver(); // Compañero (como el original: history.go(-2))
      }
    });
  }

  // ---- Búsqueda (como searchBox() del original: número o parte del nombre) ----
  function buscar(texto) {
    if (!texto.trim()) { // búsqueda vacía: se quita el filtro y vuelve a verse el orden
      coleccion.forEach(function (c) { filas[c[0]].hidden = false; });
      filtro = null;
      el.querySelector(".pk-vacia").hidden = true;
      pintarCabecera();
      foco.refrescar(); foco.poner(0); lista.scrollTop = 0;
      return;
    }
    var num = parseInt(texto, 10), t = texto.toLowerCase(), n = 0;
    coleccion.forEach(function (c) {
      var visible = num === c[1] || pk_dict[String(c[1]).padStart(3, "0")].nombre.toLowerCase().indexOf(t) >= 0;
      filas[c[0]].hidden = !visible;
      if (visible) n++;
    });
    filtro = { texto: texto, n: n };
    el.querySelector(".pk-vacia").hidden = n > 0;
    pintarCabecera();
    foco.refrescar(); foco.poner(0); lista.scrollTop = 0;
  }

  function abrirBusqueda() {
    Modal.buscar("Buscar Pokémon en la caja", { aceptar: buscar });
  }

  App.registrar("caja", {
    crear: function (e) {
      el = e;
      el.innerHTML =
        '<header class="cabecera"><h1 class="cabecera-titulo"></h1><div class="cabecera-extra">' +
          '<button type="button" class="cabecera-boton caja-buscar" aria-label="Buscar">' + Iconos.svg("lupa") + "</button></div></header>" +
        '<div class="caja-barra"></div>' +
        '<div class="cuerpo pk-cuerpo caja-cuerpo"><p class="pk-cargando">Cargando…</p>' +
        '<p class="pk-vacia" hidden>Sin resultados</p><div class="pk-lista desplazable" tabindex="-1"></div></div>';
      lista = el.querySelector(".pk-lista");
      // Táctil: tocar el título abre la búsqueda (como la pestaña de la caja en el original)
      el.querySelector(".cabecera-titulo").addEventListener("click", function () { if (cargada && coleccion.length) abrirBusqueda(); });
      el.querySelector(".caja-buscar").addEventListener("click", function () { if (cargada && coleccion.length) abrirBusqueda(); });
      el.querySelector(".caja-barra").addEventListener("click", function (ev) {
        var f = ev.target.closest(".caja-flecha");
        if (f) cambiarOrden(+f.dataset.d);
        else if (ev.target.closest(".caja-liberar")) liberar();
      });
      // Deslizar sobre la franja del orden: orden siguiente (izquierda) o anterior (derecha), como las
      // formas en la Ficha y la Galería (2026-11-26). Con algo marcado no hay orden: no hace nada.
      function deslizarOrden(d) { if (!nMarcados && coleccion.length) cambiarOrden(d); }
      App.deslizable(el.querySelector(".caja-barra"), {
        izquierda: function () { deslizarOrden(1); },
        derecha: function () { deslizarOrden(-1); }
      });
      // Táctil: tocar la franja derecha de la fila (toda la altura, ZONA_MARCA px desde el borde) marca
      // o desmarca, sin hacer compañero: se para antes de llegar a la fila. El círculo solo es lo
      // visible; la zona es mayor para no fallar con el dedo.
      // Igual con el caramelo: la franja de su izquierda abre la evolución (solo si la fila lo tiene;
      // si no, cuenta como el resto de la fila).
      lista.addEventListener("click", function (ev) {
        var fila = ev.target.closest(".caja-fila");
        if (!fila || !cargada) return;
        var desde = fila.getBoundingClientRect().right - ev.clientX;
        if (desde <= ZONA_MARCA) { ev.stopPropagation(); marcar(fila); }
        else if (desde <= ZONA_MARCA + ZONA_EVOL && fila.dataset.evol) { ev.stopPropagation(); evolucionar(fila); }
      }, true);
    },

    entrar: function (p) {
      tipo = p.tipo || null;
      orden = 0;
      foco = null;
      el.querySelector(".cabecera-titulo").textContent = tipo ? "Caja " + tipo : "Todas las Cajas";
      construir(); // borra el filtro y las marcas de la visita anterior
      pintarCabecera();
    },

    salir: function () { clearInterval(temporizador); }
  });
})();
