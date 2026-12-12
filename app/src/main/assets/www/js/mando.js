// Capa de entrada de PokemonMiniRG.
//
// En la RG-406V, MainActivity llama a Mando.boton(nombre, pulsado, origen) con:
//   A B X Y L1 R1 L2 R2 select start atras arriba abajo izquierda derecha
// En el PC (sin window.AndroidMando) se simula con el teclado y con la Gamepad API.
//
// Los oyentes (Mando.escuchar) reciben {nombre, tipo: "pulsar"|"soltar", repetido, origen}.
// La cruceta se autorrepite aquí (400 ms, luego 80 ms, y 40 ms pasados 1,5 s); cada pantalla
// decide si atiende las repeticiones (ev.repetido) o no.
(function () {
  "use strict";

  var DIRECCIONES = { arriba: 1, abajo: 1, izquierda: 1, derecha: 1 };
  var REPETIR_INICIO = 400, REPETIR_PASO = 80, REPETIR_RAPIDO = 40, REPETIR_ACELERA = 1500;

  var oyentes = [];
  var oyentesCiclo = [];
  var pulsados = {};   // nombre -> {desde, temporizador}

  function emitir(ev) {
    for (var i = 0; i < oyentes.length; i++) {
      try { oyentes[i](ev); } catch (err) { console.error(err); }
    }
  }

  function repetir(nombre, origen) {
    var p = pulsados[nombre];
    if (!p) return;
    emitir({ nombre: nombre, tipo: "pulsar", repetido: true, origen: origen });
    var paso = (performance.now() - p.desde >= REPETIR_ACELERA) ? REPETIR_RAPIDO : REPETIR_PASO;
    p.temporizador = setTimeout(function () { repetir(nombre, origen); }, paso);
  }

  function boton(nombre, pulsado, origen) {
    origen = origen || "";
    // Con el teclado del sistema abierto, A acepta (como la lupa / Enter)
    if (sesion && nombre === "A") {
      if (pulsado) sesion.terminar(true);
      return;
    }
    if (pulsado) {
      if (pulsados[nombre]) return; // ya pulsado (repetición del sistema)
      var p = { desde: performance.now(), temporizador: null };
      pulsados[nombre] = p;
      emitir({ nombre: nombre, tipo: "pulsar", repetido: false, origen: origen });
      if (DIRECCIONES[nombre]) {
        p.temporizador = setTimeout(function () { repetir(nombre, origen); }, REPETIR_INICIO);
      }
    } else {
      var q = pulsados[nombre];
      if (!q) return;
      clearTimeout(q.temporizador);
      delete pulsados[nombre];
      emitir({ nombre: nombre, tipo: "soltar", repetido: false, origen: origen });
    }
  }

  // Al pasar a segundo plano se sueltan todos (si no, un botón se quedaría "pulsado").
  function soltarTodos(origen) {
    for (var n in pulsados) boton(n, false, origen || "ciclo");
  }

  function ciclo(estado) {
    if (estado === "pausa") soltarTodos();
    for (var i = 0; i < oyentesCiclo.length; i++) {
      try { oyentesCiclo[i](estado); } catch (err) { console.error(err); }
    }
  }

  // ---- Teclado del sistema ----
  // Mando.teclado(input, {aceptar(valor), cancelar()}): da el foco al campo y abre el teclado.
  //   ↵ o A aceptan. Cerrar el teclado (B/Atrás en la RG, Esc en el PC) o tocar fuera cancela.
  // En la RG, con el teclado abierto, B y HOME los recibe el teclado y se cierra sin avisar a la
  // página. MainActivity avisa de cada cambio de visibilidad del teclado (Mando.imeVisible): si
  // durante la sesión el teclado se ha mostrado y luego se oculta, se cancela.
  // (Antes se deducía por el tamaño de la ventana, pero pasa por valores intermedios durante la
  // animación y a veces cancelaba la búsqueda nada más abrirla.)
  var sesion = null; // {input, fns, terminar, visto}

  function imeVisible(visible) {
    if (!sesion) return;
    if (visible) sesion.visto = true;
    else if (sesion.visto) sesion.terminar(false);
  }

  function teclado(input, fns) {
    if (sesion) sesion.terminar(false);
    fns = fns || {};
    var s = { input: input };
    function alPulsar(e) {
      if (e.key !== "Enter" && e.key !== "Escape") return;
      // stopPropagation: al quitar el foco, el oyente de window ya no vería "escribiendo" y
      // tomaría la tecla como START o Atrás.
      e.preventDefault();
      e.stopPropagation();
      s.terminar(e.key === "Enter");
    }
    // Pérdida de foco = "tocar fuera" → cancelar. Pero justo al abrir, Android devuelve el foco al
    // WebView (mostrarTeclado) y a veces el navegador se lo quita al campo y lo deja en el body:
    // en el primer medio segundo, si nadie más ha cogido el foco, se le devuelve al campo.
    var abierto = Date.now();
    function alPerderFoco() {
      setTimeout(function () {
        if (sesion !== s || document.activeElement === input) return;
        var otro = document.activeElement && document.activeElement !== document.body;
        if (!otro && Date.now() - abierto < 600) { input.focus(); return; }
        s.terminar(false);
      }, 0);
    }
    // Mientras dura la búsqueda, si el navegador lleva el foco a un elemento que no es de texto
    // (p. ej. la lista desplazable de la Pokédex), se devuelve al campo en el acto. Sin volver a
    // pedir el teclado (eso provocaba un bucle con parpadeo).
    function alEnfocarOtro(e) {
      var t = e.target;
      if (sesion === s && t !== input && t.tagName !== "INPUT" && t.tagName !== "TEXTAREA") input.focus();
    }
    document.addEventListener("focusin", alEnfocarOtro, true);
    s.terminar = function (aceptado) {
      if (sesion !== s) return;
      sesion = null;
      input.removeEventListener("keydown", alPulsar);
      input.removeEventListener("blur", alPerderFoco);
      document.removeEventListener("focusin", alEnfocarOtro, true);
      if (document.activeElement === input) input.blur();
      ocultarTeclado();
      try {
        if (aceptado) { if (fns.aceptar) fns.aceptar(input.value); }
        else if (fns.cancelar) fns.cancelar();
      } catch (err) { console.error(err); }
    };
    sesion = s;
    input.addEventListener("keydown", alPulsar);
    input.addEventListener("blur", alPerderFoco);
    // Al abrirse el teclado, las sueltas de los botones van a su ventana y no llegan aquí:
    // se sueltan todos antes para que ninguno se quede "pulsado".
    soltarTodos("teclado");
    input.focus();
    if (window.AndroidMando) window.AndroidMando.mostrarTeclado();
  }

  function ocultarTeclado() { if (window.AndroidMando) window.AndroidMando.ocultarTeclado(); }

  window.Mando = {
    boton: boton,
    ciclo: ciclo,
    escuchar: function (fn) { oyentes.push(fn); },
    escucharCiclo: function (fn) { oyentesCiclo.push(fn); },
    pulsado: function (nombre) { return !!pulsados[nombre]; },
    nativo: !!window.AndroidMando,
    salir: function () { if (window.AndroidMando) window.AndroidMando.salir(); },
    teclado: teclado,
    imeVisible: imeVisible,
    escribiendo: function () { return !!sesion; }
  };

  if (window.AndroidMando) return;

  // ---- PC: teclado ----
  // Posiciones como en la RG: X arriba, Y izquierda, A derecha, B abajo.
  var TECLAS = {
    ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izquierda", ArrowRight: "derecha",
    KeyZ: "B", KeyX: "A", KeyS: "X", KeyA: "Y",
    KeyQ: "L1", KeyW: "R1", Digit1: "L2", Digit2: "R2",
    Backspace: "select", Enter: "start", Escape: "atras"
  };
  // Con un campo de texto activo no se intercepta nada: Enter y Esc los atiende Mando.teclado.
  function escribiendo() {
    var a = document.activeElement;
    return !!(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA"));
  }

  function tecla(e, pulsado) {
    var n = TECLAS[e.code];
    if (!n) return;
    if (escribiendo()) return;
    e.preventDefault();
    if (pulsado && e.repeat) return;
    boton(n, pulsado, "tecla:" + e.code);
  }
  window.addEventListener("keydown", function (e) { tecla(e, true); });
  window.addEventListener("keyup", function (e) { tecla(e, false); });
  window.addEventListener("blur", function () { soltarTodos("ventana"); });

  // ---- PC: Gamepad API (mapeo estándar, por posición como en la RG) ----
  var BOTONES_GP = { 0: "B", 1: "A", 2: "Y", 3: "X", 4: "L1", 5: "R1", 6: "L2", 7: "R2",
                     8: "select", 9: "start", 12: "arriba", 13: "abajo", 14: "izquierda", 15: "derecha" };
  var antes = {};
  function sondear() {
    var gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var g = 0; g < gps.length; g++) {
      var gp = gps[g];
      if (!gp) continue;
      for (var i in BOTONES_GP) {
        var b = gp.buttons[i];
        var v = !!(b && b.pressed);
        var id = gp.index + ":" + i;
        if (v !== !!antes[id]) { antes[id] = v; boton(BOTONES_GP[i], v, "gamepad:" + i); }
      }
    }
    requestAnimationFrame(sondear);
  }
  requestAnimationFrame(sondear);
})();
