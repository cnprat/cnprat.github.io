"""Galeria: prepara les fotos i vídeos de imatges/galeria/ i genera galeria/galeria.js.

Ho executa sola la GitHub Action .github/workflows/galeria.yml cada cop que es puja alguna cosa a
imatges/galeria/ (per exemple des de Pages CMS). També es pot executar a l'ordinador:
    python .github/scripts/galeria.py          (des de l'arrel de la web)

Per a cada foto o vídeo nou:
  1. Llegeix la DATA en què es va fer, abans de treure les metadades:
       foto  -> EXIF (data de la presa)          vídeo -> creation_time del fitxer
       si no n'hi ha -> el nom del fitxer (PXL_20261120_171728590.jpg, WhatsApp Image 2026-09-20 at ...)
       si tampoc     -> el dia que es va pujar a GitHub (o la data del fitxer, a l'ordinador)
  2. Foto: la gira segons l'EXIF, la redueix a 1920 px, la desa en JPG sense metadades (sense GPS)
     i en fa una miniatura WebP per al mosaic (imatges/galeria-mini/).
     Vídeo: el converteix a MP4 H.264 de 1280 px com a màxim (es veu a tots els navegadors i pesa
     poc), sense metadades, i en treu una imatge de portada per al mosaic.
  3. Ho apunta a galeria/galeria.json, que guarda la data de cada element.

CORREGIR UNA DATA: a Pages CMS, "Galeria: corregir dates" (fitxer galeria/correccions.json):
es tria la foto o el vídeo i la data bona. Aquesta data mana sobre la que s'ha detectat.

A més, la galeria mostra (sense copiar-les) les fotos de les NOTÍCIES, amb la data de cada notícia,
i les de la pàgina HISTÒRIA, amb la data aproximada de galeria/historia.json. D'aquestes només se'n fa
la miniatura.

AMAGAR FOTOS: des del mode neteja de la galeria (galeria.html?edita, amb un token de GitHub), que
desa galeria/amagades.json (una foto per línia; també es pot editar a Pages CMS, "Galeria: amagar fotos").
No surten a la galeria, però continuen a la notícia o a Història, i a galeria.json (per no haver-les
de tornar a processar si es tornen a mostrar). A galeria.js van a part ("amagades") per al mode neteja.

Al final genera galeria/galeria.js, que és el que llegeix la web.
"""
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata

from PIL import Image, ImageOps

ARREL = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
CARPETA = os.path.join(ARREL, 'imatges', 'galeria')
MINI = os.path.join(ARREL, 'imatges', 'galeria-mini')
DADES = os.path.join(ARREL, 'galeria')
MANIFEST = os.path.join(DADES, 'galeria.json')
CORRECCIONS = os.path.join(DADES, 'correccions.json')
HISTORIA = os.path.join(DADES, 'historia.json')
AMAGADES = os.path.join(DADES, 'amagades.json')
NOTICIES = os.path.join(ARREL, 'noticies')
SORTIDA_JS = os.path.join(DADES, 'galeria.js')

FOTO_COSTAT = 1920          # costat llarg de la foto ampliada
MINI_ALT, MINI_AMPLE = 360, 800    # miniatura del mosaic (es mostra a ~230 px d'alt; prou per a pantalles retina sense pesar massa)
VIDEO_COSTAT = 1280
FOTOS = {'.jpg', '.jpeg', '.png', '.webp'}
VIDEOS = {'.mp4', '.mov', '.m4v', '.webm', '.3gp'}


# ---------- utilitats ----------

def nom_segur(nom, ext):
    """'WhatsApp Image 2026-09-20 at 20.25.56.jpeg' -> 'whatsapp-image-2026-09-20-at-20-25-56.jpg'"""
    base = unicodedata.normalize('NFKD', os.path.splitext(nom)[0]).encode('ascii', 'ignore').decode()
    base = re.sub(r'[^a-z0-9]+', '-', base.lower()).strip('-') or 'element'
    return base + ext


