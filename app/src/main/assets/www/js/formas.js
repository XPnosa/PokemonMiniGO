// Formas alternativas con sprite propio (pkmn/{id}_f{n}.webp, n = 2..8; WebP sin pérdida), sacadas de la lista
// alt_forms de pokedex.js de PokemonMiniGO (rama custom), extraída con un script (2026-11-15). Más Avalugg de
// Hisui (713:2, 2026-11-25, de pokemon.com), que no está en PokemonMiniGO.
// formasDe(id) -> [1, 2, 3...]: 1 = forma base ({id}.png).
var FORMAS_ALTERNATIVAS = {"019":[2],"020":[2],"026":[2],"027":[2],"028":[2],"037":[2],"038":[2],"050":[2],"051":[2],"052":[2,3],"053":[2],"058":[2],"059":[2],"074":[2],"075":[2],"076":[2],"077":[2],"078":[2],"079":[2],"080":[2],"083":[2],"088":[2],"089":[2],"100":[2],"101":[2],"103":[2],"105":[2],"110":[2],"122":[2],"128":[2,3,4],"144":[2],"145":[2],"146":[2],"157":[2],"194":[2],"199":[2],"211":[2],"215":[2],"222":[2],"263":[2],"264":[2],"382":[2],"383":[2],"386":[2,3,4],"412":[2,3],"413":[2,3],"421":[2],"422":[2],"423":[2],"479":[2,3,4,5,6],"483":[2],"484":[2],"487":[2],"492":[2],"503":[2],"521":[2],"549":[2],"550":[2,3],"554":[2],"555":[2],"562":[2],"570":[2],"571":[2],"585":[2,3,4],"586":[2,3,4],"592":[2],"593":[2],"618":[2],"628":[2],"641":[2],"642":[2],"645":[2],"646":[2,3],"647":[2],"648":[2],"666":[2,3,4,5,6,7,8],"668":[2],"676":[2,3,4],"678":[2],"681":[2],"705":[2],"706":[2],"713":[2],"718":[2,3],"720":[2],"724":[2],"741":[2,3,4],"745":[2,3],"746":[2],"774":[2],"800":[2,3],"801":[2],"849":[2],"876":[2],"877":[2],"888":[2],"889":[2],"892":[2],"901":[2],"902":[2],"905":[2],"916":[2],"964":[2],"978":[2,3],"999":[2],"1017":[2,3,4],"1024":[2]};

function formasDe(id) { return [1].concat(FORMAS_ALTERNATIVAS[id] || []); }

// Formas de combate (decidido el 2026-11-21): no se obtienen nunca, ni en la Ruta ni
// evolucionando; solo se ven en la galería. Kyogre/Groudon primigenios, Cherrim soleado, Meloetta
// danza, Aegislash filo, Zygarde completo, Wishiwash banco, Minior núcleo, Morpeko hambriento,
// Zacian/Zamazenta coronados, Palafin heroica y Terapagos astral.
var FORMAS_COMBATE = {"382":[2],"383":[2],"421":[2],"648":[2],"681":[2],"718":[3],"746":[2],"774":[2],
                      "877":[2],"888":[2],"889":[2],"964":[2],"1024":[2]};

// Excepciones que no son de combate pero tampoco salen en la Ruta : Zygarde 10 %
// (2026-11-22) y Gimmighoul andante (2026-11-25: solo sale el cofre). Siguen viéndose en la galería y sus
// textos en la ficha.
var FORMAS_SIN_RUTA = {"718":[2], "999":[2]};

// Formas con las que puede aparecer en la Ruta (todas menos las de combate y las excepciones)
function formasObtenibles(id) {
  var fuera = (FORMAS_COMBATE[id] || []).concat(FORMAS_SIN_RUTA[id] || []);
  return formasDe(id).filter(function (f) { return fuera.indexOf(f) < 0; });
}

