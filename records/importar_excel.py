#!/usr/bin/env python3
"""
RÈCORDS DEL CLUB · genera dades/records.js a partir de l'Excel consolidat
records/Records CN Prat.xlsx (el que fa exportar_excel.py i el club corregeix a mà).

Llegeix les tres pestanyes (Másters, Resto de categorías, Campeonatos másters) i
escriu dades/records.js. Les fonts (fitxer i data d'actualització) es mantenen.

Rècord compartit (individual, dues o més persones amb llocs i dates diferents):
a l'Excel, els noms separats per comes i el lloc i la data separats per " / ",
en el mateix ordre. Per exemple:
    Nadador/a: Pau Martí Prieto, Guzmán Castilla Estrada
    Lugar:     Viladecans / Eivissa
    Fecha:     06/2022 / 04/2023
A la web cada persona surt amb el seu lloc i la seva data.

Registre de canvis: compara el records.js d'abans amb el nou i afegeix el que ha
canviat a dades/records-canvis.js (es veu a records-canvis.html, que no surt al
menú). Si es fa més d'un cop el mateix dia, els canvis s'ajunten en una entrada.

Ús:  python records/importar_excel.py [Excel.xlsx] [sortida.js] [--nota "Text"]
"""
import json
import re
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path

from openpyxl import load_workbook

CARPETA = Path(__file__).resolve().parent
WEB = CARPETA.parent
ARGS, NOTA = [], ''
_a = sys.argv[1:]
while _a:
    x = _a.pop(0)
    if x == '--nota':
        NOTA = _a.pop(0).strip() if _a else ''
    else:
        ARGS.append(x)
ENTRADA = Path(ARGS[0]) if len(ARGS) > 0 else CARPETA / 'Records CN Prat.xlsx'
SORTIDA = Path(ARGS[1]) if len(ARGS) > 1 else WEB / 'dades' / 'records.js'
CANVIS = SORTIDA.parent / 'records-canvis.js'

ESTILS = {'libre': 'lliure', 'espalda': 'esquena', 'braza': 'braca', 'mariposa': 'papallona', 'estilos': 'estils'}
ORDRE_ESTIL = ['lliure', 'esquena', 'braca', 'papallona', 'estils']
SEXES = {'femenino': 'F', 'masculino': 'M', 'mixto': 'X'}
CAMPIONATS = {
    'campeonato de españa de invierno': 'esp-hivern', 'campeonato de españa de verano': 'esp-estiu',
    'campeonato de cataluña de invierno': 'cat-hivern', 'campeonato de cataluña de verano': 'cat-estiu',
    'campeonato de españa de aguas abiertas': 'esp-ao', 'campeonato de cataluña de aguas abiertas': 'cat-ao',
    'campeonato de españa de fondo': 'esp-fons', 'campeonato de cataluña de fondo': 'cat-fons',
}

avisos = []


def text(v):
    return ' '.join(str(v).split()) if v is not None else ''


# ---------------------------------------------------------------------------
def segons(v):
    """Temps de la cel·la -> segons (hora d'Excel, número o text '1:05,43')."""
    if isinstance(v, time):
        return v.hour * 3600 + v.minute * 60 + v.second + v.microsecond / 1e6
    if isinstance(v, timedelta):
        return v.total_seconds()
    if isinstance(v, datetime):
        return segons(v.time())
    if isinstance(v, (int, float)):
        return v * 86400 if v < 1 else float(v)
    grups = re.findall(r'\d+', text(v))
    if len(grups) < 2:
        return None
    *resta, s, cent = grups
    t = int(s) + int(cent) / 10 ** len(cent)
    for i, x in enumerate(reversed(resta)):
        t += int(x) * 60 ** (i + 1)
    return t


def format_temps(seg):
    cent = int(round(seg * 100))
    s, c = divmod(cent, 100)
    m, s = divmod(s, 60)
    h, m = divmod(m, 60)
    if h:
        return f'{h}:{m:02d}:{s:02d}.{c:02d}'
    return f'{m}:{s:02d}.{c:02d}' if m else f'{s}.{c:02d}'


def data(v):
    """Data de la cel·la -> {'data': 'AAAA-MM-DD' o 'AAAA-MM'} o {'dataText': ...} o {}."""
    if isinstance(v, datetime):
        return {'data': v.date().isoformat()}
    if isinstance(v, date):
        return {'data': v.isoformat()}
    t = text(v)
    if not t:
        return {}
    if m := re.fullmatch(r'(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})', t):
        try:
            return {'data': date(int(m.group(3)), int(m.group(2)), int(m.group(1))).isoformat()}
        except ValueError:
            pass
    if m := re.fullmatch(r'(\d{1,2})\s*[/.-]\s*(\d{4})', t):          # mes i any: 06/2022
        if 1 <= int(m.group(1)) <= 12:
            return {'data': f'{m.group(2)}-{int(m.group(1)):02d}'}
    if re.fullmatch(r'\d{4}', t):
        return {'data': t}
    return {'dataText': t}