def lliure(nom, actual):
    """Evita trepitjar un altre fitxer amb el mateix nom."""
    base, ext = os.path.splitext(nom)
    i = 2
    while os.path.exists(os.path.join(CARPETA, nom)) and nom.lower() != actual.lower():   # Windows no distingeix majúscules
        nom = f'{base}-{i}{ext}'
        i += 1
    return nom


def hora_espanya(utc):
    """UTC -> hora peninsular (CET/CEST), sense dependre de tzdata."""
    any_ = utc.year
    ultim_diumenge = lambda mes: max(d for d in (dt.datetime(any_, mes, 31 - k) for k in range(7)) if d.weekday() == 6)
    inici, fi = ultim_diumenge(3).replace(hour=1), ultim_diumenge(10).replace(hour=1)
    return utc + dt.timedelta(hours=2 if inici <= utc < fi else 1)


def valida(d):
    # Rellotge de càmera sense configurar (1 de gener a les 00:00) o dates impossibles
    if not d or d.year < 1990 or d > dt.datetime.now() + dt.timedelta(days=2):
        return None
    if (d.month, d.day, d.hour, d.minute, d.second) == (1, 1, 0, 0, 0):
        return None
    return d


def data_exif(im):
    ex = im.getexif()
    if not ex:
        return None
    txt = ex.get_ifd(0x8769).get(36867) or ex.get(306)
    try:
        return valida(dt.datetime.strptime(str(txt).strip()[:19], '%Y:%m:%d %H:%M:%S'))
    except ValueError:
        return None


PATRONS_NOM = [
    # PXL_20261120_171728590 (hora UTC), IMG_20260920_203012, VID_..., 20260920_203012
    (re.compile(r'(?:pxl|img|vid|mvimg)?[_-]?(20\d{2})(\d{2})(\d{2})[_-](\d{2})(\d{2})(\d{2})', re.I), 'pxl'),
    # WhatsApp Image 2026-09-20 at 20.25.56 / whatsapp-image-2026-09-20-at-20-25-56
    (re.compile(r'(20\d{2})-(\d{2})-(\d{2})[ _-]+at[ _-]+(\d{2})[.\-](\d{2})[.\-](\d{2})', re.I), 'local'),
    (re.compile(r'(20\d{2})-(\d{2})-(\d{2})'), 'local'),
]


def data_nom(nom):
    for patro, tipus in PATRONS_NOM:
        m = patro.search(nom)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        if len(g) == 3:
            g += [12, 0, 0]            # només el dia: migdia
        try:
            d = dt.datetime(*g)
        except ValueError:
            continue
        if tipus == 'pxl' and nom.lower().startswith('pxl'):
            d = hora_espanya(d)        # els noms del Pixel van en hora UTC
        return valida(d)
    return None


def data_instagram(nom):
    """Importades d'Instagram (instagram.py): mana la data de publicació, que és al nom."""
    return data_nom(nom) if re.match(r'ig-20\d{2}-\d{2}-\d{2}-', nom) else None


def data_pujada(ruta):
    """Dia que el fitxer es va pujar al repositori (a GitHub) o, si no, la data del fitxer."""
    try:
        r = subprocess.run(['git', 'log', '--diff-filter=A', '--format=%aI', '-1', '--', ruta],
                           cwd=ARREL, capture_output=True, text=True, timeout=30)
        if r.stdout.strip():
            return dt.datetime.fromisoformat(r.stdout.strip()).replace(tzinfo=None), 'pujada'
    except Exception:
        pass
    return dt.datetime.fromtimestamp(os.path.getmtime(ruta)), 'fitxer'


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which('ffmpeg')


def info_video(ffmpeg, ruta):
    r = subprocess.run([ffmpeg, '-hide_banner', '-i', ruta], capture_output=True, text=True, encoding='utf-8', errors='replace')
    txt = r.stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', txt)
    durada = int(dur.group(1)) * 3600 + int(dur.group(2)) * 60 + float(dur.group(3)) if dur else 0
    cre = re.search(r'creation_time\s*:\s*(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})', txt)
    data = None
    if cre:
        data = valida(hora_espanya(dt.datetime.fromisoformat(f'{cre.group(1)}T{cre.group(2)}')))
    return durada, data


