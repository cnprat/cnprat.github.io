#!/usr/bin/env python3
"""
Lee los PDFs de resultados (Splash Meet Manager) y los Lenex (.lxf) descargados,
extrae todos los resultados de nadadores del CN Prat (individuales y relevos,
incluidos DSQ / no presentados / bajas / abandonos) y genera:

  salida/registros_cnprat.json   todas las marcas agrupadas por nadador + relevos
  salida/mejores_marcas.json     mejor marca de cada nadador por prueba y piscina
  salida/registros.csv           una fila por resultado individual (para Excel)
  salida/mejores_marcas.csv
  salida/relevos.csv
  salida/novedades.txt           marcas nuevas y mejores marcas personales de la última ejecución

Es INCREMENTAL: guarda en salida/estado/ qué ficheros ha leído (con su huella).
En cada ejecución solo lee los ficheros nuevos o modificados; si un PDF ha cambiado
(corrección de la FCN), sustituye sus resultados.

Uso:
  pip install pypdf
  python procesar_cnprat.py                         # lee datos/pdfs y entrada_manual
  python procesar_cnprat.py --datos datos --salida salida
  python procesar_cnprat.py --reprocesar            # vuelve a leer todo desde cero
"""

import argparse
import csv
import datetime as dt
import hashlib
import json
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

try:
    from pypdf import PdfReader
except ImportError:
    sys.exit("Falta 'pypdf'. Instala con: pip install pypdf")

VERSION_LECTOR = "1.1"  # si cambia, se reprocesa todo

# ----------------------------------------------------------------------------
# Patrones
# ----------------------------------------------------------------------------
RE_CLUB = re.compile(
    r"(C\.?\s?N\.?\s*(?:El\s+)?Prat(?:\s+(?:de\s+)?Llob[a-z]*\.?)?(?![a-z])"
    r"|Club\s+Nataci[oó]\s+(?:El\s+)?Prat(?:\s+(?:de\s+)?Llob[a-z]*\.?)?(?![a-z])"
    r"|Prat\s+Llobregat,?\s+C\.?\s?N\.?)",
    re.I)
CODIGO_CLUB = "00141"

TIEMPO = r"(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{2}|\d{1,2}:\d{2}[.,]\d{2}|\d{1,2}\.\d{2}"
RE_TIEMPO = re.compile(r"(?<![\d:.,])(" + TIEMPO + r")(?![\d])")
RE_PROVA = re.compile(r"^\s*(?:Prova|Prueba|Event)\s+(?:n[º°o]?\.?\s*)?(\d+)\.?\s*,?\s+(.*)$", re.I)
RE_GENERO = re.compile(r"^(Masc\.?|Fem\.?|Mixt[oa]?\.?|Tots|Todos|Mixed|Men|Women)\s*,?\s*", re.I)
RE_DIST = re.compile(r"^(?:(\d+)\s*x\s*)?(\d+)\s*m?\b\s*", re.I)
ESTILOS = {
    "lliure": "Lliure", "libre": "Lliure", "crol": "Lliure", "free": "Lliure",
    "esquena": "Esquena", "espalda": "Esquena", "back": "Esquena",
    "braça": "Braça", "braca": "Braça", "braza": "Braça", "breast": "Braça",
    "papallona": "Papallona", "mariposa": "Papallona", "fly": "Papallona", "butterfly": "Papallona",
    "estils": "Estils", "estilos": "Estils", "medley": "Estils", "im": "Estils",
}
RE_PISCINA = re.compile(r"(?<![\d])(25|50)\s?([ME])\b")
RE_FECHA8 = re.compile(r"(?<!\d)(20\d{2}|19\d{2})(\d{2})(\d{2})(?!\d)")
RE_FECHA = re.compile(r"(?<!\d)(\d{1,2})/(\d{1,2})/(\d{4})(?!\d)")
RE_FECHA_PRUEBA = re.compile(r"^\s*(\d{1,2}/\d{1,2}/\d{4})\s+(Resultats|Resultados|Results)", re.I)
RE_PARCIAL = re.compile(r"(\d+)m:\s*(" + TIEMPO + r")")
RE_LINEA_PARCIALES = re.compile(r"^\s*\d+m:\s")
ESTADOS = [
    (re.compile(r"^(DSQ|DQ|Desq\.?|Desqualificat|Descalificado)$", re.I), "DSQ"),
    (re.compile(r"^(DNS|NP|NPR|No\s?pres\.?|No\s?presentat|No\s?presentado)$", re.I), "NP"),
    (re.compile(r"^(DNF|Ret\.?|Retirat|Retirado|Abd\.?|Abandona|Abandonament|Abandono)$", re.I), "ABD"),
    (re.compile(r"^(BX|Baja|Baixa|WDR|Retirada)$", re.I), "BAIXA"),
]
RE_ESTADO_INICIO = re.compile(
    r"^(DSQ|DQ|Desq\.?|DNS|NP|NPR|DNF|Ret\.?|Abd\.?|BX|Baja|Baixa|WDR|No pres\.?)\s+", re.I)
RE_IZQ_INDIVIDUAL = re.compile(
    r"^(?:(?P<pos>\d+)\.?\s+)?(?P<nombre>[^\d]+?)\s*(?P<yy>\d{2})?\s*$")
