"""Prepara els PNG de plantilles d'Instagram que no estan a punt (ho crida plantilles-ig.py).

Les plantilles fetes amb IA arriben amb la finestra de la foto pintada de verd pur (#00FF00) i amb
altres mides. Aquí es deixen a 1080x1440 amb la finestra transparent:
- Verd → transparent. Les vores, ombres i bombolles que hi ha sobre el verd queden mig transparents,
  sense restes de verd.
- Si la imatge és massa alta (per exemple 9:16), en treu files de la part llisa de la finestra
  (res no es deforma).
- Si la finestra és negra en comptes de transparent (PNG exportat sense transparència), la buida.

Una imatge que ja fa 1080x1440 i ja té transparència no es toca.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

MIDA = (1080, 1440)


def _verdor(a):
    return a[..., 1] - np.maximum(a[..., 0], a[..., 2])


def _treu_files(a, verd):
    """Retalla l'alçada fins a 3:4 traient el bloc de files on menys es nota. None si no n'hi ha cap de bo."""
    alt, ample = a.shape[:2]
    sobren = alt - round(ample * MIDA[1] / MIDA[0])
    # Quant canvia cada fila respecte de l'anterior, sense comptar el verd
    canvi = np.zeros(alt)
    canvi[1:] = (np.abs(np.diff(a, axis=0)).sum(2) * ~(verd[1:] & verd[:-1])).mean(1)
    acumulat = np.concatenate([[0], np.cumsum(canvi)])
    millor = None
    for y in range(1, alt - sobren):
        junta = (np.abs(a[y - 1] - a[y + sobren]).sum(1) * ~(verd[y - 1] & verd[y + sobren])).mean()
        cost = junta * 10 + (acumulat[y + sobren] - acumulat[y]) / sobren
        if verd[y:y + sobren].mean() > 0.5 and (millor is None or cost < millor[0]):
            millor = (cost, y)
    if millor is None or millor[0] > 60:
        return None
    y = millor[1]
    return np.concatenate([a[:y], a[y + sobren:]])


def _buida_verd(a):
    v = _verdor(a)
    fons = v > 150
    clau = np.median(a[fons], axis=0)          # el verd de veritat d'aquesta imatge
    ple = clau[1] - max(clau[0], clau[2])
    # 0 = opac, 1 = fons. El marge de dalt absorbeix les petites variacions del verd
    t = np.clip((v - 12) / (ple * 0.82 - 12), 0, 1)
    alfa = 1 - t
    color = (a - t[..., None] * clau) / np.maximum(alfa, 0.05)[..., None]
    color[..., 1] = np.where(t > 0, np.minimum(color[..., 1], np.maximum(color[..., 0], color[..., 2])), color[..., 1])
    # Els blaus que es fonen amb el verd queden turquesa: a prop de la finestra, el verd d'un blau
    # no pot passar del que tenen els blaus del club (#01AFFC)
    prop = Image.fromarray(((alfa < 0.5) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(30))
    blau = (np.array(prop) > 1) & (color[..., 2] > color[..., 0])
    limit = color[..., 0] + 0.7 * (color[..., 2] - color[..., 0])
    color[..., 1] = np.where(blau, np.minimum(color[..., 1], limit), color[..., 1])
    alfa[alfa < 0.04] = 0
    color[alfa == 0] = 0
    return np.dstack([np.clip(color, 0, 255), alfa * 255]).round().astype('uint8')


def _buida_negre(im):
    """Finestra negra: buida la taca negra que hi ha al centre. None si no n'hi ha."""
    negre = np.array(im).max(2) <= 10
    alt, ample = negre.shape
    if not negre[alt * 2 // 5, ample // 2]:
        return None
    m = Image.fromarray(np.where(negre, 255, 0).astype('uint8')).copy()   # còpia: floodfill no escriu sobre numpy
    ImageDraw.floodfill(m, (ample // 2, alt * 2 // 5), 128)
    finestra = np.array(m) == 128
    if finestra.mean() < 0.15:
        return None
    m = Image.fromarray(np.where(finestra, 255, 0).astype('uint8'))
    # Tapa els forats petits, menja un píxel de la vora i la suavitza
    m = m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    sortida = im.convert('RGBA')
    sortida.putalpha(Image.eval(m, lambda x: 255 - x))
    return sortida


def prepara_adhesiu(ruta):
    """Adhesiu amb el fons verd (#00FF00): el fa transparent. Si ja té transparència, no el toca."""
    with Image.open(ruta) as f:
        im = f.convert('RGBA')
    if (np.array(im)[..., 3] < 30).mean() > 0.02:
        return
    a = np.array(im.convert('RGB')).astype('float32')
    if (_verdor(a) > 150).mean() < 0.1:
        print(f'AVÍS: {ruta} no té el fons transparent ni verd (#00FF00)')
        return
    im = Image.fromarray(_buida_verd(a), 'RGBA')
    im.thumbnail((1400, 1400), Image.LANCZOS)
    im.save(ruta, optimize=True)
    print(f'Preparat: {ruta}')


def prepara(ruta):
    """Deixa el fitxer a punt. Torna una llista d'avisos (buida si tot és correcte)."""
    avisos = []
    with Image.open(ruta) as f:
        im = f.convert('RGBA')
    transparent = (np.array(im)[..., 3] < 30).mean() > 0.05
    if transparent and im.size == MIDA:
        return avisos

    if not transparent:
        rgb = im.convert('RGB')
        a = np.array(rgb).astype('float32')
        verd = _verdor(a) > 150
        if verd.mean() > 0.1:
            if a.shape[0] / a.shape[1] > 1.36:
                curta = _treu_files(a, verd)
                if curta is None:
                    avisos.append('és massa alta i no s\'ha pogut retallar: queda deformada')
                else:
                    a = curta
            im = Image.fromarray(_buida_verd(a), 'RGBA')
        else:
            buida = _buida_negre(rgb)
            if buida is None:
                avisos.append('no té cap part transparent ni verda (#00FF00): taparà la foto')
            else:
                im = buida
    if abs(im.size[1] / im.size[0] - MIDA[1] / MIDA[0]) > 0.02:
        avisos.append(f'fa {im.size[0]}x{im.size[1]}, que no és la proporció 3:4')
    if im.size != MIDA:
        im = im.resize(MIDA, Image.LANCZOS)
    im.save(ruta, optimize=True)
    print(f'Preparada: {ruta}')
    return avisos
