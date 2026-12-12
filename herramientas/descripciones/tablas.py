# Guarda el HTML de la tabla de juegos principales de "Descripción Pokédex" de wikidex, una por página:
# tablas/<id>_f<forma>.html (f1 = página de la especie; f2.. = páginas de formas regionales y Basculin
# raya blanca). Retoma: no vuelve a bajar las que ya existen.
import sys, json, time, re, os, urllib.request, urllib.parse
import bs4
sys.stdout.reconfigure(encoding="utf-8")
POKEDEX = sys.argv[1]
os.makedirs("tablas", exist_ok=True)

REG = {"de Alola": ["019", "020", "026", "027", "028", "037", "038", "050", "051", "052", "053", "074", "075", "076", "088", "089", "103", "105"],
       "de Galar": ["052:3", "077", "078", "079", "080", "083", "110", "122", "144", "145", "146", "199", "222", "263", "264", "554", "555", "562", "618"],
       "de Hisui": ["058", "059", "100", "101", "157", "211", "215", "503", "549", "570", "571", "628", "705", "706", "713", "724"],
       "de Paldea": ["128", "194"]}
d = json.load(open(POKEDEX, encoding="utf-8"))
def limpio(n): return n.replace("︎", "").replace("’", "'")
paginas = [("%s_f1" % str(n).zfill(3), limpio(d[str(n).zfill(3)]["nombre"])) for n in range(1, 1026)]
for region, ids in REG.items():
    for x in ids:
        i, f = (x.split(":") + ["2"])[:2]
        paginas.append(("%s_f%s" % (i, f), limpio(d[i]["nombre"]) + " " + region))
paginas.append(("550_f3", "Basculin raya blanca"))

def bajar(url):
    for intento in range(4):
        try:
            html = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read().decode("utf-8")
            if "Making sure you" in html[:2000]: raise RuntimeError("anti-bot")
            return html
        except Exception as e:
            print("  reintento", intento + 1, url, e, flush=True); time.sleep(10 + intento * 15)

for clave, titulo in paginas:
    dest = "tablas/%s.html" % clave
    if os.path.exists(dest): continue
    url = "https://www.wikidex.net/wiki/" + urllib.parse.quote(titulo.replace(" ", "_"), safe="'")
    html = bajar(url)
    if html is None: print(clave, titulo, "NO SE PUDO", flush=True); continue
    s = bs4.BeautifulSoup(html, "html.parser")
    num = s.find(id="enlacenumeropokemon"); num = re.sub(r"\D", "", num.get_text()) if num else "?"
    a = s.find(id="Descripción_Pokédex")
    tabla = a.find_parent("h2").find_next("table", class_="pokedex") if a else None
    with open(dest, "w", encoding="utf-8") as fh:
        fh.write("<!-- %s | %s | num %s -->\n" % (titulo, url, num))
        fh.write(str(tabla) if tabla else "<!-- SIN TABLA -->")
    aviso = "" if int(num or 0) == int(clave.split("_")[0]) and tabla else " AVISO num=%s tabla=%s" % (num, bool(tabla))
    print(clave, titulo, "OK" + aviso, flush=True)
    time.sleep(1)
print("FIN", flush=True)
