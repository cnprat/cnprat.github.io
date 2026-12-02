/* =====================================================================
   TARIFES DEL CLUB
   Una fila per categoria (o per opció, en el cas del màster).
   Els imports són números en euros (amb punt decimal: 152.44).
   La pàgina els mostra en el format de cada idioma (152,44 € / €152.44).

   CAMPS
     nom          { ca, es, en } nom de la fila
     anys         anys de naixement o detall (opcional; text o { ca, es, en })
     detall       { ca, es, en } explicació curta sota el nom (opcional)
     matricula    import de la matrícula
     trimestre    import de cada un dels 4 trimestres (o null)
     mes          import de cada una de les 12 mensualitats (o null)
     anual        import anual, si no es paga per trimestres o mesos (opcional)
     llicencia    import anual de la llicència catalana; null si no cal.
                  Si depèn de l'edat: [{ import, nota: { ca, es, en } }, ...]
     enllac       id de la categoria a categories.html (opcional)
   ===================================================================== */

window.TEMPORADA_TARIFES = '2026-27';

window.TARIFES = [
  {
    nom: { ca: 'Escola', es: 'Escuela', en: 'Swim school' }, anys: '2020', enllac: 'escola',
    matricula: 50, trimestre: 152.44, mes: 50.81, llicencia: null,
  },
  {
    nom: { ca: 'Prebenjamí', es: 'Prebenjamín', en: 'Pre-benjamin' }, anys: '2018-2019', enllac: 'prebenjami',
    matricula: 50, trimestre: 152.44, mes: 50.81, llicencia: 59.20,
  },
  {
    nom: { ca: 'Benjamí', es: 'Benjamín', en: 'Benjamin' }, anys: '2016-2017', enllac: 'benjami',
    matricula: 50, trimestre: 171.50, mes: 57.17, llicencia: 59.20,
  },
  {
    nom: { ca: 'Aleví', es: 'Alevín', en: 'Alevin' }, anys: '2014-2015', enllac: 'alevi',
    matricula: 50, trimestre: 171.50, mes: 57.17, llicencia: 59.20,
  },
  {
    nom: { ca: 'Infantil, Júnior i Absolut', es: 'Infantil, Júnior y Absoluto', en: 'Infantil, Junior and Senior' },
    anys: { ca: '2013 i anteriors', es: '2013 y anteriores', en: '2013 and earlier' }, enllac: 'infantil-junior-absolut',
    matricula: 50, trimestre: 171.50, mes: 57.17,
    llicencia: [
      { import: 59.20, nota: { ca: 'menors de 16 anys', es: 'menores de 16 años', en: 'under 16' } },
      { import: 64.39, nota: { ca: '16 anys o més', es: '16 años o más', en: '16 and over' } },
    ],
  },
  {
    nom: { ca: 'Màster · Opció A', es: 'Máster · Opción A', en: 'Masters · Option A' }, enllac: 'master',
    detall: { ca: "Entrenaments oficials amb el club, accés a la instal·lació i gimnàs",
              es: 'Entrenamientos oficiales con el club, acceso a la instalación y gimnasio',
              en: 'Official club training sessions, pool access and gym' },
    matricula: 50, trimestre: 95.28, mes: 31.76, llicencia: 64.39,
  },
  {
    nom: { ca: 'Màster · Opció B', es: 'Máster · Opción B', en: 'Masters · Option B' }, enllac: 'master',
    detall: { ca: "Entrenes pel teu compte (cal carnet d'alguna instal·lació) i reps cada setmana la guia d'entrenaments per correu",
              es: 'Entrenas por tu cuenta (hay que tener carnet de alguna instalación) y recibes cada semana la guía de entrenamientos por correo',
              en: 'You train on your own (you need a pass for a pool) and get a weekly training plan by email' },
    matricula: 50, trimestre: 47.64, mes: 15.88, llicencia: 64.39,
  },
  {
    nom: { ca: 'Màster · Opció C', es: 'Máster · Opción C', en: 'Masters · Option C' }, enllac: 'master',
    detall: { ca: 'Ets del club i pots competir, però entrenes de manera independent',
              es: 'Eres del club y puedes competir, pero entrenas de forma independiente',
              en: 'You are a club member and can compete, but you train independently' },
    matricula: 50, trimestre: null, mes: null, anual: 68.69, llicencia: 64.39,
  },
];