// ---- Registro por forma (decidido el 2026-11-25) ----
// Dos registros: dx{id} (la especie, "visto"/"capturado") es el de siempre y el único que cuenta para el
// 100 % de la Pokédex; ver o capturar cualquier forma lo marca. Además, SOLO en las especies con forma
// regional (Alola, Galar, Hisui, Paldea), cada forma (la normal incluida) se registra por separado en
// df{id}:{forma}. En las demás (Aegislash, Rotom, Basculin...), todas las formas comparten el estado de la
// especie: registrarla registra todas.
var FORMAS_REGIONALES = {
  // Alola (18)
  "019":[2],"020":[2],"026":[2],"027":[2],"028":[2],"037":[2],"038":[2],"050":[2],"051":[2],"052":[2,3],
  "053":[2],"074":[2],"075":[2],"076":[2],"088":[2],"089":[2],"103":[2],"105":[2],
  // Galar (19; Meowth f3 está arriba)
  "077":[2],"078":[2],"079":[2],"080":[2],"083":[2],"110":[2],"122":[2],"144":[2],"145":[2],"146":[2],
  "199":[2],"222":[2],"263":[2],"264":[2],"554":[2],"555":[2],"562":[2],"618":[2],
  // Hisui (16)
  "058":[2],"059":[2],"100":[2],"101":[2],"157":[2],"211":[2],"215":[2],"503":[2],"549":[2],"570":[2],
  "571":[2],"628":[2],"705":[2],"706":[2],"713":[2],"724":[2],
  // Paldea (4: Tauros combatiente, ardiente y acuático, y Wooper)
  "128":[2,3,4],"194":[2]
};

function tieneRegional(id) { return !!FORMAS_REGIONALES[id]; }

// Estado de una forma en la Pokédex: "capturado", "visto" o null (desconocida)
function estadoForma(id, forma) {
  return window.localStorage.getItem(tieneRegional(id) ? "df" + id + ":" + (forma || 1) : "dx" + id);
}

// Registra una forma como "visto" o "capturado" (nunca baja de capturado a visto): la especie siempre y,
// si tiene regional, también esa forma
function registrarForma(id, forma, estado) {
  var s = window.localStorage;
  [ "dx" + id ].concat(tieneRegional(id) ? ["df" + id + ":" + (forma || 1)] : []).forEach(function (k) {
    if (estado === "capturado" || s.getItem(k) == null) s.setItem(k, estado);
  });
}

// Sprites en www/pkmn/, en el repo (desde 2026-11-25; antes en comun/pkmn/, copiados de PokemonMiniGO por
// sincronizar.ps1, que ya no los toca).
function spriteDe(id, forma) { return "pkmn/" + id + (forma > 1 ? "_f" + forma : "") + ".webp"; }

