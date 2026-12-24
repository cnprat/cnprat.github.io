# Web del Club Natació Prat

Web estàtica (HTML, CSS i JavaScript, sense programes per compilar). Es publica amb GitHub Pages des del repositori `cnprat/cnprat.github.io`: cada canvi que es puja a la branca `main` surt a https://cnprat.github.io en un o dos minuts.

El fitxer buit `.nojekyll` fa que GitHub publiqui els fitxers tal com són. No l'esborris.

## Estructura

```
index.html            Inici: portada, vídeo, últimes notícies, properes competicions
historia.html         El club · Història del club
piscina.html          El club · La piscina (fotos a imatges/instalacions/)
noticies.html         Llista de notícies i notícia sencera (noticies.html?n=AAAAMMDD-titol)
galeria.html          Galeria: fotos i vídeos propis + fotos de notícies i d'Història, per mes (instruccions a galeria/COM-PUBLICAR.md)
categories.html       Categories: entrenadors, horaris i descripció → dades a dades/categories.js
botiga.html           Botiga del club                → dades a dades/botiga.js
records.html          Més · Rècords del club (també des de Categories) → dades a dades/records.js, generat (vegeu records/)
casal.html            Més · Casal d'estiu
tarifes.html          Més · Tarifes
documentacio.html     Més · Documentació              → PDFs a documents/
avis-legal.html       Més · Avís legal
creador.html          Creador de publicacions d'Instagram (eina interna, fora del menú; vegeu "Creador de publicacions")

calendari/            Calendari de competicions (instruccions a calendari/EDITAR.md)
marques/              Marques dels nedadors (vegeu "Marques" més avall)
records/              Rècords del club: Excel, correccions i el programa que genera dades/records.js (instruccions a records/COM-ACTUALITZAR.md)
noticies/             Una notícia = un fitxer JSON + noticies.js generat (instruccions a noticies/COM-PUBLICAR.md)
instagram/            Importar publicacions com a notícies o a la galeria: etiquetes (config.json), enllaços pendents (importar.json) i les ja importades
galeria/              Dates de la galeria (galeria.json), correccions i galeria.js generat
.pages.yml            Configuració de Pages CMS (panell per publicar notícies i fotos de la galeria)
.github/              GitHub Actions que optimitzen les fotos i regeneren noticies/noticies.js i galeria/galeria.js
dades/                Dades de categories i botiga
css/estil.css         Colors, tipografies i estils de tota la web
css/tipografies.css   Tipografies allotjades al web (fitxers a fonts/)
js/goatcounter.js     Estadística de visites sense galetes → tauler a https://cnprat.goatcounter.com
js/idioma.js          Idioma actiu (català, castellà, anglès)
js/config.js          Xarxes socials, vídeo de YouTube i contacte
js/comu.js            Menú, selector d'idioma i peu de pàgina (comuns a totes les pàgines)
js/pagines.js         Amaga o tanca les pàgines no actives (dades/pagines.json)
404.html              Pàgina no disponible: adreces que no existeixen i pàgines desactivades
js/noticies.js        Lectura de les notícies
js/galeria.js         Mosaic de la galeria
js/visor.js           Visor de fotos i vídeos ampliats (a totes les pàgines)
imatges/              logo/, noticies/, galeria/ (+ galeria-mini/, generada), historia/, categories/, botiga/, casal/, instalacions/
```

## Què s'edita on

