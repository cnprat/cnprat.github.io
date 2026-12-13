# Rècords del club: com actualitzar-los

La pàgina `records.html` (menú **Més · Rècords del club**, i botó a la capçalera de **Categories**) llegeix `dades/records.js`. Aquest fitxer **no s'edita a mà**: es genera a partir dels dos Excel de rècords del club.

## Quan arriba un Excel nou

1. Copia l'Excel nou a `records/excel/`. Pots deixar-hi els antics: s'agafa el més recent de cada tipus per la data del nom.
   - Base i absoluts: el nom ha de començar per `TABLA` (p. ex. `TABLA DE RECORDS4 15-11-2026.xls`).
   - Màsters: el nom ha de començar per `Records` (p. ex. `Records 29-11-26.xls`).
   - Posa la data al nom (`dd-mm-aa` o `dd-mm-aaaa`). Surt a la pàgina com a data d'actualització.
2. Fes doble clic a `records/ACTUALITZAR-RECORDS.bat` (o `python records/generar_records.py`). Cal Python amb el paquet `xlrd`; el `.bat` l'instal·la si no hi és.
3. Llegeix `records/revisio.txt`: hi surt el que convé revisar.
4. Obre `records.html` per comprovar-ho i fes commit i push.

## Excel consolidat (per al club)

`python records/exportar_excel.py` crea `records/Records CN Prat.xlsx` amb tres pestanyes (Másters, Resto de categorías, Campeonatos másters), amb les dades ja corregides, en verd els rècords de la temporada i en groc el que cal confirmar (amb un comentari). Es fa a partir de `dades/records.js`, i `ACTUALITZAR-RECORDS.bat` el torna a crear sol cada vegada. No es puja al web (`.gitignore`).

## Com han de ser els Excel

**Base i absoluts.** Una pestanya per sexe i piscina, amb "masculino"/"femenino" i "25"/"50" al nom de la pestanya. Les pestanyes amb altres noms (`Sheet1`...) no es llegeixen. A la columna A, la prova (`50 LIBRES`, `200 ESTILOS`, `4x50 libres`...). Una fila amb les categories (`9 AÑOS` … `18 AÑOS`, `ABSOLUTO`). Per a cada prova: noms (una fila, o quatre en els relleus), temps, lloc i data.

**Màsters.** Una sola pestanya: primer `PISC. 25 M` i després `PISC. 50 M`. Fila de categories (`PRE-MASTER`, `>25`…), estil (`MARIPOSA`, `CROL`, `RELEVOS`…) i proves amb el sexe a la lletra final (`50 M`, `50 F`, `4X50 LL X`). Cada cel·la porta nom, temps i "LLOC 'AA" en línies separades. Al final, la secció `EQUIPO` (classificacions per equips).

El programa entén els temps tant si són `1,27,26`, `1'27''26` com si l'Excel els ha convertit en hora. Les anotacions `(p)` i `/e/` es mantenen al costat del temps.

## Corregir dades sense tocar l'Excel: `correccions.json`

- **`noms`**: forma que surt a l'Excel → forma bona (faltes, "J.M. Velasco" → "José M. Velasco"...). No cal escriure-hi els accents ni les majúscules exactes. Els noms que només canvien d'accents o que hi afegeixen el segon cognom ("Jan Paulet" / "Jan Paulet Martínez") s'ajunten sols: ho veuràs a la revisió.
- **`llocs`**: el mateix per als llocs ("Hospitalet" → "L'Hospitalet").
- **`registres`**: canvis en un rècord concret. La clau és `grup|sexe|piscina|prova|categoria`, la mateixa que surt a `revisio.txt`. Per exemple:

  ```json
  "base|F|25|50-papallona|9": { "data": "2024-11-09", "_motiu": "L'Excel diu 2014" }
  ```

  Camps: `data` (AAAA-MM-DD), `any` (màsters), `temps`, `noms` (llista), `lloc`, `nota`, o `"ometre": true` perquè no surti. Els camps que comencen per `_` són comentaris.

El millor és que l'error es corregeixi també a l'Excel del club. Quan ja hi estigui corregit, esborra la correcció.

## Què revisa el programa (`revisio.txt`)

- Cel·les que no ha pogut llegir (temps o dates amb format estrany).
- Dates que no quadren amb l'edat: per a cada nedador calcula l'any de naixement amb cada rècord (any − edat) i avisa del que no coincideix amb la resta.
- Rècords d'edat més ràpids que l'absolut de la mateixa prova (l'absolut probablement no s'ha actualitzat).
- Noms molt semblants que poden ser la mateixa persona.
- Columnes o pestanyes que no s'han fet servir.