def parts(t):
    """'Viladecans / Eivissa' -> ['Viladecans', 'Eivissa'] (la barra separa si té un espai al costat)."""
    return [p.strip() for p in re.split(r'\s+/\s*|\s*/\s+', t) if p.strip()] if t else []


# ---------------------------------------------------------------------------
def llegeix_records(ws, grup):
    records = []
    for i, fila in enumerate(ws.iter_rows(min_row=5, max_col=9, values_only=True), 5):
        sexe, pisc, prova, cat, temps, obs, noms, lloc, quan = fila
        if not sexe or not prova:
            continue
        on = f'{ws.title} fila {i}'
        mp = re.fullmatch(r'(4x)?(\d+) m (\w+)', text(prova).lower())
        sx = SEXES.get(text(sexe).lower())
        if not mp or not sx or mp.group(3) not in ESTILS:
            avisos.append(f'{on}: no entenc la prova o el sexe ("{sexe}", "{prova}"): no es fa servir')
            continue
        c = text(cat).lower()
        cat = 'abs' if c == 'absoluto' else 'pre' if c.startswith('pre') else re.sub(r'\D', '', c)
        if not cat:
            avisos.append(f'{on}: categoria "{c}" desconeguda: no es fa servir')
            continue
        r = {'grup': grup, 'sexe': sx, 'piscina': int(re.sub(r'\D', '', text(pisc)) or 25),
             'estil': ESTILS[mp.group(3)], 'dist': int(mp.group(2)), 'relleu': bool(mp.group(1)), 'cat': cat}
        r['noms'] = [n.strip() for n in re.split(r'\s*[,/]\s*', text(noms)) if n.strip()]
        seg = segons(temps)
        if seg is None:
            avisos.append(f'{on}: temps "{temps}" il·legible: no es fa servir')
            continue
        r['temps'], r['seg'] = format_temps(seg), round(seg, 2)
        if text(obs):
            r['nota'] = text(obs)
        llocs, dates = parts(text(lloc)), parts(text(quan)) if isinstance(quan, str) else [quan]
        if not r['relleu'] and len(r['noms']) > 1 and len(dates) > 1:
            # Rècord compartit: cada persona amb el seu lloc i la seva data
            if len(dates) != len(r['noms']) or len(llocs) not in (1, len(r['noms'])):
                avisos.append(f'{on}: rècord compartit amb {len(r["noms"])} noms, {len(llocs)} llocs i {len(dates)} dates: no quadren')
            else:
                if len(llocs) == 1:
                    llocs *= len(r['noms'])
                r['compartit'] = [{'nom': n, 'lloc': l, **data(d)} for n, l, d in zip(r['noms'], llocs, dates)]
                records.append(r)
                continue
        if text(lloc):
            r['lloc'] = text(lloc)
        if grup == 'master':
            if quan not in (None, ''):
                try:
                    r['any'] = int(quan)
                except (TypeError, ValueError):
                    r['dataText'] = text(quan)
        else:
            r.update(data(quan))
        if r.get('dataText'):
            avisos.append(f'{on}: data "{r["dataText"]}" no es pot llegir: surt tal com és')
        records.append(r)
    return records


def llegeix_equip(ws):
    equip = []
    for fila in ws.iter_rows(min_row=5, max_col=8, values_only=True):
        camp, a, lloc, pos, punts, oro, plata, bronce = fila
        if not camp or pos is None:
            continue
        e = {'camp': CAMPIONATS.get(text(camp).lower(), text(camp))}
        for k, v in (('pos', pos), ('punts', punts), ('or', oro), ('plata', plata), ('bronze', bronce)):
            if v not in (None, ''):
                e[k] = int(v)
        if lloc:
            e['lloc'] = text(lloc)
        if a:
            e['any'] = int(a)
        equip.append(e)
    return equip


# ---------------------------------------------------------------------------
# Registre de canvis
# ---------------------------------------------------------------------------
IDENTITAT = ('grup', 'sexe', 'piscina', 'estil', 'dist', 'relleu', 'cat')


def llegeix_js(fitxer):
    """'window.X = {...};' -> el valor JSON (el comentari de capçalera no porta '=')."""
    s = fitxer.read_text(encoding='utf-8')
    return json.loads(s[s.index('=', s.index('window.')) + 1:].strip().rstrip(';'))


def id_record(r):
    return f'{r["grup"]}|{r["sexe"]}|{r["piscina"]}|{"4x" if r.get("relleu") else ""}{r["dist"]}-{r["estil"]}|{r["cat"]}'


def contingut(r):
    """El que es compara d'un rècord: tot menys la prova (que és la clau) i el text del temps."""
    return {k: v for k, v in r.items() if k not in IDENTITAT and k != 'temps'}


