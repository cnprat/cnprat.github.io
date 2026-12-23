"""Exporta els rècords del club (dades/records.js, ja corregits) a un Excel consolidat.

Tres pestanyes: Másters, Resto de categorías i Campeonatos másters.
Ús:  python records/exportar_excel.py [fitxer.xlsx] [--sobreescriu]
Per defecte desa records/Records CN Prat.xlsx (no es puja al web: vegeu .gitignore).
Aquest Excel és la font de la web (importar_excel.py): si ja existeix, no el
trepitja si no s'hi posa --sobreescriu.
"""
import json
import sys
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ARREL = Path(__file__).resolve().parent.parent
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
SORTIDA = Path(ARGS[0]) if ARGS else ARREL / 'records' / 'Records CN Prat.xlsx'

# Colors de la web (css/estil.css)
BLAU_NIT, BLAU, TARONJA, TINTA, GRIS = '00245C', '0049AB', 'FD6F02', '0F1E3A', '55657E'
AIGUA, LINIA, VERD, AMBRE = 'EAF6FE', 'D6E2F0', '15803D', 'FFF4D6'
FONT = 'Arial'

ESTILS = {'lliure': 'libre', 'esquena': 'espalda', 'braca': 'braza', 'papallona': 'mariposa', 'estils': 'estilos'}
ORDRE_ESTIL = list(ESTILS)
SEXES = {'F': 'Femenino', 'M': 'Masculino', 'X': 'Mixto'}
ORDRE_SEXE = 'FMX'
CAMPIONATS = {
    'esp-hivern': 'Campeonato de España de invierno', 'esp-estiu': 'Campeonato de España de verano',
    'cat-hivern': 'Campeonato de Cataluña de invierno', 'cat-estiu': 'Campeonato de Cataluña de verano',
    'esp-ao': 'Campeonato de España de aguas abiertas', 'cat-ao': 'Campeonato de Cataluña de aguas abiertas',
    'esp-fons': 'Campeonato de España de fondo', 'cat-fons': 'Campeonato de Cataluña de fondo',
}

# Dades pendents de confirmar pel club (surten amb fons groc i un comentari)
A_REVISAR = {
    'base|M|25|100-braca|11': 'La fecha (2018) no cuadra con la edad: por sus otros récords nació hacia 2001.',
    'base|F|50|100-esquena|12': 'En el Excel original pone "03/06/2000?". Por sus otros récords nació hacia 1983.',
    'base|F|25|100-esquena|14': 'La fecha (1986) no cuadra con la edad: por sus otros récords nació hacia 2009.',
    'base|M|50|200-braca|18': 'Más rápido que el absoluto (2:30.45). ¿Quizás 2:41.99?',
    'base|F|25|200-lliure|15': 'Más rápido que el récord absoluto: falta actualizar el absoluto.',
    'base|F|25|400-lliure|13': 'Más rápido que el récord absoluto: falta actualizar el absoluto.',
    'base|M|50|200-esquena|16': 'Más rápido que el récord absoluto: falta actualizar el absoluto.',
    'base|F|50|50-esquena|15': 'Más rápido que el récord absoluto: falta actualizar el absoluto.',
}


def carrega():
    s = (ARREL / 'dades' / 'records.js').read_text(encoding='utf-8')
    return json.loads(s[s.index('{'):s.rindex('}') + 1])


def id_record(r):
    return f'{r["grup"]}|{r["sexe"]}|{r["piscina"]}|{"4x" if r.get("relleu") else ""}{r["dist"]}-{r["estil"]}|{r["cat"]}'


def nom_prova(r):
    return f'{"4x" if r.get("relleu") else ""}{r["dist"]} m {ESTILS[r["estil"]]}'


def nom_cat(r):
    c = r['cat']
    if r['grup'] == 'base':
        return 'Absoluto' if c == 'abs' else f'{c} años'
    return 'Pre-máster' if c == 'pre' else f'+{c}'


def ordre_cat(c):
    return -1 if c == 'pre' else 999 if c == 'abs' else int(c)


def ordre(r):
    return (ORDRE_SEXE.index(r['sexe']), r['piscina'], bool(r.get('relleu')),
            ORDRE_ESTIL.index(r['estil']), r['dist'], ordre_cat(r['cat']))


def inici_temporada(fonts, grup):
    a, m, _ = map(int, fonts[grup]['data'].split('-'))
    return date(a if m >= 9 else a - 1, 9, 1)


# ---------------------------------------------------------------------------
fi = Side(style='thin', color=LINIA)
VORA = Border(bottom=fi)
VORA_PROVA = Border(top=Side(style='thin', color='9DB4D3'))