def desa_mini(im, nom_mini):
    im = im.copy()
    im.thumbnail((MINI_AMPLE, MINI_ALT), Image.LANCZOS)
    desti = os.path.join(MINI, nom_mini)
    os.makedirs(os.path.dirname(desti), exist_ok=True)
    im.save(desti, 'WEBP', quality=70, method=6)


def portada_video(ffmpeg, ruta, durada):
    """Un fotograma a l'1 s (o el primer, si el vídeo és molt curt), com a imatge PIL."""
    temp = ruta + '.portada.png'
    subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-ss', '1' if durada > 2 else '0',
                    '-i', ruta, '-frames:v', '1', temp], check=True)
    with Image.open(temp) as im:
        im = im.convert('RGB')
    os.remove(temp)
    return im


def refa_mini(e, ffmpeg_fn):
    """Torna a fer la miniatura d'un element ja processat (sense tornar a comprimir la foto o el vídeo)."""
    ruta = os.path.join(CARPETA, e['fitxer'])
    if e['tipus'] == 'video':
        im = portada_video(ffmpeg_fn(), ruta, e.get('durada', 0))
    else:
        with Image.open(ruta) as im:
            im = a_rgb(im)
    desa_mini(im, e['mini'])


def a_rgb(im):
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        fons = Image.new('RGB', im.size, 'white')
        fons.paste(im, mask=im.split()[-1])
        return fons
    return im.convert('RGB')


# ---------- processament ----------

def processa_foto(nom, previ):
    ruta = os.path.join(CARPETA, nom)
    with Image.open(ruta) as im:
        data, origen = (previ.get('data'), previ.get('origen')) if previ else (None, None)
        if not data:
            d, origen = data_instagram(nom), 'nom'
            if not d:
                d, origen = data_exif(im), 'exif'
            if not d:
                d, origen = data_nom(nom), 'nom'
            if not d:
                d, origen = data_pujada(ruta)
            data = d.isoformat(timespec='seconds')
        im = a_rgb(ImageOps.exif_transpose(im))
    im.thumbnail((FOTO_COSTAT, FOTO_COSTAT), Image.LANCZOS)
    final = lliure(nom_segur(nom, '.jpg'), nom)
    temp = os.path.join(CARPETA, final + '.tmp')
    im.save(temp, 'JPEG', quality=82, optimize=True, progressive=True)   # sense exif=: sense metadades
    if final != nom:
        os.remove(ruta)
    os.replace(temp, os.path.join(CARPETA, final))
    mini = os.path.splitext(final)[0] + '.webp'
    desa_mini(im, mini)
    return {'fitxer': final, 'mini': mini, 'tipus': 'foto', 'w': im.width, 'h': im.height,
            'data': data, 'origen': origen, 'bytes': os.path.getsize(os.path.join(CARPETA, final))}


def processa_video(nom, previ, ffmpeg):
    ruta = os.path.join(CARPETA, nom)
    durada, d = info_video(ffmpeg, ruta)
    data, origen = (previ.get('data'), previ.get('origen')) if previ else (None, None)
    if not data:
        origen = 'video'
        if data_instagram(nom):
            d, origen = data_instagram(nom), 'nom'
        if not d:
            d, origen = data_nom(nom), 'nom'
        if not d:
            d, origen = data_pujada(ruta)
        data = d.isoformat(timespec='seconds')
    final = lliure(nom_segur(nom, '.mp4'), nom)
    temp = os.path.join(CARPETA, final + '.tmp.mp4')
    escala = (f"scale='if(gte(iw,ih),min({VIDEO_COSTAT},iw),-2)':'if(gte(iw,ih),-2,min({VIDEO_COSTAT},ih))'")
    subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-i', ruta,
                    '-vf', escala, '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-maxrate', '1400k', '-bufsize', '2800k', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', '-map_metadata', '-1',
                    temp], check=True)
    os.remove(ruta)
    os.replace(temp, os.path.join(CARPETA, final))
    im = portada_video(ffmpeg, os.path.join(CARPETA, final), durada)
    mini = os.path.splitext(final)[0] + '.webp'
    desa_mini(im, mini)
    w, h = im.size
    return {'fitxer': final, 'mini': mini, 'tipus': 'video', 'w': w, 'h': h, 'durada': round(durada),
            'data': data, 'origen': origen, 'bytes': os.path.getsize(os.path.join(CARPETA, final))}


