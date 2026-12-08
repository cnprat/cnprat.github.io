#!/usr/bin/env python3
"""
RÈCORDS DEL CLUB · genera dades/records.js a partir dels Excel de rècords.

Llegeix els dos Excel de la carpeta records/excel/:
  · "TABLA DE RECORDS…xls"  rècords de base i absoluts (una pestanya per sexe i piscina)
  · "Records…xls"           rècords màster (una sola pestanya: 25 m i després 50 m)
Si n'hi ha més d'un de cada tipus, agafa el més recent (per la data del nom del fitxer).

Normalitza temps, dates, noms i llocs, hi aplica les correccions de
records/correccions.json i escriu:
  · dades/records.js       les dades que llegeix records.html
  · records/revisio.txt    el que convé revisar (dates que no quadren, noms
                           semblants, cel·les que no s'han pogut llegir...)

Ús:  python records/generar_records.py      (o doble clic a ACTUALITZAR-RECORDS.bat)
Cal el paquet xlrd:  python -m pip install xlrd
"""
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

try:
    import xlrd
except ImportError:
    sys.exit("Falta el paquet xlrd. Instal·la'l amb:  python -m pip install xlrd")

CARPETA = Path(__file__).resolve().parent
WEB = CARPETA.parent
EXCEL = CARPETA / 'excel'
SORTIDA = WEB / 'dades' / 'records.js'
INFORME = CARPETA / 'revisio.txt'
CORRECCIONS = CARPETA / 'correccions.json'

avisos = defaultdict(list)


def avis(seccio, text):
    avisos[seccio].append(text)


