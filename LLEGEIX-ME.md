# Web del Club Natació Prat

Web estàtica (HTML, CSS i JavaScript, sense programes per compilar). Es publica amb GitHub Pages des del repositori `cnprat/cnprat.github.io`: cada canvi que es puja a la branca `main` surt a https://cnprat.github.io en un o dos minuts.

El fitxer buit `.nojekyll` fa que GitHub publiqui els fitxers tal com són. No l'esborris.

## Estructura

```
index.html            Inici: portada, vídeo, últimes notícies, properes competicions
historia.html         Història del club
noticies.html         Llista de notícies i notícia sencera (noticies.html?n=AAAAMMDD-titol)
categories.html       Categories i nedadors         → dades a dades/categories.js
botiga.html           Botiga del club                → dades a dades/botiga.js
casal.html            Més · Casal d'estiu
tarifes.html          Més · Tarifes
documentacio.html     Més · Documentació              → PDFs a documents/
avis-legal.html       Més · Avís legal

calendari/            Calendari de competicions (instruccions a calendari/EDITAR.md)
noticies/             Una notícia = un fitxer JSON + noticies.js generat (instruccions a noticies/COM-PUBLICAR.md)
dades/                Dades de categories i botiga
css/estil.css         Colors, tipografies i estils de tota la web
js/config.js          Xarxes socials, vídeo de YouTube i contacte
js/comu.js            Menú i peu de pàgina (comuns a totes les pàgines)
js/noticies.js        Lectura de les notícies
imatges/              logo/, noticies/, categories/, botiga/
```

## Què s'edita on

| Vull… | Fitxer |
|---|---|
| Canviar l'Instagram, el Facebook, el vídeo o el contacte | `js/config.js` |
| Publicar una notícia | `noticies/` (vegeu `COM-PUBLICAR.md`) |
| Canviar competicions | `calendari/dades.js` |
| Canviar nedadors o fotos d'una categoria | `dades/categories.js` + `imatges/categories/` |
| Afegir un article a la botiga | `dades/botiga.js` + `imatges/botiga/` |
| Afegir una pàgina al menú | `js/comu.js` (llista `MENU`) |
| Canviar colors o tipografies | `css/estil.css` (variables a l'inici) |
| Textos de història, casal, tarifes, documentació i avís legal | directament a l'`.html` de cada pàgina |

Els requadres taronges amb vora discontínua ("Contingut d'exemple") marquen el que encara s'ha d'omplir: esborra'ls quan hi posis el contingut real.

## Provar-ho a l'ordinador

Totes les pàgines funcionen obrint-les amb doble clic, sense servidor. Les notícies noves només surten després d'executar `noticies/ACTUALITZAR-NOTICIES.bat`.

## Disseny

- Colors del logo: blau marí `#003179`, blau `#0049AB`, blau cel `#01AFFC`, taronja `#FD6F02` → `#F94200`.
- Tipografies (Google Fonts): **Fredoka** per als títols (arrodonida, com la del logo) i **Nunito** per al text.
- Detalls de piscina: onades animades, corxeres (cordes de carril), rajoles i bombolles.
