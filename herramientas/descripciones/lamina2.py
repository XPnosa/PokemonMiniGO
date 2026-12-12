import sys, json, re
from PIL import Image, ImageDraw, ImageFont
www = sys.argv[1]
grupos = [l.split() for l in sys.argv[2].split(";")]
src = open(www + "/js/formas.js", encoding="utf-8").read()
formas = json.loads(re.search(r"FORMAS_ALTERNATIVAS = (\{.*?\});", src).group(1))
T = 150; font = ImageFont.load_default()
for n, ids in enumerate(grupos, 1):
    filas = [(k, [1] + formas.get(k, [])) for k in ids]
    W = max(len(f) for _, f in filas) * T
    img = Image.new("RGB", (W, len(filas) * (T + 14)), "white"); d = ImageDraw.Draw(img)
    for r, (k, fs) in enumerate(filas):
        for c, f in enumerate(fs):
            s = Image.open(www + "/pkmn/" + k + ("_f%d" % f if f > 1 else "") + ".webp").convert("RGBA"); s.thumbnail((T - 6, T - 6))
            img.paste(s, (c * T + 3, r * (T + 14)), s); d.text((c * T + 4, r * (T + 14) + T), "%s f%d" % (k, f), fill="black", font=font)
    img.save("verif_%d.png" % n); print("verif_%d.png" % n)
