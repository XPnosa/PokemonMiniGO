// Pokédex (antes pokedex.html / pokedex.js). PokemonMiniRO: solo táctil.
//   Pestañas: Nacional + 9 regiones. La activa muestra su nombre; las demás, su número (como el
//   original: no caben los 10 nombres). Tocar otra: cambiar de región; la activa: buscar.
//   Deslizar una fila a la izquierda/derecha: forma siguiente/anterior, dando la vuelta, entre todas
//   las formas con sprite (formasDe). Las filas con formas llevan "‹ 1/3 ›" junto al número.
//   Tocar la fila: ficha (solo si ESA forma está capturada). Tocar el sprite: galería (ídem).
//   Lupa de la cabecera: búsqueda. Vistos y capturados, en la franja de debajo de las pestañas.
// Registro por forma (formas.js): cada fila pinta la forma que tiene seleccionada con el estado de esa
// forma (estadoForma: en especies sin regional es el de la especie): color si capturada, gris si vista,
// silueta si no. El nombre sale si la especie es conocida (vista o capturada en cualquier forma), aunque
// la forma se vea en silueta. Los contadores y la búsqueda siguen siendo por especie (dx).
// Al entrar DESDE EL MENÚ: pestaña Nacional, arriba del todo, foco en la primera fila y cada fila en su
// forma inicial (la primera capturada; si no, la primera vista; si no, la normal). Al volver de la ficha
// o la galería se conserva todo, con la forma que se estaba viendo allí (alCambiarForma).
//   Atrás / ←: volver (y se quita la búsqueda, si la hay).
// Búsqueda (como el original, dentro de la región activa): un número muestra ese Pokémon aunque no
// se haya visto; un texto muestra los vistos/capturados cuyo nombre lo contiene (sin distinguir
// mayúsculas). Vacía: solo vistos y capturados (intencionado en el original). Cancelar no cambia
// nada. El filtro se quita al cambiar de región y al salir.
// La lista se construye UNA vez, fila a fila con setInterval(0), como el original (intencionado:
// así la app no se bloquea con las 1.025 filas), y empieza AL ARRANCAR LA APP (precargar), no al
// entrar. Si se entra antes de que termine, se ve "Cargando… X %".
// Al volver a entrar solo se repinta lo que haya cambiado (estado, forma) en cada fila.
(function () {
  "use strict";

  var REGIONES = [
    { nombre: "Nacional", desde: 1,   hasta: 1025 },
    { nombre: "Kanto",    desde: 1,   hasta: 151 },
    { nombre: "Johto",    desde: 152, hasta: 251 },
    { nombre: "Hoenn",    desde: 252, hasta: 386 },
    { nombre: "Sinnoh",   desde: 387, hasta: 493 },
    { nombre: "Teselia",  desde: 494, hasta: 649 },
    { nombre: "Kalos",    desde: 650, hasta: 721 },
    { nombre: "Alola",    desde: 722, hasta: 809 },
    { nombre: "Galar",    desde: 810, hasta: 905 },
    { nombre: "Paldea",   desde: 906, hasta: 1025 }
  ];

  var el, lista, foco;
  var filas = {};       // id ("025") -> fila
  var estados = {};     // id -> "estado|forma|especie" (último pintado)
  var formas = {};      // id -> forma seleccionada (1 = la normal)
  var region = 0;
  var cargada = false;
  var filtro = null;    // {texto, n} mientras hay una búsqueda activa

  function idDe(n) { return n < 10 ? "00" + n : n < 100 ? "0" + n : String(n); }
  function estadoDe(id) { return window.localStorage.getItem("dx" + id); }

  // Forma con la que empieza una fila: la primera capturada; si no, la primera vista; si no, la normal
  function formaInicial(id) {
    var fs = formasDe(id), vista = 0;
    for (var i = 0; i < fs.length; i++) {
      var e = estadoForma(id, fs[i]);
      if (e === "capturado") return fs[i];
      if (e === "visto" && !vista) vista = fs[i];
    }
    return vista || 1;
  }

  // ---- Filas ----
  function crearFila(n) {
    var id = idDe(n);
    var fila = document.createElement("div");
    fila.className = "pk";
    fila.dataset.id = id;
    fila.dataset.n = n;
    fila.innerHTML =
      '<img class="pk-img" loading="lazy" decoding="async" alt="">' +
      // Número y nombre en dos líneas (en vertical no caben en una junto a los tipos)
      '<div class="pk-texto"><span class="pk-num">#' + String(n).padStart(4, "0") +
        '<span class="pk-formas"></span></span><span class="pk-nombre"></span></div>' +
      '<span class="pk-tipos"></span>';
    filas[id] = fila;
    formas[id] = formaInicial(id);
    // Tocar el sprite de un capturado: galería (como el original); el resto de la fila: ficha
    fila.querySelector(".pk-img").addEventListener("click", function (ev) {
      if (!fila.classList.contains("capturado")) return;
      ev.stopPropagation();
      abrir("galeria", id);
    });
    pintarFila(id);
    return fila;
  }

  function pintarFila(id) {
    var f = formas[id], est = estadoForma(id, f), especie = estadoDe(id);
    var clave = est + "|" + f + "|" + especie;
    if (estados[id] === clave) return;
    estados[id] = clave;
    var fila = filas[id];
    fila.classList.toggle("capturado", est === "capturado");
    fila.classList.toggle("visto", est === "visto");
    fila.classList.toggle("desconocido", est == null);
    var img = fila.querySelector(".pk-img"), src = spriteDe(id, f);
    if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    var nombre = fila.querySelector(".pk-nombre");
    nombre.textContent = especie ? pk_dict[id].nombre : "???";
    nombre.classList.toggle("anonimo", !especie);
    fila.querySelector(".pk-tipos").innerHTML = est === "capturado"
      ? tiposDe(id, f).map(function (t) { return '<img src="' + iconoTipo(t) + '" alt="' + t + '">'; }).join("")
      : "";
    var fs = formasDe(id);
    fila.querySelector(".pk-formas").textContent = fs.length > 1 ? "‹ " + (fs.indexOf(f) + 1) + "/" + fs.length + " ›" : "";
  }

  // Deslizar la fila: forma siguiente (izquierda) o anterior (derecha), dando la vuelta
  function cambiarForma(fila, d) {
    if (!cargada || !fila) return;
    var id = fila.dataset.id, fs = formasDe(id);
    if (fs.length < 2) return;
    formas[id] = fs[(fs.indexOf(formas[id]) + d + fs.length) % fs.length];
    pintarFila(id);
  }

  // Ficha o galería de la forma seleccionada (solo si esa forma está capturada). Si allí se cambia de
  // forma, la fila se queda en la última que se vio.
  function abrir(pantalla, id) {
    if (estadoForma(id, formas[id]) !== "capturado") return;
    App.ir(pantalla, { id: id, forma: formas[id], alCambiarForma: function (f) { formas[id] = f; pintarFila(id); } });
  }

  // ---- Regiones ----
  function pintarPestanas() {
    el.querySelector(".pestanas").innerHTML = REGIONES.map(function (r, i) {
      var txt = i === region ? r.nombre : (i === 0 ? "#" : String(i));
      return '<span class="pestana' + (i === region ? " activa" : "") + '" data-i="' + i + '">' + txt + "</span>";
    }).join("");
  }

  function pintarCuentas() {
    if (filtro) {
      el.querySelector(".pk-cuentas").innerHTML =
        '<span class="pk-filtro">«' + filtro.texto.replace(/[<>&]/g, "") + "» · <b>" + formatoNumero(filtro.n) + "</b></span>";
      return;
    }
    var r = REGIONES[region], vistos = 0, capturados = 0;
    for (var n = r.desde; n <= r.hasta; n++) {
      var est = estadoDe(idDe(n));
      if (est != null) vistos++;
      if (est === "capturado") capturados++;
    }
    el.querySelector(".pk-cuentas").innerHTML =
      "<span>Vistos <b>" + formatoNumero(vistos) + "</b></span><span>Capturados <b>" + formatoNumero(capturados) + "</b></span>";
  }

  function mostrarRegion(i) {
    region = i;
    filtro = null;
    el.querySelector(".pk-vacia").hidden = true;
    var r = REGIONES[i];
    for (var id in filas) {
      var n = +filas[id].dataset.n;
      filas[id].hidden = n < r.desde || n > r.hasta;
    }
    pintarPestanas();
    pintarCuentas();
    if (cargada) { foco.refrescar(); foco.poner(0); lista.scrollTop = 0; }
  }

  // ---- Búsqueda ----
  function buscar(texto) {
    if (!texto.trim()) { mostrarRegion(region); return; } // búsqueda vacía: se quita el filtro
    var r = REGIONES[region], num = parseInt(texto, 10), t = texto.toLowerCase(), n = 0;
    for (var id in filas) {
      var k = +filas[id].dataset.n;
      var visible = k >= r.desde && k <= r.hasta &&
        (num === k || (estadoDe(id) != null && pk_dict[id].nombre.toLowerCase().indexOf(t) >= 0));
      filas[id].hidden = !visible;
      if (visible) n++;
    }
    filtro = { texto: texto, n: n };
    el.querySelector(".pk-vacia").hidden = n > 0;
    pintarCuentas();
    foco.refrescar();
    foco.poner(0);
    lista.scrollTop = 0;
  }

  function quitarFiltro() { if (filtro) mostrarRegion(region); }

  function abrirBusqueda() {
    Modal.buscar("Buscar en la Pokédex " + REGIONES[region].nombre, { aceptar: buscar });
  }

  // ---- Construcción (una vez, fila a fila) ----
  function construir() {
    var n = 1;
    var aviso = el.querySelector(".pk-cargando");
    var t = setInterval(function () {
      if (n > last_pokemon) {
        clearInterval(t);
        cargada = true;
        aviso.hidden = true;
        // Lo registrado mientras se construía (o si se entró antes de acabar): estado y forma inicial al día
        for (var id in filas) { formas[id] = formaInicial(id); pintarFila(id); }
        lista.classList.add("lista-cargada");
        // A o tocar una fila: ficha, solo si está capturado (como el original)
        foco = Foco.crear(lista, {
          selector: ".pk:not([hidden])",
          alElegir: function (i, fila) { abrir("ficha", fila.dataset.id); }
        });
        mostrarRegion(region);
        return;
      }
      lista.appendChild(crearFila(n));
      if (n % 25 === 0) aviso.textContent = "Cargando… " + Math.floor((100 * n) / last_pokemon) + "%";
      n++;
    }, 0);
  }

  App.registrar("pokedex", {
    precargar: true,
    crear: function (e) {
      el = e;
      el.innerHTML =
        '<header class="cabecera"><h1 class="cabecera-titulo">Pokédex</h1><div class="cabecera-extra">' +
          '<button type="button" class="cabecera-boton pk-buscar" aria-label="Buscar">' + Iconos.svg("lupa") + "</button></div></header>" +
        '<div class="pk-cuentas"></div><nav class="pestanas"></nav>' +
        '<div class="cuerpo pk-cuerpo"><p class="pk-cargando">Cargando…</p>' +
        '<p class="pk-vacia" hidden>Sin resultados</p><div class="pk-lista desplazable" tabindex="-1"></div></div>';
      lista = el.querySelector(".pk-lista");
      // Táctil (como el original): tocar la pestaña activa abre la búsqueda; otra, cambia de región
      el.querySelector(".pestanas").addEventListener("click", function (ev) {
        var p = ev.target.closest(".pestana");
        if (!p || !cargada) return;
        if (+p.dataset.i === region) abrirBusqueda();
        else mostrarRegion(+p.dataset.i);
      });
      el.querySelector(".pk-buscar").addEventListener("click", function () { if (cargada) abrirBusqueda(); });
      App.deslizable(lista, {
        izquierda: function (t) { cambiarForma(t.closest(".pk"), 1); },
        derecha: function (t) { cambiarForma(t.closest(".pk"), -1); }
      });
      pintarPestanas();
      pintarCuentas();
      construir();
    },

    entrar: function (p, vuelta) {
      if (!vuelta) region = 0; // desde el menú: Nacional (si aún se está construyendo, la usa al acabar)
      if (!cargada) return;
      for (var id in filas) {
        if (!vuelta) formas[id] = formaInicial(id);
        pintarFila(id); // lo capturado o visto desde la última visita
      }
      if (vuelta) pintarCuentas();
      else mostrarRegion(0); // arriba del todo, foco en la primera fila y sin filtro
    },

    boton: function (ev) {
      if (ev.tipo === "pulsar" && !ev.repetido && ev.nombre === "B") quitarFiltro();
      return false; // y vuelve (por defecto)
    }
  });
})();