// Formas con grito propio (desde la 1.2.3): gritos/<n>_f<forma>.ogg, de
// PokeAPI/cries "latest" (los ficheros 10001+ son las formas), en Opus 32 kbps mono como los demás. Las 115
// formas con sprite que PokeAPI trata como variedad (aunque algunas suenen igual que la especie). Las demás
// (Burmy, Cherrim, Shellos, Unfezant, Deerling, Frillish, Vivillon, Furfrou, Pyroar hembra...) usan el de la
// especie. Ojo: en Toxtricity el f1 es la forma grave (grito 10184) y el f2 la aguda (= el de la especie).
var GRITOS_FORMA = {"019:2":1,"020:2":1,"026:2":1,"027:2":1,"028:2":1,"037:2":1,"038:2":1,"050:2":1,"051:2":1,"052:2":1,"052:3":1,"053:2":1,"058:2":1,"059:2":1,"074:2":1,"075:2":1,"076:2":1,"077:2":1,"078:2":1,"079:2":1,"080:2":1,"083:2":1,"088:2":1,"089:2":1,"100:2":1,"101:2":1,"103:2":1,"105:2":1,"110:2":1,"122:2":1,"128:2":1,"128:3":1,"128:4":1,"144:2":1,"145:2":1,"146:2":1,"157:2":1,"194:2":1,"199:2":1,"211:2":1,"215:2":1,"222:2":1,"263:2":1,"264:2":1,"382:2":1,"383:2":1,"386:2":1,"386:3":1,"386:4":1,"413:2":1,"413:3":1,"479:2":1,"479:3":1,"479:4":1,"479:5":1,"479:6":1,"483:2":1,"484:2":1,"487:2":1,"492:2":1,"503:2":1,"549:2":1,"550:2":1,"550:3":1,"554:2":1,"555:2":1,"562:2":1,"570:2":1,"571:2":1,"618:2":1,"628:2":1,"641:2":1,"642:2":1,"645:2":1,"646:2":1,"646:3":1,"647:2":1,"648:2":1,"678:2":1,"681:2":1,"705:2":1,"706:2":1,"713:2":1,"718:2":1,"718:3":1,"720:2":1,"724:2":1,"741:2":1,"741:3":1,"741:4":1,"745:2":1,"745:3":1,"746:2":1,"774:2":1,"800:2":1,"800:3":1,"801:2":1,"849:1":1,"849:2":1,"876:2":1,"877:2":1,"888:2":1,"889:2":1,"892:2":1,"901:2":1,"902:2":1,"905:2":1,"916:2":1,"964:2":1,"978:2":1,"978:3":1,"999:2":1,"1017:2":1,"1017:3":1,"1017:4":1,"1024:2":1};

// Tamaño máximo de la caja (desde la 1.2.3, decidido el 2026-11-22): una plaza por cada forma capturable,
// es decir, las 1.025 especies más sus formas alternativas obtenibles en la Ruta (hoy 1.150: desde 2026-11-25, sin Gimmighoul andante y con Avalugg de Hisui). Se calcula
// aquí para que siga cuadrando si cambian las formas o sus excepciones. Antes era 1.025 (last_pokemon).
var CAJA_MAX = (function () {
  var n = 0;
  for (var i = 1; i <= 1025; i++) n += formasObtenibles(String(i).padStart(3, "0")).length;
  return n;
})();

