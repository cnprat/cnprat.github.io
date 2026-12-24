# Com afegir fotos i vídeos a la galeria

La galeria (`galeria.html`) mostra en un mosaic, **agrupades per mes** i de la més nova a la més antiga:

- les **fotos i vídeos de la galeria**, que es pugen des de **Pages CMS** (https://app.pagescms.org), com s'explica a sota;
- **les fotos de les notícies**, amb la data de cada notícia. Surten soles, llevat que a la notícia es desmarqui
  **Fotos a la galeria** (Pages CMS). Al visor hi ha
  l'enllaç a la notícia. Les notícies antigues que només tenen l'any surten agrupades per any, al final de l'any;
- les **fotos de la pàgina Història**, amb una data aproximada (vegeu el punt 3).

La posada en marxa de Pages CMS i com donar accés a altres persones són a `noticies/COM-PUBLICAR.md` (punts 1 i 2).

## 1. Pujar fotos i vídeos

1. Entra a https://app.pagescms.org i obre **cnprat.github.io**.
2. A l'esquerra, **Galeria (fotos i vídeos)**.
3. Arrossega-hi les fotos i els vídeos (se'n poden pujar diversos alhora).
4. En **2-5 minuts** surten a la galeria, al mes en què es van fer. Els vídeos triguen una mica més.
   Si no surten, recarrega la pàgina amb `Ctrl + F5`.

No cal posar-hi títol ni data: la data es llegeix sola. Quan es desa, GitHub fa això amb cada fitxer nou
(procés **Actualitzar galeria**, `.github/workflows/galeria.yml`):

- **Data**: la de la foto (la que guarda el mòbil o la càmera). Si la foto no en té, la del nom del fitxer
  (per exemple `PXL_20261120_171728590.jpg` o `WhatsApp Image 2026-09-20 at 20.25.56.jpeg`). Si tampoc,
  el dia que es puja. Les fotos que passen per WhatsApp o que es descarreguen d'Instagram perden la data:
  revisa-les després (punt 2).
- **Fotos**: les gira bé, les redueix a 1920 px, les comprimeix i **n'esborra les dades internes** (ubicació
  GPS, model del mòbil). En fa també una miniatura per al mosaic.
- **Vídeos**: els converteix a MP4 de 1280 px com a màxim, perquè es vegin a tots els navegadors i pesin
  poc, i en treu una imatge de portada.

Bo de saber:
- **Formats**: fotos JPG, PNG o WebP; vídeos MP4 o MOV. Les fotos HEIC de l'iPhone no es veuen als
  navegadors (vegeu `noticies/COM-PUBLICAR.md`, punt 4).
- **Vídeos curts**: millor de menys de 2-3 minuts i de menys de 100 MB. Per a vídeos llargs (una prova
  sencera, un festival), puja'ls al canal de YouTube del club i enllaça'ls des d'una notícia.
- **Tria les fotos**: puja les millors de cada esdeveniment (unes 20-40), no totes. L'espai del repositori
  és limitat (vegeu el punt 5).
- **Drets d'imatge**: publica només fotos i vídeos de nedadors (sobretot menors) que tinguin l'autorització
  d'imatge signada.
- El nom del fitxer canvia sol en desar (minúscules, sense espais). És normal.

### Des d'una publicació d'Instagram

Les fotos i els vídeos d'una publicació de @c.n.prat es poden portar a la galeria sense crear cap notícia:

- **Amb l'enllaç**: a Pages CMS, **Importar d'Instagram** → **Add an entry** → enganxa l'enllaç i, a
  **On ha d'anar**, tria **Només galeria (fotos i vídeos)** → **Save**. Ha de ser de les 500 publicacions més recents.
- **Amb l'etiqueta** `#cnpratgaleria` al text de la publicació: GitHub ho mira cada mitja hora (les 30 més recents).

Bo de saber:
- S'importa el carrusel sencer. Per treure'n alguna foto: punt 4.
- La data és la de la publicació. Si no és la bona: punt 2.
- Si Instagram no deixa descarregar un vídeo (passa amb música amb drets d'autor), la línia es queda amb un
  missatge a **Resultat**: puja el vídeo a mà i esborra la línia. Per etiqueta, l'avís només surt a **Actions**.
- Si la publicació ja és una notícia amb les fotos a la galeria, només s'hi afegeixen els vídeos.

## 2. Corregir la data d'una foto

Si una foto surt en un mes que no toca:

1. A Pages CMS, **Galeria: corregir dates**.
2. **Add an entry** (afegeix una línia): a **Foto o vídeo** tria la foto, i a **Data correcta** posa-hi la
   data bona. N'hi ha prou que el mes i l'any siguin correctes: el dia no es mostra.
3. **Save**. En un parell de minuts la foto es mou al mes correcte.

Pots afegir-hi tantes línies com calgui. No esborris les línies velles: si ho fas, la foto es queda on és
(la data corregida ja s'ha desat).

## 3. Fotos de la pàgina Història

Les fotos de `imatges/historia/` que surten a la galeria, i la seva data, són a `galeria/historia.json`
(cal compte de GitHub per editar-lo). La data pot ser només l'any (`"1973"`: surt agrupada a l'any) o l'any i el
mes (`"2021-12"`). Són dates aproximades: si en saps la bona, canvia-la. Per afegir-hi una foto nova, posa-la a
`imatges/historia/` i afegeix-ne una línia.

## 4. Treure fotos de la galeria (mode neteja)

Serveix per a totes les fotos: les de la galeria, les de les notícies i les d'Història. La foto **no s'esborra**:
continua a la seva notícia o a Història, però deixa de sortir a la galeria.

1. Obre https://cnprat.github.io/galeria.html?edita
2. El primer cop, enganxa-hi el teu **token de GitHub** (vegeu a sota) i clica **Entra**. Es queda guardat
   en aquest navegador; per esborrar-lo, **Desconnecta**.
3. Toca les fotos que no vols (es posen en vermell amb una ✕; si t'equivoques, torna-la a tocar). Pots canviar
   d'any i de pàgina.
4. Clica **Amaga-les**. En 2-3 minuts ja no surten a la galeria pública.

Per tornar a mostrar fotos: al mode neteja, **Amagades** → toca-les → **Torna-les a mostrar**.

**Qui pot fer-ho**: qualsevol compte de GitHub amb permís d'escriptura al repositori (els mateixos que poden
entrar a Pages CMS). Es gestiona a GitHub: repositori → *Settings* → *Collaborators* (o els equips de
l'organització `cnprat`). Un token d'un compte sense permís no pot desar res.

**Crear el token** (un cop per persona; caduca, com a molt, en un any):
1. Amb el teu compte de GitHub, obre https://github.com/settings/personal-access-tokens/new
2. *Token name*: per exemple «Galeria CN Prat». *Expiration*: el que vulguis.
3. *Resource owner*: **cnprat**. *Repository access*: *Only select repositories* → **cnprat.github.io**.
4. *Permissions* → *Add permissions* → **Contents** → **Read and write**.
5. *Generate token*, copia'l (comença per `github_pat_`) i enganxa'l a la galeria. No el comparteixis.

Si a *Resource owner* no surt `cnprat`, o el token queda "pending": un administrador de l'organització ha de
permetre els tokens (*Organization settings* → *Personal access tokens* → *Allow access via fine-grained
personal access tokens*) i, si cal, aprovar-lo a *Pending requests*.

La llista de fotos amagades és a `galeria/amagades.json`; també es pot editar a Pages CMS, **Galeria: amagar fotos**.

Per esborrar del tot una foto o un vídeo propi de la galeria (per exemple, si no s'havia de pujar):
a Pages CMS, **Galeria (fotos i vídeos)** → menú `⋯` de la foto → **Delete**.

## 5. Espai

GitHub recomana que el repositori no passi d'1 GB. Una foto ocupa uns 300-500 KB i un minut de vídeo uns
10 MB, i el que s'esborra continua ocupant lloc a l'historial. Amb fotos triades hi ha espai per a molts
anys; amb vídeos, cal anar amb compte.

## 6. Si alguna cosa no surt

| Problema | Què fer |
|---|---|
| Al cap de 5-10 minuts la foto no surt | Mira a **Actions** (cal compte de GitHub) si *Actualitzar galeria* ha acabat en verd. Si està en vermell, obre'l i llegeix l'error. |
| Error de permisos a *Desa els canvis* | Falta *Read and write permissions* (vegeu `noticies/COM-PUBLICAR.md`, punt 1.4). |
| Una foto surt en un mes equivocat | Punt 2 (fotos de la galeria), punt 3 (Història) o canvia la data de la notícia. |
| Un vídeo no es pot pujar | Probablement és massa gran. Retalla'l o puja'l a YouTube. |

## Annex: per a qui toca els fitxers

| Fitxer | Què és |
|---|---|
| `imatges/galeria/` | Fotos (JPG) i vídeos (MP4) optimitzats. |
| `imatges/galeria-mini/` | Miniatures del mosaic (WebP), també les de les notícies (`noticies/`) i d'Història (`historia/`). Es generen soles: no les toquis. |
| `galeria/galeria.json` | Data, mida i tipus de cada element (`origen` diu d'on ha sortit la data: `exif`, `video`, `nom`, `pujada`, `fitxer`, `manual` o `correccio`). |
| `galeria/correccions.json` | Dates corregides des de Pages CMS. Manen sobre `galeria.json`. |
| `galeria/historia.json` | Fotos de la pàgina Història i la seva data aproximada. |
| `galeria/amagades.json` | Fotos que no surten a la galeria (una ruta per línia). El desa el mode neteja (`galeria.html?edita`). |
| `galeria/galeria.js` | El que llegeix la web. Es genera sol: no l'editis. |
| `.github/scripts/galeria.py` | L'script que fa tot això. Es pot executar a l'ordinador des de l'arrel de la web: `python .github/scripts/galeria.py` (cal `pip install pillow imageio-ffmpeg`). |
