# Corrector ortogràfic del creador de publicacions

El fa servir `js/corrector.js` (creador.html, pas "Textos"). Tot funciona al navegador: els textos no s'envien enlloc.

- `treballador.js`: codi nostre; carrega el diccionari i comprova les paraules en segon pla.
- `hunspell/`: Hunspell per a navegador, paquet npm `hunspell-wasm` 0.3.0 (LGPL / GPL / MPL, vegeu-ne els `COPYING`).
- `ca-*`, `es-*`, `en-*`: diccionaris dels paquets npm `dictionary-ca` 3.0.0 (Softcatalà), `dictionary-es` 4.0.0 i `dictionary-en` 4.0.0,
  sense canvis. Acaben en `.txt` perquè el servidor els enviï comprimits. La llicència de cadascun és a `*-llicencia.txt`.

Per actualitzar un diccionari, substitueix els fitxers `-aff.txt` i `-dic.txt` (en UTF-8).