def aplica_correccions(elements):
    """Dates corregides des de Pages CMS (galeria/correccions.json):
    {"correccions": [{"element": "/imatges/galeria/foto.jpg", "data": "2026-09-26"}]}"""
    if not os.path.exists(CORRECCIONS):
        return
    with open(CORRECCIONS, encoding='utf-8') as f:
        correccions = (json.load(f) or {}).get('correccions') or []
    per_nom = {}
    for c in correccions:
        c = c or {}
        nom = os.path.basename(str(c.get('element') or ''))
        data = str(c.get('data') or '')
        m = re.match(r'(\d{4})-(\d{2})-(\d{2})', data)
        m2 = re.match(r'(\d{2})/(\d{2})/(\d{4})', data)
        if m:
            any_, mes, dia = m.groups()
        elif m2:
            dia, mes, any_ = m2.groups()
        else:
            continue
        if nom:
            per_nom[nom] = f'{any_}-{mes}-{dia}T12:00:00'
    propis = [e for e in elements if e.get('fitxer')]
    for e in propis:
        nova = per_nom.get(e['fitxer'])
        if nova and e['data'] != nova:
            print(f"  [DATA CORREGIDA] {e['fitxer']}: {e['data']} -> {nova}")
            e['data'], e['origen'] = nova, 'correccio'
    for nom in sorted(set(per_nom) - {e['fitxer'] for e in propis}):
        print(f'  [AVÍS] correccions.json: no hi ha cap element {nom} a la galeria')


def llegeix_amagades():
    """Rutes de les fotos que no han de sortir a la galeria (galeria/amagades.json):
    {"fotos": "imatges/noticies/x.jpg\\nimatges/galeria/y.jpg"}. Accepta també adreces senceres
    (https://.../imatges/...) i línies amb text darrere la ruta."""
    if not os.path.exists(AMAGADES):
        return set()
    with open(AMAGADES, encoding='utf-8-sig') as f:
        fotos = (json.load(f) or {}).get('fotos') or ''
    if isinstance(fotos, list):
        fotos = '\n'.join(str(x) for x in fotos)
    rutes = set()
    for linia in str(fotos).splitlines():
        m = re.search(r'imatges/[^\s?#"]+', linia.strip())
        if m:
            rutes.add(m.group(0))
    return rutes


# ---------- fotos de les notícies i de la pàgina Història ----------

def data_noticia(text, fitxer):
    """Com js/noticies.js: 'DD/MM/AAAA', 'DD/MM/AA' o 'AAAA-MM-DD'; si no, la del nom del fitxer."""
    t = str(text or '').strip()
    m = re.match(r'^(\d{1,2})/(\d{1,2})/(\d{2}|\d{4})$', t)
    if m:
        a = int(m.group(3))
        return dt.datetime(2000 + a if a < 100 else a, int(m.group(2)), int(m.group(1)), 12)
    m = re.match(r'^(\d{4})-(\d{2})-(\d{2})', t)
    if m:
        return dt.datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)), 12)
    m = re.match(r'^(\d{4})(\d{2})(\d{2})', fitxer)
    return dt.datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)), 12) if m else None


