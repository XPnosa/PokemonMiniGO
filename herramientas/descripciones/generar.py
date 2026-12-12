# Genera, a partir de parseado.json (tablas de wikidex ya parseadas) y datos_formas.json:
#   <www>/json/descripciones.json  {"001": ["texto forma 1", ..., [2, "texto forma 2"], ...], ...}
#       Un texto suelto es de la forma 1; [n, "texto"] es de la forma n. Orden: forma 1 primero y luego
#       f2, f3...; cronológico dentro de cada forma. Sin repetidos (en toda la especie).
#   <www>/json/formas.json         {"019:2": {"tipo": [...], "altura": "...", "peso": "..."}, ...}
#       Solo lo que cambia respecto a la especie (pokedex.json).
import sys, json, re, collections
sys.stdout.reconfigure(encoding="utf-8")
WWW = sys.argv[1]
P = json.load(open("parseado.json", encoding="utf-8"))
pk = json.load(open(WWW + "/comun/json/pokedex.json", encoding="utf-8"))

# Fuera solo los textos de formas SIN sprite (Mega, Gigamax...); las de combate con sprite sí entran
# (decidido el 2026-11-22: se ven en la ficha aunque no se puedan obtener)
DESCARTE = re.compile(r"^mega-|gigamax|dinamax|^ultra-necrozma$")
# etiqueta (minúsculas) -> forma; None = descartar. Por especie.
E = {
 "382": {"kyogre primigenio": 2}, "383": {"groudon primigenio": 2},
 "351": {"castform": 1, "*": None},
 "412": {"tronco planta": 1, "tronco arena": 2, "tronco basura": 3},
 "413": {"tronco planta": 1, "tronco arena": 2, "tronco basura": 3},
 "421": {"forma encapotado": 1, "forma soleado": 2},
 "422": {"forma mar oeste": 1, "forma mar este": 2}, "423": {"forma mar oeste": 1, "forma mar este": 2},
 "479": {"rotom": 1, "rotom calor": 2, "rotom lavado": 3, "rotom frío": 4, "rotom ventilador": 5, "rotom corte": 6},
 "483": {"dialga": 1, "forma origen": 2}, "484": {"palkia": 1, "forma origen": 2},
 "487": {"forma modificada": 1, "forma origen": 2}, "492": {"forma tierra": 1, "forma cielo": 2},
 "550": {"basculin raya roja": 1, "basculin raya azul": 2, "basculin raya blanca": 3},
 "555": {"modo normal": 0, "modo daruma": None},   # 0 = la forma de la página (f1 o f2 de Galar)
 "585": {"forma primavera": 1, "forma verano": 2, "forma otoño": 3, "forma invierno": 4},
 "586": {"forma primavera": 1, "forma verano": 2, "forma otoño": 3, "forma invierno": 4},
 "641": {"forma avatar": 1, "forma tótem": 2}, "642": {"forma avatar": 1, "forma tótem": 2},
 "645": {"forma avatar": 1, "forma tótem": 2}, "905": {"forma avatar": 1, "forma tótem": 2},
 "646": {"kyurem": 1, "kyurem blanco": 2, "kyurem negro": 3},
 "647": {"forma habitual": 1, "forma brío": 2}, "648": {"forma lírica": 1, "forma danza": 2},
 "649": {"genesect": 1, "*": None},
 "666": {"motivo floral": 1, "*": None},
 "669": {"flor roja": 1, "*": None}, "670": {"flor común": 1, "flor roja": 1, "*": None}, "671": {"flor roja": 1, "*": None},
 "678": {"meowstic macho": 1, "meowstic hembra": 2},
 "681": {"forma escudo": 1, "forma filo": 2},
 "710": {"tamaño normal": 1, "variante mediana": 1, "*": None}, "711": {"tamaño normal": 1, "variante mediana": 1, "*": None},
 "718": {"forma 50%": 1, "forma 10%": 2, "forma completa": 3},
 "720": {"hoopa contenido": 1, "hoopa desatado": 2},
 "741": {"estilo apasionado": 1, "estilo animado": 2, "estilo plácido": 3, "estilo refinado": 4},
 "745": {"forma diurna": 1, "forma nocturna": 2, "forma crepuscular": 3},
 "746": {"forma individual": 1, "forma banco": 2},
 "773": {"tipo normal": 1, "otros tipos": None},
 "774": {"forma meteorito": 1, "forma núcleo": 2},
 "778": {"forma encubierta": 1, "forma descubierta": None},
 "800": {"necrozma": 1, "melena crepuscular": 2, "alas del alba": 3},
 "801": {"magearna": 1, "magearna color vetusto": 2},
 "845": {"forma normal": 1, "*": None},
 "849": {"forma grave": 1, "forma aguda": 2},
 "854": {"forma falsificada": 1, "forma genuina": None}, "855": {"forma falsificada": 1, "forma genuina": None},
 "869": {"alcremie crema de vainilla": 1, "*": None},
 "875": {"cara de hielo": 1, "cara deshielo": None},
 "876": {"macho": 1, "hembra": 2}, "902": {"macho": 1, "hembra": 2}, "916": {"macho": 1, "hembra": 2},
 "877": {"forma saciada": 1, "forma voraz": 2},
 "888": {"guerrero avezado": 1, "espada suprema": 2}, "889": {"guerrero avezado": 1, "escudo supremo": 2},
 "890": {"eternatus": 1, "*": None},
 "892": {"urshifu brusco": 1, "urshifu fluido": 2},
 "893": {"zarude": 1, "*": None}, "898": {"calyrex": 1, "*": None},
 "901": {"ursaluna luna carmesí": 2},
 "925": {"familia de cuatro": 1, "*": None}, "931": {"plumaje verde": 1, "*": None},
 "964": {"forma ingenua": 1, "forma heroica": 2},
 "978": {"forma curvada": 1, "forma lánguida": 2, "forma recta": 3},
 "982": {"forma binodular": 1, "*": None},
 "999": {"forma cofre": 1, "forma andante": 2},
 "1007": {"forma combate": 1, "*": None}, "1008": {"forma combate": 1, "*": None},
 "1012": {"forma fraudulenta": 1, "*": None}, "1013": {"forma mediocre": 1, "*": None},
 "1017": {"máscara turquesa": 1, "máscara fuente": 2, "máscara horno": 3, "máscara cimiento": 4},
 "1024": {"forma normal": 1, "forma astral": 2, "*": None},  # Teracristal: sin sprite
 "128":  {"variedad combatiente": 2, "variedad ardiente": 3, "variedad acuática": 4},
}
nombre = lambda i: pk[i]["nombre"].replace("︎", "").lower()

