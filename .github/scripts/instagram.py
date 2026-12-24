"""Instagram -> web: importa publicacions d'Instagram del club com a notícies o només a la galeria.

Ho executa sola la GitHub Action .github/workflows/instagram.yml: cada mitja hora i cada cop que
algú desa "Importar d'Instagram" a Pages CMS. Hi ha dues maneres de triar què s'importa:

  1. ENLLAÇ: les publicacions enganxades a instagram/importar.json (Pages CMS, "Importar d'Instagram"),
     amb el camp "desti" (noticia-galeria, noticia o galeria). Les que s'importen se'n treuen; les que no es troben s'hi queden
     amb el motiu al camp "resultat".
  2. ETIQUETA: les publicacions recents que porten al text una de les etiquetes de instagram/config.json.

Si va NOMÉS A LA GALERIA, no es crea cap notícia: es descarreguen les fotos i els vídeos sencers a
imatges/galeria/ig-AAAA-MM-DD-codi-N.jpg|mp4 i "Actualitzar galeria" (galeria.py) fa la resta.

Per a cada publicació que ha de ser notícia:
  - descarrega les fotos a imatges/noticies/instagram/ (dels vídeos, la portada);
  - crea la notícia noticies/AAAAMMDD-titol.json (títol = primera línia del text);
  - l'apunta a instagram/importades.json, perquè l'etiqueta no la torni a importar mai més
    (tampoc si després s'esborra la notícia de la web). Per enllaç sí que es pot tornar a importar
    si la notícia s'ha esborrat.

Etiquetes (es poden canviar a instagram/config.json):
  etiqueta_amb_galeria   notícia + les fotos surten també a la Galeria
  etiqueta_sense_galeria només la notícia (si una publicació porta totes dues, guanya aquesta)
  etiqueta_nomes_galeria només fotos i vídeos a la galeria (si també en porta una de notícia, guanya la notícia)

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
PER_IMPORTAR = os.path.join(ARREL, 'instagram', 'importar.json')
MAX_PER_ENLLAC = 500   # publicacions que es miren, com a màxim, per trobar un enllaç
IMPORTADES = os.path.join(ARREL, 'instagram', 'importades.json')
NOTICIES = os.path.join(ARREL, 'noticies')
FOTOS = os.path.join(ARREL, 'imatges', 'noticies', 'instagram')
FOTOS_WEB = '/imatges/noticies/instagram/'
GALERIA = os.path.join(ARREL, 'imatges', 'galeria')
MAX_FITXER = 95 * 1024 * 1024   # GitHub no admet fitxers de més de 100 MB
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


class Publicacions:
    """Publicacions del compte, de la més nova a la més antiga, demanades a l'API a mesura que calen.
    El token del 'inici de sessió unificat' de Meta funciona amb graph.facebook.com/<id del compte>;
    un token d''inici de sessió amb Instagram', amb graph.instagram.com/me. Es proven tots dos."""

    def __init__(self, token, compte, per_pagina=30):
        params = urllib.parse.urlencode({'fields': CAMPS, 'limit': per_pagina, 'access_token': token})
        errors = []
        for base in (f'https://graph.facebook.com/{compte}/media', 'https://graph.instagram.com/me/media'):
            try:
                pagina = demana(f'{base}?{params}')
                break
            except RuntimeError as e:
                errors.append(f'{base.split("/")[2]}: {e}')
        else:
            raise RuntimeError('No es poden llegir les publicacions d\'Instagram.\n  ' + '\n  '.join(errors)
                               + '\nSi el token ha caducat o s\'ha revocat, genera\'n un de nou i desa\'l al '
                                 'secret INSTAGRAM_TOKEN (noticies/COM-PUBLICAR.md, punt 6).')
        self.llista = pagina.get('data', [])
        self.seguent = (pagina.get('paging') or {}).get('next')

    def fins_a(self, quantes):
        """Les primeres `quantes` publicacions (en demana més pàgines si cal)."""
        while len(self.llista) < quantes and self.seguent:
            pagina = demana(self.seguent)
            self.llista += pagina.get('data', [])
            self.seguent = (pagina.get('paging') or {}).get('next')
        return self.llista[:quantes]

    def busca(self, codi):
        """La publicació amb aquest codi (el de l'enllaç), o None si no és entre les MAX_PER_ENLLAC últimes."""
        i = 0
        while True:
            for p in self.llista[i:]:
                if codi_de(p.get('permalink', '')) == codi:
                    return p
            i = len(self.llista)
            if i >= MAX_PER_ENLLAC or not self.seguent:
                return None
            self.fins_a(i + 50)


