#!/usr/bin/env python3
"""
Descarga los PDFs de resultados (ResultList_N.pdf) y los Lenex (.lxf) de las
competiciones de la Federació Catalana de Natació (competicions.natacio.cat)
de las últimas temporadas.

Cómo encuentra las competiciones:
  1. API de WordPress de natacio.cat (posts y páginas): busca enlaces a
     competicions.natacio.cat/AAAA/CODIGO/ en el contenido.
  2. Rastreo HTML de las categorías de competiciones de natacio.cat (respaldo).
  3. Opcional: un fichero con URLs extra (--semillas), una por línea. También
     acepta meets de live.swimrankings.net (https://live.swimrankings.net/12345/).

Uso:
  pip install requests
  python descargar_pdfs_fcn.py                    # últimas 5 temporadas
  python descargar_pdfs_fcn.py --desde 2022 --salida datos
  python descargar_pdfs_fcn.py --semillas extra.txt --solo-semillas
  python descargar_pdfs_fcn.py --filtrar-prat     # borra PDFs sin nadadores del CN Prat (requiere pypdf)

Salida:
  datos/pdfs/<host>/<año>/<codigo>/ResultList_N.pdf
  datos/manifest.csv  (competición, url, fichero, estado)
"""

import argparse
import csv
import datetime as dt
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin, urlparse

try:
    import requests
except ImportError:
    sys.exit("Falta 'requests'. Instala con: pip install requests")

FCN_BASE = "https://competicions.natacio.cat/"
WEB_FCN = "https://www.natacio.cat/"
# Categorías de natación en natacio.cat (Campionats, Lligues, Circuit Trofeus,
# Trofeu Ciutat BCN, Fase Territorial, Altres, Copes Catalanes...)
CATEGORIAS = [609, 610, 596, 611, 612, 613, 593, 614, 615]

RE_COMP_FCN = re.compile(
    r"https?://competicions\.natacio\.cat/(20\d\d)/([A-Za-z0-9_\-]+)/?", re.I)
RE_COMP_LIVE = re.compile(r"https?://live\.swimrankings\.net/(\d+)/?", re.I)
RE_COMP_RFEN = re.compile(r"https?://campeonatos\.rfen\.es/(\d\d)-(\d\d)/([A-Za-z0-9_\-]+)/?", re.I)
SONDEO_COMPLETO = False  # --completo: busca también ResultList_N que el índice no enlaza
RE_HREF = re.compile(r"""href\s*=\s*(?:["']([^"'#]+)["']|([^\s>"'#]+))""", re.I)
RE_PDF_SUELTO = re.compile(r"(ResultList_\d+\.pdf)", re.I)
RE_RESULT = re.compile(r"(ResultList_\d+\.pdf|[^/]*\.lxf|[^/]*results?[^/]*\.zip)$", re.I)

CLUB_PATRONES = ("Prat Llobregat", "Natació Prat", "Natacio Prat")

sesion = requests.Session()
sesion.headers["User-Agent"] = "CNPrat-resultats/1.0 (uso interno del club)"


def get(url, pausa, **kw):
    """GET con reintentos y pausa educada entre peticiones."""
    for intento in range(3):
        try:
            r = sesion.get(url, timeout=30, **kw)
            time.sleep(pausa)
            if r.status_code == 404:
                return None
            r.raise_for_status()
            return r
        except requests.RequestException as e:
            if intento == 2:
                print(f"  ! Error {url}: {e}")
                return None
            time.sleep(2 * (intento + 1))
    return None


def normaliza_comp(url):
    """Devuelve la URL base de la competición o None."""
    m = RE_COMP_FCN.match(url)
    if m:
        return f"{FCN_BASE}{m.group(1)}/{m.group(2)}/"
    m = RE_COMP_LIVE.match(url)
    if m:
        return f"https://live.swimrankings.net/{m.group(1)}/"
    m = RE_COMP_RFEN.match(url)
    if m:
        return f"https://campeonatos.rfen.es/{m.group(1)}-{m.group(2)}/{m.group(3)}/"
    return None


def anyo_comp(url):
    m = RE_COMP_FCN.match(url)
    if m:
        return int(m.group(1))
    m = RE_COMP_RFEN.match(url)
    return 2000 + int(m.group(2)) if m else None


