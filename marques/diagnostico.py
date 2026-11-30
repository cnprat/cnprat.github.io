#!/usr/bin/env python3
"""
Busca a un nadador en TODOS los PDFs descargados y comprueba si cada aparición
se ha convertido en una marca del JSON. Sirve para encontrar marcas que faltan.

Uso:
  python diagnostico.py "MUR VILARRUBLA"
  python diagnostico.py "MUR VILARRUBLA" --nombre Ona

Muestra, por cada PDF donde aparece el apellido:
  OK        el lector ha sacado al menos un resultado de ese PDF para ese nadador
  OTRO CLUB aparece con otro club (no cuenta)
  FALTA     aparece con el CN Prat pero no hay ningún resultado suyo de ese PDF  <- esto es lo que hay que revisar
Guarda el detalle en salida/diagnostico_<apellidos>.txt
"""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    from pypdf import PdfReader
except ImportError:
    sys.exit("Falta 'pypdf'. Instala con: pip install pypdf")


RE_CLUB = re.compile(r"C\.?\s?N\.?\s*(?:El\s+)?Prat(?![a-z])|Club\s+Nataci[oó]\s+(?:El\s+)?Prat|Prat\s+Llobregat", re.I)


def norm(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("apellidos")
    ap.add_argument("--nombre", default="")
    ap.add_argument("--datos", type=Path, default=Path("datos"))
    ap.add_argument("--manual", type=Path, default=Path("entrada_manual"))
    ap.add_argument("--salida", type=Path, default=Path("salida"))
    a = ap.parse_args()

    clave_ap, clave_nom = norm(a.apellidos), norm(a.nombre)
    crudos_f = a.salida / "estado" / "registros_crudos.json"
    por_fichero = {}
    if crudos_f.exists():
        for r in json.loads(crudos_f.read_text(encoding="utf-8")):
            personas = [r] if r["tipo"] == "individual" else r.get("componentes", [])
            for p in personas:
                if clave_ap in norm(p.get("apellidos", "")) and (not clave_nom or norm(p.get("nombre", "")).startswith(clave_nom)):
                    por_fichero.setdefault(r["fuente"], []).append(r)
    else:
        print("Aviso: no encuentro salida/estado/registros_crudos.json; ejecuta antes procesar_cnprat.py")

    pdfs = sorted(p for c in (a.datos, a.manual) if c.exists() for p in c.rglob("*.pdf"))
    print(f"Revisando {len(pdfs)} PDFs...")
    lineas_out, faltan, ok = [], 0, 0
    for k, f in enumerate(pdfs, 1):
        if k % 200 == 0:
            print(f"  {k}/{len(pdfs)}")
        try:
            texto = "\n".join((pg.extract_text() or "") for pg in PdfReader(str(f)).pages)
        except Exception:
            continue
        hits = [l.strip() for l in texto.splitlines() if clave_ap in norm(l) and (not clave_nom or clave_nom in norm(l))]
        if not hits:
            continue
        regs = por_fichero.get(str(f), [])
        del_club = [h for h in hits if RE_CLUB.search(h)]
        if regs:
            estado = "OK"
            ok += 1
        elif not del_club and not any(" x " in norm(h) for h in hits):
            estado = "OTRO CLUB"  # aparece con otro club (p. ej. antes de fichar por el CN Prat)
        else:
            estado = "FALTA"
            faltan += 1
        lineas_out.append(f"[{estado}] {f}")
        for h in hits[:6]:
            lineas_out.append(f"      PDF: {h}")
        for r in regs[:6]:
            lineas_out.append(f"      JSON: {r.get('fecha')} {r.get('distancia')} {r.get('estilo')} {r.get('tiempo') or r.get('estado')}")
    out = a.salida / f"diagnostico_{re.sub(r'[^a-z0-9]+', '_', clave_ap)}.txt"
    a.salida.mkdir(exist_ok=True)
    out.write_text("\n".join(lineas_out), encoding="utf-8")
    print("\n".join(l for l in lineas_out if l.startswith("[FALTA]")) or "Ningún PDF con apariciones sin leer.")
    print(f"\n{ok} PDFs leídos bien, {faltan} con apariciones sin leer. Detalle en {out}")


if __name__ == "__main__":
    main()
