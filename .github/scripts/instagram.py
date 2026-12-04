"""Instagram -> notícies: importa les publicacions d'Instagram que porten una de les etiquetes del club.

Ho executa sola la GitHub Action .github/workflows/instagram.yml (cada mitja hora). Per a cada
publicació nova que porta al text una de les etiquetes de instagram/config.json:
  - descarrega les fotos a imatges/noticies/instagram/ (dels vídeos, la portada);
  - crea la notícia noticies/AAAAMMDD-titol.json (títol = primera línia del text);
  - l'apunta a instagram/importades.json, perquè no es torni a importar mai més
    (tampoc si després s'esborra la notícia de la web).

Etiquetes (es poden canviar a instagram/config.json):
  etiqueta_amb_galeria   notícia + les fotos surten també a la Galeria
  etiqueta_sense_galeria només la notícia (si una publicació porta totes dues, guanya aquesta)

Necessita el secret INSTAGRAM_TOKEN del repositori. Instruccions: noticies/COM-PUBLICAR.md, punt 6.

Proves a l'ordinador sense token ni Internet:
    python .github/scripts/instagram.py --prova fitxer.json
on fitxer.json és una llista de publicacions com les que retorna l'API: només mostra què faria.
"""
import html
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, tzinfo
from zoneinfo import ZoneInfo

ARREL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CONFIG = os.path.join(ARREL, 'instagram', 'config.json')
IMPORTADES = os.path.join(ARREL, 'instagram', 'importades.json')
NOTICIES = os.path.join(ARREL, 'noticies')
FOTOS = os.path.join(ARREL, 'imatges', 'noticies', 'instagram')
FOTOS_WEB = '/imatges/noticies/instagram/'
try:
    ZONA = ZoneInfo('Europe/Madrid')
except Exception:   # Windows sense el paquet tzdata: horari d'hivern/estiu europeu calculat a mà
    class _Madrid(tzinfo):
        def utcoffset(self, dt):
            def diumenge(mes):   # últim diumenge del mes, a les 01:00 UTC
                d = datetime(dt.year, mes, 31)
                return d - timedelta(days=(d.weekday() + 1) % 7, hours=-1)
            u = dt.replace(tzinfo=None) - timedelta(hours=1)
            return timedelta(hours=2 if diumenge(3) <= u < diumenge(10) else 1)
        dst = lambda self, dt: None
        tzname = lambda self, dt: 'Europe/Madrid'
        def fromutc(self, dt):
            return dt + self.utcoffset(dt + timedelta(hours=1))
    ZONA = _Madrid()
CAMPS = ('id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,'
         'children{media_type,media_url,thumbnail_url}')
TITOL_MAX = 90


# ---------------------------------------------------------------- text

def etiquetes_de(text):
    return {e.lower() for e in re.findall(r'#([\w]+)', text or '')}


def treu_etiquetes(text, etiquetes):
    """Treu les etiquetes del club i les línies finals que només són etiquetes."""
    for e in etiquetes:
        text = re.sub(r'[ \t]*#' + re.escape(e) + r'(?!\w)', '', text, flags=re.IGNORECASE)
    linies = text.strip().split('\n')
    while linies and (not linies[-1].strip()
                      or re.fullmatch(r'(\s*[#@][\w.]+)+\s*[.·]*\s*', linies[-1])):
        linies.pop()
    return '\n'.join(linies).strip()


def sense_emojis(text):
    net = ''.join(c for c in text
                  if unicodedata.category(c) not in ('So', 'Cs', 'Co', 'Sk')
                  and c not in '‍️︎⃣')
    return re.sub(r'\s{2,}', ' ', net).strip(' -–—:·|')


def retalla(text, maxim):
    if len(text) <= maxim:
        return text
    tall = text[:maxim].rsplit(' ', 1)[0].rstrip(' ,;:-–—')
    return tall + '…'