def extrae_comps(texto):
    encontrados = set()
    for rx in (RE_COMP_FCN, RE_COMP_LIVE, RE_COMP_RFEN):
        for m in rx.finditer(texto):
            c = normaliza_comp(m.group(0))
            if c:
                encontrados.add(c)
    return encontrados


# ---------- 1. Descubrir competiciones ----------

def descubre_wp(desde, pausa):
    comps = set()
    despues = f"{desde - 1}-08-01T00:00:00"  # la temporada empieza en otoño
    for tipo in ("posts", "pages"):
        pagina = 1
        while True:
            url = f"{WEB_FCN}wp-json/wp/v2/{tipo}"
            params = {"per_page": 100, "page": pagina, "_fields": "link,content"}
            if tipo == "posts":
                params["after"] = despues
            r = get(url, pausa, params=params)
            if r is None:
                break
            try:
                items = r.json()
            except ValueError:
                break
            if not items:
                break
            for it in items:
                comps |= extrae_comps(it.get("content", {}).get("rendered", ""))
            total = int(r.headers.get("X-WP-TotalPages", pagina))
            print(f"  wp/{tipo}: página {pagina}/{total} -> {len(comps)} competiciones")
            if pagina >= total:
                break
            pagina += 1
    return comps


def descubre_html(pausa, profundidad=2):
    comps, vistos = set(), set()
    cola = [(f"{WEB_FCN}category/?id={c}", 0) for c in CATEGORIAS]
    while cola:
        url, d = cola.pop(0)
        if url in vistos:
            continue
        vistos.add(url)
        r = get(url, pausa)
        if r is None:
            continue
        comps |= extrae_comps(r.text)
        if d >= profundidad:
            continue
        for href in hrefs(r.text):
            sig = urljoin(url, href)
            p = urlparse(sig)
            if p.netloc.endswith("natacio.cat") and p.netloc.startswith("www") \
                    and not re.search(r"\.(jpg|png|pdf|css|js)$", p.path, re.I) \
                    and ("natacio" in p.path or "category" in p.path or "lliga" in p.path
                         or "campionat" in p.path or "trofeu" in p.path or "copa" in p.path):
                cola.append((sig, d + 1))
    print(f"  html: {len(vistos)} páginas revisadas -> {len(comps)} competiciones")
    return comps


# ---------- 2. Listar ficheros de resultados de cada competición ----------

def hrefs(texto):
    return [a or b for a, b in RE_HREF.findall(texto)]


def misma_comp(url, comp_url):
    """Compara ignorando http/https y mayúsculas."""
    a, b = urlparse(url), urlparse(comp_url)
    return a.netloc.lower() == b.netloc.lower() and a.path.lower().startswith(b.path.lower())


def existe(url, pausa):
    try:
        r = sesion.head(url, timeout=20, allow_redirects=True)
        time.sleep(pausa / 2)
        if r.status_code == 405:  # HEAD no permitido -> probar GET
            r = sesion.get(url, timeout=30, stream=True)
            r.close()
        return r.status_code == 200 and "html" not in r.headers.get("Content-Type", "")
    except requests.RequestException:
        return False


def sondea(comp_url, pausa, max_n=400, fallos_seguidos=25):
    """Prueba ResultList_1..N hasta encontrar muchos huecos seguidos."""
    ficheros, fallos = [], 0
    for n in range(1, max_n + 1):
        url = f"{comp_url}ResultList_{n}.pdf"
        if existe(url, pausa):
            ficheros.append(url)
            fallos = 0
        else:
            fallos += 1
            if fallos >= fallos_seguidos:
                break
    for extra in ("results.lxf", "Results.lxf"):
        if existe(comp_url + extra, pausa):
            ficheros.append(comp_url + extra)
            break
    return ficheros


