"""Manté al dia les plantilles d'Instagram del creador de publicacions (creador.html).

- Cada PNG de imatges/plantilles-ig/ és una plantilla (1080x1440, amb la part de la foto transparent).
  Si arriba amb la finestra verda (#00FF00) o amb una altra mida, es prepara sol (prepara_plantilla.py).
- La categoria és el que hi ha abans del primer "_" del nom (convocatoria_1.png → "convocatoria");
  es pot canviar a Pages CMS. També decideix quins camps de text té una plantilla nova.
- Les plantilles noves s'afegeixen a dades/plantilles-ig.json amb un títol i un subtítol a baix;
  després se'n poden moure els textos amb el mode disseny (creador.html?disseny).
- Les plantilles que ja no hi són es treuen de la llista.
- Fa les miniatures del pas 1 a imatges/plantilles-ig-mini/ (WebP 360x480, amb transparència).

Adhesius (dibuixos PNG que es poden posar per sobre, pas "Adhesius" del creador):
- Cada PNG de imatges/adhesius/ s'afegeix a dades/adhesius.json; la categoria és el que hi ha
  abans del primer "_" del nom (gall_01.png → "gall"), i es pot canviar a Pages CMS.
- Si arriba amb el fons verd (#00FF00), es fa transparent sol.
- Miniatures retallades a imatges/adhesius-mini/ (WebP 240x240).

Executar-lo dues vegades seguides no canvia res.
"""
import json
import os
import sys
from PIL import Image

from prepara_plantilla import prepara, prepara_adhesiu

CARPETA = 'imatges/plantilles-ig'
MINIS = 'imatges/plantilles-ig-mini'
DADES = 'dades/plantilles-ig.json'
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


def _zona(etiqueta, exemple, y, alcada, mida):
    return {**TEXTOS_NOUS[1], "etiqueta": etiqueta, "exemple": exemple, "y": y, "alcada": alcada, "mida": mida}


# Camps de les plantilles noves de cada categoria (la resta: títol i subtítol)
TEXTOS_CATEGORIA = {
    'competicio': [{**TEXTOS_NOUS[0], "y": 1140}, _zona("Data", "Dissabte 20 de desembre", 1250, 56, 46),
                   _zona("Lloc", "Piscina Sant Jordi", 1325, 56, 46)],
    'novetats': [TEXTOS_NOUS[0]],
    'records': [{**TEXTOS_NOUS[0], "y": 1140}, _zona("Prova", "100 m papallona", 1250, 56, 46),
                _zona("Temps", "1:02.35", 1325, 56, 46)],
}


def categoria_de(fitxer):
    base = os.path.splitext(fitxer)[0]
    return base.split('_')[0].lower() if '_' in base else 'general'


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
            categoria = categoria_de(nom)
            plantilles.append({"imatge": ruta, "nom": nom_llegible(nom), "categoria": categoria, "descripcio": "", "activa": True,
                               "textos": [dict(t) for t in TEXTOS_CATEGORIA.get(categoria, TEXTOS_NOUS)]})

    for nom in fitxers:
        for avis in prepara(os.path.join(CARPETA, nom)):
            print(f'AVÍS: {nom} {avis}', file=sys.stderr)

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


ADHESIUS = 'imatges/adhesius'
ADHESIUS_MINIS = 'imatges/adhesius-mini'
ADHESIUS_DADES = 'dades/adhesius.json'
ADHESIU_MINI = (240, 240)


def adhesius():
    try:
        with open(ADHESIUS_DADES, encoding='utf-8') as f:
            dades = json.load(f)
    except FileNotFoundError:
        dades = {}
    llista = dades.get('adhesius') or []
    original = json.dumps(llista, ensure_ascii=False)
    fitxers = sorted(n for n in os.listdir(ADHESIUS) if n.lower().endswith(EXTENSIONS)) if os.path.isdir(ADHESIUS) else []
    rutes = {f'/{ADHESIUS}/{n}': n for n in fitxers}
    llista = [a for a in llista if a.get('imatge') in rutes]
    coneguts = {a['imatge'] for a in llista}
    for ruta, nom in rutes.items():
        if ruta not in coneguts:
            print(f'Adhesiu nou: {nom}')
            base = os.path.splitext(nom)[0]
            categoria = base.split('_')[0].lower() if '_' in base else 'altres'
            llista.append({"imatge": ruta, "nom": nom_llegible(nom), "categoria": categoria, "actiu": True})
    if json.dumps(llista, ensure_ascii=False) != original or not os.path.exists(ADHESIUS_DADES):
        dades['adhesius'] = llista
        with open(ADHESIUS_DADES, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(dades, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(f'Actualitzat {ADHESIUS_DADES}')

    os.makedirs(ADHESIUS_MINIS, exist_ok=True)
    esperades = set()
    for nom in fitxers:
        mini = os.path.splitext(nom)[0] + '.webp'
        esperades.add(mini)
        prepara_adhesiu(os.path.join(ADHESIUS, nom))
        with Image.open(os.path.join(ADHESIUS, nom)) as im:
            im = im.convert('RGBA')
            caixa = im.split()[3].getbbox()   # retalla el marge transparent
            if caixa:
                im = im.crop(caixa)
            im.thumbnail(ADHESIU_MINI, Image.LANCZOS)
            im.save(os.path.join(ADHESIUS_MINIS, mini), 'WEBP', quality=82, method=6)
    for mini in os.listdir(ADHESIUS_MINIS):
        if mini not in esperades:
            os.remove(os.path.join(ADHESIUS_MINIS, mini))
            print(f'Miniatura esborrada: {mini}')


if __name__ == '__main__':
    main()
    adhesius()
