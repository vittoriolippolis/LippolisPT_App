# Foto LP in vetro della versione 2.0: colora il render in grigio con le sfumature di www/vetro.js,
# una foto per ogni colore dell'app e per ogni tema. Serve Pillow e Node.
# Uso, dalla cartella del progetto: python3 scripts/foto-vetro.py   (poi alza FOTO_V in www/vetro.js)
import json, os, re, subprocess
from PIL import Image

QUI = os.path.dirname(os.path.abspath(__file__)); WWW = os.path.join(QUI, "..", "www")
pagina = open(os.path.join(WWW, "athlete.html"), encoding="utf-8").read()
colori = dict(re.findall(r"id:'([a-z]+)'[^}]*?hex:'(#[0-9A-Fa-f]{6})'", re.search(r"const ACCENTI=\[[\s\S]*?\];", pagina).group(0)))
js = "const V=require(process.argv[1]),C=JSON.parse(process.argv[2]),o={};for(const [n,h] of Object.entries(C)) for(const s of [true,false]) o[n+(s?'-scuro':'-chiaro')]=V.sfumatura(h,s);console.log(JSON.stringify(o));"
mappe = json.loads(subprocess.check_output(["node", "-e", js, os.path.join(WWW, "vetro.js"), json.dumps(colori)]))
grigio = Image.open(os.path.join(QUI, "foto-vetro-grigio.webp")).convert("L")
rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]

os.makedirs(os.path.join(WWW, "img", "vetro"), exist_ok=True)
for nome, punti in mappe.items():
    curve = [[], [], []]
    for v in range(256):
        g, k = v / 255, 0
        while k < len(punti) - 2 and punti[k + 1][0] < g:
            k += 1
        (g0, c0), (g1, c1) = punti[k], punti[k + 1]
        t = max(0, min(1, (g - g0) / (g1 - g0)))
        for i, (x, y) in enumerate(zip(rgb(c0), rgb(c1))):
            curve[i].append(round(x + (y - x) * t))
    file = os.path.join(WWW, "img", "vetro", nome + ".webp")
    Image.merge("RGB", [grigio.point(c) for c in curve]).save(file, quality=78, method=6)
    print(nome, os.path.getsize(file) // 1024, "KB")
