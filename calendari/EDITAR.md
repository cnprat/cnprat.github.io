# Com actualitzar el calendari de competicions

El calendari té dos fitxers. **Només cal editar `dades.js`.**

| Fitxer | Què conté | Cal tocar-lo? |
|---|---|---|
| `dades.js` | Totes les competicions, proves i normatives | **Sí**, per a qualsevol canvi |
| `index.html` | Disseny, filtres i funcionament de la pàgina | No |
| `EDITAR.md` | Aquesta guia | No |

## Flux de treball

1. Obre `dades.js` amb un editor de text (VS Code, Notepad++… **no** Word).
2. Fes el canvi (exemples a sota).
3. Desa i comprova-ho obrint `index.html?revisa=1` al navegador (també en local): surt un requadre que diu si hi ha errors i on.
4. Puja el canvi al repositori de GitHub (`cnprat/cnprat.github.io`). En un o dos minuts surt publicat a la web. El calendari forma part de la web sencera i fa servir la capçalera, el menú i els colors comuns (`../css/estil.css`, `../js/comu.js`).

## Canvis habituals

**Canvi de data, piscina o participants.** Busca la competició (Ctrl+F pel nom o la data) i canvia el valor:

```js
data:'2027-01-02',      →   data:'2027-01-04',
piscina:'Per determinar', → piscina:'Igualada',
```

**Esborrar un avís** quan ja s'ha corregit la data: elimina la línia `avis:'...',` sencera.

**Afegir una competició nova.** Copia un bloc semblant sencer (des de `{` fins a `},`), enganxa'l a qualsevol lloc de la llista i canvia els camps. L'ordre no importa, la web ordena per data.

```js
{
  data:'2027-05-08',
  categories:['benjami', 'alevi'],
  nom:'Trofeu Ciutat del Prat',
  tipus:'lliga',
  piscina:'Prat',
  participants:'Prat, Sant Boi, Cornellà',
  proves: {
    'Benjamí': ['50 lliure · 50 esquena', 'Relleu 4x50 lliure'],
    'Aleví':   ['100 lliure · 100 estils', 'Relleu 4x50 estils'],
  },
  nota:'Convocatòria definitiva la setmana abans.',
},
```

**Data encara desconeguda:** `data:null,` i a sota `mes:'2027-05',`.

**Competició de diversos dies:** afegeix `fins:'2027-06-13',` sota `data`.

**Un dia o l'altre** (p. ex. Copa Catalana 22 o 23): `fins` + `dataOpcional:true,`.

## Valors permesos

- `categories`: `prebenjami`, `benjami`, `alevi`, `infantil`, `junior`, `absolut`, `master`
- `tipus`: `lliga` (lliga i trofeus), `catalunya` (FCN), `espanya` (RFEN), `internacional` (mundials, etc.)
- `piscina:'Prat'` afegeix l'etiqueta "A casa" i fa que surti amb el filtre "Només a la piscina del Prat".
- Dins de `proves`, si el títol d'un bloc és el nom d'una categoria (`'Benjamí'`, `'Aleví'`…), aquell bloc s'amaga quan es filtra per una altra categoria. Altres títols (`'Dv 4/12'`, `'Relleus'`, `'2016'`…) es mostren sempre.

## Enllaços a Google Maps

El nom de la piscina surt com a enllaç a Google Maps si apareix a la llista `piscines` de `dades.js`. A l'esquerra hi va el text que poses a `piscina` (majúscules i accents no compten); a la dreta, el que es busca a Google Maps (millor el nom de la instal·lació o l'adreça):

```js
'Vallirana': 'Piscina Municipal de Vallirana',
```

Si fas servir una piscina nova i no l'afegeixes, surt sense enllaç, i `?revisa=1` t'avisa.

## Normatives

A l'inici de `dades.js` hi ha la llista `normatives`. Per enllaçar-ne una a una competició: `normatives:['NT03'],`.

Si la FCN publica una normativa nova o n'actualitza una, canvia el número `fitxer`. Per trobar-lo: a [natacio.cat/normatives-natacio](https://www.natacio.cat/normatives-natacio/), clic dret al document → *Copia l'enllaç*. El número és el que hi ha després de `file=`.

## Errors típics

| Símptoma | Causa probable |
|---|---|
| Requadre vermell "No s'ha pogut carregar el calendari" | Falta o sobra una coma, una cometa o una `}` a l'últim canvi |
| Un text amb apòstrof trenca el fitxer | Cal cometes dobles: `"L'Hospitalet"` en lloc de `'L'Hospitalet'` |
| La competició no surt | Data mal escrita (ha de ser `AAAA-MM-DD`) o fora del període. Obre `?revisa=1` |

Per provar com es veu la pàgina un altre dia: `index.html?avui=2027-03-01`.