def codi_de(enllac):
    """Codi d'una publicació a partir del seu enllaç: instagram.com/p/CODI/, /reel/CODI/,
    /<compte>/p/CODI/... (també accepta el codi sol)."""
    enllac = (enllac or '').strip()
    m = re.search(r'instagram\.com/(?:[\w.]+/)?(?:p|reel|reels|tv)/([\w-]+)', enllac)
    if m:
        return m.group(1)
    return enllac if re.fullmatch(r'[\w-]{5,}', enllac) else None


def fotos_de(p):
    """URL de les imatges d'una publicació, en ordre. Dels vídeos, la portada."""
    elements = (p.get('children') or {}).get('data') or [p]
    urls = []
    for e in elements:
        url = e.get('thumbnail_url') if e.get('media_type') == 'VIDEO' else e.get('media_url')
        if url:
            urls.append(url)
    return urls


class MassaGran(Exception):
    pass


def descarrega(url, desti_sense_ext, ext=None):
    with urllib.request.urlopen(url, timeout=120) as r:
        tipus = r.headers.get('Content-Type', '')
        dades = r.read(MAX_FITXER + 1)
    if len(dades) > MAX_FITXER:
        raise MassaGran()
    ext = ext or ('.png' if 'png' in tipus else '.webp' if 'webp' in tipus else '.jpg')
    with open(desti_sense_ext + ext, 'wb') as f:
        f.write(dades)
    return os.path.basename(desti_sense_ext + ext)


# ---------------------------------------------------------------- només galeria

def etiqueta_nomes_galeria(config):
    return config.get('etiqueta_nomes_galeria', '').lstrip('#').lower()


def data_de(p):
    return datetime.strptime(p['timestamp'], '%Y-%m-%dT%H:%M:%S%z').astimezone(ZONA)


def a_la_galeria(p, nomes_videos=False, saltar=(), provar=False):
    """Descarrega les fotos i els vídeos d'una publicació a imatges/galeria/. El nom porta la data de
    publicació, que és la que fa servir galeria.py. No repeteix els que ja hi són.
    `saltar`: noms (sense extensió) que no s'han de tornar a baixar encara que s'hagin esborrat.
    Retorna (noms sense extensió dels que hi són, quants de nous, problemes, si val la pena reintentar-ho)."""
    codi = re.sub(r'[^a-z0-9]+', '-', (codi_de(p.get('permalink', '')) or p['id']).lower()).strip('-')
    base = f'ig-{data_de(p):%Y-%m-%d}-{codi}'
    noms, nous, problemes, reintentar = [], 0, [], False
    for i, e in enumerate((p.get('children') or {}).get('data') or [p], 1):
        video = e.get('media_type') == 'VIDEO'
        nom = f'{base}-{i}'
        if (nomes_videos and not video) or nom in saltar:
            continue
        if any(os.path.exists(os.path.join(GALERIA, nom + x)) for x in ('.jpg', '.png', '.webp', '.mp4')):
            noms.append(nom)
            continue
        que = f'{"el vídeo" if video else "la foto"} {i}'
        if not e.get('media_url'):   # passa sobretot amb vídeos amb música amb drets d'autor
            problemes.append(f'Instagram no deixa descarregar {que} (pot ser per la música). '
                             'Puja\'l a mà a «Galeria (fotos i vídeos)».')
            continue
        if not provar:
            try:
                os.makedirs(GALERIA, exist_ok=True)
                descarrega(e['media_url'], os.path.join(GALERIA, nom), '.mp4' if video else None)
            except MassaGran:
                problemes.append(f'No s\'ha importat {que}: pesa massa (més de 95 MB).')
                continue
            except OSError as err:   # inclou els errors de xarxa (URLError, HTTPError, timeout)
                problemes.append(f'No s\'ha pogut descarregar {que} ({err}). Es tornarà a provar sol.')
                reintentar = True
                continue
        noms.append(nom)
        nous += 1
    return noms, nous, problemes, reintentar