def titol_i_cos(text):
    """Títol = primera línia (o primera frase si és molt llarga). Cos = la resta.
    Si el títol s'ha hagut d'escurçar, el cos porta el text sencer perquè no es perdi res."""
    linies = text.split('\n')
    primera = linies[0].strip()
    resta = '\n'.join(linies[1:]).strip()
    titol = sense_emojis(primera)
    if len(titol) > TITOL_MAX:
        frase = re.split(r'(?<=[.!?])\s', titol, maxsplit=1)[0]
        titol = retalla(frase, TITOL_MAX).rstrip('.')
        return titol, text.strip()
    return titol.rstrip('.'), resta


def a_html(text):
    """Text d'Instagram -> HTML: línia en blanc = paràgraf nou, salt de línia = <br>, enllaços actius."""
    paragrafs = [p.strip() for p in re.split(r'\n\s*\n', text) if p.strip()]
    sortida = []
    for p in paragrafs:
        p = html.escape(p, quote=False)
        p = re.sub(r'(https?://[^\s<]+[^\s<.,;:!?)])',
                   lambda m: f'<a href="{m.group(1)}">{m.group(1)}</a>', p)
        sortida.append('<p>' + p.replace('\n', '<br>') + '</p>')
    return ''.join(sortida)


def slug(text, maxim=60):
    t = unicodedata.normalize('NFKD', text.lower())
    t = ''.join(c for c in t if not unicodedata.combining(c))
    t = re.sub(r'[^a-z0-9]+', '-', t).strip('-')
    if len(t) > maxim:
        t = t[:maxim].rsplit('-', 1)[0]
    return t or 'instagram'


# ---------------------------------------------------------------- API

def demana(url):
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        cos = e.read().decode('utf-8', 'replace')
        try:
            missatge = json.loads(cos)['error']['message']
        except (ValueError, KeyError, TypeError):
            missatge = cos[:300]
        raise RuntimeError(f'HTTP {e.code}: {missatge}') from None


def publicacions(token, compte, quantes):
    """Últimes publicacions del compte. El token del 'inici de sessió unificat' de Meta funciona amb
    graph.facebook.com/<id del compte>; un token d'"inici de sessió amb Instagram", amb
    graph.instagram.com/me. Es proven tots dos."""
    params = urllib.parse.urlencode({'fields': CAMPS, 'limit': quantes, 'access_token': token})
    errors = []
    for base in (f'https://graph.facebook.com/{compte}/media', 'https://graph.instagram.com/me/media'):
        try:
            return demana(f'{base}?{params}').get('data', [])
        except RuntimeError as e:
            errors.append(f'{base.split("/")[2]}: {e}')
    raise RuntimeError('No es poden llegir les publicacions d\'Instagram.\n  ' + '\n  '.join(errors)
                       + '\nSi el token ha caducat o s\'ha revocat, genera\'n un de nou i desa\'l al secret '
                         'INSTAGRAM_TOKEN (noticies/COM-PUBLICAR.md, punt 6).')


def fotos_de(p):
    """URL de les imatges d'una publicació, en ordre. Dels vídeos, la portada."""
    elements = (p.get('children') or {}).get('data') or [p]
    urls = []
    for e in elements:
        url = e.get('thumbnail_url') if e.get('media_type') == 'VIDEO' else e.get('media_url')
        if url:
            urls.append(url)
    return urls


def descarrega(url, desti_sense_ext):
    with urllib.request.urlopen(url, timeout=120) as r:
        tipus = r.headers.get('Content-Type', '')
        dades = r.read()
    ext = '.png' if 'png' in tipus else '.webp' if 'webp' in tipus else '.jpg'
    with open(desti_sense_ext + ext, 'wb') as f:
        f.write(dades)
    return os.path.basename(desti_sense_ext + ext)


# ---------------------------------------------------------------- notícia