RE_COMPONENTE = re.compile(
    r"([A-ZÀ-ÝÑÇ][A-ZÀ-ÝÑÇ'’·\-\. ]*?,\s*[^\d,]+?)\s*(\d{2})(?!\d)((?:\s+(?:" + TIEMPO + r"))*)")
RE_CAB_CIUDAD_FECHA = re.compile(r"^(.+?),\s*([\d/ \-]+\d{4})\s*$")
RE_SPLASH = re.compile(r"^(Splash Meet Manager|Piscina \d|SPLASH|https?://|Pàgina|Página|Page)", re.I)


# ----------------------------------------------------------------------------
# Utilidades
# ----------------------------------------------------------------------------
def sin_acentos(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", sin_acentos(s).lower()).strip("-")


def a_segundos(t):
    if not t:
        return None
    t = t.replace(",", ".")
    partes = t.split(":")
    try:
        s = float(partes[-1])
        if len(partes) >= 2:
            s += int(partes[-2]) * 60
        if len(partes) == 3:
            s += int(partes[0]) * 3600
        return round(s, 2)
    except ValueError:
        return None


def formatea(seg):
    if seg is None:
        return None
    m, s = divmod(round(seg, 2), 60)
    return f"{int(m)}:{s:05.2f}" if m else f"{s:.2f}"


def anyo4(yy):
    if yy is None:
        return None
    yy = int(yy)
    actual = dt.date.today().year % 100
    return 2000 + yy if yy <= actual else 1900 + yy


def fecha_iso(texto):
    if not texto:
        return None
    m = RE_FECHA8.search(texto)
    if m:
        try:
            return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3))).isoformat()
        except ValueError:
            pass
    m = RE_FECHA.search(texto)
    if m:
        try:
            return dt.date(int(m.group(3)), int(m.group(2)), int(m.group(1))).isoformat()
        except ValueError:
            pass
    return None


def estado_de(token):
    token = token.strip()
    for rx, est in ESTADOS:
        if rx.match(token):
            return est
    return None


def nombre_normal(nombre):
    """'MUR VILARRUBLA, Ona' -> ('MUR VILARRUBLA', 'Ona')"""
    nombre = re.sub(r"\s+", " ", nombre).strip(" .,")
    if "," in nombre:
        ap, nom = nombre.split(",", 1)
        return ap.strip().upper(), nom.strip()
    partes = nombre.split()  # formato 'Nombre Apellido Apellido'
    if len(partes) >= 3:
        return " ".join(partes[1:]).upper(), partes[0]
    return nombre.upper(), ""


