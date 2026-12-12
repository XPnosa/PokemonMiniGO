# Parsea tablas/*.html -> parseado.json: {"<id>_f<n>": [{"gen", "juego", "etiqueta", "texto"}, ...]}
#  - es-ES siempre (se quitan los <span lang="es-419"> y el divmarker "/")
#  - celdas con lista <li><b>Etiqueta:</b> texto</li> o con negritas "Etiqueta:" -> un texto por etiqueta
#  - fuera: fórmulas "sin entrada" y textos sospechosos (< 15 caracteres, p. ej. "oro" de Cranidos)
import sys, os, re, json, glob, collections, bs4
sys.stdout.reconfigure(encoding="utf-8")
SIN = re.compile(r"^(No hay entrada|.* no aparece en)")

def es_es(td):
    for sp in td.find_all("span", lang="es-419"): sp.decompose()
    for sp in td.find_all("span", class_="divmarker"): sp.decompose()
    return td

def limpia(t): return re.sub(r"\s+", " ", t).strip()

def trozos(td):
    td = es_es(td)
    lis = td.find_all("li")
    if lis:
        res = []
        for li in lis:
            b = li.find("b"); et = limpia(b.get_text(" ")).rstrip(":").strip() if b else ""
            if b: b.decompose()
            res.append((et, limpia(li.get_text(" "))))
        return res
    bs = [b for b in td.find_all("b") if limpia(b.get_text(" ")).endswith(":")]
    if bs:  # negritas sueltas "Etiqueta:" texto "Etiqueta:" texto
        res, et, buf = [], "", []
        for nodo in td.children:
            if getattr(nodo, "name", None) == "b" and nodo in bs:
                if buf and limpia(" ".join(buf)): res.append((et, limpia(" ".join(buf))))
                et, buf = limpia(nodo.get_text(" ")).rstrip(":").strip(), []
            else:
                buf.append(nodo.get_text(" ") if hasattr(nodo, "get_text") else str(nodo))
        if limpia(" ".join(buf)): res.append((et, limpia(" ".join(buf))))
        return res
    return [("", limpia(td.get_text(" ")))]

out, etiquetas = {}, collections.defaultdict(collections.Counter)
for f in sorted(glob.glob("tablas/*.html")):
    clave = os.path.basename(f)[:-5]
    s = bs4.BeautifulSoup(open(f, encoding="utf-8").read(), "html.parser")
    filas, gen = [], None
    for tr in s.find_all("tr"):
        ths = tr.find_all("th", recursive=False); tds = tr.find_all("td", recursive=False)
        if not tds: continue
        for th in ths:
            im = th.find("img")
            if "tfx-hid" in th.get("class", []) and im and im.get("alt", "").isdigit(): gen = int(im["alt"])
        juego = " ".join(limpia(th.get_text(" ")) for th in ths if "tfx-w" in th.get("class", []))
        for et, t in trozos(tds[-1]):
            if SIN.match(t) or len(t) < 15: continue
            filas.append({"gen": gen, "juego": juego, "etiqueta": et, "texto": t})
            if et: etiquetas[clave][et] += 1
    out[clave] = filas
json.dump(out, open("parseado.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
vacias = [k for k, v in out.items() if not v]
print("páginas:", len(out), "| sin ningún texto:", vacias)
print("textos:", sum(len(v) for v in out.values()))
for k, c in etiquetas.items(): print(k, dict(c))