def prepara(p, config):
    """Decideix si una publicació s'importa i com. Retorna None si no porta cap etiqueta del club."""
    amb = config['etiqueta_amb_galeria'].lstrip('#').lower()
    sense = config['etiqueta_sense_galeria'].lstrip('#').lower()
    text = p.get('caption') or ''
    tags = etiquetes_de(text)
    if not tags & {amb, sense}:
        return None
    net = treu_etiquetes(text, [amb, sense])
    titol, cos = titol_i_cos(net) if net else ('', '')
    data = datetime.strptime(p['timestamp'], '%Y-%m-%dT%H:%M:%S%z').astimezone(ZONA)
    if not titol:
        titol = 'Publicació del ' + data.strftime('%d/%m/%Y')
    return {
        'data': data,
        'titol': titol,
        'contingut': a_html(cos),
        'a_la_galeria': sense not in tags,
        'fotos': fotos_de(p),
        'enllac': p.get('permalink', ''),
    }


def nom_lliure(base):
    nom, n = base, 2
    while os.path.exists(os.path.join(NOTICIES, nom + '.json')):
        nom, n = f'{base}-{n}', n + 1
    return nom


def crea_noticia(p, info, provar=False):
    nom = nom_lliure(info['data'].strftime('%Y%m%d') + '-' + slug(info['titol']))
    fotos = []
    for i, url in enumerate(info['fotos'], 1):
        if provar:
            fotos.append(f'{FOTOS_WEB}{nom}-{i}.jpg')
        else:
            os.makedirs(FOTOS, exist_ok=True)
            fotos.append(FOTOS_WEB + descarrega(url, os.path.join(FOTOS, f'{nom}-{i}')))
    noticia = {
        'titulo': info['titol'],
        'fecha': info['data'].strftime('%d/%m/%Y'),
        'a_la_galeria': info['a_la_galeria'],
        'imagen_miniatura': '',
        'imagen': fotos[0] if fotos else '',
        'galeria': fotos[1:],
        'contenido': info['contingut'],
        'instagram': info['enllac'],
    }
    if not noticia['contenido'] and not noticia['imagen']:
        print(f'  [SALTADA] {info["enllac"]}: no té ni text ni fotos')
        return None
    text = json.dumps(noticia, ensure_ascii=False, indent=2) + '\n'
    if provar:
        print(f'--- noticies/{nom}.json\n{text}')
    else:
        with open(os.path.join(NOTICIES, nom + '.json'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    return f'noticies/{nom}.json'


def llegeix(ruta, defecte):
    try:
        with open(ruta, encoding='utf-8-sig') as f:
            return json.load(f)
    except FileNotFoundError:
        return defecte


def main():
    config = llegeix(CONFIG, None)
    if not config:
        sys.exit(f'Falta {CONFIG}')

    if len(sys.argv) == 3 and sys.argv[1] == '--prova':
        for p in llegeix(sys.argv[2], []):
            info = prepara(p, config)
            if info:
                crea_noticia(p, info, provar=True)
            else:
                print(f'  [sense etiqueta] {p.get("permalink", p.get("id"))}')
        return

    token = os.environ.get('INSTAGRAM_TOKEN', '').strip()
    if not token:
        sys.exit('Falta el secret INSTAGRAM_TOKEN (noticies/COM-PUBLICAR.md, punt 6).')

    registre = llegeix(IMPORTADES, {})
    importades = registre.setdefault('importades', {})
    try:
        llista = publicacions(token, config['compte'], config.get('publicacions_a_mirar', 30))
    except RuntimeError as e:
        sys.exit(str(e))

    noves = 0
    for p in reversed(llista):   # de la més antiga a la més nova
        if p['id'] in importades:
            continue
        info = prepara(p, config)
        if not info:
            continue
        fitxer = crea_noticia(p, info)
        importades[p['id']] = {'publicacio': info['enllac'], 'noticia': fitxer or '(saltada)'}
        noves += 1
        if fitxer:
            galeria = 'amb galeria' if info['a_la_galeria'] else 'sense galeria'
            print(f'  [NOVA] {fitxer} ({len(info["fotos"])} foto/es, {galeria}) <- {info["enllac"]}')

    if noves:
        with open(IMPORTADES, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(registre, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print(f'{len(llista)} publicacions mirades, {noves} importades.')
    out = os.environ.get('GITHUB_OUTPUT')
    if out:
        with open(out, 'a') as f:
            f.write(f'noves={noves}\n')


if __name__ == '__main__':
    main()
