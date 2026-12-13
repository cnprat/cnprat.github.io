"""Manté al dia les plantilles d'Instagram del creador de publicacions (creador.html).

- Cada PNG de imatges/plantilles-ig/ és una plantilla (1080x1440, amb la part de la foto transparent).
- Les plantilles noves s'afegeixen a dades/plantilles-ig.json amb un títol i un subtítol a baix;
  després se'n poden moure els textos amb el mode disseny (creador.html?disseny).
- Les plantilles que ja no hi són es treuen de la llista.
- Fa les miniatures del pas 1 a imatges/plantilles-ig-mini/ (WebP 360x480, amb transparència).

Executar-lo dues vegades seguides no canvia res.
"""
import json
import os
import sys
from PIL import Image

CARPETA = 'imatges/plantilles-ig'
MINIS = 'imatges/plantilles-ig-mini'
DADES = 'dades/plantilles-ig.json'
MIDA = (1080, 1440)
MINI = (360, 480)
EXTENSIONS = ('.png', '.webp')

TEXTOS_NOUS = [
    {"etiqueta": "Títol", "exemple": "Títol de la publicació", "x": 540, "y": 1180, "amplada": 860, "alcada": 120,
     "angle": 0, "mida": 96, "tipografia": "Anton", "color": "#003179", "color2": "#E85406",
     "contorn": "#FFFFFF", "gruix": 12, "interlinia": 100, "alineacio": "center", "majuscules": True, "ombra": True},
    {"etiqueta": "Subtítol", "exemple": "Subtítol o data", "x": 540, "y": 1280, "amplada": 760, "alcada": 62,
     "angle": 0, "mida": 50, "tipografia": "Anton", "color": "#003179", "color2": "#E85406",
     "contorn": "#FFFFFF", "gruix": 12, "interlinia": 100, "alineacio": "center", "majuscules": False, "ombra": True},
]


def nom_llegible(fitxer):
    base = os.path.splitext(fitxer)[0].replace('_', ' ').replace('-', ' ').strip()
    return base[:1].upper() + base[1:]


def main():
    try:
        with open(DADES, encoding='utf-8') as f:
            dades = json.load(f)
    except FileNotFoundError:
        dades = {}
    plantilles = dades.get('plantilles') or []
    original = json.dumps(plantilles, ensure_ascii=False)

    fitxers = sorted(n for n in os.listdir(CARPETA) if n.lower().endswith(EXTENSIONS)) if os.path.isdir(CARPETA) else []
    rutes = {f'/{CARPETA}/{n}': n for n in fitxers}

    # Treu les que ja no existeixen i afegeix les noves
    plantilles = [p for p in plantilles if p.get('imatge') in rutes]
    conegudes = {p['imatge'] for p in plantilles}
    for ruta, nom in rutes.items():
        if ruta not in conegudes:
            print(f'Plantilla nova: {nom}')
            plantilles.append({"imatge": ruta, "nom": nom_llegible(nom), "descripcio": "", "activa": True,
                               "textos": [dict(t) for t in TEXTOS_NOUS]})

    for nom in fitxers:
        with Image.open(os.path.join(CARPETA, nom)) as im:
            if im.size != MIDA:
                print(f'AVÍS: {nom} fa {im.size[0]}x{im.size[1]} i hauria de fer {MIDA[0]}x{MIDA[1]}', file=sys.stderr)

    if json.dumps(plantilles, ensure_ascii=False) != original:
        dades['plantilles'] = plantilles
        with open(DADES, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(dades, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(f'Actualitzat {DADES}')

    # Miniatures
    os.makedirs(MINIS, exist_ok=True)
    esperades = set()
    for nom in fitxers:
        mini = os.path.splitext(nom)[0] + '.webp'
        esperades.add(mini)
        # Es refan sempre (són poques): si una plantilla es canvia amb el mateix nom, la miniatura també.
        # Si en surt la mateixa imatge, git no hi veu cap canvi.
        with Image.open(os.path.join(CARPETA, nom)) as im:
            im = im.convert('RGBA')
            im.thumbnail(MINI, Image.LANCZOS)
            im.save(os.path.join(MINIS, mini), 'WEBP', quality=82, method=6)
    for mini in os.listdir(MINIS):
        if mini not in esperades:
            os.remove(os.path.join(MINIS, mini))
            print(f'Miniatura esborrada: {mini}')


if __name__ == '__main__':
    main()
