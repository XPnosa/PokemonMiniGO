// Armazón de PokemonMiniRO (copiado de PokemonMiniRG): app de una sola página con un gestor de pantallas.
//
// Cada pantalla se registra con App.registrar(id, def):
//   def.titulo        texto opcional (cabecera, si la pantalla la usa)
//   def.crear(el)     se llama una vez, la primera vez que se entra; el = <section> de la pantalla
//   def.entrar(p, vuelta)  al mostrarse (p = parámetros de App.ir; vuelta = true si se vuelve a ella con
//                     B/App.volver desde la pantalla que tenía encima, p. ej. la ficha al cerrar la galería)
//   def.salir()       al ocultarse
//   def.boton(ev)     botón pulsado/soltado; devuelve true si lo ha atendido
//   def.precargar     true = se crea (oculta) al arrancar, sin esperar a que se entre (p. ej. la
//                     Pokédex, para ir construyendo su lista en segundo plano)
//   def.atras         "B" = Atrás hace lo mismo que B en esta pantalla (p. ej. la Ruta),
//                     o función(ev) que devuelve true si lo ha atendido
//
//   def.volver        false = sin flecha ← en la cabecera (menú, Elegir inicial, Ruta)
//
// Reglas (PokemonMiniRO, móvil):
//   - B (Atrás del sistema o flecha ←): si la pantalla no lo atiende, se vuelve a la anterior
//     (App.volver). En la pantalla raíz (sin anterior), B sin atender no hace nada.
var App = (function () {
  "use strict";

  var defs = {};
  var creadas = {};
  var pila = [];          // [{id, params}]
  var contenedor;
  var bloqueos = [];      // capas que se quedan con los botones antes que la pantalla (modal)

  function registrar(id, def) { defs[id] = def; }

  function actual() { return pila.length ? pila[pila.length - 1] : null; }

  function elemento(id) {
    if (!creadas[id]) {
      var sec = document.createElement("section");
      sec.className = "pantalla";
      sec.id = "p-" + id;
      sec.hidden = true;
      contenedor.appendChild(sec);
      creadas[id] = sec;
      if (defs[id].crear) defs[id].crear(sec);
      ponerVolver(id, sec);
    }
    return creadas[id];
  }

  // Flecha ← en la cabecera (en el sitio de la lente): lo mismo que el Atrás del sistema.
  // No la llevan las pantallas con def.volver === false (menú, Elegir inicial y la Ruta, donde
  // Atrás es huir y solo se hace con el botón del sistema).
  function ponerVolver(id, sec) {
    var cab = sec.querySelector(".cabecera");
    if (!cab || defs[id].volver === false) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "cabecera-volver";
    b.setAttribute("aria-label", "Volver");
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 12H6M11 6l-6 6 6 6"/></svg>';
    b.addEventListener("click", function () {
      Mando.boton("B", true, "toque");
      Mando.boton("B", false, "toque");
    });
    cab.insertBefore(b, cab.firstChild);
  }

  function ocultar(entrada) {
    if (!entrada) return;
    var d = defs[entrada.id];
    if (d.salir) d.salir();
    elemento(entrada.id).hidden = true;
  }

  function mostrar(entrada, vuelta) {
    var d = defs[entrada.id];
    if (!d) throw new Error("Pantalla desconocida: " + entrada.id);
    var el = elemento(entrada.id);
    el.hidden = false;
    if (d.entrar) d.entrar(entrada.params || {}, !!vuelta);
  }

  // Abre una pantalla encima de la actual (B vuelve a la actual).
  function ir(id, params) {
    ocultar(actual());
    pila.push({ id: id, params: params });
    mostrar(actual());
  }

  // Sustituye la actual (B vuelve a la anterior a la actual).
  function reemplazar(id, params) {
    ocultar(actual());
    pila.pop();
    pila.push({ id: id, params: params });
    mostrar(actual());
  }

  // Vacía la pila y abre la pantalla como raíz.
  function inicio(id, params) {
    ocultar(actual());
    pila = [{ id: id, params: params }];
    mostrar(actual());
  }

  function volver() {
    if (pila.length < 2) return false;
    ocultar(actual());
    pila.pop();
    mostrar(actual(), true);
    return true;
  }

  // ---- Entrada ----
  function comoB(ev) {
    return { nombre: "B", tipo: ev.tipo, repetido: ev.repetido, origen: ev.origen, atras: true };
  }

  function alBoton(ev) {
    // PokemonMiniRO: el Atrás del sistema (botón o gesto) hace SIEMPRE lo mismo que la B de la RG
    // (pantalla anterior; en la Ruta, huir; con un modal, cancelar). No hay "HOME = menú principal".
    if (ev.nombre === "atras") ev = comoB(ev);

    // Con un modal abierto, B = cancelar
    if (bloqueos.length) { bloqueos[bloqueos.length - 1](ev); return; }

    var e = actual();
    if (!e) return;
    var d = defs[e.id];

    var atendido = d.boton ? d.boton(ev) : false;
    if (!atendido && ev.nombre === "B" && ev.tipo === "pulsar" && !ev.repetido) volver();
  }

  // Una capa (p. ej. el modal) recibe los botones mientras está abierta. Devuelve la función para quitarla.
  function bloquear(fn) {
    bloqueos.push(fn);
    return function () {
      var i = bloqueos.indexOf(fn);
      if (i >= 0) bloqueos.splice(i, 1);
    };
  }

  // ---- Deslizar en horizontal (PokemonMiniRO) ----
  // deslizable(elemento, {izquierda: fn(objetivo), derecha: fn(objetivo)}): un deslizamiento de al menos
  // 40 px, claramente más horizontal que vertical, llama a izquierda (el dedo va hacia la izquierda =
  // "siguiente") o derecha ("anterior"). El clic que el navegador pudiera lanzar al soltar se anula, así
  // que un deslizamiento nunca cuenta también como toque. Lo vertical sigue desplazando la lista.
  // Solo se anula el clic de ESE gesto: en cuanto el dedo vuelve a tocar, se quita (antes era una ventana
  // de 400 ms y se comía el siguiente toque si era rápido).
  var anularClic = false;
  document.addEventListener("touchstart", function () { anularClic = false; }, { capture: true, passive: true });
  document.addEventListener("click", function (ev) {
    if (anularClic) { anularClic = false; ev.stopPropagation(); ev.preventDefault(); }
  }, true);

  // ---- Toques fuera de una lista que se mueve por inercia (PokemonMiniRO, 2026-11-26) ----
  // Mientras una lista se desliza con inercia, el navegador usa el primer toque EN CUALQUIER SITIO para
  // frenarla y no lanza el clic. Dentro de esa lista se deja así (tocar = frenar, como en Android); fuera
  // (pestañas, cabecera, lupa, ←...), si un toque corto y quieto se queda sin clic, se lanza aquí.
  var ultimoScroll = { el: null, t: 0 }, toque = null, pendiente = null;
  document.addEventListener("scroll", function (ev) {
    ultimoScroll = { el: ev.target, t: performance.now() };
  }, { capture: true, passive: true });
  document.addEventListener("touchstart", function (ev) {
    if (ev.touches.length !== 1) { toque = null; return; }
    var t = ev.touches[0], ahora = performance.now();
    var moviendo = ahora - ultimoScroll.t < 120 ? ultimoScroll.el : null; // la lista que va por inercia
    toque = { x: t.clientX, y: t.clientY, t: ahora, objetivo: ev.target, moviendo: moviendo };
  }, { capture: true, passive: true });
  document.addEventListener("touchend", function (ev) {
    var tq = toque;
    toque = null;
    if (!tq || !tq.moviendo) return;
    var t = ev.changedTouches[0];
    if (Math.abs(t.clientX - tq.x) > 10 || Math.abs(t.clientY - tq.y) > 10 || performance.now() - tq.t > 600) return;
    var dentro = tq.moviendo.nodeType === 1 && tq.moviendo.contains(tq.objetivo);
    if (dentro) return; // dentro de la lista que se movía: solo frenarla
    pendiente = tq.objetivo;
    setTimeout(function () {
      if (pendiente && pendiente.isConnected) { var p = pendiente; pendiente = null; p.click(); }
    }, 80);
  }, { capture: true, passive: true });
  document.addEventListener("click", function () { pendiente = null; }, true); // llegó el clic de verdad

  function deslizable(elem, op) {
    var x0 = 0, y0 = 0, activo = false, sentido = null; // sentido: null (aún no), "h" o "v"
    elem.style.touchAction = "pan-y"; // lo horizontal no lo coge el navegador
    elem.addEventListener("touchstart", function (ev) {
      activo = ev.touches.length === 1;
      sentido = null;
      if (activo) { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }
    }, { passive: true });
    // Si el gesto empieza en horizontal, la app se queda con él entero (preventDefault): si no, el
    // navegador lo trataba como un desplazamiento con inercia y el toque siguiente solo "la frenaba"
    // y no abría nada (visto con un registro en el móvil, 2026-11-26). En vertical, la lista se desplaza.
    elem.addEventListener("touchmove", function (ev) {
      if (!activo) return;
      var t = ev.touches[0], dx = Math.abs(t.clientX - x0), dy = Math.abs(t.clientY - y0);
      if (!sentido && (dx > 8 || dy > 8)) sentido = dx > dy ? "h" : "v";
      if (sentido === "h" && ev.cancelable) ev.preventDefault();
    }, { passive: false });
    elem.addEventListener("touchend", function (ev) {
      if (!activo) return;
      activo = false;
      if (sentido === "v") return; // desplazamiento vertical: no es un deslizamiento
      var t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      anularClic = true;
      var fn = dx < 0 ? op.izquierda : op.derecha;
      if (fn) fn(ev.target);
    }, { passive: true });
  }

  // ---- Salir de la app ----
  function salir() { Mando.salir(); }

  // ---- Arranque ----

  // Solo pruebas: ?prueba=nueva|avanzada crea una partida de prueba (js/dev/partida.js).
  // En la RG, MainActivity solo pasa el parámetro en la versión de depuración.
  function partidaDePrueba() {
    var params = new URLSearchParams(window.location.search);
    var tipo = params.get("prueba");
    if (!tipo) return Promise.resolve();
    return new Promise(function (ok, mal) {
      var s = document.createElement("script");
      s.src = "js/dev/partida.js";
      s.onload = function () {
        try { Prueba.crear(tipo, params.get("ajustes")); } catch (err) { mal(err); return; }
        window.history.replaceState(null, "", window.location.pathname);
        ok();
      };
      s.onerror = function () { mal(new Error("no se pudo cargar js/dev/partida.js")); };
      document.head.appendChild(s);
    });
  }

  function arrancar() {
    contenedor = document.getElementById("pantallas");
    Mando.escuchar(alBoton);
    Nucleo.cargar().then(partidaDePrueba).then(function () {
      Nucleo.iniciarReloj();
      var partida = window.localStorage.getItem("partidaIniciada") != null;
      inicio(partida ? "menu" : "inicial");
      document.body.classList.add("app-lista"); // no "lista": esa clase es el estilo de las listas (columna, relleno) y descolocaba el body
      // Pantallas que se crean ya, ocultas, para que estén listas cuando se entre
      Object.keys(defs).forEach(function (id) { if (defs[id].precargar) elemento(id); });
    }).catch(function (err) {
      contenedor.textContent = "Error al cargar los datos: " + err;
    });
  }

  return {
    registrar: registrar,
    ir: ir,
    reemplazar: reemplazar,
    inicio: inicio,
    volver: volver,
    actual: function () { var e = actual(); return e && e.id; },
    bloquear: bloquear,
    salir: salir,
    deslizable: deslizable,
    arrancar: arrancar
  };
})();

// Compatibilidad con la lógica original: bye() = volver al menú principal.
function bye() { App.inicio("menu"); }
