/* =====================================================================
   CATEGORIES DEL CLUB
   Cada categoria és un bloc { ... }. Les fotos van a la carpeta
   imatges/categories/. Si una foto no existeix, es mostra un fons
   d'aigua amb el nom.

   No posem noms de nedadors (molts són menors): n'hi ha prou amb la foto.

   CAMPS
     id           identificador sense accents ni espais (per als enllaços)
     nom          nom que es mostra (català)
     nom_es       nom en castellà (opcional; si falta surt el català)
     nom_en       nom en anglès (opcional)
     anys         anys de naixement (opcional; anys_es / anys_en si cal traduir)
     foto         ruta de la foto (opcional)
     entrenadors  llista de noms (si està buida, no es mostra)
     horaris      llista de franges d'entrenament:
                    { dies: ['dl','dc','dv'], hora: '17:30-18:15' }
                  Dies: dl dt dc dj dv ds dg
                  Opcional: grup: '2019' o { ca: 'Petits', es: 'Pequeños', en: '...' }
                            sec: true    -> treball en sec / gimnàs (fora de l'aigua)
                            lliure: true -> accés lliure a la instal·lació (sense entrenador)
     notaHoraris  { ca, es, en } nota sota els horaris (opcional). Per posar-hi un enllaç:
                  [text](pagina.html)
     horarisText  { ca, es, en } horari en text lliure, si no hi ha franges fixes (opcional)
     descripcio   { ca: [...], es: [...], en: [...] } paràgrafs que es veuen en girar
                  la targeta (clicant la part del text). Opcional.

   Quan canviïn els horaris (cada temporada), actualitza TEMPORADA_HORARIS.
   ===================================================================== */

window.TEMPORADA_HORARIS = '2026-27';

