/* =====================================================================
   BOTIGA DEL CLUB
   Cada article és un bloc { ... }. Les fotos van a imatges/botiga/.

   CAMPS
     nom          nom de l'article
     descripcio   text curt
     preu         número (p. ex. 25 o 12.5). null = "Consulta el preu"
     imatge       ruta de la foto (opcional)
     talles       llista de talles (opcional)
     esgotat      true si ara no n'hi ha
   ===================================================================== */

window.BOTIGA = {
  // Com es compra (surt a sota dels articles)
  comComprar: "Pots comprar els articles a l'oficina del club en horari d'atenció o demanar-los per correu electrònic. [PENDENT: concreta horaris i forma de pagament]",

  articles: [
    { nom: 'Banyador oficial',      descripcio: 'Banyador de competició amb els colors del club.', preu: null, imatge: 'imatges/botiga/banyador.jpg', talles: ['6', '8', '10', '12', 'XS', 'S', 'M', 'L'] },
    { nom: 'Casquet de silicona',   descripcio: 'Casquet amb el logo del club.',                   preu: null, imatge: 'imatges/botiga/casquet.jpg' },
    { nom: 'Samarreta del club',    descripcio: 'Samarreta tècnica de cotó.',                      preu: null, imatge: 'imatges/botiga/samarreta.jpg', talles: ['S', 'M', 'L', 'XL'] },
    { nom: 'Barnús',                descripcio: 'Barnús de microfibra amb el logo brodat.',        preu: null, imatge: 'imatges/botiga/barnus.jpg', talles: ['S', 'M', 'L'] },
    { nom: 'Motxilla',              descripcio: 'Motxilla impermeable per a la piscina.',          preu: null, imatge: 'imatges/botiga/motxilla.jpg' },
    { nom: 'Xandall',               descripcio: 'Xandall oficial per a competicions.',             preu: null, imatge: 'imatges/botiga/xandall.jpg', talles: ['8', '10', '12', 'S', 'M', 'L', 'XL'], esgotat: true },
  ],
};
