import sys, json, re
sys.stdout.reconfigure(encoding="utf-8")
pk = json.load(open(sys.argv[1], encoding="utf-8"))
fi = json.load(open("fichas.json", encoding="utf-8"))
def uniq(l): r = []; [r.append(x) for x in l if x not in r]; return r
def kg(x): x = x.replace("Kg", "kg"); return x if "," in x else x.replace(" kg", ",0 kg")
D = {}
# regionales y Basculin raya blanca: primera fila de la ficha de su página
for k, v in fi.items():
    if k.endswith("_base"): continue
    i, f = k.split("_f")
    D["%s:%s" % (i, f)] = {"tipo": uniq(v["tipos"][0]), "altura": v["altura"][0], "peso": kg(v["peso"][0])}
# Tauros de Paldea: tres razas en la misma ficha
D["128:2"].update(tipo=["Lucha"], peso="115,0 kg"); D["128:3"] = dict(D["128:2"], tipo=["Lucha", "Fuego"], peso="85,0 kg"); D["128:4"] = dict(D["128:2"], tipo=["Lucha", "Agua"], peso="110,0 kg")
D["555:2"]["tipo"] = ["Hielo"]  # la fila mezclaba el modo daruma (Hielo/Fuego), que es de combate
# no regionales (de las fichas de la especie, abreviaturas resueltas a mano)
M = {"479:2": (["Eléctrico", "Fuego"],), "479:3": (["Eléctrico", "Agua"],), "479:4": (["Eléctrico", "Hielo"],),
     "479:5": (["Eléctrico", "Volador"],), "479:6": (["Eléctrico", "Planta"],),
     "413:2": (["Bicho", "Tierra"],), "413:3": (["Bicho", "Acero"],),
     "483:2": (None, "7,0 m", "850,0 kg"), "484:2": (None, "6,3 m", "660,0 kg"), "487:2": (None, "6,9 m", "650,0 kg"),
     "492:2": (["Planta", "Volador"], "0,4 m", "5,2 kg"),
     "641:2": (None, "1,4 m"), "642:2": (None, "3,0 m"), "645:2": (None, "1,3 m"),
     "646:2": (None, "3,6 m"), "646:3": (None, "3,3 m"),
     "713:2": (["Hielo", "Roca"], "1,4 m", "262,4 kg"),  # Avalugg de Hisui (2026-11-25; sin fila en fichas.json)
     "718:2": (None, "1,2 m", "33,5 kg"),
     "720:2": (["Psíquico", "Siniestro"], "6,5 m", "490,0 kg"),
     "741:2": (["Eléctrico", "Volador"],), "741:3": (["Psíquico", "Volador"],), "741:4": (["Fantasma", "Volador"],),
     "745:2": (None, "1,1 m"),
     "800:2": (["Psíquico", "Acero"], "3,8 m", "460,0 kg"), "800:3": (["Psíquico", "Fantasma"], "4,2 m", "350,0 kg"),
     "892:2": (["Lucha", "Agua"],),
     "901:2": (None, "2,7 m", "333,0 kg"),
     "999:2": (None, "0,1 m", "0,1 kg"),
     "1017:2": (["Planta", "Agua"],), "1017:3": (["Planta", "Fuego"],), "1017:4": (["Planta", "Roca"],),
     # Formas de combate (no se obtienen, pero sus textos salen en la ficha desde 2026-11-22). Primigenios:
     # datos oficiales (wikidex redirige sus páginas a la especie); el resto, de la ficha de la especie.
     "382:2": (None, "9,8 m", "430,0 kg"), "383:2": (["Tierra", "Fuego"], "5,0 m", "999,7 kg"),
     "648:2": (["Normal", "Lucha"],), "718:3": (None, "4,5 m", "610,0 kg"), "746:2": (None, "8,2 m", "78,6 kg"),
     "774:2": (None, None, "0,3 kg"), "888:2": (["Hada", "Acero"], None, "355,0 kg"),
     "889:2": (["Lucha", "Acero"], None, "785,0 kg"), "964:2": (None, "1,8 m", "97,4 kg"),
     "1024:2": (None, "1,7 m", "77,0 kg")}
for k, v in M.items():
    d = {}
    if v[0]: d["tipo"] = v[0]
    if len(v) > 1 and v[1]: d["altura"] = v[1]
    if len(v) > 2 and v[2]: d["peso"] = v[2]
    D[k] = d
# CP base (total de estadísticas, pokemondb.net/pokedex/all) de las formas obtenibles que no coinciden con
# su especie en cp.json (las de combate y las Mega no cuentan)
for k, c in {"479:2": 520, "479:3": 520, "479:4": 520, "479:5": 520, "479:6": 520, "646:2": 700, "646:3": 700,
             "718:2": 486, "720:2": 680, "800:2": 680, "800:3": 680, "901:2": 555}.items():
    D.setdefault(k, {})["cp"] = c
# Especies cuyo total de estadísticas cambió después de generar cp.json (pokemondb, 2026-11-21): se corrigen
# aquí como forma 1 porque cp.json está en comun/ (sincronizar.ps1 lo machaca)
for k, c in {"488:1": 580, "681:1": 500}.items():
    D.setdefault(k, {})["cp"] = c
cpj = json.load(open(sys.argv[1].replace("pokedex.json", "cp.json"), encoding="utf-8"))
for i in cpj: pk[i]["cp"] = int(cpj[i]["CP"])
# quedarse solo con lo que cambia respecto a la especie
out = {}
for k, d in sorted(D.items(), key=lambda x: (int(x[0].split(":")[0]), x[0])):
    i = k.split(":")[0]; base = pk[i]
    dif = {c: d[c] for c in d if d[c] != base[c]}
    if dif: out[k] = dif
    print("%-7s %-11s" % (k, base["nombre"][:11]), " | ".join("%s: %s → %s" % (c, base[c] if c != "tipo" else "/".join(base[c]), dif[c] if c != "tipo" else "/".join(dif[c])) for c in dif) or "(igual)")
json.dump(out, open("datos_formas.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "formas con cambios")