window.CATEGORIES = [
  {
    id: 'escola',
    nom: 'Escola', nom_es: 'Escuela', nom_en: 'Swim school',
    anys: '2020',
    foto: 'imatges/categories/escola.jpg',
    entrenadors: ['Jorge García'],
    descripcio: {
      ca: [
        "Format majoritàriament per nens i nenes de 5 i 6 anys. En aquest grup es promou la introducció al medi aquàtic de cara al futur treball de tècnica: habilitats aquàtiques com els salts, la coordinació de moviments, la respiració i els girs.",
        "Utilitzem la natació com a mitjà per promoure l'esforç, la disciplina i l'esportivitat, però també altres valors com la dedicació i el treball en equip.",
        "L'escola no participa en competició federada.",
      ],
      es: [
        "Formado mayoritariamente por niños y niñas de 5 y 6 años. En este grupo se promueve la introducción al medio acuático de cara al futuro trabajo de técnica: habilidades acuáticas como los saltos, la coordinación de movimientos, la respiración y los giros.",
        "Utilizamos la natación como medio para promover el esfuerzo, la disciplina y la deportividad, pero también otros valores como la dedicación y el trabajo en equipo.",
        "La escuela no participa en competición federada.",
      ],
      en: [
        "Mostly made up of children aged 5 and 6. This group introduces them to the water as a foundation for learning technique later on: water skills such as jumping in, coordinating movements, breathing and turning.",
        "We use swimming to encourage effort, discipline and sportsmanship, as well as other values such as commitment and teamwork.",
        "The swim school does not take part in federation competitions.",
      ],
    },
    horaris: [
      { dies: ['dl', 'dc'], hora: '17:30-18:15' },
    ],
  },
  {
    id: 'prebenjami',
    nom: 'Prebenjamí', nom_es: 'Prebenjamín', nom_en: 'Pre-benjamin',
    anys: '2018-2019',
    foto: 'imatges/categories/prebenjami.jpg',
    entrenadors: ['Marina Vicente'],
    descripcio: {
      ca: [
        "Els nedadors i nedadores tenen entre 7 i 8 anys.",
        "En aquesta categoria es comença a construir la base tècnica que els permetrà assimilar el treball de les categories posteriors. S'introdueixen les normes bàsiques del reglament de la natació de competició, com les sortides, els viratges i els subaquàtics, a més de la tècnica dels estils.",
        "L'aprenentatge s'enfoca cap a la competició aprofitant totes les possibilitats que ens dona el medi aquàtic.",
      ],
      es: [
        "Los nadadores y nadadoras tienen entre 7 y 8 años.",
        "En esta categoría se empieza a construir la base técnica que les permitirá asimilar el trabajo de las categorías posteriores. Se introducen las normas básicas del reglamento de la natación de competición, como las salidas, los virajes y los subacuáticos, además de la técnica de los estilos.",
        "El aprendizaje se enfoca hacia la competición aprovechando todas las posibilidades que nos da el medio acuático.",
      ],
      en: [
        "Swimmers aged 7 and 8.",
        "This is where they start building the technical base they will need in the following age groups. They are introduced to the basic rules of competitive swimming, such as starts, turns and underwater kicking, as well as the technique of each stroke.",
        "Learning is geared towards competition, making the most of everything the water has to offer.",
      ],
    },
    horaris: [
      { grup: '2019', dies: ['dl', 'dc', 'dv'], hora: '17:30-18:15' },
      { grup: '2018', dies: ['dt', 'dj'], hora: '17:20-18:05' },
      { grup: '2018', dies: ['dv'], hora: '17:30-18:15' },
    ],
  },
  {
    id: 'benjami',
    nom: 'Benjamí', nom_es: 'Benjamín', nom_en: 'Benjamin',
    anys: '2016-2017',
    foto: 'imatges/categories/benjami.jpg',
    entrenadors: ['Marina Vicente'],
    descripcio: {
      ca: [
        "Els nedadors i nedadores tenen entre 9 i 10 anys.",
        "En aquesta categoria es perfeccionen tots els aspectes tècnics. L'objectiu principal és gaudir de l'entrenament mentre es preparen per a l'etapa aleví.",
        "La competició és una eina fonamental perquè aprenguin a valorar l'esforç i la constància en els entrenaments.",
      ],
      es: [
        "Los nadadores y nadadoras tienen entre 9 y 10 años.",
        "En esta categoría se perfeccionan todos los aspectos técnicos. El objetivo principal es disfrutar del entrenamiento mientras se preparan para la etapa alevín.",
        "La competición es una herramienta fundamental para que aprendan a valorar el esfuerzo y la constancia en los entrenamientos.",
      ],
      en: [
        "Swimmers aged 9 and 10.",
        "In this age group they polish every aspect of their technique. The main aim is to enjoy training while getting ready for the Alevin stage.",
        "Competition is a key tool to help them value effort and consistency in training.",
      ],
    },
    horaris: [
      { dies: ['dl', 'dc', 'dv'], hora: '18:15-19:15' },
      { dies: ['dt', 'dj'], hora: '18:05-18:55' },
    ],
    notaHoraris: {
      ca: 'Els nascuts el 2016 entrenen els 5 dies; els del 2017, 4 dies a la setmana a escollir.',
      es: 'Los nacidos en 2016 entrenan los 5 días; los de 2017, 4 días a la semana a elegir.',
      en: 'Swimmers born in 2016 train all 5 days; those born in 2017 choose 4 days a week.',
    },
  },
  {
    id: 'alevi',
    nom: 'Aleví', nom_es: 'Alevín', nom_en: 'Alevin',
    anys: '2014-2015',
    foto: 'imatges/categories/alevi.jpg',
    entrenadors: ['Jorge García'],
    descripcio: {
      ca: [
        "Nens i nenes d'11 i 12 anys que competeixen a la lliga de la Federació Catalana de Natació.",
        "Aquesta categoria s'enfoca a preparar els nedadors i nedadores per competir, amb entrenaments de volum, tècnica i velocitat. Com a equip, volem millorar les classificacions de temporades anteriors a la lliga.",
        "A nivell individual, els Campionats de Catalunya són un referent important i una meta a aconseguir.",
      ],
      es: [
        "Niños y niñas de 11 y 12 años que compiten en la liga de la Federació Catalana de Natació.",
        "Esta categoría se enfoca en preparar a los nadadores y nadadoras para competir, con entrenamientos de volumen, técnica y velocidad. Como equipo, queremos mejorar las clasificaciones de temporadas anteriores en la liga.",
        "A nivel individual, los Campeonatos de Cataluña son un referente importante y una meta a alcanzar.",
      ],
      en: [
        "Children aged 11 and 12 who compete in the Catalan Swimming Federation league.",
        "This age group focuses on preparing swimmers to compete, with volume, technique and speed training. As a team, we aim to improve on previous seasons' league positions.",
        "Individually, the Catalan Championships are an important benchmark and a goal to work towards.",
      ],
    },
    horaris: [
      { dies: ['dl', 'dc', 'dv'], hora: '19:15-20:45' },
      { dies: ['dt', 'dj'], hora: '18:55-20:25' },
      { sec: true, dies: ['dl', 'dc'], hora: '18:25-19:15' },
    ],
  },
  {
    id: 'infantil-junior-absolut',
    nom: 'Infantil, Júnior i Absolut', nom_es: 'Infantil, Júnior y Absoluto', nom_en: 'Infantil, Junior and Senior',
    anys: '2013 i anteriors', anys_es: '2013 y anteriores', anys_en: '2013 and earlier',
    foto: 'imatges/categories/infantil-junior-absolut.jpg',
    entrenadors: ['Fabian Ferrari'],
    descripcio: {
      ca: [
        "Les categories infantil, júnior i absolut entrenen conjuntament. El grup el formen nois i noies a partir de 13 anys.",
        "L'objectiu és continuar treballant el que han après a la categoria anterior, amb la motivació de classificar-se i competir en els diferents campionats de la temporada.",
        "Per això treballem la força física, el treball aeròbic i la preparació específica per competir, sense deixar de banda la tècnica.",
      ],
      es: [
        "Las categorías infantil, júnior y absoluta entrenan conjuntamente. El grupo lo forman chicos y chicas a partir de 13 años.",
        "El objetivo es seguir trabajando lo aprendido en la categoría anterior, con la motivación de clasificarse y competir en los diferentes campeonatos de la temporada.",
        "Por eso trabajamos la fuerza física, el trabajo aeróbico y la preparación específica para competir, sin dejar de lado la técnica.",
      ],
      en: [
        "The Infantil, Junior and Senior age groups train together. The group is made up of swimmers aged 13 and over.",
        "The aim is to build on what they learned in the previous age group, with the motivation of qualifying for and competing in the season's championships.",
        "That's why we work on strength, aerobic fitness and race-specific preparation, without neglecting technique.",
      ],
    },
    horaris: [
      { dies: ['dl', 'dc', 'dv'], hora: '15:45-17:45' },
      { dies: ['dt', 'dj'], hora: '19:15-21:45' },
      { dies: ['ds'], hora: '8:00-10:30' },
      { sec: true, dies: ['dl', 'dc', 'dv'], hora: '17:45-18:45' },
      { sec: true, dies: ['dt', 'dj'], hora: '18:15-19:15' },
    ],
  },
  {
    id: 'master',
    nom: 'Màster', nom_es: 'Máster', nom_en: 'Masters',
    anys: '',
    foto: 'imatges/categories/master.jpg',
    entrenadors: ['Pedro Campos'],
    descripcio: {
      ca: [
        "L'equip més veterà està format per exnedadors i per persones que han practicat la natació pel seu compte i ara volen competir.",
        "Treballen per millorar la tècnica i, amb ella, les seves marques, aprofitant tots els beneficis que aporta la natació per a la salut.",
        "Un grup nombrós, divers i variat per a majors de 20 anys.",
      ],
      es: [
        "El equipo más veterano está formado por exnadadores y por personas que han practicado la natación por su cuenta y ahora quieren competir.",
        "Trabajan para mejorar la técnica y, con ella, sus marcas, aprovechando todos los beneficios que aporta la natación para la salud.",
        "Un grupo numeroso, diverso y variado para mayores de 20 años.",
      ],
      en: [
        "Our most experienced team is made up of former competitive swimmers and people who have swum on their own and now want to compete.",
        "They work on improving their technique and, with it, their times, while enjoying all the health benefits of swimming.",
        "A large, diverse group for swimmers aged 20 and over.",
      ],
    },
    horaris: [
      { dies: ['dl', 'dt', 'dc', 'dj', 'dv'], hora: '20:45-21:45' },
      { sec: true, dies: ['dt', 'dj'], hora: '19:45-20:45' },
      { lliure: true, dies: ['dt', 'dj'], hora: '15:45-16:45' },
      { lliure: true, dies: ['ds'], hora: '17:00-20:00' },
      { lliure: true, dies: ['dg'], hora: '9:00-11:00' },
    ],
    notaHoraris: {
      ca: "Horaris de l'opció A (entrenament amb el club). Hi ha altres opcions: mira-les a [Tarifes](tarifes.html).",
      es: 'Horarios de la opción A (entrenamiento con el club). Hay otras opciones: consúltalas en [Tarifas](tarifes.html).',
      en: 'Times for option A (training with the club). Other options are listed under [Fees](tarifes.html).',
    },
  },
  {
    id: 'adaptada',
    nom: 'Natació adaptada', nom_es: 'Natación adaptada', nom_en: 'Para swimming',
    anys: '',
    foto: 'imatges/categories/adaptada.jpg',
    entrenadors: ['Sergio Dávila'],
    descripcio: {
      ca: [
        "Un equip format per nedadors i nedadores de diferents edats amb algun tipus de discapacitat.",
        "Els principals objectius són adquirir coneixements de la tècnica més bàsica, fomentar les relacions entre els integrants del grup i gaudir de la natació com a esport.",
        "Treballem segons les necessitats de cada nedador/a, des de la iniciació i el perfeccionament de la tècnica fins a la natació de rehabilitació.",
      ],
      es: [
        "Un equipo formado por nadadores y nadadoras de diferentes edades con algún tipo de discapacidad.",
        "Los principales objetivos son adquirir conocimientos de la técnica más básica, fomentar las relaciones entre los integrantes del grupo y disfrutar de la natación como deporte.",
        "Trabajamos según las necesidades de cada nadador/a, desde la iniciación y el perfeccionamiento de la técnica hasta la natación de rehabilitación.",
      ],
      en: [
        "A team of swimmers of all ages with some kind of disability.",
        "Our main aims are to learn the basics of swimming technique, build relationships within the group and enjoy swimming as a sport.",
        "We work to each swimmer's needs, from learning to swim and improving technique to rehabilitation swimming.",
      ],
    },
    horaris: [],
    horarisText: {
      ca: "Un, dos o tres dies a la setmana al CEM Sagnier, en dies i horaris alterns segons les necessitats de cada nedador.",
      es: "Uno, dos o tres días a la semana en el CEM Sagnier, en días y horarios alternos según las necesidades de cada nadador.",
      en: "One, two or three days a week at CEM Sagnier, on days and at times that suit each swimmer's needs.",
    },
  },
];