// ---- Evolución por forma (desde la 1.1.1) ----
// "id:forma" del Pokémon que evoluciona -> destinos. Cada destino:
//   "id:n"     esa especie en la forma n
//   "id:S"     sexo oculto (nunca se muestra ni se guarda): CP par = f2 (hembra) / impar = f1 (macho)
//   "id:M3"    forma = CP % 3 + 1 (Lycanroc: diurna, nocturna, crepuscular)
//   "id:M8"    forma = CP % 8 + 1 (Vivillon: sus 8 dibujos)
//   "A|B"      CP par = A / impar = B (Burmy: Wormadam de su capa o Mothim; Wurmple, Kirlia, Snorunt)
//   "A|B|C"    con 3 o más: el de la posición CP % número de destinos (Tyrogue)
// Lista vacía = esa forma no evoluciona (Farfetch'd, Corsola, Qwilfish... normales, Basculin rojo/azul).
// Sin regla: los destinos de evol.json en la forma 1. El CP es el total del momento de evolucionar
// (cpTotal(), el que se ve en la caja: con su % individual y el bono por nivel; decidido el 2026-11-21,
// antes se pensó con el nivel).
var EVOL_FORMAS = {
  "019:1": ["020:1"],
  "019:2": ["020:2"],
  "025:1": ["026:1", "026:2"],
  "027:1": ["028:1"],
  "027:2": ["028:2"],
  "037:1": ["038:1"],
  "037:2": ["038:2"],
  "050:1": ["051:1"],
  "050:2": ["051:2"],
  "052:1": ["053:1"],
  "052:2": ["053:2"],
  "052:3": ["863:1"],
  "058:1": ["059:1"],
  "058:2": ["059:2"],
  "074:1": ["075:1"],
  "074:2": ["075:2"],
  "075:1": ["076:1"],
  "075:2": ["076:2"],
  "077:1": ["078:1"],
  "077:2": ["078:2"],
  "079:1": ["080:1", "199:1"],
  "079:2": ["080:2", "199:2"],
  "083:1": [],
  "083:2": ["865:1"],
  "088:1": ["089:1"],
  "088:2": ["089:2"],
  "100:1": ["101:1"],
  "100:2": ["101:2"],
  "102:1": ["103:1", "103:2"],
  "104:1": ["105:1", "105:2"],
  "109:1": ["110:1", "110:2"],
  "122:1": [],
  "122:2": ["866:1"],
  "156:1": ["157:1", "157:2"],
  "194:1": ["195:1"],
  "194:2": ["980:1"],
  "211:1": [],
  "211:2": ["904:1"],
  "215:1": ["461:1"],
  "215:2": ["903:1"],
  "217:1": ["901:S"],
  "222:1": [],
  "222:2": ["864:1"],
  "236:1": ["106:1|107:1|237:1"],
  "263:1": ["264:1"],
  "263:2": ["264:2"],
  "264:1": [],
  "264:2": ["862:1"],
  "265:1": ["266:1|268:1"],
  "281:1": ["282:1|475:1"],
  "361:1": ["478:1|362:1"],
  "412:1": ["413:1|414:1"],
  "412:2": ["413:2|414:1"],
  "412:3": ["413:3|414:1"],
  "420:1": ["421:1"],
  "422:1": ["423:1"],
  "422:2": ["423:2"],
  "439:1": ["122:1", "122:2"],
  "502:1": ["503:1", "503:2"],
  "520:1": ["521:S"],
  "548:1": ["549:1", "549:2"],
  "550:1": [],
  "550:2": [],
  "550:3": ["902:S"],
  "554:1": ["555:1"],
  "554:2": ["555:2"],
  "562:1": ["563:1"],
  "562:2": ["867:1"],
  "570:1": ["571:1"],
  "570:2": ["571:2"],
  "585:1": ["586:1"],
  "585:2": ["586:2"],
  "585:3": ["586:3"],
  "585:4": ["586:4"],
  "592:1": ["593:1"],
  "592:2": ["593:2"],
  "627:1": ["628:1", "628:2"],
  "665:1": ["666:M8"],
  "667:1": ["668:S"],
  "677:1": ["678:S"],
  "680:1": ["681:1"],
  "704:1": ["705:1", "705:2"],
  "712:1": ["713:1", "713:2"],
  "705:1": ["706:1"],
  "705:2": ["706:2"],
  "723:1": ["724:1", "724:2"],
  "744:1": ["745:M3"],
  "848:1": ["849:S"],
  "891:1": ["892:S"],
  "915:1": ["916:S"],
  "963:1": ["964:1"],
  "999:1": ["1000:1"],
  "999:2": ["1000:1"]
};

// Candidatos a los que puede evolucionar el Pokémon de la caja idx: [{id, forma}]
function candidatosEvolucion(idx) {
  var id = window.localStorage.getItem("pk" + idx), forma = formaDe(idx);
  var cp = cpTotal(idx), par = cp % 2 === 0;
  var regla = EVOL_FORMAS[id + ":" + forma];
  if (!regla) return ev_dict[id]["evol"].map(function (e) { return { id: e, forma: 1 }; });
  return regla.map(function (d) {
    if (d.indexOf("|") >= 0) { var ops = d.split("|"); d = ops.length === 2 ? ops[par ? 0 : 1] : ops[cp % ops.length]; }
    var p = d.split(":"), f = p[1];
    if (f === "S") f = par ? 2 : 1;
    else if (f === "M3") f = cp % 3 + 1;
    else if (f === "M8") f = cp % 8 + 1;
    return { id: p[0], forma: +f };
  });
}