def registra_canvis(abans, records, equip):
    ant = {id_record(r): r for r in abans.get('records', [])}
    nou = {id_record(r): r for r in records}
    net = lambda r: {k: v for k, v in r.items() if k not in IDENTITAT and k != 'seg'} if r else None
    canvis = []
    for k in list(ant) + [k for k in nou if k not in ant]:
        a, n = ant.get(k), nou.get(k)
        if a and n and contingut(a) == contingut(n):
            continue
        r = n or a
        canvis.append({'id': k, **{c: r[c] for c in IDENTITAT if c in r}, 'abans': net(a), 'ara': net(n)})
    eq_ant = {e['camp']: e for e in abans.get('equip', [])}
    eq_nou = {e['camp']: e for e in equip}
    for k in list(eq_ant) + [k for k in eq_nou if k not in eq_ant]:
        if eq_ant.get(k) != eq_nou.get(k):
            canvis.append({'id': 'equip|' + k, 'equip': k, 'abans': eq_ant.get(k), 'ara': eq_nou.get(k)})

    entrades = llegeix_js(CANVIS) if CANVIS.exists() else []
    avui = date.today().isoformat()
    if entrades and entrades[0]['data'] == avui:
        # El mateix dia: s'ajunten (de l'estat d'abans del primer canvi a l'estat d'ara)
        entrada = entrades[0]
        per_id = {c['id']: c for c in entrada['canvis']}
        for c in canvis:
            if c['id'] in per_id:
                c['abans'] = per_id[c['id']]['abans']
            per_id[c['id']] = c
        entrada['canvis'] = [c for c in per_id.values() if c['abans'] != c['ara']]
        if NOTA:
            entrada['nota'] = NOTA
        if not entrada['canvis'] and not entrada.get('nota'):
            entrades.pop(0)
    elif canvis:
        entrada = {'data': avui, **({'nota': NOTA} if NOTA else {}), 'canvis': canvis}
        entrades.insert(0, entrada)
    else:
        print('Cap canvi respecte de la versió anterior.')
        return
    if entrades and entrades[0]['data'] == avui:
        print(f'Registre de canvis: {len(entrades[0]["canvis"])} canvis avui')
        for c in entrades[0]['canvis']:
            print(f'  · {c["id"]}: {json.dumps(c["abans"], ensure_ascii=False)}  →  {json.dumps(c["ara"], ensure_ascii=False)}')

    cap = ('/* =====================================================================\n'
           '   RÈCORDS DEL CLUB · REGISTRE DE CANVIS (fitxer generat per\n'
           '   records/importar_excel.py). Es veu a records-canvis.html.\n'
           '   Es pot editar a mà la "nota" de cada entrada.\n'
           '   ===================================================================== */\n')
    cos = ',\n'.join('{' + f'"data":{json.dumps(e["data"])},' +
                     (f'"nota":{json.dumps(e["nota"], ensure_ascii=False)},' if e.get('nota') else '') +
                     '"canvis":[\n' + ',\n'.join('  ' + json.dumps(c, ensure_ascii=False, separators=(',', ':')) for c in e['canvis']) + '\n]}'
                     for e in entrades)
    CANVIS.write_text(cap + f'window.RECORDS_CANVIS = [\n{cos}\n];\n', encoding='utf-8')


# ---------------------------------------------------------------------------
def main():
    wb = load_workbook(ENTRADA)
    fulls = {ws.title.lower(): ws for ws in wb.worksheets}
    records = llegeix_records(fulls['resto de categorías'], 'base') + llegeix_records(fulls['másters'], 'master')
    equip = llegeix_equip(fulls['campeonatos másters'])

    ordre_cat = lambda c: -1 if c == 'pre' else 999 if c == 'abs' else int(c)
    records.sort(key=lambda r: (r['grup'] != 'base', r['sexe'], r['piscina'], r['relleu'],
                                ORDRE_ESTIL.index(r['estil']), r['dist'], ordre_cat(r['cat'])))
    for r in records:
        if not r['relleu']:
            del r['relleu']

    fonts, abans = {}, None
    if SORTIDA.exists():
        abans = llegeix_js(SORTIDA)
        fonts = abans.get('fonts', {})
    if abans:
        registra_canvis(abans, records, equip)

    cap = ('/* =====================================================================\n'
           '   RÈCORDS DEL CLUB · FITXER GENERAT: no l\'editis a mà.\n'
           '   Es crea amb records/importar_excel.py a partir de\n'
           '   records/Records CN Prat.xlsx (vegeu records/COM-ACTUALITZAR.md).\n'
           '   ===================================================================== */\n')
    linies = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in records)
    SORTIDA.write_text(cap + 'window.RECORDS = {\n'
                       f'"fonts":{json.dumps(fonts, ensure_ascii=False)},\n'
                       f'"equip":{json.dumps(equip, ensure_ascii=False)},\n'
                       f'"records":[\n{linies}\n]}};\n', encoding='utf-8')

    print(f'Llegit {ENTRADA.name}: {sum(r["grup"] == "base" for r in records)} rècords de base i absoluts, '
          f'{sum(r["grup"] == "master" for r in records)} màsters, {len(equip)} classificacions per equips')
    print(f'Escrit {SORTIDA}')
    if avisos:
        print(f'\nA revisar ({len(avisos)}):')
        print('\n'.join(f'  · {a}' for a in avisos))


if __name__ == '__main__':
    main()