def fonts_externes():
    """Llista de (ruta, dades) de les fotos de notícies i d'Història, i els títols de les notícies."""
    fonts, titols, vistes = [], {}, set()
    if os.path.isdir(NOTICIES):
        for f in sorted(os.listdir(NOTICIES)):
            if not re.match(r'^\d{8}-.+\.json$', f, re.I):
                continue
            try:
                with open(os.path.join(NOTICIES, f), encoding='utf-8-sig') as fh:
                    n = json.load(fh)
            except Exception as err:
                print(f'  [AVÍS] {f}: {err}')
                continue
            data = data_noticia(n.get('fecha') or n.get('data'), f)
            # "Fotos a la galeria" desmarcat a Pages CMS (si no hi és, com les notícies d'abans: sí)
            if not data or n.get('a_la_galeria') is False:
                continue
            id_ = f[:-5]
            imatges = [n.get('imagen')] + list(n.get('galeria') or [])
            for k in ('contenido', 'contenido_es', 'contenido_en'):
                imatges += re.findall(r'<img[^>]+src="([^"]+)"', n.get(k) or '')
            usades = 0
            for src in imatges:
                if not src or re.match(r'^(https?:)?//', src):
                    continue
                ruta = src.lstrip('./').lstrip('/')
                # Només fotos de notícies (no el logo ni altres imatges de la web)
                if not ruta.startswith('imatges/noticies/') or ruta in vistes or not os.path.isfile(os.path.join(ARREL, ruta)):
                    continue
                vistes.add(ruta)
                usades += 1
                fonts.append((ruta, {'seccio': 'noticia', 'n': id_, 'data': data.isoformat(timespec='seconds'),
                                     **({'precisio': 'any'} if n.get('nomes_any') is True else {})}))
            if usades:
                titols[id_] = {k: n[c] for k, c in (('t', 'titulo'), ('t_es', 'titulo_es'), ('t_en', 'titulo_en'))
                               if (n.get(c) or '').strip()}
    if os.path.exists(HISTORIA):
        with open(HISTORIA, encoding='utf-8') as fh:
            for h in (json.load(fh) or {}).get('fotos') or []:
                ruta = str(h.get('imatge') or '').lstrip('./').lstrip('/')
                m = re.match(r'^(\d{4})(?:-(\d{2}))?', str(h.get('data') or ''))
                if not ruta or not m or ruta in vistes or not os.path.isfile(os.path.join(ARREL, ruta)):
                    print(f'  [AVÍS] historia.json: no es troba la foto o la data de {ruta or h}')
                    continue
                vistes.add(ruta)
                d = {'seccio': 'historia', 'data': f'{m.group(1)}-{m.group(2) or "01"}-01T00:00:00'}
                if not m.group(2):
                    d['precisio'] = 'any'
                d.update({k: h[k] for k in ('text', 'text_es', 'text_en') if h.get(k)})
                fonts.append((ruta, d))
    return fonts, titols


def element_extern(ruta, dades, previ):
    """Miniatura i mida d'una foto que és en una altra carpeta (no es toca l'original)."""
    absoluta = os.path.join(ARREL, ruta)
    carpeta, rel = ruta.split('/', 2)[1], ruta.split('/', 2)[2] if ruta.count('/') >= 2 else ruta
    mini = carpeta + '/' + nom_segur(rel.replace('/', '-'), '.webp')
    mida = os.path.getsize(absoluta)
    if previ and previ.get('bytes') == mida and previ.get('mini') == mini and os.path.exists(os.path.join(MINI, mini)):
        w, h = previ['w'], previ['h']
        nou = False
    else:
        with Image.open(absoluta) as im:
            im = a_rgb(ImageOps.exif_transpose(im))
        desa_mini(im, mini)
        w, h = im.size
        nou = True
    return {'src': ruta, 'mini': mini, 'tipus': 'foto', 'w': w, 'h': h, **dades, 'bytes': mida}, nou


