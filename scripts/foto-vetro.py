# Dodici foto LP: il render in grigio colorato con le sfumature di www/vetro.js (sei colori, tema scuro e chiaro).
import subprocess, json, sys, os
from PIL import Image
SRC, OUT, W = sys.argv[1], sys.argv[2], int(sys.argv[3])
js = '''const V=require("/home/claude/lippolispt_app/www/vetro.js");const C={lippolis:"#12C7A2",blu:"#4D7CFF",viola:"#B07CFF",arancio:"#FF7A33",bordeaux:"#E84A60",carbonio:"#E6E9EC"};
const o={};for(const [n,h] of Object.entries(C)) for(const s of [true,false]) o[n+"-"+(s?"scuro":"chiaro")]=V.sfumatura(h,s);console.log(JSON.stringify(o));'''
mappe = json.loads(subprocess.check_output(['node','-e',js]))
im = Image.open(SRC)
if im.mode == 'I;16':
    import numpy as np
    im = Image.fromarray((np.asarray(im).astype('float32')/65535*255+.5).clip(0,255).astype('uint8'))
im = im.convert('L'); im = im.resize((W, round(im.height*W/im.width)), Image.LANCZOS)
def rgb(h): return [int(h[i:i+2],16) for i in (1,3,5)]
for nome, punti in mappe.items():
    lut = [[],[],[]]
    for v in range(256):
        g = v/255; k = 0
        while k < len(punti)-2 and punti[k+1][0] < g: k += 1
        (g0,c0),(g1,c1) = punti[k], punti[k+1]; t = max(0,min(1,(g-g0)/(g1-g0)))
        for i,(x,y) in enumerate(zip(rgb(c0),rgb(c1))): lut[i].append(round(x+(y-x)*t))
    out = Image.merge('RGB',[im.point(l) for l in lut]); p = f'{OUT}/{nome}.webp'
    out.save(p, quality=78, method=6); print(nome, os.path.getsize(p)//1024, 'KB')