# ---------------------------------------------------------------------------
# Utilitats de text
# ---------------------------------------------------------------------------
def sense_accents(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')


def clau(s):
    """Clau per comparar noms: minúscules, sense accents, punts ni espais repetits."""
    s = sense_accents(s.lower()).replace('.', ' ').replace('´', "'")
    return ' '.join(s.split())


PARTICULES = {'de', 'del', 'la', 'las', 'los', 'el', 'i', 'y', "d'", "l'"}


def majuscules_inicials(s):
    """'ALBA DE LA ROCHA' -> 'Alba de la Rocha'; 'Arnau Mas MAnsilla' -> 'Arnau Mas Mansilla'."""
    s = ' '.join(s.replace('´', "'").split())
    # "A.ÁLVAREZ" -> "A. ÁLVAREZ" (inicial enganxada al cognom)
    s = re.sub(r"\b(\w)\.(?=\w{2})", r"\1. ", s)
    paraules = []
    for i, p in enumerate(s.split(' ')):
        baixa = p.lower()
        if i and baixa in PARTICULES:
            paraules.append(baixa)
            continue
        # Cada tros separat per guionet, apòstrof o punt, amb la primera lletra en majúscula ("J.M.")
        trossos = re.split(r"([-'.])", baixa)
        paraules.append(''.join(t[:1].upper() + t[1:] for t in trossos))
    s = ' '.join(paraules)
    s = re.sub(r"\b(L|D)'(\w)", lambda m: m.group(1).lower() + "'" + m.group(2).upper(), s)  # L'Hospitalet
    s = re.sub(r"^l'", "L'", s)
    return s


# ---------------------------------------------------------------------------
# Temps
# ---------------------------------------------------------------------------
NOTA_RE = re.compile(r"\(\s*p\s*\)|/\s*e\s*/|\?+", re.I)
TEMPS_MASTER_RE = re.compile(r"^(?:(\d+)\s*[.:]\s*)?(?:(\d+)\s*')?\s*(\d+)\s*''\s*(\d*)$")


def notes_de(text):
    notes = []
    for m in NOTA_RE.findall(text):
        m = re.sub(r'\s', '', m).lower()
        if m.startswith('?'):
            continue
        if m not in notes:
            notes.append(m)
    return notes


def format_temps(h, m, s, frac):
    if h:
        t = f'{h}:{m:02d}:{s:02d}'
    elif m:
        t = f'{m}:{s:02d}'
    else:
        t = f'{s}'
    return t + ('.' + frac if frac else '')


def temps_de_parts(h, m, s, frac):
    return round(h * 3600 + m * 60 + s + (int(frac) / 10 ** len(frac) if frac else 0), 2)


def llegeix_temps(valor, tipus, on):
    """Retorna (text 'm:ss.cc', segons, notes) o None. tipus: el ctype de xlrd."""
    if tipus in (xlrd.XL_CELL_NUMBER, xlrd.XL_CELL_DATE):
        v = float(valor)
        seg = v * 86400 if v < 1 else v      # < 1: fracció de dia (format hora d'Excel)
        seg = round(seg, 2)
        m, s = divmod(seg, 60)
        h, m = divmod(int(m), 60)
        s_enter = int(round(s * 100)) // 100
        cent = int(round(s * 100)) % 100
        return format_temps(h, m, s_enter, f'{cent:02d}'), seg, []
    text = str(valor).strip()
    if not text:
        return None
    if '?' in text:
        avis('Temps dubtosos', f'{on}: "{text}" porta interrogants')
    notes = notes_de(text)
    net = NOTA_RE.sub('', text).strip()
    # Format dels màsters: 1'03''03, 28''53, 1.09'09''70
    m = TEMPS_MASTER_RE.match(net)
    if m:
        h, mi, s, frac = int(m.group(1) or 0), int(m.group(2) or 0), int(m.group(3)), m.group(4)
    else:
        grups = re.findall(r'\d+', net)
        if len(grups) == 2 and len(grups[0]) == 3 and int(grups[0]) >= 60:   # ",242,73" -> 2:42.73
            grups = [grups[0][0], grups[0][1:], grups[1]]
        if len(grups) == 2:
            h, mi, s, frac = 0, 0, int(grups[0]), grups[1]
        elif len(grups) == 3:
            h, mi, s, frac = 0, int(grups[0]), int(grups[1]), grups[2]
        elif len(grups) == 4:
            h, mi, s, frac = int(grups[0]), int(grups[1]), int(grups[2]), grups[3]
        else:
            avis('Cel·les que no s\'han pogut llegir', f'{on}: temps "{text}"')
            return None
    if s >= 60 or (h and mi >= 60) or len(frac) > 2:
        avis('Cel·les que no s\'han pogut llegir', f'{on}: temps "{text}" (format estrany)')
        return None
    return format_temps(h, mi, s, frac), temps_de_parts(h, mi, s, frac), notes


# ---------------------------------------------------------------------------
# Dates
# ---------------------------------------------------------------------------
def llegeix_data(valor, tipus, datemode, on):
    """Retorna {'data': 'AAAA-MM-DD'} o {'dataText': '...'} o {}."""
    if tipus in (xlrd.XL_CELL_NUMBER, xlrd.XL_CELL_DATE):
        try:
            return {'data': xlrd.xldate_as_datetime(valor, datemode).date().isoformat()}
        except Exception:
            avis('Cel·les que no s\'han pogut llegir', f'{on}: data {valor!r}')
            return {}
    text = str(valor).strip()
    if not text:
        return {}
    if '?' in text:
        avis('Dates dubtoses', f'{on}: "{text}" porta interrogants')
    m = re.fullmatch(r'(\d{1,2})\D+(\d{1,2})\D+(\d{4})', text.replace('?', '').strip())
    if m:
        d, mes, a = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            return {'data': date(a, mes, d).isoformat()}
        except ValueError:
            pass
    avis('Cel·les que no s\'han pogut llegir', f'{on}: data "{text}" (es mostra tal com és)')
    return {'dataText': text}


# ---------------------------------------------------------------------------
# Fitxers
# ---------------------------------------------------------------------------
def data_del_nom(nom):
    m = re.search(r'(\d{1,2})-(\d{1,2})-(\d{2,4})', nom)
    if not m:
        return None
    d, mes, a = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if a < 100:
        a += 2000
    try:
        return date(a, mes, d)
    except ValueError:
        return None


def tria_fitxer(patro, descripcio):
    candidats = [f for f in EXCEL.iterdir() if f.suffix.lower() in ('.xls', '.xlsx') and re.match(patro, f.name, re.I)]
    if not candidats:
        sys.exit(f'No trobo l\'Excel de {descripcio} a {EXCEL} (nom que comenci per "{patro.strip("^")}")')
    candidats.sort(key=lambda f: (data_del_nom(f.name) or date.min, f.stat().st_mtime))
    if len(candidats) > 1:
        avis('Fitxers', f'Hi ha {len(candidats)} Excel de {descripcio}: faig servir el més recent, "{candidats[-1].name}"')
    return candidats[-1]


ESTILS = {
    'LIBRES': 'lliure', 'LIBRE': 'lliure', 'CROL': 'lliure',
    'ESPALDA': 'esquena', 'BRAZA': 'braca', 'MARIPOSA': 'papallona', 'ESTILOS': 'estils',
}


# ---------------------------------------------------------------------------
# Excel de base i absoluts
# ---------------------------------------------------------------------------
def es_temps(cel):
    if cel.ctype in (xlrd.XL_CELL_NUMBER, xlrd.XL_CELL_DATE):
        return cel.value < 1000
    if cel.ctype == xlrd.XL_CELL_TEXT:
        t = cel.value.strip()
        return bool(t) and bool(re.fullmatch(r"[\d\s.,:'´`]+\s*(\(\s*p\s*\)|/\s*e\s*/|\?+)?\s*", t, re.I)) and any(c.isdigit() for c in t)
    return False


def fila_de_temps(full, r, columnes):
    cels = [full.cell(r, c) for c in columnes if c < full.ncols and full.cell(r, c).ctype not in (0, 6)]
    return bool(cels) and sum(es_temps(c) for c in cels) * 2 >= len(cels)


def llegeix_base(fitxer):
    llibre = xlrd.open_workbook(str(fitxer))
    records = []
    for full in llibre.sheets():
        nom_full = full.name.lower()
        sexe = 'M' if 'masc' in nom_full else 'F' if 'fem' in nom_full else None
        piscina = 25 if '25' in nom_full else 50 if '50' in nom_full else None
        if not sexe or not piscina:
            if full.nrows:
                avis('Fitxers', f'Base: la pestanya "{full.name}" no diu sexe i piscina al nom: no es fa servir')
            continue
        # Capçalera: columna -> categoria
        cats, fila_cap = {}, None
        for r in range(min(full.nrows, 10)):
            for c in range(full.ncols):
                v = str(full.cell_value(r, c)).strip().upper()
                m = re.fullmatch(r'(\d+)\s*AÑOS', v)
                if m:
                    cats[c] = m.group(1)
                elif v == 'ABSOLUTO':
                    cats[c] = 'abs'
            if cats:
                fila_cap = r
                break
        if not cats:
            avis('Fitxers', f'Base: no trobo la fila de categories a "{full.name}"')
            continue
        columnes = sorted(cats)
        # Columnes amb dades que no tenen categoria a la capçalera
        for c in range(1, full.ncols):
            if c not in cats and any(full.cell(r, c).ctype not in (0, 6) for r in range(fila_cap + 1, full.nrows)):
                exemple = next(str(full.cell_value(r, c)) for r in range(fila_cap + 1, full.nrows) if full.cell(r, c).ctype not in (0, 6))
                avis('Fitxers', f'Base "{full.name}": la columna {xlrd.colname(c)} té dades però no té categoria a la capçalera (p. ex. "{exemple}"): no es fa servir')
        # Etiquetes de prova a la columna A
        etiquetes = []
        for r in range(fila_cap + 1, full.nrows):
            v = str(full.cell_value(r, 0)).strip()
            if not v:
                continue
            m = re.fullmatch(r'(\d+)\s+([A-ZÑ]+)', v.upper())
            mr = re.fullmatch(r'4\s*X\s*(\d+)\s*(.*)', v.upper())
            if m and m.group(2) in ESTILS:
                etiquetes.append((r, int(m.group(1)), ESTILS[m.group(2)], False))
            elif mr:
                resta = mr.group(2).strip(' .')
                estil = 'lliure' if resta.startswith('L') else 'estils' if resta.startswith('E') else None
                if not estil:
                    avis('Cel·les que no s\'han pogut llegir', f'Base "{full.name}" fila {r + 1}: prova "{v}"')
                    continue
                etiquetes.append((r, int(mr.group(1)), estil, True))
            elif re.search(r'\w', v):
                avis('Cel·les que no s\'han pogut llegir', f'Base "{full.name}" fila {r + 1}: "{v}" a la columna de proves')
        ocupat_fins = fila_cap
        for i, (r, dist, estil, relleu) in enumerate(etiquetes):
            fi = (etiquetes[i + 1][0] - 1) if i + 1 < len(etiquetes) else full.nrows - 1
            # Alguns blocs porten l'etiqueta a la fila del temps i els noms a la fila de sobre
            inici = r - 1 if fila_de_temps(full, r, columnes) and r - 1 > ocupat_fins else r
            fila_t = next((x for x in range(inici, fi + 1) if fila_de_temps(full, x, columnes)), None)
            buit = all(full.cell(x, c).ctype in (0, 6) for x in range(r, fi + 1) for c in columnes if c < full.ncols)
            if fila_t is None:
                if not buit:
                    avis('Cel·les que no s\'han pogut llegir', f'Base "{full.name}" fila {r + 1}: no trobo la fila de temps')
                continue
            if i + 1 < len(etiquetes) and fila_de_temps(full, etiquetes[i + 1][0], columnes):
                fi = min(fi, etiquetes[i + 1][0] - 2)  # la fila de noms del bloc següent
            files_noms = list(range(inici, fila_t))
            fila_lloc, fila_data = fila_t + 1, fila_t + 2
            ocupat_fins = max(fila_data, fila_t)
            for c in columnes:
                on = f'Base {"masculí" if sexe == "M" else "femení"} {piscina} m, {dist} {estil}{" (relleu)" if relleu else ""}, {cats[c] if cats[c] != "abs" else "absolut"}'
                cel = lambda rr: full.cell(rr, c) if rr < full.nrows and c < full.ncols else None
                noms = []
                for rr in files_noms:
                    x = cel(rr)
                    if x and x.ctype == xlrd.XL_CELL_TEXT and x.value.strip():
                        noms += [n for n in re.split(r'\s*/\s*', x.value.strip()) if n]
                ct = cel(fila_t)
                if not ct or ct.ctype in (0, 6) or (ct.ctype == xlrd.XL_CELL_TEXT and not ct.value.strip()):
                    if noms:
                        avis('Cel·les que no s\'han pogut llegir', f'{on}: hi ha nom ({", ".join(noms)}) però no temps')
                    continue
                t = llegeix_temps(ct.value, ct.ctype, on)
                rec = {'grup': 'base', 'sexe': sexe, 'piscina': piscina, 'estil': estil, 'dist': dist,
                       'relleu': relleu, 'cat': cats[c], 'noms': noms}
                if t:
                    rec['temps'], rec['seg'], notes = t
                    if notes:
                        rec['nota'] = ' '.join(notes)
                else:
                    rec['temps'] = str(ct.value).strip()
                cl, cd = cel(fila_lloc), cel(fila_data)
                # Lloc i data intercanviats (la data a la fila del lloc i el lloc a la de la data)
                if (cl and cd and cl.ctype in (xlrd.XL_CELL_NUMBER, xlrd.XL_CELL_DATE) and cl.value > 1000
                        and cd.ctype == xlrd.XL_CELL_TEXT and not re.search(r'\d', cd.value)):
                    avis('Corregit automàticament', f'{on}: el lloc i la data estaven intercanviats')
                    cl, cd = cd, cl
                if cl and cl.ctype == xlrd.XL_CELL_TEXT and cl.value.strip():
                    rec['lloc'] = cl.value.strip()
                if cd and cd.ctype not in (0, 6):
                    rec.update(llegeix_data(cd.value, cd.ctype, llibre.datemode, on))
                rec['_on'] = on
                records.append(rec)
    return records


# ---------------------------------------------------------------------------
# Excel de màsters
# ---------------------------------------------------------------------------
LLOC_ANY_RE = re.compile(r"^(.*?)\s*'\s*(\d{2})$|^(.*?)\s+(\d{4})$")


def lloc_i_any(text, any_max, on):
    text = ' '.join(text.split())
    m = LLOC_ANY_RE.match(text)
    if not m:
        if text:
            avis('Dates dubtoses', f'{on}: "{text}" no porta any')
        return text, None
    if m.group(2):
        lloc, a = m.group(1), int(m.group(2))
        a += 2000 if a <= any_max % 100 else 1900
    else:
        lloc, a = m.group(3), int(m.group(4))
    if a < 2000 or a > any_max:
        avis('Dates dubtoses', f'{on}: any {a} ("{text}")')
    return lloc.strip(" '"), a


def llegeix_master(fitxer, any_max):
    llibre = xlrd.open_workbook(str(fitxer))
    full = llibre.sheet_by_index(0)
    for altre in llibre.sheets()[1:]:
        if altre.nrows:
            avis('Fitxers', f'Màsters: la pestanya "{altre.name}" té dades però només es llegeix la primera')
    records, equip = [], []
    piscina, estil, cats, cats_relleu, a_equip = None, None, {}, {}, False
    for r in range(full.nrows):
        fila = [str(full.cell_value(r, c)).strip() for c in range(full.ncols)]
        b = fila[1].upper() if full.ncols > 1 else ''
        if b.startswith('PISC'):
            m = re.search(r'(25|50)', b)
            piscina = int(m.group(1)) if m else None
            continue
        if any(v.upper() == 'PRE-MASTER' for v in fila):
            cats = {c: ('pre' if v.upper() == 'PRE-MASTER' else v.strip('>')) for c, v in enumerate(fila) if re.fullmatch(r'PRE-MASTER|>\d+', v.upper())}
            continue
        if fila[0].upper() == 'EQUIPO':
            a_equip = True
        etiqueta = fila[2] if full.ncols > 2 else ''
        if a_equip:
            if etiqueta:
                equip.append(llegeix_equip(etiqueta, fila[3] if full.ncols > 3 else '', any_max))
            continue
        if not etiqueta:
            continue
        e = etiqueta.upper()
        if e in ESTILS or e == 'RELEVOS':
            estil = ESTILS.get(e, 'relleus')
            if e == 'RELEVOS':
                nous = {c: v.strip('>') for c, v in enumerate(fila) if re.fullmatch(r'>\d+', v)}
                cats_relleu = {**cats_relleu, **nous}   # a 50 m la capçalera de relleus és més curta
            continue
        mi = re.fullmatch(r'(\d+)\s*([MFX])', e)
        mr = re.fullmatch(r'4\s*X\s*(\d+)\s+(LL|EST)\s+([MFX])', e)
        if mi:
            dist, sexe, relleu, est = int(mi.group(1)), mi.group(2), False, estil
        elif mr:
            dist, sexe, relleu, est = int(mr.group(1)), mr.group(3), True, 'lliure' if mr.group(2) == 'LL' else 'estils'
        else:
            avis('Cel·les que no s\'han pogut llegir', f'Màsters fila {r + 1}: prova "{etiqueta}"')
            continue
        mapa = cats_relleu if relleu else cats
        for c in range(3, full.ncols):
            cel = full.cell(r, c)
            if cel.ctype != xlrd.XL_CELL_TEXT or not cel.value.strip():
                continue
            cat = mapa.get(c)
            on = f'Màsters {"masculí" if sexe == "M" else "femení" if sexe == "F" else "mixt"} {piscina} m, {etiqueta}, {("+" + cat) if cat and cat != "pre" else "pre-màster" if cat else "?"}'
            if not cat:
                avis('Cel·les que no s\'han pogut llegir', f'Màsters fila {r + 1} columna {xlrd.colname(c)}: sense categoria ("{cel.value}")')
                continue
            linies = [l.strip() for l in cel.value.split('\n') if l.strip()]
            i_t = next((i for i, l in enumerate(linies) if "''" in l or re.fullmatch(r"[\d.,:' ]+", l)), None)
            if i_t is None:
                avis('Cel·les que no s\'han pogut llegir', f'{on}: "{cel.value!r}"')
                continue
            rec = {'grup': 'master', 'sexe': sexe, 'piscina': piscina, 'estil': est, 'dist': dist,
                   'relleu': relleu, 'cat': cat, 'noms': linies[:i_t]}
            t = llegeix_temps(linies[i_t], xlrd.XL_CELL_TEXT, on)
            if t:
                rec['temps'], rec['seg'], notes = t
                if notes:
                    rec['nota'] = ' '.join(notes)
            else:
                rec['temps'] = linies[i_t]
            lloc, a = lloc_i_any(' '.join(linies[i_t + 1:]), any_max, on)
            if lloc:
                rec['lloc'] = lloc
            if a:
                rec['any'] = a
            rec['_on'] = on
            records.append(rec)
    return records, equip


CAMPIONATS = {
    'CTO ESPAÑA INV': 'esp-hivern', 'CTO ESPAÑA VER': 'esp-estiu',
    'CTO CATALUNYA INV': 'cat-hivern', 'CTO CATALUNYA VER': 'cat-estiu',
    'CTO ESPAÑA AA': 'esp-ao', 'CTO CATALUNYA AA': 'cat-ao',
    'CTO ESPAÑA FONDO': 'esp-fons', 'CTO CATALUNYA FONS': 'cat-fons',
}


def llegeix_equip(nom, text, any_max):
    e = {'camp': CAMPIONATS.get(' '.join(nom.upper().split()))}
    if not e['camp']:
        e['camp'] = majuscules_inicials(nom)
        avis('Cel·les que no s\'han pogut llegir', f'Màsters equip: campionat "{nom}" desconegut (es mostra tal com és)')
    linies = [l.strip() for l in text.split('\n') if l.strip()]
    resta = []
    for l in linies:
        u = l.upper()
        if m := re.fullmatch(r'PUESTO\s+(\d+)', u):
            e['pos'] = int(m.group(1))
        elif m := re.fullmatch(r'(\d+)\s+PUNTOS?', u):
            e['punts'] = int(m.group(1))
        elif m := re.fullmatch(r'(\d+)\s+(ORO|OROS|PLATA|PLATAS|BRONCE|BRONCES)', u):
            e[{'O': 'or', 'P': 'plata', 'B': 'bronze'}[m.group(2)[0]]] = int(m.group(1))
        else:
            resta.append(l)
    lloc, a = lloc_i_any(' '.join(resta), any_max, f'Màsters equip, {nom}')
    if lloc:
        e['lloc'] = lloc
    if a:
        e['any'] = a
    return e


# ---------------------------------------------------------------------------
# Noms i llocs
# ---------------------------------------------------------------------------
def unifica_noms(records, alies):
    """Posa cada nom en la forma bona: àlies de correccions.json + variants (accents, segon cognom)."""
    alies = {clau(k): majuscules_inicials(v) for k, v in alies.items()}
    net = lambda n: alies.get(clau(majuscules_inicials(n)), majuscules_inicials(n))
    for r in records:
        r['noms'] = [net(n) for n in r['noms']]
    vegades = Counter(n for r in records for n in r['noms'])
    per_clau = defaultdict(Counter)
    for n, k in vegades.items():
        per_clau[clau(n)][n] += k
    # Forma preferida per a cada clau: la que porta més accents; si empaten, la més freqüent
    millor = {k: max(c, key=lambda n: (sum(ch != sense_accents(ch) for ch in n), c[n])) for k, c in per_clau.items()}
    # "Jan Paulet" -> "Jan Paulet Martínez" si només hi ha un nom més llarg que hi encaixi
    claus = list(millor)
    fusions = {}
    for k in claus:
        p = k.split()
        if len(p) < 2:
            continue
        llargs = [k2 for k2 in claus if k2 != k and k2.split()[:len(p)] == p]
        llargs = [k2 for k2 in llargs if not any(k3 != k2 and k3.split()[:len(k2.split())] == k2.split() for k3 in llargs)]
        if len(llargs) == 1:
            fusions[k] = llargs[0]
        elif len(llargs) > 1:
            avis('Noms semblants (revisa si són la mateixa persona)', f'"{millor[k]}" pot ser {" o ".join(chr(34) + millor[x] + chr(34) for x in llargs)}: no s\'ajunten')
    def final(k):
        while k in fusions:
            k = fusions[k]
        return k
    canvis = defaultdict(set)
    for r in records:
        nous = []
        for n in r['noms']:
            f = millor[final(clau(n))]
            if f != n:
                canvis[f].add(n)
            nous.append(f)
        r['noms'] = nous
    for f, vs in sorted(canvis.items()):
        avis('Noms unificats automàticament', f'{f}  ←  {", ".join(sorted(vs))}')
    # Noms que s'assemblen molt però no s'han ajuntat (possibles faltes)
    finals = sorted({n for r in records for n in r['noms']})
    for i, a in enumerate(finals):
        for b in finals[i + 1:]:
            ka, kb = clau(a), clau(b)
            if abs(len(ka) - len(kb)) <= 2 and distancia(ka, kb) <= 2 and ka.split()[0][:3] == kb.split()[0][:3]:
                avis('Noms semblants (revisa si són la mateixa persona)', f'"{a}" i "{b}"')


def distancia(a, b):
    if len(a) < len(b):
        a, b = b, a
    ant = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        act = [i]
        for j, cb in enumerate(b, 1):
            act.append(min(ant[j] + 1, act[j - 1] + 1, ant[j - 1] + (ca != cb)))
        ant = act
    return ant[-1]


def unifica_llocs(records, equip, alies):
    alies = {clau(k): v for k, v in alies.items()}
    vistos = Counter()
    for r in records + equip:
        if r.get('lloc'):
            parts = [p.strip() for p in r['lloc'].split('/')]
            parts = [alies.get(clau(p), majuscules_inicials(p)) for p in parts]
            r['lloc'] = ' / '.join(parts)
            vistos[r['lloc']] += 1
    return vistos


# ---------------------------------------------------------------------------
# Correccions puntuals (correccions.json -> "registres")
# ---------------------------------------------------------------------------
def id_record(r):
    prova = f'{"4x" if r["relleu"] else ""}{r["dist"]}-{r["estil"]}'
    return f'{r["grup"]}|{r["sexe"]}|{r["piscina"]}|{prova}|{r["cat"]}'


def aplica_correccions(records, correccions):
    per_id = {id_record(r): r for r in records}
    usades = set()
    for idr, canvis in correccions.items():
        if idr.startswith('_'):
            continue
        r = per_id.get(idr)
        if not r:
            avis('Correccions que no s\'han aplicat', f'"{idr}": no hi ha cap rècord amb aquest identificador')
            continue
        usades.add(idr)
        if canvis.get('ometre'):
            records.remove(r)
            continue
        for camp, valor in canvis.items():
            if camp.startswith('_'):
                continue
            if camp == 'temps':
                t = llegeix_temps(valor, xlrd.XL_CELL_TEXT, idr)
                if t:
                    r['temps'], r['seg'], notes = t
                    if notes:
                        r['nota'] = ' '.join(notes)
            elif camp == 'data':
                r.pop('dataText', None)
                r['data'] = valor
            elif camp == 'noms':
                r['noms'] = valor if isinstance(valor, list) else [valor]
            elif camp in ('lloc', 'any', 'nota'):
                r[camp] = valor
            else:
                avis('Correccions que no s\'han aplicat', f'"{idr}": camp "{camp}" desconegut')
        r['_corregit'] = True
    return usades


# ---------------------------------------------------------------------------
# Comprovacions
# ---------------------------------------------------------------------------
def any_de(r):
    if r.get('data'):
        return int(r['data'][:4])
    return r.get('any')


def comprova_edats(records):
    """L'any de naixement que surt de cada rècord (any - edat) ha de quadrar entre els rècords del mateix nedador."""
    per_nom = defaultdict(list)
    for r in records:
        if r['relleu'] or len(r['noms']) != 1 or r['cat'] == 'abs' or not any_de(r):
            continue
        a = any_de(r)
        if r['grup'] == 'base':
            edat = int(r['cat'])
            interval = (a - edat - 1, a - edat + 1)
        else:
            edat = 20 if r['cat'] == 'pre' else int(r['cat'])
            interval = (a - edat - 5, a - edat + 1)
        per_nom[r['noms'][0]].append((interval, r))
    for nom, llista in per_nom.items():
        if len(llista) < 2:
            continue
        # Any de naixement que encaixa amb més rècords
        punts = Counter()
        for (lo, hi), _ in llista:
            for x in range(lo, hi + 1):
                punts[x] += 1
        millor, quants = punts.most_common(1)[0]
        if quants < 2 or quants == len(llista):
            continue
        for (lo, hi), r in llista:
            if not lo <= millor <= hi:
                quan = r.get('data') or r.get('any')
                avis('Dates que no quadren amb l\'edat',
                     f'{r["_on"]}: {nom}, {quan}. Pels altres rècords, va néixer cap al {millor}{" (ja corregit)" if r.get("_corregit") else ""}  →  id "{id_record(r)}"')


def comprova_absoluts(records):
    absoluts = {(r['sexe'], r['piscina'], r['estil'], r['dist'], r['relleu']): r for r in records if r['grup'] == 'base' and r['cat'] == 'abs'}
    for r in records:
        if r['grup'] != 'base' or r['cat'] == 'abs' or 'seg' not in r:
            continue
        a = absoluts.get((r['sexe'], r['piscina'], r['estil'], r['dist'], r['relleu']))
        if a and 'seg' in a and r['seg'] < a['seg']:
            avis('Rècords més ràpids que l\'absolut', f'{r["_on"]}: {r["temps"]} ({", ".join(r["noms"])}) és més ràpid que l\'absolut {a["temps"]} ({", ".join(a["noms"])})')


# ---------------------------------------------------------------------------
def main():
    correccions = json.loads(CORRECCIONS.read_text(encoding='utf-8')) if CORRECCIONS.exists() else {}
    f_base = tria_fitxer(r'^tabla', 'rècords de base i absoluts')
    f_master = tria_fitxer(r'^records', 'rècords màster')
    d_base = data_del_nom(f_base.name)
    d_master = data_del_nom(f_master.name)
    any_max = max(d for d in (d_base, d_master, date.today()) if d).year

    records = llegeix_base(f_base)
    rec_master, equip = llegeix_master(f_master, any_max)
    records += rec_master

    unifica_noms(records, correccions.get('noms', {}))
    unifica_llocs(records, equip, correccions.get('llocs', {}))
    aplica_correccions(records, correccions.get('registres', {}))
    comprova_edats(records)
    comprova_absoluts(records)

    ordre_estil = ['lliure', 'esquena', 'braca', 'papallona', 'estils']
    ordre_cat = lambda c: -1 if c == 'pre' else 999 if c == 'abs' else int(c)
    records.sort(key=lambda r: (r['grup'] != 'base', r['sexe'], r['piscina'], r['relleu'], ordre_estil.index(r['estil']), r['dist'], ordre_cat(r['cat'])))
    sortida = []
    for r in records:
        o = {k: v for k, v in r.items() if not k.startswith('_')}
        if not o['relleu']:
            del o['relleu']
        sortida.append(o)

    dades = {
        'fonts': {
            'base': {'fitxer': f_base.name, 'data': d_base.isoformat() if d_base else None},
            'master': {'fitxer': f_master.name, 'data': d_master.isoformat() if d_master else None},
        },
        'records': sortida,
        'equip': equip,
    }
    cap = ('/* =====================================================================\n'
           '   RÈCORDS DEL CLUB · FITXER GENERAT: no l\'editis a mà.\n'
           '   Es crea amb records/generar_records.py a partir dels Excel de\n'
           '   records/excel/ (vegeu records/COM-ACTUALITZAR.md).\n'
           '   ===================================================================== */\n')
    linies = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in sortida)
    js = (cap + 'window.RECORDS = {\n'
          f'"fonts":{json.dumps(dades["fonts"], ensure_ascii=False)},\n'
          f'"equip":{json.dumps(equip, ensure_ascii=False)},\n'
          f'"records":[\n{linies}\n]}};\n')
    SORTIDA.write_text(js, encoding='utf-8')

    # Informe
    linies_inf = [f'RÈCORDS DEL CLUB · revisió generada el {date.today().strftime("%d/%m/%Y")}',
                  f'Base i absoluts: {f_base.name}', f'Màsters: {f_master.name}',
                  f'Rècords: {sum(r["grup"] == "base" for r in records)} de base i absoluts, {sum(r["grup"] == "master" for r in records)} màsters; {len(equip)} classificacions per equips', '']
    ordre = ['Fitxers', 'Cel·les que no s\'han pogut llegir', 'Corregit automàticament','Correccions que no s\'han aplicat', 'Dates que no quadren amb l\'edat',
             'Dates dubtoses', 'Temps dubtosos', 'Rècords més ràpids que l\'absolut', 'Noms semblants (revisa si són la mateixa persona)', 'Noms unificats automàticament']
    for s in ordre + [s for s in avisos if s not in ordre]:
        if avisos.get(s):
            linies_inf += [f'== {s} ({len(avisos[s])}) ==', *[f'  · {a}' for a in avisos[s]], '']
    INFORME.write_text('\n'.join(linies_inf), encoding='utf-8')
    print('\n'.join(linies_inf[:5]))
    print(f'Escrit {SORTIDA.relative_to(WEB)} ({SORTIDA.stat().st_size // 1024} KB)')
    for s in ordre:
        if avisos.get(s):
            print(f'  {s}: {len(avisos[s])}')
    print(f'Detalls a {INFORME.relative_to(WEB)}')


if __name__ == '__main__':
    main()
