# Com publicar notícies

Les notícies es publiquen des del navegador amb **Pages CMS**: https://app.pagescms.org
No cal instal·lar res ni saber programar.

- [1. Posada en marxa](#1-posada-en-marxa-administrador-un-sol-cop) (administrador, un sol cop)
- [2. Donar accés a altres persones](#2-donar-accés-a-altres-persones)
- [3. Publicar una notícia](#3-publicar-una-notícia) ← el que fan els editors
- [4. Fotos](#4-fotos)
- [5. Si alguna cosa no surt](#5-si-alguna-cosa-no-surt)
- [6. Notícies des d'Instagram](#6-notícies-des-dinstagram) ← publicar a Instagram i que surti a la web
- [Annex: format dels fitxers](#annex-format-dels-fitxers)

---

## 1. Posada en marxa (administrador, un sol cop)

Ho ha de fer una persona amb compte de GitHub i **permís d'escriptura** al repositori `cnprat/cnprat.github.io`.

1. Entra a https://app.pagescms.org i inicia sessió amb **GitHub**.
2. Instal·la l'**aplicació de GitHub de Pages CMS** a l'organització **`cnprat`**.
   Quan GitHub pregunti a quins repositoris, tria **Only select repositories** → `cnprat.github.io`.
   Si no ets propietari de l'organització, GitHub pot enviar la sol·licitud a un propietari perquè l'aprovi.
3. De tornada a Pages CMS, cerca `cnprat.github.io` i obre'l. A l'esquerra han de sortir **Notícies** i
   **Fotos de notícies** (es configuren a `.pages.yml`, a l'arrel de la web).
4. A GitHub, comprova que les **Actions** poden escriure al repositori:
   *Settings → Actions → General → Workflow permissions* → **Read and write permissions**.
   Sense això, les notícies es desen però no surten a la web (vegeu el punt 5).
5. Fes una notícia de prova (punt 3), espera un parell de minuts i comprova que surt a https://cnprat.github.io.
   Després esborra-la.

## 2. Donar accés a altres persones

Els editors **no necessiten compte de GitHub**: n'hi ha prou amb un correu electrònic.

1. A Pages CMS, obre el projecte i ves a **Collaborators**.
2. **Invite collaborator** i escriu el correu de la persona (se'n poden posar diversos alhora).
3. La persona rep un correu amb un enllaç. **Ha d'entrar amb la mateixa adreça on ha rebut la invitació.**
4. Per treure l'accés: **Collaborators** → la persona → **Remove**.

Què poden fer els col·laboradors (pla gratuït): crear, editar, canviar de nom i **esborrar** notícies i fotos.
No poden canviar la configuració ni convidar ningú. Només poden convidar les persones que entren amb GitHub i
tenen permís d'escriptura al repositori.

> Limitar què pot fer cada persona (per exemple, que no pugui esborrar) requereix el pla Pro de Pages CMS
> (rols). Si cal impedir-ho a tothom, es pot fer gratis a `.pages.yml` amb `operations: { delete: false }`.

## 3. Publicar una notícia

1. Entra a https://app.pagescms.org (amb el correu de la invitació, o amb GitHub) i obre **cnprat.github.io**.
2. **Notícies** → **Nova notícia**.
3. Omple els camps:

   | Camp | Què hi va |
   |---|---|
   | **Títol** | Obligatori. Curt i clar: *Trofeu Ciutat del Prat 2027*. |
   | **Data** | La de l'esdeveniment. Ordena les notícies: la més nova surt primer. |
   | **Mostra només l'any** | Deixa-ho desmarcat. Només per a notícies antigues sense data exacta. |
   | **Fotos a la galeria** | Marcat: les fotos de la notícia surten també a la pàgina Galeria. Desmarca-ho si no hi han de sortir (per treure'n només alguna, vegeu `galeria/COM-PUBLICAR.md`, punt 4). |
   | **Miniatura** | Opcional. Foto de la targeta de la portada i de la llista. Si la deixes buida, es fa servir la foto gran. |
   | **Foto gran** | La foto principal, a dalt de la notícia. |
   | **Galeria** | Més fotos, que surten a sota del text. Se'n poden afegir tantes com vulguis. |
   | **Text** | El cos de la notícia. Hi pots posar negreta, llistes i enllaços. Escrivint `/` hi pots inserir una foto. |
   | **Títol / Text (castellà, anglès)** | Opcionals. Si falten, en aquell idioma surt el text en català. |

4. **Save** (Desa). En **2-3 minuts** la notícia surt a la portada (miniatura) i a la pàgina de Notícies.
   Si no surt, recarrega la pàgina amb `Ctrl + F5`.

**Corregir una notícia**: obre-la des de **Notícies**, canvia el que calgui i torna a desar.
**Esborrar-la**: menú `⋯` de la notícia → **Delete**.

Bo de saber:
- Cada cop que deses, el canvi es publica. No hi ha "esborranys" compartits: el que no has desat es queda
  només al teu navegador (surt amb l'etiqueta *Draft*) i no el veus des d'un altre ordinador.
- Si dues persones editen la mateixa notícia alhora, Pages CMS avisa i deixa triar quina versió es queda.
- El nom del fitxer (per exemple `20270115-trofeu-ciutat-del-prat.json`) el posa Pages CMS sol a partir
  de la data de creació i el títol. No cal tocar-lo: canviar-lo trenca els enllaços que ja s'hagin compartit.

## 4. Fotos

**Com pujar-les**: directament des dels camps *Miniatura*, *Foto gran* o *Galeria* (botó per pujar), o abans,
a **Fotos de notícies** (es poden arrossegar diverses fotos alhora). Es desen a `imatges/noticies/`.

- **Formats**: JPG, PNG o WebP. Les fotos HEIC de l'iPhone no es veuen als navegadors: l'iPhone normalment
  les converteix a JPG en pujar-les des del navegador; si no, canvia *Configuració → Càmera → Formats →
  Més compatible*.
- **Mida**: es poden pujar tal com surten del mòbil. Quan es desen, GitHub les **redueix automàticament** a
  1600 px i les comprimeix (una foto de 6 MB queda en uns 400 KB).
- **Privacitat**: el mateix procés **esborra les dades internes de la foto** (EXIF), com la ubicació GPS
  o el model del mòbil.
- **Drets d'imatge**: publica només fotos de nedadors (sobretot menors) que tinguin l'autorització d'imatge
  del club.
- **Noms de fitxer**: Pages CMS els neteja sols (sense espais ni caràcters estranys). Si una foto amb el
  mateix nom ja existeix, pregunta què fer: tria **Keep both** (conservar totes dues).
- **No esborris ni canviïs el nom** d'una foto que ja surt en una notícia: la notícia es quedaria sense foto.

## 5. Si alguna cosa no surt

Quan algú desa, GitHub executa sol el procés **Actualitzar notícies** (`.github/workflows/noticies.yml`):
optimitza les fotos noves i regenera `noticies/noticies.js`, que és el fitxer que llegeix la web.
Es pot seguir a la pestanya **Actions** del repositori (cal compte de GitHub).

| Problema | Què fer |
|---|---|
| Al cap de 5 minuts la notícia no surt | Mira a **Actions** si *Actualitzar notícies* ha acabat en verd. Si està en vermell, obre'l i llegeix el pas que falla. |
| A *Actions* falla el pas *Desa els canvis* amb un error de permisos | Falta el pas 4 de la posada en marxa (*Read and write permissions*). |
| *Actualitzar notícies* surt en vermell al pas *Genera noticies.js* | Alguna notícia té un error (normalment li falta el títol, o no té ni text ni foto). El missatge diu quin fitxer és. |
| La foto no es veu | Comprova que és JPG/PNG/WebP i que no s'ha esborrat ni canviat de nom a **Fotos de notícies**. |
| Un editor no pot entrar | Ha d'entrar amb l'adreça exacta on va rebre la invitació. Si cal, esborra'l i torna'l a convidar. |
| Algú ha esborrat una notícia per error | Tot queda a l'historial de GitHub: una persona amb accés al repositori la pot recuperar. |

## 6. Notícies des d'Instagram

Una publicació d'Instagram del club es pot convertir en notícia de dues maneres. Les publicacions que no
s'importen per cap de les dues no es toquen.

**A. Amb una etiqueta, en publicar** (quan ja se sap que serà notícia). Al text de la publicació hi poses:

| Etiqueta | Què fa |
|---|---|
| `#cnpratnoticiesgaleria` | Crea la notícia i les fotos surten també a la **Galeria**. |
| `#cnpratnoticies` | Només crea la notícia (les fotos no surten a la Galeria). |
| `#cnpratgaleria` | No crea cap notícia: porta les fotos i els vídeos a la **Galeria** (vegeu `galeria/COM-PUBLICAR.md`, punt 1). |

Si porta les dues de notícies, guanya `#cnpratnoticies`. Si en porta una de notícies i `#cnpratgaleria`, guanya la de notícies. Majúscules o minúscules, igual.

**B. Amb l'enllaç, després** (per a publicacions que ja hi són, sense etiqueta):

1. A Instagram, a la publicació: **⋯ → Copia l'enllaç** (al navegador, l'adreça de la publicació).
2. A Pages CMS (https://app.pagescms.org → **cnprat.github.io**), **Importar d'Instagram**.
3. **Add an entry**, enganxa l'enllaç a **Enllaç de la publicació** i tria **On ha d'anar**:
   *Notícia i galeria*, *Només notícia* o *Només galeria (fotos i vídeos)*.
   Se'n poden posar diverses alhora.
4. **Save**. En 2-3 minuts la notícia surt a la web i la línia desapareix de la llista.
   Si la línia es queda amb un missatge a **Resultat** (per exemple, que no s'ha trobat), corregeix l'enllaç i
   torna a desar, o esborra-la.

Ha de ser una publicació del compte del club, i de les 500 més recents.

**Com queda la notícia**
- **Títol**: la primera línia del text, sense emojis. Si és molt llarga, s'escurça (i el text sencer va al cos).
- **Text**: la resta. Les línies en blanc fan paràgrafs i els enllaços `https://…` es poden clicar.
  Les etiquetes del club i la tira d'etiquetes del final (`#natacio #elprat…`) no hi surten.
- **Data**: la de la publicació.
- **Fotos**: totes les del carrusel, descarregades a la web (`imatges/noticies/instagram/`). La primera és la
  foto gran. Dels vídeos només se'n posa la portada.
- **Idiomes**: només català (el text de la publicació). Les traduccions es poden afegir després.

Per això convé escriure la publicació amb **una primera línia curta que faci de títol**, una línia en blanc i
després el text.

**Quan surt**: per enllaç, quan es desa a Pages CMS. Per etiqueta, GitHub mira Instagram **cada mitja hora**
(procés **Importar d'Instagram**, `.github/workflows/instagram.yml`; GitHub ho pot endarrerir una mica).
Després d'importar-la, la notícia triga 2-3 minuts més a sortir a la web.
Per no esperar: a GitHub, **Actions → Importar d'Instagram → Run workflow**.

**Corregir-la**: és una notícia normal. S'obre a Pages CMS (punt 3) i es corregeix el títol, el text, les fotos
o s'hi afegeixen les traduccions. Editar la publicació d'Instagram després **no** canvia la notícia.

Bo de saber:
- Cada publicació s'importa **un sol cop**: si ja és a la web, enganxar-ne l'enllaç no la duplica. Si s'esborra
  la notícia, l'etiqueta no la torna a importar, però l'enllaç sí (queda apuntada a `instagram/importades.json`).
- Si t'oblides l'etiqueta, fes servir l'enllaç (B). També es pot editar el text de la publicació a Instagram i
  afegir-la, però per etiqueta només es miren les 30 publicacions més recents.
- Les etiquetes i el nombre de publicacions que es miren es canvien a `instagram/config.json`.

**Si deixa de funcionar** (a *Actions*, *Importar d'Instagram* surt en vermell amb un error de token o de
permisos): el token d'Instagram ha caducat o s'ha revocat. Cal fer-ne un de nou:

1. https://developers.facebook.com → **Les meves aplicacions** → **CN Prat web** → **Casos d'ús** →
   API d'Instagram → **Personalitzar** → **API setup with Unified login**.
2. Apartat **2. Genera identificadors d'accés** → al costat de `c.n.prat`, **Generar identificador**
   (cal que al pas 1 hi hagi una configuració seleccionada).
3. Copia'l i desa'l a GitHub, substituint l'antic:
   https://github.com/cnprat/cnprat.github.io/settings/secrets/actions → `INSTAGRAM_TOKEN` → **Update**.

El token no s'ha de copiar enlloc més: dona accés al compte d'Instagram (també als missatges directes).
L'aplicació de Meta és del portfoli empresarial **C.N.Prat** i el compte d'Instagram hi té el rol de
*tester d'Instagram*.

---

## Annex: format dels fitxers

Cada notícia és un fitxer `noticies/AAAAMMDD-titol.json`. Normalment no cal tocar-los a mà, però si cal:
crea o edita el `.json`, puja'l a GitHub i l'Action farà la resta. Per veure-ho abans a l'ordinador, fes doble
clic a `ACTUALITZAR-NOTICIES.bat` i obre `noticies.html`.

```json
{
  "titulo": "Títol de la notícia",
  "fecha": "15/01/2027",
  "nomes_any": false,
  "imagen_miniatura": "/imatges/noticies/trofeu-petita.jpg",
  "imagen": "/imatges/noticies/trofeu.jpg",
  "galeria": ["/imatges/noticies/trofeu-2.jpg", "/imatges/noticies/trofeu-3.jpg"],
  "contenido": "<p>Primer paràgraf.</p><p>Segon paràgraf.</p>",
  "titulo_es": "Título",
  "contenido_es": "<p>Texto.</p>",
  "titulo_en": "Title",
  "contenido_en": "<p>Text.</p>"
}
```

| Camp | Obligatori | Notes |
|---|---|---|
| `titulo` | Sí | |
| `fecha` | No | `DD/MM/AAAA`, `DD/MM/AA` o `AAAA-MM-DD`. Si falta, es fa servir la del nom del fitxer. |
| `nomes_any` | No | `true` = mostra només l'any (la data serveix només per ordenar). |
| `imagen_miniatura` | No | Si falta, es fa servir `imagen`. |
| `imagen` | No | Ruta dins la web (`/imatges/noticies/...`) o enllaç `https://...`. |
| `galeria` | No | Llista de fotos que surten a sota del text. |
| `contenido` | Sí (o una foto) | HTML (el que desa l'editor de Pages CMS). També s'accepta text pla: `\n\n` = paràgraf nou. |
| `titulo_es`, `contenido_es`, `titulo_en`, `contenido_en` | No | Traduccions. |

### Notícies antigues

Les notícies de l'antiga web (temporades 19/20 a 24/25) es van importar el novembre de 2026. Les seves fotos
són a `imatges/noticies/antigues/`. Com que no tenien data exacta, porten `nomes_any: true`: a la web només
surt l'any, i la data s'ha estimat (pel mes que diu el text o per la posició dins la temporada) només per
ordenar-les.