def capcalera(ws, titol, subtitol, columnes, amples):
    n = len(columnes)
    ws.sheet_view.showGridLines = False
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=n)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=n)
    for fila in (1, 2):
        for col in range(1, n + 1):
            ws.cell(fila, col).fill = PatternFill('solid', fgColor=BLAU_NIT)
    c = ws.cell(1, 1, titol)
    c.font = Font(name=FONT, size=16, bold=True, color='FFFFFF')
    c.alignment = Alignment(vertical='center', indent=1)
    c = ws.cell(2, 1, subtitol)
    c.font = Font(name=FONT, size=9, color='C9D8EE')
    c.alignment = Alignment(vertical='top', indent=1, wrap_text=True)
    ws.row_dimensions[1].height = 30
    ws.row_dimensions[2].height = 30
    for col in range(1, n + 1):
        ws.cell(3, col).fill = PatternFill('solid', fgColor=TARONJA)
    ws.row_dimensions[3].height = 4
    for col, (nom, ample) in enumerate(zip(columnes, amples), 1):
        c = ws.cell(4, col, nom)
        c.font = Font(name=FONT, size=10, bold=True, color='FFFFFF')
        c.fill = PatternFill('solid', fgColor=BLAU)
        c.alignment = Alignment(vertical='center', horizontal='center' if col > 1 else 'left', indent=0 if col > 1 else 1)
        ws.column_dimensions[get_column_letter(col)].width = ample
    ws.row_dimensions[4].height = 22
    ws.freeze_panes = 'A5'


def full_records(ws, records, grup, fonts):
    es_master = grup == 'master'
    font = fonts[grup]
    inici = inici_temporada(fonts, grup)
    columnes = ['Sexo', 'Piscina', 'Prueba', 'Categoría', 'Tiempo', 'Obs.', 'Nadador/a', 'Lugar',
                'Año' if es_master else 'Fecha']
    amples = [12, 9, 18, 12, 11, 6, 46, 24, 12]
    titol = 'Récords del club · ' + ('Másters' if es_master else 'Categorías de edad y absoluto')
    subtitol = (f'Club Natació Prat · Datos de "{font["fitxer"]}" (actualizado el '
                f'{date.fromisoformat(font["data"]).strftime("%d/%m/%Y")}), con nombres, lugares y fechas corregidos. '
                f'En verde, los récords de esta temporada (desde el {inici.strftime("%d/%m/%Y")}). '
                'En amarillo, datos pendientes de confirmar (ver comentario).')
    capcalera(ws, titol, subtitol, columnes, amples)

    rs = sorted((r for r in records if r['grup'] == grup), key=ordre)
    fila, prova_ant, zebra = 5, None, False
    for r in rs:
        prova = (r['sexe'], r['piscina'], nom_prova(r))
        nova_prova = prova != prova_ant
        if nova_prova:
            zebra = not zebra
            prova_ant = prova
        fons = PatternFill('solid', fgColor=AIGUA) if zebra else None

        if es_master:
            quan = r.get('any')
            nou = False   # dels màsters només tenim l'any: no es pot saber si és d'aquesta temporada
        else:
            quan = date.fromisoformat(r['data']) if r.get('data') else r.get('dataText')
            nou = isinstance(quan, date) and quan >= inici

        lloc = r.get('lloc', '')
        if r.get('compartit'):
            # Rècord compartit: lloc i data de cada persona, separats per " / " (així el llegeix importar_excel.py)
            cp = r['compartit']
            lloc = ' / '.join(p.get('lloc', '') for p in cp)
            quan = ' / '.join('/'.join(reversed(p['data'].split('-'))) if p.get('data') else p.get('dataText', '') for p in cp)
            nou = any(p.get('data', '') >= inici.isoformat() for p in cp)
        valors = [SEXES[r['sexe']], f'{r["piscina"]} m', nom_prova(r), nom_cat(r), r['seg'] / 86400,
                  r.get('nota', ''), ', '.join(r['noms']), lloc, quan]
        for col, v in enumerate(valors, 1):
            c = ws.cell(fila, col, v if v != '' else None)
            c.font = Font(name=FONT, size=10, color=TINTA)
            c.alignment = Alignment(vertical='center', horizontal='left' if col in (1, 3, 7, 8) else 'center',
                                    indent=1 if col == 1 else 0, wrap_text=col == 7)
            if fons:
                c.fill = fons
            c.border = VORA_PROVA if nova_prova and fila > 5 else Border()
        ws.cell(fila, 3).font = Font(name=FONT, size=10, bold=True, color=BLAU_NIT)
        t = ws.cell(fila, 5)
        t.number_format = '[<0.000694444]s.00;[m]:ss.00'   # 37.08 o 1:05.43
        t.font = Font(name=FONT, size=10, bold=True, color=VERD if nou else TINTA)
        ws.cell(fila, 6).font = Font(name=FONT, size=9, color=GRIS)
        d = ws.cell(fila, 9)
        d.number_format = '0' if es_master else 'dd/mm/yyyy'
        if nou:
            ws.cell(fila, 7).font = Font(name=FONT, size=10, bold=True, color=VERD)

        avis = A_REVISAR.get(id_record(r))
        if not avis and r.get('dataText'):
            avis = f'En el Excel original la fecha es "{r["dataText"]}" y no se puede leer como fecha.'
        if not avis and not quan:
            avis = 'En el Excel original falta el año.' if es_master else 'En el Excel original falta la fecha.'
        if avis:
            cel = ws.cell(fila, 5 if 'rápido' in avis else 9)   # el temps o la data, segons el dubte
            cel.fill = PatternFill('solid', fgColor=AMBRE)
            cel.comment = Comment(avis, 'Revisión')
            cel.comment.width, cel.comment.height = 260, 70
        fila += 1

    ws.auto_filter.ref = f'A4:{get_column_letter(len(columnes))}{fila - 1}'
    peu(ws, fila + 1, len(columnes))
    configura_impressio(ws, len(columnes))