def main():
    os.makedirs(CARPETA, exist_ok=True)
    os.makedirs(DADES, exist_ok=True)
    anteriors, anteriors_ext = {}, {}
    if os.path.exists(MANIFEST):
        with open(MANIFEST, encoding='utf-8') as f:
            for e in json.load(f):
                if e.get('fitxer'):
                    anteriors[e['fitxer']] = e
                elif e.get('src'):
                    anteriors_ext[e['src']] = e
    ffmpeg = None

    def cal_ffmpeg():
        nonlocal ffmpeg
        ffmpeg = ffmpeg or ffmpeg_exe()
        if not ffmpeg:
            raise RuntimeError('cal ffmpeg per processar vídeos (pip install imageio-ffmpeg)')
        return ffmpeg

    # 1. Fotos i vídeos propis (imatges/galeria/)
    elements, canvis = [], 0
    for nom in sorted(os.listdir(CARPETA)):
        ruta = os.path.join(CARPETA, nom)
        ext = os.path.splitext(nom)[1].lower()
        if not os.path.isfile(ruta) or nom.startswith('.') or '.tmp' in nom or '.portada' in nom:
            continue
        previ = anteriors.get(nom)
        try:
            # Ja processat i sense canvis: es conserva (si falta la miniatura, només es refà aquesta)
            if previ and previ.get('bytes') == os.path.getsize(ruta):
                if not os.path.exists(os.path.join(MINI, previ.get('mini', ''))):
                    refa_mini(previ, cal_ffmpeg)
                    print(f'  [MINIATURA] {nom}')
                elements.append(previ)
                continue
            if ext in FOTOS:
                e = processa_foto(nom, previ)
            elif ext in VIDEOS:
                e = processa_video(nom, previ, cal_ffmpeg())
            else:
                print(f'  [IGNORAT] {nom}: format no admès (fotos JPG/PNG/WebP, vídeos MP4/MOV)')
                continue
        except Exception as err:
            print(f'  [ERROR] {nom}: {err}')
            continue
        canvis += 1
        print(f"  [OK] {nom} -> {e['fitxer']} ({e['tipus']}, {e['data']}, data de: {e['origen']})")
        elements.append(e)
    aplica_correccions(elements)

    # 2. Fotos de les notícies i d'Història (només miniatura)
    fonts, titols = fonts_externes()
    noves_ext = 0
    for ruta, dades in fonts:
        try:
            e, nou = element_extern(ruta, dades, anteriors_ext.get(ruta))
        except Exception as err:
            print(f'  [ERROR] {ruta}: {err}')
            continue
        noves_ext += nou
        elements.append(e)

    # Miniatures òrfenes (de fotos esborrades)
    usades = {e['mini'] for e in elements}
    if os.path.isdir(MINI):
        for arrel, carpetes, fitxers in os.walk(MINI, topdown=False):
            for nom in fitxers:
                rel = os.path.relpath(os.path.join(arrel, nom), MINI).replace(os.sep, '/')
                if rel not in usades:
                    os.remove(os.path.join(arrel, nom))
                    print(f'  [ESBORRADA] miniatura {rel}')
            if arrel != MINI and not os.listdir(arrel):
                os.rmdir(arrel)

    elements.sort(key=lambda e: (e['data'], e.get('fitxer') or e.get('src')), reverse=True)
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(elements, f, ensure_ascii=False, indent=1)
        f.write('\n')

    camps = ('fitxer', 'src', 'mini', 'tipus', 'w', 'h', 'data', 'durada', 'precisio', 'seccio', 'n', 'text', 'text_es', 'text_en')
    amagades = llegeix_amagades()
    ruta_de = lambda e: e.get('src') or 'imatges/galeria/' + e['fitxer']
    visibles = [e for e in elements if ruta_de(e) not in amagades]
    for r in sorted(amagades - {ruta_de(e) for e in elements}):
        print(f'  [AVÍS] amagades.json: no hi ha cap foto {r} a la galeria')
    public = [{k: e[k] for k in camps if k in e} for e in visibles]
    # Les amagades també hi van (a part), perquè el mode neteja les pugui tornar a mostrar
    amagats = [{k: e[k] for k in camps if k in e} for e in elements if ruta_de(e) in amagades]
    js = ('/* FITXER GENERAT AUTOMATICAMENT per .github/scripts/galeria.py. No l\'editis: '
          'per corregir una data, galeria/correccions.json (Pages CMS) o galeria/historia.json. */\n'
          'window.GALERIA = ' + json.dumps({'elements': public, 'amagades': amagats, 'noticies': titols},
                                            ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(SORTIDA_JS, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js)
    propis = [e for e in elements if e.get('fitxer')]
    fotos = sum(e['tipus'] == 'foto' for e in propis)
    print(f'{canvis} element(s) nou(s). Galeria: {fotos} foto(s) i {len(propis) - fotos} vídeo(s) propis, '
          f'{sum(e.get("seccio") == "noticia" for e in elements)} de notícies i {sum(e.get("seccio") == "historia" for e in elements)} '
          f"d'Història ({noves_ext} miniatura(es) noves). Amagades: {len(elements) - len(visibles)}.")


if __name__ == '__main__':
    main()
