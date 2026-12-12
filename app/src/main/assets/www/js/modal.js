// Modal propio: sustituye a alert, confirm y prompt (sección 3 de la propuesta).
//
//   Modal.aviso(texto, {alCerrar})                         A o B cierran
//   Modal.confirmar(texto, {aceptar, cancelar,              A acepta, B cancela
//                           textoAceptar, textoCancelar})
//   Modal.buscar(titulo, {valor, aceptar(v), cancelar})     teclado del sistema (Mando.teclado):
//                                                           A o ↵ aceptan; cerrar el teclado (B) o tocar fuera cancela
//
// op.html = true: el texto es HTML (solo textos que construye el propio juego, p. ej. dineroHTML).
// Son asíncronos: el código que antes usaba confirm()/prompt() pasa a callbacks.
// Mientras hay un modal abierto se queda con los botones (App.bloquear): Atrás = cancelar.
// Si se pide otro modal con uno abierto, espera en cola.
var Modal = (function () {
  "use strict";

  var cola = [];
  var abierto = null; // {el, desbloquear, cerrar}

  function crearCapa(clase, html) {
    var capa = document.createElement("div");
    capa.className = "modal-capa";
    capa.innerHTML = '<div class="modal ' + clase + '" role="dialog" aria-modal="true">' + html + "</div>";
    document.getElementById("marco").appendChild(capa);
    // Fuerza el estilo inicial para que la transición de entrada se vea
    void capa.offsetWidth;
    capa.classList.add("visible");
    return capa;
  }

  function escapar(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }

  function abrir(fn) {
    if (abierto) { cola.push(fn); return; }
    fn();
  }

  function cerrar(despues) {
    if (!abierto) return;
    var a = abierto;
    abierto = null;
    a.desbloquear();
    a.el.classList.remove("visible");
    setTimeout(function () { if (a.el.parentNode) a.el.parentNode.removeChild(a.el); }, 150);
    try { if (despues) despues(); } catch (err) { console.error(err); }
    if (!abierto && cola.length) cola.shift()();
  }

  // Botones de pie del modal (también se pueden tocar)
  function pie(botones) {
    return '<div class="modal-pie">' + botones.map(function (b) {
      // Sin la letra del botón de la RG (A/B): en el móvil no significa nada
      return '<button type="button" class="modal-boton ' + (b.clase || "") + '" data-accion="' + b.accion + '">' +
             escapar(b.texto) + "</button>";
    }).join("") + "</div>";
  }

  function enlazarToques(capa, acciones) {
    capa.querySelectorAll("[data-accion]").forEach(function (b) {
      b.addEventListener("click", function () { acciones[b.getAttribute("data-accion")](); });
    });
  }

  // ---- Aviso ----
  function aviso(texto, op) {
    op = op || {};
    abrir(function () {
      var capa = crearCapa("modal-aviso",
        '<p class="modal-texto">' + (op.html ? texto : escapar(texto)) + "</p>" +
        pie([{ tecla: "A", texto: "Aceptar", accion: "cerrar", clase: "principal" }]));
      function hecho() { cerrar(op.alCerrar); }
      abierto = {
        el: capa,
        desbloquear: App.bloquear(function (ev) {
          if (ev.tipo === "pulsar" && !ev.repetido && (ev.nombre === "A" || ev.nombre === "B")) hecho();
        })
      };
      enlazarToques(capa, { cerrar: hecho });
      // Tocar fuera del recuadro también cierra el aviso (en las confirmaciones no: sería fácil fallar)
      capa.addEventListener("click", function (ev) { if (ev.target === capa) hecho(); });
    });
  }

  // ---- Confirmación ----
  function confirmar(texto, op) {
    op = op || {};
    abrir(function () {
      var capa = crearCapa("modal-confirmar",
        '<p class="modal-texto">' + (op.html ? texto : escapar(texto)) + "</p>" +
        pie([
          { tecla: "B", texto: op.textoCancelar || "Cancelar", accion: "cancelar" },
          { tecla: "A", texto: op.textoAceptar || "Aceptar", accion: "aceptar", clase: "principal" }
        ]));
      function si() { cerrar(op.aceptar); }
      function no() { cerrar(op.cancelar); }
      abierto = {
        el: capa,
        desbloquear: App.bloquear(function (ev) {
          if (ev.tipo !== "pulsar" || ev.repetido) return;
          if (ev.nombre === "A") si();
          else if (ev.nombre === "B") no();
        })
      };
      enlazarToques(capa, { aceptar: si, cancelar: no });
    });
  }

  // ---- Búsqueda (antes prompt) ----
  function buscar(titulo, op) {
    op = op || {};
    abrir(function () {
      var capa = crearCapa("modal-buscar",
        '<p class="modal-titulo">' + escapar(titulo) + "</p>" +
        '<input class="modal-campo" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false">');
      var campo = capa.querySelector(".modal-campo");
      campo.value = op.valor || "";
      abierto = {
        el: capa,
        // Con el teclado abierto los botones los recibe el teclado; si llega alguno (PC), se ignora
        desbloquear: App.bloquear(function () {})
      };
      Mando.teclado(campo, {
        aceptar: function (v) { cerrar(function () { if (op.aceptar) op.aceptar(v); }); },
        cancelar: function () { cerrar(op.cancelar); }
      });
    });
  }

  return {
    aviso: aviso,
    confirmar: confirmar,
    buscar: buscar,
    abierto: function () { return !!abierto; }
  };
})();