def huella(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for bloque in iter(lambda: f.read(1 << 16), b""):
            h.update(bloque)
    return h.hexdigest()


# ----------------------------------------------------------------------------
# Prueba (línea "Prova N ...")
# ----------------------------------------------------------------------------
def parsea_prueba(numero, resto):
    p = {"num": int(numero), "sexo": None, "relevo": False, "distancia": None,
         "estilo": None, "categoria": None, "titulo": resto.strip()}
    r = re.sub(r"\s+", " ", resto).strip()
    m = RE_GENERO.match(r)
    if m:
        g = m.group(1).lower()
        p["sexo"] = "M" if g.startswith(("masc", "men")) else "F" if g.startswith(("fem", "wom")) else "X"
        r = r[m.end():]
    m = RE_DIST.match(r)
    if m:
        p["relevo"] = bool(m.group(1))
        p["distancia"] = f"{m.group(1)}x{m.group(2)}" if m.group(1) else m.group(2)
        r = r[m.end():]
    palabras = r.split(" ", 1)
    clave = sin_acentos(palabras[0]).lower().strip(".,;:") if palabras else ""
    if clave in {sin_acentos(k) for k in ESTILOS}:
        p["estilo"] = next(v for k, v in ESTILOS.items() if sin_acentos(k) == clave)
        r = palabras[1] if len(palabras) > 1 else ""
    p["categoria"] = r.strip(" ,-") or None
    return p


# ----------------------------------------------------------------------------
# Cabecera del PDF
# ----------------------------------------------------------------------------
def cabecera(lineas, texto_completo):
    comp = {"competicion": None, "ciudad": None, "fecha_inicio": None, "fecha_fin": None, "piscina": None,
            "crono": None}
    for i, l in enumerate(lineas[:12]):
        m = RE_CAB_CIUDAD_FECHA.match(l.strip())
        if m and i > 0 and not RE_PROVA.match(l):
            comp["ciudad"] = m.group(1).strip()
            fechas = m.group(2)
            fin = RE_FECHA.findall(fechas)
            if fin:
                d, mth, y = fin[-1]
                try:
                    comp["fecha_fin"] = dt.date(int(y), int(mth), int(d)).isoformat()
                except ValueError:
                    pass
                ini = re.match(r"\s*(\d{1,2})(?:/(\d{1,2}))?(?:/(\d{4}))?", fechas)
                if ini and comp["fecha_fin"]:
                    ff = dt.date.fromisoformat(comp["fecha_fin"])
                    try:
                        comp["fecha_inicio"] = dt.date(int(ini.group(3) or ff.year), int(ini.group(2) or ff.month),
                                                       int(ini.group(1))).isoformat()
                    except ValueError:
                        comp["fecha_inicio"] = comp["fecha_fin"]
            # nombre = línea anterior que no sea cabecera Splash
            for j in range(i - 1, -1, -1):
                if not RE_SPLASH.match(lineas[j].strip()) and lineas[j].strip():
                    comp["competicion"] = lineas[j].strip()
                    break
            break
    if not comp["competicion"]:
        for l in lineas[:5]:
            if l.strip() and not RE_SPLASH.match(l.strip()):
                comp["competicion"] = l.strip()
                break
    t = texto_completo[:5000] + " " + (comp["competicion"] or "")
    m = re.search(r"Piscina\s*(?:de\s*)?(25|50)|\bP\s?(25|50)\b|\((25|50)\s?m\)", t, re.I)
    if m:
        comp["piscina"] = int(next(g for g in m.groups() if g))
    if re.search(r"Cronometratge\s+Manual|Cronometraje\s+Manual", t, re.I):
        comp["crono"] = "manual"
    elif re.search(r"cronometratge\s+autom|cronometraje\s+autom", t, re.I):
        comp["crono"] = "electronico"
    return comp


def orden_columnas(linea_cab):
    """Decide qué columna de tiempo es el tiempo nadado en los rankings de liga.
    'Cl. Any (E) Temps'   -> real = 2ª columna, (E)=equivalente electrónico = 1ª
    'Cl. Any Temps (E)'   -> real = 1ª
    'Cl. Any Temps 50E Temps' -> real = 1ª, 2ª = convertido a 50E
    """
    l = linea_cab.replace(" ", "")
    if "(E)Temps" in l:
        return 1, "equivalente_electronico"
    if "Temps(E)" in l or "Tiempo(E)" in l:
        return 0, "equivalente_electronico"
    if "50E" in l:
        return 0, "convertido_50E"
    return 0, "tiempo_2"


# ----------------------------------------------------------------------------
# Lector de PDF
# ----------------------------------------------------------------------------
NO_LEIDAS = []  # (fichero, línea) con el club que no se han podido interpretar


def lee_pdf(path):
    try:
        reader = PdfReader(str(path))
        paginas = [(p.extract_text() or "") for p in reader.pages]
    except Exception as e:
        print(f"  ! No se puede leer {path}: {e}")
        return []
    texto = "\n".join(paginas)
    if not RE_CLUB.search(texto):
        return []
    lineas = [l.rstrip() for l in texto.splitlines()]
    comp = cabecera(lineas, texto)
    regs = []
    prueba = None
    fecha_prueba = None
    seccion = None
    col_real, etiqueta_alt = 0, "tiempo_2"
    i = 0
    n = len(lineas)
    while i < n:
        l = lineas[i].strip()
        m = RE_PROVA.match(l)
        if m:
            prueba = parsea_prueba(m.group(1), m.group(2))
            seccion = None
            i += 1
            continue
        m = RE_FECHA_PRUEBA.match(l)
        if m:
            fecha_prueba = fecha_iso(m.group(1))
            i += 1
            continue
        if re.match(r"^(Cl\.|Pos\.|Classificaci|Clasificaci)", l, re.I):
            col_real, etiqueta_alt = orden_columnas(l)
            i += 1
            continue
        mc = RE_CLUB.search(l)
        if not mc:
            # posibles subtítulos de categoría: "10 anys", "50+", "Júnior 1 ..."
            if l and len(l) < 60 and not RE_TIEMPO.search(l) and not RE_SPLASH.match(l) \
                    and not RE_LINEA_PARCIALES.match(l) and "," not in l:
                seccion = l
            i += 1
            continue
        izq, der = l[:mc.start()].strip(), l[mc.end():].strip()
        es_relevo = (prueba or {}).get("relevo") or bool(re.match(r"^[\dA-Z]\s+(?:" + RE_CLUB.pattern + ")", der, re.I)) \
            or bool(re.match(r"^\s*(\d+\.?|[A-Za-z]{2,4})?\s*$", izq) and RE_CLUB.search(der))
        base = {
            "competicion": comp["competicion"], "ciudad": comp["ciudad"],
            "prueba_num": prueba["num"] if prueba else None,
            "distancia": prueba["distancia"] if prueba else None,
            "estilo": prueba["estilo"] if prueba else None,
            "sexo": prueba["sexo"] if prueba else None,
            "categoria": (prueba or {}).get("categoria"),
            "seccion": seccion,
            "titulo_prueba": (prueba or {}).get("titulo"),
            "fuente": str(path), "formato": "pdf",
        }
        # ---------- estado / posición ----------
        estado, pos = "OK", None
        me = RE_ESTADO_INICIO.match(izq)
        if me:
            estado = estado_de(me.group(1)) or "OK"
            izq = izq[me.end():].strip()
        # ---------- derecha: tiempos, piscina, fecha, sede, puntos ----------
        der_limpia = RE_CLUB.sub(" ", der) if es_relevo else der
        tiempos = RE_TIEMPO.findall(der_limpia)
        mp = RE_PISCINA.search(der_limpia)
        piscina = int(mp.group(1)) if mp else comp["piscina"]
        crono = {"M": "manual", "E": "electronico"}[mp.group(2)] if mp else comp["crono"]
        fecha = fecha_iso(der_limpia) or fecha_prueba or comp["fecha_inicio"]
        resto = der_limpia
        for t in tiempos:
            resto = resto.replace(t, " ", 1)
        resto = RE_PISCINA.sub(" ", resto)
        resto = RE_FECHA8.sub(" ", RE_FECHA.sub(" ", resto))
        mpts = re.search(r"(?<![\w])(\d{1,4}(?:,\d{2})?)(?![\w,])", resto)
        puntos = mpts.group(1).replace(",", ".") if mpts else None
        if mpts:
            resto = resto.replace(mpts.group(0), " ", 1)
        for tok in re.findall(r"\b[A-Za-z]{2,4}\.?(?=\s|$)", resto):
            e = estado_de(tok)
            if e:
                estado = e
                resto = resto.replace(tok, " ", 1)
        sede = re.sub(r"\s+", " ", re.sub(r"[^A-Za-zÀ-ÿÑñÇç'·\(\) \-]", " ", resto)).strip(" -") or None
        if sede and (len(sede) < 3 or sede.upper() != sede):
            sede = None  # en los rankings la sede va en mayúsculas
        sede = sede or comp["ciudad"]
        t_real = t_alt = None
        if tiempos:
            if len(tiempos) >= 2 and (mp or "Temps" in etiqueta_alt or col_real == 1):
                t_real = tiempos[col_real] if col_real < len(tiempos) else tiempos[0]
                t_alt = tiempos[1 - col_real] if col_real < 2 else None
            else:
                t_real = tiempos[0]
        if not tiempos and estado == "OK":
            estado = "SIN_TIEMPO"
        if estado != "OK":
            t_real = t_alt = None

        if es_relevo:
            mpos = re.match(r"^(\d+)\.?", izq)
            pos = int(mpos.group(1)) if mpos else None
            eq = re.match(r"^([\dA-Z])\b", der)
            reg = dict(base, tipo="relevo", equipo=f"CN Prat {eq.group(1)}" if eq else "CN Prat",
                       posicion=pos, estado=estado, tiempo=t_real, tiempo_seg=a_segundos(t_real),
                       tiempo_alt=t_alt, tiempo_alt_tipo=etiqueta_alt if t_alt else None,
                       puntos=puntos, piscina=piscina, crono=crono, fecha=fecha, sede=sede,
                       componentes=[], motivo=None)
            j = i + 1
            filas = []  # Splash imprime 2 columnas: fila1 = postas 1 y 3, fila2 = postas 2 y 4
            while j < n and sum(len(f) for f in filas) < 4:
                lj = lineas[j].strip()
                if RE_PROVA.match(lj):
                    break
                if not lj or RE_SPLASH.match(lj):
                    j += 1
                    continue
                if re.match(r"^\d+\.\s", lj) or RE_ESTADO_INICIO.match(lj):
                    break
                comps = RE_COMPONENTE.findall(lj)
                if not comps:
                    if reg["estado"] == "DSQ" and not reg["motivo"]:
                        reg["motivo"] = lj
                    j += 1
                    continue
                filas.append([(nombre_normal(nom), anyo4(yy), RE_TIEMPO.findall(tt)) for nom, yy, tt in comps])
                j += 1
            if len(filas) == 2 and all(len(f) == 2 for f in filas):
                orden = [filas[0][0], filas[1][0], filas[0][1], filas[1][1]]
            else:
                orden = [c for f in filas for c in f]
            for k, ((ap, no), an, parc) in enumerate(orden, 1):
                reg["componentes"].append({"posta": k, "apellidos": ap, "nombre": no, "anyo": an,
                                           "parciales": parc})
            regs.append(reg)
            i += 1
            continue

        # ---------- individual ----------
        mi = RE_IZQ_INDIVIDUAL.match(izq)
        if not mi or not mi.group("nombre").strip() or len(mi.group("nombre").strip()) < 4:
            NO_LEIDAS.append((str(path), l))
            i += 1
            continue
        pos = int(mi.group("pos")) if mi.group("pos") else None
        ap, no = nombre_normal(mi.group("nombre"))
        reg = dict(base, tipo="individual", apellidos=ap, nombre=no, anyo=anyo4(mi.group("yy")),
                   posicion=pos, estado=estado, tiempo=t_real, tiempo_seg=a_segundos(t_real),
                   tiempo_alt=t_alt, tiempo_alt_tipo=etiqueta_alt if t_alt else None,
                   puntos=puntos, piscina=piscina, crono=crono, fecha=fecha, sede=sede,
                   parciales=[], motivo=None)
        j = i + 1
        while j < n:
            lj = lineas[j].strip()
            if RE_LINEA_PARCIALES.match(lj):
                reg["parciales"] += [{"m": int(a), "t": b} for a, b in RE_PARCIAL.findall(lj)]
                j += 1
                continue
            if estado == "DSQ" and lj and not reg["motivo"] and not re.match(r"^\d+\.", lj) \
                    and not RE_ESTADO_INICIO.match(lj) and not RE_CLUB.search(lj) and not RE_TIEMPO.search(lj):
                reg["motivo"] = lj
                j += 1
                continue
            break
        reg["parciales"].sort(key=lambda x: x["m"])
        regs.append(reg)
        i = j
    if not regs:
        NO_LEIDAS.append((str(path), "(el PDF menciona el club pero no se ha extraído ningún resultado)"))
    return regs


# ----------------------------------------------------------------------------
# Lector de Lenex
# ----------------------------------------------------------------------------
LENEX_ESTILO = {"FREE": "Lliure", "BACK": "Esquena", "BREAST": "Braça", "FLY": "Papallona", "MEDLEY": "Estils"}
LENEX_ESTADO = {"DSQ": "DSQ", "DNS": "NP", "SICK": "NP", "DNF": "ABD", "WDR": "BAIXA", "RJC": "BAIXA"}


def lenex_tiempo(t):
    if not t or t.startswith("NT"):
        return None
    try:
        h, m, s = t.split(":")
        seg = int(h) * 3600 + int(m) * 60 + float(s)
        return formatea(seg)
    except ValueError:
        return None


def lee_lenex(path):
    try:
        with zipfile.ZipFile(path) as z:
            nombre = next(n for n in z.namelist() if n.lower().endswith((".lef", ".xml")))
            raiz = ET.fromstring(z.read(nombre))
    except Exception:
        try:
            raiz = ET.parse(path).getroot()
        except Exception as e:
            print(f"  ! No se puede leer {path}: {e}")
            return []
    regs = []
    for meet in raiz.iter("MEET"):
        curso = meet.get("course", "")
        piscina = 50 if curso == "LCM" else 25 if curso in ("SCM", "SCY") else None
        crono = "manual" if meet.get("timing") == "MANUAL" else "electronico" if meet.get("timing") else None
        eventos = {}
        for ses in meet.iter("SESSION"):
            for ev in ses.iter("EVENT"):
                ss = ev.find("SWIMSTYLE")
                if ss is None:
                    continue
                rc = int(ss.get("relaycount", "1") or 1)
                dist = ss.get("distance")
                eventos[ev.get("eventid")] = {
                    "num": int(ev.get("number", "0") or 0), "fecha": ses.get("date"),
                    "distancia": f"{rc}x{dist}" if rc > 1 else dist,
                    "estilo": LENEX_ESTILO.get(ss.get("stroke"), ss.get("stroke")),
                    "sexo": ev.get("gender"), "relevo": rc > 1}
        plazas = {}
        for rk in meet.iter("RANKING"):
            plazas.setdefault(rk.get("resultid"), rk.get("place"))
        for club in meet.iter("CLUB"):
            if not (RE_CLUB.search(club.get("name", "")) or club.get("code") == CODIGO_CLUB):
                continue
            atletas = {}
            for at in club.iter("ATHLETE"):
                anyo = int(at.get("birthdate", "0000")[:4] or 0) or None
                atletas[at.get("athleteid")] = (at.get("lastname", "").upper(), at.get("firstname", ""), anyo,
                                                at.get("gender"))
                for res in at.iter("RESULT"):
                    ev = eventos.get(res.get("eventid"), {})
                    estado = LENEX_ESTADO.get(res.get("status") or "", "OK")
                    t = lenex_tiempo(res.get("swimtime")) if estado == "OK" else None
                    if estado == "OK" and not t:
                        estado = "SIN_TIEMPO"
                    regs.append({
                        "tipo": "individual", "competicion": meet.get("name"), "ciudad": meet.get("city"),
                        "prueba_num": ev.get("num"), "distancia": ev.get("distancia"), "estilo": ev.get("estilo"),
                        "sexo": at.get("gender") or ev.get("sexo"), "categoria": None, "seccion": None,
                        "titulo_prueba": None, "fuente": str(path), "formato": "lenex",
                        "apellidos": at.get("lastname", "").upper(), "nombre": at.get("firstname", ""),
                        "anyo": anyo, "licencia": at.get("license"),
                        "posicion": int(plazas[res.get("resultid")]) if plazas.get(res.get("resultid"), "").isdigit() else None,
                        "estado": estado, "tiempo": t, "tiempo_seg": a_segundos(t), "tiempo_alt": None,
                        "tiempo_alt_tipo": None, "puntos": res.get("points"), "piscina": piscina, "crono": crono,
                        "fecha": ev.get("fecha"), "sede": meet.get("city"),
                        "parciales": [{"m": int(s.get("distance")), "t": lenex_tiempo(s.get("swimtime"))}
                                      for s in res.iter("SPLIT")],
                        "motivo": res.get("comment")})
            for rel in club.iter("RELAY"):
                for res in rel.iter("RESULT"):
                    ev = eventos.get(res.get("eventid"), {})
                    estado = LENEX_ESTADO.get(res.get("status") or "", "OK")
                    t = lenex_tiempo(res.get("swimtime")) if estado == "OK" else None
                    comps = []
                    for rp in sorted(res.iter("RELAYPOSITION"), key=lambda x: int(x.get("number", "0") or 0)):
                        ap, no, an, _ = atletas.get(rp.get("athleteid"), ("?", "", None, None))
                        comps.append({"posta": int(rp.get("number", "0") or 0), "apellidos": ap, "nombre": no,
                                      "anyo": an, "parciales": []})
                    regs.append({
                        "tipo": "relevo", "competicion": meet.get("name"), "ciudad": meet.get("city"),
                        "prueba_num": ev.get("num"), "distancia": ev.get("distancia"), "estilo": ev.get("estilo"),
                        "sexo": rel.get("gender") or ev.get("sexo"), "categoria": None, "seccion": None,
                        "titulo_prueba": None, "fuente": str(path), "formato": "lenex",
                        "equipo": f"CN Prat {rel.get('number', '')}".strip(),
                        "posicion": int(plazas[res.get("resultid")]) if plazas.get(res.get("resultid"), "").isdigit() else None,
                        "estado": estado, "tiempo": t, "tiempo_seg": a_segundos(t), "tiempo_alt": None,
                        "tiempo_alt_tipo": None, "puntos": res.get("points"), "piscina": piscina, "crono": crono,
                        "fecha": ev.get("fecha"), "sede": meet.get("city"), "componentes": comps,
                        "motivo": res.get("comment")})
    return regs


# ----------------------------------------------------------------------------
# Identidad de nadadores, deduplicación y salidas
# ----------------------------------------------------------------------------
def id_nadador(ap, no, anyo):
    return f"{slug(ap)}_{slug(no)}_{anyo or 'x'}"


def resuelve_identidades(registros):
    """Unifica nadadores:
    1) nombres abreviados ('LEZAMA DURAN, A.') -> nombre completo del mismo año;
    2) resultados SIN año de nacimiento (algunos PDFs y Lenex no lo traen) -> el nadador con
       el mismo nombre que sí tiene año, si solo hay uno;
    3) nombres escritos 'Nombre Apellido Apellido' (p. ej. 'Miguel Angel Caicedo Cajiao'), donde
       no se sabe dónde acaba el nombre -> se comparan todas las palabras juntas."""
    def personas(r):
        return [r] if r["tipo"] == "individual" else r.get("componentes", [])

    completos, con_anyo = {}, {}
    for r in registros:
        for p in personas(r):
            if len(p["nombre"].strip(". ")) > 1:
                completos.setdefault((slug(p["apellidos"]), p["anyo"]), set()).add(p["nombre"])
            if p["anyo"] and len(p["nombre"].strip(". ")) > 1:
                ident = (p["apellidos"], p["nombre"], p["anyo"])
                # misma persona con independencia del orden y de dónde se corte nombre/apellidos
                for k in {slug(f"{p['nombre']} {p['apellidos']}"), slug(f"{p['apellidos']} {p['nombre']}")}:
                    con_anyo.setdefault(k, {})[(slug(p["apellidos"]), slug(p["nombre"]), p["anyo"])] = ident

    for r in registros:
        for p in personas(r):
            nom = p["nombre"].strip(". ")
            if len(nom) <= 1:
                cands = [c for c in completos.get((slug(p["apellidos"]), p["anyo"]), set())
                         if slug(c).startswith(slug(nom))]
                if len(cands) == 1:
                    p["nombre"] = cands[0]
            if not p["anyo"]:
                cands = {}
                for k in {slug(f"{p['nombre']} {p['apellidos']}"), slug(f"{p['apellidos']} {p['nombre']}")}:
                    cands.update(con_anyo.get(k, {}))
                if len(cands) == 1:
                    p["apellidos"], p["nombre"], p["anyo"] = next(iter(cands.values()))
                    if r["tipo"] == "individual":
                        r["anyo_deducido"] = True
            p["nadador_id"] = id_nadador(p["apellidos"], p["nombre"], p["anyo"])
    return registros


def clave(r):
    if r["tipo"] == "individual":
        return (r["nadador_id"], r["distancia"], r["estilo"], r["piscina"], r["fecha"], r["tiempo_seg"], r["estado"],
                r["competicion"] if r["estado"] != "OK" else "")
    return ("relevo", r["equipo"], r["distancia"], r["estilo"], r["piscina"], r["fecha"], r["tiempo_seg"],
            r["estado"], r["competicion"])


def deduplica(registros):
    vistos = {}
    for r in registros:
        k = clave(r)
        if k in vistos:
            v = vistos[k]
            # quedarse con el más completo (Lenex > PDF; con parciales > sin)
            if (r["formato"] == "lenex" and v["formato"] != "lenex") or \
                    (len(r.get("parciales") or []) > len(v.get("parciales") or [])):
                r["fuentes"] = sorted(set(v.get("fuentes", [v["fuente"]]) + [r["fuente"]]))
                vistos[k] = r
            else:
                v["fuentes"] = sorted(set(v.get("fuentes", [v["fuente"]]) + [r["fuente"]]))
        else:
            r["fuentes"] = [r["fuente"]]
            vistos[k] = r
    for r in vistos.values():
        r.pop("fuente", None)
        r["id"] = hashlib.sha1(json.dumps(clave(r), default=str).encode()).hexdigest()[:12]
    return list(vistos.values())


def nombre_prueba(r):
    return f"{r['distancia']} {r['estilo'] or ''}".strip() if r.get("distancia") else (r.get("titulo_prueba") or "?")


def mejores(registros):
    best = {}
    for r in registros:
        if r["tipo"] != "individual" or r["estado"] != "OK" or r["tiempo_seg"] is None or not r["distancia"]:
            continue
        k = (r["nadador_id"], nombre_prueba(r), r["piscina"])
        if k not in best or r["tiempo_seg"] < best[k]["tiempo_seg"]:
            best[k] = r
    return best


def escribe_csv(path, filas, campos):
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=campos, delimiter=";", extrasaction="ignore")
        w.writeheader()
        for fila in filas:
            w.writerow(fila)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--datos", type=Path, default=Path("datos"), help="carpeta del script de descarga")
    ap.add_argument("--manual", type=Path, default=Path("entrada_manual"),
                    help="carpeta para PDFs/Lenex añadidos a mano")
    ap.add_argument("--salida", type=Path, default=Path("salida"))
    ap.add_argument("--reprocesar", action="store_true", help="ignora el estado y vuelve a leer todo")
    a = ap.parse_args()

    a.manual.mkdir(parents=True, exist_ok=True)
    estado_dir = a.salida / "estado"
    estado_dir.mkdir(parents=True, exist_ok=True)
    f_proc, f_crudos = estado_dir / "procesados.json", estado_dir / "registros_crudos.json"

    procesados, crudos = {}, []
    if not a.reprocesar and f_proc.exists() and f_crudos.exists():
        procesados = json.loads(f_proc.read_text(encoding="utf-8"))
        crudos = json.loads(f_crudos.read_text(encoding="utf-8"))
        if procesados.get("_version") != VERSION_LECTOR:
            print("Nueva versión del lector: se reprocesa todo.")
            procesados, crudos = {}, []
    procesados["_version"] = VERSION_LECTOR

    mejores_previas = {}
    f_mej = a.salida / "mejores_marcas.json"
    if f_mej.exists():
        for n in json.loads(f_mej.read_text(encoding="utf-8")).get("nadadores", []):
            for m in n["mejores"]:
                mejores_previas[(n["id"], m["prueba"], m["piscina"])] = m["tiempo_seg"]

    ficheros = []
    for carpeta in (a.datos, a.manual):
        if carpeta.exists():
            ficheros += [p for p in carpeta.rglob("*") if p.suffix.lower() in (".pdf", ".lxf", ".lef")]
    ficheros.sort()

    nuevos = cambiados = 0
    for k, p in enumerate(ficheros, 1):
        clave_f = str(p)
        h = huella(p)
        if procesados.get(clave_f, {}).get("sha1") == h:
            continue
        if clave_f in procesados:
            cambiados += 1
            crudos = [r for r in crudos if r["fuente"] != clave_f]
        else:
            nuevos += 1
        regs = lee_lenex(p) if p.suffix.lower() in (".lxf", ".lef") else lee_pdf(p)
        crudos += regs
        procesados[clave_f] = {"sha1": h, "registros": len(regs), "fecha": dt.datetime.now().isoformat(timespec="seconds")}
        if k % 50 == 0:
            print(f"  {k}/{len(ficheros)} ficheros revisados...")
    print(f"Ficheros: {len(ficheros)} en total, {nuevos} nuevos, {cambiados} modificados.")
    if NO_LEIDAS:
        with open(a.salida / "lineas_no_leidas.txt", "a", encoding="utf-8") as f:
            f.write(f"--- {dt.datetime.now().isoformat(timespec='seconds')}\n")
            for fich, lin in NO_LEIDAS:
                f.write(f"{fich}\t{lin}\n")
        print(f"Aviso: {len(NO_LEIDAS)} líneas del club no se han podido leer -> {a.salida/'lineas_no_leidas.txt'}")

    f_proc.write_text(json.dumps(procesados, ensure_ascii=False), encoding="utf-8")
    f_crudos.write_text(json.dumps(crudos, ensure_ascii=False), encoding="utf-8")

    # ---- consolidar ----
    import copy
    base = copy.deepcopy(crudos)
    # piscinas.csv (competicion;piscina) para competiciones cuyo PDF no indica 25/50 m
    f_pis = Path("piscinas.csv")
    manual_pis = {}
    if f_pis.exists():
        for fila in csv.reader(f_pis.open(encoding="utf-8-sig"), delimiter=";"):
            if len(fila) >= 2 and fila[1].strip() in ("25", "50"):
                manual_pis[fila[0].strip()] = int(fila[1])
    sin_pis = {}
    for r in base:
        if r.get("piscina") is None:
            if r["competicion"] in manual_pis:
                r["piscina"] = manual_pis[r["competicion"]]
            else:
                sin_pis[r["competicion"]] = sin_pis.get(r["competicion"], 0) + 1
    if sin_pis:
        with open(a.salida / "competiciones_sin_piscina.csv", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["competicion", "piscina (pon 25 o 50 y copia la fila a piscinas.csv)", "resultados"])
            for c, k in sorted(sin_pis.items(), key=lambda x: -x[1]):
                w.writerow([c, "", k])
        print(f"Aviso: {len(sin_pis)} competiciones sin piscina conocida -> {a.salida/'competiciones_sin_piscina.csv'}")
    elif (a.salida / "competiciones_sin_piscina.csv").exists():
        (a.salida / "competiciones_sin_piscina.csv").unlink()
    regs = deduplica(resuelve_identidades(base))
    for r in regs:
        r["prueba"] = nombre_prueba(r)
    indiv = sorted([r for r in regs if r["tipo"] == "individual"],
                   key=lambda r: (r["apellidos"], r["nombre"], r["fecha"] or "", r["prueba"]))
    relevos = sorted([r for r in regs if r["tipo"] == "relevo"], key=lambda r: (r["fecha"] or "", r["prueba"]))

    nadadores = {}
    for r in indiv:
        n = nadadores.setdefault(r["nadador_id"], {
            "id": r["nadador_id"], "apellidos": r["apellidos"], "nombre": r["nombre"], "anyo": r["anyo"],
            "sexo": r["sexo"], "registros": [], "relevos": []})
        n["registros"].append({k: v for k, v in r.items() if k not in ("apellidos", "nombre", "anyo", "nadador_id")})
    for r in relevos:
        for c in r["componentes"]:
            n = nadadores.setdefault(c["nadador_id"], {
                "id": c["nadador_id"], "apellidos": c["apellidos"], "nombre": c["nombre"], "anyo": c["anyo"],
                "sexo": None, "registros": [], "relevos": []})
            n["relevos"].append(r["id"])

    best = mejores(indiv)
    a.salida.mkdir(parents=True, exist_ok=True)
    generado = dt.datetime.now().isoformat(timespec="seconds")
    (a.salida / "registros_cnprat.json").write_text(json.dumps({
        "generado": generado, "club": "C.N. Prat Llobregat",
        "nadadores": sorted(nadadores.values(), key=lambda n: (n["apellidos"], n["nombre"])),
        "relevos": relevos}, ensure_ascii=False, indent=1), encoding="utf-8")

    mej_por_nad = {}
    for (nid, prueba, pis), r in best.items():
        mej_por_nad.setdefault(nid, []).append({
            "prueba": prueba, "piscina": pis, "tiempo": r["tiempo"], "tiempo_seg": r["tiempo_seg"],
            "fecha": r["fecha"], "competicion": r["competicion"], "sede": r["sede"], "crono": r["crono"]})
    f_mej.write_text(json.dumps({"generado": generado, "nadadores": [
        {"id": nid, "apellidos": nadadores[nid]["apellidos"], "nombre": nadadores[nid]["nombre"],
         "anyo": nadadores[nid]["anyo"], "mejores": sorted(m, key=lambda x: (x["piscina"] or 0, x["prueba"]))}
        for nid, m in sorted(mej_por_nad.items())]}, ensure_ascii=False, indent=1), encoding="utf-8")

    campos = ["apellidos", "nombre", "anyo", "sexo", "prueba", "piscina", "crono", "estado", "tiempo",
              "tiempo_alt", "posicion", "puntos", "fecha", "sede", "competicion", "categoria", "motivo", "id"]
    escribe_csv(a.salida / "registros.csv", indiv, campos)
    escribe_csv(a.salida / "mejores_marcas.csv",
                [dict(r, apellidos=r["apellidos"], nombre=r["nombre"]) for r in
                 sorted(best.values(), key=lambda r: (r["apellidos"], r["nombre"], r["piscina"] or 0, r["prueba"]))],
                ["apellidos", "nombre", "anyo", "prueba", "piscina", "tiempo", "fecha", "sede", "competicion", "crono"])
    filas_rel = []
    for r in relevos:
        fila = {k: r.get(k) for k in ("fecha", "competicion", "prueba", "piscina", "equipo", "estado", "tiempo",
                                      "posicion", "sede", "motivo")}
        for c in r["componentes"]:
            fila[f"posta{c['posta']}"] = f"{c['apellidos']}, {c['nombre']}" + (
                f" ({' / '.join(c['parciales'])})" if c["parciales"] else "")
        filas_rel.append(fila)
    escribe_csv(a.salida / "relevos.csv", filas_rel,
                ["fecha", "competicion", "prueba", "piscina", "equipo", "estado", "tiempo", "posicion", "sede",
                 "posta1", "posta2", "posta3", "posta4", "motivo"])

    # ---- novedades ----
    lineas = [f"Actualización {generado}",
              f"{len(nadadores)} nadadores, {len(indiv)} resultados individuales, {len(relevos)} relevos", ""]
    if mejores_previas:
        pbs = [(r, mejores_previas.get(k)) for k, r in best.items()
               if mejores_previas.get(k) is None or r["tiempo_seg"] < mejores_previas[k]]
        lineas.append(f"Mejores marcas nuevas o mejoradas: {len(pbs)}")
        for r, ant in sorted(pbs, key=lambda x: (x[0]["apellidos"], x[0]["prueba"])):
            mejora = f" (antes {formatea(ant)})" if ant else " (primera marca)"
            lineas.append(f"  {r['apellidos']}, {r['nombre']} - {r['prueba']} P{r['piscina']}: {r['tiempo']}{mejora}")
    estados = {}
    for r in indiv:
        estados[r["estado"]] = estados.get(r["estado"], 0) + 1
    lineas.append("")
    lineas.append("Estados: " + ", ".join(f"{k}={v}" for k, v in sorted(estados.items())))
    (a.salida / "novedades.txt").write_text("\n".join(lineas), encoding="utf-8")
    print("\n".join(lineas[:2]))
    print(f"Resultados en: {a.salida.resolve()}")


if __name__ == "__main__":
    main()