def ficheros_resultados(comp_url, pausa, carpeta_debug=None):
    """Lee el índice Splash (y subpáginas .htm). Si no encuentra nada, sondea ResultList_N.pdf."""
    ficheros, paginas, vistas = set(), [comp_url], set()
    while paginas:
        url = paginas.pop()
        if url in vistas or len(vistas) > 30:
            continue
        vistas.add(url)
        r = get(url, pausa)
        if r is None:
            continue
        if carpeta_debug:
            nombre_dbg = re.sub(r"[^A-Za-z0-9]+", "_", url)[-120:] + ".html"
            (carpeta_debug / nombre_dbg).write_text(r.text, encoding="utf-8", errors="ignore")
        for href in hrefs(r.text):
            abs_url = urljoin(url, href.strip())
            if not misma_comp(abs_url, comp_url):
                continue
            nombre = abs_url.rsplit("/", 1)[-1]
            if RE_RESULT.search(nombre):
                pu = urlparse(abs_url)
                ficheros.add(f"https://{pu.netloc.lower()}{pu.path}")
            elif nombre.lower().endswith((".htm", ".html")):
                paginas.append(abs_url)
        # nombres de PDF que aparezcan en el HTML aunque no estén en un href (p. ej. JavaScript)
        for nombre in RE_PDF_SUELTO.findall(r.text):
            ficheros.add(urljoin(url, nombre))
    if len(ficheros) <= 1:
        print("    índice sin enlaces útiles -> probando ResultList_1.pdf, _2, ...")
        ficheros |= set(sondea(comp_url, pausa))
    elif SONDEO_COMPLETO:
        nums = {int(m.group(1)) for u in ficheros for m in [re.search(r"ResultList_(\d+)\.pdf$", u, re.I)] if m}
        if nums:
            extra = 0
            for n in range(1, max(nums) + 11):
                if n not in nums and existe(f"{comp_url}ResultList_{n}.pdf", pausa):
                    ficheros.add(f"{comp_url}ResultList_{n}.pdf")
                    extra += 1
            if extra:
                print(f"    +{extra} PDFs que el índice no enlazaba")
    return sorted(ficheros, key=lambda u: (len(u), u))


# ---------- 3. Descargar ----------

def ruta_local(salida, url):
    p = urlparse(url)
    return salida / "pdfs" / p.netloc / p.path.lstrip("/")


def contiene_prat(fichero):
    try:
        from pypdf import PdfReader
    except ImportError:
        sys.exit("--filtrar-prat requiere pypdf: pip install pypdf")
    import unicodedata
    try:
        texto = "".join((pg.extract_text() or "") for pg in PdfReader(fichero).pages)
    except Exception:
        return True  # ante la duda, se conserva
    if not texto.strip():
        return True  # PDF sin texto extraíble: se conserva
    ascii_ = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    ascii_ = re.sub(r"\s+", " ", ascii_)
    if re.search(r"c\.? ?n\.? ?(el )?prat(?![a-z])|club natacio (el )?prat(?![a-z])|prat (de )?llobregat", ascii_):
        return True
    plano = re.sub(r"[^a-z]", "", ascii_)
    return "pratllobregat" in plano or "natacioprat" in plano


