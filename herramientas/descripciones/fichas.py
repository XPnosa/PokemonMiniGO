# Datos de la ficha de wikidex (tipos, altura, peso) de:
#  - las páginas de formas (tablas/*_f2..9.html, la URL va en su primera línea)
#  - las páginas de especies con formas NO regionales (argumento: lista de ids)
# Guarda las filas tal cual (texto y tipos de cada fila) para revisarlas: fichas.json
import sys, os, re, json, time, glob, urllib.request, urllib.parse, bs4
sys.stdout.reconfigure(encoding="utf-8")
TIPOS = ["Normal", "Fuego", "Agua", "Eléctrico", "Planta", "Hielo", "Lucha", "Veneno", "Tierra", "Volador",
         "Psíquico", "Bicho", "Roca", "Fantasma", "Dragón", "Siniestro", "Acero", "Hada"]

def tipo(a):
    t = urllib.parse.unquote(a.get("href", "")).rsplit("/", 1)[-1]
    t = t[5:].replace("_", " ") if t.startswith("Tipo_") else ""
    return next((x for x in TIPOS if x.lower() == t.lower()), None)

def ficha(url):
    html = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read().decode("utf-8")
    s = bs4.BeautifulSoup(html, "html.parser")
    r = {"url": url}
    for clave, titulo in (("tipos", "Tipos a los que pertenece"), ("altura", "Altura del Pokémon"), ("peso", "Peso del Pokémon")):
        filas = s.find_all("tr", title=titulo)
        if clave == "tipos":
            r[clave] = [[t for t in (tipo(a) for a in tr.find_all("a")) if t] for tr in filas]
        else:
            r[clave] = [tr.find("td").get_text(" ", strip=True) if tr.find("td") else "" for tr in filas]
        # texto completo de la celda (por si lleva etiquetas de forma)
        r[clave + "_texto"] = [tr.find("td").get_text(" | ", strip=True) if tr.find("td") else "" for tr in filas]
    return r

pk = json.load(open(sys.argv[1], encoding="utf-8"))
out = {}
for f in sorted(glob.glob("tablas/*_f[2-9].html")):
    clave = os.path.basename(f)[:-5]
    url = re.search(r"\| (https://\S+) \|", open(f, encoding="utf-8").readline()).group(1)
    out[clave] = ficha(url); print(clave, out[clave]["tipos"], out[clave]["altura"], out[clave]["peso"], flush=True); time.sleep(1)
for i in sys.argv[2].split(","):
    url = re.search(r"\| (https://\S+) \|", open("tablas/%s_f1.html" % i, encoding="utf-8").readline()).group(1)
    out[i + "_base"] = ficha(url); r = out[i + "_base"]
    print(i, pk[i]["nombre"], r["tipos_texto"], r["altura_texto"], r["peso_texto"], flush=True); time.sleep(1)
json.dump(out, open("fichas.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("FIN")