def noticia_de(registrada):
    """La notícia (dades) feta amb una publicació, si encara existeix."""
    fitxer = (registrada or {}).get('noticia', '')
    return llegeix(os.path.join(ARREL, fitxer), None) if fitxer.startswith('noticies/') else None


# ---------------------------------------------------------------- notícia

def prepara(p, config, galeria=None):
    """Decideix si una publicació s'importa i com. Sense `galeria` (importació per etiqueta), retorna
    None si no porta cap etiqueta del club. Amb `galeria` (True/False, importació per enllaç),
    s'importa sempre i la galeria la decideix la casella."""
    amb = config['etiqueta_amb_galeria'].lstrip('#').lower()
    sense = config['etiqueta_sense_galeria'].lstrip('#').lower()
    text = p.get('caption') or ''
    tags = etiquetes_de(text)
    if galeria is None:
        if not tags & {amb, sense}:
            return None
        galeria = sense not in tags
    nomes = etiqueta_nomes_galeria(config)
    net = treu_etiquetes(text, [e for e in (amb, sense, nomes) if e])
    titol, cos = titol_i_cos(net) if net else ('', '')
    data = data_de(p)
    if not titol:
        titol = 'Publicació del ' + data.strftime('%d/%m/%Y')
    return {
        'data': data,
        'titol': titol,
        'contingut': a_html(cos),
        'a_la_galeria': galeria,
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

    provar = len(sys.argv) == 3 and sys.argv[1] == '--prova'
    if provar:
        pubs = Publicacions.__new__(Publicacions)
        pubs.llista, pubs.seguent = llegeix(sys.argv[2], []), None
    else:
        token = os.environ.get('INSTAGRAM_TOKEN', '').strip()
        if not token:
            sys.exit('Falta el secret INSTAGRAM_TOKEN (noticies/COM-PUBLICAR.md, punt 6).')
        try:
            pubs = Publicacions(token, config['compte'])
        except RuntimeError as e:
            sys.exit(str(e))

    registre = llegeix(IMPORTADES, {})
    importades = registre.setdefault('importades', {})
    noves = noves_galeria = 0

    def importa(p, info, com):
        nonlocal noves
        anterior = importades.get(p['id']) or {}
        if info['a_la_galeria'] and any(os.path.exists(os.path.join(GALERIA, n + '.jpg'))
                                        for n in anterior.get('galeria', [])):
            info['a_la_galeria'] = False   # les fotos ja hi són, d'una importació "només galeria"
            print(f'  [AVÍS] {info["enllac"]}: les fotos ja eren a la galeria, no s\'hi repeteixen')
        fitxer = crea_noticia(p, info, provar)
        importades[p['id']] = {**anterior, 'publicacio': info['enllac'], 'noticia': fitxer or '(saltada)'}
        noves += 1
        if fitxer:
            galeria = 'amb galeria' if info['a_la_galeria'] else 'sense galeria'
            print(f'  [NOVA, {com}] {fitxer} ({len(info["fotos"])} foto/es, {galeria}) <- {info["enllac"]}')
        return fitxer

    def importa_galeria(p, com, reintent=False):
        """Retorna els problemes (text buit si ha anat bé)."""
        nonlocal noves_galeria
        anterior = importades.get(p['id']) or {}
        noticia = noticia_de(anterior)
        # Si ja és una notícia amb les fotos a la galeria, només hi falten els vídeos
        nomes_videos = bool(noticia) and noticia.get('a_la_galeria') is not False
        # En un reintent automàtic no es tornen a baixar els que algú hagi esborrat mentrestant
        abans = anterior.get('galeria', [])
        noms, nous, problemes, reintentar = a_la_galeria(p, nomes_videos, abans if reintent else (), provar)
        noves_galeria += nous
        # Per etiqueta, si ha fallat la xarxa no s'apunta: es torna a provar d'aquí a mitja hora
        if com == 'enllaç' or not reintentar:
            importades[p['id']] = {'publicacio': p.get('permalink', ''), **anterior,
                                   'galeria': sorted(set(abans) | set(noms))}
        print(f'  [GALERIA, {com}] {nous} element(s) nou(s), {len(noms) - nous} ja hi eren'
              f'{" (les fotos hi són per la notícia)" if nomes_videos else ""} <- {p.get("permalink", "")}')
        for x in problemes:
            print(f'    [AVÍS] {x}')
        return ' '.join(problemes)

    abans_registre = json.dumps(importades, sort_keys=True)

    # 1. Per enllaç (Pages CMS, "Importar d'Instagram")
    demanades = llegeix(PER_IMPORTAR, {}) or {}
    pendents = []
    for e in demanades.get('publicacions') or []:
        enllac = (e.get('enllac') or '').strip()
        if not enllac:
            continue
        codi = codi_de(enllac)
        p = pubs.busca(codi) if codi else None
        if not p:
            motiu = ('No és un enllaç d\'una publicació d\'Instagram.' if not codi else
                     f'No s\'ha trobat entre les {MAX_PER_ENLLAC} últimes publicacions de @c.n.prat '
                     '(ha de ser del compte del club).')
            print(f'  [NO TROBADA] {enllac}: {motiu}')
            pendents.append({**e, 'resultat': motiu})
            continue
        # "galeria" (casella) és el format d'abans del desplegable "desti"
        desti = e.get('desti') or ('noticia' if e.get('galeria') is False else 'noticia-galeria')
        if desti == 'galeria':
            problemes = importa_galeria(p, 'enllaç', reintent=bool(e.get('resultat')))
            if problemes:
                pendents.append({**e, 'resultat': problemes})
            continue
        anterior = (importades.get(p['id']) or {}).get('noticia', '')
        if anterior.startswith('noticies/') and os.path.exists(os.path.join(ARREL, anterior)):
            print(f'  [JA HI ERA] {enllac} -> {anterior}')
            continue
        importa(p, prepara(p, config, galeria=desti != 'noticia'), 'enllaç')

    # 2. Per etiqueta
    recents = pubs.fins_a(config.get('publicacions_a_mirar', 30))
    for p in reversed(recents):   # de la més antiga a la més nova
        if p['id'] in importades:
            continue
        info = prepara(p, config)
        if info:
            importa(p, info, 'etiqueta')
        elif etiqueta_nomes_galeria(config) in etiquetes_de(p.get('caption')):
            importa_galeria(p, 'etiqueta')
        elif provar:
            print(f'  [sense etiqueta] {p.get("permalink", p.get("id"))}')

    if provar:
        print(f'(prova) {noves} importades, {noves_galeria} element(s) a la galeria; quedarien per importar: {pendents}')
        return
    if json.dumps(importades, sort_keys=True) != abans_registre:
        with open(IMPORTADES, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(registre, f, ensure_ascii=False, indent=2)
            f.write('\n')
    if demanades.get('publicacions') != pendents and os.path.exists(PER_IMPORTAR):
        with open(PER_IMPORTAR, 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'publicacions': pendents}, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print(f'{len(recents)} publicacions recents mirades, {noves} notícies importades, '
          f'{noves_galeria} element(s) nou(s) a la galeria.')
    out = os.environ.get('GITHUB_OUTPUT')
    if out:
        with open(out, 'a') as f:
            f.write(f'noves={noves}\nnoves_galeria={noves_galeria}\n')


if __name__ == '__main__':
    main()