def full_equip(ws, equip, fonts):
    columnes = ['Campeonato', 'Año', 'Lugar', 'Puesto', 'Puntos', 'Oro', 'Plata', 'Bronce']
    amples = [44, 9, 20, 10, 10, 8, 8, 8]
    font = fonts['master']
    capcalera(ws, 'Récords del club · Campeonatos másters (equipo)',
              f'Club Natació Prat · Mejor clasificación del equipo máster en cada campeonato. Datos de "{font["fitxer"]}" '
              f'(actualizado el {date.fromisoformat(font["data"]).strftime("%d/%m/%Y")}).', columnes, amples)
    ordre_camp = list(CAMPIONATS)
    files = sorted(equip, key=lambda e: ordre_camp.index(e['camp']) if e['camp'] in ordre_camp else 99)
    medalles = {6: 'FFF1C2', 7: 'EEF1F5', 8: 'F8E3D2'}
    for i, e in enumerate(files):
        fila = 5 + i
        valors = [CAMPIONATS.get(e['camp'], e['camp']), e.get('any'), e.get('lloc'), e.get('pos'),
                  e.get('punts'), e.get('or'), e.get('plata'), e.get('bronze')]
        for col, v in enumerate(valors, 1):
            c = ws.cell(fila, col, v)
            c.font = Font(name=FONT, size=10, color=TINTA, bold=col == 1)
            c.alignment = Alignment(vertical='center', horizontal='left' if col in (1, 3) else 'center',
                                    indent=1 if col == 1 else 0)
            c.border = VORA
            if col in medalles and v:
                c.fill = PatternFill('solid', fgColor=medalles[col])
            elif i % 2 == 0:
                c.fill = PatternFill('solid', fgColor=AIGUA)
        ws.cell(fila, 4).number_format = '0"º"'
        ws.cell(fila, 4).font = Font(name=FONT, size=11, bold=True, color=TARONJA)
        ws.row_dimensions[fila].height = 20
    ultima = 4 + len(files)
    ws.auto_filter.ref = f'A4:H{ultima}'
    c = ws.cell(ultima + 2, 1, 'Puntos: campeonatos de España. Medallas (oro, plata y bronce): campeonatos de Cataluña.')
    c.font = Font(name=FONT, size=9, italic=True, color=GRIS)
    configura_impressio(ws, len(columnes))


def peu(ws, fila, n):
    c = ws.cell(fila, 1, 'Obs.: anotaciones del Excel original, como (p) o /e/. Si encuentras un error, '
                         'coméntalo al entrenador o entrenadora.')
    c.font = Font(name=FONT, size=9, italic=True, color=GRIS)


def configura_impressio(ws, n):
    ws.print_title_rows = '4:4'
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth, ws.page_setup.fitToHeight = 1, 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_options.horizontalCentered = True
    ws.page_margins.left = ws.page_margins.right = 0.4
    ws.oddFooter.center.text = 'Club Natació Prat · Récords del club · &P / &N'
    ws.oddFooter.center.size = 8


def main():
    # L'Excel consolidat és ara la font dels rècords (importar_excel.py): no es trepitja sense voler
    if SORTIDA.exists() and '--sobreescriu' not in sys.argv:
        sys.exit(f'{SORTIDA} ja existeix i pot tenir correccions fetes a mà.\n'
                 f'Per tornar-lo a crear igualment:  python records/exportar_excel.py --sobreescriu')
    d = carrega()
    wb = Workbook()
    ws = wb.active
    ws.title = 'Másters'
    full_records(ws, d['records'], 'master', d['fonts'])
    full_records(wb.create_sheet('Resto de categorías'), d['records'], 'base', d['fonts'])
    full_equip(wb.create_sheet('Campeonatos másters'), d['equip'], d['fonts'])
    for w in wb.worksheets:
        w.sheet_properties.tabColor = BLAU if w.title != 'Campeonatos másters' else TARONJA
    wb.save(SORTIDA)
    print(f'Desat: {SORTIDA}')


if __name__ == '__main__':
    main()
