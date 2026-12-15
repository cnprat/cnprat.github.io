/* =====================================================================
   CALENDARI DE COMPETICIONS · CLUB NATACIÓ PRAT · TEMPORADA 2026-27
   ---------------------------------------------------------------------
   AQUEST ÉS L'ÚNIC FITXER QUE CAL EDITAR per actualitzar el calendari.
   Instruccions completes a EDITAR.md. Resum:

   · Cada competició és un bloc { ... } dins de "competicions".
   · Copia un bloc semblant, enganxa'l i canvia els camps.
   · L'ordre no importa: la web ordena per data automàticament.
   · Vigila les comes: cada bloc i cada línia acaben amb coma.
   · Text entre cometes simples: 'així'. Si el text porta apòstrof,
     fes servir cometes dobles: "L'Hospitalet".

   CAMPS D'UNA COMPETICIÓ
     data          'AAAA-MM-DD' (primer dia). Si encara no se sap: data:null
     fins          'AAAA-MM-DD' últim dia, només si dura més d'un dia
     mes           'AAAA-MM' només quan data és null (mes previst)
     dataOpcional  true si és "un dia o l'altre" (es mostra 22/23)
     categories    una o més de: prebenjami, benjami, alevi, infantil, junior, absolut, master
     nom           nom de la competició
     tipus         lliga | catalunya | espanya | internacional
     piscina       'Prat' marca la competició com "A casa". 'Per determinar' si no se sap.
                   Surt amb enllaç a Google Maps si és a la llista "piscines"
     participants  clubs o criteri de participació
     proves        (opcional) { 'Títol': ['línia', 'línia', ...], ... }
                   Si el títol és el nom d'una categoria (Benjamí, Aleví...)
                   s'amaga quan es filtra per una altra categoria.
     normatives    (opcional) codis de la llista "normatives" de sota: ['NT03']
     nota          (opcional) text petit sota les proves
     avis          (opcional) avís destacat en taronja (canvis de data, etc.)
   ===================================================================== */

