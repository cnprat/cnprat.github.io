# Com publicar una notícia

Cada notícia és un fitxer `.json` dins d'aquesta carpeta (`noticies/`).

## Passos

1. Copia una notícia existent i canvia-li el nom amb el format **`AAAAMMDD-titol.json`**
   (data + títol curt, **sense accents ni espais**). Exemple: `20270115-trofeu-ciutat-del-prat.json`.
   La data del nom serveix per ordenar les notícies (la més nova surt primer).
2. Obre-la amb un editor de text (VS Code, Notepad++, Bloc de notes; **no** Word) i omple els camps.
3. Si hi ha fotos, desa-les a `imatges/noticies/`.
4. Fes **doble clic a `ACTUALITZAR-NOTICIES.bat`**. Genera `noticies.js` (el fitxer que llegeix la web, no l'editis a mà) i avisa si algun fitxer té errors.
   **Sense aquest pas la notícia no surt**, i cal repetir-lo també si en corregeixes una.
5. Puja els canvis al repositori de GitHub (inclòs el `noticies.js` nou). En un o dos minuts surt a la web.

> Per esborrar una notícia: esborra el fitxer i torna a fer el pas 4.

## Format

```json
{
  "titulo": "Títol de la notícia",
  "fecha": "15/01/27",
  "imagen_miniatura": "imatges/noticies/trofeu-petita.jpg",
  "imagen": "imatges/noticies/trofeu.jpg",
  "contenido": "Primer paràgraf.\n\nSegon paràgraf."
}
```

| Camp | Obligatori | Notes |
|---|---|---|
| `titulo` | Sí | |
| `fecha` | No | `DD/MM/AA` o `DD/MM/AAAA`. Si falta, es fa servir la del nom del fitxer. |
| `imagen_miniatura` | No | Foto petita de la llista. Si falta, es fa servir `imagen`. |
| `imagen` | No | Foto gran de la notícia. Pot ser una ruta (`imatges/noticies/...`) o un enllaç `https://...`. |
| `contenido` | Sí | `\n\n` = paràgraf nou. `\n` = salt de línia. Els enllaços `https://...` es tornen clicables sols. |
| `titulo_es`, `contenido_es` | No | Traducció al castellà. |
| `titulo_en`, `contenido_en` | No | Traducció a l'anglès. |

## Traduccions

`titulo` i `contenido` són el text en català. Per traduir una notícia, afegeix-hi els camps amb sufix `_es` (castellà) i `_en` (anglès):

```json
{
  "titulo": "Trofeu Ciutat del Prat",
  "fecha": "15/01/27",
  "imagen": "imatges/noticies/trofeu.jpg",
  "contenido": "Text en català.",
  "titulo_es": "Trofeo Ciudad del Prat",
  "contenido_es": "Texto en castellano.",
  "titulo_en": "Ciutat del Prat Trophy",
  "contenido_en": "Text in English."
}
```

Si una traducció falta, en aquell idioma la notícia surt en català.

## Errors típics en JSON

- Totes les línies acaben amb coma **excepte l'última** abans de `}`.
- Els textos van entre cometes **dobles** `"..."`. Les cometes simples `'` (apòstrofs) es poden fer servir dins el text sense problema.
- Si el text porta cometes dobles, escriu-les `\"`.
- Un salt de línia real dins el text trenca el fitxer: fes servir `\n`.

## Provar-ho a l'ordinador

Després del pas 4, obre `noticies.html` amb doble clic: la notícia nova ha de sortir. No cal cap servidor.