def main():
    hoy = dt.date.today()
    temporada_fin = hoy.year + (1 if hoy.month >= 8 else 0)
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--desde", type=int, default=temporada_fin - 4,
                    help="año de carpeta inicial (2022 = temporada 21/22). Por defecto, últimas 5 temporadas")
    ap.add_argument("--salida", type=Path, default=Path("datos"))
    ap.add_argument("--semillas", type=Path, help="fichero con URLs de competiciones extra")
    ap.add_argument("--solo-semillas", action="store_true", help="no descubrir, usar solo --semillas")
    ap.add_argument("--pausa", type=float, default=0.5, help="segundos entre peticiones")
    ap.add_argument("--filtrar-prat", action="store_true",
                    help="borra los PDFs que no contienen nadadores del CN Prat")
    ap.add_argument("--solo-temporada-actual", action="store_true",
                    help="solo competiciones de la temporada en curso (para actualizar rápido)")
    ap.add_argument("--revisar-descartados", action="store_true",
                    help="vuelve a bajar los PDFs descartados antes por no tener al CN Prat y los comprueba otra vez")
    ap.add_argument("--completo", action="store_true",
                    help="busca también los ResultList_N.pdf que el índice de la competición no enlaza")
    ap.add_argument("--sin-revisar", action="store_true",
                    help="no comprueba si han cambiado los PDFs ya descargados de la temporada actual")
    ap.add_argument("--debug", action="store_true",
                    help="guarda el HTML de cada índice en datos/debug para revisar")
    a = ap.parse_args()
    global SONDEO_COMPLETO
    SONDEO_COMPLETO = a.completo
    if a.solo_temporada_actual:
        a.desde = temporada_fin
    carpeta_debug = None
    if a.debug:
        carpeta_debug = a.salida / "debug"
        carpeta_debug.mkdir(parents=True, exist_ok=True)
    resumen = {}

    a.salida.mkdir(parents=True, exist_ok=True)
    comps = set()

    if a.semillas:
        comps |= extrae_comps(a.semillas.read_text(encoding="utf-8"))
        print(f"Semillas: {len(comps)} competiciones")
    if not a.solo_semillas:
        print("Buscando competiciones en natacio.cat (API WordPress)...")
        comps |= descubre_wp(a.desde, a.pausa)
        print("Buscando competiciones en natacio.cat (rastreo HTML)...")
        comps |= descubre_html(a.pausa)

    comps = sorted(c for c in comps if anyo_comp(c) is None or anyo_comp(c) >= a.desde)
    (a.salida / "competiciones.txt").write_text("\n".join(comps), encoding="utf-8")
    print(f"\n{len(comps)} competiciones desde {a.desde} (lista en {a.salida/'competiciones.txt'})\n")

    manifest = a.salida / "manifest.csv"
    # Lo que ya se conoce de ejecuciones anteriores (incluidos los PDFs descartados por no tener al CN Prat)
    conocidos = {}
    if manifest.exists():
        with manifest.open(encoding="utf-8") as fm:
            for fila in csv.DictReader(fm):
                if fila.get("estado") in ("ok", "ya_existia", "sin_cn_prat", "sin_cambios", "actualizado"):
                    conocidos[fila["url"]] = fila
    f_meta = a.salida / "tamanos.json"
    tamanos = json.loads(f_meta.read_text(encoding="utf-8")) if f_meta.exists() else {}

    def es_actual(comp):
        y = anyo_comp(comp)
        return y is None or y >= temporada_fin  # live.swimrankings no lleva año: se revisa siempre

    def tamano_remoto(url):
        try:
            r = sesion.head(url, timeout=20, allow_redirects=True)
            time.sleep(a.pausa / 2)
            return r.headers.get("Content-Length")
        except requests.RequestException:
            return None

    nuevo = not manifest.exists()
    with manifest.open("a", newline="", encoding="utf-8") as fm:
        w = csv.writer(fm)
        if nuevo:
            w.writerow(["competicion", "url", "fichero", "estado"])
        total = 0
        for i, comp in enumerate(comps, 1):
            ficheros = ficheros_resultados(comp, a.pausa, carpeta_debug)
            print(f"[{i}/{len(comps)}] {comp} -> {len(ficheros)} ficheros")
            for url in ficheros:
                destino = ruta_local(a.salida, url)
                previo = destino.exists() or (url in conocidos and not (
                    a.revisar_descartados and conocidos[url].get("estado") == "sin_cn_prat"))
                if previo:
                    if not es_actual(comp) or a.sin_revisar:
                        resumen["ya_existia"] = resumen.get("ya_existia", 0) + 1
                        continue
                    # temporada en curso: ¿ha cambiado el fichero en el servidor?
                    remoto = tamano_remoto(url)
                    if remoto is None or remoto == tamanos.get(url):
                        resumen["sin_cambios"] = resumen.get("sin_cambios", 0) + 1
                        continue
                r = get(url, a.pausa)
                if r is None:
                    w.writerow([comp, url, "", "error"])
                    resumen["error"] = resumen.get("error", 0) + 1
                    continue
                tamanos[url] = str(len(r.content))
                if previo and destino.exists() and destino.read_bytes() == r.content:
                    resumen["sin_cambios"] = resumen.get("sin_cambios", 0) + 1
                    continue
                destino.parent.mkdir(parents=True, exist_ok=True)
                destino.write_bytes(r.content)
                estado = "actualizado" if previo else "ok"
                if a.filtrar_prat and destino.suffix.lower() == ".pdf" and not contiene_prat(destino):
                    destino.unlink()
                    estado = "sin_cn_prat"
                else:
                    total += 1
                w.writerow([comp, url, destino if estado != "sin_cn_prat" else "", estado])
                resumen[estado] = resumen.get(estado, 0) + 1
            fm.flush()
            f_meta.write_text(json.dumps(tamanos), encoding="utf-8")
    print(f"\nHecho. {total} ficheros nuevos o actualizados en {a.salida/'pdfs'}. Detalle en {manifest}")
    print("Resumen:", ", ".join(f"{k}={v}" for k, v in sorted(resumen.items())) or "sin ficheros")


if __name__ == "__main__":
    main()