window.CALENDARI = {

  temporada: '2026-27',
  primerMes: '2026-10',   // primer mes que es mostra al filtre de període
  darrerMes: '2027-09',   // últim mes (setembre pel Panteresesports màster)

  /* -------------------------------------------------------------------
     NORMATIVES FCN
     fitxer = número del PDF a natacio.cat (l'enllaç es crea sol).
     Per trobar-lo: obre el PDF des de natacio.cat/normatives-natacio
     i copia el número que apareix al final de l'adreça (...file=22512).
     Si hi poses "categoria" i "nota", la nota surt a totes les
     competicions que facin servir aquesta normativa.
     ------------------------------------------------------------------- */
  normatives: {
    NT02: { nom:'Lliga Prebenjamina', fitxer:22511,
      categoria:'prebenjami',
      nota:'Màxim 2 proves individuals i 1 relleu. Promoció: només proves del 2019. Les proves de 2018 (no desenvolupament) compten per a la Final Territorial.' },
    NT03: { nom:'Lliga Benjamina', fitxer:22512,
      categoria:'benjami',
      nota:'Màxim 2 proves individuals i 1 relleu. No es pot nedar una prova i la seva de desenvolupament alhora. Les proves no de desenvolupament compten per a la Final Territorial.' },
    NT04: { nom:'Lliga Alevina', fitxer:22514,
      categoria:'alevi',
      nota:'Sense límit de proves individuals; 1 relleu per jornada. Les proves de desenvolupament no puntuen.' },
    NT05: { nom:'Lliga Infantil', fitxer:22515,
      categoria:'infantil',
      nota:'Màxim 3 proves per sessió i 1 relleu. Contrarellotge. Júnior i absolut: programa del trofeu a la convocatòria del club organitzador.' },
    NT09: { nom:"CC Infantil d'Hivern", fitxer:22519 },
    NT10: { nom:"CC Júnior d'Hivern", fitxer:22520 },
    NT11: { nom:'Nedador Complet Aleví de Reis', fitxer:22521 },
    NT13: { nom:"CC Aleví Combinat d'Hivern", fitxer:22523 },
    NT14: { nom:'Prova de Nivell', fitxer:22524 },
    NT15: { nom:'Repesca Final Territorial', fitxer:22525 },
    NT16: { nom:'Copa Catalana Base Infantil', fitxer:22526 },
    NT17: { nom:'Copa Catalana Base Alevina', fitxer:22527 },
    NT18: { nom:'Final Territorial', fitxer:22528 },
    NT19: { nom:"CC Aleví d'Estiu", fitxer:22529 },
    NT21: { nom:"CC Infantil d'Estiu", fitxer:22531 },
    NT22: { nom:"CC Júnior d'Estiu", fitxer:22532 },
    NT23: { nom:'Final de Relleus', fitxer:22533 },
    NT24: { nom:'CC Open Absolut', fitxer:22534 },
  },

  /* -------------------------------------------------------------------
     PISCINES · enllaç a Google Maps
     A l'esquerra, el text exacte que poses a "piscina" a les competicions
     (majúscules i accents no compten). A la dreta, el que es busca a
     Google Maps: com més concret (nom de la instal·lació, adreça), millor.
     Si una piscina no és en aquesta llista, surt sense enllaç
     (?revisa=1 avisa de quines són).
     ------------------------------------------------------------------- */
  piscines: {
    'Prat':                  "CEM Fondo d'en Peixo, El Prat de Llobregat",
    'Sant Feliu':            'Club Natació Sant Feliu de Llobregat',
    'Viladecans':            'Club Natació Viladecans',
    'Cornellà':              'Club Natació Cornellà',
    "L'Hospitalet":          "Club Natació L'Hospitalet",
    'Esplugues':             'Club Natació Esplugues',
    'Vallirana':             'Piscina Municipal de Vallirana',
    'Molins':                'Club Natació Molins de Rei',
    'Sabadell':              'Club Natació Sabadell',
    'CN Barcelona':          'Club Natació Barcelona',
    'Igualada':              'Club Natació Igualada',
    'Terrassa':              'Club Natació Terrassa',
    'Reus':                  'Club Natació Reus Ploms',
    'Mataró':                'Club Natació Mataró',
    'Lleida':                'Club Natació Lleida',
    'Manresa':               'Club Natació Manresa',
    // Màster
    'CN Atlètic-Barceloneta':        'Club Natació Atlètic-Barceloneta, Barcelona',
    'CN Tarraco':                    'Club Natació Tarraco, Tarragona',
    'UE Horta':                      'Unió Esportiva Horta, Barcelona',
    'CN Sabadell':                   'Club Natació Sabadell',
    'CN Granollers':                 'Club Natació Granollers',
    'CN Sant Feliu':                 'Club Natació Sant Feliu de Llobregat',
    'GEIEG (Girona)':                'GEIEG Sant Ponç, Girona',
    'CN Catalunya':                  'Club Natació Catalunya, Barcelona',
    "CN L'Escala":                   "Club Natació L'Escala",
    'CE INEF Lleida':                'INEF Lleida',
    'CN Swimfaster Salt (Girona)':   'Club Natació Swimfaster Salt',
    'Encamp (Andorra)':              'Piscina Encamp, Andorra',
    'CN Sant Andreu':                'Club Natació Sant Andreu, Barcelona',
    'CN Sant Adrià':                 'Club Natació Sant Adrià',
    'CN Esplugues':                  'Club Natació Esplugues',
    'CN Cornellà':                   'Club Natació Cornellà',
    'CE Mediterrani':                'Club Esportiu Mediterrani, Barcelona',
    'Piscina Sant Jordi (Barcelona)':'Piscina Sant Jordi, Barcelona',
    'Castelló':                      'Piscina Olímpica Municipal, Castelló de la Plana',
    'Oviedo':                        'Piscina Municipal Parque del Oeste, Oviedo',
    'Ciudad Real':                   'Piscina Polideportivo Rey Juan Carlos I, Ciudad Real',
    'Santa Eulària (Eivissa)':       'CNSE Sailing Club Santa Eulària',
    'Budapest':                      'Lágymányosi-öböl, Budapest',
  },

  /* -------------------------------------------------------------------
     COMPETICIONS
     ------------------------------------------------------------------- */
  competicions: [

    // ===== OCTUBRE 2026 =====
    {
      data:'2026-10-04',
      categories:['infantil', 'junior', 'absolut'],
      nom:'Fons i Estils',
      tipus:'lliga',
      piscina:'Sant Feliu',
      participants:'Prat, Sant Boi, Molins',
      proves: {
        'Infantil': [
          '1500 lliure · 400 lliure · 100 lliure',
          '200 esquena · 50 esquena',
          '200 braça · 50 braça',
          '100 papallona · 200 estils',
          'Relleu 4x200 lliure',
        ],
      },
      normatives:['NT05'],
    },
    {
      data:'2026-10-10',
      categories:['prebenjami', 'benjami'],
      nom:'1a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:"Vallirana, Viladecans, L'Hospitalet",
      proves: {
        'Prebenjamí': [
          'Relleu 4x25 lliure (conjunt)',
          'Habilitats: sortida + lliscament',
        ],
        'Benjamí': [
          '2016 i 2017: 100 lliure',
          '2017: 50 braça',
          '2016: 100 braça',
          'Desenvolupament: 50 lliure · 25 braça (2017) · 50 braça (2016)',
          'Relleu 4x50 esquena',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2026-10-10',
      categories:['alevi'],
      nom:'1a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Viladecans',
      participants:'Prat, Esplugues, Sant Boi',
      proves: {
        'Aleví': [
          '200 estils (classificatori CC Hivern i Nedador Complet)',
          '50 lliure · 100 braça',
          'Desenvolupament: 150 estils',
          'Relleu 4x50 estils',
        ],
      },
      normatives:['NT04'],
    },

    // ===== NOVEMBRE 2026 =====
    {
      data:'2026-11-07',
      categories:['prebenjami', 'benjami'],
      nom:'2a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:'Molins, Sant Just, Martorell',
      proves: {
        'Prebenjamí': [
          '2019: 25 lliure',
          '2018: 50 lliure i 50 braça',
          'Desenvolupament 2018: 25 lliure, 25 braça',
          'Relleu 4x25 peus alternatius',
        ],
        'Benjamí': [
          '2016 i 2017: 100 esquena',
          '2017: 50 papallona',
          '2016: 100 papallona',
          'Desenvolupament: 50 esquena · 25 papallona (2017) · 50 papallona (2016)',
          'Relleu 4x50 lliure',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2026-11-07',
      categories:['alevi'],
      nom:'2a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Cornellà',
      participants:"Prat, L'Hospitalet, Sant Feliu",
      proves: {
        'Aleví': [
          '200 lliure · 200 esquena',
          'Desenvolupament: 150 lliure · 150 esquena',
          'Relleu 4x100 estils mixt',
        ],
      },
      normatives:['NT04'],
    },
    {
      data:'2026-11-14',
      categories:['infantil', 'junior', 'absolut'],
      nom:'2a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Viladecans',
      participants:'Prat, Esplugues, Vallirana',
      proves: {
        'Infantil': [
          '800 lliure · 200 lliure · 50 lliure',
          '100 esquena · 100 braça',
          '200 papallona · 50 papallona · 400 estils',
          'Relleu 4x100 estils',
        ],
      },
      normatives:['NT05'],
    },

    // ===== DESEMBRE 2026 =====
    {
      data:'2026-12-04',
      fins:'2026-12-06',
      categories:['infantil'],
      nom:"Campionat de Catalunya d'Hivern Infantil",
      tipus:'catalunya',
      piscina:'Sabadell',
      participants:'Nedadors amb marques mínimes FCN',
      proves: {
        'Dv 4/12': [
          'Noies: 400 lliure · 50 braça · 50 lliure · 200 papallona · 100 esquena · 200 estils',
          'Nois: 400 estils · 50 braça · 50 papallona · 200 esquena · 200 lliure',
          'Relleus: 4x200 lliure noies · 4x100 lliure nois',
        ],
        'Ds 5/12': [
          'Noies: 100 lliure · 200 braça · 50 papallona · 200 esquena · 800 lliure',
          'Nois: 100 lliure · 200 braça · 200 papallona · 100 esquena · 400 lliure',
          'Relleus: 4x100 lliure noies · 4x200 lliure nois',
        ],
        'Dg 6/12': [
          'Noies: 200 lliure · 100 papallona · 100 braça · 50 esquena · 400 estils',
          'Nois: 200 estils · 100 papallona · 100 braça · 50 esquena · 50 lliure · 800 lliure',
          'Relleus: 4x100 estils',
        ],
      },
      normatives:['NT09'],
      nota:'Amb marques mínimes. Màxim 6 proves. Eliminatòries i finals (A 15 anys, B 14 anys) en 50-200; 400 i 800 contrarellotge. Piscina de 50 m. Compta com a 3a jornada de la Lliga Infantil.',
    },
    {
      data:'2026-12-10',
      fins:'2026-12-13',
      categories:['junior'],
      nom:"Campionat de Catalunya d'Hivern Júnior",
      tipus:'catalunya',
      piscina:'CN Barcelona',
      participants:'Nedadors amb marques mínimes FCN',
      proves: {
        'Dj 10/12': [
          '200 estils · 50 lliure · 100 braça · 1500 lliure',
          'Relleus: 4x100 lliure nois · 4x200 lliure noies',
        ],
        'Dv 11/12': [
          '400 lliure · 50 esquena · 200 braça · 100 papallona',
          'Relleus: 4x200 lliure nois · 4x100 lliure noies',
        ],
        'Ds 12/12': [
          '400 estils · 50 papallona · 200 esquena · 200 lliure',
          'Relleus: 4x100 estils',
        ],
        'Dg 13/12': [
          '200 papallona · 100 lliure · 50 braça · 100 esquena · 800 lliure',
          'Relleus: 4x100 estils mixt',
        ],
      },
      normatives:['NT10'],
      nota:'Proves per a nois i noies. Amb marques mínimes. Màxim 8 proves. Finals A (2009-2011), B (2009-2010) i C (2011). Piscina de 50 m.',
    },
    {
      data:'2026-12-12',
      categories:['prebenjami', 'benjami'],
      nom:'3a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Viladecans',
      participants:'Prat, Sant Feliu',
      proves: {
        'Prebenjamí': [
          '2019: 25 braça',
          '2018: 50 esquena i 50 papallona',
          'Desenvolupament 2018: 25 esquena, 25 papallona',
          'Relleu 4x25 peus simultanis',
        ],
        'Benjamí': [
          '2016 i 2017: 50 lliure',
          '2017: 100 braça',
          '2016: 50 esquena',
          'Desenvolupament 2017: 75 braça',
          'Relleu 4x50 braça',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2026-12-12',
      categories:['alevi'],
      nom:'3a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:'Sant Just, Viladecans, Esplugues',
      proves: {
        'Aleví': [
          '200 estils (classificatori CC Hivern i Nedador Complet)',
          '400 lliure · 50 esquena',
          'Desenvolupament: 150 estils · 300 lliure',
          'Relleu 4x100 lliure',
        ],
      },
      normatives:['NT04'],
    },

    // ===== GENER 2027 =====
    {
      data:'2027-01-03',
      categories:['benjami'],
      nom:'Nedador Complert',
      tipus:'catalunya',
      piscina:'Igualada',
      participants:'80 millors marques 100 lliure',
    },
    {
      data:'2027-01-04',
      categories:['alevi'],
      nom:'Nedador Complert',
      tipus:'catalunya',
      piscina:'Igualada',
      participants:'80 millors marques 200 estils',
      proves: {
        'Aleví': [
          'Tots: 50 papallona, 50 esquena, 50 lliure i 50 braça (classifica la suma de temps)',
          'Finals de 100 estils per als millors de cada edat',
        ],
      },
      normatives:['NT11'],
      nota:'Hi van els 80 millors del rànquing de 200 estils (1a i 3a jornada de lliga).',
    },
    {
      data:'2027-01-16',
      categories:['prebenjami', 'benjami'],
      nom:'4a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:'Sant Just, Vallirana, Molins',
      proves: {
        'Prebenjamí': [
          '2019: 25 esquena',
          '2018: 100 lliure',
          'Desenvolupament 2018: 75 lliure',
          'Relleu 4x25 braça',
        ],
        'Benjamí': [
          '2016 i 2017: 100 lliure',
          '2017: 50 braça',
          '2016: 100 braça',
          'Desenvolupament: 75 lliure · 25 braça (2017) · 75 braça (2016)',
          'Relleu 4x50 papallona',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2027-01-23',
      categories:['alevi'],
      nom:'4a Jornada de Lliga',
      tipus:'lliga',
      piscina:"L'Hospitalet",
      participants:'Prat, Viladecans, Cornellà',
      proves: {
        'Aleví': [
          '100 estils · 100 papallona · 800 lliure',
          'Desenvolupament: 600 lliure',
          'Relleu 4x50 lliure',
        ],
      },
      normatives:['NT04'],
    },
    {
      data:'2027-02-05',
      fins:'2027-02-07',
      categories:['alevi'],
      nom:'Campionat de Catalunya',
      tipus:'catalunya',
      piscina:'Sabadell',
      participants:'120 millors marques 200 estils',
      proves: {
        '2014': [
          'Obligatòries: 400 lliure · 200 estils · 50 subaquàtic ondulatori esquena',
          "Optatives: 100 i 200 d'un estil a triar",
        ],
        '2015': [
          'Obligatòries: 200 lliure · 200 estils · 50 subaquàtic ondulatori esquena',
          "Optativa: 100 d'un estil a triar",
        ],
        'Relleus': [
          '4x100 estils · 8x50 lliure mixt',
        ],
      },
      normatives:['NT13'],
      nota:'Hi van els 120 millors del rànquing de 200 estils per edat. Classifica la suma de temps.',
    },

    // ===== FEBRER 2027 =====
    {
      data:'2027-02-06',
      categories:['prebenjami', 'benjami'],
      nom:'5a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:'Sant Just, Sant Feliu, Esplugues',
      proves: {
        'Prebenjamí': [
          '2019: 25 papallona',
          '2018: 50 lliure i 50 braça',
          'Desenvolupament 2018: 25 lliure, 25 braça',
          'Relleu 4x25 esquena',
        ],
        'Benjamí': [
          '2016 i 2017: 100 esquena',
          '2017: 50 papallona',
          '2016: 100 papallona',
          'Desenvolupament: 75 esquena · 25 papallona (2017) · 75 papallona (2016)',
          'Relleu 4x50 estils',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2027-02-20',
      categories:['infantil', 'junior', 'absolut'],
      nom:'3a Jornada de Lliga + Trofeu',
      tipus:'lliga',
      piscina:"L'Hospitalet",
      participants:'Prat, Vallirana',
      proves: {
        'Infantil': [
          '1500 lliure · 400 lliure · 100 lliure',
          '200 esquena · 50 esquena',
          '200 braça · 50 braça',
          '100 papallona · 200 estils',
          'Relleu 4x100 lliure',
        ],
      },
      normatives:['NT05'],
    },
    {
      data:'2027-02-27',
      categories:['alevi'],
      nom:'5a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Sant Feliu',
      participants:'Prat, Esplugues',
      proves: {
        'Aleví': [
          '200 papallona · 200 braça · 100 esquena',
          'Desenvolupament: 150 papallona · 150 braça',
          'Relleu 4x100 estils',
        ],
      },
      normatives:['NT04'],
    },
    {
      data:null,
      mes:'2027-02',
      categories:['junior'],
      nom:'2a Jornada Trofeu Federació',
      tipus:'catalunya',
      piscina:'',
      participants:'',
    },

    // ===== MARÇ 2027 =====
    {
      data:'2027-03-06',
      categories:['prebenjami', 'benjami'],
      nom:'6a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Prat',
      participants:'Sant Just, Esplugues, Viladecans',
      proves: {
        'Prebenjamí': [
          '2019: 25 esquena i 50 esquena',
          '2018: 50 esquena i 50 papallona',
          'Desenvolupament 2018: 25 papallona',
          'Relleu 4x50 lliure',
        ],
        'Benjamí': [
          '2016 i 2017: 200 lliure',
          '2017: 100 papallona',
          '2016: 50 braça',
          'Desenvolupament: 150 lliure · 75 papallona (2017)',
          'Relleu 4x50 estils mixt',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2027-03-12',
      fins:'2027-03-14',
      categories:['infantil'],
      nom:'Campeonato de España Infantil',
      tipus:'espanya',
      piscina:'Per determinar',
      participants:'Nedadors amb marques mínimes RFEN',
    },
    {
      data:'2027-03-20',
      categories:['alevi'],
      nom:'6a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Esplugues',
      participants:'Prat, Sant Just, Martorell, Sant Boi',
      proves: {
        'Aleví': [
          '400 estils · 50 braça · 100 lliure',
          'Desenvolupament: 300 estils',
          'Relleu 4x100 lliure mixt',
        ],
      },
      normatives:['NT04'],
    },

    // ===== ABRIL 2027 =====
    {
      data:'2027-04-03',
      categories:['prebenjami', 'benjami'],
      nom:'7a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Vallirana',
      participants:'Prat, Sant Boi, Viladecans',
      proves: {
        'Prebenjamí': [
          '2019: 25 lliure i 50 lliure',
          '2018: 100 estils',
          'Desenvolupament 2018: 75 estils (esq-br-ll)',
          'Relleu 4x25 estils',
        ],
        'Benjamí': [
          '2016 i 2017: 200 estils',
          '2017: 50 esquena',
          '2016: 50 papallona',
          'Desenvolupament: 150 estils',
          'Relleu 4x50 lliure mixt',
        ],
      },
      normatives:['NT02', 'NT03'],
    },
    {
      data:'2027-04-10',
      categories:['infantil', 'junior', 'absolut'],
      nom:'5a Jornada de Lliga + Trofeu',
      tipus:'lliga',
      piscina:'Molins',
      participants:'Prat, Sant Boi, Viladecans, Sant Feliu',
      proves: {
        'Infantil': [
          '800 lliure · 200 lliure · 50 lliure',
          '100 esquena · 100 braça',
          '200 papallona · 50 papallona · 400 estils',
          'Relleu 4x100 estils mixt',
        ],
      },
      normatives:['NT05'],
    },
    {
      data:'2027-04-11',
      categories:['benjami'],
      nom:'Prova de nivell',
      tipus:'catalunya',
      piscina:"L'Hospitalet",
      participants:'Tots els nostres nedadors 2018, 2017 i 2016',
      proves: {
        '2017': [
          '75 m: 25 esquena + 25 braça + 25 crol, amb viratges',
          'Habilitats: sortida de cap + 10 m subaquàtic + gir de 180º',
        ],
        '2016': [
          '75 m: 25 papallona + 25 esquena + 25 braça, amb viratges',
          'Habilitats: sortida de cap + 15 m subaquàtic + gir de 360º',
        ],
      },
      normatives:['NT14'],
      nota:'Avaluació tècnica (no és per temps). És obligatòria per poder anar a la Final Territorial. Repesca el 25/4/2027.',
    },
    {
      data:'2027-04-17',
      categories:['alevi'],
      nom:'7a Jornada de Lliga',
      tipus:'lliga',
      piscina:'Viladecans',
      participants:'Prat, Molins',
      proves: {
        'Aleví': [
          '50 papallona',
          '1500 lliure (només 2014, no puntua)',
          'Relleu 4x200 lliure',
        ],
      },
      normatives:['NT04'],
    },
    {
      data:'2027-04-17',
      categories:['prebenjami', 'benjami'],
      nom:'Repesca Lligues Prebenjamí i Benjamí',
      tipus:'lliga',
      piscina:'Prat',
      participants:"Esplugues, Viladecans, L'Hospitalet, Sant Just",
      proves: {
        'Prebenjamí': [
          '2018: 50 esquena · 50 braça · 50 papallona · 50 lliure',
        ],
        'Benjamí': [
          '2017: 100 esquena · 50 braça · 50 papallona · 100 lliure',
          '2016: 100 esquena · 100 braça · 100 papallona · 100 lliure',
        ],
      },
      normatives:['NT15'],
      nota:'Màxim 2 proves. Serveix per millorar marques per al rànquing de la Final Territorial.',
    },
    {
      data:'2027-03-19',
      fins:'2027-03-21',
      categories:['absolut'],
      nom:'Campionat de Catalunya Open',
      tipus:'catalunya',
      piscina:'Terrassa',
      participants:'Nedadors amb marques mínimes FCN',
      proves: {
        'Dv 19/3': [
          '200 braça · 100 esquena · 200 lliure · 50 papallona · 1500 lliure',
          'Relleus: 4x100 lliure',
        ],
        'Ds 20/3': [
          '200 papallona · 100 lliure · 50 braça · 50 esquena · 400 estils · 800 lliure',
          'Relleus: 4x200 lliure',
        ],
        'Dg 21/3': [
          '400 lliure · 100 papallona · 100 braça · 200 esquena · 50 lliure · 200 estils',
          'Relleus: 4x100 estils mixt',
        ],
      },
      normatives:['NT24'],
      nota:'Proves per a nois i noies. Hi poden anar absoluts i menors FCN (nascuts 2007-2013) amb marques mínimes. Màxim 8 proves. Piscina de 50 m.',    },

    // ===== MAIG 2027 =====
    {
      data:'2027-05-09',
      categories:['benjami', 'alevi', 'infantil'],
      nom:'Final Delegacions',
      tipus:'catalunya',
      piscina:'Per determinar',
      participants:'Selecció Baix Llobregat',
    },
    {
      data:'2027-05-22',
      fins:'2027-05-23',
      dataOpcional:true,
      categories:['alevi'],
      nom:'Copa Catalana',
      tipus:'catalunya',
      piscina:'Per determinar',
      participants:'Clubs enquadrats al mateix grup',
      proves: {
        'Aleví': [
          'Sessió 1: 400 lliure · 50 papallona · 200 braça · 100 lliure · 200 papallona · 50 braça · 200 estils · 100 esquena · 50 lliure · 800 lliure noies · relleu 8x50 lliure mixt',
          'Sessió 2: 200 lliure · 50 esquena · 100 braça · 100 papallona · 400 estils · eliminació 50 combinada · 200 esquena · 800 lliure nois · relleu 4x100 estils mixt',
        ],
      },
      normatives:['NT17'],
      nota:'Competició per clubs: màxim 4 proves individuals + relleus; puntuen 2 nedadors per club i prova. Grup A (10 millors clubs de lliga) a Terrassa el diumenge 23. La resta de grups, a clubs el 22 o 23 de maig, poden adaptar el programa.',
    },

    // ===== JUNY 2027 =====
    {
      data:'2027-06-11',
      fins:'2027-06-13',
      categories:['alevi'],
      nom:'Campionat de Catalunya',
      tipus:'catalunya',
      piscina:'Reus',
      participants:'120 millors suma de marques',
      proves: {
        'Dv 11/6': [
          'Noies: 100 braça · 50 esquena · 800 lliure · 200 estils · 50 lliure · 200 papallona',
          'Nois: 200 estils · 50 esquena · 200 papallona · 100 braça · 50 lliure · 800 lliure',
          'Relleu: 8x50 lliure mixt',
        ],
        'Ds 12/6': [
          'Noies: 400 lliure · 200 braça · 50 papallona · 100 lliure · 200 esquena',
          'Nois: 100 lliure · 50 papallona · 200 esquena · 400 lliure · 200 braça',
          'Relleus: 4x100 lliure',
        ],
        'Dg 13/6': [
          'Noies: 400 estils · 50 braça · 100 esquena · 200 lliure · 100 papallona',
          'Nois: 200 lliure · 50 braça · 100 papallona · 400 estils · 100 esquena',
          'Relleus: 4x200 lliure mixt · 4x100 estils',
        ],
      },
      normatives:['NT19'],
      nota:"Hi van els 120 millors del rànquing (lliga, CC d'Hivern i Copa Catalana). Màxim 4 proves individuals. Contrarellotge per edats. Piscina de 50 m.",
    },
    {
      data:'2027-06-18',
      categories:['prebenjami'],
      nom:'Final Territorial (nascuts 2018)',
      tipus:'catalunya',
      piscina:'Reus',
      participants:'64 millors suma de marques',
      proves: {
        'Nascuts 2018': [
          'Q64: quatre 50 m (1a fase esquena; braça, papallona i lliure per sorteig)',
        ],
      },
      normatives:['NT18'],
      nota:'Classifiquen 64 per sexe i categoria (9 i 9,5 anys) per la suma de temps de lliga. Piscina de 50 m.',
    },
    {
      data:'2027-06-19',
      categories:['benjami'],
      nom:'Final Territorial (nascuts 2017)',
      tipus:'catalunya',
      piscina:'Reus',
      participants:'64 millors suma de marques',
      proves: {
        'Nascuts 2017': [
          'Q64: quatre 50 m (1a fase esquena; la resta per sorteig)',
          '100 lliure',
        ],
      },
      normatives:['NT18'],
      nota:'Classifiquen 64 per sexe i categoria (10 i 10,5 anys). Cal haver fet la Prova de Nivell. Piscina de 50 m.',
    },
    {
      data:'2027-06-20',
      categories:['benjami'],
      nom:'Final Territorial (nascuts 2016)',
      tipus:'catalunya',
      piscina:'Reus',
      participants:'64 millors suma de marques',
      proves: {
        'Nascuts 2016': [
          'Q64: quatre 50 m (1a fase 50 subaquàtic esquena; la resta per sorteig)',
          '200 lliure o 200 estils (màx. 32 per prova)',
        ],
      },
      normatives:['NT18'],
      nota:'Classifiquen 64 per sexe i categoria (11 i 11,5 anys). Cal haver fet la Prova de Nivell. Piscina de 50 m.',
    },
    {
      data:'2027-06-25',
      fins:'2027-06-27',
      categories:['infantil'],
      nom:'Campionat de Catalunya',
      tipus:'catalunya',
      piscina:'Per determinar',
      participants:'Nedadors amb marques mínimes FCN',
      proves: {
        'Dia 1 (25/6)': [
          'Noies: 400 estils · 100 lliure · 100 braça · 200 papallona · 50 esquena · 800 lliure',
          'Nois: 400 lliure · 50 lliure · 50 braça · 100 papallona · 200 esquena',
          'Relleus: 4x100 lliure nois · 4x200 lliure noies',
        ],
        'Dia 2 (26/6)': [
          'Noies: 400 lliure · 50 lliure · 50 braça · 100 papallona · 200 esquena',
          'Nois: 400 estils · 200 lliure · 200 braça · 50 papallona · 100 esquena · 1500 lliure',
          'Relleus: 4x100 lliure noies · 4x200 lliure nois',
        ],
        'Dia 3 (27/6)': [
          'Noies: 200 estils · 50 papallona · 200 lliure · 100 esquena · 200 braça · 1500 lliure',
          'Nois: 200 estils · 200 papallona · 100 lliure · 50 esquena · 100 braça · 800 lliure',
          'Relleus: 4x100 estils mixt',
        ],
      },
      normatives:['NT21'],
      nota:'Amb marques mínimes. Màxim 6 proves. Eliminatòries i finals B-A en 50-200; 400, 800 i 1500 contrarellotge. Piscina de 50 m.',
    },

    // ===== JULIOL 2027 =====
    {
      data:'2027-07-01',
      fins:'2027-07-04',
      categories:['junior'],
      nom:'Campionat de Catalunya',
      tipus:'catalunya',
      piscina:'Mataró',
      participants:'Nedadors amb marques mínimes FCN',
      proves: {
        'Dj 1/7': [
          '200 papallona · 50 lliure · 100 braça (nois i noies) · 200 lliure noies · 1500 lliure nois',
          'Relleus: 4x200 lliure nois · 4x100 lliure noies',
        ],
        'Dv 2/7': [
          '50 braça · 100 esquena · 50 papallona (nois i noies) · 200 lliure i 200 estils nois · 800 lliure noies',
          'Relleus: 4x200 lliure noies · 4x100 lliure nois',
        ],
        'Ds 3/7': [
          '100 papallona · 200 braça · 50 esquena (nois i noies) · 400 lliure nois · 400 estils noies · 1500 lliure noies',
          'Relleus: 4x100 estils',
        ],
        'Dg 4/7': [
          '100 lliure · 200 esquena (nois i noies) · 200 estils noies · 400 estils nois · 400 lliure noies · 800 lliure nois',
          'Relleus: 4x100 estils mixt',
        ],
      },
      normatives:['NT22'],
      nota:'Amb marques mínimes júnior. Màxim 8 proves. Es neda conjuntament amb el Circuit absolut; finals A, B (2009-2010) i C (2011). Piscina de 50 m.',
    },
    {
      data:'2027-07-08',
      fins:'2027-07-11',
      categories:['alevi'],
      nom:'Campeonato de España Alevín',
      tipus:'espanya',
      piscina:'Per determinar',
      participants:'Nedadors amb marques mínimes RFEN',
    },
    {
      data:'2027-07-10',
      categories:['prebenjami', 'benjami'],
      nom:'Final Relleus',
      tipus:'catalunya',
      piscina:'Lleida',
      participants:'Tots els nedadors de la categoria',
      proves: {
        'Prebenjamí': [
          '2019 i 2018 (conjunta): 4x50 lliure · 4x50 estils · 4x50 esquena',
        ],
        'Benjamí': [
          '2017: 4x50 lliure · 4x50 estils · 4x50 estils alternatius mixt',
          '2016: 4x50 lliure · 4x50 estils · 4x50 estils alternatius mixt · 4x50 estils simultanis mixt',
        ],
      },
      normatives:['NT23'],
      nota:'Màxim 2 relleus per nedador.',
      avis:'La normativa FCN fixa la final el diumenge 11/7/2027 al CN Lleida.',
    },
    {
      data:'2027-07-15',
      fins:'2027-07-18',
      categories:['infantil'],
      nom:'Campeonato de España Infantil',
      tipus:'espanya',
      piscina:'Per determinar',
      participants:'Nedadors amb marques mínimes RFEN',
    },
    {
      data:'2027-07-22',
      fins:'2027-07-25',
      categories:['junior'],
      nom:'Campeonato de España Júnior',
      tipus:'espanya',
      piscina:'Per determinar',
      participants:'Nedadors amb marques mínimes RFEN',
    },


    // =====================================================================
    // MÀSTER · calendari facilitat per l'equip màster (PDF del 12/10/2026)
    // Les proves de cada trofeu no venien al PDF: afegiu-les amb proves:{...}
    // quan surti la convocatòria de cada competició.
    // =====================================================================
    {
      data:'2026-10-17',
      categories:['master'],
      nom:'XXX Màster CN Atlètic-Barceloneta',
      tipus:'lliga',
      piscina:'CN Atlètic-Barceloneta',
      participants:'',
    },
    {
      data:'2026-10-24',
      categories:['master'],
      nom:'IV T-Swim Màster CN Tarraco',
      tipus:'lliga',
      piscina:'CN Tarraco',
      participants:'',
    },
    {
      data:'2026-11-14',
      categories:['master'],
      nom:'XV Memorial José Cuesta UE Horta',
      tipus:'lliga',
      piscina:'UE Horta',
      participants:'',
    },
    {
      data:'2026-11-21',
      categories:['master'],
      nom:'XXX Fons i Estils Màster CN Sabadell',
      tipus:'lliga',
      piscina:'CN Sabadell',
      participants:'',
    },
    {
      data:'2026-11-28',
      categories:['master'],
      nom:'Trofeu Màster Granollers',
      tipus:'lliga',
      piscina:'CN Granollers',
      participants:'',
    },
    {
      data:'2026-12-12',
      categories:['master'],
      nom:'XX Gran Premi Natació Màster Antoni Marrugat',
      tipus:'lliga',
      piscina:'CN Sant Feliu',
      participants:'',
    },
    {
      data:'2026-12-19',
      categories:['master'],
      nom:'XVIII Trofeu Màster Girona · VIII Memorial Pipe S. Babot',
      tipus:'lliga',
      piscina:'GEIEG (Girona)',
      participants:'',
    },
    {
      data:'2027-01-16',
      fins:'2027-01-17',
      categories:['master'],
      nom:"Campionat de Catalunya Màster d'Hivern (P-25m)",
      tipus:'catalunya',
      piscina:'Manresa',
      participants:'',
    },
    {
      data:'2027-02-04',
      fins:'2027-02-07',
      categories:['master'],
      nom:'Campeonato de España Open Máster de Invierno',
      tipus:'espanya',
      piscina:'Castelló',
      participants:'',
    },
    {
      data:'2027-02-14',
      categories:['master'],
      nom:'XIII Trofeu Natació Màster CN Catalunya-Vila de Gràcia',
      tipus:'lliga',
      piscina:'CN Catalunya',
      participants:'',
    },
    {
      data:'2027-02-14',
      categories:['master'],
      nom:"Trofeu L'Escala Empúries",
      tipus:'lliga',
      piscina:"CN L'Escala",
      participants:'',
    },
    {
      data:'2027-02-20',
      categories:['master'],
      nom:'XIX Trofeu Màster Ciutat del Prat',
      tipus:'lliga',
      piscina:'Prat',
      participants:'',
      nota:'Organitza el Club Natació Prat.',
    },
    {
      data:'2027-02-27',
      categories:['master'],
      nom:'XXVIII Trofeu Màsters CE INEF Lleida',
      tipus:'lliga',
      piscina:'CE INEF Lleida',
      participants:'',
    },
    {
      data:'2027-03-06',
      categories:['master'],
      nom:'XII Trofeu Màster CN Swimfaster Salt',
      tipus:'lliga',
      piscina:'CN Swimfaster Salt (Girona)',
      participants:'',
    },
    {
      data:'2027-03-13',
      categories:['master'],
      nom:'V Trofeu Santa Eulàlia Open Màster Andorra',
      tipus:'lliga',
      piscina:'Encamp (Andorra)',
      participants:'',
    },
    {
      data:'2027-03-19',
      fins:'2027-03-21',
      categories:['master'],
      nom:'X Campeonato de España de Fondo',
      tipus:'espanya',
      piscina:'Oviedo',
      participants:'',
    },
    {
      data:'2027-03-20',
      categories:['master'],
      nom:'V Trofeu Màster CN Sant Andreu',
      tipus:'lliga',
      piscina:'CN Sant Andreu',
      participants:'',
    },
    {
      data:'2027-04-03',
      categories:['master'],
      nom:'XII Trofeu Màster Ciutat de Sant Adrià',
      tipus:'lliga',
      piscina:'CN Sant Adrià',
      participants:'',
    },
    {
      data:'2027-04-10',
      categories:['master'],
      nom:"Trofeu Ciutat d'Esplugues",
      tipus:'lliga',
      piscina:'CN Esplugues',
      participants:'',
    },
    {
      data:'2027-04-17',
      categories:['master'],
      nom:'V Trofeu Màster Ciutat de Cornellà',
      tipus:'lliga',
      piscina:'CN Cornellà',
      participants:'',
    },
    {
      data:'2027-04-24',
      fins:'2027-04-25',
      categories:['master'],
      nom:'XVII Campeonato de España Máster de Aguas Abiertas',
      tipus:'espanya',
      piscina:'Santa Eulària (Eivissa)',
      participants:'',
    },
    {
      data:'2027-04-25',
      categories:['master'],
      nom:'XVI Trofeu Sant Jordi Natació Màster',
      tipus:'lliga',
      piscina:'CE Mediterrani',
      participants:'',
    },
    {
      data:'2027-05-08',
      categories:['master'],
      nom:'XI Trofeu Aquamàsters',
      tipus:'lliga',
      piscina:'CN Sant Andreu',
      participants:'',
    },
    {
      data:'2027-06-24',
      fins:'2027-06-27',
      categories:['master'],
      nom:'XXXVII Campeonato de España de Verano',
      tipus:'espanya',
      piscina:'Ciudad Real',
      participants:'',
    },
    {
      data:'2027-06-29',
      fins:'2027-06-30',
      categories:['master'],
      nom:'Campeonato del Mundo de Aguas Abiertas',
      tipus:'internacional',
      piscina:'Budapest',
      participants:'',
    },
    {
      data:'2027-07-03',
      fins:'2027-07-09',
      categories:['master'],
      nom:'Campeonato del Mundo',
      tipus:'internacional',
      piscina:'Budapest',
      participants:'',
    },
    {
      data:'2027-09-18',
      categories:['master'],
      nom:'Panteresesports 2027',
      tipus:'lliga',
      piscina:'Piscina Sant Jordi (Barcelona)',
      participants:'',
    },
  ],
};
