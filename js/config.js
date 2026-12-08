/* =====================================================================
   CONFIGURACIÓ GENERAL DEL CLUB
   Enllaços i dades de contacte que surten a tota la web (capçalera,
   peu i pàgina d'inici). Canvia aquí i s'actualitza a totes les pàgines.
   Els textos poden ser un text sol o { ca: '...', es: '...', en: '...' }.
   ===================================================================== */
window.CLUB = {
  nom: 'Club Natació Prat',

  // Xarxes socials (deixa '' per amagar-ne una)
  instagram: 'https://www.instagram.com/c.n.prat/',
  facebook:  'https://www.facebook.com/club.natacio.prat',
  youtube:   '',                             // canal (opcional)

  // Vídeo de presentació de la pàgina d'inici.
  // Enganxa l'enllaç de YouTube sencer (https://www.youtube.com/watch?v=XXXX
  // o https://youtu.be/XXXX). Deixa '' per amagar la secció.
  video: '',
  // Imatge que es veu abans de clicar el vídeo (desa-la a imatges/). Es guarda al
  // web perquè YouTube no rebi cap visita fins que l'usuari no prem "reproduir".
  // Si la deixes buida, es mostra un fons blau amb el botó de reproduir.
  videoMiniatura: '',
  videoTitol: {
    ca: 'Coneix el Club Natació Prat',
    es: 'Conoce el Club Natació Prat',
    en: 'Meet Club Natació Prat',
  },

  // Contacte (surt al peu de pàgina). Deixa '' per amagar una línia.
  adreca: {
    ca: "CEM Fondo d'en Peixo, Plaça del Mestre Ventura i Tort, 5-7, 08820 El Prat de Llobregat",
    es: "CEM Fondo d'en Peixo, Plaça del Mestre Ventura i Tort, 5-7, 08820 El Prat de Llobregat",
    en: "CEM Fondo d'en Peixo, Plaça del Mestre Ventura i Tort, 5-7, 08820 El Prat de Llobregat, Spain",
  },
  // Patrocinadors principals: surten a sobre del peu de totes les pàgines, en aquest ordre.
  // logo: fitxer a imatges/patrocinadors/ · web: enllaç (deixa '' si no en té)
  patrocinadors: [
    { nom: 'Arias Clínica Dental', logo: 'imatges/patrocinadors/arias.png', web: 'https://www.ariasclinicadental.com/' },
    { nom: 'Cooperativa Agrícola del Prat', logo: 'imatges/patrocinadors/cooperativa-agricola-del-prat.png', web: 'https://cooperativaagricoladelprat.cat/' },
    { nom: 'Llamarada', logo: 'imatges/patrocinadors/llamarada.jpg', web: 'https://restaurantellamarada.com/' },
  ],

  // Tema de Nadal (gorro al logo, neu, garlanda i felicitació a la portada).
  // 'auto': s'activa sol entre nadalDes i nadalFins (mes-dia), cada any.
  // true: sempre activat · false: mai. Per provar-lo qualsevol dia: afegeix ?nadal=1 a l'adreça.
  nadal: 'auto',
  nadalDes: '12-01',
  nadalFins: '01-07',

  email:   'info@cnprat.cat',
  telefon: '93 478 31 76',
};
