/* =====================================================================
   CATEGORIES DEL CLUB
   Cada categoria és un bloc { ... }. Per canviar noms, edita la llista
   "nedadors". Les fotos van a la carpeta imatges/categories/.
   Si una foto no existeix, es mostra un fons d'aigua amb el nom.

   ATENCIÓ: per publicar noms i fotos de menors cal l'autorització
   de les famílies (drets d'imatge).

   CAMPS
     id           identificador sense accents ni espais (per als enllaços)
     nom          nom que es mostra
     anys         anys de naixement o edat (opcional)
     foto         ruta de la foto (opcional)
     entrenadors  llista de noms (opcional)
     nedadors     llista de noms
   ===================================================================== */

window.CATEGORIES = [
  {
    id: 'prebenjami',
    nom: 'Prebenjamí',
    anys: '',
    foto: 'imatges/categories/prebenjami.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'benjami',
    nom: 'Benjamí',
    anys: '',
    foto: 'imatges/categories/benjami.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'alevi',
    nom: 'Aleví',
    anys: '',
    foto: 'imatges/categories/alevi.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'infantil',
    nom: 'Infantil',
    anys: '',
    foto: 'imatges/categories/infantil.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'junior',
    nom: 'Júnior',
    anys: '',
    foto: 'imatges/categories/junior.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'absolut',
    nom: 'Absolut',
    anys: '',
    foto: 'imatges/categories/absolut.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'master',
    nom: 'Màster',
    anys: '',
    foto: 'imatges/categories/master.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
];