por = collections.defaultdict(lambda: collections.defaultdict(list))  # id -> forma -> [textos]
errores = []
for clave, filas in P.items():
    i, fp = clave.split("_f"); fp = int(fp)
    for x in filas:
        et = x["etiqueta"].lower().strip()
        if not et: f = fp
        elif DESCARTE.search(et): continue
        elif i in E and et in E[i]: f = E[i][et]
        elif et == nombre(i): f = fp
        elif i in E and "*" in E[i]: f = E[i]["*"]
        else: errores.append("%s: etiqueta sin asignar '%s'" % (clave, x["etiqueta"])); continue
        if f is None: continue
        if f == 0: f = fp
        por[i][f].append(x["texto"])
if errores: print("\n".join(sorted(set(errores)))); sys.exit(1)

desc, n1, multi = {}, 0, 0
for n in range(1, 1026):
    i = str(n).zfill(3); vistos = set(); lista = []
    for f in sorted(por[i]):
        for t in por[i][f]:
            if t in vistos: continue
            vistos.add(t); lista.append(t if f == 1 else [f, t])
    desc[i] = lista
    if len(lista) <= 1: n1 += 1
lineas = ",\n".join('"%s":%s' % (k, json.dumps(v, ensure_ascii=False)) for k, v in desc.items())
open(WWW + "/json/descripciones.json", "w", encoding="utf-8", newline="\n").write("{\n" + lineas + "\n}\n")
fo = json.load(open("datos_formas.json", encoding="utf-8"))
lineas = ",\n".join('"%s":%s' % (k, json.dumps(v, ensure_ascii=False)) for k, v in fo.items())
open(WWW + "/json/formas.json", "w", encoding="utf-8", newline="\n").write("{\n" + lineas + "\n}\n")

tot = sum(len(v) for v in desc.values())
print("especies:", len(desc), "| textos:", tot, "| media: %.1f" % (tot / 1025))
print("con 0 o 1 texto:", [(k, pk[k]["nombre"], len(v)) for k, v in desc.items() if len(v) <= 1])
print("con textos de forma:", sum(1 for v in desc.values() if any(isinstance(t, list) for t in v)))
