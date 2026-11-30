/* =====================================================================
   CATEGORIES DEL CLUB
   Cada categoria és un bloc { ... }. Per canviar noms, edita la llista
   "nedadors". Les fotos van a la carpeta imatges/categories/.
   Si una foto no existeix, es mostra un fons d'aigua amb el nom.

   ATENCIÓ: per publicar noms i fotos de menors cal l'autorització
   de les famílies (drets d'imatge).

   CAMPS
     id           identificador sense accents ni espais (per als enllaços)
     nom          nom que es mostra (català)
     nom_es       nom en castellà (opcional; si falta surt el català)
     nom_en       nom en anglès (opcional)
     anys         anys de naixement o edat (opcional)
     foto         ruta de la foto (opcional)
     entrenadors  llista de noms (opcional)
     nedadors     llista de noms
   ===================================================================== */

window.CATEGORIES = [
  {
    id: 'prebenjami',
    nom: 'Prebenjamí', nom_es: 'Prebenjamín', nom_en: 'Pre-benjamin',
    anys: '',
    foto: 'imatges/categories/prebenjami.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'benjami',
    nom: 'Benjamí', nom_es: 'Benjamín', nom_en: 'Benjamin',
    anys: '',
    foto: 'imatges/categories/benjami.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'alevi',
    nom: 'Aleví', nom_es: 'Alevín', nom_en: 'Alevin',
    anys: '',
    foto: 'imatges/categories/alevi.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'infantil',
    nom: 'Infantil', nom_es: 'Infantil', nom_en: 'Infantil',
    anys: '',
    foto: 'imatges/categories/infantil.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'junior',
    nom: 'Júnior', nom_es: 'Júnior', nom_en: 'Junior',
    anys: '',
    foto: 'imatges/categories/junior.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'absolut',
    nom: 'Absolut', nom_es: 'Absoluto', nom_en: 'Senior',
    anys: '',
    foto: 'imatges/categories/absolut.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
  {
    id: 'master',
    nom: 'Màster', nom_es: 'Máster', nom_en: 'Masters',
    anys: '',
    foto: 'imatges/categories/master.jpg',
    entrenadors: ['Nom Entrenador/a'],
    nedadors: ['Nom Cognom', 'Nom Cognom', 'Nom Cognom', 'Nom Cognom'],
  },
];