| Vull… | Fitxer |
|---|---|
| Canviar l'Instagram, el Facebook, el vídeo o el contacte | `js/config.js` |
| Publicar una notícia | https://app.pagescms.org (vegeu `noticies/COM-PUBLICAR.md`) |
| Portar a la galeria les fotos i vídeos d'una publicació d'Instagram, sense notícia | Etiqueta `#cnpratgaleria` al text, o Pages CMS → *Importar d'Instagram* → **Només galeria** (vegeu `galeria/COM-PUBLICAR.md`, punt 1) |
| Convertir una publicació d'Instagram en notícia | Etiqueta `#cnpratnoticiesgaleria` (amb galeria) o `#cnpratnoticies` (sense) al text de la publicació, o enganxar-ne l'enllaç a Pages CMS → *Importar d'Instagram* (vegeu `noticies/COM-PUBLICAR.md`, punt 6) |
| Afegir fotos o vídeos a la galeria, o corregir-ne la data | https://app.pagescms.org (vegeu `galeria/COM-PUBLICAR.md`) |
| Canviar competicions | `calendari/dades.js` |
| Canviar entrenadors, horaris, descripció o foto d'una categoria | `dades/categories.js` + `imatges/categories/` |
| Actualitzar els rècords del club | Copiar l'Excel nou a `records/excel/` i executar `records/ACTUALITZAR-RECORDS.bat` (vegeu `records/COM-ACTUALITZAR.md`) |
| Afegir un article a la botiga | `dades/botiga.js` + `imatges/botiga/` |
| Afegir una pàgina al menú | `js/comu.js` (llista `MENU`) |
| Activar, amagar o desactivar una pàgina (Notícies, Galeria, Casal, Tarifes, Documentació, Marques, Creador) | Pages CMS → **Pàgines de la web**, que desa `dades/pagines.json`. *Activa*: es veu i s'hi pot entrar. *Invisible*: s'amaguen el menú i els enllaços, però s'hi entra amb l'adreça. *Desactivada*: tampoc s'hi pot entrar (porta a `404.html`). No protegeix dades confidencials: els fitxers continuen publicats |
| Tema de Nadal (gorro al logo, neu, llums i felicitació): dates o activar/desactivar | Pages CMS → **Tema de Nadal** (Activat / Desactivat / Automàtic entre dues dates), que desa `dades/nadal.json`. Estils a `css/nadal.css` i `js/nadal.js`. Per provar-lo sense activar-lo: `?nadal=1` a l'adreça |
| Fer una imatge per a Instagram | https://cnprat.github.io/creador.html (vegeu "Creador de publicacions") |
| Afegir, treure o descriure plantilles d'Instagram | Pages CMS → Media → **Plantilles d'Instagram** (PNG) i **Plantilles d'Instagram** (noms, descripcions, ordre). Posició dels textos: `creador.html?disseny` |
| Afegir adhesius al creador (gall, emotes, dibuixos) | Pages CMS → Media → **Adhesius d'Instagram** (PNG amb fons transparent; `gall_07.png` → categoria "gall") i **Adhesius d'Instagram** (nom, categoria, actiu) |
| Canviar colors o tipografies | `css/estil.css` (variables a l'inici) |
| Textos de història, casal, tarifes, documentació i avís legal | directament a l'`.html` de cada pàgina, en els tres idiomes (vegeu "Idiomes") |

Els requadres taronges amb vora discontínua ("Contingut d'exemple") marquen el que encara s'ha d'omplir: esborra'ls quan hi posis el contingut real.

## Marques

La pàgina de **Marques** no surt al menú: s'hi entra amb el botó de la capçalera de Categories, que només es veu si la pàgina està activa (Pages CMS → **Pàgines de la web**). Obre `marques/web_publicar/index.html`, que genera el procés de `marques/`:

1. `marques/actualizar.bat` descarrega els resultats nous, els processa i executa `publicar_web.py`.
2. `publicar_web.py` **esborra i torna a crear** `marques/web_publicar/`: copia la plantilla `marques/web/index.html` i hi desa les dades a `dades/`.
3. Fes commit i push del repositori perquè surti a la web.

- Per canviar el disseny o els textos de la pàgina de marques, edita **`marques/web/index.html`** (mai la de `web_publicar/`, que es sobreescriu).
- La pàgina fa servir els estils, el menú i el peu comuns (`../../css/estil.css`, `../../js/comu.js`). La interfície de marques només és en català.
- Les dades es carreguen amb JavaScript des del servidor: per veure-les a l'ordinador cal un servidor local (`python -m http.server` des de la carpeta de la web i obrir http://localhost:8000/marques/web_publicar/).
- **Dades publicades sense contrasenya** (`dades/marques.json`): qualsevol persona les pot veure i descarregar. Per protegir-les, executa `python publicar_web.py` sense `--sin-contrasenya`: es genera `marques.enc.json` i la web demana la contrasenya del club. Recorda esborrar llavors `marques.json` del repositori.
- No es pugen a git (`.gitignore`): `marques/datos/` (inclosos els PDFs), `marques/salida/` i `marques/contrasenya_web.txt`.

## Creador de publicacions

`creador.html` fa les imatges d'Instagram del club (1080 × 1440) en cinc passos: plantilla, foto (moure, zoom, girar, llum i color), textos (amb emojis), adhesius i descàrrega. No surt al menú ni als cercadors i demana una contrasenya. Tot passa al navegador: les fotos no es pugen enlloc.

Els passos es fan d'un en un, endavant o enrere, i cal triar una plantilla per passar del primer. A cada pas només es pot tocar el que toca (al 2 la foto, al 3 els textos, al 4 els adhesius); la resta es veu però queda bloquejada, i es conserva encara que es torni enrere.

**Desfés** i **Refés** (sota la vista prèvia, o Ctrl+Z i Ctrl+Y) recorden els últims 60 canvis de plantilla, foto, textos i adhesius, i porten al pas on es va fer cada canvi. Es perden en tancar o recarregar la pàgina.

- **Plantilles**: PNG de 1080 × 1440 amb la part de la foto transparent, a `imatges/plantilles-ig/`. La llista (nom, categoria, descripció, activa, ordre i zones de text) és a `dades/plantilles-ig.json`.
  - Per **afegir-ne** una: puja el PNG des de Pages CMS (Media → Plantilles d'Instagram). Una GitHub Action (`.github/workflows/plantilles-ig.yml` → `.github/scripts/plantilles-ig.py`) l'afegeix a la llista amb els textos a baix, i en fa la miniatura a `imatges/plantilles-ig-mini/`. La categoria (pestanya del pas 1) és el que hi ha abans del primer `_` del nom: `convocatoria_`, `competicio_`, `novetats_`, `noticia_`, `records_`, `general_`.
  - Les fetes amb **IA** es poden pujar amb la finestra de la foto de color verd pur (#00FF00) i en qualsevol mida vertical: `prepara_plantilla.py` fa transparent el verd i les deixa a 1080 × 1440.
  - La plantilla **Buida** (`general_buida.png`, categoria Generals) és del tot transparent: serveix per fer una imatge només amb la foto, textos i adhesius.
  - Per **treure-la**: esborra el PNG (desapareix de la llista sola) o desmarca "Activa" (es conserva però no surt).
- **Textos**: per defecte blau marí amb contorn blanc i ombra. Les paraules entre `*asteriscs*` (o seleccionades + botó «✱ Destaca») surten amb el color destacat (taronja). Qui fa la publicació pot canviar la lletra, els colors, el contorn i l'interlineat. A la vista prèvia (pas 3), cada text es mou, es canvia de mida i es gira com els adhesius: tocant-lo i fent servir els tiradors taronja, o amb dos dits al mòbil. En canviar de plantilla, la posició, la mida i el gir tornen als de la plantilla.
- **Corrector ortogràfic** (pas 3, `js/corrector.js`): català per defecte, castellà o anglès; cada navegador recorda l'idioma i les paraules marcades com a correctes. Funciona sense enviar res enlloc (Hunspell i diccionaris a `ortografia/`). Les paraules pròpies del club per a tothom són a `DEL_CLUB`.
- **Mode disseny** (`creador.html?disseny`): per moure, redimensionar i girar amb el ratolí les zones de text de cada plantilla, triar-ne la lletra, els colors (text, destacat i contorn), el gruix del contorn, l'interlineat, l'alineació, les majúscules i l'ombra per defecte, afegir o treure camps (per exemple Data / Lloc / Prova) i **canviar la contrasenya**. Desa directament a GitHub: cal un token d'un compte amb permís per modificar la web (el mateix del mode neteja de la galeria; les instruccions surten a la pantalla).
- **Contrasenya**: `dades/creador-clau.json` en guarda només el hash. No és una protecció forta (la web és estàtica i el codi és públic): només evita que hi entri qualsevol.
- **Lletres**: Anton (per defecte), Fredoka i Nunito, allotjades a `fonts/`. Per afegir-ne una altra: `css/tipografies.css` + `TIPOGRAFIES` a `js/creador.js` + opcions de `tipografia` a `.pages.yml`.
- **Adhesius**: PNG amb fons transparent (o verd pur #00FF00, que es treu sol) a `imatges/adhesius/`, llistats a `dades/adhesius.json` (nom, categoria, actiu). En pujar-ne un, la mateixa Action l'afegeix a la llista (categoria = el que hi ha abans del primer `_` del nom) i en fa la miniatura a `imatges/adhesius-mini/`. Al pas 4 es poden posar tants com es vulgui i moure, girar, canviar de mida, fer mirall, duplicar i ordenar; queden per sota dels textos. Els noms de les categories són a `NOMS_CATEGORIES` a `js/creador.js`.
- **Emojis**: es dibuixen amb Twemoji (es carreguen de cdn.jsdelivr.net) perquè surtin iguals a tots els mòbils i ordinadors. La llista d'emojis ràpids és `EMOJIS` a `js/creador.js`.
- A l'ordinador no funciona amb doble clic: cal un servidor local (`python -m http.server` i obrir http://localhost:8000/creador.html).

## Idiomes

La web és en **català** (per defecte), **castellà** i **anglès**. El selector CA | ES | EN de la capçalera canvia l'idioma, i el navegador el recorda per a les altres pàgines. Per compartir un enllaç en un idioma concret, afegeix `?lang=es` o `?lang=en` a l'adreça.

| On és el text | Com es tradueix |
|---|---|
| Pàgines HTML | Cada text està escrit tres vegades, una per idioma, amb l'atribut `lang`: `<p lang="ca">…</p>` `<p lang="es">…</p>` `<p lang="en">…</p>`. Només es veu el de l'idioma triat. **Si canvies un text, canvia'l en els tres.** |
| Títol de la pestanya | Atributs `data-titol-es` i `data-titol-en` de l'etiqueta `<html>` |
| Menú i peu | `js/comu.js` (llista `MENU`) |
| Notícies | Camps `titulo_es`, `contenido_es`, `titulo_en`, `contenido_en` (vegeu `noticies/COM-PUBLICAR.md`) |
| Categories i botiga | Camps amb sufix `_es` / `_en` a `dades/categories.js` i `dades/botiga.js` (`nom_es`, `descripcio_en`…) |
| Vídeo i adreça | `js/config.js`: `{ ca: '…', es: '…', en: '…' }` |
| Calendari | La interfície (filtres, mesos, etiquetes) es tradueix sola. Els noms de les competicions, proves i notes de `dades.js` surten tal com s'escriuen. |

Si falta una traducció en dades (notícies, categories, botiga), surt el text en català.

Atenció: dins del `<body>`, qualsevol element amb atribut `lang` es tracta com una versió d'idioma i s'amaga si no és l'idioma actiu. No posis `lang` en elements que s'hagin de veure sempre.

El codi de l'idioma és a `js/idioma.js`.

## Provar-ho a l'ordinador

Totes les pàgines funcionen obrint-les amb doble clic, sense servidor. Les notícies publicades des de Pages CMS es veuen a l'ordinador després de fer `git pull`. Si afegeixes una notícia a mà, executa `noticies/ACTUALITZAR-NOTICIES.bat` per veure-la en local.

## Disseny

- Colors del logo: blau marí `#003179`, blau `#0049AB`, blau cel `#01AFFC`, taronja `#FD6F02` → `#F94200`.
- Tipografies (allotjades al web, a `fonts/`, perquè cap visita passi per Google): **Fredoka** per als títols (arrodonida, com la del logo) i **Nunito** per al text.
- Detalls de piscina: onades animades, corxeres (cordes de carril), rajoles i bombolles.
- Senefa de potes de gall (gall de pota blava), la mateixa de les publicacions d'Instagram, en vectorial: `imatges/deco/senefa.svg`.
  Per posar-la com a separador entre seccions: `<div class="senefa" aria-hidden="true"></div>` (o `class="senefa senefa-prima"` per a una franja més baixa).
  Ara surt a la portada (abans d'"El club") i a dalt del peu de totes les pàgines.
