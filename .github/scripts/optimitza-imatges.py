"""Optimitza les fotos de imatges/noticies/ (les que pugen els col·laboradors des de Pages CMS).

- Redueix les fotos a 1600 px pel costat llarg i les recomprimeix si pesen massa.
- Treu les metadades EXIF (inclosa la ubicació GPS de les fotos fetes amb el mòbil).
- Conserva el nom i el format del fitxer, perquè les notícies que hi apunten no es trenquin.
- Només toca les fotos que ho necessiten: executar-lo dues vegades no torna a comprimir res.
"""
import os
import sys
from PIL import Image, ImageOps

CARPETA = sys.argv[1] if len(sys.argv) > 1 else 'imatges/noticies'
COSTAT = 1600            # píxels del costat llarg
PES_MAX = 500 * 1024     # a partir d'aquí es recomprimeix
FORMATS = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP'}

canviades = 0
for arrel, _, fitxers in os.walk(CARPETA):
    for nom in fitxers:
        ext = os.path.splitext(nom)[1].lower()
        if ext not in FORMATS:
            continue
        ruta = os.path.join(arrel, nom)
        pes = os.path.getsize(ruta)
        with Image.open(ruta) as im:
            te_exif = bool(im.info.get('exif')) or len(im.getexif()) > 0
            gran = max(im.size) > COSTAT
            pesat = pes > PES_MAX and FORMATS[ext] != 'PNG'   # un PNG és sense pèrdua: recomprimir-lo no el redueix
            if not (te_exif or gran or pesat):
                continue
            im = ImageOps.exif_transpose(im)   # gira-la bé abans de treure l'EXIF
            im.thumbnail((COSTAT, COSTAT), Image.LANCZOS)
            fmt = FORMATS[ext]
            if fmt == 'JPEG' and im.mode != 'RGB':
                im = im.convert('RGB')
            opcions = {'JPEG': dict(quality=80, optimize=True, progressive=True),
                       'PNG': dict(optimize=True),
                       'WEBP': dict(quality=80)}[fmt]
            temp = ruta + '.tmp'
            im.save(temp, fmt, **opcions)      # sense exif=: es desa sense metadades
        os.replace(temp, ruta)
        canviades += 1
        print(f'  {ruta}: {pes // 1024} KB -> {os.path.getsize(ruta) // 1024} KB')
print(f'{canviades} foto(s) optimitzada(es).')
