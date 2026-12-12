import sys, re, json
from PIL import Image, ImageDraw, ImageFont
sys.stdout.reconfigure(encoding='utf-8')
www, out = sys.argv[1], sys.argv[2]
src = open(www + "/js/formas.js", encoding="utf-8").read()
formas = json.loads(re.search(r"FORMAS_ALTERNATIVAS = (\{.*?\});", src).group(1))
pk = json.load(open(www + "/comun/json/pokedex.json", encoding="utf-8"))
T = 96; font = ImageFont.load_default()
ids = list(formas)
for parte in range(0, len(ids), 27):
    grupo = ids[parte:parte + 27]
    W = 9 * T; H = sum(T + 16 for _ in grupo)
    img = Image.new("RGB", (W, len(grupo) * (T + 16)), "white"); d = ImageDraw.Draw(img)
    for fila, k in enumerate(grupo):
        y = fila * (T + 16)
        for c, f in enumerate([1] + formas[k]):
            p = www + "/pkmn/" + k + ("_f%d" % f if f > 1 else "") + ".webp"
            s = Image.open(p).convert("RGBA"); s.thumbnail((T, T))
            img.paste(s, (c * T, y), s)
            d.text((c * T + 2, y + T), "%s %s f%d" % (k, pk[k]["nombre"][:9], f), fill="black", font=font)
    img.save(out + "/lamina_%d.png" % (parte // 27 + 1))
    print(out + "/lamina_%d.png" % (parte // 27 + 1), len(grupo))
