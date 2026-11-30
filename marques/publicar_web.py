#!/usr/bin/env python3
"""
Prepara la carpeta web_publicar/ para publicar la web de marcas (GitHub Pages,
dentro de la web del club: cnprat.github.io/marques/web_publicar/).

La página se copia de web/index.html: edita siempre esa, no la de web_publicar/,
porque esta carpeta se borra y se regenera cada vez. La página usa los estilos,
el menú y el pie comunes de la web (../../css/estil.css, ../../js/comu.js).

Lee salida/registros_cnprat.json, quita campos internos y lo guarda CIFRADO con la
contraseña del club (AES-256-GCM, clave derivada con PBKDF2-SHA256). La web pide la
contraseña una vez por dispositivo y descifra los datos en el navegador.

Uso:
  pip install cryptography
  python publicar_web.py                         # pide la contraseña (o la lee de contrasenya_web.txt)
  python publicar_web.py --contrasenya "xxxx"
  python publicar_web.py --sin-contrasenya       # datos en abierto (solo si la junta lo decide)

Resultado: carpeta web_publicar/  ->  haz commit y push del repositorio de la web.
"""

import argparse
import base64
import getpass
import gzip
import json
import os
import shutil
import sys
from pathlib import Path

CAMPOS_FUERA = {"fuentes", "formato", "titulo_prueba", "seccion", "ciudad", "licencia", "fuente"}
ITERACIONES = 250_000


def limpia(obj):
    if isinstance(obj, dict):
        return {k: limpia(v) for k, v in obj.items() if k not in CAMPOS_FUERA and v not in (None, [], "")}
    if isinstance(obj, list):
        return [limpia(x) for x in obj]
    return obj


def cifra(datos_bytes, contrasenya):
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
        from cryptography.hazmat.primitives import hashes
    except ImportError:
        sys.exit("Falta 'cryptography'. Instala con: pip install cryptography")
    sal, iv = os.urandom(16), os.urandom(12)
    clave = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=sal, iterations=ITERACIONES).derive(contrasenya.encode("utf-8"))
    cifrado = AESGCM(clave).encrypt(iv, gzip.compress(datos_bytes, 9), None)
    b = lambda x: base64.b64encode(x).decode()
    return {"v": 1, "alg": "AES-GCM", "kdf": "PBKDF2-SHA256", "iter": ITERACIONES, "gzip": True,
            "salt": b(sal), "iv": b(iv), "dades": b(cifrado)}


def main():
    base = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--json", type=Path, default=Path("salida/registros_cnprat.json"))
    ap.add_argument("--web", type=Path, default=base / "web" / "index.html", help="index.html de la web")
    ap.add_argument("--destino", type=Path, default=Path("web_publicar"))
    ap.add_argument("--contrasenya", help="contraseña del club (si no, contrasenya_web.txt o se pide)")
    ap.add_argument("--sin-contrasenya", action="store_true", help="publica los datos sin cifrar")
    a = ap.parse_args()

    if not a.json.exists():
        sys.exit(f"No encuentro {a.json}. Ejecuta antes procesar_cnprat.py")
    if not a.web.exists():
        sys.exit(f"No encuentro {a.web}. Pon index.html de la web en la carpeta 'web'.")

    datos = limpia(json.loads(a.json.read_text(encoding="utf-8")))
    datos_bytes = json.dumps(datos, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

    if a.destino.exists():
        shutil.rmtree(a.destino)
    (a.destino / "dades").mkdir(parents=True)
    shutil.copy(a.web, a.destino / "index.html")

    if a.sin_contrasenya:
        (a.destino / "dades" / "marques.json").write_bytes(datos_bytes)
        print("ATENCIÓN: datos publicados SIN contraseña.")
    else:
        pwd = a.contrasenya
        f_pwd = Path("contrasenya_web.txt")
        if not pwd and f_pwd.exists():
            pwd = f_pwd.read_text(encoding="utf-8").strip()
        if not pwd:
            pwd = getpass.getpass("Contraseña del club para la web: ")
            if pwd != getpass.getpass("Repítela: "):
                sys.exit("Las contraseñas no coinciden.")
        if len(pwd) < 8:
            sys.exit("Usa una contraseña de al menos 8 caracteres.")
        paquete = cifra(datos_bytes, pwd)
        (a.destino / "dades" / "marques.enc.json").write_text(json.dumps(paquete), encoding="utf-8")

    # Cabeceras de Netlify: no indexar y no guardar en caché los datos
    (a.destino / "_headers").write_text(
        "/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: same-origin\n"
        "/dades/*\n  Cache-Control: no-cache\n", encoding="utf-8")
    (a.destino / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")

    n = len(datos.get("nadadores", []))
    tam = sum(p.stat().st_size for p in a.destino.rglob("*") if p.is_file()) / 1024
    print(f"Listo: {a.destino.resolve()} ({n} nadadores, {tam:.0f} KB). Haz commit y push para publicarla.")


if __name__ == "__main__":
    main()
